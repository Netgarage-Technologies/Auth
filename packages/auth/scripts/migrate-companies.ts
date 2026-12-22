import { readFile } from "node:fs/promises";
import { Pool } from "pg";
import { databaseConnectionConfig } from "../src/database-config";
async function main() {
const sql = await readFile(new URL("../migrations/companies.sql", import.meta.url), "utf8");
if (!process.argv.includes("--apply")) {
 console.log(sql);
 console.log("Dry run only. Additive company schema and suspension guards on core identity tables. Review docs/company-identity-operations.md before applying.");
} else {
 const connection = process.env.AUTH_MIGRATION_DATABASE_URL;
 if (!connection) throw new Error("A migration-owner connection is required through the environment");
 const pool = new Pool(databaseConnectionConfig(connection, process.env.AUTH_DATABASE_CA_CERT));
 try {
  const exists = await pool.query("SELECT to_regclass('company_identity.migration') AS migration");
  if (exists.rows[0].migration) {
   const result = await pool.query("SELECT version FROM company_identity.migration WHERE version=1");
   if (result.rowCount !== 1) throw new Error("Unexpected company migration state; manual review required");
   console.log("Company schema version 1 already installed; no changes applied.");
  } else { await pool.query(sql); console.log("Company schema version 1 installed. Feature flag remains an independent deployment setting."); }
 } catch { console.error("Company migration failed; inspect schema state with the migration owner. Credentials have not been logged."); process.exitCode=1; }
 finally { await pool.end(); }
}

}
main().catch(() => { console.error("Company migration configuration is invalid. No credentials have been logged."); process.exitCode=1; });
