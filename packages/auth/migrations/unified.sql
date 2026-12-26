BEGIN;
SET LOCAL lock_timeout='5s';
SET LOCAL statement_timeout='90s';
SELECT pg_advisory_xact_lock(79341621);
DO $migration$
DECLARE t text;
BEGIN
 IF EXISTS(SELECT FROM company_identity.migration WHERE version=2) THEN RETURN; END IF;
 LOCK TABLE company_identity.company,company_identity.membership,company_identity.invitation,
 public.ba_organization,public.ba_member,public.ba_invitation IN ACCESS EXCLUSIVE MODE;
 ALTER TABLE ba_organization ADD COLUMN IF NOT EXISTS "ngCreator" text, ADD COLUMN IF NOT EXISTS "ngStatus" text,
 ADD COLUMN IF NOT EXISTS "ngTier" text, ADD COLUMN IF NOT EXISTS "erpMapping" text,
 ADD COLUMN "ngVersion" bigint NOT NULL DEFAULT 1 CHECK ("ngVersion">0),
 ADD COLUMN "ngId" uuid GENERATED ALWAYS AS (CASE WHEN "ngCreator" IS NOT NULL THEN id::uuid END) STORED UNIQUE,
 ADD CHECK ("ngCreator" IS NULL OR ("ngStatus" IS NOT NULL AND "ngStatus" IN ('active','suspended') AND length(name) BETWEEN 1 AND 120));
 ALTER TABLE ba_member ADD COLUMN IF NOT EXISTS "ngJoinedVia" text;
 ALTER TABLE ba_invitation ADD COLUMN IF NOT EXISTS "ngDigest" text;
 CREATE UNIQUE INDEX ng_invitation_digest ON ba_invitation("ngDigest") WHERE "ngDigest" IS NOT NULL;
 CREATE INDEX ng_creator ON ba_organization("ngCreator");
 CREATE TABLE IF NOT EXISTS ba_passkey(id text PRIMARY KEY,name text,"publicKey" text NOT NULL,"userId" text NOT NULL REFERENCES ba_user(id) ON DELETE CASCADE,"credentialID" text NOT NULL,counter integer NOT NULL,"deviceType" text NOT NULL,"backedUp" boolean NOT NULL,transports text,"createdAt" timestamptz,aaguid text);
 CREATE UNIQUE INDEX ng_credential ON ba_passkey("credentialID");
 CREATE INDEX IF NOT EXISTS "ba_passkey_userId_idx" ON ba_passkey("userId");
 CREATE TABLE IF NOT EXISTS ba_organization_role(id text PRIMARY KEY,"organizationId" text NOT NULL REFERENCES ba_organization(id) ON DELETE CASCADE,role text NOT NULL,permission text NOT NULL,"createdAt" timestamptz DEFAULT now() NOT NULL,"updatedAt" timestamptz);
 CREATE UNIQUE INDEX ng_role ON ba_organization_role("organizationId",role);
 FOREACH t IN ARRAY ARRAY['ba_passkey','ba_organization_role'] LOOP
  EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY',t);
  EXECUTE format('REVOKE ALL ON public.%I FROM PUBLIC',t);
  EXECUTE format('GRANT SELECT,INSERT,UPDATE,DELETE ON public.%I TO auth_runtime',t);
  EXECUTE format('CREATE POLICY ng_runtime ON public.%I TO auth_runtime USING(true) WITH CHECK(true)',t);
 END LOOP;
 INSERT INTO ba_organization(id,name,slug,"createdAt","ngCreator","ngStatus","ngTier","ngVersion")
 SELECT id::text,name,'ng-'||id,created_at,created_by,status,'free',version FROM company_identity.company;
 INSERT INTO ba_member(id,"organizationId","userId",role,"createdAt","ngJoinedVia")
 SELECT gen_random_uuid()::text,company_id::text,user_id,role,created_at,'backfill' FROM company_identity.membership;
 INSERT INTO ba_invitation(id,"organizationId","inviterId",email,role,"ngDigest","expiresAt",status,"createdAt")
 SELECT id::text,company_id::text,inviter,email,role,digest,expires_at,CASE WHEN status='revoked' THEN 'canceled' ELSE status END,created_at FROM company_identity.invitation;
 IF EXISTS(SELECT FROM company_identity.company c WHERE NOT EXISTS(SELECT FROM ba_member m WHERE m."organizationId"=c.id::text AND role='owner'))
 OR EXISTS(SELECT company_id::text,user_id,role FROM company_identity.membership EXCEPT SELECT "organizationId","userId",role FROM ba_member)
 OR EXISTS(SELECT id::text,digest FROM company_identity.invitation EXCEPT SELECT id,"ngDigest" FROM ba_invitation)
 THEN RAISE EXCEPTION 'Backfill verification failed'; END IF;
 ALTER TABLE company_identity.company_application DROP CONSTRAINT company_application_company_id_fkey,ADD FOREIGN KEY(company_id) REFERENCES ba_organization("ngId");
 ALTER TABLE company_identity.event DROP CONSTRAINT event_company_id_fkey,ADD FOREIGN KEY(company_id) REFERENCES ba_organization("ngId");
 FOREACH t IN ARRAY ARRAY['membership','invitation','company'] LOOP
  EXECUTE format('ALTER TABLE company_identity.%I RENAME TO %I',t,'legacy_'||t);
  EXECUTE format('REVOKE ALL ON company_identity.%I FROM auth_runtime','legacy_'||t);
 END LOOP;
 CREATE VIEW company_identity.company WITH (security_invoker=true) AS
 SELECT "ngId" id,name,"ngCreator" created_by,"ngStatus" status,"ngVersion" version,"createdAt" created_at FROM ba_organization WHERE "ngCreator" IS NOT NULL;
 CREATE VIEW company_identity.membership WITH (security_invoker=true) AS
 SELECT CASE WHEN "organizationId" ~ '^[0-9a-f-]{36}$' THEN "organizationId"::uuid END company_id,"userId" user_id,role,"createdAt" created_at
 FROM ba_member WHERE "organizationId" IN (SELECT id FROM ba_organization WHERE "ngCreator" IS NOT NULL);
 CREATE VIEW company_identity.invitation WITH (security_invoker=true) AS
 SELECT id,"organizationId"::uuid company_id,"inviterId" inviter,email,role,"ngDigest" digest,"expiresAt" expires_at,status,"createdAt" created_at
 FROM ba_invitation WHERE "ngDigest" IS NOT NULL;
 GRANT SELECT,UPDATE,DELETE ON company_identity.company,company_identity.membership,company_identity.invitation TO auth_runtime;
 ALTER TABLE company_identity.event RENAME TO webhook_outbox;
 CREATE VIEW company_identity.event WITH (security_invoker=true) AS SELECT * FROM company_identity.webhook_outbox;
 GRANT SELECT,INSERT,DELETE ON company_identity.event TO auth_runtime;
 ALTER TABLE company_identity.audit RENAME TO audit_logs;
 REVOKE UPDATE,DELETE ON company_identity.audit_logs FROM auth_runtime;
 CREATE VIEW company_identity.audit WITH (security_invoker=true) AS SELECT * FROM company_identity.audit_logs;
 GRANT SELECT,INSERT ON company_identity.audit TO auth_runtime;
 ALTER TABLE ba_oauth_client ADD COLUMN client_type text DEFAULT 'client_project' NOT NULL CHECK(client_type IN ('first_party','client_project')),
 ADD COLUMN verified boolean NOT NULL DEFAULT false, ADD COLUMN trusted_origin text, ADD COLUMN product text CHECK(product IN ('erp','codemap','billing','webhooks'));
 UPDATE ba_oauth_client SET "skipConsent"=false,"requirePKCE"=true;
 ALTER TABLE ba_oauth_client ADD CHECK(client_type<>'first_party' OR (verified AND product IS NOT NULL AND "skipConsent" IS TRUE AND coalesce("subjectType",'public')='public'));
 ALTER TABLE ba_oauth_client ADD CHECK (NOT coalesce("skipConsent",false) OR (client_type='first_party' AND verified AND product IS NOT NULL));
 CREATE TABLE company_identity.service_key(digest text PRIMARY KEY,organization_id uuid NOT NULL REFERENCES ba_organization("ngId"),client_id text REFERENCES ba_oauth_client("clientId") ON DELETE CASCADE NOT NULL,expires_at timestamptz NOT NULL,revoked_at timestamptz);
 ALTER TABLE company_identity.service_key ENABLE ROW LEVEL SECURITY;
 CREATE POLICY lookup ON company_identity.service_key FOR SELECT TO auth_runtime USING(true);
 GRANT SELECT ON company_identity.service_key TO auth_runtime;
 FOREACH t IN ARRAY ARRAY['anon','authenticated','service_role'] LOOP
  IF EXISTS(SELECT FROM pg_roles WHERE rolname=t) THEN
   EXECUTE format('REVOKE ALL ON ba_passkey,ba_organization_role,company_identity.service_key FROM %I',t);
  END IF;
 END LOOP;
 INSERT INTO company_identity.migration(version) VALUES(2);
