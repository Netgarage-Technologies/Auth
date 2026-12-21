"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { authClient, useAuth, AuthProvider } from "@netgarage/auth";

export default function SSOSettingsPage() {
  return <AuthProvider requireAuth><SSOSettings /></AuthProvider>;
}

function SSOSettings() {
  const { isSuperAdmin, isInitializing } = useAuth();
  const [providerId, setProviderId] = useState("");
  const [organizationId, setOrganizationId] = useState("");
  const [domain, setDomain] = useState("");
  const [issuer, setIssuer] = useState("");
  const [protocol, setProtocol] = useState("oidc");
  const [configuration, setConfiguration] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const register = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true); setMessage("");
    try {
      const config: unknown = JSON.parse(configuration);
      if (!config || typeof config !== "object" || Array.isArray(config)) throw new Error("Enter a valid provider configuration object");
      const result = await authClient.sso.register({
        providerId, organizationId, domain, issuer,
        ...(protocol === "oidc" ? { oidcConfig: config } : { samlConfig: config }),
      });
      if (result.error) throw new Error(result.error.message);
      setConfiguration("");
      const data = result.data as { domainVerificationToken?: string; redirectURI?: string };
      setMessage(`Connection registered. ${data.domainVerificationToken ? `DNS verification token — ${data.domainVerificationToken}` : "Verify domain ownership before signing in."}${data.redirectURI ? ` Callback URL — ${data.redirectURI}` : ""}`);
    } catch (error) { setMessage(error instanceof Error ? error.message : "Unable to register SSO connection"); }
    finally { setBusy(false); }
  };
  if (isInitializing) return <main className="p-8">Loading…</main>;
  if (!isSuperAdmin) return <main className="p-8">Platform administrator access required. <Link href="/">Back to account</Link></main>;
  return <main className="mx-auto max-w-xl p-6 space-y-6">
    <Link href="/" className="text-sm text-violet-600">Back to account</Link>
    <h1 className="text-xl font-semibold">Customer SSO connections</h1>
    <p className="text-sm">Connect an identity provider to an existing NetGarage workspace. Employees must already have a workspace account. Verify the domain before testing sign-in.</p>
    <form onSubmit={register} className="space-y-4">
      <label className="block text-sm">Connection ID<input required value={providerId} onChange={e => setProviderId(e.target.value)} className="mt-2 w-full border rounded-lg p-3 bg-transparent" /></label>
      <label className="block text-sm">Workspace UUID<input required value={organizationId} onChange={e => setOrganizationId(e.target.value)} className="mt-2 w-full border rounded-lg p-3 bg-transparent" /></label>
      <label className="block text-sm">Email domain<input required placeholder="company.com" value={domain} onChange={e => setDomain(e.target.value)} className="mt-2 w-full border rounded-lg p-3 bg-transparent" /></label>
      <label className="block text-sm">Provider issuer URL<input type="url" required value={issuer} onChange={e => setIssuer(e.target.value)} className="mt-2 w-full border rounded-lg p-3 bg-transparent" /></label>
      <label className="block text-sm">Protocol<select value={protocol} onChange={e => setProtocol(e.target.value)} className="mt-2 w-full border rounded-lg p-3 bg-transparent"><option value="oidc">OpenID Connect</option><option value="saml">SAML 2.0</option></select></label>
      <label className="block text-sm">Provider configuration (JSON)<textarea required rows={7} value={configuration} onChange={e => setConfiguration(e.target.value)} placeholder={protocol === "oidc" ? '{"clientId":"…","clientSecret":"…","pkce":true}' : '{"entryPoint":"…","cert":"…","callbackUrl":"…","audience":"…"}'} className="mt-2 w-full border rounded-lg p-3 bg-transparent font-mono" /></label>
      <a href="https://better-auth.com/docs/plugins/sso" target="_blank" rel="noreferrer" className="block text-sm text-violet-600">Provider configuration and DNS instructions</a>
      <button disabled={busy} className="rounded-lg bg-violet-600 p-3 text-white disabled:opacity-50">Register connection</button>
    </form>
    <button disabled={busy || !providerId} className="rounded-lg border p-3 text-sm" onClick={async () => {
      setBusy(true);
      try {
        const result = await authClient.sso.verifyDomain({ providerId });
        if (result.error) throw new Error(result.error.message);
        setMessage("Domain ownership verified. Employees can test company SSO from the sign-in page.");
      } catch (error) { setMessage(error instanceof Error ? error.message : "Domain verification failed"); }
      finally { setBusy(false); }
    }}>Verify DNS ownership</button>
    {message && <p role="status" className="text-sm break-words whitespace-pre-wrap">{message}</p>}
  </main>;
}
