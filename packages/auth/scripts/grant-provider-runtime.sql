-- After identity/provider migrations, run as owner. Substitute tenant_db and
-- auth_runtime. Create a NOSUPERUSER/NOBYPASSRLS LOGIN role separately.
GRANT CONNECT ON DATABASE tenant_db TO auth_runtime;
GRANT USAGE ON SCHEMA public TO auth_runtime;
GRANT SELECT, INSERT, UPDATE, DELETE ON ba_user, ba_session, ba_account,
    ba_verification, ba_jwks, ba_organization, ba_member, ba_invitation,
    ba_two_factor, ba_sso_provider, ba_rate_limit, ba_oidc_jwks,
    ba_oauth_client, ba_oauth_resource, ba_oauth_client_resource,
    ba_oauth_access_token, ba_oauth_refresh_token, ba_oauth_consent,
    ba_oauth_client_assertion TO auth_runtime;

-- ERP binding reads are only needed when this database also hosts ERP.
-- This does not create ERP records or grant the provider any ERP permissions.
DO $$ BEGIN
    IF to_regclass('public.auth_identities') IS NOT NULL THEN
        GRANT SELECT (subject, tenant_id) ON public.auth_identities TO auth_runtime;
    END IF;
END $$;
