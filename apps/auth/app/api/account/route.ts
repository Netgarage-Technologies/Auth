import { getAuthServer, getIdentityPool } from "@netgarage/auth/server";
import {
  Companies,
  authOrigin,
  companyEnabled,
} from "@netgarage/auth/company-store";
import { randomUUID } from "node:crypto";
async function account(req: Request) {
  const reply = (data: unknown, status = 200) =>
    Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
  if (!companyEnabled()) return reply({}, 404);
  if (req.method === "POST" && req.headers.get("origin") !== authOrigin())
    return reply({}, 403);
  const current = await getAuthServer().api.getSession({
    headers: req.headers,
  });
  if (!current?.user.emailVerified) return reply({}, 401);
  const actor = {
    id: current.user.id,
    verified: true,
    email: current.user.email,
  };
  const store = new Companies(getIdentityPool());
  await store.active(store.pool, actor);
  if (req.method === "GET") {
    const grants = await store.pool.query(
      `SELECT DISTINCT c.name,c."clientId" id,g.scopes FROM ba_oauth_consent g JOIN ba_oauth_client c ON c."clientId"=g."clientId" WHERE g."userId"=$1 AND c.client_type='client_project'`,
      [actor.id],
    );
    return reply({
      grants: grants.rows,
      companies: await store.list(actor),
      active: (
        await store.pool.query(
          'SELECT "activeOrganizationId" active FROM ba_session WHERE id=$1',
          [current.session.id],
        )
      ).rows[0]?.active,
    });
  }
  if (Date.now() - new Date(current.session.createdAt).getTime() > 600000)
    return reply({ error: "Sign in again to make this change." }, 403);
  const input = await req.json().catch(() => null);
  if (
    typeof input?.id !== "string" ||
    !["activate", "revoke"].includes(input.action)
  )
    return reply({}, 400);
  return store.transaction(async (db) => {
    await store.active(db, actor);
    if (input.action === "activate") {
      const org = await store.member(db, actor, input.id, true);
      await db.query(
        'UPDATE ba_session SET "activeOrganizationId"=$1 WHERE id=$2 AND "userId"=$3',
        [org.id, current.session.id, actor.id],
      );
    } else {
      for (const table of [
        "ba_oauth_access_token",
        "ba_oauth_refresh_token",
        "ba_oauth_consent",
      ])
        await db.query(
          `DELETE FROM ${table} WHERE "clientId"=$1 AND "userId"=$2`,
          [input.id, actor.id],
        );
    }
    await db.query(
      "INSERT INTO company_identity.audit_logs(id,actor,action,target,request_id) VALUES($1,$2,$3,$4,$5)",
      [
        randomUUID(),
        actor.id,
        "account." + input.action,
        input.id,
        randomUUID(),
      ],
    );
    return reply({ ok: true });
  });
}
export { account as GET, account as POST };
