create table "ba_oidc_jwks" ("id" text not null primary key, "publicKey" text not null, "privateKey" text not null, "createdAt" timestamptz not null, "expiresAt" timestamptz, "alg" text, "crv" text);

create table "ba_oauth_client" ("id" text not null primary key, "clientId" text not null unique, "clientSecret" text, "clientDiscoveryId" text, "disabled" boolean, "skipConsent" boolean, "enableEndSession" boolean, "subjectType" text, "scopes" jsonb, "clientCredentialsScopes" jsonb, "userId" text references "ba_user" ("id") on delete cascade, "createdAt" timestamptz, "updatedAt" timestamptz, "name" text, "uri" text, "icon" text, "contacts" jsonb, "tos" text, "policy" text, "softwareId" text, "softwareVersion" text, "softwareStatement" text, "redirectUris" jsonb not null, "postLogoutRedirectUris" jsonb, "backchannelLogoutUri" text, "backchannelLogoutSessionRequired" boolean, "tokenEndpointAuthMethod" text, "applicationType" text, "jwks" text, "jwksUri" text, "grantTypes" jsonb, "responseTypes" jsonb, "requirePKCE" boolean, "dpopBoundAccessTokens" boolean, "referenceId" text, "metadata" jsonb);

create table "ba_oauth_resource" ("id" text not null primary key, "identifier" text not null unique, "name" text not null, "accessTokenTtl" integer, "refreshTokenTtl" integer, "signingAlgorithm" text, "signingKeyId" text, "allowedScopes" jsonb, "customClaims" jsonb, "dpopBoundAccessTokensRequired" boolean, "disabled" boolean, "createdAt" timestamptz, "updatedAt" timestamptz, "policyVersion" integer, "metadata" jsonb);

create table "ba_oauth_client_resource" ("id" text not null primary key, "clientId" text not null references "ba_oauth_client" ("clientId") on delete cascade, "resourceId" text not null references "ba_oauth_resource" ("identifier") on delete cascade, "metadata" jsonb, "createdAt" timestamptz);

create table "ba_oauth_refresh_token" ("id" text not null primary key, "token" text not null unique, "clientId" text not null references "ba_oauth_client" ("clientId") on delete cascade, "sessionId" text references "ba_session" ("id") on delete set null, "userId" text not null references "ba_user" ("id") on delete cascade, "referenceId" text, "authorizationCodeId" text, "resources" jsonb, "requestedUserInfoClaims" jsonb, "expiresAt" timestamptz not null, "createdAt" timestamptz not null, "revoked" timestamptz, "rotatedAt" timestamptz, "rotationReplayResponse" text, "rotationReplayExpiresAt" timestamptz, "authTime" timestamptz, "confirmation" jsonb, "scopes" jsonb not null);

create table "ba_oauth_access_token" ("id" text not null primary key, "token" text not null unique, "clientId" text not null references "ba_oauth_client" ("clientId") on delete cascade, "sessionId" text references "ba_session" ("id") on delete set null, "userId" text references "ba_user" ("id") on delete cascade, "referenceId" text, "authorizationCodeId" text, "resources" jsonb, "requestedUserInfoClaims" jsonb, "refreshId" text references "ba_oauth_refresh_token" ("id") on delete cascade, "expiresAt" timestamptz not null, "createdAt" timestamptz not null, "revoked" timestamptz, "confirmation" jsonb, "scopes" jsonb not null);

create table "ba_oauth_consent" ("id" text not null primary key, "clientId" text not null references "ba_oauth_client" ("clientId") on delete cascade, "userId" text references "ba_user" ("id") on delete cascade, "referenceId" text, "resources" jsonb, "requestedUserInfoClaims" jsonb, "scopes" jsonb not null, "createdAt" timestamptz not null, "updatedAt" timestamptz not null);

create table "ba_oauth_client_assertion" ("id" text not null primary key, "expiresAt" timestamptz not null);

create index "ba_oauth_client_userId_idx" on "ba_oauth_client" ("userId");

create index "ba_oauth_client_resource_clientId_idx" on "ba_oauth_client_resource" ("clientId");

create index "ba_oauth_client_resource_resourceId_idx" on "ba_oauth_client_resource" ("resourceId");

create index "ba_oauth_refresh_token_clientId_idx" on "ba_oauth_refresh_token" ("clientId");

create index "ba_oauth_refresh_token_sessionId_idx" on "ba_oauth_refresh_token" ("sessionId");

create index "ba_oauth_refresh_token_userId_idx" on "ba_oauth_refresh_token" ("userId");

create index "ba_oauth_refresh_token_authorizationCodeId_idx" on "ba_oauth_refresh_token" ("authorizationCodeId");

create index "ba_oauth_access_token_clientId_idx" on "ba_oauth_access_token" ("clientId");

create index "ba_oauth_access_token_sessionId_idx" on "ba_oauth_access_token" ("sessionId");

create index "ba_oauth_access_token_userId_idx" on "ba_oauth_access_token" ("userId");

create index "ba_oauth_access_token_authorizationCodeId_idx" on "ba_oauth_access_token" ("authorizationCodeId");

create index "ba_oauth_access_token_refreshId_idx" on "ba_oauth_access_token" ("refreshId");

create index "ba_oauth_consent_clientId_idx" on "ba_oauth_consent" ("clientId");

create index "ba_oauth_consent_userId_idx" on "ba_oauth_consent" ("userId");

create unique index "ba_oauth_client_resource_clientId_resourceId_uidx" on "ba_oauth_client_resource" ("clientId", "resourceId");

-- Covers every session deletion, including direct ERP SQL and bulk revocation.
-- Revoke before the provider FKs can turn a browser grant into a sessionless one.
CREATE OR REPLACE FUNCTION public.netgarage_revoke_provider_tokens()
RETURNS trigger LANGUAGE plpgsql SET search_path = pg_catalog AS $$
BEGIN
    DELETE FROM public.ba_oauth_access_token WHERE "sessionId" = OLD.id;
    DELETE FROM public.ba_oauth_refresh_token WHERE "sessionId" = OLD.id;
    RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS netgarage_revoke_provider_tokens ON public.ba_session;
CREATE TRIGGER netgarage_revoke_provider_tokens
BEFORE DELETE ON public.ba_session
FOR EACH ROW EXECUTE FUNCTION public.netgarage_revoke_provider_tokens();
