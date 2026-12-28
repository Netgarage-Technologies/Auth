"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { authClient, sanitizeRedirectUrl } from "@netgarage/auth";
import {
  ArrowUpRight,
  Building2,
  LayoutGrid,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { AccountGate } from "@/src/components/account-gate";

function AccountHome() {
  const { data: session } = authClient.useSession();
  const [operator, setOperator] = useState("");
  useEffect(() => {
    if (!session?.user.emailVerified) return;
    const controller = new AbortController();
    fetch("/api/company-operators/v1?view=access", {
      cache: "no-store",
      signal: controller.signal,
    })
      .then((response) => {
        if (response.ok) setOperator(session.user.id);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [session?.user.id, session?.user.emailVerified]);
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
        <h1>My account</h1>
        <section className="profile">
          <div className="avatar">
            {session?.user.name?.slice(0, 1).toUpperCase()}
          </div>
          <div>
            <h2>{session?.user.name}</h2>
            <p>{session?.user.email}</p>
            <p>
              {session?.user.emailVerified
                ? "Email verified"
                : "Email verification required"}
            </p>
          </div>
        </section>
        <div className="shortcuts">
          <Link href="/account">
            <UserRound />
            Profile & connected apps
            <ArrowUpRight />
          </Link>
          <Link href="/security">
            <ShieldCheck />
            Security & sessions
            <ArrowUpRight />
          </Link>
          <Link href="/companies">
            <Building2 />
            Companies & memberships
            <ArrowUpRight />
          </Link>
          {operator && operator === session?.user.id && (
            <Link href="/dashboard">
              <LayoutGrid />
              Admin dashboard
              <ArrowUpRight />
            </Link>
          )}
        </div>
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
