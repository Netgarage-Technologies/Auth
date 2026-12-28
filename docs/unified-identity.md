# NetGarage Account rollout

This branch is a local release candidate. The live v1 company system remains in service. No deployment or database change accompanies this document.

## Audit and schema mapping

| Earlier system | Unified release |
| --- | --- |
| Separate ERP plugin and company records | One Better Auth organization, member and invitation store |
| ERP administrator membership inserted by SSO setup | Legacy records have null ngCreator and are excluded from product discovery. SSO setup requires a legacy ID. The ERP identity binding remains mandatory |
| company_identity.company | ba_organization, UUID converted to text with ngId for extension foreign keys, name, ngCreator, ngVersion, ngStatus, ngTier, erpMapping and creation date |
| membership | ba_member with original organization, user, role and createdAt. New member IDs and ngJoinedVia mark backfilled records |
| invitation | ba_invitation preserves ID, inviter, email, role, digest and timestamps. Revoked becomes canceled |
| company_application and application | Normalized owner enablement, operator approval, key references and lifecycle records. No second enabled-app list |
| event, delivery and audit | webhook_outbox, existing delivery leases, append-only audit_logs. Invoker views support v1 event and audit readers |
| OIDC clients | All start as client_project. An owner-managed record classifies trusted clients separately from ordinary registration |
| Browser session, identity and ERP keys | Retained. An app grant additionally checks organization context. A central session can exist before a user chooses an app |

## Phase 1 — database

Use a separate clone of the v1 PostgreSQL schema for rehearsal. Existing Better Auth core, provider and v1 company migrations plus the restricted auth_runtime grants must already be installed. For new environments provision those first. Preserve v1 deployment and export the affected schemas, data, role grants and functions with a verified restore before production. Run from the repository root with the database owner's private PG environment and TLS verification. Keep migration credentials out of Vercel.

```sh
psql -X -v ON_ERROR_STOP=1 -f packages/auth/migrations/unified.sql
```

Run on a clone twice and compare counts, IDs, roles, invitation digests and expirations. Include ERP login, existing SSO bindings and active browser sessions. During cutover pause organization writes, drain workers and use a maintenance window. The transaction locks both sources. Adding the stored UUID column can rewrite ba_organization and block reads. Foreign key validation also locks extension tables. The SQL uses a five-second lock timeout and a 90-second statement timeout. Duplicate identifiers, conflicting slugs and missing owners abort the transaction. The migration records version 2 and keeps the v1 sources as legacy_company, legacy_membership and legacy_invitation with runtime grants removed. Repeated execution skips the copy and refreshes lifecycle functions. New tables and functions must remain private to the server. Confirm the following checks as migration owner.

```sql
SELECT version,applied_at FROM company_identity.migration;
SELECT count(*) FROM company_identity.legacy_company;
SELECT count(*) FROM ba_organization WHERE "ngCreator" IS NOT NULL;
SELECT company_id::text,user_id,role FROM company_identity.legacy_membership
EXCEPT SELECT "organizationId","userId",role FROM ba_member;
SELECT id::text,digest FROM company_identity.legacy_invitation
EXCEPT SELECT id,"ngDigest" FROM ba_invitation;
SELECT count(*) FROM ba_organization o WHERE "ngCreator" IS NOT NULL
AND NOT EXISTS (SELECT FROM ba_member WHERE "organizationId"=o.id AND role='owner');
SELECT has_table_privilege('auth_runtime','company_identity.audit_logs','DELETE');
```

Require matching counts, empty differences, zero ownerless rows and false for audit deletion. Verify RLS on new tables and that anon, authenticated and service_role have no grants. Keep the company flag off during the transition. The old v1 writer is incompatible with the new views. Switch all instances together before resuming writes. On failure before commit PostgreSQL rolls back. After commit isolate company writes, use the former release with companies disabled for identity-only traffic, preserve all new rows and repair forward. If a database restore is necessary, restore to a separate database first, reconcile any later identity and company writes, verify sessions, grants and SSO, then switch connections. Never restore an old membership snapshot over newer changes.

## Phase 2 — client policy

Keep `BETTER_AUTH_URL` and `NEXT_PUBLIC_AUTH_URL` at `https://auth.netgarage.in` and the issuer at `https://auth.netgarage.in/api/oidc`. Set `AUTH_COMPANIES_ENABLED=1` only after migration. Keep the existing validated mail, TLS, cookie, administrator, origin, webhook and cron settings from [the example](../apps/auth/.env.production.example). There are no new required paid services. Use database settings for trust decisions. Registration alone cannot confer first-party trust. A database operator must validate the client owner, exact HTTPS callbacks, product, first-party domain control and logo before applying a parameterized update such as the following with psql variables. No clients are promoted automatically.

```sql
UPDATE ba_oauth_client SET client_type='first_party',verified=true,
  product=:'product',trusted_origin=:'origin',"skipConsent"=true,"requirePKCE"=true
WHERE "clientId"=:'client_id' AND NOT coalesce(disabled,false)
  AND "tokenEndpointAuthMethod"='client_secret_basic'
  AND coalesce("subjectType",'public')='public'
RETURNING "clientId",product;
```

