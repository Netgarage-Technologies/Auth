# Company API and events, version 1

The company feature is off unless `AUTH_COMPANIES_ENABLED=1`. Identity remains Better Auth `ba_user`; stable external identity is `(https://auth.netgarage.in/api/oidc, sub)`. ERP organizations/tenant bindings are independent and never implicitly converted. Company roles do not grant CodeMap roles, repository access, agent access or any application data permission.

## Browser administration

All responses are `Cache-Control: no-store`, include `X-Request-Id`, and use `{ "error": "..." }` for failures. Browser writes require a verified active Auth session, exact Auth `Origin`, bounded JSON body and database-backed rate limits. A company ID or an active-company UI selection is never sufficient authorization. Browser API routes do not accept application credentials as a substitute for user authentication.

| Method and path | JSON body / behavior |
| --- | --- |
| GET `/api/companies/v1` | Current user's companies and roles; maximum 100 memberships per user. |
| POST `/api/companies/v1` | `{ "name": "Example company" }`; verified user, maximum 3 created companies for the lifetime of the record. Returns `{ "id": "company UUID" }`. |
| GET `/api/companies/v1/{company}` | Company/version/status, member names/roles/status, approved application catalog and enablements. Pending invitation addresses are visible only to owners/admins. |
| POST `/api/companies/v1/{company}/profile` | `{ "name": "New name" }`; owner/admin. |
| POST `/api/companies/v1/{company}/invite` | `{ "email": "person@example.test", "role": "member" }`; owner may invite member/admin; admin may invite member. Reissuing to the same address revokes the old pending secret. Response contains only invitation ID. |
| POST `/api/companies/v1/{company}/cancel-invitation` | `{ "invitation_id": "UUID" }`; owners, or admins for member invitations. |
| POST `/api/companies/v1/accept-invitation` | `{ "secret": "opaque value from invitation link" }`; matching verified email, active company/user and current inviter authority. Single use. No public invitation-inspection endpoint. |
| POST `/api/companies/v1/{company}/role` | `{ "user_id": "subject", "role": "owner or admin or member" }`; owner changing another member; last owner protected. |
| POST `/api/companies/v1/{company}/remove` | `{ "user_id": "subject" }`; owner may remove others, admin may remove ordinary members. |
| POST `/api/companies/v1/{company}/transfer` | `{ "user_id": "existing active member subject" }`; owner promotes target to owner and becomes admin atomically. Other owners, if any, remain owners. |
| POST `/api/companies/v1/{company}/leave` | `{}`; last owner must first transfer ownership. |
| POST `/api/companies/v1/{company}/application` | `{ "client_id": "registered client ID", "enabled": true }`; owner only; client must be approved and active. |

The platform company-application registry is capped at 50 records, including decommissioned-client tombstones. Company member count and per-user company count are each capped at 100. Pending invitations are capped at 100 per company. Existing company members retain their current role when accepting an invitation; owners must use the explicit role-change operation to change that role. Invitations expire after 72 hours. Invitation creation/resend uses actor/day (20), recipient/day (3) and global/day (80) quotas. Acceptance is 10/minute/user; browser administration is 120/minute/user. Existing signup/reset mail also consumes the email provider's quota. No email-domain enrollment exists.

Invitation links use a URL fragment so the secret is not part of the HTTP request URL. The invitation page removes that fragment and holds the pending invitation in this origin's browser storage, with a 72-hour maximum age, so opening verification in another tab can resume the invitation. It clears on acceptance; another browser/device must reopen the original email. Database records contain only a SHA-256 digest. Storage is not authentication: acceptance still requires matching verified email and current authority. Do not add invitation secrets to analytics, logs, audit or events.

## Platform operator API

`/company-operators` and `/api/company-operators/v1` use the verified provider-operator allowlist (`AUTH_PROVIDER_ADMIN_EMAILS`), not company roles or ERP platform admin grants.

GET returns approved application configuration and aggregate delivery status. POST actions:

- `application`: `{ "action": "application", "client_id": "existing OIDC client", "name": "CodeMap", "active": true, "webhook_url": "exact approved HTTPS URL or empty", "key_id": "server key reference or empty" }`. This approves the client for company integration; it does not enable it for any company. Disabling turns existing company enablements off. Reactivating does not silently restore them.
- `status`: `{ "action": "status", "kind": "company or user", "target": "ID", "active": false }`. Set `active:true` to reactivate. User suspension revokes identity sessions and OAuth access/refresh records. Operator self-suspension is rejected. Company suspension retains membership and does not affect unrelated companies.
- `drain`: `{ "action": "drain" }`. Process one bounded batch of due notifications.

Deleting/disabling an underlying OIDC client also disables its company authorizations and emits revocation events; deletion retains an inactive integration tombstone so the normal provider operation is not blocked by foreign keys. Automatic library-level revocations use a system audit actor and generated correlation UUID. Signing secrets never appear in these APIs. Registration accepts key references that exist in server configuration. Endpoints must be in the exact operator allowlist; DNS resolution must be public. TLS delivery pins the validated address, verifies hostname/certificate, refuses redirects and times out after five seconds.

## Relying-application API

The initial company integration requires public subject identifiers (the existing registration default); pairwise-subject clients are rejected during approval until an explicit mapping is implemented. The application server supplies its existing confidential OAuth client authentication and the user's OAuth **access** token with explicit `companies:read` consent. No browser cookies, ID tokens, ERP bearer bridge or machine-to-machine grant is used. Introspection retains the existing provider rate limits (including a shared fallback bucket when no client IP is available); this is a small free-plan deployment, not an unlimited membership lookup service. Treat 429 as temporary unavailability and apply backoff/fresh-cache limits. Do not call this API from browser JavaScript.