END $migration$;

CREATE OR REPLACE FUNCTION company_identity.native_owner() RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog AS $$
DECLARE cid text;
BEGIN
 IF TG_TABLE_NAME='ba_organization' THEN cid=NEW.id;
 ELSIF TG_OP='INSERT' THEN cid=NEW."organizationId";
 ELSE cid=OLD."organizationId"; END IF;
 UPDATE public.ba_organization SET "ngVersion"="ngVersion" WHERE id=cid AND "ngCreator" IS NOT NULL;
 IF FOUND AND NOT EXISTS(SELECT FROM public.ba_member WHERE "organizationId"=cid AND role='owner') THEN
  RAISE EXCEPTION 'Company must retain an owner' USING ERRCODE='23514';
 END IF;
 RETURN NULL;
END $$;
DO $$ BEGIN
 IF NOT EXISTS(SELECT FROM pg_trigger WHERE tgname='ng_native_org_owner' AND tgrelid='ba_organization'::regclass) THEN
 CREATE CONSTRAINT TRIGGER ng_native_org_owner AFTER INSERT ON ba_organization DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION company_identity.native_owner();
 CREATE CONSTRAINT TRIGGER ng_native_member_owner AFTER INSERT OR UPDATE OR DELETE ON ba_member DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION company_identity.native_owner();
 END IF;
