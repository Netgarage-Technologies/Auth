# Sign in with NetGarage

NetGarage now includes an OpenID Connect provider for approved relying applications. Its first production target is CodeMap. Account creation and login are independent of ERP workspace creation; every application enforces its own authorization.

## Client configuration

| Setting | Production value |
| --- | --- |
| Issuer | `https://auth.netgarage.in/api/oidc` |
| Discovery | `https://auth.netgarage.in/api/oidc/.well-known/openid-configuration` |
| Discovery alias | `https://auth.netgarage.in/.well-known/openid-configuration` (returns the issuer above) |
| Authorization | `https://auth.netgarage.in/api/oidc/oauth2/authorize` |
| Token | `https://auth.netgarage.in/api/oidc/oauth2/token` |
| UserInfo | `https://auth.netgarage.in/api/oidc/oauth2/userinfo` |
| Public signing keys | `https://auth.netgarage.in/api/oidc/jwks` |
| Flow | Authorization code with S256 PKCE |
| Scopes | `openid profile email` |
| Client authentication | Confidential web application, `client_secret_basic` |

Use the metadata endpoints at deployment time rather than duplicating protocol assumptions. A project-specific registered client ID, server-held client secret and exact callback URL are required. The callback depends on the relying application's actual OIDC library; do not assume the example path in the operator form is implemented.

Add a button labelled **Sign in with NetGarage** that starts the relying application's OIDC library flow. The library must generate/retain PKCE state and nonce, exchange the returned code on the server, verify the ID token against the issuer's public keys and expected client audience, and create the application's own session. Use the `sub` claim as the stable identity key; email is profile data, not a durable primary identifier. Get profile/email from UserInfo when those scopes are granted.

Do not expose client secrets, use an ID token as an API bearer token, or accept the legacy ERP token bridge as an OIDC login. ERP uses a separate issuer/key set and live membership checks. The provider's `/token` shortcut is disabled; use `/oauth2/token` with the registered client flow.

## First-release boundaries

Only approved, verified provider operators can register/manage clients. Public dynamic registration, refresh-token/offline access, machine-to-machine grants and a public developer SaaS dashboard are disabled or not implemented in this release. Client consent is required; no automatic consent exemption is configured by the application-registration screen. Access tokens last five minutes. Signed authorization/consent requests and codes expire after ten minutes.

Provider sessions live on the Auth host; relying applications do not need the central cookie or the identity database connection. Apps on other domains can use the same server-side OIDC flow. Add their exact origins when browser credentialed/CORS calls are required; no wildcard trust is granted by registration.

Central session deletion revokes provider access tokens used by UserInfo. An already-issued ID token and an independent relying-app session can remain valid according to their own expiry/policy. This version does not establish immediate global logout across relying applications or a tested back-channel logout integration. Require periodic central reauthentication or UserInfo revalidation for applications that need faster account revocation.

## Existing ERP integration

The old suite continues to use the shared central cookie and `/api/auth/token` bridge in ERP mode. Its SSO plugin is for corporate providers signing into ERP; it is separate from the new provider. Those ERP applications have not been migrated into OIDC relying parties in this work. Their auth database/binding migration must be reviewed before connecting them to a standalone provider deployment.
