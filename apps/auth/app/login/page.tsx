"use client";

import { Suspense, useEffect, useState, type FormEvent } from "react";
import { ArrowRight, Fingerprint } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { authClient, sanitizeRedirectUrl } from "@netgarage/auth";
import { PasswordField } from "@/src/components/auth-shell";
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
    <main>
      <form onSubmit={submit} className="identity">
        <div>
          <h1>{mfa ? "Verify your identity" : "Welcome back"}</h1>
          <p>
            {mfa
              ? backup
                ? "Enter a saved recovery code."
                : "Enter the code from your authenticator app."
              : "Sign in to your NetGarage account."}
          </p>
        </div>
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
              inputMode={backup ? "text" : "numeric"}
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
                placeholder="you@example.com"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-2 w-full rounded-lg border p-3 bg-transparent"
              />
            </label>
            <PasswordField recovery value={password} onChange={setPassword} />
          </>
        )}
        <button
          disabled={busy}
          className="w-full rounded-lg bg-violet-600 p-3 text-white disabled:opacity-50"
        >
          {busy ? "Please wait…" : mfa ? "Verify" : "Sign in"}{" "}
          <ArrowRight size={19} />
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
        {!mfa && <div className="divider">or</div>}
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
            <Fingerprint size={21} /> Sign in with a passkey
          </button>
        )}
        {!mfa && (error || notice) && (
          <div className="text-center text-sm">
            <button
              type="button"
              disabled={busy || !email}
              onClick={verifyEmail}
            >
              Resend verification email
            </button>
          </div>
        )}
        {!mfa && (
          <p className="switch">
            New to NetGarage?{" "}
            <Link
              className="text-sm"
              href={`/signup?redirect_url=${encodeURIComponent(target)}`}
            >
              Create account
            </Link>
          </p>
        )}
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
