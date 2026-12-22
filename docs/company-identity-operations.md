# Company identity rollout and recovery

Status: local implementation. This document is a production approval proposal, not evidence of deployment. Do not apply production migrations, enable the feature, or upgrade subscriptions without the user's review/approval. CodeMap is outside this change.

## Concrete impact

`packages/auth/migrations/companies.sql` is an additive transaction creating the private `company_identity` schema with 11 tables: company, membership, user_status, invitation, application, company_application, event, delivery, audit, rate_limit, migration. It adds indexes and two deferred last-owner constraint triggers. It also adds three BEFORE INSERT suspension guards on the existing public ba_session, ba_oauth_access_token and ba_oauth_refresh_token tables. It also installs an OIDC client-disable trigger and a private client-tombstone trigger so deleting/disabling a company-connected client remains supported and emits application revocations. It does not rewrite or backfill existing identity/ERP data, change passwords, replace OIDC keys, enable M2M, widen cookies, or enroll legacy ERP organizations.

Existing identity tables and the auth runtime role must exist first. The SQL denies PUBLIC, anon, authenticated and service_role access to the new schema/tables/functions when those roles exist. Every new table has RLS enabled. The existing `auth_runtime` receives schema usage, CRUD on the ten domain/operational tables and execution of the three constraint/lifecycle functions; migration bookkeeping is owner-only. Policies allow this trusted server role while tenant/actor authorization remains explicit in the server API. The schema must remain outside Supabase's exposed schemas.

The suspension guards lock the existing user row and reject new identity sessions/provider grants for suspended users. Existing records are initially active by absence of a user_status row. Guard installation takes ordinary PostgreSQL DDL locks on four auth tables, briefly blocking concurrent writes. Schedule a quiet window, inspect locks, use a backup/restore point available on the existing plan, and set migration lock/statement timeouts in the owner session rather than waiting unboundedly.

## Development

Use a disposable local PostgreSQL database. Never use production secrets or an actual customer database for tests.

```sh
pnpm install --frozen-lockfile
pnpm typecheck
pnpm lint
pnpm test
# Supply only a disposable loopback PostgreSQL admin URL through the environment:
pnpm --filter @netgarage/auth auth:test:companies
pnpm --filter @netgarage/auth exec node --import tsx scripts/verify-provider.ts
# Optional real Next production-runtime variant after building:
# AUTH_PROVIDER_TEST_NEXT_RUNTIME=1 with the same disposable admin URL
# AUTH_COMPANY_TEST_NEXT_RUNTIME=1 for the company suite HTTP variant
```

Both database suites read `AUTH_PROVIDER_TEST_ADMIN_URL`, reject non-loopback hosts and create/drop uniquely named synthetic databases. The company suite creates a unique restricted runtime role, exercises RLS/grants and removes that role on completion. Tests do not send external mail; verification links and keys are synthetic and remain in memory.

Add these to a private local environment alongside the existing Auth settings:

```dotenv
AUTH_COMPANIES_ENABLED=1
# Only exact, canonical HTTPS webhook URLs approved for relying applications.
AUTH_COMPANY_WEBHOOK_URLS=
# A server-only JSON object mapping unique key IDs to Standard Webhooks whsec values.
# Leave empty until webhook integration is configured. Do not commit real values.
AUTH_COMPANY_WEBHOOK_KEYS=
# Optional worker/scheduler authentication; at least 32 characters if configured.
CRON_SECRET=
```

`BETTER_AUTH_URL` must be the canonical Auth origin, without a trailing slash. Local HTTP loopback is supported outside production. Keep `AUTH_PROVIDER_ADMIN_EMAILS` restricted to verified provider operators; company roles never grant platform controls. Invitation mail reuses existing AUTH_EMAIL_FROM and RESEND_API_KEY/SMTP settings. No new email service is required.

## Proposed production sequence (requires approval)

