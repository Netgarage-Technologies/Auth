import { AsyncLocalStorage } from "node:async_hooks";
import { APIError } from "better-auth/api";
import type { Pool } from "pg";
import { roles } from "./roles";

type RequestPolicy = {
  client: string;
  organization?: string;
  grant?: Awaited<ReturnType<typeof resolveAccess>>;
};
const policy = new AsyncLocalStorage<RequestPolicy>();
const denied = () => {
  throw new APIError("FORBIDDEN", {
    message: "Application or organization access unavailable",
  });
};
export async function resolveAccess(
  pool: Pool,
  client: string,
  user: string,
  selected?: string,
) {
  const info = (
    await pool.query(
      'SELECT client_type,verified,product,disabled,identity_only,scopes,"skipConsent","requirePKCE" FROM ba_oauth_client WHERE "clientId"=$1',
      [client],
    )
  ).rows[0];
  if (!info || info.disabled) return denied();
  if (info.identity_only) {
    if (
      info.client_type !== "first_party" || !info.verified || !info.product ||
      !info.skipConsent || !info.requirePKCE || !Array.isArray(info.scopes) ||
      !info.scopes.includes("openid") ||
      info.scopes.some((s: string) => !["openid", "profile", "email"].includes(s))
    ) return denied();
    const suspended = await pool.query("SELECT 1 FROM company_identity.user_status WHERE user_id=$1 AND NOT active", [user]);
    if (suspended.rowCount) return denied();
    return;
  }
  if (info.client_type !== "first_party") return;
  if (!info.verified || !info.product) return denied();
  const result = await pool.query(
    `SELECT o.id,m.role,o."ngVersion" version,r.permission
 FROM ba_organization o JOIN ba_member m ON m."organizationId"=o.id
 JOIN company_identity.company_application ca ON ca.company_id=o."ngId" AND ca.enabled
 JOIN company_identity.application a ON a.registered_client_id=ca.client_id AND a.active
 JOIN ba_user u ON u.id=m."userId" AND u."emailVerified"
 LEFT JOIN ba_organization_role r ON r."organizationId"=o.id AND r.role=m.role
 WHERE m."userId"=$1 AND ca.client_id=$2 AND o."ngStatus"='active'
 AND NOT EXISTS(SELECT FROM company_identity.user_status WHERE user_id=$1 AND NOT active)
 AND ($3::text IS NULL OR o.id=$3) ORDER BY o.id LIMIT 2`,
    [user, client, selected || null],
  );
  if (result.rowCount !== 1) return denied();
  const row = result.rows[0];
  const permissions = Object.hasOwn(roles, row.role)
    ? roles[row.role as keyof typeof roles].statements
    : JSON.parse(row.permission || "{}");
  const actions = permissions[info.product];
  if (
    !Array.isArray(actions) ||
    !actions.includes(
      ["billing", "webhooks"].includes(info.product) ? "read" : "access",
    )
  )
    return denied();
  return {
    organization_id: row.id,
    organization_role: row.role,
    organization_version: String(row.version),
    permissions: actions,
  };
}

export function providerPolicy(pool: Pool) {
  return {
    postLogin: {
      page: "/companies",
      shouldRedirect: async ({
        user,
        session,
      }: {
        user: { id: string };
        session: { id: string };
      }) => {
        const ctx = policy.getStore();
        if (!ctx) return denied();
        const active = (
          await pool.query(
            'SELECT "activeOrganizationId" FROM ba_session WHERE id=$1 AND "userId"=$2',
            [session.id, user.id],
          )
        ).rows[0];
        if (!active) return denied();
        const grant = await resolveAccess(
          pool,
          ctx.client,
          user.id,
          active.activeOrganizationId,
        );
        if (grant) {
          ctx.organization = grant.organization_id;
          await pool.query(
            'UPDATE ba_session SET "activeOrganizationId"=$1 WHERE id=$2 AND "userId"=$3',
            [ctx.organization, session.id, user.id],
          );
        }
        return false;
      },
      consentReferenceId: async () => policy.getStore()?.organization,
    },
    customIdTokenClaims: async () => policy.getStore()?.grant ?? {},
    customTokenResponseFields: async ({
      user,
      verificationValue,
    }: {
      user?: { id: string } | null;
      verificationValue?: {
        referenceId?: string;
        query?: { client_id?: string };
      };
    }) => {
      const ctx = policy.getStore();
      if (!user || !ctx?.client) return denied();
      if (
        verificationValue?.query?.client_id &&
        ctx.client !== verificationValue.query.client_id
      )
        return denied();
      ctx.grant = await resolveAccess(
        pool,
        ctx.client,
        user.id,
        verificationValue?.referenceId,
      );
      return ctx.grant ?? {};
    },
  };
}
export function withPolicy(
  pool: Pool,
  handler: (r: Request) => Promise<Response>,
) {
  return async (request: Request) => {
    const url = new URL(request.url);
    let client = url.searchParams.get("client_id") || "";
    if (request.method === "POST") {
      const type = request.headers.get("content-type") || "";
      const body = type.includes("application/json")
        ? await request
            .clone()
            .json()
            .catch(() => null)
        : type.includes("application/x-www-form-urlencoded")
          ? Object.fromEntries(
              new URLSearchParams(await request.clone().text()),
            )
          : null;
      const basic = request.headers.get("authorization");
      if (basic && !url.pathname.endsWith("/oauth2/token") && body?.oauth_query)
        return new Response(null, { status: 400 });
      client = basic?.startsWith("Basic ")
        ? Buffer.from(basic.slice(6), "base64").toString().split(":")[0]
        : new URLSearchParams(body?.oauth_query || "").get("client_id") ||
          body?.client_id ||
          client;
      if (body?.client_id && body.client_id !== client)
        return new Response(null, { status: 400 });
      if (
        body?.skip_consent ||
        body?.require_pkce === false ||
        body?.identity_only !== undefined || body?.identityOnly !== undefined || body?.verified !== undefined ||
        body?.client_type
      )
        return new Response(null, { status: 403 });
    }
    if (url.pathname.endsWith("/oauth2/authorize")) {
      const q = url.searchParams;
      const row = (
        await pool.query(
          'SELECT client_type,"redirectUris" FROM ba_oauth_client WHERE "clientId"=$1 AND NOT coalesce(disabled,false)',
          [client],
        )
      ).rows[0];
      if (
        !row ||
        !row.redirectUris.includes(q.get("redirect_uri")) ||
        q.get("code_challenge_method") !== "S256" ||
        !q.get("code_challenge") ||
        [...q.keys()].some((k) => k !== "resource" && q.getAll(k).length > 1)
      )
        return Response.json({ error: "invalid_request" }, { status: 400 });
      if (
        row.client_type === "client_project" &&
        q.get("prompt")?.split(" ").includes("none")
      )
        return Response.json({ error: "consent_required" }, { status: 400 });
      if (
        row.client_type === "client_project" &&
        !q.get("prompt")?.split(" ").includes("none")
      ) {
        q.set(
          "prompt",
          [
            ...new Set([
              ...(q.get("prompt") || "").split(" ").filter(Boolean),
              "consent",
            ]),
          ].join(" "),
        );
        request = new Request(url, request);
      }
    }
    return policy.run({ client }, () => handler(request));
  };
}
