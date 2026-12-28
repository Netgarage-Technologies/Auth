BEGIN;
CREATE TABLE IF NOT EXISTS company_identity.auth_project (
  slug text PRIMARY KEY CHECK (slug ~ '^[a-z][a-z0-9-]{2,39}$'),
  name text NOT NULL CHECK (length(name) BETWEEN 1 AND 80),
  origin text NOT NULL UNIQUE,
  enabled boolean NOT NULL DEFAULT true,
  netgarage_login boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  created_by text REFERENCES public.ba_user(id) ON DELETE SET NULL
);
ALTER TABLE company_identity.auth_project ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON company_identity.auth_project FROM PUBLIC;
DO $$ BEGIN
  IF NOT EXISTS (SELECT FROM pg_policies WHERE schemaname='company_identity' AND tablename='auth_project' AND policyname='project_runtime') THEN
    CREATE POLICY project_runtime ON company_identity.auth_project TO auth_runtime USING (true) WITH CHECK (true);
  END IF;
END $$;
GRANT SELECT, INSERT, UPDATE ON company_identity.auth_project TO auth_runtime;
COMMIT;
