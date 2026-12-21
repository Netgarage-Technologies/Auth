"use client";

import { Suspense, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { authClient } from "@netgarage/auth";
import { api, clearAuthToken, type InvitationPreview } from "@netgarage/api-client";
import { Logo, resolveAppUrl } from "@netgarage/ui";

function JoinInvitation() {
  const token = useSearchParams().get("token") || "";
  const { data: session, isPending, error: sessionError } = authClient.useSession();
  const [sessionTimedOut, setSessionTimedOut] = useState(false);
  useEffect(() => {
    if (!isPending) return;
    const timer = window.setTimeout(() => setSessionTimedOut(true), 15000);
    return () => window.clearTimeout(timer);
  }, [isPending]);
  const [invitation, setInvitation] = useState<InvitationPreview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const target = `/join?token=${encodeURIComponent(token)}`;
  useEffect(() => {
    let active = true;
    api.previewInvitation(token).then(value => {if (active) {setInvitation(value);setName(value.first_name);}})
      .catch(e => {if (active) setError(e instanceof Error ? e.message : "Invitation unavailable");})
      .finally(() => {if (active) setLoading(false);});
    return () => {active = false;};
  }, [token]);
  async function accept() {
    setBusy(true);setError("");
    try {
      await api.acceptInvitation(token);
      clearAuthToken();localStorage.setItem("netgarage-auth-change",String(Date.now()));
      window.location.replace(resolveAppUrl(3000));
    } catch(e) {setError(e instanceof Error ? e.message : "Unable to join workspace");}
    finally {setBusy(false);}
  }
  async function register(event: FormEvent) {
    event.preventDefault();setError("");
    if (password !== confirmation) {setError("Passwords do not match.");return;}
    if (!invitation) return;
    setBusy(true);
    try {
      const result = await authClient.signUp.email({email:invitation.email,password,name:name.trim(),callbackURL:target});
      if (result.error) throw new Error(result.error.message || "Unable to create account. If you already have an account, sign in.");
      setPassword("");setConfirmation("");setNotice("Check your inbox and verify your email. The verification link will return you here to accept your invitation.");setCreating(false);
    } catch(e) {setError(e instanceof Error ? e.message : "Unable to create account");}
    finally {setBusy(false);}
  }
  const matches = session?.user.email.toLowerCase() === invitation?.email.toLowerCase();
  const inputClass = "mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-transparent p-3";
  return <main className="min-h-screen grid place-items-center bg-[var(--canvas-subtle)] p-6"><section className="w-full max-w-md space-y-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-default)] p-8 shadow-xl">
    <Logo size={32}/><h1 className="text-xl font-semibold">{invitation ? `Join ${invitation.workspace}` : "Workspace invitation"}</h1>
    {loading && <p role="status">Loading invitation…</p>}
    {error && <p role="alert" className="text-sm text-rose-600">{error}</p>}
    {notice && <p role="status" className="text-sm">{notice}</p>}
    {invitation && <><p className="text-sm">You have been invited as <strong>{invitation.email}</strong>. Accepting joins this existing workspace.</p>
      {(isPending && sessionTimedOut) || sessionError ? <div role="alert" className="space-y-3 text-sm"><p>Unable to verify your account. Please retry.</p><button className="text-violet-600" onClick={() => window.location.reload()}>Retry account check</button></div> : isPending ? <p role="status">Checking your account…</p> : session ? <>
        <p className="text-sm">Signed in as {session.user.email}.</p>
        {matches ? <button disabled={busy} onClick={() => void accept()} className="w-full rounded-lg bg-violet-600 p-3 text-white disabled:opacity-50">{busy ? "Joining…" : "Accept invitation"}</button> : <p role="alert" className="text-sm">This invitation is for another email. Switch accounts to continue.</p>}
        <button disabled={busy} className="text-sm text-violet-600" onClick={async () => {setBusy(true);try {const result=await authClient.signOut();if(result.error)throw new Error(result.error.message);clearAuthToken();localStorage.setItem("netgarage-auth-change",String(Date.now()));window.location.replace(target);}catch(e){setError(e instanceof Error ? e.message : "Unable to sign out");}finally{setBusy(false);}}}>Switch account</button>
      </> : <>
        <Link className="block rounded-lg bg-violet-600 p-3 text-center text-white" href={`/login?redirect_url=${encodeURIComponent(target)}`}>Sign in to accept</Link>
        {!creating && <button className="text-sm text-violet-600" onClick={() => {setCreating(true);setError("");}}>Create an account to join</button>}
        {creating && <form onSubmit={register} className="space-y-4">
          <label className="block text-sm">Your name<input required maxLength={200} autoComplete="name" value={name} onChange={e => setName(e.target.value)} className={inputClass}/></label>
          <label className="block text-sm">New password<input required type="password" minLength={12} autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} className={inputClass}/></label>
          <label className="block text-sm">Confirm password<input required type="password" minLength={12} autoComplete="new-password" value={confirmation} onChange={e => setConfirmation(e.target.value)} className={inputClass}/></label>
          <button disabled={busy} className="w-full rounded-lg border p-3">{busy ? "Creating account…" : "Create account and verify email"}</button>
        </form>}
        {notice && <button disabled={busy} className="text-sm text-violet-600" onClick={async () => {setBusy(true);try {const result=await authClient.sendVerificationEmail({email:invitation.email,callbackURL:target});if(result.error)throw new Error(result.error.message);setNotice("Verification email resent. Check your inbox.");}catch(e){setError(e instanceof Error ? e.message : "Unable to resend verification");}finally{setBusy(false);}}}>Resend verification email</button>}
      </>}
    </>}
    {!loading && !invitation && <div className="space-y-3 text-sm"><p>Ask your workspace administrator for a new invitation if this link has expired or was revoked.</p><button className="text-violet-600" onClick={() => window.location.reload()}>Retry invitation</button></div>}
  </section></main>;
}
export default function JoinPage() { return <Suspense fallback={<p>Loading invitation…</p>}><JoinInvitation/></Suspense>; }
