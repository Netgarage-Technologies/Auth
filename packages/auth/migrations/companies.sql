-- Additive, transactional, owner-run. Keep AUTH_COMPANIES_ENABLED unset until approved.
BEGIN;
CREATE SCHEMA company_identity;
REVOKE ALL ON SCHEMA company_identity FROM PUBLIC;
CREATE TABLE company_identity.company (
 id uuid PRIMARY KEY, name text NOT NULL CHECK(length(name) BETWEEN 1 AND 120),
 created_by text NOT NULL REFERENCES public.ba_user(id), status text NOT NULL DEFAULT 'active' CHECK(status IN ('active','suspended')),
 version bigint NOT NULL DEFAULT 1 CHECK(version>0), created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON company_identity.company(created_by);
CREATE TABLE company_identity.membership (
 company_id uuid NOT NULL REFERENCES company_identity.company(id), user_id text NOT NULL REFERENCES public.ba_user(id),
 role text NOT NULL CHECK(role IN ('owner','admin','member')), created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(company_id,user_id)
);
CREATE INDEX ON company_identity.membership(user_id,company_id);
CREATE TABLE company_identity.user_status (
 user_id text PRIMARY KEY REFERENCES public.ba_user(id), active boolean NOT NULL DEFAULT true, version bigint NOT NULL DEFAULT 1 CHECK(version>0)
);
CREATE TABLE company_identity.invitation (
 id uuid PRIMARY KEY, company_id uuid NOT NULL REFERENCES company_identity.company(id), email text NOT NULL CHECK(length(email)<=254),
 role text NOT NULL CHECK(role IN ('admin','member')), inviter text NOT NULL REFERENCES public.ba_user(id),
 digest text UNIQUE NOT NULL, expires_at timestamptz NOT NULL,
 status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','accepted','revoked')), created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON company_identity.invitation(company_id,status);
CREATE TABLE company_identity.application (
 client_id text PRIMARY KEY,
 registered_client_id text UNIQUE REFERENCES public.ba_oauth_client("clientId") ON DELETE SET NULL,
 issuer text NOT NULL DEFAULT 'https://auth.netgarage.in/api/oidc',
 name text NOT NULL CHECK(length(name) BETWEEN 1 AND 120),
 active boolean NOT NULL DEFAULT true, webhook_url text, key_id text,
 CHECK((webhook_url IS NULL)=(key_id IS NULL)), CHECK(registered_client_id IS NULL OR registered_client_id=client_id)
);
CREATE TABLE company_identity.company_application (
 company_id uuid NOT NULL REFERENCES company_identity.company(id), client_id text NOT NULL REFERENCES company_identity.application(client_id),
 enabled boolean NOT NULL, PRIMARY KEY(company_id,client_id)
);
CREATE TABLE company_identity.event (
 id uuid PRIMARY KEY, company_id uuid NOT NULL REFERENCES company_identity.company(id), version bigint NOT NULL CHECK(version>0),
 type text NOT NULL, payload jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(company_id,version)
);
CREATE TABLE company_identity.delivery (
 event_id uuid NOT NULL REFERENCES company_identity.event(id) ON DELETE CASCADE, client_id text NOT NULL REFERENCES company_identity.application(client_id),
 state text NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','running','delivered','dead')), attempts int NOT NULL DEFAULT 0,
 next_at timestamptz NOT NULL DEFAULT now(), lease uuid, updated_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(event_id,client_id)
);
CREATE INDEX ON company_identity.delivery(next_at) WHERE state IN ('pending','running');
CREATE TABLE company_identity.audit (
 id uuid PRIMARY KEY, actor text NOT NULL, company_id uuid, action text NOT NULL, target text,
 request_id uuid NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON company_identity.audit(created_at);
CREATE TABLE company_identity.rate_limit (bucket text PRIMARY KEY, count int NOT NULL, expires_at timestamptz NOT NULL);
CREATE FUNCTION company_identity.retain_owner() RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog AS $$
DECLARE cid uuid; ids uuid[];
BEGIN
 IF TG_TABLE_NAME='company' THEN ids=ARRAY[NEW.id];
 ELSIF TG_OP='INSERT' THEN ids=ARRAY[NEW.company_id];
 ELSIF TG_OP='DELETE' THEN ids=ARRAY[OLD.company_id];
 ELSE ids=ARRAY[OLD.company_id,NEW.company_id]; END IF;
 FOR cid IN SELECT DISTINCT v FROM unnest(ids) v ORDER BY v LOOP
  UPDATE company_identity.company SET version=version WHERE id=cid;
  IF FOUND AND NOT EXISTS(SELECT 1 FROM company_identity.membership WHERE company_id=cid AND role='owner') THEN
   RAISE EXCEPTION 'Company must retain an owner' USING ERRCODE='23514';
  END IF;
 END LOOP;
 RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER company_has_owner AFTER INSERT ON company_identity.company DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION company_identity.retain_owner();
CREATE CONSTRAINT TRIGGER membership_retains_owner AFTER INSERT OR UPDATE OR DELETE ON company_identity.membership DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION company_identity.retain_owner();
-- Keep a tombstone when an OIDC client is deleted/disabled, while allowing the
-- existing library to revoke/delete credentials without FK failures.
CREATE FUNCTION company_identity.revoke_oidc_application() RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog AS $$
DECLARE client text; cid uuid; eid uuid; seq bigint; body jsonb; base text; request uuid;
BEGIN
 IF TG_TABLE_SCHEMA='public' THEN
  IF NOT COALESCE(NEW.disabled,false) OR COALESCE(OLD.disabled,false) THEN RETURN NEW; END IF;
  client=NEW."clientId";
 ELSE
  IF OLD.registered_client_id IS NULL OR NEW.registered_client_id IS NOT NULL THEN RETURN NEW; END IF;
  client=NEW.client_id;
 END IF;
 SELECT issuer INTO base FROM company_identity.application WHERE client_id=client;
 IF NOT FOUND THEN RETURN NEW; END IF;
 UPDATE company_identity.application SET active=false WHERE client_id=client;
 request=gen_random_uuid();
 FOR cid IN SELECT c.id FROM company_identity.company c JOIN company_identity.company_application ca ON ca.company_id=c.id WHERE ca.client_id=client AND ca.enabled ORDER BY c.id FOR UPDATE OF c LOOP
  UPDATE company_identity.company_application SET enabled=false WHERE company_id=cid AND client_id=client;
  UPDATE company_identity.company SET version=version+1 WHERE id=cid RETURNING version INTO seq;
  eid=gen_random_uuid();
  body=jsonb_build_object('id',eid,'schema_version',1,'type','application.revoked','created_at',now(),'issuer',base,'company_id',cid,'company_version',seq::text,'subject',client,'reason','oidc_client_revoked');
  INSERT INTO company_identity.event(id,company_id,version,type,payload) VALUES(eid,cid,seq,'application.revoked',body);
  INSERT INTO company_identity.delivery(event_id,client_id) SELECT eid,ca.client_id FROM company_identity.company_application ca JOIN company_identity.application a USING(client_id)
   WHERE ca.company_id=cid AND a.webhook_url IS NOT NULL AND (ca.enabled OR ca.client_id=client);
  INSERT INTO company_identity.audit(id,actor,company_id,action,target,request_id) VALUES(gen_random_uuid(),'system:oidc-client-revocation',cid,'application.revoked',client,request);
 END LOOP;
 RETURN NEW;
END $$;
CREATE TRIGGER company_oidc_deleted AFTER UPDATE OF registered_client_id ON company_identity.application FOR EACH ROW EXECUTE FUNCTION company_identity.revoke_oidc_application();
CREATE TRIGGER company_oidc_disabled AFTER UPDATE OF disabled ON public.ba_oauth_client FOR EACH ROW EXECUTE FUNCTION company_identity.revoke_oidc_application();
-- Serialize session/token creation with operator suspension of the same user.
CREATE FUNCTION company_identity.guard_identity_status() RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog AS $$
BEGIN
 IF NEW."userId" IS NOT NULL THEN
  PERFORM 1 FROM public.ba_user WHERE id=NEW."userId" FOR SHARE;
  IF EXISTS(SELECT 1 FROM company_identity.user_status WHERE user_id=NEW."userId" AND NOT active) THEN
   RAISE EXCEPTION 'Account unavailable' USING ERRCODE='42501';
  END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER company_identity_session_guard BEFORE INSERT ON public.ba_session FOR EACH ROW EXECUTE FUNCTION company_identity.guard_identity_status();
CREATE TRIGGER company_identity_access_guard BEFORE INSERT ON public.ba_oauth_access_token FOR EACH ROW EXECUTE FUNCTION company_identity.guard_identity_status();
CREATE TRIGGER company_identity_refresh_guard BEFORE INSERT ON public.ba_oauth_refresh_token FOR EACH ROW EXECUTE FUNCTION company_identity.guard_identity_status();
REVOKE ALL ON ALL TABLES IN SCHEMA company_identity FROM PUBLIC;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA company_identity FROM PUBLIC;
DO $$ DECLARE t text; r text; BEGIN
 FOREACH r IN ARRAY ARRAY['anon','authenticated','service_role'] LOOP
  IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname=r) THEN
   EXECUTE format('REVOKE ALL ON SCHEMA company_identity FROM %I',r);
   EXECUTE format('REVOKE ALL ON ALL TABLES IN SCHEMA company_identity FROM %I',r);
   EXECUTE format('REVOKE ALL ON ALL FUNCTIONS IN SCHEMA company_identity FROM %I',r);
  END IF;
 END LOOP;
 FOR t IN SELECT tablename FROM pg_tables WHERE schemaname='company_identity' LOOP
  EXECUTE format('ALTER TABLE company_identity.%I ENABLE ROW LEVEL SECURITY',t);
  IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='auth_runtime') THEN
   EXECUTE format('CREATE POLICY auth_runtime_access ON company_identity.%I TO auth_runtime USING(true) WITH CHECK(true)',t);
  END IF;
 END LOOP;
 IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='auth_runtime') THEN
  GRANT USAGE ON SCHEMA company_identity TO auth_runtime;
  GRANT SELECT,INSERT,UPDATE,DELETE ON ALL TABLES IN SCHEMA company_identity TO auth_runtime;
  GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA company_identity TO auth_runtime;
 END IF;
END $$;
CREATE TABLE company_identity.migration (version int PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now());
REVOKE ALL ON company_identity.migration FROM PUBLIC;
ALTER TABLE company_identity.migration ENABLE ROW LEVEL SECURITY;
INSERT INTO company_identity.migration(version) VALUES(1);
COMMIT;