END $$;
REVOKE ALL ON FUNCTION company_identity.native_owner() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION company_identity.native_owner() TO auth_runtime;
CREATE OR REPLACE FUNCTION company_identity.lifecycle() RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog AS $$
DECLARE uid text; org text; action_name text; target_id text;
BEGIN
 IF TG_TABLE_NAME='ba_session' THEN
  uid=NEW."userId"; action_name='session.created'; target_id=uid;
 ELSIF TG_TABLE_NAME='ba_oauth_consent' THEN
  IF TG_OP='DELETE' THEN uid=OLD."userId"; target_id=OLD."clientId"; action_name='consent.revoked';
  ELSE uid=NEW."userId"; target_id=NEW."clientId"; action_name='consent.granted'; END IF;
 ELSIF TG_TABLE_NAME='ba_oauth_client' THEN
  IF TG_OP='DELETE' THEN uid=OLD."userId"; target_id=OLD."clientId";
  ELSE uid=NEW."userId"; target_id=NEW."clientId"; END IF;
  action_name='client.'||lower(TG_OP);
 ELSIF TG_TABLE_NAME='ba_member' THEN
  org=OLD."organizationId";uid=OLD."userId";
  IF NOT EXISTS(SELECT FROM public.ba_organization WHERE id=org AND "ngCreator" IS NOT NULL) THEN RETURN NULL; END IF;
  IF TG_OP='UPDATE' AND OLD.role=NEW.role THEN RETURN NULL; END IF;
 ELSIF TG_TABLE_NAME='ba_organization' THEN
  IF NEW."ngCreator" IS NULL OR NEW."ngStatus"<>'suspended' THEN RETURN NULL; END IF;
  org=NEW.id;
 ELSIF TG_TABLE_NAME='company_application' THEN
  IF NEW.enabled THEN RETURN NULL; END IF;
  DELETE FROM public.ba_oauth_access_token WHERE "referenceId"=NEW.company_id::text AND "clientId"=NEW.client_id;
  DELETE FROM public.ba_oauth_refresh_token WHERE "referenceId"=NEW.company_id::text AND "clientId"=NEW.client_id;
  RETURN NULL;
 END IF;
 IF org IS NOT NULL THEN
  DELETE FROM public.ba_oauth_access_token WHERE "referenceId"=org AND (uid IS NULL OR "userId"=uid);
  DELETE FROM public.ba_oauth_refresh_token WHERE "referenceId"=org AND (uid IS NULL OR "userId"=uid);
  DELETE FROM public.ba_session WHERE "activeOrganizationId"=org AND (uid IS NULL OR "userId"=uid);
 ELSE
  INSERT INTO company_identity.audit_logs(id,actor,action,target,request_id) VALUES(gen_random_uuid(),coalesce(uid,current_user),action_name,target_id,gen_random_uuid());
 END IF;
 RETURN NULL;
