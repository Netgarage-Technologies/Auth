import { createHash } from "node:crypto";
import { getIdentityPool } from "@netgarage/auth/server";
export async function GET(req: Request) {
  const reply = (data: unknown, status = 200) =>
    Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
  if (process.env.AUTH_COMPANIES_ENABLED !== "1") return reply({}, 404);
  const key = req.headers
    .get("authorization")
    ?.match(/^Bearer ([A-Za-z0-9_-]{43,128})$/)?.[1];
  const id = new URL(req.url).searchParams.get("organization_id");
  if (!key || req.headers.has("origin") || req.headers.has("cookie"))
    return reply({}, 401);
  if (!id || !/^[0-9a-f-]{36}$/.test(id)) return reply({}, 400);
  const result = await getIdentityPool().query(
    `SELECT o.id organization_id,o."ngVersion" version,o."ngStatus" status,
 CASE WHEN o."ngStatus"='active' THEN (SELECT jsonb_agg(jsonb_build_object('sub',m."userId",'role',m.role,'active',coalesce(s.active,true)))
 FROM ba_member m LEFT JOIN company_identity.user_status s ON s.user_id=m."userId" WHERE m."organizationId"=o.id) ELSE '[]'::jsonb END members
 FROM company_identity.service_key k JOIN ba_oauth_client c ON c."clientId"=k.client_id
 JOIN company_identity.application a ON a.registered_client_id=c."clientId"
 JOIN company_identity.company_application ca ON ca.client_id=a.client_id
 JOIN ba_organization o ON o."ngId"=ca.company_id
 WHERE k.organization_id=o."ngId" AND k.digest=$1 AND k.revoked_at IS NULL AND k.expires_at>now() AND o.id=$2 AND ca.enabled AND a.active AND c.verified AND NOT coalesce(c.disabled,false)
 AND (c.client_type='first_party' OR EXISTS(SELECT FROM ba_oauth_consent g JOIN ba_member owner ON owner."userId"=g."userId" AND owner."organizationId"=o.id AND owner.role='owner' LEFT JOIN company_identity.user_status us ON us.user_id=owner."userId" WHERE coalesce(us.active,true) AND g."clientId"=c."clientId" AND g.scopes ? 'organizations:read'))`,
    [createHash("sha256").update(key).digest("hex"), id],
  );
  return result.rowCount
    ? reply({ ...result.rows[0], max_age_seconds: 60 })
    : reply({}, 403);
}
