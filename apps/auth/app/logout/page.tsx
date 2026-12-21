"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { authClient, sanitizeRedirectUrl } from "@netgarage/auth";
import { clearAuthToken } from "@netgarage/api-client";

function Logout() {
  const params = useSearchParams();
  const [error, setError] = useState("");
  const target = sanitizeRedirectUrl(params.get("redirect_url"), "/login?logged_out=1");
  useEffect(() => {
    authClient.signOut().then(({ error }) => {
      if (error) { setError(error.message || "Sign out failed. Please try again."); return; }
      clearAuthToken();
      try { localStorage.setItem("netgarage-auth-change", String(Date.now())); }
      catch { /* Session revocation and navigation also work with storage disabled. */ }
      window.location.replace(target);
    }).catch(() => setError("Sign out failed. Please try again."));
  }, [target]);
  return <div className="min-h-screen grid place-items-center">{error || "Signing out…"}</div>;
}
export default function LogoutPage() { return <Suspense><Logout /></Suspense>; }
