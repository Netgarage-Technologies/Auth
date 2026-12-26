"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { providerClient } from "@netgarage/auth/provider-client";
import { ClientBrand } from "./client-brand";
import { Logo } from "@netgarage/ui";

export function ProviderIdentityForm({ signup = false }: { signup?: boolean }) {
  const params = useSearchParams();
  const query = params.toString();
  const { data: session } = providerClient.useSession();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [mfa, setMfa] = useState(false);
  const [backup, setBackup] = useState(false);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const navigate = (data: unknown) => {
    if (
      data &&
      typeof data === "object" &&
      "url" in data &&
      typeof data.url === "string"
    ) {
      // This URL comes from the provider after validating the registered client.
      window.location.assign(data.url);
      return true;
    }
    return false;
  };
  const continueFlow = async () => {
    const result = await providerClient.oauth2.continue({
      oauth_query: query,
      selected: true,
    });
    if (result.error)
      throw new Error(
        result.error.message ||
          "Authorization expired. Please restart sign-in from the application.",
      );
    if (!navigate(result.data))
      throw new Error("Unable to continue authorization");
  };
  const perform = async (action: () => Promise<void>) => {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (error) {
      setError(error instanceof Error ? error.message : "Unable to sign in");
    } finally {
      setBusy(false);
    }
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    void perform(async () => {
      if (mfa) {
        const result = backup
          ? await providerClient.twoFactor.verifyBackupCode({ code })
          : await providerClient.twoFactor.verifyTotp({ code });
        if (result.error) throw new Error(result.error.message);
        if (!navigate(result.data)) await continueFlow();
      } else if (signup) {
        const result = await providerClient.signUp.email({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
          callbackURL: `/oauth/login?${query}`,
        });
        if (result.error) throw new Error(result.error.message);
        setPassword("");
        setSent(true);
      } else {
        const result = await providerClient.signIn.email({
          email: email.trim().toLowerCase(),
          password,
        });
        if (result.error) throw new Error(result.error.message);
        setPassword("");
        if (
          result.data &&
          "twoFactorRedirect" in result.data &&
          result.data.twoFactorRedirect
        ) {
          setMfa(true);
          return;
        }
        if (!navigate(result.data)) await continueFlow();
      }
    });
  };
  if (!params.get("sig") || !params.get("client_id"))
    return (
      <main className="p-8">
        Start Sign in with NetGarage from your application.
      </main>
    );
  return (
    <main className="min-h-screen grid place-items-center p-6 bg-[var(--canvas-subtle)]">
      <form
        onSubmit={submit}
        className="w-full max-w-sm rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-default)] p-8 space-y-5"
      >
        <Logo size={32} />
        <ClientBrand id={params.get("client_id") || ""} />
        <h1 className="text-xl font-semibold">
          {signup ? "Create your NetGarage account" : "Sign in"}
        </h1>
        <p className="text-sm">
          Sign in to continue to a connected application.
        </p>
        {error && (
          <p role="alert" className="text-sm text-rose-600">
            {error}
          </p>
        )}
        {sent ? (
          <p role="status">
            Check your inbox to verify your email. If the authorization expires,
            restart sign-in from the application.
          </p>
        ) : (
          <>
            {mfa ? (
              <>
                <label className="block text-sm">
                  {backup ? "Recovery code" : "Authenticator code"}
                  <input
                    required
                    autoComplete="one-time-code"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    className="mt-2 w-full border rounded-lg p-3 bg-transparent"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setBackup(!backup);
                    setCode("");
                  }}
                >
                  {backup ? "Use authenticator" : "Use recovery code"}
                </button>
              </>
            ) : (
              <>
                {signup && (
                  <label className="block text-sm">
                    Name
                    <input
                      required
                      maxLength={200}
                      autoComplete="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="mt-2 w-full border rounded-lg p-3 bg-transparent"
                    />
                  </label>
                )}
                <label className="block text-sm">
                  Email
                  <input
                    required
                    type="email"
                    autoComplete="username"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="mt-2 w-full border rounded-lg p-3 bg-transparent"
                  />
                </label>
                <label className="block text-sm">
                  Password
                  <input
                    required
                    type="password"
                    minLength={signup ? 12 : undefined}
                    autoComplete={signup ? "new-password" : "current-password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="mt-2 w-full border rounded-lg p-3 bg-transparent"
                  />
                </label>
              </>
            )}
            <button
              disabled={busy}
              className="w-full rounded-lg bg-violet-600 p-3 text-white disabled:opacity-50"
            >
              {busy
                ? "Please wait…"
                : mfa
                  ? "Verify"
                  : signup
                    ? "Create account"
                    : "Sign in"}
            </button>
          </>
        )}
        {session &&
          !mfa &&
          !params.get("prompt")?.split(" ").includes("login") && (
            <button
              type="button"
              disabled={busy}
              className="text-sm"
              onClick={() => perform(continueFlow)}
            >
              Continue as {session.user.email}
            </button>
          )}
        <Link
          className="block text-sm text-violet-600"
          href={`/oauth/${signup ? "login" : "signup"}?${query}`}
        >
          {signup ? "Sign in to an existing account" : "Create an account"}
        </Link>
        <Link className="block text-sm" href="/recover">
          Forgot password?
        </Link>
      </form>
    </main>
  );
}
