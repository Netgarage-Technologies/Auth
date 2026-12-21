# Hosted NetGarage identity provider: local production preparation

No service was deployed. Production credentials, DNS, existing application environment files and customer databases were not changed.

## Implemented

- Independent account signup at `/signup`, account home and `/security`; ERP workspace creation remains separate. Auth pages no longer require a successful ERP identity lookup. The ERP SSO operator page retains its scoped ERP authorization guard.
- Better Auth OAuth Provider 1.7.30, pinned to the installed auth/SSO version. It serves OpenID Connect under `/api/oidc` with discovery, authorization code/S256 PKCE, explicit consent, client credentials for confidential web clients, ID tokens, UserInfo and public JWKS.
- OIDC uses a separate issuer and signing-key table from the older ERP session-to-API bridge. The provider's session-JWT shortcut is disabled. Only `openid profile email` scopes and authorization-code grants are enabled; refresh and machine-to-machine grants and public dynamic registration are disabled.
- Only verified accounts explicitly listed in `AUTH_PROVIDER_ADMIN_EMAILS` can manage applications. `/applications` registers confidential clients with an exact callback and shows the returned secret once. It is an operator registration screen, not a complete public developer dashboard.
- Standalone `NEXT_PUBLIC_AUTH_PRODUCT_MODE=provider` disables ERP onboarding/invitation/SSO pages and the legacy ERP token bridge. It requires PostgreSQL and transactional email, without a Rust deployment. Cookies stay on the Auth host in the supplied template; OAuth clients do not share them.
- Additive provider schema migration and a database trigger revoke provider grants before any central session deletion, including direct SQL. This closes a revocation gap found during integration testing, where the provider FK otherwise cleared the session reference and left UserInfo access usable.
- Production configuration preflight/runtime checks, Vercel build configuration, Node 22 target, bounded database/email operations, Vercel pool lifecycle management, response headers and HTTPS-only production redirects.
- Next.js/ESLint Next versions aligned to patched 16.4.5 across the monorepo because shared UI/auth imports must use a consistent framework version. Vulnerable transitive production packages were refreshed. Other products have not received new functional acceptance through this dependency alignment.
- Separate controlled identity-schema migration/grant tooling, Vercel runbook and OIDC integration guide. Existing ERP migrations/bindings require a deliberate integration if starting from an isolated identity database.

## Verification in this session

| Check | Observed result |
| --- | --- |
| Restricted PostgreSQL provider integration and production-runtime smoke | **59 checks passed** |
| Configuration and redirect regression checks | **25 passed** |
| Existing shared app URL/login-return checks | **13 passed** |
| Workspace TypeScript, sequentially across apps/shared packages | Passed |
| Auth lint | Zero errors; one existing ERP registration hydration warning |
| Standalone Auth Webpack production build | Passed |
| Production dependency audit after framework alignment | Zero advisories across the workspace (`pnpm audit --prod`) |
| Frozen-lockfile offline check and whitespace check | Passed |

The integration suite creates/drops synthetic databases and NOSUPERUSER/NOBYPASSRLS roles. It applies the reviewed migration, compares it to the pinned provider schema, verifies a no-op rerun, and exercises signup/email links, core/provider session interoperability, operator restrictions, consent/denial, registered callbacks, PKCE, authorization-code exchange/reuse, ID-token signature/issuer/audience/nonce, UserInfo and central/direct-SQL session deletion.

The optional production smoke starts the real built Next.js server on a temporary loopback port, with synthetic HTTPS public-origin configuration and the restricted test database. It checks discovery at both paths, response headers, exact CodeMap CORS, unknown-origin rejection and server-side exclusion of ERP routes/token issuance. This establishes local production-runtime behavior, not real HTTPS/DNS or Vercel acceptance.

The machine has Node 24.22.3; local checks ran on that version. Vercel and CI are configured for Node 22; a remote Node 22 CI/deployment run remains pending. Docker was unavailable. A dedicated native PostgreSQL 18 instance on loopback port 15439 supplied the new tests. The broader ERP/database/browser suites were not rerun; they require their existing pgvector/Mailpit fixtures. Email links in the new suite were captured locally, without sending external messages.

Cleanup confirmed zero disposable provider databases and roles remaining. The temporary PostgreSQL server was stopped after verification.

## Remaining hosting inputs and acceptance

Use [the Vercel runbook](../auth-vercel-production.md) and [client integration guide](../netgarage-oidc.md). Needed: Vercel team/project and release branch; PostgreSQL provider/region; Resend or SMTP and a verified sender; Auth/sender DNS access; initial identity-operator email; fresh accounts versus an existing-user migration; and CodeMap's actual framework/repository/callback route.

Real email, production TLS/cookies/IP forwarding, provider failures, MFA/recovery/browser behavior on final hostnames, the actual CodeMap OIDC integration, backups/restore, monitoring and rollback remain hosting acceptance. No claim of a complete Clerk/Auth0 replacement or public multi-project SaaS control plane is made. Review and commit the full intended working tree before deployment; required auth work already existed as untracked/uncommitted changes before this session.
