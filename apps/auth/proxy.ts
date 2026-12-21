import { NextResponse } from "next/server";

export function proxy() {
  if (process.env.NEXT_PUBLIC_AUTH_PRODUCT_MODE === "provider") {
    return new NextResponse("Not found", { status: 404 });
  }
  return NextResponse.next();
}

export const config = { matcher: ["/register/:path*", "/join/:path*", "/sso/:path*"] };
