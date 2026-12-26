"use client";

import { Suspense, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { authClient, sanitizeRedirectUrl } from "@netgarage/auth";
import { Logo } from "@netgarage/ui";
import { clearAuthToken } from "@netgarage/api-client";

function Login() {
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [backup, setBackup] = useState(false);
  const [mfa, setMfa] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const target = sanitizeRedirectUrl(
    params.get("redirect_url") || params.get("callbackUrl"),
    "/",
  );
  const { data: session } = authClient.useSession();
  useEffect(() => {
    if (session && !new URLSearchParams(window.location.search).has("add"))
      window.location.replace(target);
  }, [session, target]);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (mfa) {
        const result = backup
          ? await authClient.twoFactor.verifyBackupCode({ code })
          : await authClient.twoFactor.verifyTotp({ code });
        if (result.error) throw new Error(result.error.message);
      } else {
        const result = await authClient.signIn.email({ email, password });
        if (result.error) throw new Error(result.error.message);
        if (
          result.data &&
          "twoFactorRedirect" in result.data &&
          result.data.twoFactorRedirect
        ) {
          setMfa(true);
          return;
        }
      }
      clearAuthToken();
      localStorage.setItem("netgarage-auth-change", String(Date.now()));
      window.location.replace(target);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Unable to sign in");
    } finally {
      setBusy(false);
    }
  };
  const verifyEmail = async () => {
    setBusy(true);
    setError("");
    try {
      const result = await authClient.sendVerificationEmail({
        email,
        callbackURL: target,
      });
      if (result.error) throw new Error(result.error.message);
      setNotice("Check your inbox for your verification link.");
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to send verification email",
      );
    } finally {
      setBusy(false);
    }
  };
  return (
    <main className="min-h-screen grid place-items-center bg-[var(--canvas-subtle)] p-6">
      <form
        onSubmit={submit}
        className="w-full max-w-sm space-y-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-default)] p-8 shadow-xl"
      >
        <Logo size={32} />
        <h1 className="text-xl font-semibold">Sign in to NetGarage</h1>
        {error && (
          <p role="alert" className="text-sm text-rose-600">
            {error}
          </p>
        )}
        {notice && (
          <p role="status" className="text-sm">
            {notice}
          </p>
        )}
        {mfa ? (
          <label className="block text-sm">
            {backup ? "Recovery code" : "Authenticator code"}
            <input
              autoComplete="one-time-code"
              inputMode="numeric"
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="mt-2 w-full rounded-lg border p-3 bg-transparent"
            />
          </label>
        ) : (
          <>
            <label className="block text-sm">
              Email
              <input
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-2 w-full rounded-lg border p-3 bg-transparent"
              />
            </label>
            <label className="block text-sm">
              Password
              <input
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-2 w-full rounded-lg border p-3 bg-transparent"
              />
            </label>
          </>
        )}
        <button
          disabled={busy}
          className="w-full rounded-lg bg-violet-600 p-3 text-white disabled:opacity-50"
        >
          {busy ? "Please wait…" : mfa ? "Verify" : "Sign in"}
        </button>
        {mfa && (
          <button
            type="button"
            className="text-sm"
            onClick={() => {
              setBackup(!backup);
              setCode("");
            }}
          >
            {backup ? "Use authenticator" : "Use a recovery code"}
          </button>
        )}
        {!mfa && process.env.NEXT_PUBLIC_AUTH_PRODUCT_MODE !== "provider" && (
          <button
            type="button"
            disabled={busy || !email}
            className="w-full rounded-lg border p-3 text-sm"
            onClick={async () => {
              setBusy(true);
              setError("");
              try {
                const result = await authClient.signIn.sso({
                  email,
                  callbackURL: target,
                });
                if (result.error) throw new Error(result.error.message);
              } catch (error) {
                setError(
                  error instanceof Error ? error.message : "SSO sign in failed",
                );
              } finally {
                setBusy(false);
              }
            }}
          >
            Sign in with company SSO
          </button>
        )}
        {!mfa && (
          <button
            type="button"
            className="w-full rounded-lg border p-3"
            onClick={async () => {
              const r = await authClient.signIn.passkey();
              if (r.error) setError("Passkey sign-in failed");
              else window.location.replace(target);
            }}
          >
            Sign in with a passkey
          </button>
        )}
        {!mfa && (
          <div className="flex justify-between text-sm">
            <Link href="/recover">Forgot password?</Link>
            <button
              type="button"
              disabled={busy || !email}
              onClick={verifyEmail}
            >
              Verify email
            </button>
          </div>
        )}
        <Link
          className="block text-sm text-violet-600"
          href={`/signup?redirect_url=${encodeURIComponent(target)}`}
        >
          Create a NetGarage account
        </Link>
        {process.env.NEXT_PUBLIC_AUTH_PRODUCT_MODE !== "provider" && (
          <Link
            className="block text-sm"
            href={`/register?redirect_url=${encodeURIComponent(target)}`}
          >
            Create an ERP workspace
          </Link>
        )}
      </form>
    </main>
  );
}
export default function LoginPage() {
  return (
    <Suspense>
      <Login />
    </Suspense>
  );
}