1. Review the exact migration, new scope, guard triggers, runtime grants, API/event contract and retention policy. Retain the current application deployment identifier and an appropriate database backup/export for the free plan; do not assume free PITR exists.
2. Keep `AUTH_COMPANIES_ENABLED` absent/0. Use an owner-only `AUTH_MIGRATION_DATABASE_URL` in a private migration environment, with the existing verified TLS CA configuration. Dry-run: `pnpm --filter @netgarage/auth auth:migrate:companies`. Review the SQL. Only after approval run that command with `-- --apply` (or invoke `node --import tsx scripts/migrate-companies.ts --apply` from packages/auth). Never put migration-owner credentials into Vercel runtime variables.
3. Verify version 1, all table RLS flags, no public/API-role grants, both owner constraints, all three identity guard triggers, and both OIDC lifecycle triggers and the runtime role's intended permissions. The runner skips an already recorded version; unexpected partial schemas require manual review.
4. Deploy the reviewed Auth code and enable `AUTH_COMPANIES_ENABLED=1` in the intended environment. This makes companies:read an accepted/advertised scope. Existing clients requesting only identity scopes continue unchanged. New company clients require explicit operator approval, user consent and company-owner enablement.
5. For each webhook client, generate a unique Standard Webhooks secret using the established library/tooling, place it in Auth's server-only key map under a unique key ID and in that relying application's verification secret store. Never share BETTER_AUTH_SECRET. Add the exact canonical receiver URL to AUTH_COMPANY_WEBHOOK_URLS, then configure that key reference/URL with the operator UI.
6. If desired, configure an existing free scheduler to invoke `/api/company-worker` with `Authorization: Bearer <CRON_SECRET>`. Vercel Cron uses GET and can use the same CRON_SECRET. A Hobby daily schedule is not a 60-second authorization invalidation guarantee. The approved production activation configures one Hobby-compatible daily worker (`0 2 * * *`, UTC) in `apps/auth/vercel.json`, authenticated by a dedicated CRON_SECRET. No subscription upgrade is required. Successful company POST requests and manual operator drains also process work; a daily schedule does not provide prompt notification delivery.
7. Perform real production acceptance: existing login/signup/MFA, company creation/roles, new/existing-user invites and email delivery, company application consent, real server-to-server membership requests, blocked cross-company access, suspension/reactivation, webhook receiver verification and failure recovery. Do not infer production acceptance from local suites.

New environment values contain no payment requirements. Existing Vercel, Supabase and Resend quotas remain in force. The invitation cap is a local protective limit, not a quota reservation or guarantee of successful mail delivery. Other verification/reset email also counts; delivery failures revoke invitations and return a retryable error.

## Credential rotation/revocation

Application API authentication uses the existing OIDC client's supported authentication and introspection. The installed provider supports POST `/api/oidc/oauth2/client/rotate-secret` with JSON `{ "client_id": "registered client ID" }` from the verified client-owning operator session (exact Auth Origin required). Capture the one-time replacement directly into the relying server secret store. This version replaces the old secret immediately, without an overlap period. Rotate its secret using that supported management flow; update the relying server's secret store, verify a fresh exchange/introspection, then revoke the previous credential according to the library's actual rotation semantics. Do not assume a grace period if the provider does not supply one. Disabling the OIDC client or platform company integration prevents company API access. Deleting an OIDC client retains an inactive company-integration tombstone and enqueues final revocations, rather than failing on company foreign keys. The automatic database lifecycle audit uses the system actor `system:oidc-client-revocation` and a generated correlation UUID; use provider access/audit logs when human attribution for library-level actions is required. Company operator API actions record the actual authenticated operator. Company-level revocation affects only that client/company pair.

Webhook keys are distinct from OIDC secrets. Provision a new key ID, configure the receiver to verify old and new keys, change the operator application's key reference, verify delivery, retain the old verification key for the delivery overlap/timestamp tolerance, and remove the old server key after no application references it. Retries use the current key reference. A secret-store update alone does not prove receiver rotation succeeded. Do not log either key. Reapproving a disabled integration does not restore company enablements; owners must explicitly enable it again.

## Rollback / recovery

- Disable AUTH_COMPANIES_ENABLED and roll back the application deployment to the previous reviewed version. Preserve the entire new schema for audit/recovery. The new scope becomes unavailable; relying apps must stop requesting companies:read during rollback or handle reauthentication failure by failing closed. Original identity-only client flows remain available.
- Do not drop company, membership, audit or delivery data and do not convert ERP records as a rollback shortcut. Deleting new users is not rollback.
- Database suspension guards deliberately continue to protect previously suspended identities even if the feature/UI is disabled. Removing them can allow suspended users to sign in again. If the guard triggers themselves break identity operations, present the specific recovery decision for approval first. The exact DDL to remove the guards, executed as owner only after approval, is:

```sql
BEGIN;
DROP TRIGGER company_identity_session_guard ON public.ba_session;
DROP TRIGGER company_identity_access_guard ON public.ba_oauth_access_token;
DROP TRIGGER company_identity_refresh_guard ON public.ba_oauth_refresh_token;
COMMIT;
```

This leaves company data/functions and last-owner constraints intact. Restore the triggers from the reviewed migration before re-enabling company operations. Never silently reactivate users to make a rollback green.

- For a failed migration, the single SQL transaction rolls back. Inspect for pre-existing partial schemas before retrying; do not drop an unexpected schema. Recorded version 1 is not permission to apply changed SQL in place—future schema changes need a new reviewed migration.
- For missed events, recover through the current membership API, not unbounded webhook replay. The consumer must persist deduplication/invalidation work and tolerate duplicate/reordered versions. Auth downtime permits no stale authorization beyond the documented 60 seconds, with fresh checks required for privileged actions.
