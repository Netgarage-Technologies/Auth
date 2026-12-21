# NetGarage Auth

Hosted NetGarage identity provider and Sign in with NetGarage, built with Next.js and Better Auth.

Start with [Vercel deployment](docs/auth-vercel-production.md) and [OIDC integration](docs/netgarage-oidc.md).

Use `pnpm install --frozen-lockfile`, then `pnpm dev`. Production requires PostgreSQL, transactional email, and the configuration in `apps/auth/.env.production.example`. Secrets are never committed.

The `backend/migrations` directory contains only the additive provider schema used by the integration test; this repository does not contain the ERP backend. ERP mode requires that separate system.
