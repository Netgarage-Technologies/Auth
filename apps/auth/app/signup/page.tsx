"use client";

import { Suspense, useState, useEffect, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { authClient, sanitizeRedirectUrl } from "@netgarage/auth";
import { Logo } from "@netgarage/ui";

function Signup() {
  const params = useSearchParams();
  const target = sanitizeRedirectUrl(params.get("redirect_url") || params.get("callbackUrl"), "/");
  const { data: session } = authClient.useSession();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => { if (session) window.location.replace(target); }, [session, target]);
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setError("");
    if (password !== confirmation) { setError("Passwords do not match"); return; }
    setBusy(true);
    try {
      const result = await authClient.signUp.email({ name: name.trim(), email: email.trim().toLowerCase(), password, callbackURL: target });
      if (result.error) throw new Error(result.error.message || "Unable to create account");
      setPassword(""); setConfirmation(""); setSent(true);
    } catch (error) { setError(error instanceof Error ? error.message : "Unable to create account"); }
    finally { setBusy(false); }
  };
  return <main className="min-h-screen grid place-items-center bg-[var(--canvas-subtle)] p-6">
    <form onSubmit={submit} className="w-full max-w-sm space-y-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-default)] p-8 shadow-xl">
      <Logo size={32}/><h1 className="text-xl font-semibold">Create your NetGarage account</h1>
      <p className="text-sm">One account for NetGarage and connected projects. You can create an ERP workspace separately.</p>
      {error && <p role="alert" className="text-sm text-rose-600">{error}</p>}
      {sent ? <p role="status">Check your inbox and verify your email to finish creating your account.</p> : <>
        <label className="block text-sm">Name<input required maxLength={200} autoComplete="name" value={name} onChange={e => setName(e.target.value)} className="mt-2 w-full rounded-lg border bg-transparent p-3"/></label>
        <label className="block text-sm">Email<input required type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} className="mt-2 w-full rounded-lg border bg-transparent p-3"/></label>
        <label className="block text-sm">Password<input required type="password" minLength={12} autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} className="mt-2 w-full rounded-lg border bg-transparent p-3"/></label>
        <label className="block text-sm">Confirm password<input required type="password" minLength={12} autoComplete="new-password" value={confirmation} onChange={e => setConfirmation(e.target.value)} className="mt-2 w-full rounded-lg border bg-transparent p-3"/></label>
        <button disabled={busy} className="w-full rounded-lg bg-violet-600 p-3 text-white disabled:opacity-50">{busy ? "Creating account…" : "Create account"}</button>
      </>}
      <Link className="block text-sm text-violet-600" href={`/login?redirect_url=${encodeURIComponent(target)}`}>Already have an account? Sign in</Link>
    </form>
  </main>;
}

export default function SignupPage() { return <Suspense><Signup/></Suspense>; }
