import { writeFile } from "node:fs/promises";
import { getMigrations } from "better-auth/db/migration";
import { createAuth } from "../src/server-config";

async function main() {
const { auth, pool } = createAuth();
try {
  const plan = await getMigrations(auth.options);
  if (plan.unsafeChanges.length || plan.schemaProblems.length) throw new Error("Unsafe auth schema changes require review");
  const sql = await plan.compileMigrations();
  if (!process.argv[2]) throw new Error("Supply a migration output path");
  await writeFile(process.argv[2], sql);
} finally {
  await pool.end();
}

}
main().catch((error) => { console.error(error.message); process.exitCode = 1; });
