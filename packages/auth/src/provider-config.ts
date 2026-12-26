import { betterAuth, type BetterAuthOptions } from "better-auth";
import { withPolicy, providerPolicy } from "./client-policy";
import type { Pool } from "pg";
import { jwt, twoFactor } from "better-auth/plugins";
import { oauthProvider } from "@better-auth/oauth-provider";

// Separate issuer, endpoints and signing keys prevent OIDC tokens being
// confused with the existing ERP session-to-API token bridge.
export function createProviderAuth(core: BetterAuthOptions) {
  const origin = new URL(process.env.BETTER_AUTH_URL || "http://localhost:3010")
    .origin;
  const enabled = process.env.AUTH_COMPANIES_ENABLED === "1";
  const pool = core.database as Pool;
  const provider = betterAuth({
    ...core,
    basePath: "/api/oidc",
    disabledPaths: ["/token"],
    hooks: core.hooks,
    plugins: [
      jwt({
        disableSettingJwtHeader: true,
        schema: { jwks: { modelName: "ba_oidc_jwks" } },
        jwks: { keyPairConfig: { alg: "RS256" } },
        jwt: { issuer: `${origin}/api/oidc` },
      }),
      twoFactor({
        issuer: "NetGarage",
        schema: { twoFactor: { modelName: "ba_two_factor" } },
      }),
      oauthProvider({
        ...(enabled ? providerPolicy(pool) : {}),
        refreshTokenReuseInterval: 0,
        loginPage: "/oauth/login",
        consentPage: "/oauth/consent",
        signup: { page: "/oauth/signup" },
        scopes: [
          "openid",
          "profile",
          "email",
          ...(process.env.AUTH_COMPANIES_ENABLED === "1"
            ? ["companies:read", "organizations:read", "offline_access"]
            : []),
        ],
        requireOpenId: true,
        grantTypes: enabled
          ? ["authorization_code", "refresh_token"]
          : ["authorization_code"],
        codeExpiresIn: 600,
        accessTokenExpiresIn: 300,
        allowDynamicClientRegistration: false,
        allowUnauthenticatedClientRegistration: false,
        // Provider operators are independent of ERP workspace membership.
        // The plugin also enforces per-client ownership for these operations.
        clientPrivileges: async ({ user }) =>
          Boolean(
            user?.emailVerified &&
              (process.env.AUTH_PROVIDER_ADMIN_EMAILS || "")
                .split(",")
                .some(
                  (email) =>
                    email.trim().toLowerCase() === user.email.toLowerCase(),
                ),
          ),
        resourcePrivileges: async () => false,
        schema: {
          oauthClient: { modelName: "ba_oauth_client" },
          oauthResource: { modelName: "ba_oauth_resource" },
          oauthClientResource: { modelName: "ba_oauth_client_resource" },
          oauthAccessToken: { modelName: "ba_oauth_access_token" },
          oauthRefreshToken: { modelName: "ba_oauth_refresh_token" },
          oauthConsent: { modelName: "ba_oauth_consent" },
          oauthClientAssertion: { modelName: "ba_oauth_client_assertion" },
        },
      }),
    ],
  });
  if (enabled) provider.handler = withPolicy(pool, provider.handler);
  return provider;
}
