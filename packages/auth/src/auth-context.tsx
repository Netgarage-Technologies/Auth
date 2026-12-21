"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { authClient } from "./client";
import { API_BASE_URL, getAccessToken, clearAuthToken } from "@netgarage/api-client";

export type UserRole = "admin" | "user";

export interface UserProfile {
  id?: string;
  name: string;
  email: string;
  role: UserRole;
  tenantId?: string | null;
  zitadelOrgId?: string | null;
  hasTenant: boolean;
  avatarInitials: string;
  isSuperAdmin?: boolean;
  canManageRoles?: boolean;
}

interface AuthContextType {
  user: UserProfile | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  hasTenant: boolean;
  isInitializing: boolean;
  authUrl: string;
  login: (role?: UserRole, name?: string, email?: string, tenantId?: string) => void;
  completeOnboarding: (tenantId: string, name?: string, email?: string) => void;
  logout: (returnUrl?: string | unknown) => Promise<void>;
  redirectToLogin: (returnUrl?: string) => void;
  redirectToRegister: (returnUrl?: string) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function resolveDisplayName(rawName?: string | null, email?: string | null): string {
  if (rawName && rawName.trim() && rawName.toLowerCase() !== "user" && rawName.toLowerCase() !== "admin") {
    return rawName.trim();
  }
  if (email && email.includes("@")) {
    const handle = email.split("@")[0];
    if (handle.includes(".") || handle.includes("_") || handle.includes("-")) {
      return handle
        .split(/[._-]/)
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
        .join(" ");
    }
    return handle.charAt(0).toUpperCase() + handle.slice(1).toLowerCase();
  }
  return rawName?.trim() || "User";
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return name.substring(0, 2).toUpperCase() || "U";
}

import { getAuthAppUrl } from "./auth-options";

export function AuthProviderCore({
  children,
  requireAuth = false,
}: {
  children: React.ReactNode;
  requireAuth?: boolean;
}) {
  const { data: session, isPending, error: sessionError, refetch } = authClient.useSession();
  const [identityRevision, setIdentityRevision] = useState(0);
  const status = isPending ? "loading" : session ? "authenticated" : "unauthenticated";
  useEffect(() => {
    const update = () => { clearAuthToken(); setIdentityRevision(value => value + 1); void refetch(); };
    const storage = (event: StorageEvent) => { if (event.key === "netgarage-auth-change") update(); };
    window.addEventListener("focus", update);
    window.addEventListener("netgarage-workspace-change", update);
    window.addEventListener("storage", storage);
    return () => { window.removeEventListener("netgarage-workspace-change", update); window.removeEventListener("focus", update); window.removeEventListener("storage", storage); };
  }, [refetch]);
  const [localUser, setLocalUser] = useState<UserProfile | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [identityError, setIdentityError] = useState<string | null>(null);
  const authUrl = getAuthAppUrl();

  useEffect(() => {
    if (!isPending || !requireAuth) return;
    const timeout = window.setTimeout(() => {
      setLocalUser(null);
      setIsInitializing(false);
      setIdentityError("Unable to reach the sign-in service. Please retry.");
    }, 15_000);
    return () => window.clearTimeout(timeout);
  }, [isPending, requireAuth]);

  useEffect(() => {
    let active = true;

    async function checkTenantState() {
      if (status === "loading") {
        setIsInitializing(true);
        return;
      }

      if (sessionError && !session) {
        if (active) {
          setLocalUser(null); setIsInitializing(false);
          setIdentityError("Unable to reach the sign-in service. Please retry.");
        }
        return;
      }
      if (session?.user) {
        const email = session.user.email || "";
        const name = resolveDisplayName(session.user.name, email);
        const initials = getInitials(name);

        const token = await getAccessToken().catch(() => undefined);
        const response = token ? await fetch(`${API_BASE_URL}/api/v1/auth/me`, {
          headers: { Authorization: `Bearer ${token}` }, cache: "no-store", signal: AbortSignal.timeout(10_000),
        }).catch(() => null) : null;
        if (!response?.ok) {
          if (active) {
            setLocalUser(null); setIsInitializing(false);
            setIdentityError(response?.status === 403
              ? "Your workspace access is unavailable. Contact your administrator."
              : "Unable to verify workspace access. Please retry.");
          }
          return;
        }
        const identity = await response.json();
        const tenantId = identity?.user?.tenant_id || null;
        const profile: UserProfile = {
          id: identity?.user?.user_id,
          name, email,
          role: identity?.role === "admin" ? "admin" : "user",
          tenantId, hasTenant: Boolean(tenantId), avatarInitials: initials,
          isSuperAdmin: identity?.is_platform_admin === true,
          canManageRoles: identity?.can_manage_roles === true,
        };

        if (active) {
          setIdentityError(null);
          setIsRedirecting(false);
          setLocalUser(profile);
          setIsInitializing(false);
        }
      } else {
        if (active) {
          setIdentityError(null);
          setLocalUser(null);
          setIsInitializing(false);

          if (requireAuth && typeof window !== "undefined") {
            setIsRedirecting(true);
            const currentUrl = window.location.href;
            window.location.href = `${authUrl}/login?redirect_url=${encodeURIComponent(currentUrl)}`;
          }
        }
      }
    }

    checkTenantState().catch(() => {
      if (active) { setLocalUser(null); setIsInitializing(false); setIdentityError("Unable to verify workspace access. Please retry."); }
    });
    return () => {
      active = false;
    };
  }, [session, sessionError, status, requireAuth, authUrl, identityRevision]);

  const login = (_role: UserRole = "admin", _name?: string, _email?: string, _tenantId?: string) => {
    // Kept for backward compatibility
  };

  const completeOnboarding = (_tenantId: string, _name?: string, _email?: string) => {
    // Kept for backward compatibility
  };

  const redirectToLogin = (returnUrl?: string) => {
    if (typeof window !== "undefined") {
      const target = returnUrl || window.location.href;
      window.location.href = `${authUrl}/login?redirect_url=${encodeURIComponent(target)}`;
    }
  };

  const redirectToRegister = (returnUrl?: string) => {
    if (typeof window !== "undefined") {
      const target = returnUrl || window.location.href;
      window.location.href = `${authUrl}/register?redirect_url=${encodeURIComponent(target)}`;
    }
  };

  const logout = async (returnUrl?: string | unknown) => {
    const target =
      typeof returnUrl === "string" && returnUrl
        ? returnUrl
        : typeof window !== "undefined"
        ? window.location.origin
        : "/";
    if (typeof window !== "undefined") {
      window.location.href = `${authUrl}/logout?redirect_url=${encodeURIComponent(target)}`;
    }
  };

  const isAuthenticated = localUser !== null;
  const isAdmin = localUser?.role === "admin";
  const isSuperAdmin = Boolean(localUser?.isSuperAdmin);
  const hasTenant = localUser?.hasTenant ?? false;

  if (requireAuth && identityError) {
    return <div className="min-h-screen grid place-items-center bg-[var(--canvas-subtle)] p-6">
      <div role="alert" className="max-w-sm space-y-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-default)] p-6">
        <h1 className="font-semibold">Workspace access unavailable</h1>
        <p className="text-sm">{identityError}</p>
        <div className="flex gap-4 text-sm">
          <button onClick={() => window.location.reload()}>Retry</button>
          <button onClick={() => logout()}>Sign out</button>
        </div>
      </div>
    </div>;
  }

  if (requireAuth && (isInitializing || isRedirecting || !isAuthenticated)) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-[var(--canvas-subtle)] text-[var(--ink-primary)] select-none">
        <div className="flex flex-col items-center gap-3 p-6 max-w-sm text-center">
          <div className="w-9 h-9 rounded-full border-3 border-violet-600 border-t-transparent animate-spin" />
          <p className="text-xs font-medium text-[var(--ink-secondary)]">
            {isRedirecting ? "Redirecting to NetGarage Sign In..." : "Verifying workspace access..."}
          </p>
        </div>
      </div>
    );
  }

  return (
    <AuthContext.Provider
      value={{
        user: localUser,
        isAuthenticated,
        isAdmin,
        isSuperAdmin,
        hasTenant,
        isInitializing,
        authUrl,
        login,
        completeOnboarding,
        logout,
        redirectToLogin,
        redirectToRegister,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProviderCore");
  }
  return context;
}
