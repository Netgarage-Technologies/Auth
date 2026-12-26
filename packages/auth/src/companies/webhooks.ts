import { lookup } from "node:dns/promises";
import { request as httpsRequest } from "node:https";
import { randomUUID } from "node:crypto";
import ipaddr from "ipaddr.js";
import { Webhook } from "standardwebhooks";
import { Companies, CompanyError, issuer, text, type Actor } from "./store";

export function destination(
  raw: string,
  allowlist = process.env.AUTH_COMPANY_WEBHOOK_URLS || "",
) {
  const url = new URL(raw);
  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.hash ||
    url.search ||
    (url.port && url.port !== "443") ||
    !allowlist
      .split(",")
      .map((v) => v.trim())
      .includes(url.href)
  )
    throw new CompanyError(400, "Operator-approved HTTPS webhook URL required");
  return url;
}
export function publicAddress(address: string) {
  const parsed = ipaddr.process(address);
  return parsed.range() === "unicast";
}
async function publicLookup(hostname: string) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      lookup(hostname, { all: true }),
      new Promise<never>((_resolve, reject) => {
        timer = setTimeout(
          () => reject(new Error("Destination lookup timed out")),
          3000,
        );
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}
export async function sendWebhook(
  url: URL,
  body: string,
  headers: Record<string, string>,
) {
  const started = Date.now();
  const addresses = await publicLookup(url.hostname);
  if (!addresses.length || addresses.some((a) => !publicAddress(a.address)))
    throw new Error("Non-public destination");
  const address = addresses[0];
  const remaining = Math.max(1, 5000 - (Date.now() - started));
  // Pin validated DNS to the TLS socket; preserve hostname/SNI and verification.
  await new Promise<void>((resolve, reject) => {
    const req = httpsRequest(
      url,
      {
        method: "POST",
        headers: {
          ...headers,
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(body),
        },
        servername: url.hostname,
        rejectUnauthorized: true,
        family: address.family,
        agent: false,
        lookup: (_host, _options, callback) =>
          callback(null, address.address, address.family),
        timeout: remaining,
      },
      (response) => {
        response.destroy();
        if (
          response.statusCode &&
          response.statusCode >= 200 &&
          response.statusCode < 300
        )
          resolve();
        else reject(new Error("Delivery rejected"));
      },
    );
    const deadline = setTimeout(
      () => req.destroy(new Error("Delivery timed out")),
      remaining,
    );
    req.on("close", () => clearTimeout(deadline));
    req.on("timeout", () => req.destroy(new Error("Delivery timed out")));
    req.on("error", reject);
    req.end(body);
  });
}
function keys(): Record<string, string> {
  try {
    const value = JSON.parse(process.env.AUTH_COMPANY_WEBHOOK_KEYS || "{}");
    return value && typeof value === "object" && !Array.isArray(value)
      ? value
      : {};
  } catch {
    throw new Error("Invalid webhook key configuration");
  }
}
export async function approveApplication(
  store: Companies,
  actor: Actor,
  input: Record<string, unknown>,
  requestId: string,
) {
  if (!actor.operator)
    throw new CompanyError(403, "Provider operator required");
  const client = text(input.client_id, 256),
    name = text(input.name);
  if (typeof input.active !== "boolean")
    throw new CompanyError(400, "Active status required");
  let url: string | null = null,
    key: string | null = null;
  if (input.webhook_url) {
    url = destination(text(input.webhook_url, 2048)).href;
    key = text(input.key_id, 128);
    const secret = keys()[key];
    if (
      !secret ||
      !secret.startsWith("whsec_") ||
      Buffer.from(secret.slice(6), "base64").length < 32
    )
      throw new CompanyError(400, "Configured webhook key reference required");
    new Webhook(secret);
    const addresses = await publicLookup(new URL(url).hostname);
    if (!addresses.length || addresses.some((a) => !publicAddress(a.address)))
      throw new CompanyError(400, "Public webhook destination required");
  }
  return store.transaction(async (db) => {
    await store.active(db, actor);
    const registered = await db.query(
      'SELECT "subjectType" FROM ba_oauth_client WHERE "clientId"=$1 AND NOT COALESCE(disabled,false)',
      [client],
    );
    if (
      !registered.rowCount ||
      (registered.rows[0].subjectType &&
        registered.rows[0].subjectType !== "public")
    )
      throw new CompanyError(
        400,
        "An active OIDC client with public subject identifiers is required",
      );
    await db.query(
      "SELECT pg_advisory_xact_lock(hashtext('company-application-registry'))",
    );
    const count = await db.query(
      "SELECT count(*)::int n FROM company_identity.application WHERE client_id<>$1",
      [client],
    );
    if (count.rows[0].n >= 50)
      throw new CompanyError(409, "Application registry capacity reached");
    await db.query(
      "INSERT INTO company_identity.application(client_id,registered_client_id,issuer,name,active,webhook_url,key_id) VALUES($1,$1,$6,$2,$3,$4,$5) ON CONFLICT(client_id) DO UPDATE SET registered_client_id=excluded.registered_client_id,issuer=excluded.issuer,name=excluded.name,active=excluded.active,webhook_url=excluded.webhook_url,key_id=excluded.key_id",
      [client, name, input.active, url, key, issuer()],
    );
    const companies = await db.query(
      "SELECT c.id FROM company_identity.company c JOIN company_identity.company_application ca ON ca.company_id=c.id WHERE ca.client_id=$1 ORDER BY c.id FOR UPDATE OF c",
      [client],
    );
    for (const company of companies.rows) {
      if (!input.active)
        await db.query(
          "UPDATE company_identity.company_application SET enabled=false WHERE company_id=$1 AND client_id=$2",
          [company.id, client],
        );
      await store.emit(
        db,
        actor,
        company.id,
        input.active
          ? "application.configuration_changed"
          : "application.revoked",
        client,
        requestId,
      );
    }
    await db.query(
      "INSERT INTO company_identity.audit(id,actor,action,target,request_id) VALUES($1,$2,'application.configuration_changed',$3,$4)",
      [randomUUID(), actor.id, client, requestId],
    );
    return { ok: true };
  });
}
export async function drainDeliveries(
  store: Companies,
  send = sendWebhook,
  limit = 5,
) {
  await store.pool.query(
    "UPDATE company_identity.delivery d SET state='dead',updated_at=now() FROM company_identity.event e WHERE d.event_id=e.id AND d.state IN ('pending','running') AND e.created_at<now()-interval '7 days'",
  );
  const lease = randomUUID();
  const batch = await store.transaction(async (db) => {
    const { rows } = await db.query(
      `WITH picked AS (SELECT event_id,client_id FROM company_identity.delivery WHERE state IN ('pending','running') AND next_at<=now()
      ORDER BY next_at LIMIT $1 FOR UPDATE SKIP LOCKED) UPDATE company_identity.delivery d SET state='running',attempts=d.attempts+1,lease=$2,next_at=now()+interval '2 minutes',updated_at=now()
      FROM picked p WHERE d.event_id=p.event_id AND d.client_id=p.client_id RETURNING d.*`,
      [Math.min(limit, 5), lease],
    );
    return rows;
  });
  let completed = 0;
  for (const item of batch) {
    try {
      const data = (
        await store.pool.query(
          "SELECT e.payload,a.webhook_url,a.key_id,a.active,ca.enabled FROM company_identity.event e CROSS JOIN company_identity.application a LEFT JOIN company_identity.company_application ca ON ca.client_id=a.client_id AND ca.company_id=e.company_id WHERE e.id=$1 AND a.client_id=$2",
          [item.event_id, item.client_id],
        )
      ).rows[0];
      if (
        (!data.active || !data.enabled) &&
        !(
          data.payload.type === "application.revoked" &&
          data.payload.subject === item.client_id
        )
      ) {
        await store.pool.query(
          "UPDATE company_identity.delivery SET state='dead',lease=NULL,updated_at=now() WHERE event_id=$1 AND client_id=$2 AND lease=$3",
          [item.event_id, item.client_id, lease],
        );
        continue;
      }
      const url = destination(data.webhook_url);
      const secret = keys()[data.key_id];
      if (!secret) throw new Error("Missing signing key");
      const body = JSON.stringify(data.payload),
        now = new Date();
      const signature = new Webhook(secret).sign(item.event_id, now, body);
      await send(url, body, {
        "webhook-id": item.event_id,
        "webhook-timestamp": String(Math.floor(now.getTime() / 1000)),
        "webhook-signature": signature,
        "X-NetGarage-Signature": signature,
        "X-NetGarage-Timestamp": String(Math.floor(now.getTime() / 1000)),
      });
      await store.pool.query(
        "UPDATE company_identity.delivery SET state='delivered',updated_at=now(),lease=NULL WHERE event_id=$1 AND client_id=$2 AND lease=$3",
        [item.event_id, item.client_id, lease],
      );
      completed++;
    } catch {
      await store.pool.query(
        `UPDATE company_identity.delivery SET state=CASE WHEN attempts>=8 THEN 'dead' ELSE 'pending' END,
        next_at=now()+($4*interval '1 second'),updated_at=now(),lease=NULL WHERE event_id=$1 AND client_id=$2 AND lease=$3`,
        [
          item.event_id,
          item.client_id,
          lease,
          Math.min(86400, 30 * 2 ** item.attempts),
        ],
      );
    }
  }
  await store.pool.query(
    "DELETE FROM company_identity.rate_limit WHERE expires_at<now()-interval '1 day'",
  );
  await store.pool.query(
    "DELETE FROM company_identity.invitation WHERE (expires_at<now()-interval '30 days')",
  );
  await store.pool.query(
    "DELETE FROM company_identity.delivery WHERE state IN ('delivered','dead') AND updated_at<now()-interval '7 days'",
  );
  await store.pool.query(
    "DELETE FROM company_identity.event e WHERE created_at<now()-interval '30 days' AND NOT EXISTS(SELECT 1 FROM company_identity.delivery d WHERE d.event_id=e.id)",
  );
  // Audit retention is owner-managed. Runtime cannot modify historical records.
  return { attempted: batch.length, completed };
}
