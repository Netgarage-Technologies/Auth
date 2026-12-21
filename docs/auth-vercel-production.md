# NetGarage identity provider on Vercel

Status: local preparation; no deployment, production database, DNS or external email changes. The confirmed public domain is `auth.netgarage.in`. CodeMap at `codemap.netgarage.in` is the first intended relying application.

## First production scope

Use `NEXT_PUBLIC_AUTH_PRODUCT_MODE=provider` for the first launch. This serves account-only signup, verified email/password login, recovery, MFA/security sessions, operator-managed application registration and OpenID Connect authorization-code login. `/register`, `/join` and `/sso` return 404 in this mode; ERP provisioning, invitations and customer SSO are separate integrations. The legacy ERP `/api/auth/token` bridge is disabled in provider mode.

**No Rust API is required for these identity-provider flows.** The hosting components are:

| Component | Service |
| --- | --- |
| Next.js identity application | Vercel, `apps/auth` |
| Persistent identities, sessions, clients, consent, signing keys and rate limits | Managed PostgreSQL, for example Neon through Vercel Marketplace |
| Verification and recovery email | Resend through Vercel Marketplace, or production SMTP |
| Public HTTPS address | `auth.netgarage.in`, DNS pointing to Vercel |

Applications authenticate through registered OAuth clients, exact callback URLs, PKCE and consent. They keep their own authorization and application data. A NetGarage account does not grant ERP access. This first version is an operator-managed identity service; public developer self-service, project billing/quotas, per-project identity stores and a complete Clerk/Auth0 feature set are outside its implemented scope. Customer-provided SAML/OIDC sign-in remains a different, ERP-dependent feature.

## Vercel project settings

Local CLI metadata already links `apps/auth` to a project named `auth`; confirm its intended Vercel team and repository before using it. Remote settings have not been inspected or changed.

| Setting | Value |
| --- | --- |
| Root directory | `apps/auth` |
| Framework | Next.js |
| Include source files outside root directory | Enabled, for shared workspace packages |
| Node.js | 22.x |
| Install command | `pnpm install --frozen-lockfile` |
| Build | Checked-in `apps/auth/vercel.json`: production preflight then `next build --webpack` |
| Output directory | Next.js default |
| Function runtime | Node.js, explicitly declared on auth/OIDC handlers |
| Fluid compute | Enabled; the PostgreSQL pool uses Vercel's lifecycle helper |
| Region | Choose a function region near PostgreSQL |
| Domain | `auth.netgarage.in` |

Configure the Production environment from [the production example](../apps/auth/.env.production.example). Store secrets in Vercel's environment settings, never Git or chat. Only `NEXT_PUBLIC_*` values go to browsers. Changing them requires a rebuild.

Keep cookies host-only on `auth.netgarage.in`: leave `AUTH_COOKIE_DOMAIN` unset. CodeMap and other OAuth clients do not need the central session cookie. Keep the database and `BETTER_AUTH_SECRET` stable across deployments; they hold the identity and key history. Use the database provider's verified TLS URL, preferably its supported pooled URL. For Supabase, also set `AUTH_DATABASE_CA_CERT` to the full PEM certificate from Database Settings → SSL Configuration → Download certificate. The driver uses this CA with certificate and hostname verification enabled; URL SSL options are replaced by this explicit TLS configuration when the CA is set. The pool permits five connections per warm instance; budget for scaling and overlapping deployments.

For staging/Preview, use a separate database, secret, canonical hostname and sender/test setup. Never supply production credentials to arbitrary preview branches. Do not add wildcard origins or scope cookies to `vercel.app`. Incomplete preview configuration intentionally fails preflight. Public auth and email callback pages must be reachable; account for Vercel Deployment Protection during staging acceptance.

## Identity database bootstrap

For a fresh standalone provider, no ERP schemas or Rust deployment are needed. Use a new PostgreSQL database. Run the following from `packages/auth`, injecting secrets through a private environment file or secret manager. `AUTH_MIGRATION_DATABASE_URL` must use a short-lived database-owner connection; `AUTH_DATABASE_URL` is the eventual restricted runtime connection.

```sh
# Inspect additive changes; does not apply DDL.
node --env-file=/absolute/path/to/private.env --import tsx scripts/migrate-provider.ts

# Apply the reviewed core/provider schema and session-revocation trigger.
node --env-file=/absolute/path/to/private.env --import tsx scripts/migrate-provider.ts --apply
```

Create an `auth_runtime` LOGIN role separately with NOSUPERUSER/NOBYPASSRLS, no privileged role memberships, and a generated password. As owner, review and run [grant-provider-runtime.sql](../packages/auth/scripts/grant-provider-runtime.sql), substituting the real database and runtime role names. Put only this role's connection in Vercel's `AUTH_DATABASE_URL`. The Vercel build and request handlers do not run migrations. Do not disable TLS certificate validation.