```http
GET /api/company-access/v1?company_id=COMPANY_UUID HTTP/1.1
Host: auth.netgarage.in
Authorization: Basic BASE64_OF_CLIENT_ID_AND_SECRET
X-NetGarage-Access-Token: USER_OAUTH_ACCESS_TOKEN
```

These uppercase values are placeholders, not credentials. The provider's supported introspection implementation authenticates the client. The API requires active token, issuer, expiry, matching client ID, scope, active user and an approved client. Lookups are scoped to that user's company memberships and the specific client's company enablements, including retained `enabled:false` records for explicit revocations.

```json
{
  "issuer": "https://auth.netgarage.in/api/oidc",
  "sub": "stable-user-subject",
  "user_active": true,
  "checked_at": "2026-12-22T12:00:00.000Z",
  "max_age_seconds": 60,
  "companies": [
    { "id": "company-uuid", "name": "Example", "role": "member", "company_active": true, "application_enabled": true, "version": "42" }
  ]
}
```

Omit `company_id` to discover up to 100 company associations for this user/client. Missing membership returns an empty discovery list or 404 for an explicit company lookup. Disabled/suspended user or revoked token returns 401/403; this is a terminal authorization denial, not a transient connectivity error. Company suspension or company application revocation returns false active/enablement flags. Versions are decimal strings to avoid JavaScript integer precision loss.

Add `&snapshot=members` to a specific company query for authoritative reconciliation of current membership. A current member with consented, enabled application access can request this snapshot. The single SQL statement reads company version and member statuses consistently. It adds a `members` array with `sub`, company `role`, `user_active`, and `user_version`; suspended/disabled companies return no member list. An application whose current acting user was removed must treat the denial as authoritative; it cannot enumerate that company using the removed user's credentials. User access tokens expire after five minutes; refresh/offline access is not added. Reauthentication supplies a fresh token.

## Event contract

Every committed company mutation increments the company version and writes audit and event data atomically. Enabled application subscriptions receive relevant events; the application being revoked receives its final revocation notification. Audit actor, target, action, company, timestamp and generated request UUID are recorded without credentials, email body or invitation secrets.

```json
{
  "id": "event-uuid",
  "schema_version": 1,
  "type": "membership.removed",
  "created_at": "2026-12-22T12:00:00.000Z",
  "issuer": "https://auth.netgarage.in/api/oidc",
  "company_id": "company-uuid",
  "company_version": "43",
  "subject": "affected-user-subject",
  "role": null
}
```

Core types: `membership.created`, `membership.removed`, `membership.role_changed`, `company.suspended`, `company.reactivated`, `user.suspended`, `user.reactivated`, `application.enabled`, `application.revoked`. Administrative changes also emit `company.created`, `company.updated`, `invitation.created`, `invitation.accepted`, `invitation.revoked`, and `application.configuration_changed`. For application events, subject is the client ID; company events use company ID. A transfer may affect both old and new owners: events invalidate the **whole company snapshot**, not just the subject. Read current state rather than reconstructing authorization solely from event payloads.

Delivery follows Standard Webhooks: `webhook-id`, `webhook-timestamp`, `webhook-signature`; the ID stays stable across retries, while timestamp/signature are fresh per attempt. Verify the exact raw body with the maintained `standardwebhooks` library before JSON parsing. The normal timestamp tolerance rejects stale deliveries; signatures alone do not stop replay within the tolerance.

Consumers must atomically persist an inbox row keyed by `(issuer,event ID)` before applying side effects, acknowledge duplicates with 2xx, compare company versions using arbitrary-precision integers, and ignore older versions. Gaps, unknown schema versions and reordered events require a live snapshot. Persist invalidation/reconciliation work in the same consumer transaction so a crash cannot lose it. Do not advance a version merely because a webhook arrived if reconciliation failed.

Delivery is at least once. Database leases allow restart recovery; there are at most 8 attempts with exponential backoff (30 × 2^attempt seconds, capped at one day). Work older than 7 days becomes dead delivery state. Five deliveries maximum run per batch, with five-second network deadlines and no redirect following. Failed deliveries remain visible to operators and do not roll back committed membership changes. Unauthorized destinations and removed enablements suppress ordinary queued delivery; final application revocation is still deliverable.

Delivered/dead delivery rows are retained 7 days after their last update; events 30 days after creation once delivery rows are gone; audit 90 days; expired invitations 30 additional days. Cleanup occurs during worker execution. A configured worker schedule is required to enforce wall-clock retention during idle periods; no automatic paid scheduler exists.

## Staleness, availability and logout

Treat webhooks as invalidation hints. Cache a successful authoritative membership check for at most **60 seconds**, use a fresh check for privileged administration, and fail closed when no fresh successful check is available. Never retain access indefinitely because Auth is unavailable or an email/ID-token claim looks correct. Return a temporary-unavailable response for outages rather than silently deleting application-owned data. Removal/suspension revokes authorization, not company-owned repositories or service connections. Their lifecycle is application-owned.

Public production discovery was inspected on 2026-12-22. It advertises `/api/oidc/oauth2/end-session`, `backchannel_logout_supported:true`, and `backchannel_logout_session_supported:true`. This task does not establish an end-to-end relying-party logout or back-channel delivery guarantee. Existing local regression coverage verifies central logout invalidates UserInfo grants; independent application sessions may outlive logout. Ordinary logout neither removes company membership nor revokes company-owned service connections. Account suspension, application credential revocation and membership removal are separate operations. Already-issued legacy ERP API JWTs can remain valid until their existing five-minute expiry; ERP services are not modified in this task to consult the new company API. The 60-second company-aware application policy is not a claim of immediate revocation in an unmigrated ERP backend.
