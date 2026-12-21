import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware, getSessionFromCtx } from "better-auth/api";
import { jwt, organization, twoFactor } from "better-auth/plugins";
import { sso } from "@better-auth/sso";
import { Pool } from "pg";
import { databaseConnectionConfig } from "./database-config";
import { verify } from "@node-rs/argon2";
import { hashPassword, verifyPassword } from "better-auth/crypto";
import nodemailer from "nodemailer";
import { productionConfigErrors } from "./production-config";
import { attachDatabasePool } from "@vercel/functions/db-connections";

export function getTrustedAuthOrigins(): string[] {
  const baseURL = process.env.BETTER_AUTH_URL || "http://localhost:3010";
  const production = process.env.NODE_ENV === "production";
  return (process.env.AUTH_TRUSTED_ORIGINS || (production ? baseURL :
    Array.from({ length: 11 }, (_, i) => `http://localhost:${i === 10 ? 3010 : 3000 + i}`).join(",")))
    .split(",").map((origin) => origin.trim()).filter(Boolean);
}

// Initialization is lazy in server.ts so static builds do not need live credentials.
export function createAuth() {
  const baseURL = process.env.BETTER_AUTH_URL || "http://localhost:3010";
  const production = process.env.NODE_ENV === "production";
  const secret = process.env.BETTER_AUTH_SECRET;
  const connectionString = process.env.AUTH_DATABASE_URL;
  if (production) {
    const errors = productionConfigErrors(process.env);
    if (errors.length) throw new Error(`Invalid production auth configuration: ${errors.join("; ")}`);
  }
  if (!secret || secret.length < 32) throw new Error("BETTER_AUTH_SECRET must contain at least 32 characters");
  if (!connectionString) throw new Error("AUTH_DATABASE_URL must be configured");
  if (production && !baseURL.startsWith("https://")) throw new Error("Production authentication requires HTTPS");
  const pool = new Pool({ ...databaseConnectionConfig(connectionString, process.env.AUTH_DATABASE_CA_CERT), max: 5, idleTimeoutMillis: 5_000, connectionTimeoutMillis: 5_000, query_timeout: 10_000 });
  if (process.env.VERCEL === "1") attachDatabasePool(pool);
  // A disconnected idle client must not crash the whole function instance.
  pool.on("error", () => console.error("Authentication database pool connection failed"));
  const isPlatformAdmin = (email: string) => (process.env.PLATFORM_ADMIN_EMAILS || "")
    .split(",").some((candidate) => candidate.trim().toLowerCase() === email.toLowerCase());
  const sendEmail = async (to: string, subject: string, url: string) => {
    const from = process.env.AUTH_EMAIL_FROM;
    if (!from) throw new Error("AUTH_EMAIL_FROM must be configured for authentication email");
    if (process.env.RESEND_API_KEY) {
      const result = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
        signal: AbortSignal.timeout(10_000),
        body: JSON.stringify({ from, to: [to], subject, text: `${subject}\n\n${url}\n\nIf you did not request this, you can ignore this email.` }),
      });
      if (!result.ok) throw new Error("Authentication email delivery failed");
      return;
    }
    if (!process.env.SMTP_HOST) throw new Error("Configure SMTP_HOST or RESEND_API_KEY for authentication email");
    await nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_PORT === "465",
      requireTLS: production,
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
    }).sendMail({ from, to, subject, text: `${subject}\n\n${url}` });
  };
  const ssoAdministrationPaths = new Set([
    "/sso/register", "/sso/update-provider", "/sso/delete-provider",
    "/sso/request-domain-verification", "/sso/verify-domain",
    "/sso/providers", "/sso/get-provider",
  ]);
  let issueToken: (headers: Headers) => Promise<{ token: string }>;
  const auth = betterAuth({
    appName: "NetGarage",
    baseURL,
    secret,
    disabledPaths: process.env.NEXT_PUBLIC_AUTH_PRODUCT_MODE === "provider"
      ? ["/token", "/sign-in/sso", ...ssoAdministrationPaths] : [],
    database: pool,
    trustedOrigins: getTrustedAuthOrigins(),
    user: { modelName: "ba_user" },
    session: { modelName: "ba_session", expiresIn: 60 * 60 * 24 * 7, updateAge: 60 * 60 * 24 },
    account: { modelName: "ba_account", accountLinking: { enabled: false } },
    verification: { modelName: "ba_verification" },
    rateLimit: { enabled: true, storage: "database", modelName: "ba_rate_limit", window: 60, max: 60 },
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: true,
      minPasswordLength: 12,
      revokeSessionsOnPasswordReset: true,
      password: {
        hash: hashPassword,
        verify: async ({ hash, password }) => hash.startsWith("$argon2")
          ? verify(hash, password).catch(() => false)
          : verifyPassword({ hash, password }),
      },
      sendResetPassword: async ({ user, url }) => sendEmail(user.email, "Reset your NetGarage password", url),
    },
    emailVerification: {
      sendOnSignUp: true,
      autoSignInAfterVerification: true,
      sendVerificationEmail: async ({ user, url }) => sendEmail(user.email, "Verify your NetGarage email", url),
    },
    hooks: {
      before: createAuthMiddleware(async (context) => {
        if (!ssoAdministrationPaths.has(context.path)) return;
        const session = await getSessionFromCtx(context);
        if (!session?.user.emailVerified || !isPlatformAdmin(session.user.email)) {
          throw new APIError("FORBIDDEN", { message: "Platform administrator required" });
        }
        const { token } = await issueToken(new Headers(context.headers));
        const api = process.env.API_BASE_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";
        const permission = await fetch(`${api.replace(/\/+$/, "")}/api/v1/platform/admin/tenants`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store", signal: AbortSignal.timeout(5000),
        }).catch(() => null);
        if (!permission) throw new APIError("SERVICE_UNAVAILABLE", { message: "Unable to verify platform administrator access" });
        await permission.body?.cancel();
        if (!permission.ok) throw new APIError("FORBIDDEN", { message: "Active platform administrator required" });
        if (context.path !== "/sso/register") return;
        const organizationId = context.body?.organizationId;
        if (typeof organizationId !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(organizationId)) {
          throw new APIError("BAD_REQUEST", { message: "An existing workspace UUID is required" });
        }
        // SSO administration uses an auth-only membership. The durable ERP
        // identity binding continues to identify the operator's own tenant.
        const result = await pool.query(`
          INSERT INTO ba_member (id, "organizationId", "userId", role, "createdAt")
          SELECT $1, id, $2, 'admin', NOW() FROM ba_organization WHERE id = $3
          ON CONFLICT ("organizationId", "userId") DO UPDATE
          SET role = CASE WHEN EXISTS (
            SELECT 1 FROM unnest(string_to_array(ba_member.role, ',')) AS role_name
            WHERE btrim(role_name) IN ('owner', 'admin')
          ) THEN ba_member.role ELSE concat_ws(',', NULLIF(ba_member.role, ''), 'admin') END`,
          [crypto.randomUUID(), session.user.id, organizationId]);
        if (!result.rowCount) throw new APIError("BAD_REQUEST", { message: "Workspace not found" });
      }),
    },
    advanced: {
      useSecureCookies: production,
      crossSubDomainCookies: {
        enabled: Boolean(process.env.AUTH_COOKIE_DOMAIN),
        domain: process.env.AUTH_COOKIE_DOMAIN,
      },
    },
    plugins: [
      jwt({
        schema: { jwks: { modelName: "ba_jwks" } },
        jwks: { keyPairConfig: { alg: "RS256" } },
        jwt: {
          issuer: baseURL, audience: process.env.AUTH_API_AUDIENCE || "netgarage-api", expirationTime: "5m",
          definePayload: ({ user }) => ({ email: user.email, email_verified: user.emailVerified, name: user.name }),
        },
      }),
      organization({
        allowUserToCreateOrganization: false,
        schema: {
          organization: { modelName: "ba_organization" }, member: { modelName: "ba_member" },
          invitation: { modelName: "ba_invitation" },
        },
      }),
      twoFactor({ issuer: "NetGarage", schema: { twoFactor: { modelName: "ba_two_factor" } } }),
      sso({
        modelName: "ba_sso_provider",
        domainVerification: { enabled: true },
        resolveUser: async (input, { database }) => {
          const provider = await database.findOne<{ organizationId?: string; domainVerified?: boolean; domain: string }>({
            model: "ssoProvider", where: [{ field: "providerId", value: input.providerId }],
          });
          if (!provider?.organizationId || !provider.domainVerified || !input.providerUser.emailVerified) {
            return { action: "reject", code: "SSO_NOT_VERIFIED", message: "A verified workspace SSO connection is required" };
          }
          const email = input.providerUser.email.trim().toLowerCase();
          if (!provider.domain.split(",").some(domain => domain.trim().toLowerCase() === email.split("@")[1])) {
            return { action: "reject", code: "SSO_DOMAIN_MISMATCH" };
          }
          const user = await database.findOne<{ id: string }>({
            model: "user", where: [{ field: "email", value: input.providerUser.email.trim().toLowerCase() }],
          });
          const member = user && await database.findOne({
            model: "member", where: [{ field: "organizationId", value: provider.organizationId }, { field: "userId", value: user.id }],
          });
          if (!user || !member) return { action: "reject", code: "SSO_MEMBERSHIP_REQUIRED", message: "Ask your workspace administrator for an account" };
          const binding = await pool.query("SELECT subject FROM auth_identities WHERE subject = $1 AND tenant_id::text = $2", [user.id, provider.organizationId]);
          if (binding.rowCount !== 1) return { action: "reject", code: "SSO_TENANT_MISMATCH" };
          return { action: "link", userId: user.id, profile: "preserve" };
        },
        providersLimit: (user) => isPlatformAdmin(user.email) ? 100 : 0,

      }),
    ],
  });
  issueToken = (headers) => auth.api.getToken({ headers });
  return { auth, pool };
}
