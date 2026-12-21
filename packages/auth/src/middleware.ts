import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getAuthAppUrl } from "./auth-options";

export interface AuthMiddlewareOptions {
  /** Routes excluded from this deployment, independently of authentication. */
  disabledPaths?: string[];
  /**
   * Custom paths that are allowed without authentication.
   * By default: /api/auth, /_next, /favicon.ico, /assets
   */
  publicPaths?: (string | RegExp)[];
  /**
   * Custom auth app URL (overrides default/env)
   */
  authAppUrl?: string;
}

/**
 * Creates a Next.js Edge Middleware function that protects routes,
 * ensuring users with missing or invalid session cookies are redirected
 * to the centralized Auth app with the return redirect_url set.
 */
export function createAuthMiddleware(options: AuthMiddlewareOptions = {}) {
  const defaultPublicPaths: (string | RegExp)[] = [
    "/api/auth",
    "/_next",
    "/favicon.ico",
    "/assets",
    "/robots.txt",
    "/sitemap.xml",
  ];

  const publicPaths = [...defaultPublicPaths, ...(options.publicPaths || [])];

  return function authMiddleware(request: NextRequest) {
    const { pathname } = request.nextUrl;
    if (options.disabledPaths?.some((path) => pathname === path || pathname.startsWith(`${path}/`))) {
      return new NextResponse("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
    }

    // Check if path is public
    const isPublic = publicPaths.some((pattern) => {
      if (typeof pattern === "string") {
        return pathname === pattern || pathname.startsWith(`${pattern}/`);
      }
      return pattern.test(pathname);
    });

    if (isPublic) {
      return NextResponse.next();
    }

    // Cookie presence is only a navigation hint. APIs verify the session/token.
    const sessionToken =
      request.cookies.get("better-auth.session_token")?.value ||
      request.cookies.get("__Secure-better-auth.session_token")?.value;

    if (!sessionToken) {
      const explicitAuthUrl =
        options.authAppUrl ||
        process.env.NEXT_PUBLIC_AUTH_URL ||
        getAuthAppUrl(request.nextUrl.hostname);
      // Next.js development middleware can normalize a loopback hostname to
      // localhost. Keep the browser's public host so its session cookie follows
      // the same origin when returning from the central sign-in page.
      const currentUrl = new URL(request.url);
      const publicHost = request.headers.get("host");
      if (publicHost) currentUrl.host = publicHost;
      const currentFullUrl = currentUrl.toString();
      const loginBase = explicitAuthUrl.replace(/\/+$/, "");
      const loginRedirectUrl = new URL(`${loginBase}/login`, request.url);
      loginRedirectUrl.searchParams.set("redirect_url", currentFullUrl);

      return NextResponse.redirect(loginRedirectUrl);
    }

    return NextResponse.next();
  };
}
