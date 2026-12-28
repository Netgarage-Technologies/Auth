"use client";

import { Suspense, useState, useEffect, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { authClient, sanitizeRedirectUrl } from "@netgarage/auth";
import { PasswordField } from "@/src/components/auth-shell";

function Signup() {
  const params = useSearchParams();
  const target = sanitizeRedirectUrl(
    params.get("redirect_url") || params.get("callbackUrl"),
    "/",
  );
  const { data: session } = authClient.useSession();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (session) window.location.replace(target);
  }, [session, target]);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    if (password !== confirmation) {
      setError("Passwords do not match");
      return;
    }
    setBusy(true);
    try {
      const result = await authClient.signUp.email({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
        callbackURL: target,
      });
      if (result.error)
        throw new Error(result.error.message || "Unable to create account");
      setPassword("");
      setConfirmation("");
      setSent(true);
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Unable to create account",
      );
    } finally {
      setBusy(false);
    }
  };
  return (
    <main>
      <form onSubmit={submit} className="identity">
        <div>
          <h1>Create account</h1>
          <p className="text-sm">One account for all your NetGarage apps.</p>
        </div>
        {error && (
          <p role="alert" className="text-sm text-rose-600">
            {error}
          </p>
        )}
        {sent ? (
          <p role="status">
            Check your inbox and verify your email to finish creating your
            account.
          </p>
        ) : (
          <>
            <label className="block text-sm">
              Name
              <input
                required
                maxLength={200}
                autoComplete="name"
                placeholder="Your full name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-2 w-full rounded-lg border bg-transparent p-3"
              />
            </label>
            <label className="block text-sm">
              Email
              <input
                required
                type="email"
                placeholder="you@example.com"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-2 w-full rounded-lg border bg-transparent p-3"
              />
            </label>
            <PasswordField creating value={password} onChange={setPassword} />
            <PasswordField
              label="Confirm password"
              creating
              value={confirmation}
              onChange={setConfirmation}
            />
            <button
              disabled={busy}
              className="w-full rounded-lg bg-violet-600 p-3 text-white disabled:opacity-50"
            >
              {busy ? "Creating account…" : "Create account"}
            </button>
          </>
        )}
        <p className="switch">
          Already have an account?{" "}
          <Link href={`/login?redirect_url=${encodeURIComponent(target)}`}>
            Sign in
          </Link>
        </p>
      </form>
    </main>
  );
}

export default function SignupPage() {
  return (
    <Suspense>
      <Signup />
    </Suspense>
  );
}
