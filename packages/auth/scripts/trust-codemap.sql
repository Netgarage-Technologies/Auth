-- Apply identity-only.sql and deploy the matching provider before running this.
-- Owner-only, exact production registration. No credentials are stored here.
BEGIN;
DO $$
DECLARE before_row public.ba_oauth_client; after_row public.ba_oauth_client;
BEGIN
 SELECT * INTO STRICT before_row FROM public.ba_oauth_client
 WHERE "clientId"='YdyYBsvmrmQCbcTPKQFGlSmHfxBhUJkJ' FOR UPDATE;
 IF coalesce(before_row.disabled,false) OR
    before_row."redirectUris" IS DISTINCT FROM '["https://codemap.netgarage.in/auth/callback"]'::jsonb OR
    before_row.scopes IS DISTINCT FROM '["openid","profile","email"]'::jsonb OR
    before_row."applicationType" IS DISTINCT FROM 'web' OR
    before_row."tokenEndpointAuthMethod" IS DISTINCT FROM 'client_secret_basic' OR
    coalesce(before_row."subjectType",'public')<>'public' THEN
  RAISE EXCEPTION 'Unexpected CodeMap registration; no trust applied';
 END IF;
 UPDATE public.ba_oauth_client SET client_type='first_party', verified=true,
   identity_only=true, product='codemap', trusted_origin='https://codemap.netgarage.in',
   "skipConsent"=true, "requirePKCE"=true
 WHERE "clientId"=before_row."clientId" RETURNING * INTO STRICT after_row;
 IF (to_jsonb(before_row)-ARRAY['client_type','verified','identity_only','product','trusted_origin','skipConsent','requirePKCE'])
    IS DISTINCT FROM
    (to_jsonb(after_row)-ARRAY['client_type','verified','identity_only','product','trusted_origin','skipConsent','requirePKCE']) THEN
  RAISE EXCEPTION 'Unexpected registration change; rolling back';
 END IF;
END $$;
COMMIT;
SELECT name,client_type,verified,identity_only,"skipConsent",scopes,"redirectUris"
FROM public.ba_oauth_client WHERE "clientId"='YdyYBsvmrmQCbcTPKQFGlSmHfxBhUJkJ';
