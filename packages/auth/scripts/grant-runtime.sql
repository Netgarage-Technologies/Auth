-- Run after migrations as the database owner. Create the LOGIN role separately
-- with a securely supplied password, then substitute its name for auth_runtime.
GRANT CONNECT ON DATABASE tenant_db TO auth_runtime;
GRANT USAGE ON SCHEMA public TO auth_runtime;
GRANT SELECT, INSERT, UPDATE, DELETE ON ba_user, ba_session, ba_account,
    ba_verification, ba_jwks, ba_organization, ba_member, ba_invitation,
    ba_two_factor, ba_sso_provider, ba_rate_limit TO auth_runtime;

GRANT SELECT (subject, tenant_id) ON auth_identities TO auth_runtime;