The session-revocation trigger is required: deletion through central logout, recovery, bulk revocation or direct SQL must remove provider grants before foreign keys can null their session binding. Keep the trigger when restoring or migrating the database.

For an existing ERP installation, back up both databases and apply the backend's versioned migration `20261221000001_oidc_provider.sql` through its migration-owner process, then apply the extended runtime grants. **Do not run the standalone bootstrap against an existing ERP database without reviewing its schema.** Conversely, do not later run the ERP's original create-table migrations blindly against a standalone identity database: its SQLx migration history and durable identity bindings need a planned integration. The existing ERP adapter still expects auth tables in its tenant database. Moving ERP onto a separate provider database requires a deliberate OIDC client/binding migration, not just a URL change.

## Operator and client setup

Set `AUTH_PROVIDER_ADMIN_EMAILS` to the approved operator addresses. Only verified accounts in this allowlist can manage OAuth clients. This authority is independent of ERP platform administrators. Empty grants nobody access.

1. Sign up at `/signup`, verify the email and enable MFA at `/security`.
2. Open `/applications` and register CodeMap's **actual callback route**. The displayed callback placeholder is an example, not a confirmed CodeMap implementation.
3. Save the returned client ID and one-time client secret in CodeMap's server secret settings.
4. Integrate CodeMap using an established OIDC client library, issuer `https://auth.netgarage.in/api/oidc`, and scopes `openid profile email`. See [the relying-app guide](netgarage-oidc.md).

Register each application separately. Keep only exact trusted browser origins in `AUTH_TRUSTED_ORIGINS`; CodeMap's origin is in the template. Do not put secrets in browser code. Public dynamic registration is disabled. This initial application screen registers confidential web clients; it does not implement a full client lifecycle dashboard. Client changes/revocation require the plugin's authorized management API and an approved operator session.

## Verification

Offline production preflight (configuration only), from `packages/auth`:

```sh
node --env-file=/absolute/path/to/private.env --import tsx scripts/check-production.ts
```

Local checks from repository root:

```sh
pnpm --filter @netgarage/auth auth:test:production
pnpm --filter @netgarage/auth exec node --import tsx scripts/verify-app-urls.ts
pnpm --filter auth lint
pnpm --filter auth exec next build --webpack

# Local disposable PostgreSQL server; suite creates/drops its own database/role.
AUTH_PROVIDER_TEST_ADMIN_URL="$TEST_ADMIN_URL" pnpm --filter @netgarage/auth exec node --import tsx scripts/verify-provider.ts
```

The integration suite verifies real core/provider handlers, email verification links captured locally, shared central sessions, restricted runtime grants, operator client registration, consent/denial, PKCE, callback restrictions, token exchange, ID-token signature/claims using public JWKS, UserInfo and session revocation. It does not send real email or establish Vercel/DNS interoperability. CI includes the new suite; a remote CI run remains to be observed on the reviewed release commit.

## Hosting acceptance before public traffic

- Complete HTTPS/DNS and select the database/function regions. Verify trusted origins and host-only Secure/HttpOnly cookies. Verify Vercel supplies the trusted client-IP header used by rate limiting; test abuse controls and email quotas.
- Use real external recipients to test signup, verification, recovery, MFA and retry after provider failures. Mail-capture tests do not establish deliverability.
- Complete the actual CodeMap OIDC callback with a maintained client library. Verify state, nonce, issuer, client audience and signature; PKCE and exact callbacks are required. Test denial, expired requests, logout and removal of consent/client access. Independent application sessions need their own expiration/revalidation policy.
- Observe Vercel function errors/latency, database connections and email bounces; assign an alert owner. Back up the identity database and secret; rehearse restore and schema-compatible rollback in isolation. Do not rotate secrets/signing keys casually between deployments.
- Review and commit the full intended auth/shared code, schema, scripts and lockfile. Much of the auth migration predates this task as uncommitted/untracked work; deploying only an incremental patch or the old committed tree is incomplete.

## What the owner needs to provide

Confirm the Vercel team/project and Git repository/branch; provision/connect PostgreSQL and Resend (or supply existing providers); confirm DNS access for `auth.netgarage.in` and sender verification; choose the sender address and initial provider-operator email; confirm fresh identities versus users to migrate; and provide CodeMap's repository/framework and actual callback route. Enter credentials directly in the hosting secret settings. `api.netgarage.in` remains the confirmed future ERP API URL, but it is not required for this standalone launch.

References: [Vercel monorepos](https://vercel.com/docs/monorepos), [PostgreSQL integrations](https://vercel.com/docs/postgres), [Resend integration](https://vercel.com/changelog/resend-vercel-marketplace), [pool lifecycle](https://vercel.com/docs/functions/functions-api-reference/vercel-functions-package), [Better Auth OAuth provider](https://better-auth.com/docs/plugins/oauth-provider).
