"use client";

import { createAuthClient } from "better-auth/react";
import type { createAuth } from "./server-config";
import { ac, roles, dynamicAccessControl } from "./roles";
import { passkeyClient } from "@better-auth/passkey/client";
import {
  inferOrgAdditionalFields,
  multiSessionClient,
  jwtClient,
  organizationClient,
  twoFactorClient,
} from "better-auth/client/plugins";
import { ssoClient } from "@better-auth/sso/client";
import { getAuthAppUrl } from "./auth-options";

export const authClient = createAuthClient({
  baseURL: getAuthAppUrl(),
  plugins: [
    ssoClient({ domainVerification: { enabled: true } }),
    jwtClient(),
    passkeyClient(),
    multiSessionClient(),
    organizationClient({
      ac,
      roles,
      dynamicAccessControl,
      schema: inferOrgAdditionalFields<ReturnType<typeof createAuth>["auth"]>(),
    }),
    twoFactorClient(),
  ],
  fetchOptions: { credentials: "include", timeout: 10_000 },
});
