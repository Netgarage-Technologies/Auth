# CodeMap company integration

CodeMap's **Create organization** action opens `/companies?from=codemap` on the hosted NetGarage Auth provider. The page uses the signed-in NetGarage account and the same `/api/companies/v1` creation endpoint as the company console. The verified creator becomes the owner and can return to CodeMap after confirmation. The Auth deployment must have company identity enabled and its existing company migration applied.

The steps below apply when adding company-scoped resources or authorization to CodeMap. The hosted creation link uses CodeMap's existing identity-only registration.

1. Keep CodeMap's own database, repository authorization, agent grants, shared memory and application roles. Identify a person by `(issuer, sub)` and a company by the Auth company UUID. Do not turn Auth `owner/admin/member` directly into CodeMap repository administrator or billing access.
2. Implement CodeMap's OIDC callback with its existing supported library before registering the exact callback. Register a separate confidential CodeMap client per environment, using `client_secret_basic`, code+S256 PKCE and `openid profile email companies:read`. An operator approves that client for company access; each company owner explicitly enables CodeMap.
3. In-house UI labels should be **Sign in** or **Log in**, optionally with a small **Powered by NetGarage** note. Keep the central hosted login/verification flow; do not collect NetGarage passwords in CodeMap. Show company selection only as a navigation preference.
4. After the server exchanges the code and validates identity, use the OAuth access token to fetch current company associations from Auth. For each protected operation, bind the selected company UUID to CodeMap's own tenant-scoped records and validate membership/application enablement. Keep secret and access token on the server. A five-minute user access token is not a service credential; this release requires reauthentication when it expires and a new authoritative check is needed.
5. Add a server webhook endpoint, approve its exact HTTPS URL in Auth, and install its unique Standard Webhooks verification key in CodeMap's server secret store. Verify raw-body signatures/timestamps, use a durable unique inbox, invalidate company authorization cache and reconcile. Deduplicate event IDs and handle version gaps/out-of-order events. See [API/event contract](company-api.md) for payloads and response semantics.
6. Recheck authoritative membership within 60 seconds, immediately for privileged actions; fail closed after that interval if Auth is unavailable. A webhook outage must not preserve stale access indefinitely. Do not delete repositories, workflows, shared memory or company-owned service connections on browser logout or transient authorization outages.

Example server-side lookup (values come from the existing validated session and secret store; userSubject is that session's validated OIDC sub):

```ts
const response = await fetch(
  `${issuerOrigin}/api/company-access/v1?company_id=${encodeURIComponent(companyId)}`,
  { headers: {
      Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString("base64")}`,
      "X-NetGarage-Access-Token": userAccessToken,
    }, cache: "no-store", signal: AbortSignal.timeout(5000) },
);
if (response.status === 401 || response.status === 403 || response.status === 404) {
  throw new Error("Company access denied; reauthenticate or select a permitted company");
}
if (!response.ok) {
  throw new Error("Authentication temporarily unavailable; deny until a fresh check succeeds");
}
const state = await response.json();
if (state.issuer !== "https://auth.netgarage.in/api/oidc" || state.sub !== userSubject) {
  throw new Error("Identity response does not match the authenticated session");
}
const company = state.companies.find((item: { id: string }) => item.id === companyId);
if (!state.user_active || !company?.company_active || !company.application_enabled) {
  throw new Error("Company access denied");
}
```

A reusable PostgreSQL consumer is provided at `packages/auth/src/companies/consumer.ts` with the optional **application-database** migration template `packages/auth/scripts/company-consumer.sql`. This is not part of the Auth migration and has not been applied to CodeMap. Adapt it to CodeMap's actual persistence conventions. It verifies Standard Webhooks signatures/timestamps (including overlapping rotation keys), atomically deduplicates event IDs and queues monotonic company reconciliation. It never grants access from payload claims. Use CodeMap's own server role/policies, never Auth database credentials.

For reconciliation use the same server headers with
`/api/company-access/v1?company_id=COMPANY_UUID&snapshot=members`.
Store the returned version as a decimal string, not a floating-point number. A version gap is normal when a client was disabled, not yet enabled, or did not receive administrative events. The full snapshot is authoritative.

Before CodeMap rollout: test the actual callback/consent, account switching, new and existing invited users, denied company/application access, repository permissions, expired tokens, user/company suspension, missed notifications, and browser sign-out. Auth's local test results alone do not verify CodeMap's production behavior.
