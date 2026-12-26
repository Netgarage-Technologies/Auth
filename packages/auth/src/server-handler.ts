import type { Auth } from "better-auth";
import { dynamicOrigins, getTrustedAuthOrigins } from "./server-config";

// Inject the singleton so this wrapper also serves the disposable HTTP harness.
export function createAuthHandler(
  auth: Pick<Auth, "handler"> & Partial<Pick<Auth, "options">>,
) {
  return async (request: Request): Promise<Response> => {
    const origin = request.headers.get("origin");
    if (
      origin &&
      !getTrustedAuthOrigins().includes(origin) &&
      !(
        auth.options?.database &&
        (
          await dynamicOrigins(auth.options.database as import("pg").Pool)
        ).includes(origin)
      )
    ) {
      return Response.json(
        { error: "Untrusted authentication origin" },
        { status: 403 },
      );
    }
    const rawResponse =
      request.method === "OPTIONS"
        ? new Response(null, { status: 204 })
        : await auth.handler(request);
    const response = new Response(rawResponse.body, {
      status: rawResponse.status,
      headers: new Headers(rawResponse.headers),
    });
    if (origin) {
      response.headers.set("Access-Control-Allow-Origin", origin);
      response.headers.set("Access-Control-Allow-Credentials", "true");
      response.headers.set(
        "Access-Control-Allow-Methods",
        "GET, POST, OPTIONS",
      );
      response.headers.set(
        "Access-Control-Allow-Headers",
        "Content-Type, Authorization",
      );
      response.headers.set("Access-Control-Expose-Headers", "set-auth-jwt");
      response.headers.append("Vary", "Origin");
    }
    response.headers.set("Cache-Control", "no-store");
    return response;
  };
}
