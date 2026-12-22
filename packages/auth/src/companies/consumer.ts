// Reusable relying-application helper. Pass the APPLICATION'S pool, never Auth's.
import type { Pool } from "pg";
import { Webhook } from "standardwebhooks";
export class CompanyWebhookError extends Error {}
export async function consumeCompanyEvent(appPool: Pool, rawBody: string, headers: Record<string, string>, secrets: string[], expectedIssuer = "https://auth.netgarage.in/api/oidc") {
  if (Buffer.byteLength(rawBody) > 32768 || secrets.length < 1 || secrets.length > 3) throw new CompanyWebhookError("Invalid webhook configuration or payload");
  let payload: Record<string, unknown> | undefined;
  for (const secret of secrets) {
    try { payload = new Webhook(secret).verify(rawBody, headers) as Record<string, unknown>; break; } catch { /* Try overlapping rotation keys. */ }
  }
  const isUuid = (v: unknown) => typeof v === "string" && /^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(v);
  if (!payload || payload.issuer !== expectedIssuer || !isUuid(payload.id) || payload.id !== headers["webhook-id"] || !isUuid(payload.company_id) ||
    typeof payload.company_version !== "string" || !/^[1-9]\d{0,18}$/.test(payload.company_version) || BigInt(payload.company_version) > 9223372036854775807n ||
    !Number.isInteger(payload.schema_version) || Number(payload.schema_version) < 1 || typeof payload.created_at !== "string" || !Number.isFinite(Date.parse(payload.created_at))) {
    throw new CompanyWebhookError("Invalid or unauthenticated company event");
  }
  // Unknown schema versions still invalidate this company; no event grants access.
  const db = await appPool.connect();
  try {
    await db.query("BEGIN");
    const receipt = await db.query("INSERT INTO netgarage_consumer.inbox(issuer,event_id) VALUES($1,$2) ON CONFLICT DO NOTHING RETURNING event_id", [expectedIssuer, payload.id]);
    if (!receipt.rowCount) { await db.query("COMMIT"); return { duplicate: true, reconciliation_queued: false }; }
    await db.query(`INSERT INTO netgarage_consumer.reconciliation(issuer,company_id,required_version) VALUES($1,$2,$3)
      ON CONFLICT(issuer,company_id) DO UPDATE SET required_version=GREATEST(netgarage_consumer.reconciliation.required_version,excluded.required_version)`, [expectedIssuer, payload.company_id, payload.company_version]);
    await db.query("COMMIT");
    return { duplicate: false, reconciliation_queued: true };
  } catch (error) { await db.query("ROLLBACK"); throw error; } finally { db.release(); }
}
