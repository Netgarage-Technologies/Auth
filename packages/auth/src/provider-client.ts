"use client";
import { createAuthClient } from "better-auth/react";
import { twoFactorClient } from "better-auth/client/plugins";
import { oauthProviderClient } from "@better-auth/oauth-provider/client";
import { getAuthAppUrl } from "./auth-options";

export const providerClient = createAuthClient({
  baseURL: getAuthAppUrl(),
  basePath: "/api/oidc",
  plugins: [twoFactorClient(), oauthProviderClient()],
  fetchOptions: { credentials: "include", timeout: 10_000 },
});
