// Use on the application server only. Both endpoints run the same path contract.
export function createProjectProxy({
  serviceOrigin,
  slug,
  proxyKey,
}: {
  serviceOrigin: string;
  slug: string;
  proxyKey: string;
}) {
  const service = new URL(serviceOrigin);
  if (
    service.origin !== serviceOrigin ||
    !["https:", "http:"].includes(service.protocol) ||
    (service.protocol === "http:" &&
      !["localhost", "127.0.0.1"].includes(service.hostname))
  ) {
    throw Error("Invalid Auth service origin");
  }
  if (
    !/^[a-z][a-z0-9-]{2,39}$/.test(slug) ||
    !/^[A-Za-z0-9_-]{43,128}$/.test(proxyKey)
  )
    throw Error("Invalid project credentials");
  return async function proxy(request: Request) {
    const incoming = new URL(request.url);
    const path = incoming.pathname.match(
      /^\/api\/auth\/([a-zA-Z0-9_/-]+)$/,
    )?.[1];
    if (!path || !["GET", "POST"].includes(request.method))
      return new Response(null, { status: 404 });
    const target = new URL("/api/projects/" + slug + "/auth/" + path, service);
    target.search = incoming.search;
    const headers = new Headers({ "x-netgarage-project-key": proxyKey });
    for (const name of [
      "content-type",
      "origin",
      "sec-fetch-site",
      "sec-fetch-mode",
      "sec-fetch-dest",
    ]) {
      const value = request.headers.get(name);
      if (value) headers.set(name, value);
    }
    const prefix = "ng-" + slug + ".";
    const isProjectCookie = (cookie: string) =>
      cookie.startsWith(prefix) || cookie.startsWith("__Secure-" + prefix);
    const cookies = (request.headers.get("cookie") || "")
      .split(";")
      .map((cookie) => cookie.trim())
      .filter(isProjectCookie);
    if (cookies.length) headers.set("cookie", cookies.join("; "));
    try {
      const upstream = await fetch(target, {
        method: request.method,
        headers,
        body: request.method === "POST" ? request.body : undefined,
        ...(request.method === "POST" ? { duplex: "half" } : {}),
        redirect: "manual",
        cache: "no-store",
        signal: AbortSignal.timeout(25000),
      });
      const result = new Headers({ "Cache-Control": "no-store" });
      for (const name of ["content-type", "location", "retry-after"]) {
        const value = upstream.headers.get(name);
        if (value) result.set(name, value);
      }
      for (const cookie of upstream.headers.getSetCookie()) {
        if (isProjectCookie(cookie) && !/;\s*Domain=/i.test(cookie))
          result.append("Set-Cookie", cookie);
      }
      return new Response(upstream.body, {
        status: upstream.status,
        headers: result,
      });
    } catch {
      return new Response(null, {
        status: 502,
        headers: { "Cache-Control": "no-store" },
      });
    }
  };
}
