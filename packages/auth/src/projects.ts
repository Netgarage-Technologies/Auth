import { Pool } from "pg";
import { timingSafeEqual } from "node:crypto";
import { betterAuth } from "better-auth";
import { genericOAuth } from "better-auth/plugins";
import { z } from "zod";
import { databaseConnectionConfig } from "./database-config";
import { sendAuthEmail } from "./email";

export const projectSlug = z.string().regex(/^[a-z][a-z0-9-]{2,39}$/);
export const projectPath = "/api/auth";
const credentialsSchema = z.object({
  database: z.url({ protocol: /^postgres(ql)?$/ }),
  ca: z.string().optional(),
  secret: z.string().min(32),
  proxyKey: z.string().regex(/^[A-Za-z0-9_-]{43,128}$/),
  oauth: z
    .object({ id: z.string().min(1), secret: z.string().min(1) })
    .optional(),
});
type Credentials = z.infer<typeof credentialsSchema>;
export type Project = {
  slug: string;
  name: string;
  origin: string;
  enabled: boolean;
  netgarage_login: boolean;
};

export function projectCredentials(slug: string) {
  const all = JSON.parse(process.env.AUTH_PROJECT_DATABASES || "{}");
  return credentialsSchema.parse(
    Object.hasOwn(all, slug) ? all[slug] : undefined,
  );
}
export function projectOrigin(value: string) {
  const url = new URL(value);
  if (url.origin !== value || url.username || url.password)
    throw Error("Enter an exact web origin");
  if (
    url.protocol !== "https:" &&
    !(
      process.env.NODE_ENV !== "production" &&
      url.protocol === "http:" &&
      ["localhost", "127.0.0.1"].includes(url.hostname)
    )
  )
    throw Error("HTTPS is required");
  if (
    url.origin ===
    new URL(process.env.BETTER_AUTH_URL || "http://localhost:3010").origin
  )
    throw Error("Use your application origin");
  return url.origin;
}

export function createProjectPool(credentials: Credentials) {
  const config = databaseConnectionConfig(credentials.database, credentials.ca);
  if (process.env.NODE_ENV === "production" && !config.ssl) {
    const url = new URL(credentials.database);
    for (const parameter of [
      "ssl",
      "sslmode",
      "sslrootcert",
      "sslcert",
      "sslkey",
    ])
      url.searchParams.delete(parameter);
    config.connectionString = url.href;
    config.ssl = { rejectUnauthorized: true };
  }
  const pool = new Pool({
    ...config,
    max: 2,
    idleTimeoutMillis: 5000,
    connectionTimeoutMillis: 5000,
    statement_timeout: 8000,
  });
  pool.on("error", () =>
    console.error("Project database idle connection failed"),
  );
  return pool;
}

export function createProjectAuth(
  project: Project,
  credentials: Credentials,
  pool: Pool,
  mail = sendAuthEmail,
) {
  if (project.netgarage_login && !credentials.oauth)
    throw Error("Project OIDC credentials missing");
  const subject = project.name.replace(/[\r\n]/g, " ");
  const issuerOrigin = new URL(
    process.env.BETTER_AUTH_URL || "http://localhost:3010",
  ).origin;
  return betterAuth({
    appName: project.name,
    baseURL: project.origin,
    basePath: projectPath,
    trustedOrigins: [project.origin],
    secret: credentials.secret,
    database: pool,
    advanced: {
      cookiePrefix: "ng-" + project.slug,
      useSecureCookies: project.origin.startsWith("https:"),
    },
    session: { freshAge: 600 },
    databaseHooks: {
      session: {
        create: {
          before: async (session) => {
            const active = await pool.query(
              'SELECT 1 FROM public."user" WHERE id=$1 AND NOT ng_suspended',
              [session.userId],
            );
            return active.rowCount ? undefined : false;
          },
        },
      },
    },
    rateLimit: {
      enabled: true,
      storage: "database",
      max: 60,
      window: 60,
      customRules: {
        "/sign-in/email": { window: 60, max: 8 },
        "/sign-up/email": { window: 60, max: 5 },
        "/request-password-reset": { window: 300, max: 3 },
      },
    },
    account: {
      accountLinking: { enabled: false },
      storeAccountCookie: false,
      encryptOAuthTokens: true,
    },
    user: {
      validateUserInfo: ({ user, source }) =>
        source.oauth && !user.emailVerified
          ? {
              error: "verified_email_required",
              errorDescription: "Verify your NetGarage email first.",
            }
          : undefined,
    },
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: true,
      minPasswordLength: 12,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: ({ user, url }) =>
        mail(user.email, subject + " password reset", url),
    },
    emailVerification: {
      sendOnSignUp: true,
      sendVerificationEmail: ({ user, url }) =>
        mail(user.email, "Verify your email for " + subject, url),
    },
    plugins:
      project.netgarage_login && credentials.oauth
        ? [
            genericOAuth({
              config: [
                {
                  providerId: "netgarage",
                  clientId: credentials.oauth.id,
                  clientSecret: credentials.oauth.secret,
                  discoveryUrl:
                    issuerOrigin + "/.well-known/openid-configuration",
                  requireIdTokenVerification: true,
                  authentication: "basic",
                  pkce: true,
                  disableProviderLogout: true,
                  scopes: ["openid", "profile", "email"],
                },
              ],
            }),
          ]
        : [],
  });
}

