import { Pool } from "pg";

// Run with privileged migration connections. The application auth role cannot read ERP credentials.
async function main() {
  if (!process.env.AUTH_MIGRATION_DATABASE_URL || !process.env.PLATFORM_DATABASE_URL) {
    throw new Error("Set AUTH_MIGRATION_DATABASE_URL and PLATFORM_DATABASE_URL");
  }
  const tenant = new Pool({ connectionString: process.env.AUTH_MIGRATION_DATABASE_URL, max: 1 });
  const platform = new Pool({ connectionString: process.env.PLATFORM_DATABASE_URL, max: 1 });
  const apply = process.argv.includes("--apply");
  const connection = await tenant.connect();
  try {
    await connection.query("BEGIN");
    await connection.query("SELECT pg_advisory_xact_lock(7839221)");
    const tenants = await platform.query("SELECT id, name, slug FROM tenants WHERE status = 'ACTIVE'");
    let count = 0;
    const emails = new Set<string>();
    for (const workspace of tenants.rows) {
      await connection.query("SELECT set_config('app.current_tenant_id', $1, true)", [workspace.id]);
      if (apply) await connection.query('INSERT INTO ba_organization (id, name, slug, "createdAt") VALUES ($1, $2, $3, NOW()) ON CONFLICT (id) DO NOTHING', [workspace.id, workspace.name, workspace.slug]);
      const users = await connection.query("SELECT id, tenant_id, email, first_name, last_name, password_hash FROM users WHERE tenant_id = $1 AND status = 'ACTIVE' AND deleted_at IS NULL", [workspace.id]);
      for (const user of users.rows) {
        const email = user.email.trim().toLowerCase();
        if (emails.has(email)) throw new Error("Duplicate normalized email. Reconcile ERP identities before importing.");
        emails.add(email);
        const conflict = await connection.query('SELECT id FROM ba_user WHERE (lower(email) = $1 AND id <> $2) OR (id = $2 AND lower(email) <> $1)', [email, user.id]);
        if (conflict.rowCount) throw new Error("Conflicting auth identity. Reconcile the migration report before importing.");
        if (apply) {
          await connection.query('INSERT INTO ba_user (id, name, email, "emailVerified", "createdAt", "updatedAt") VALUES ($1, $2, $3, false, NOW(), NOW()) ON CONFLICT (id) DO NOTHING', [user.id, `${user.first_name} ${user.last_name}`.trim(), email]);
          // Only import existing Argon2 credentials. Other accounts use password recovery.
          if (user.password_hash?.startsWith("$argon2")) {
            await connection.query('INSERT INTO ba_account (id, "accountId", "providerId", "userId", password, "createdAt", "updatedAt") VALUES ($1, $1, \'credential\', $1, $2, NOW(), NOW()) ON CONFLICT ("providerId", "accountId") DO NOTHING', [user.id, user.password_hash]);
          }
          await connection.query('INSERT INTO auth_identities (subject, user_id, tenant_id) VALUES ($1, $2, $3) ON CONFLICT (subject) DO NOTHING', [user.id, user.id, user.tenant_id]);
          await connection.query('INSERT INTO ba_member (id, "organizationId", "userId", role, "createdAt") VALUES ($1, $2, $1, \'member\', NOW()) ON CONFLICT ("organizationId", "userId") DO NOTHING', [user.id, user.tenant_id]);
          const binding = await connection.query('SELECT user_id, tenant_id FROM auth_identities WHERE subject = $1', [user.id]);
          if (binding.rows[0]?.user_id !== user.id || binding.rows[0]?.tenant_id !== user.tenant_id) throw new Error("Conflicting identity binding");
        }
        count += 1;
      }
    }
    await connection.query(apply ? "COMMIT" : "ROLLBACK");
    console.log(`${apply ? "Imported" : "Reviewed"} ${count} active ERP users. Existing IDs and hashes preserved. Email verification required.`);
  } catch (error) {
    await connection.query("ROLLBACK");
    throw error;
  } finally {
    connection.release(); await tenant.end(); await platform.end();
  }
}
main().catch((error) => { console.error(error.message); process.exitCode = 1; });
