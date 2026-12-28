import type { Pool } from "pg";
import { Companies, CompanyError, type Actor, text } from "./store";
import {
  createProjectPool,
  projectCredentials,
  projectSlug,
  verifyProjectDatabase,
} from "../projects";

async function directory<T>(
  store: Companies,
  slug: string | null,
  run: (db: Pool, users: string, sessions: string) => Promise<T>,
) {
  if (slug === null) return run(store.pool, "ba_user", "ba_session");
  if (
    process.env.AUTH_PROJECTS_ENABLED !== "1" ||
    !projectSlug.safeParse(slug).success ||
    !(
      await store.pool.query(
        "SELECT 1 FROM company_identity.auth_project WHERE slug=$1 AND enabled",
        [slug],
      )
    ).rowCount
  )
    throw new CompanyError(404, "Project unavailable");
  const db = createProjectPool(projectCredentials(slug));
  try {
    await verifyProjectDatabase(db, slug);
    return await run(db, 'public."user"', 'public."session"');
  } finally {
    await db.end();
  }
}

export async function dashboard(
  store: Companies,
  actor: Actor,
  query: URLSearchParams,
) {
  if (!actor.operator)
    throw new CompanyError(403, "Provider operator required");
  await store.active(store.pool, actor);
  const view = query.get("view");
  if (view === "access") return { allowed: true };
  const page = Number(query.get("page") || 0);
  const search = (query.get("q") || "").trim();
  if (
    !Number.isInteger(page) ||
    page < 0 ||
    page > 100000 ||
    search.length > 120
  )
    throw new CompanyError(400, "Invalid search");
  const values = [search, page * 20];
  const slug = query.get("project");
  if (slug !== null && view !== "users" && view !== "sessions")
    throw new CompanyError(400, "Invalid directory");
  const audit =
    "SELECT action,actor,target,created_at FROM company_identity.audit";
  const pool = store.pool;
  if (view === "overview") {
    const enabled = process.env.AUTH_PROJECTS_ENABLED === "1";
    const stats = (
      await pool.query(`SELECT
      (SELECT count(*)::int FROM ba_user) users,
      (SELECT count(*)::int FROM ba_session WHERE "expiresAt">now()) sessions,
      (SELECT count(*)::int FROM company_identity.company) companies,
      (SELECT count(*)::int FROM ba_oauth_client WHERE client_type='first_party') internal,
      (SELECT count(*)::int FROM ba_oauth_client WHERE client_type='client_project') external`)
    ).rows[0];
    const projects = enabled
      ? (
          await pool.query(
            "SELECT slug,name,origin,enabled,netgarage_login FROM company_identity.auth_project ORDER BY name,slug",
          )
        ).rows
      : [];
    const trend = (
      await pool.query(`
      WITH days AS (SELECT (now() AT TIME ZONE 'UTC')::date - generate_series(0,13) AS day),
      counts AS (SELECT (created_at AT TIME ZONE 'UTC')::date AS day,count(*)::int AS total
        FROM company_identity.audit WHERE action='session.created' AND created_at>=now()-interval '14 days' GROUP BY 1)
      SELECT days.day::text AS day,coalesce(total,0) AS total FROM days LEFT JOIN counts USING(day) ORDER BY days.day`)
    ).rows;
    return {
      ...stats,
      trend,
      projects,
      enabled,
      events: (
        await pool.query(audit + " ORDER BY created_at DESC,id DESC LIMIT 5")
      ).rows,
    };
  }
  let rows;
  if (view === "audit") {
    rows = (
      await pool.query(
        audit +
          ` WHERE strpos(lower(concat_ws(' ',actor,action,target)),lower($1))>0 ORDER BY created_at DESC,id DESC LIMIT 21 OFFSET $2`,
        values,
      )
    ).rows;
  } else if (view === "companies") {
    rows = (
      await pool.query(
        `SELECT id,name,status,created_at,(SELECT count(*)::int FROM company_identity.membership WHERE company_id=c.id) members
      FROM company_identity.company c WHERE strpos(lower(name),lower($1))>0 OR id::text=$1 ORDER BY name,id LIMIT 21 OFFSET $2`,
        values,
      )
    ).rows;
  } else if (view === "internal" || view === "external") {
    rows = (
      await pool.query(
        `SELECT "clientId" id,name,"redirectUris" redirect,scopes,disabled,verified,identity_only,product,"skipConsent" consent_skipped
      FROM ba_oauth_client WHERE client_type=$3 AND (strpos(lower(name),lower($1))>0 OR "clientId"=$1)
      ORDER BY name,"clientId" LIMIT 21 OFFSET $2`,
        [...values, view === "internal" ? "first_party" : "client_project"],
      )
    ).rows;
  } else if (view === "users" || view === "sessions") {
    rows = await directory(store, slug, async (db, users, sessions) => {
      const filter =
        "strpos(lower(concat_ws(' ',u.name,u.email)),lower($1))>0 OR u.id=$1";
      const sql =
        view === "sessions"
          ? `SELECT s.id,u.name,u.email,s."createdAt" created_at,s."expiresAt" expires,s."userAgent" device FROM ${sessions} s
          JOIN ${users} u ON u.id=s."userId" WHERE s."expiresAt">now() AND (${filter}) ORDER BY s."createdAt" DESC,s.id`
          : `SELECT u.id,u.name,u.email,u."emailVerified" verified,u."createdAt" created_at,
          ${slug ? "NOT u.ng_suspended" : "NOT EXISTS(SELECT FROM company_identity.user_status WHERE user_id=u.id AND NOT active)"} active,
          (SELECT count(*)::int FROM ${sessions} s WHERE s."userId"=u.id AND s."expiresAt">now()) sessions
          FROM ${users} u WHERE ${filter} ORDER BY u."createdAt" DESC,u.id`;
      return (await db.query(sql + " LIMIT 21 OFFSET $2", values)).rows;
    });
  } else throw new CompanyError(400, "Unknown view");
  return { rows: rows.slice(0, 20), more: rows.length > 20 };
}

