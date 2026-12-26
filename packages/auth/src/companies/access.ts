import { randomUUID } from "node:crypto";
import {
  Companies,
  CompanyError,
  issuer,
  text,
  uuid,
  type Actor,
} from "./store";

export async function introspectAccessToken(
  provider: { handler: (request: Request) => Promise<Response> },
  basic: string,
  token: string,
) {
  // Basic authentication in this library reads ctx.request, not headers alone.
  const response = await provider.handler(
    new Request(`${issuer()}/oauth2/introspect`, {
      method: "POST",
      headers: {
        Authorization: basic,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({ token, token_type_hint: "access_token" }),
    }),
  );
  if (!response.ok)
    throw new CompanyError(
      [401, 403].includes(response.status)
        ? 401
        : response.status === 429
          ? 429
          : 503,
      "Provider introspection unavailable or denied",
    );
  return (await response.json()) as Record<string, unknown>;
}
export async function applicationIdentity(
  request: Request,
  store: Companies,
  introspect: (
    basic: string,
    token: string,
  ) => Promise<Record<string, unknown>>,
) {
  if (request.headers.has("cookie") || request.headers.has("origin"))
    throw new CompanyError(403, "Server-to-server requests required");
  const basic = request.headers.get("authorization") || "";
  const token = request.headers.get("x-netgarage-access-token") || "";
  if (
    !basic.startsWith("Basic ") ||
    basic.length > 2048 ||
    !token ||
    token.length > 8192
  )
    throw new CompanyError(
      401,
      "Client authentication and user access token required",
    );
  const claims = await introspect(basic, token).catch((error) => {
    if (error instanceof CompanyError) throw error;
    throw new CompanyError(503, "Identity provider temporarily unavailable");
  });
  if (
    claims.active !== true ||
    claims.iss !== issuer() ||
    typeof claims.client_id !== "string" ||
    typeof claims.sub !== "string" ||
    typeof claims.scope !== "string" ||
    !claims.scope
      .split(" ")
      .some((s) => ["companies:read", "organizations:read"].includes(s)) ||
    typeof claims.exp !== "number" ||
    claims.exp * 1000 <= Date.now()
  ) {
    throw new CompanyError(401, "Active consented company access required");
  }
  const client = decodeURIComponent(
    Buffer.from(basic.slice(6), "base64").toString().split(":")[0],
  );
  if (client !== claims.client_id)
    throw new CompanyError(403, "Token client mismatch");
  const app = await store.pool.query(
    `SELECT a.client_id FROM company_identity.application a JOIN ba_oauth_client c ON c."clientId"=a.client_id WHERE a.client_id=$1 AND a.active AND a.registered_client_id IS NOT NULL AND NOT COALESCE(c.disabled,false) AND COALESCE(c."subjectType",'public')='public'`,
    [client],
  );
  if (!app.rowCount) throw new CompanyError(403, "Application unavailable");
  const result = await store.pool.query(
    'SELECT id,email,"emailVerified" FROM ba_user WHERE id=$1',
    [claims.sub],
  );
  const user = result.rows[0];
  if (!user) throw new CompanyError(401, "Account unavailable");
  const actor: Actor = {
    id: user.id,
    email: user.email,
    verified: user.emailVerified,
  };
  await store.active(store.pool, actor);
  await store.limit(store.pool, `application:${client}:${actor.id}`, 120, 60);
  return { client, actor };
}
export async function accessSnapshot(
  store: Companies,
  client: string,
  actor: Actor,
  company?: string,
  includeMembers = false,
) {
  await store.active(store.pool, actor);
  const rows = (
    await store.pool.query(
      `SELECT c.id,c.name,c.status,c.version,m.role,ca.enabled${
        includeMembers
          ? `, CASE WHEN ca.enabled AND c.status='active' THEN (
      SELECT COALESCE(jsonb_agg(jsonb_build_object('sub',cm.user_id,'role',cm.role,'user_active',COALESCE(us.active,true),'user_version',COALESCE(us.version,1)::text)), '[]'::jsonb)
      FROM company_identity.membership cm LEFT JOIN company_identity.user_status us ON us.user_id=cm.user_id WHERE cm.company_id=c.id) ELSE '[]'::jsonb END AS members`
          : ""
      } FROM company_identity.company c
    JOIN company_identity.membership m ON m.company_id=c.id AND m.user_id=$2
    JOIN company_identity.company_application ca ON ca.company_id=c.id AND ca.client_id=$1
    JOIN company_identity.application a ON a.client_id=ca.client_id
    JOIN ba_oauth_client oc ON oc."clientId"=a.client_id
    WHERE ca.enabled AND ($3::uuid IS NULL OR c.id=$3) AND a.active AND a.registered_client_id IS NOT NULL AND NOT COALESCE(oc.disabled,false)
    AND NOT EXISTS(SELECT 1 FROM company_identity.user_status WHERE user_id=$2 AND NOT active) ORDER BY c.id LIMIT 100`,
      [client, actor.id, company ? uuid(company) : null],
    )
  ).rows;
  if (company && !rows.length)
    throw new CompanyError(404, "Membership unavailable");
  return {
    issuer: issuer(),
    sub: actor.id,
    user_active: true,
    checked_at: new Date().toISOString(),
    max_age_seconds: 60,
    companies: rows.map((row) => ({
      id: row.id,
      name: row.name,
      role: row.role,
      company_active: row.status === "active",
      application_enabled: row.enabled,
      version: String(row.version),
      ...(includeMembers ? { members: row.members } : {}),
    })),
  };
}
export async function reconcileCompany(
  store: Companies,
  client: string,
  actor: Actor,
  company: string,
) {
  const snapshot = await accessSnapshot(store, client, actor, company, true);
  return {
    ...snapshot,
    members: snapshot.companies[0].members as {
      sub: string;
      role: string;
      user_active: boolean;
      user_version: string;
    }[],
  };
}
export async function suspend(
  store: Companies,
  operator: Actor,
  kind: "user" | "company",
  target: string,
  active: boolean,
  requestId: string,
) {
  if (!operator.operator)
    throw new CompanyError(403, "Provider operator required");
  return store.transaction(async (db) => {
    await store.active(db, operator);
    if (kind === "company") {
      const company = await db.query(
        "SELECT id FROM company_identity.company WHERE id=$1 FOR UPDATE",
        [uuid(target)],
      );
      if (!company.rowCount) throw new CompanyError(404, "Company unavailable");
      await db.query(
        "UPDATE company_identity.company SET status=$2 WHERE id=$1",
        [target, active ? "active" : "suspended"],
      );
      await store.emit(
        db,
        operator,
        target,
        active ? "company.reactivated" : "company.suspended",
        target,
        requestId,
      );
    } else {
      if (target === operator.id && !active)
        throw new CompanyError(
          409,
          "Operators cannot suspend their own account",
        );
      const user = await db.query(
        "SELECT id FROM ba_user WHERE id=$1 FOR UPDATE",
        [text(target, 256)],
      );
      if (!user.rowCount) throw new CompanyError(404, "User unavailable");
      await db.query('UPDATE ba_user SET "updatedAt"=now() WHERE id=$1', [
        target,
      ]);
      await db.query(
        "INSERT INTO company_identity.user_status(user_id,active,version) VALUES($1,$2,2) ON CONFLICT(user_id) DO UPDATE SET active=excluded.active,version=company_identity.user_status.version+1",
        [target, active],
      );
      if (!active) {
        await db.query('DELETE FROM ba_oauth_access_token WHERE "userId"=$1', [
          target,
        ]);
        await db.query('DELETE FROM ba_oauth_refresh_token WHERE "userId"=$1', [
          target,
        ]);
        await db.query('DELETE FROM ba_session WHERE "userId"=$1', [target]);
      }
      const companies = await db.query(
        "SELECT c.id FROM company_identity.company c JOIN company_identity.membership m ON m.company_id=c.id WHERE m.user_id=$1 ORDER BY c.id FOR UPDATE OF c",
        [target],
      );
      for (const company of companies.rows)
        await store.emit(
          db,
          operator,
          company.id,
          active ? "user.reactivated" : "user.suspended",
          target,
          requestId,
        );
      await db.query(
        "INSERT INTO company_identity.audit(id,actor,action,target,request_id) VALUES($1,$2,$3,$4,$5)",
        [
          randomUUID(),
          operator.id,
          active ? "user.reactivated" : "user.suspended",
          target,
          requestId,
        ],
      );
    }
    return { ok: true };
  });
}
