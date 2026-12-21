export function getAuthAppUrl(hostname?: string): string {
  if (process.env.NEXT_PUBLIC_AUTH_URL) {
    let url = process.env.NEXT_PUBLIC_AUTH_URL.replace(/\/+$/, "");
    if (!url.startsWith("http://") && !url.startsWith("https://")) {
      url = `https://${url}`;
    } else if (
      url.startsWith("http://") &&
      !url.includes("localhost") &&
      !url.includes("127.0.0.1") &&
      !/^http:\/\/(\d{1,3}\.){3}\d{1,3}/.test(url)
    ) {
      url = url.replace(/^http:\/\//, "https://");
    }
    return url;
  }
  const host =
    hostname ||
    (typeof window !== "undefined" ? window.location.hostname : undefined);

  if (host) {
    if (host === "localhost" || host === "127.0.0.1" || host === "[::1]") {
      return `http://${host}:3010`;
    }
    const parts = host.split(".");
    if (parts.length >= 2) {
      const rootDomain = parts.slice(-2).join(".");
      // If deployed on vercel.app preview/test domains, use NEXT_PUBLIC_ROOT_DOMAIN
      if (rootDomain === "vercel.app") {
        const customRoot = process.env.NEXT_PUBLIC_ROOT_DOMAIN || "netgarage.in";
        return `https://auth.${customRoot}`;
      }
      return `https://auth.${rootDomain}`;
    }
  }
  if (process.env.NODE_ENV !== "production") return "http://localhost:3010";
  const fallbackDomain = process.env.NEXT_PUBLIC_ROOT_DOMAIN || "netgarage.in";
  return `https://auth.${fallbackDomain}`;
}

export function sanitizeRedirectUrl(url: string | null | undefined, fallback = "/"): string {
  if (!url || typeof url !== "string") return fallback;
  const trimmed = url.trim();
  if (/[\\\x00-\x1f]/.test(trimmed)) return fallback;
  if (!trimmed) return fallback;

  // Relative path (but not protocol-relative "//")
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    const hostname = parsed.hostname;
    if (!["http:", "https:"].includes(parsed.protocol) || parsed.username || parsed.password) return fallback;
    if (process.env.NODE_ENV === "production" && parsed.protocol !== "https:") return fallback;

    // Allow localhost and loopback with any port in dev
    if (hostname === "localhost" || hostname === "127.0.0.1" || hostname === "[::1]") {
      return process.env.NODE_ENV === "production" ? fallback : trimmed;
    }

    // Allow root domain and subdomains in prod
    const allowedDomain = process.env.NEXT_PUBLIC_ROOT_DOMAIN || "netgarage.in";
    if (hostname === allowedDomain || hostname.endsWith(`.${allowedDomain}`)) {
      return trimmed;
    }

    const explicitAllowed = process.env.NEXT_PUBLIC_ALLOWED_REDIRECT_ORIGINS;
    if (explicitAllowed) {
      const origins = explicitAllowed.split(",").map((o) => o.trim().toLowerCase());
      if (origins.includes(parsed.origin.toLowerCase())) {
        return trimmed;
      }
    }
  } catch {
    return fallback;
  }

  return fallback;
}
