# Hosted Auth projects

An operator creates a project at `/projects` on NetGarage Auth. Every project gets its own PostgreSQL database and application origin. The service runs all authentication. An application mounts a small same-origin proxy and chooses its own UI or the provided React form. It never connects to the identity database. Existing central accounts, company memberships, and ERP authentication continue to use their existing database.

An email signup creates a project-local user. Optional **Sign in with NetGarage** validates the central identity through OIDC and creates a project-local user and session. The provider identity is keyed by its subject under the configured NetGarage issuer. If the email already belongs to a password account, automatic account linking is disabled. Use the existing login method for that project account. Account linking and project self-service onboarding are outside this release.

## Set up a project

1. Apply [the control-plane migration](../packages/auth/migrations/projects.sql) to the unified Auth database as the migration owner. It creates the project registry only. Enable `AUTH_PROJECTS_ENABLED=1` and `NEXT_PUBLIC_AUTH_PROJECTS_ENABLED=1` on the Auth service after the migration.
2. Set up one empty PostgreSQL database per app and environment. Use a restricted, dedicated runtime login. Keep the database owner connection for provisioning only. Use TLS hostname and CA verification for production. An existing PostgreSQL host can supply the database where it supports separate databases. If your existing free host cannot supply another database within its quotas, you'll need a separate free database slot before creating that app.
3. Add the project under its immutable slug in the Auth service's **server-only** `AUTH_PROJECT_DATABASES` JSON secret. The database credential is for the runtime login. Create a different random `secret` and `proxyKey` for each project. Use 32 or more random bytes, encoded as unpadded base64url. Optional `ca` contains the PostgreSQL CA. The `oauth` block is optional.

```json
{
  "example-app": {
    "database": "postgresql://example_runtime:REPLACE@database.example.com/example_auth",
    "secret": "REPLACE_WITH_A_RANDOM_PROJECT_SIGNING_SECRET",
    "proxyKey": "REPLACE_WITH_A_RANDOM_SERVER_TO_SERVER_SECRET",
    "oauth": {"id": "REPLACE", "secret": "REPLACE"}
  }
}
```

4. In an operator shell, provide the same private JSON config and set `AUTH_PROJECT_OWNER_DATABASE_URL` to the dedicated database owner connection. Use `NODE_ENV=production` for a hosted production database. Run `pnpm --filter @netgarage/auth auth:provision-project example-app`. Provisioning rejects a nonempty unbound database and a database bound to a different slug. It installs Better Auth's schema and binds it to this slug. A binding is required on every auth request.
5. In the dashboard, enter the slug, display name and exact application origin, such as `https://app.example.com`. A project origin is immutable. Disable the project from this screen to block its auth requests while retaining its data. Disabling a project does not sign users out of any independent session their application may have created.
6. To enable the optional NetGarage button, register a confidential external client in `/applications` with the single callback `https://app.example.com/api/auth/callback/netgarage`, Basic client authentication and `openid profile email`. Add the client ID and secret to that slug's `oauth` config and redeploy Auth with the updated secret. Enable **Sign in with NetGarage** on the project. Keep browser UI in sync with this setting.

## Connect a Next.js app

Copy [project-proxy.ts](../packages/auth/src/project-proxy.ts) into the application or use the workspace export `@netgarage/auth/project-proxy` if the package is already available there. The proxy has no database or Better Auth server dependencies. Keep its key on the application server. Send its endpoints through HTTPS.

Mount `app/api/auth/[...path]/route.ts`:

```ts
import { createProjectProxy } from "@/lib/project-proxy";
export const runtime = "nodejs";
const proxy = createProjectProxy({
  serviceOrigin: "https://auth.netgarage.in",
  slug: "example-app",
  proxyKey: process.env.NETGARAGE_PROJECT_PROXY_KEY!,
});
export { proxy as GET, proxy as POST };
```

Use [ProjectAuthForm](../packages/auth/src/project-form.tsx) and [the NetGarage button](../packages/auth/src/sign-in-button.tsx), or use the Better Auth browser client at the same `/api/auth` path. The form accepts the `token` from the login page URL for password resets. Set `netgarageLogin` only when enabled. Call `projectAuthClient.useSession()` in React and `projectAuthClient.signOut()` to sign out locally. For protected server routes, look up the session using `GET /api/auth/get-session` with the incoming project cookie. Check the resulting user against the application's own permissions and reject unavailable or absent sessions. Never grant access based on a browser's claim that it is signed in.

The service enforces the registered origin for writes and strips unrelated cookies. A short-lived TLS-verified connection to the designated project database is used on each authentication request. Password resets, email verification, and social callbacks are sent to the application origin. Central NetGarage security mail and sessions are separate.

## Operations and verification

The database provisioning command uses an owner connection outside the hosted runtime. The dashboard activates an already provisioned slot. No cloud account credentials, automatic vendor provisioning, or plan changes are needed. Rate limiting is backed by each project's database. Without an independently trusted client IP signal it uses shared per-path buckets within a project.

Run the integration fixture against disposable loopback PostgreSQL:

```sh
AUTH_PROVIDER_TEST_ADMIN_URL=postgresql://postgres@127.0.0.1:15459/postgres \
  pnpm --filter @netgarage/auth exec node --import tsx scripts/verify-projects.ts
```

Keep database credentials, project proxy keys, and signing secrets out of the repository. Rotate a proxy key by coordinating server configuration on both sides. A project-specific login and verification email delivery should be checked at its real HTTPS origin after setup.

## Operator dashboard

Open **My account → Admin dashboard** at `/dashboard` with an active verified account listed in `AUTH_PROVIDER_ADMIN_EMAILS`. The dashboard uses the unified company schema, the identity-only migration and `AUTH_COMPANIES_ENABLED=1`. Operators need a session created within the last ten minutes to change access. The external app and project registration screens have their own server authorization checks.

The overview counts NetGarage users and unexpired central sessions. The chart counts new central sessions per UTC day, including today. Project identities are excluded from those figures. Use **Users** or **Sessions** and select the project by name and slug to query its own database. Search by email, display name or exact user ID. A project suspension ends that user's current project sessions and prevents new sessions. Reactivation requires another sign-in. Client-owned sessions outside this service have their own lifetimes.

Before upgrading an existing isolated database, rerun the provisioning command from step 4 for its slug. This installs the local suspension column and session triggers. The operator service checks the database binding before looking up identities. A disabled project must be enabled before its directory can be queried.

**NetGarage apps** lists first-party clients. **OAuth clients** lists external clients. Registering an app creates an external client. First-party classification and consent bypass require separate reviewed server configuration. Disabling an OAuth registration removes stored access and refresh tokens and revokes company integrations. Re-enabling it does not restore those integrations.

Project operations write to the project database and log the action in the central audit database. These are independent commits. If an operation times out, refresh the directory to check the outcome before retrying. Central session and client actions use a single transaction for the change and the audit entry.