END $$;
REVOKE ALL ON FUNCTION company_identity.lifecycle() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION company_identity.lifecycle() TO auth_runtime;
CREATE OR REPLACE TRIGGER ng_signin AFTER INSERT ON ba_session FOR EACH ROW EXECUTE FUNCTION company_identity.lifecycle();
CREATE OR REPLACE TRIGGER ng_consent AFTER INSERT OR UPDATE OR DELETE ON ba_oauth_consent FOR EACH ROW EXECUTE FUNCTION company_identity.lifecycle();
CREATE OR REPLACE TRIGGER ng_client AFTER INSERT OR UPDATE OR DELETE ON ba_oauth_client FOR EACH ROW EXECUTE FUNCTION company_identity.lifecycle();
CREATE OR REPLACE TRIGGER ng_offboard AFTER DELETE OR UPDATE OF role ON ba_member FOR EACH ROW EXECUTE FUNCTION company_identity.lifecycle();
CREATE OR REPLACE TRIGGER ng_suspension AFTER UPDATE OF "ngStatus" ON ba_organization FOR EACH ROW EXECUTE FUNCTION company_identity.lifecycle();
CREATE OR REPLACE TRIGGER ng_disable AFTER UPDATE OF enabled ON company_identity.company_application FOR EACH ROW EXECUTE FUNCTION company_identity.lifecycle();
CREATE OR REPLACE FUNCTION company_identity.check_grant() RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog AS $$
BEGIN
 IF EXISTS(SELECT FROM public.ba_oauth_client WHERE "clientId"=NEW."clientId" AND client_type='first_party') THEN
  PERFORM 1 FROM public.ba_organization o JOIN public.ba_member m ON m."organizationId"=o.id
    JOIN company_identity.company_application ca ON ca.company_id=o."ngId"
    JOIN company_identity.application a ON a.registered_client_id=ca.client_id
    JOIN public.ba_oauth_client c ON c."clientId"=ca.client_id
    JOIN public.ba_session s ON s.id=NEW."sessionId" AND s."userId"=m."userId" AND s."activeOrganizationId"=o.id
    WHERE o.id=NEW."referenceId" AND m."userId"=NEW."userId" AND ca.client_id=NEW."clientId" AND ca.enabled AND a.active AND o."ngStatus"='active' AND c.verified AND NOT coalesce(c.disabled,false)
    FOR SHARE OF o,m,ca,a,c,s;
  IF NOT FOUND THEN RAISE EXCEPTION 'Organization grant unavailable' USING ERRCODE='42501'; END IF;
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION company_identity.check_grant() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION company_identity.check_grant() TO auth_runtime;
CREATE OR REPLACE TRIGGER ng_access BEFORE INSERT ON ba_oauth_access_token FOR EACH ROW EXECUTE FUNCTION company_identity.check_grant();
CREATE OR REPLACE TRIGGER ng_refresh BEFORE INSERT ON ba_oauth_refresh_token FOR EACH ROW EXECUTE FUNCTION company_identity.check_grant();
COMMIT;
