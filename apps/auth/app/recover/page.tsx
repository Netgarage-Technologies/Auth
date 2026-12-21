"use client";
import { Suspense, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { authClient } from "@netgarage/auth";
import { Logo } from "@netgarage/ui";

function Recovery() {
  const params = useSearchParams();
  const token = params.get("token");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const result = token
        ? await authClient.resetPassword({ token, newPassword: password })
        : await authClient.requestPasswordReset({ email, redirectTo: `${window.location.origin}/recover` });
      if (result.error) throw new Error(result.error.message);
      setPassword("");
      setMessage(token ? "Your password has been reset. You can sign in now." : "If an account exists, a password reset link will be emailed to you.");
    } catch (error) { setError(error instanceof Error ? error.message : "Unable to reset password"); }
    finally { setBusy(false); }
  };
  return <main className="min-h-screen grid place-items-center p-6 bg-[var(--canvas-subtle)]">
    <form onSubmit={submit} className="w-full max-w-sm rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-default)] p-8 space-y-5">
      <Logo size={32} /><h1 className="text-xl font-semibold">Reset your password</h1>
      {error && <p role="alert" className="text-sm text-rose-600">{error}</p>}
      {message && <p role="status" className="text-sm">{message}</p>}
      {token ? <label className="block text-sm">New password<input type="password" autoComplete="new-password" required minLength={12} value={password} onChange={e => setPassword(e.target.value)} className="mt-2 w-full rounded-lg border p-3 bg-transparent" /></label> :
        <label className="block text-sm">Email<input type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} className="mt-2 w-full rounded-lg border p-3 bg-transparent" /></label>}
      <button disabled={busy} className="w-full rounded-lg bg-violet-600 p-3 text-white disabled:opacity-50">{busy ? "Please wait…" : token ? "Save password" : "Send reset link"}</button>
      <Link className="block text-sm text-violet-600" href="/login">Back to sign in</Link>
    </form>
  </main>;
}
export default function RecoveryPage() { return <Suspense><Recovery /></Suspense>; }
