"use client";

import { Suspense, useEffect } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { authClient, sanitizeRedirectUrl } from "@netgarage/auth";
import { Logo } from "@netgarage/ui";
import { AccountGate } from "@/src/components/account-gate";

function AccountHome() {
  const { data: session } = authClient.useSession();
  const params = useSearchParams();
  const target = sanitizeRedirectUrl(
    params.get("redirect_url") || params.get("callbackUrl"),
    "/",
  );
  useEffect(() => {
    if (session && target !== "/") window.location.replace(target);
  }, [session, target]);
  return (
    <AccountGate>
      <main className="mx-auto max-w-xl p-6 sm:p-10 space-y-6">
        <Logo size={36} />
        <h1 className="text-2xl font-semibold">Your NetGarage account</h1>
        <section className="rounded-2xl border border-[var(--border-subtle)] p-6 space-y-3">
          <h2 className="font-semibold">{session?.user.name}</h2>
          <p>{session?.user.email}</p>
          <p className="text-sm">
            {session?.user.emailVerified
              ? "Email verified"
              : "Email verification required"}
          </p>
          <Link className="block text-violet-600" href="/account">
            Account, passkeys & connected apps
          </Link>
          {process.env.NEXT_PUBLIC_AUTH_PROJECTS_ENABLED === "1" && (
            <Link className="block text-violet-600" href="/projects">
              Manage auth projects
            </Link>
          )}
          <Link className="block text-violet-600" href="/companies">
            Companies & memberships
          </Link>
          <Link className="block text-violet-600" href="/company-operators">
            Company integration controls (operators)
          </Link>
          <Link className="block text-violet-600" href="/security">
            Manage security & sessions
          </Link>
          <Link className="block text-violet-600" href="/applications">
            Register a connected application (operators)
          </Link>
        </section>
        {process.env.NEXT_PUBLIC_AUTH_PRODUCT_MODE !== "provider" && (
          <section className="space-y-3">
            <h2 className="font-semibold">Business workspace</h2>
            <p className="text-sm">
              Your account is separate from ERP workspace membership and
              permissions.
            </p>
            <Link className="block text-violet-600" href="/register">
              Create an ERP workspace
            </Link>
            <Link className="block text-violet-600" href="/sso">
              Manage workspace SSO (platform administrators)
            </Link>
          </section>
        )}
        <Link className="block" href="/logout">
          Sign out
        </Link>
      </main>
    </AccountGate>
  );
}

export default function AccountPage() {
  return (
    <Suspense>
      <AccountHome />
    </Suspense>
  );
}
