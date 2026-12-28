-- Operator-managed identity-only trust. Existing clients retain their policy.
BEGIN;
ALTER TABLE public.ba_oauth_client ADD COLUMN IF NOT EXISTS identity_only boolean NOT NULL DEFAULT false;
ALTER TABLE public.ba_oauth_client DROP CONSTRAINT IF EXISTS ng_identity_client;
ALTER TABLE public.ba_oauth_client ADD CONSTRAINT ng_identity_client CHECK (NOT identity_only OR ((
 client_type='first_party' AND verified AND product IS NOT NULL AND "skipConsent" IS TRUE AND
 "requirePKCE" IS TRUE AND "tokenEndpointAuthMethod"='client_secret_basic' AND
 "applicationType"='web' AND trusted_origin IS NOT NULL AND trusted_origin LIKE 'https://%' AND
 coalesce("subjectType",'public')='public' AND scopes IS NOT NULL AND
 jsonb_typeof(scopes)='array' AND scopes <@ '["openid","profile","email"]'::jsonb AND scopes ? 'openid'
) IS TRUE));
CREATE OR REPLACE FUNCTION company_identity.check_grant() RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog AS $$
DECLARE identity_client boolean;
BEGIN
 SELECT identity_only INTO identity_client FROM public.ba_oauth_client
 WHERE "clientId"=NEW."clientId" AND NOT coalesce(disabled,false) FOR SHARE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Application unavailable' USING ERRCODE='42501'; END IF;
 IF identity_client THEN
  IF NEW."referenceId" IS NOT NULL OR NEW.scopes IS NULL OR
     NOT (NEW.scopes <@ '["openid","profile","email"]'::jsonb) OR
     jsonb_typeof(NEW.scopes)<>'array' OR NOT (NEW.scopes ? 'openid') OR
     EXISTS(SELECT FROM company_identity.user_status WHERE user_id=NEW."userId" AND NOT active) OR
     NOT EXISTS(SELECT FROM public.ba_session s WHERE s.id=NEW."sessionId" AND s."userId"=NEW."userId" AND s."expiresAt">now()) THEN
   RAISE EXCEPTION 'Identity grant unavailable' USING ERRCODE='42501';
  END IF;
  RETURN NEW;
 END IF;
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
COMMIT;
