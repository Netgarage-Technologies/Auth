"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { providerClient } from "@netgarage/auth/provider-client";
import { ClientBrand } from "@/src/components/client-brand";
import { AccountGate } from "@/src/components/account-gate";

function Consent() {
  const params = useSearchParams();
  const clientId = params.get("client_id") || "";
  const [clientName, setClientName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    void providerClient.oauth2
      .publicClient({ query: { client_id: clientId } })
      .then((result) => {
        if (!active) return;
        if (result.error)
          setError(
            "Unable to load the application. Restart sign-in from the application.",
          );
        else setClientName(result.data?.client_name || clientId);
      })
      .catch(() => {
        if (active) setError("Unable to load the application");
      });
    return () => {
      active = false;
    };
  }, [clientId]);
  const decide = async (accept: boolean) => {
    setBusy(true);
    setError("");
    try {
      const result = await providerClient.oauth2.consent({
        accept,
        oauth_query: params.toString(),
      });
      if (result.error) throw new Error(result.error.message);
      if (!result.data?.url)
        throw new Error("Unable to continue authorization");
      window.location.assign(result.data.url);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Unable to authorize");
    } finally {
      setBusy(false);
    }
  };
  const claims = params.get("claims");
  return (
    <AccountGate>
      <main className="mx-auto max-w-md p-8 space-y-5">
        <ClientBrand id={clientId} />
        <h1 className="text-xl font-semibold">
          Continue to {clientName || "application"}?
        </h1>
        <p>This application is requesting access to:</p>
        <ul className="list-disc pl-5">
          {(params.get("scope") || "")
            .split(" ")
            .filter(Boolean)
            .map((scope) => (
              <li key={scope}>
                {(
                  {
                    openid: "Your account identifier",
                    profile: "Your name and profile",
                    email: "Your email address and verification status",
                    offline_access: "Stay connected after you leave",
                    "organizations:read":
                      "Read your memberships in organizations that enable this app",
                    "companies:read":
                      "Your current company memberships for companies that enable this application",
                  } as Record<string, string>
                )[scope] || scope}
              </li>
            ))}
        </ul>
        {claims && (
          <div className="text-sm">
            <p>Additional requested claims:</p>
            <pre className="whitespace-pre-wrap break-all">{claims}</pre>
          </div>
        )}
        <p className="text-sm">
          This does not grant access to your ERP workspace.
        </p>
        {error && (
          <p role="alert" className="text-sm text-rose-600">
            {error}
          </p>
        )}
        <div className="flex gap-4">
          <button
            disabled={busy || !clientName}
            onClick={() => decide(true)}
            className="rounded-lg bg-violet-600 p-3 text-white disabled:opacity-50"
          >
            Allow
          </button>
          <button disabled={busy} onClick={() => decide(false)}>
            Deny
          </button>
        </div>
      </main>
    </AccountGate>
  );
}
export default function ConsentPage() {
  return (
    <Suspense>
      <Consent />
    </Suspense>
  );
}
