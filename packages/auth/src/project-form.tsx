"use client";
import { useState, type FormEvent } from "react";
import { createAuthClient } from "better-auth/react";
import { NetGarageSignIn } from "./sign-in-button";

export const projectAuthClient = createAuthClient({ basePath: "/api/auth" });
type Mode = "login" | "signup" | "recover" | "reset";

export function ProjectAuthForm({
  project,
  netgarageLogin = false,
  resetToken,
  returnTo = "/",
  loginPath = "/login",
}: {
  project: string;
  netgarageLogin?: boolean;
  resetToken?: string;
  returnTo?: string;
  loginPath?: string;
}) {
  const [mode, setMode] = useState<Mode>(resetToken ? "reset" : "login");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState("");
  const titles = {
    login: "Sign in",
    signup: "Create account",
    recover: "Reset your password",
    reset: "Choose a new password",
  };
  const local = (path: string) =>
    path.startsWith("/") && !path.startsWith("//") && !path.includes("\\")
      ? path
      : "/";
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const email = String(data.get("email") || "");
    const password = String(data.get("password") || "");
    setBusy(true);
    setMessage("");
    try {
      if (mode === "signup") {
        const r = await projectAuthClient.signUp.email({
          name: String(data.get("name")),
          email,
          password,
          callbackURL: local(loginPath),
        });
        if (r.error)
          throw Error("Unable to create an account with those details.");
        setMessage("Check your inbox to verify your email.");
      } else if (mode === "login") {
        const r = await projectAuthClient.signIn.email({ email, password });
        if (r.error)
          throw Error(
            r.error.code === "EMAIL_NOT_VERIFIED"
              ? "Verify your email before signing in."
              : "Unable to sign in.",
          );
        window.location.assign(local(returnTo));
      } else if (mode === "recover") {
        await projectAuthClient.requestPasswordReset({
          email,
          redirectTo: local(loginPath),
        });
        setMessage("If an account exists, you’ll receive a reset link.");
      } else {
        const r = await projectAuthClient.resetPassword({
          token: resetToken,
          newPassword: password,
        });
        if (r.error) throw Error("This reset link is unavailable.");
        setMode("login");
        setMessage("Password updated. Sign in again.");
      }
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Authentication unavailable.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section>
      <h1>
        {titles[mode]} · {project}
      </h1>
      <form
        key={mode}
        onSubmit={submit}
        style={{ display: "grid", gap: 12, maxWidth: 360 }}
      >
        {mode === "signup" && (
          <label>
            Name <input required name="name" autoComplete="name" />
          </label>
        )}
        {mode !== "reset" && (
          <label>
            Email{" "}
            <input
              required
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>
        )}
        {mode !== "recover" && (
          <label>
            Password{" "}
            <input
              required
              name="password"
              type="password"
              minLength={mode === "login" ? undefined : 12}
              autoComplete={
                mode === "login" ? "current-password" : "new-password"
              }
            />
          </label>
        )}
        <button disabled={busy}>
          {mode === "recover" ? "Send reset link" : titles[mode]}
        </button>
        {mode === "login" && (
          <button
            type="button"
            disabled={busy || !email}
            onClick={async () => {
              setBusy(true);
              try {
                await projectAuthClient.sendVerificationEmail({
                  email,
                  callbackURL: local(loginPath),
                });
                setMessage("If verification is pending, check your inbox.");
              } catch {
                setMessage("Unable to send a verification email right now.");
              } finally {
                setBusy(false);
              }
            }}
          >
            Resend verification email
          </button>
        )}
      </form>
      {message && <p role="status">{message}</p>}
      {mode === "login" && netgarageLogin && (
        <NetGarageSignIn
          disabled={busy}
          onSignIn={async () => {
            setBusy(true);
            try {
              const result = await projectAuthClient.signIn.social({
                provider: "netgarage",
                callbackURL: local(returnTo),
                errorCallbackURL: local(loginPath),
              });
              if (result.error)
                setMessage(
                  "NetGarage sign-in is unavailable or could not be completed.",
                );
            } catch {
              setMessage("NetGarage sign-in is unavailable.");
            } finally {
              setBusy(false);
            }
          }}
        />
      )}
      {mode === "login" ? (
        <p>
          <button
            type="button"
            onClick={() => {
              setMessage("");
              setMode("signup");
            }}
          >
            Create account
          </button>{" "}
          <button
            type="button"
            onClick={() => {
              setMessage("");
              setMode("recover");
            }}
          >
            Forgot password?
          </button>
        </p>
      ) : (
        <p>
          <button
            type="button"
            onClick={() => {
              setMessage("");
              setMode("login");
            }}
          >
            Back to sign in
          </button>
        </p>
      )}
    </section>
  );
}