Use erp, codemap, billing or webhooks as the product. Require exactly one updated row. Keep external clients on client_project, skipConsent false and trusted_origin null. Only vetted icons served at /client-logos/<name>.png or .webp are shown. The operator approves the client in /company-operators, then each organization owner enables it separately. For multiple eligible organizations choose one at /account before retrying authorization. Existing ERP organizations never become eligible implicitly. Carry out any ERP mapping separately. First-party access is checked after account login and again at grant issuance. Sensitive actions require a session created within ten minutes. Check downstream authorization on each privileged action.

## Phase 3 — operations

Provision service keys in a secret manager as 32 random bytes encoded base64url without padding. Only the receiving backend gets the secret. Supply its lowercase SHA-256 hex digest, organization and client via psql variables. Restrict issuance to approved integrations. A service key alone confers no application enablement. Rotate by inserting a replacement, switching consumers and setting revoked_at=now() for the old digest. Use separate credentials for OIDC and webhook verification.

```sql
INSERT INTO company_identity.service_key(digest,organization_id,client_id,expires_at)
VALUES (:'digest',:'organization_id',:'client_id',now()+interval '30 days');
```

[Client integration](../CLIENT_INTEGRATION.md) describes reconciliation. The outbox preserves v1 type names and adds event_name for native organization and member names. Delivery uses Standard Webhooks HMAC-SHA256 with the existing retry policy and daily Vercel worker. Keep receiver secrets server-side. Service access is scoped to a single organization and client. Audit history is append-only for the runtime. The database owner handles historical retention and exports. Client lifecycle triggers identify the client owner or database principal. Correlate with provider access logs for administrative attribution. Session creation records successful sessions, including verification and MFA completion. It does not record passwords, verification codes or tokens.

## Phase 4 — verification

Run `pnpm install --frozen-lockfile`, `pnpm typecheck`, `pnpm lint`, `pnpm test` and `pnpm --filter auth exec next build --webpack` using synthetic configuration. Set AUTH_PROVIDER_TEST_ADMIN_URL to a disposable loopback PostgreSQL administrator database. Run these after the build finishes.

```sh
AUTH_COMPANY_TEST_NEXT_RUNTIME=1 pnpm --filter @netgarage/auth auth:test:companies
AUTH_PROVIDER_TEST_NEXT_RUNTIME=1 pnpm --filter @netgarage/auth exec node --import tsx scripts/verify-provider.ts
```

Before release, test real WebAuthn enrollment and authentication on the intended HTTPS origin, account switching across browsers, a real mail round trip, ERP SSO against a staging tenant, external client callbacks, webhook receiver delivery and a restore rehearsal. Session state stays in PostgreSQL. The rate limiter uses Better Auth customStorage with an atomic PostgreSQL increment so that adding shared rate counters does not introduce a separate session cache.

### Local results

On Node 24 with disposable PostgreSQL, 108 company checks, 73 provider checks and 32 configuration checks passed. The Next production build, workspace type check and production dependency audit passed. Lint reported the pre-existing ERP register page effect warning. Deployment targets Node 22. No live tenant, hosted email, hardware authenticator, production app credential or live receiver was used. Integration snippets are examples for downstream applications and have not been run in those applications.

## Trusted identity-only applications

Apply packages/auth/migrations/identity-only.sql as database owner after unified.sql and before deploying the identity-only policy. It adds identity_only=false to existing registrations and preserves company grant validation. Deploy the new provider before promoting any client. This ordering keeps existing clients on their current policy throughout rollout.

An operator may classify an individually reviewed in-house registration as first_party with identity_only=true, verified=true, skipConsent=true, requirePKCE=true, its product and exact HTTPS trusted_origin. Keep scopes and redirectUris unchanged. Identity-only registrations must use client_secret_basic, public subjects and web callbacks, and their scopes must contain openid and be a subset of openid, profile and email. The database rejects other scopes. Check the application owner, callback ownership and deployed client before updating one row. Do not grant company integration approval or company membership as part of identity trust.

Identity-only authorization works for accounts without company membership or an active organization. Its tokens contain no organization claims or permissions, cannot reference a company, and cannot authorize company APIs. Disabled registrations and suspended users remain denied. Explicit prompt=consent remains supported. External clients still require consent. Existing first-party company applications still require an enabled organization and matching application permission.

The runtime registration/update API cannot assign identity_only or verified. Trust remains an operator database action. To remove trust, atomically set identity_only=false, client_type=client_project, verified=false, skipConsent=false, product=NULL and trusted_origin=NULL, preserving scopes and callbacks. To roll back provider code, first remove identity-only trust from all affected clients and revoke their existing OAuth grants using the operator process. Keep the additive column and grant constraints while investigating. The older provider requires company enablement for any first-party app.

Run the disposable PostgreSQL company suite with pnpm --filter @netgarage/auth auth:test:companies using a loopback-only AUTH_PROVIDER_TEST_ADMIN_URL. It exercises the actual provider, token exchange, API denial, scope constraints, suspension, external consent, company authorization and idempotent migration.

CodeMap production uses the reviewed activation in packages/auth/scripts/trust-codemap.sql. It locks exactly the existing client, checks the original scopes and callback, updates only trust/PKCE fields and rolls back if any other registration field changes. Run it after deploying the identity-only policy. Verify the public client-brand endpoint returns verified=true, and complete a real CodeMap sign-in without company selection or consent. Keep this script and the migration with future deployment checklists so a restored or recreated environment does not silently lose the policy.
