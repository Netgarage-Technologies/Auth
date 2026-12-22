"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { authClient } from "@netgarage/auth/client";
import { companyRequest } from "@/src/components/company-console";
const key = "netgarage.pending-company-invitation";
const changed = "netgarage-invitation-changed";
function subscribe(callback: () => void) {
  window.addEventListener("storage", callback); window.addEventListener(changed, callback);
  return () => { window.removeEventListener("storage", callback); window.removeEventListener(changed, callback); };
}
function snapshot() {
  try { const pending = JSON.parse(localStorage.getItem(key) || "null");
    return pending?.expires > Date.now() && /^[A-Za-z0-9_-]{43}$/.test(pending.secret) ? pending.secret : "";
  } catch { return ""; }
}
export default function InvitationPage() {
  const { data: session, isPending, error: sessionError } = authClient.useSession();
  const secret = useSyncExternalStore(subscribe, snapshot, () => "");
  const [error, setError] = useState(""), [busy, setBusy] = useState(false), [accepted, setAccepted] = useState(false);
  useEffect(() => {
    try {
      const value = window.location.hash.slice(1);
      if (/^[A-Za-z0-9_-]{43}$/.test(value)) localStorage.setItem(key, JSON.stringify({ secret: value, expires: Date.now() + 72 * 3600 * 1000 }));
      history.replaceState(null, "", "/company-invitation");
      const pending = JSON.parse(localStorage.getItem(key) || "null");
      if (!pending || pending.expires <= Date.now()) localStorage.removeItem(key);
      window.dispatchEvent(new Event(changed));
    } catch { /* The empty state explains how to reopen the email link. */ }
  }, []);
  async function accept() {
    setBusy(true); setError("");
    try { await companyRequest("/api/companies/v1/accept-invitation", { secret }); localStorage.removeItem(key); window.dispatchEvent(new Event(changed)); setAccepted(true); }
    catch { setError("This invitation is expired, revoked, already used, or unavailable to this verified email. Ask the sender for a new invitation."); }
    finally { setBusy(false); }
  }
  return <main className="mx-auto max-w-md p-8 space-y-5"><h1 className="text-2xl font-semibold">Company invitation</h1>
    {(isPending || busy) && <p role="status">{busy ? "Accepting invitation…" : "Checking your session…"}</p>}
    {(error || sessionError) && <p role="alert">{error || "Unable to check your session. Try again shortly."}</p>}
    {accepted ? <><p>Invitation accepted.</p><Link href="/companies">Open companies</Link></> : !isPending && <>
      {!secret && <p>Allow site storage and open the invitation link from your email. Invitations expire after 72 hours and can be used once.</p>}
      {!session ? <><p>Sign in or create a NetGarage account using the invited email address, then verify it. Your pending invitation stays in this browser for up to 72 hours.</p><Link className="block text-violet-600" href="/login?redirect_url=%2Fcompany-invitation">Sign in</Link><Link className="block text-violet-600" href="/signup?redirect_url=%2Fcompany-invitation">Create an account</Link></> : <>
        <p>Signed in as {session.user.email}. Use the verified email address that received the invitation.</p>{!session.user.emailVerified && <p>Verify your email before accepting this invitation.</p>}
        <button className="rounded bg-violet-600 p-3 text-white disabled:opacity-50" disabled={!secret || !session.user.emailVerified || busy} onClick={() => void accept()}>Accept invitation</button><Link className="block" href="/logout">Use a different account</Link>
      </>}
    </>}
  </main>;
}
