"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { providerClient } from "@netgarage/auth/provider-client";
import { AccountGate } from "@/src/components/account-gate";

export default function ApplicationsPage() {
  const [name, setName] = useState("");
  const [redirect, setRedirect] = useState("");
  const [offline, setOffline] = useState(false);
  const [companies, setCompanies] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [credentials, setCredentials] = useState<{
    id: string;
    secret?: string;
  } | null>(null);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    setCredentials(null);
    try {
      const result = await providerClient.oauth2.createClient({
        client_name: name.trim(),
        redirect_uris: [redirect.trim()],
        scope: `openid profile email${companies ? " organizations:read" : ""}${offline ? " offline_access" : ""}`,
        grant_types: offline
          ? ["authorization_code", "refresh_token"]
          : ["authorization_code"],
        response_types: ["code"],
        token_endpoint_auth_method: "client_secret_basic",
        application_type: "web",
      });
      if (result.error)
        throw new Error(
          result.error.message || "Provider operator access required",
        );
      if (!result.data?.client_id)
        throw new Error("Unable to register application");
      setCredentials({
        id: result.data.client_id,
        secret: result.data.client_secret,
      });
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to register application",
      );
    } finally {
      setBusy(false);
    }
  };
  return (
    <AccountGate>
      <main className="mx-auto max-w-xl p-8 space-y-6">
        <Link className="text-sm text-violet-600" href="/dashboard">
          Back to dashboard
        </Link>
        <h1 className="text-xl font-semibold">
          Register a connected application
        </h1>
        <p className="text-sm">
          Only approved NetGarage identity operators can register applications.
          Each registration uses an exact callback URL, user consent and
          authorization code flow with PKCE.
        </p>
        <form onSubmit={submit} className="space-y-4">
          <label className="block text-sm">
            Application name
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="block w-full mt-2 rounded-lg border bg-transparent p-3"
            />
          </label>
          <label className="block text-sm">
            Callback URL
            <input
              required
              type="url"
              placeholder="https://app.example.com/api/auth/callback/netgarage"
              value={redirect}
              onChange={(e) => setRedirect(e.target.value)}
              className="block w-full mt-2 rounded-lg border bg-transparent p-3"
            />
          </label>
          <label className="block text-sm">
            <input
              type="checkbox"
              checked={companies}
              onChange={(e) => setCompanies(e.target.checked)}
            />{" "}
            Request consented company membership scope (requires company feature
            and operator approval)
          </label>
          <label className="block text-sm">
            <input
              type="checkbox"
              checked={offline}
              onChange={(e) => setOffline(e.target.checked)}
            />{" "}
            Allow offline access with rotating refresh tokens
          </label>
          {error && (
            <p role="alert" className="text-sm text-rose-600">
              {error}
            </p>
          )}
          <button
            disabled={busy}
            className="rounded-lg bg-violet-600 p-3 text-white disabled:opacity-50"
          >
            {busy ? "Registering…" : "Register application"}
          </button>
        </form>
        {credentials && (
          <section className="rounded-xl border p-5 space-y-3 text-sm">
            <h2 className="font-semibold">Save these credentials</h2>
            <p>
              The secret is shown once. Store it in the application&apos;s
              server environment settings.
            </p>
            <p>Client ID</p>
            <code className="block break-all select-all">{credentials.id}</code>
            {credentials.secret && (
              <>
                <p>Client secret</p>
                <code className="block break-all select-all">
                  {credentials.secret}
                </code>
              </>
            )}
            <button onClick={() => setCredentials(null)}>
              I have saved the credentials
            </button>
          </section>
        )}
      </main>
    </AccountGate>
  );
}