export async function manageAccess(
  store: Companies,
  actor: Actor,
  input: Record<string, unknown>,
  requestId: string,
) {
  if (!actor.operator)
    throw new CompanyError(403, "Provider operator required");
  const target = text(input.target, 256);
  const project = input.project === undefined ? null : text(input.project, 40);
  return store.transaction(async (db) => {
    await store.active(db, actor);
    const log = async (action: string) =>
      db.query(
        "INSERT INTO company_identity.audit(id,actor,action,target,request_id) VALUES(gen_random_uuid(),$1,$2,$3,$4)",
        [
          actor.id,
          action,
          project ? project + "/" + target : target,
          requestId,
        ],
      );
    if (
      input.action === "client" &&
      typeof input.active === "boolean" &&
      !project
    ) {
      const updated = await db.query(
        'UPDATE ba_oauth_client SET disabled=$2 WHERE "clientId"=$1 AND coalesce(disabled,false)<>$2 RETURNING id',
        [target, !input.active],
      );
      if (!updated.rowCount)
        throw new CompanyError(
          409,
          "Registration changed. Refresh and try again.",
        );
      if (!input.active) {
        await db.query(
          'DELETE FROM ba_oauth_access_token WHERE "clientId"=$1',
          [target],
        );
        await db.query(
          'DELETE FROM ba_oauth_refresh_token WHERE "clientId"=$1',
          [target],
        );
      }
      await log(input.active ? "client.enabled" : "client.disabled");
    } else if (
      input.action === "projectStatus" &&
      project &&
      typeof input.active === "boolean"
    ) {
      const result = await directory(store, project, (pool, users) =>
        pool.query(
          `UPDATE ${users} SET ng_suspended=$2,"updatedAt"=now() WHERE id=$1 AND ng_suspended<>$2`,
          [target, !input.active],
        ),
      );
      if (!result.rowCount)
        throw new CompanyError(409, "Account changed. Refresh and try again.");
      await log(
        input.active ? "project.user.reactivated" : "project.user.suspended",
      );
    } else if (input.action === "revoke" || input.action === "revokeAll") {
      const column = input.action === "revoke" ? "id" : '"userId"';
      const remove = (table: string) =>
        `DELETE FROM ${table} WHERE ${column}=$1 AND "expiresAt">now()`;
      const result = project
        ? await directory(store, project, (pool, _, table) =>
            pool.query(remove(table), [target]),
          )
        : await db.query(remove("ba_session"), [target]);
      if (!result.rowCount)
        throw new CompanyError(409, "No active sessions found.");
      await log(
        input.action === "revoke" ? "session.revoked" : "sessions.revoked",
      );
    } else throw new CompanyError(400, "Unknown action");
    return { ok: true };
  });
}
