"use client";

import React from "react";
import { AuthProviderCore } from "./auth-context";

export function AuthProvider({
  children,
  requireAuth = false,
}: {
  children: React.ReactNode;
  requireAuth?: boolean;
}) {
  return (
      <AuthProviderCore requireAuth={requireAuth}>{children}</AuthProviderCore>
  );
}
