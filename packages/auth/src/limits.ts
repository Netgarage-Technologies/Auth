import { createHash } from "node:crypto";
import type { Pool } from "pg";

// Limit storage is kept separate from sessions. Revocation must always read PostgreSQL.
export function sharedLimits(pool: Pool) {
  const secondaryStorage = {
    async increment(key: string, ttl: number) {
      const bucket = "auth:" + createHash("sha256").update(key).digest("hex");
      const result = await pool.query(
        `INSERT INTO company_identity.rate_limit AS old(bucket,count,expires_at)
      VALUES($1,1,now()+$2*interval '1 second') ON CONFLICT(bucket) DO UPDATE SET
      count=CASE WHEN old.expires_at<=now() THEN 1 ELSE old.count+1 END,
      expires_at=CASE WHEN old.expires_at<=now() THEN excluded.expires_at ELSE old.expires_at END RETURNING count`,
        [bucket, ttl],
      );
      return result.rows[0].count as number;
    },
  };
  return {
    async consume(key: string, rule: { window: number; max: number }) {
      const count = await secondaryStorage.increment(key, rule.window);
      return count <= rule.max
        ? { allowed: true as const, retryAfter: null }
        : { allowed: false as const, retryAfter: rule.window };
    },
  };
}
