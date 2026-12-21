import { getMigrations } from "better-auth/db/migration";
import { createProviderAuth } from "../src/provider-config";
import { readFile } from "node:fs/promises";

async function main() {
  if (!process.env.AUTH_MIGRATION_DATABASE_URL) throw new Error("Supply AUTH_MIGRATION_DATABASE_URL using a migration-owner role");
  process.env.AUTH_DATABASE_URL = process.env.AUTH_MIGRATION_DATABASE_URL;
  // Load only after selecting the short-lived migration connection.
  const { createAuth } = await import("../src/server-config");
  const { auth, pool } = createAuth();
  const apply = process.argv.includes("--apply");
  try {
    for (const [label, options] of [["Core identity", auth.options], ["OIDC provider", createProviderAuth(auth.options).options]] as const) {
      const plan = await getMigrations(options);
      if (plan.unsafeChanges.length || plan.schemaProblems.length) throw new Error(`${label}: unsafe or conflicting schema changes require review`);
      console.log(`${label}: ${plan.toBeCreated.length} tables, ${plan.toBeAdded.length} column groups, ${plan.toBeAddedIndexes.length} indexes pending`);
      if (!apply) console.log(await plan.compileMigrations());
      if (apply) await plan.runMigrations();
    }
    if (apply) await pool.query(await readFile(new URL("./provider-session-revocation.sql", import.meta.url), "utf8"));
    console.log(apply ? "Identity schema migration completed. Apply runtime grants separately." : "Dry run only. Review the schema plan, then pass --apply to migrate. On an empty database the OIDC plan repeats shared core tables in dry-run output.");
  } finally { await pool.end(); }
}
main().catch(() => { console.error("Identity migration failed. Check migration credentials, connectivity and schema compatibility. No credentials have been logged."); process.exitCode = 1; });
