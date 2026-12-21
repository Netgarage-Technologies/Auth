import { createServer } from "node:http";
import { toNodeHandler } from "better-auth/node";
import { createAuthHandler } from "../src/server-handler";
import { createAuth } from "../src/server-config";

if (!process.env.AUTH_DATABASE_URL?.includes("ng_m1_")) throw new Error("Disposable verification database required");
const { auth, pool } = createAuth();
// Exercise several independent login scenarios without exhausting the normal
// per-minute sign-in allowance. Production configuration remains unchanged.
auth.options.rateLimit = { ...auth.options.rateLimit, customRules: {
  "/sign-in/email": { window: 60, max: 30 },
  "/sign-up/email": { window: 60, max: 20 },
} };
const server = createServer(toNodeHandler({ handler: createAuthHandler(auth) }));
server.listen(Number(process.env.AUTH_VERIFY_PORT || 3310), "127.0.0.1");
process.on("SIGTERM", () => server.close(() => { void pool.end().then(() => process.exit()); }));
