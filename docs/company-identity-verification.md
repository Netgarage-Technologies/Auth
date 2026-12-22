# Company identity verification

Local implementation on `codex/company-identity`. Production databases, configuration and deployments were not changed. CodeMap was not modified. No paid service or subscription was enabled.

## Completed checks

- 90 company integration checks passed, including real Next HTTP routes, consented OIDC access and introspection, client secret rotation/disable/delete, restricted runtime-role grants and RLS, cross-company denial, invitation lifecycle and quotas, owner/admin/member rules, concurrent last-owner protection including repeatable-read transactions, suspension/token invalidation, signed event verification/replay/rotation, retry/reconciliation, durable consumer inbox and persistence in a fresh process.
- 73 provider regression checks passed with the real Next runtime, covering signup/verification, OIDC authorization code with PKCE and consent, MFA/backup-code behavior, central logout/UserInfo revocation, existing ERP bridge behavior and feature-disabled company API isolation.
- 32 production configuration checks and 13 application URL checks passed.
- Workspace TypeScript checks and webpack production build passed with company support enabled and synthetic production configuration.
- Lint passed with one existing warning in the ERP registration page (`apps/auth/app/register/page.tsx:51`, setState in an effect).
- Production dependency audit reported zero known vulnerabilities at verification time.
- Local browser QA confirmed owner login, company selection, member/role/ownership/invitation/application controls, the last-owner leave error, and the separate operator console. Synthetic accounts and a disposable loopback PostgreSQL database were used. No external email was sent.

## Limits and acceptance still required

Local Node was 24.22.3; deployment targets Node 22. Validate the deployment runtime in preview before production. The browser review was a desktop smoke test; a full mobile, keyboard and assistive-technology acceptance review remains advisable. Automated API checks cover permission enforcement, but this does not establish complete UI accessibility.

No production company flows, external invitation mail delivery, actual CodeMap integration, webhook receiver deployment or OIDC back-channel logout were verified. Discovery advertises end-session and back-channel logout; advertised support is distinguished from tested behavior in the API contract. Existing login/logout tests do not prove relying-party logout integration.

Free scheduling can delay notifications and cleanup during idle periods. Consumers must reconcile through the authoritative API, require fresh checks for privileged actions, and fail closed after a maximum 60-second authorization cache lifetime. Events never independently grant access. Existing ERP JWTs retain their original lifetime (up to five minutes); this change does not modify the ERP backend.

Only public-subject OIDC clients are supported for company integration in this version. Pairwise clients are rejected. Accounts suspended through the new model cannot obtain new identity sessions or OAuth grants; reviewed database guards intentionally remain effective during a feature rollback.

See [rollout and recovery](company-identity-operations.md) for the exact migration impact, configuration, retention, credential rotation and production acceptance sequence. Deployment and production migration require separate approval after review.
