"use client";

import { createAuthClient } from "better-auth/react";
import { jwtClient, organizationClient, twoFactorClient } from "better-auth/client/plugins";
import { ssoClient } from "@better-auth/sso/client";
import { getAuthAppUrl } from "./auth-options";

export const authClient = createAuthClient({
  baseURL: getAuthAppUrl(),
  plugins: [ssoClient({ domainVerification: { enabled: true } }), jwtClient(), organizationClient(), twoFactorClient()],
  fetchOptions: { credentials: "include", timeout: 10_000 },
});
