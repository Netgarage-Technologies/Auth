"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { authClient } from "@netgarage/auth/client";

export function AccountGate({ children }: { children: ReactNode }) {
  const { data: session, isPending, error } = authClient.useSession();
  const [timedOut, setTimedOut] = useState(false);
  useEffect(() => {
    if (!isPending) return;
    const timer = setTimeout(() => setTimedOut(true), 15_000);
    return () => clearTimeout(timer);
  }, [isPending]);
  useEffect(() => {
    if (!isPending && !error && !session) {
      window.location.replace(`/login?redirect_url=${encodeURIComponent(window.location.href)}`);
    }
  }, [isPending, error, session]);
  if (error || (isPending && timedOut)) return <main role="alert" className="mx-auto max-w-sm p-8 space-y-4">
    <h1 className="text-xl font-semibold">Sign-in service unavailable</h1>
    <p>Please retry to access your account.</p>
    <button onClick={() => window.location.reload()}>Retry</button>
    <Link className="block" href="/logout">Sign out</Link>
  </main>;
  if (isPending || !session) return <main className="p-8" role="status">Checking your session…</main>;
  return children;
}
