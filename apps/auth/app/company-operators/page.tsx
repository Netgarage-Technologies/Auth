"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AccountGate } from "@/src/components/account-gate";
import { companyRequest } from "@/src/components/company-console";
import { authClient } from "@netgarage/auth/client";
export default function OperatorPage() {
  const { data: session } = authClient.useSession();
  const [error, setError] = useState(""), [busy, setBusy] = useState(false), [loading, setLoading] = useState(true);
  const [data, setData] = useState<{ applications: { client_id: string; name: string; active: boolean; webhook_url?: string; key_id?: string }[]; deliveries: { state: string; count: number }[] }>();
  const load = useCallback(async () => { try { setData(await companyRequest("/api/company-operators/v1")); } catch(e) { setError((e as Error).message); } finally { setLoading(false); } }, []);
  useEffect(() => {
    if (!session?.user.id) return;
    let current = true;
    void companyRequest("/api/company-operators/v1").then(value => { if (current) { setData(value); setLoading(false); } })
      .catch(e => { if (current) { setError((e as Error).message); setLoading(false); } });
    return () => { current = false; };
  }, [session?.user.id]);
  async function act(body: object) { setBusy(true); setError(""); try { await companyRequest("/api/company-operators/v1", body); await load(); } catch(e) { setError((e as Error).message); } finally { setBusy(false); } }
  const field = "block w-full border rounded-lg p-3 bg-transparent mt-1";
  return <AccountGate><main className="mx-auto max-w-2xl p-5 sm:p-10 space-y-6"><Link href="/dashboard">Back to dashboard</Link><h1 className="text-2xl font-semibold">Company platform controls</h1><p>Provider operators only. These controls are separate from company administration.</p>
    {error && <p role="alert">{error}</p>}{loading && <p role="status">Loading operator controls…</p>}
    {data && <>
      <section className="border rounded-xl p-4 space-y-3"><h2 className="font-semibold">Approved applications</h2>{!data.applications.length && <p>No approved company integrations.</p>}<ul>{data.applications.map(a => <li key={a.client_id} className="py-2 break-all">{a.name} · {a.client_id} · {a.active ? "active" : "disabled"} · {a.webhook_url || "No webhook"} · key reference {a.key_id || "none"}</li>)}</ul>
        <form className="space-y-3" onSubmit={e => { e.preventDefault(); const f = new FormData(e.currentTarget); void act({ action: "application", client_id: f.get("client_id"), name: f.get("name"), active: f.get("active") === "on", webhook_url: f.get("webhook_url"), key_id: f.get("key_id") }); }}>
          <p>Approve or update an existing OIDC client. Disabling revokes company enablements; reactivation requires company owners to enable it again.</p>
          <label className="block">Client ID<input className={field} name="client_id" required maxLength={256}/></label><label className="block">Application name<input className={field} name="name" required maxLength={120}/></label>
          <label className="block">Webhook URL (operator allowlist required)<input className={field} name="webhook_url" type="url" maxLength={2048}/></label><label className="block">Server-configured signing key reference<input className={field} name="key_id" maxLength={128}/></label>
          <label className="flex gap-2"><input type="checkbox" name="active" defaultChecked/>Allow company integration</label><button disabled={busy}>Save application configuration</button>
        </form>
      </section>
      <section className="border rounded-xl p-4 space-y-3"><h2 className="font-semibold">Suspension and reactivation</h2><p>User suspension ends identity sessions and OAuth grants. Company suspension affects company access without changing membership or other companies.</p>
        <form className="space-y-3" onSubmit={e => { e.preventDefault(); const f = new FormData(e.currentTarget); void act({ action: "status", kind: f.get("kind"), target: f.get("target"), active: f.get("active") === "true" }); }}>
          <label className="block">Target type<select name="kind" className={field}><option value="company">Company</option><option value="user">User</option></select></label><label className="block">Target ID<input name="target" className={field} required maxLength={256}/></label>
          <label className="block">New status<select name="active" className={field}><option value="false">Suspended</option><option value="true">Active</option></select></label><button disabled={busy}>Apply status change</button>
        </form>
      </section>
      <section className="border rounded-xl p-4 space-y-3"><h2 className="font-semibold">Event delivery</h2>{!data.deliveries.length && <p>No deliveries yet.</p>}<ul>{data.deliveries.map(d => <li key={d.state}>{d.state}: {d.count}</li>)}</ul><button disabled={busy} onClick={() => void act({ action: "drain" })}>Process due delivery batch</button><button disabled={busy} onClick={() => void load()} className="ml-4">Refresh status</button></section>
    </>}
  </main></AccountGate>;
}
