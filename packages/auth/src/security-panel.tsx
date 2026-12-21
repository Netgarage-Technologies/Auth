"use client";
import { useEffect, useState } from "react";
import { authClient } from "./client";
import { getAuthAppUrl } from "./auth-options";

type ActiveSession = { id: string; token: string; userAgent?: string | null; expiresAt: Date; createdAt: Date };

export function SecurityPanel() {
  const [sessions, setSessions] = useState<ActiveSession[]>([]);
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [totpURI, setTotpURI] = useState("");
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const { data: session, refetch } = authClient.useSession();
  const loadSessions = async () => {
    const result = await authClient.listSessions();
    if (result.error) throw new Error(result.error.message);
    setSessions(result.data || []);
  };
  useEffect(() => { void loadSessions().catch(() => setMessage("Unable to load active sessions")); }, []);
  const perform = async (action: () => Promise<void>) => {
    setBusy(true); setMessage("");
    try { await action(); } catch (error) { setMessage(error instanceof Error ? error.message : "Unable to update security settings"); }
    finally { setBusy(false); }
  };
  return <div className="space-y-6">
    <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-default)] p-6 space-y-4">
      <h2 className="text-lg font-semibold">Account security</h2>
      <p className="text-sm">{session?.user.email}</p>
      <a className="text-sm text-violet-600" href={`${getAuthAppUrl()}/recover`}>Reset password</a>
      {message && <p role="status" className="text-sm">{message}</p>}
      <h3 className="font-medium">Authenticator verification</h3>
      <label className="block text-sm">Current password<input type="password" autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} className="block mt-2 rounded-lg border bg-transparent p-3" /></label>
      <button disabled={busy || !password} className="rounded-lg border px-4 py-2 text-sm disabled:opacity-50" onClick={() => perform(async () => {
        if (session?.user.twoFactorEnabled) {
          const result = await authClient.twoFactor.disable({ password });
          if (result.error) throw new Error(result.error.message);
          setMessage("Authenticator verification disabled");
        } else {
          const result = await authClient.twoFactor.enable({ password });
          if (result.error) throw new Error(result.error.message);
          if (result.data.method !== "totp") throw new Error("Authenticator setup is unavailable");
          setTotpURI(result.data.totpURI); setBackupCodes(result.data.backupCodes);
        }
        setPassword(""); await refetch();
      })}>{session?.user.twoFactorEnabled ? "Disable authenticator" : "Set up authenticator"}</button>
      {totpURI && <div className="space-y-3 text-sm">
        <p>Add this setup key to your authenticator, then enter its six-digit code.</p>
        <code className="block break-all select-all">{new URL(totpURI).searchParams.get("secret")}</code>
        <label>Authenticator code<input autoComplete="one-time-code" inputMode="numeric" value={code} onChange={event => setCode(event.target.value)} className="block mt-2 rounded-lg border bg-transparent p-3" /></label>
        <button disabled={busy} className="rounded-lg bg-violet-600 text-white px-4 py-2" onClick={() => perform(async () => {
          const result = await authClient.twoFactor.verifyTotp({ code });
          if (result.error) throw new Error(result.error.message);
          setTotpURI(""); setCode(""); setMessage("Authenticator verification enabled"); await refetch();
        })}>Verify setup</button>
      </div>}
      {backupCodes.length > 0 && <div className="space-y-3 text-sm"><p>Save these recovery codes in a secure place. Each code can be used once.</p><pre className="select-all">{backupCodes.join("\n")}</pre><button onClick={() => setBackupCodes([])}>I have saved these codes</button></div>}
    </section>
    <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-default)] p-6 space-y-4">
      <h2 className="text-lg font-semibold">Active sessions</h2>
      {sessions.map(item => <div key={item.id} className="flex items-center justify-between gap-4 border-b border-[var(--border-subtle)] py-3 text-sm">
        <div><p className="break-all">{item.userAgent || "Browser session"}</p><p className="text-[var(--ink-secondary)]">Expires {new Date(item.expiresAt).toLocaleString()}</p></div>
        {item.token === session?.session.token ? <span>Current session</span> : <button disabled={busy} onClick={() => perform(async () => {
          const result = await authClient.revokeSession({ token: item.token });
          if (result.error) throw new Error(result.error.message); await loadSessions();
        })}>Revoke</button>}
      </div>)}
      <button disabled={busy} className="rounded-lg border px-4 py-2 text-sm" onClick={() => perform(async () => {
        const result = await authClient.revokeOtherSessions();
        if (result.error) throw new Error(result.error.message); await loadSessions(); setMessage("Other sessions revoked");
      })}>Sign out other sessions</button>
    </section>
  </div>;
}
