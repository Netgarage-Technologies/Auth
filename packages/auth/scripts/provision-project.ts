import { Pool } from "pg";
import { getMigrations } from "better-auth/db/migration";
import {
  createProjectAuth,
  createProjectPool,
  projectCredentials,
  projectSlug,
  verifyProjectDatabase,
} from "../src/projects";
import { databaseConnectionConfig } from "../src/database-config";

async function main() {
  const slug = projectSlug.parse(process.argv[2]);
  const credentials = projectCredentials(slug);
  const owner = process.env.AUTH_PROJECT_OWNER_DATABASE_URL;
  if (!owner) throw Error("Set the dedicated database owner connection string");
  const runtime = createProjectPool(credentials);
  const configuration = databaseConnectionConfig(owner, credentials.ca);
  if (
    !configuration.ssl &&
    new URL(owner).searchParams.get("sslmode") !== "verify-full" &&
    process.env.NODE_ENV === "production"
  ) {
    throw Error(
      "Use verify-full or the configured CA with the owner connection",
    );
  }
  const pool = new Pool(configuration);
  const lock = await pool.connect();
  try {
    await lock.query("SELECT pg_advisory_lock(270682945)");
    const role = decodeURIComponent(
      new URL(credentials.database).username,
    ).split(".")[0];
    if (!/^[a-z][a-z0-9_]{0,62}$/.test(role))
      throw Error("Use a dedicated PostgreSQL role");
    const state = (
      await lock.query(`SELECT to_regclass('public.netgarage_project_binding') binding,
      EXISTS (SELECT FROM pg_tables WHERE schemaname='public') populated,
      current_user owner`)
    ).rows[0];
    if (process.env.NODE_ENV === "production") {
      const roleInfo = (
        await lock.query(
          "SELECT rolsuper,rolbypassrls,rolcreatedb FROM pg_roles WHERE rolname=$1",
          [role],
        )
      ).rows[0];
      if (
        role === state.owner ||
        !roleInfo ||
        roleInfo.rolsuper ||
        roleInfo.rolbypassrls ||
        roleInfo.rolcreatedb
      ) {
        throw Error("A separate restricted runtime role is required");
      }
    }
    if (state.binding) await verifyProjectDatabase(pool, slug, false);
    else {
      if (state.populated) throw Error("The project database must be empty");
      await lock.query("BEGIN");
      await lock.query(
        "CREATE TABLE public.netgarage_project_binding (project_slug text PRIMARY KEY, ready boolean NOT NULL DEFAULT false)",
      );
      await lock.query(
        "INSERT INTO public.netgarage_project_binding(project_slug) VALUES ($1)",
        [slug],
      );
      await lock.query("COMMIT");
    }
    // Use package-owned schema generation with an owner connection.
    const auth = createProjectAuth(
      {
        slug,
        name: slug,
        origin: "https://project.example.test",
        enabled: true,
        netgarage_login: false,
      },
      credentials,
      pool,
    );
    const migration = await getMigrations(auth.options);
    if (migration.unsafeChanges.length || migration.schemaProblems.length)
      throw Error("Unexpected database schema");
    await migration.runMigrations();
    await lock.query("BEGIN");
    await lock.query(`GRANT USAGE ON SCHEMA public TO "${role}"`);
    await lock.query(
      "REVOKE ALL ON public.netgarage_project_binding FROM PUBLIC",
    );
    await lock.query(
      "ALTER TABLE public.netgarage_project_binding ENABLE ROW LEVEL SECURITY",
    );
    await lock.query(
      "DROP POLICY IF EXISTS netgarage_binding ON public.netgarage_project_binding",
    );
    await lock.query(
      `CREATE POLICY netgarage_binding ON public.netgarage_project_binding FOR SELECT TO "${role}" USING (true)`,
    );
    await lock.query(
      `GRANT SELECT ON public.netgarage_project_binding TO "${role}"`,
    );
    // No direct Data API access. PostgreSQL grants only the server connection access.
    for (const table of [
      "user",
      "account",
      "session",
      "verification",
      "rateLimit",
    ]) {
      const relation = (
        await lock.query("SELECT to_regclass($1) rel", [
          'public."' + table + '"',
        ])
      ).rows[0].rel;
      if (!relation) continue;
      await lock.query(`REVOKE ALL ON public."${table}" FROM PUBLIC`);
      for (const apiRole of ["anon", "authenticated", "service_role"]) {
        if (
          (
            await lock.query("SELECT 1 FROM pg_roles WHERE rolname=$1", [
              apiRole,
            ])
          ).rowCount
        )
          await lock.query(`REVOKE ALL ON public."${table}" FROM ${apiRole}`);
      }
      await lock.query(
        `ALTER TABLE public."${table}" ENABLE ROW LEVEL SECURITY`,
      );
      await lock.query(
        `GRANT SELECT, INSERT, UPDATE, DELETE ON public."${table}" TO "${role}"`,
      );
      await lock.query(
        `DROP POLICY IF EXISTS netgarage_runtime ON public."${table}"`,
      );
      await lock.query(
        `CREATE POLICY netgarage_runtime ON public."${table}" TO "${role}" USING (true) WITH CHECK (true)`,
      );
    }
    // Serialize sign-in with suspension on the project user row.
    await lock.query(`
      ALTER TABLE public."user" ADD COLUMN IF NOT EXISTS ng_suspended boolean NOT NULL DEFAULT false;
      CREATE OR REPLACE FUNCTION public.ng_active_user() RETURNS trigger
      LANGUAGE plpgsql SET search_path=pg_catalog AS $$
      BEGIN
        PERFORM 1 FROM public."user" WHERE id=NEW."userId" AND NOT ng_suspended FOR SHARE;
        IF NOT FOUND THEN RAISE EXCEPTION 'Account unavailable' USING ERRCODE='42501'; END IF;
        RETURN NEW;
      END $$;
      CREATE OR REPLACE TRIGGER ng_active_session BEFORE INSERT ON public."session"
        FOR EACH ROW EXECUTE FUNCTION public.ng_active_user();
      CREATE OR REPLACE FUNCTION public.ng_end_sessions() RETURNS trigger
      LANGUAGE plpgsql SET search_path=pg_catalog AS $$
      BEGIN
        DELETE FROM public."session" WHERE "userId"=NEW.id;
        RETURN NEW;
      END $$;
      CREATE OR REPLACE TRIGGER ng_suspend AFTER UPDATE OF ng_suspended ON public."user"
        FOR EACH ROW WHEN (NEW.ng_suspended) EXECUTE FUNCTION public.ng_end_sessions();
    `);
    await lock.query("UPDATE public.netgarage_project_binding SET ready=true");
    await lock.query("COMMIT");
    await verifyProjectDatabase(runtime, slug);
    console.log("Project database initialized and bound.");
  } catch (error) {
    await lock.query("ROLLBACK");
    throw error;
  } finally {
    await lock.query("SELECT pg_advisory_unlock(270682945)");
    lock.release();
    await Promise.all([pool.end(), runtime.end()]);
  }
}
main().catch(() => {
  console.error(
    "Project provisioning failed. Check database binding, schema, TLS and role configuration. Credentials were not logged.",
  );
  process.exitCode = 1;
});
