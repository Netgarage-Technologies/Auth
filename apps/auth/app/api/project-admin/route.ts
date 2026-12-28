import { getAuthServer, getIdentityPool } from "@netgarage/auth/server";
import { Companies, authOrigin } from "@netgarage/auth/company-store";
import {
  createProjectPool,
  projectCredentials,
  projectOrigin,
  projectSlug,
  verifyProjectDatabase,
} from "@netgarage/auth/projects";

export const runtime = "nodejs";
const reply = (value: unknown, status = 200) =>
  Response.json(value, { status, headers: { "Cache-Control": "no-store" } });
async function handler(request: Request) {
  if (process.env.AUTH_PROJECTS_ENABLED !== "1") return reply({}, 404);
  if (
    request.method === "POST" &&
    request.headers.get("origin") !== authOrigin()
  )
    return reply({}, 403);
  const session = await getAuthServer().api.getSession({
    headers: request.headers,
  });
  const operators = (process.env.AUTH_PROVIDER_ADMIN_EMAILS || "")
    .split(",")
    .map((email) => email.trim().toLowerCase());
  if (
    !session?.user.emailVerified ||
    !operators.includes(session.user.email.toLowerCase())
  )
    return reply({}, 403);
  const pool = getIdentityPool();
  try {
    await new Companies(pool).active(pool, {
      id: session.user.id,
      email: session.user.email,
      verified: true,
    });
  } catch {
    return reply({}, 403);
  }
  if (request.method === "GET") {
    const projects = await pool.query(
      "SELECT slug,name,origin,enabled,netgarage_login FROM company_identity.auth_project ORDER BY slug",
    );
    return reply(projects.rows);
  }
  if (Date.now() - new Date(session.session.createdAt).getTime() > 600000)
    return reply({ error: "Sign in again before editing projects." }, 403);
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return reply({}, 415);
  const reader = request.body?.getReader();
  const chunks: Buffer[] = [];
  let length = 0;
  if (reader)
    for (;;) {
      const chunk = await reader.read();
      if (chunk.done) break;
      length += chunk.value.byteLength;
      if (length > 4096) {
        await reader.cancel();
        return reply({}, 413);
      }
      chunks.push(Buffer.from(chunk.value));
    }
  const raw = Buffer.concat(chunks).toString("utf8");
  try {
    const { slug, name, origin, enabled, netgarageLogin } = JSON.parse(raw);
    const id = projectSlug.parse(slug);
    if (
      typeof enabled !== "boolean" ||
      typeof netgarageLogin !== "boolean" ||
      typeof name !== "string" ||
      !name.trim() ||
      name.length > 80 ||
      /[\u0000-\u001f]/.test(name) ||
      typeof origin !== "string" ||
      origin.length > 255
    )
      throw Error();
    const application = projectOrigin(origin);
    if (enabled) {
      const credentials = projectCredentials(id);
      if (netgarageLogin && !credentials.oauth)
        return reply(
          {
            error:
              "Register and configure the project's central OIDC client first.",
          },
          400,
        );
      if (netgarageLogin && credentials.oauth) {
        const client = (
          await pool.query(
            `SELECT 1 FROM ba_oauth_client
          WHERE "clientId"=$1 AND client_type='client_project' AND NOT coalesce(disabled,false)
          AND NOT coalesce("skipConsent",false) AND "tokenEndpointAuthMethod"='client_secret_basic'
          AND "redirectUris" = jsonb_build_array($2::text)`,
            [
              credentials.oauth.id,
              application + "/api/auth/callback/netgarage",
            ],
          )
        ).rowCount;
        if (!client)
          return reply(
            {
              error:
                "Use an external OIDC client registered solely for this project's callback.",
            },
            400,
          );
      }
      const database = createProjectPool(credentials);
      try {
        await verifyProjectDatabase(database, id);
      } finally {
        await database.end();
      }
    }
    const result = await pool.query(
      `WITH changed AS (INSERT INTO company_identity.auth_project(slug,name,origin,enabled,netgarage_login,created_by)
      VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT(slug) DO UPDATE
      SET enabled=excluded.enabled,name=excluded.name,netgarage_login=excluded.netgarage_login
      WHERE auth_project.origin=excluded.origin RETURNING slug)
      INSERT INTO company_identity.audit(id,actor,action,target,request_id)
      SELECT gen_random_uuid(),$6,CASE WHEN $4 THEN 'project.saved' ELSE 'project.disabled' END,slug,gen_random_uuid() FROM changed`,
      [id, name.trim(), application, enabled, netgarageLogin, session.user.id],
    );
    if (!result.rowCount)
      return reply(
        {
          error:
            "Project origin is fixed. Create a separate project for another origin.",
        },
        409,
      );
    return reply({ slug: id });
  } catch {
    return reply(
      {
        error:
          "Check the project settings, dedicated database setup and origin uniqueness.",
      },
      400,
    );
  }
}
export { handler as GET, handler as POST };