export async function verifyProjectDatabase(
  pool: Pool,
  slug: string,
  requireReady = true,
) {
  const binding = await pool.query(
    "SELECT project_slug, ready FROM public.netgarage_project_binding",
  );
  if (
    binding.rowCount !== 1 ||
    binding.rows[0].project_slug !== slug ||
    (requireReady && !binding.rows[0].ready)
  )
    throw Error("Project database binding mismatch");
}
const routes = new Map([
  ["sign-up/email", "POST"],
  ["sign-in/email", "POST"],
  ["sign-out", "POST"],
  ["verify-email", "GET"],
  ["send-verification-email", "POST"],
  ["get-session", "GET"],
  ["request-password-reset", "POST"],
  ["reset-password", "POST"],
  ["reset-password/callback", "GET"],
  ["sign-in/social", "POST"],
  ["callback/netgarage", "GET"],
]);
const json = (error: string, status: number) =>
  Response.json(
    { error },
    { status, headers: { "Cache-Control": "no-store" } },
  );
export async function projectRequest(
  control: Pool,
  request: Request,
  slug: string,
  path: string[],
) {
  if (!projectSlug.safeParse(slug).success)
    return json("Project unavailable", 404);
  const route = path.join("/");
  const endpoint =
    route.startsWith("reset-password/") &&
    path.length === 2 &&
    /^[\w-]{1,256}$/.test(path[1])
      ? "reset-password/callback"
      : route;
  if (routes.get(endpoint) !== request.method)
    return json("Unknown authentication endpoint", 404);
  const provided = request.headers.get("x-netgarage-project-key") || "";
  try {
    let credentials: Credentials;
    try {
      credentials = projectCredentials(slug);
    } catch {
      return json("Project unavailable", 404);
    }
    const key = Buffer.from(provided);
    const expected = Buffer.from(credentials.proxyKey);
    if (key.length !== expected.length || !timingSafeEqual(key, expected))
      return json("Project unavailable", 404);
    const project = (
      await control.query<Project>(
        "SELECT slug,name,origin,enabled,netgarage_login FROM company_identity.auth_project WHERE slug=$1 AND enabled",
        [slug],
      )
    ).rows[0];
    if (!project) return json("Project unavailable", 404);
    projectOrigin(project.origin);
    if (
      request.method === "POST" &&
      request.headers.get("origin") !== project.origin
    )
      return json("Invalid origin", 403);
    if (
      !project.netgarage_login &&
      (route === "sign-in/social" || route === "callback/netgarage")
    )
      return json("Provider unavailable", 404);
    const headers = new Headers();
    for (const name of [
      "origin",
      "content-type",
      "sec-fetch-site",
      "sec-fetch-mode",
      "sec-fetch-dest",
    ]) {
      const value = request.headers.get(name);
      if (value) headers.set(name, value);
    }
    const cookies = (request.headers.get("cookie") || "")
      .split(";")
      .map((cookie) => cookie.trim())
      .filter(
        (cookie) =>
          cookie.startsWith("ng-" + slug + ".") ||
          cookie.startsWith("__Secure-ng-" + slug + "."),
      );
    if (cookies.length) headers.set("cookie", cookies.join("; "));
    let body: string | undefined;
    if (request.method === "POST") {
      if (!headers.get("content-type")?.startsWith("application/json"))
        return json("JSON required", 415);
      const reader = request.body?.getReader();
      const chunks: Buffer[] = [];
      let length = 0;
      if (reader)
        for (;;) {
          const chunk = await reader.read();
          if (chunk.done) break;
          length += chunk.value.byteLength;
          if (length > 16384) {
            await reader.cancel();
            return json("Request too large", 413);
          }
          chunks.push(Buffer.from(chunk.value));
        }
      body = Buffer.concat(chunks).toString("utf8");
    }
    const url = new URL(projectPath + "/" + route, project.origin);
    // Validate each segment before constructing the upstream URL.
    if (url.pathname !== projectPath + "/" + route)
      return json("Invalid endpoint", 400);
    url.search = new URL(request.url).search;
    const database = createProjectPool(credentials);
    try {
      await verifyProjectDatabase(database, slug);
      const auth = createProjectAuth(project, credentials, database);
      const response = await auth.handler(
        new Request(url, { method: request.method, headers, body }),
      );
      const result = new Headers(response.headers);
      result.set("Cache-Control", "no-store");
      return new Response(response.body, {
        status: response.status,
        headers: result,
      });
    } finally {
      await database.end();
    }
  } catch {
    return json("Project authentication unavailable", 503);
  }
}
