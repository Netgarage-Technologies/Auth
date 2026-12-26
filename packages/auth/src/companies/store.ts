import { nativeOrganization } from "../organization";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import type { Pool, PoolClient } from "pg";

export class CompanyError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export type Actor = {
  id: string;
  email: string;
  verified: boolean;
  operator?: boolean;
  headers?: Headers;
};
export type Role = "owner" | "admin" | "member";
const deny = () => {
  throw new CompanyError(404, "Company or resource unavailable");
};
const digest = (secret: string) =>
  createHash("sha256").update(secret).digest("hex");
export const companyEnabled = () => process.env.AUTH_COMPANIES_ENABLED === "1";
export const authOrigin = () =>
  new URL(process.env.BETTER_AUTH_URL || "http://localhost:3010").origin;
export const issuer = () => `${authOrigin()}/api/oidc`;
export function text(value: unknown, max = 120): string {
  if (typeof value !== "string" || !value.trim() || value.trim().length > max)
    throw new CompanyError(400, "Invalid input");
  return value.trim();
}
export function uuid(value: unknown): string {
  const id = text(value, 36);
  if (!/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id))
    throw new CompanyError(400, "Invalid identifier");
  return id;
}
export class Companies {
  constructor(public pool: Pool) {}
  async transaction<T>(run: (db: PoolClient) => Promise<T>): Promise<T> {
    const db = await this.pool.connect();
    try {
      await db.query("BEGIN");
      await db.query("SET LOCAL statement_timeout='10s'");
      const value = await run(db);
      await db.query("COMMIT");
      return value;
    } catch (error) {
      await db.query("ROLLBACK");
      throw error;
    } finally {
      db.release();
    }
  }
  async active(db: PoolClient | Pool, actor: Actor) {
    if (!actor.verified) throw new CompanyError(403, "Verified email required");
    if ("release" in db)
      await db.query("SELECT id FROM ba_user WHERE id=$1 FOR SHARE", [
        actor.id,
      ]);
    const { rows } = await db.query(
      'SELECT "emailVerified", email FROM ba_user WHERE id=$1 AND NOT EXISTS(SELECT 1 FROM company_identity.user_status WHERE user_id=$1 AND NOT active)',
      [actor.id],
    );
    if (
      !rows[0]?.emailVerified ||
      rows[0].email.toLowerCase() !== actor.email.toLowerCase()
    )
      throw new CompanyError(403, "Account unavailable");
  }
  async limit(
    db: PoolClient | Pool,
    key: string,
    max: number,
    seconds: number,
  ) {
    const bucket = `${key}:${Math.floor(Date.now() / (seconds * 1000))}`;
    const { rows } = await db.query(
      `INSERT INTO company_identity.rate_limit(bucket,count,expires_at) VALUES($1,1,now()+($2*interval '1 second'))
      ON CONFLICT(bucket) DO UPDATE SET count=company_identity.rate_limit.count+1 RETURNING count`,
      [bucket, seconds],
    );
    if (rows[0].count > max)
      throw new CompanyError(429, "Rate limit reached; try later");
  }
  async member(
    db: PoolClient | Pool,
    actor: Actor,
    id: string,
    lock = false,
    suspended = false,
  ) {
    const { rows } = await db.query(
      `SELECT c.*,m.role FROM company_identity.company c JOIN company_identity.membership m ON m.company_id=c.id
      WHERE c.id=$1 AND m.user_id=$2 ${lock ? "FOR UPDATE OF c" : ""}`,
      [uuid(id), actor.id],
    );
    const company = rows[0];
    if (!company) return deny();
    if (!suspended && company.status !== "active")
      throw new CompanyError(403, "Company suspended");
    return company;
  }
  async emit(
    db: PoolClient,
    actor: Actor,
    company: string,
    type: string,
    target: string,
    requestId: string,
    data: object = {},
  ) {
    const { rows } = await db.query(
      "UPDATE company_identity.company SET version=version+1 WHERE id=$1 RETURNING version",
      [company],
    );
    const id = randomUUID();
    const version = String(rows[0].version);
    const eventName = type
      .replace(/^company[.]/, "organization.")
      .replace(/^membership[.]/, "member.");
    const payload = {
      id,
      schema_version: 1,
      type,
      event_name: eventName,
      created_at: new Date().toISOString(),
      issuer: issuer(),
      company_id: company,
      company_version: version,
      subject: target,
      ...data,
    };
    await db.query(
      "INSERT INTO company_identity.event(id,company_id,version,type,payload) VALUES($1,$2,$3,$4,$5)",
      [id, company, version, type, payload],
    );
    await db.query(
      `INSERT INTO company_identity.delivery(event_id,client_id) SELECT $1,ca.client_id FROM company_identity.company_application ca JOIN company_identity.application a USING(client_id)
      WHERE ca.company_id=$2 AND a.webhook_url IS NOT NULL AND (ca.enabled OR ca.client_id=$3)`,
      [id, company, type === "application.revoked" ? target : ""],
    );
    await db.query(
      "INSERT INTO company_identity.audit(id,actor,company_id,action,target,request_id) VALUES($1,$2,$3,$4,$5,$6)",
      [randomUUID(), actor.id, company, type, target, requestId],
    );
    return payload;
  }
  async list(actor: Actor) {
    await this.active(this.pool, actor);
    return (
      await this.pool.query(
        "SELECT c.*,m.role FROM company_identity.company c JOIN company_identity.membership m ON m.company_id=c.id WHERE m.user_id=$1 ORDER BY c.created_at LIMIT 100",
        [actor.id],
      )
    ).rows;
  }
  async create(actor: Actor, name: unknown, requestId: string) {
    return this.transaction(async (db) => {
      await db.query("SELECT id FROM ba_user WHERE id=$1 FOR UPDATE", [
        actor.id,
      ]);
      await this.active(db, actor);
      const count = await db.query(
        "SELECT count(*)::int n FROM company_identity.company WHERE created_by=$1",
        [actor.id],
      );
      if (count.rows[0].n >= 3)
        throw new CompanyError(409, "Company creation limit is three");
      const joined = await db.query(
        "SELECT count(*)::int n FROM company_identity.membership WHERE user_id=$1",
        [actor.id],
      );
      if (joined.rows[0].n >= 100)
        throw new CompanyError(409, "Membership capacity reached");
      const org = await nativeOrganization(
        db,
        this,
        actor,
        requestId,
      ).createOrganization({
        body: {
          name: text(name),
          slug: "ng-" + randomUUID(),
          userId: actor.id,
          keepCurrentActiveOrganization: true,
        },
      });
      if (!org) throw new CompanyError(409, "Organization creation failed");
      const id = org.id;
      return { id };
    });
  }
  async details(actor: Actor, id: string) {
    await this.active(this.pool, actor);
    const company = await this.member(this.pool, actor, id, false, true);
    const members = (
      await this.pool.query(
        `SELECT m.user_id,m.role,u.name,COALESCE(s.active,true) active FROM company_identity.membership m
      JOIN ba_user u ON u.id=m.user_id LEFT JOIN company_identity.user_status s ON s.user_id=u.id WHERE m.company_id=$1 ORDER BY m.created_at LIMIT 100`,
        [id],
      )
    ).rows;
    const invitations = !["owner", "admin"].includes(company.role)
      ? []
      : (
          await this.pool.query(
            "SELECT id,email,role,status,expires_at FROM company_identity.invitation WHERE company_id=$1 AND status='pending' AND expires_at>now() ORDER BY created_at DESC LIMIT 100",
            [id],
          )
        ).rows;
    const applications = (
      await this.pool.query(
        `SELECT a.client_id,a.name,(a.active AND a.registered_client_id IS NOT NULL) AS active,COALESCE(ca.enabled,false) enabled FROM company_identity.application a
      LEFT JOIN company_identity.company_application ca ON ca.client_id=a.client_id AND ca.company_id=$1 ORDER BY a.name LIMIT 100`,
        [id],
      )
    ).rows;
    const customRoles = (
      await this.pool.query(
        'SELECT role FROM ba_organization_role WHERE "organizationId"=$1 ORDER BY role',
        [id],
      )
    ).rows.map((r) => r.role);
    return { company, members, invitations, applications, customRoles };
  }
  async change(
    actor: Actor,
    id: string,
    action: string,
    input: Record<string, unknown>,
    requestId: string,
  ) {
    return this.transaction(async (db) => {
      await this.active(db, actor);
      const company = await this.member(db, actor, id, true);
      const manager = company.role === "owner" || company.role === "admin";
      if (action === "create-role") {
        if (company.role !== "owner" || !actor.headers) return deny();
        const name = text(input.name, 40);
        if (
          !/^[a-z][a-z0-9_-]+$/.test(name) ||
          ["owner", "member", "admin"].includes(name)
        )
          return deny();
        if (
          !Array.isArray(input.apps) ||
          !input.apps.length ||
          !input.apps.every((a) =>
            ["erp", "codemap", "webhooks", "billing"].includes(a),
          )
        )
          return deny();
        const permission = Object.fromEntries(
          input.apps.map((a) => [
            a,
            [["erp", "codemap"].includes(a) ? "access" : "read"],
          ]),
        );
        await nativeOrganization(db, this, actor, requestId).createOrgRole({
          headers: actor.headers,
          body: { organizationId: id, role: name, permission },
        });
        await this.emit(
          db,
          actor,
          id,
          "organization.role_created",
          name,
          requestId,
        );
        return { ok: true };
      }
      if (action === "profile") {
        if (!manager) return deny();
        if (actor.headers) {
          await nativeOrganization(
            db,
            this,
            actor,
            requestId,
          ).updateOrganization({
            headers: actor.headers,
            body: { organizationId: id, data: { name: text(input.name) } },
          });
          return { ok: true };
        }
        await db.query(
          "UPDATE company_identity.company SET name=$2 WHERE id=$1",
          [id, text(input.name)],
        );
      } else if (["role", "remove", "leave", "transfer"].includes(action)) {
        const target = action === "leave" ? actor.id : text(input.user_id, 256);
        const member = (
          await db.query(
            "SELECT role FROM company_identity.membership WHERE company_id=$1 AND user_id=$2",
            [id, target],
          )
        ).rows[0];
        if (
          !member ||
          (action !== "leave" && (!manager || target === actor.id))
        )
          return deny();
        if (
          company.role === "admin" &&
          (member.role !== "member" ||
            (input.role !== undefined && input.role !== "member"))
        )
          return deny();
        if (actor.headers && (action === "role" || action === "remove")) {
          const row = (
            await db.query(
              'SELECT id FROM ba_member WHERE "organizationId"=$1 AND "userId"=$2',
              [id, target],
            )
          ).rows[0];
          const api = nativeOrganization(db, this, actor, requestId);
          if (action === "role") {
            if (company.role !== "owner" || typeof input.role !== "string")
              return deny();
            if (
              !["owner", "admin", "member"].includes(input.role) &&
              !(
                await db.query(
                  'SELECT 1 FROM ba_organization_role WHERE "organizationId"=$1 AND role=$2',
                  [id, input.role],
                )
              ).rowCount
            )
              return deny();
            await api.updateMemberRole({
              headers: actor.headers,
              body: { organizationId: id, memberId: row.id, role: input.role },
            });
          } else
            await api.removeMember({
              headers: actor.headers,
              body: { organizationId: id, memberIdOrEmail: row.id },
            });
          return { ok: true };
        }
        if (action === "transfer") {
          if (company.role !== "owner") return deny();
          const active = await db.query(
            "SELECT id FROM ba_user WHERE id=$1 AND NOT EXISTS(SELECT 1 FROM company_identity.user_status WHERE user_id=$1 AND NOT active)",
            [target],
          );
          if (!active.rowCount) return deny();
          await db.query(
            "UPDATE company_identity.membership SET role=CASE WHEN user_id=$2 THEN 'owner' ELSE 'admin' END WHERE company_id=$1 AND user_id=ANY($3::text[])",
            [id, target, [target, actor.id]],
          );
          await this.emit(
            db,
            actor,
            id,
            "membership.role_changed",
            actor.id,
            requestId,
            { role: "admin" },
          );
        } else if (action === "role") {
          if (
            company.role !== "owner" ||
            !["owner", "admin", "member"].includes(String(input.role))
          )
            return deny();
          await db.query(
            "UPDATE company_identity.membership SET role=$3 WHERE company_id=$1 AND user_id=$2",
            [id, target, input.role],
          );
        } else
          await db.query(
            "DELETE FROM company_identity.membership WHERE company_id=$1 AND user_id=$2",
            [id, target],
          );
        const owners = await db.query(
          "SELECT 1 FROM company_identity.membership WHERE company_id=$1 AND role='owner' LIMIT 1",
          [id],
        );
        if (!owners.rowCount)
          throw new CompanyError(
            409,
            "Transfer ownership before removing the last owner",
          );
        await this.emit(
          db,
          actor,
          id,
          action === "remove" || action === "leave"
            ? "membership.removed"
            : "membership.role_changed",
          target,
          requestId,
          { role: action === "transfer" ? "owner" : (input.role ?? null) },
        );
        return { ok: true };
      } else if (action === "application") {
        if (company.role !== "owner" || typeof input.enabled !== "boolean")
          return deny();
        const client = text(input.client_id, 256);
        const app = (
          await db.query(
            'SELECT a.client_id FROM company_identity.application a JOIN ba_oauth_client c ON c."clientId"=a.client_id WHERE a.client_id=$1 AND a.active AND a.registered_client_id IS NOT NULL AND NOT COALESCE(c.disabled,false)',
            [client],
          )
        ).rows[0];
        if (!app && input.enabled) return deny();
        await db.query(
          "INSERT INTO company_identity.company_application(company_id,client_id,enabled) VALUES($1,$2,$3) ON CONFLICT(company_id,client_id) DO UPDATE SET enabled=excluded.enabled",
          [id, client, input.enabled],
        );
        await this.emit(
          db,
          actor,
          id,
          input.enabled ? "application.enabled" : "application.revoked",
          client,
          requestId,
        );
        return { ok: true };
      } else if (action === "cancel-invitation") {
        if (!manager) return deny();
        const invite = (
          await db.query(
            "SELECT role FROM company_identity.invitation WHERE id=$1 AND company_id=$2",
            [uuid(input.invitation_id), id],
          )
        ).rows[0];
        if (!invite || (company.role === "admin" && invite.role === "admin"))
          return deny();
        await db.query(
          "UPDATE company_identity.invitation SET status='canceled' WHERE id=$1 AND company_id=$2 AND status='pending'",
          [input.invitation_id, id],
        );
      } else throw new CompanyError(400, "Unknown action");
      await this.emit(
        db,
        actor,
        id,
        action === "profile" ? "company.updated" : "invitation.revoked",
        String(input.invitation_id ?? id),
        requestId,
      );
      return { ok: true };
    });
  }
  async invite(
    actor: Actor,
    id: string,
    email: unknown,
    role: unknown,
    requestId: string,
  ) {
    const normalized = text(email, 254).toLowerCase();
    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized) ||
      !["member", "admin"].includes(String(role))
    )
      throw new CompanyError(400, "Invalid invitation");
    // Quotas commit independently, including failed and duplicate requests.
    await this.limit(this.pool, `invite:${actor.id}`, 20, 86400);
    const secret = randomBytes(32).toString("base64url");
    const result = await this.transaction(async (db) => {
      await this.active(db, actor);
      const company = await this.member(db, actor, id, true);
      if (
        company.role !== "owner" &&
        !(company.role === "admin" && role === "member")
      )
        return deny();
      // Unauthorized attempts consume the actor budget, never another tenant's mail budget.
      await this.limit(db, "mail:global", 80, 86400);
      await this.limit(db, `invite-email:${normalized}`, 3, 86400);
      const pending = await db.query(
        "SELECT count(*)::int n FROM company_identity.invitation WHERE company_id=$1 AND status='pending' AND expires_at>now() AND email<>$2",
        [id, normalized],
      );
      if (pending.rows[0].n >= 100)
        throw new CompanyError(409, "Invitation capacity reached");
      await db.query(
        "UPDATE company_identity.invitation SET status='canceled' WHERE company_id=$1 AND email=$2 AND status='pending'",
        [id, normalized],
      );
      if (actor.headers) {
        const invitation = await nativeOrganization(
          db,
          this,
          actor,
          requestId,
        ).createInvitation({
          headers: actor.headers,
          body: {
            organizationId: id,
            email: normalized,
            role: role as "member" | "admin",
          },
        });
        await db.query(
          'UPDATE ba_invitation SET "ngDigest"=$1,"expiresAt"=now()+interval \'72 hours\' WHERE id=$2',
          [digest(secret), invitation.id],
        );
        await this.emit(
          db,
          actor,
          id,
          "invitation.created",
          invitation.id,
          requestId,
        );
        return { id: invitation.id };
      }
      const invitation = randomUUID();
      await db.query(
        'INSERT INTO ba_invitation(id,"organizationId",email,role,"inviterId","ngDigest",status,"createdAt","expiresAt") VALUES($1,$2,$3,$4,$5,$6,\'pending\',now(),now()+interval \'72 hours\')',
        [invitation, id, normalized, role, actor.id, digest(secret)],
      );
      await this.emit(
        db,
        actor,
        id,
        "invitation.created",
        invitation,
        requestId,
      );
      return { id: invitation };
    });
    return { ...result, secret, email: normalized };
  }
  async accept(actor: Actor, secret: unknown, requestId: string) {
    await this.limit(this.pool, `accept:${actor.id}`, 10, 60);
    if (typeof secret !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(secret))
      return deny();
    return this.transaction(async (db) => {
      await db.query("SELECT id FROM ba_user WHERE id=$1 FOR UPDATE", [
        actor.id,
      ]);
      await this.active(db, actor);
      const joined = await db.query(
        "SELECT count(*)::int n FROM company_identity.membership WHERE user_id=$1",
        [actor.id],
      );
      if (joined.rows[0].n >= 100)
        throw new CompanyError(409, "Membership capacity reached");
      const invite = (
        await db.query(
          "SELECT * FROM company_identity.invitation WHERE digest=$1",
          [digest(secret)],
        )
      ).rows[0];
      if (!invite) return deny();
      const company = (
        await db.query(
          "SELECT status FROM company_identity.company WHERE id=$1 FOR UPDATE",
          [invite.company_id],
        )
      ).rows[0];
      const current = (
        await db.query(
          "SELECT * FROM company_identity.invitation WHERE id=$1 FOR UPDATE",
          [invite.id],
        )
      ).rows[0];
      const inviter = (
        await db.query(
          'SELECT m.role FROM company_identity.membership m JOIN ba_user u ON u.id=m.user_id WHERE m.company_id=$1 AND m.user_id=$2 AND u."emailVerified" AND NOT EXISTS(SELECT 1 FROM company_identity.user_status WHERE user_id=$2 AND NOT active)',
          [invite.company_id, invite.inviter],
        )
      ).rows[0];
      if (
        company.status !== "active" ||
        current.status !== "pending" ||
        new Date(current.expires_at).getTime() <= Date.now() ||
        current.email !== actor.email.toLowerCase() ||
        !inviter ||
        !(
          inviter.role === "owner" ||
          (inviter.role === "admin" && current.role === "member")
        )
      )
        return deny();
      const count = await db.query(
        "SELECT count(*)::int n FROM company_identity.membership WHERE company_id=$1",
        [invite.company_id],
      );
      if (count.rows[0].n >= 100)
        throw new CompanyError(409, "Membership capacity reached");
      // Existing members do not acquire a higher role through an invitation.
      const existing = await db.query(
        "SELECT role FROM company_identity.membership WHERE company_id=$1 AND user_id=$2",
        [invite.company_id, actor.id],
      );
      if (!existing.rowCount && actor.headers) {
        await nativeOrganization(db, this, actor, requestId).acceptInvitation({
          headers: actor.headers,
          body: { invitationId: invite.id },
        });
        return { company_id: invite.company_id };
      }
      if (!existing.rowCount)
        await nativeOrganization(db, this, actor, requestId).addMember({
          body: {
            organizationId: invite.company_id,
            userId: actor.id,
            role: current.role,
          },
        });
      await db.query(
        "UPDATE company_identity.invitation SET status='accepted' WHERE id=$1",
        [invite.id],
      );
      await this.emit(
        db,
        actor,
        invite.company_id,
        "invitation.accepted",
        actor.id,
        requestId,
        { role: existing.rows[0]?.role ?? current.role },
      );
      return { company_id: invite.company_id };
    });
  }
}
