import { getProviderServer } from "@netgarage/auth/server";
export async function GET() {
  return getProviderServer().handler(
    new Request(
      new URL(
        "/api/oidc/jwks",
        process.env.BETTER_AUTH_URL || "http://localhost:3010",
      ),
    ),
  );
}
