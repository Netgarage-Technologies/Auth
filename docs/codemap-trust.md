# CodeMap production trust

CodeMap uses trusted identity-only sign-in, activated on 2026-12-28. Individual NetGarage accounts can sign in without company membership or company enablement. Its GitHub repository permissions remain CodeMap's responsibility.

The existing registration is CodeMap production, client YdyYBsvmrmQCbcTPKQFGlSmHfxBhUJkJ. Its scopes remain openid, profile and email, and its only callback remains https://codemap.netgarage.in/auth/callback. Its confidential client secret and all other non-trust registration fields were preserved. The activation transaction enforces this preservation.

The registration has client_type=first_party, verified=true, identity_only=true, product=codemap, trusted_origin=https://codemap.netgarage.in, skipConsent=true and requirePKCE=true. This grants no company scopes, company memberships, organization claims or additional browser origins.

## Source and deployment

The implementation, migration and tests are committed on codex/trusted-identity-only. The deployed code revision is 601fff9, released as dpl_Hx6YAFBoSHGaJu5b8uuApFqMeizK at auth.netgarage.in. The schema was applied before deploying that code, and the existing CodeMap registration was promoted only after the deployment became ready.

Retain these files in subsequent Auth releases and database recovery procedures.

- packages/auth/migrations/identity-only.sql
- packages/auth/src/client-policy.ts
- The identity_only exclusion in dynamicOrigins in packages/auth/src/server-config.ts
- packages/auth/scripts/trust-codemap.sql
- The identity-only regression cases in packages/auth/scripts/verify-companies.ts

Apply the additive migration after unified.sql when provisioning a database. Deploy matching provider code before running the activation script. The activation targets one exact client, verifies the original scopes and callback, and rejects unexpected changes. Do not recreate the client or rotate its secret as part of routine deployments. Never replace the grant guard with the older company-only implementation while identity-only clients remain enabled. Keep the CodeMap client credentials in CodeMap's protected hosting environment.

## Verification

All 109 company/OIDC integration checks and 32 production configuration checks passed. The tests cover consent bypass, account access without company membership, company API denial, scope escalation, suspension, disabled clients, explicit consent, PKCE, unchanged scopes/callbacks, migration repeatability and activation repeatability. Type checks and the production build passed.

Production verification confirmed verified=true and client_type=first_party through the public client-brand endpoint. A fresh CodeMap sign-in in the existing NetGarage Safari profile returned to the authenticated CodeMap dashboard without a consent screen. Anonymous requests to CodeMap still redirect to the account gate. The activation query confirmed identity_only=true and skipConsent=true with the original scopes and callback.

For rollback, use the atomic trust-removal procedure in unified-identity.md before deploying older code. Do not disable authentication, PKCE, callback validation or existing company policy to recover sign-in.
