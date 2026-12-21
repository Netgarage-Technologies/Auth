import { getProviderServer, createAuthHandler } from "@netgarage/auth/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

const handler = (request: Request) => createAuthHandler(getProviderServer())(request);
export { handler as GET, handler as POST, handler as OPTIONS };
