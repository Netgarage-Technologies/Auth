"use client";

import { useSyncExternalStore, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff, Moon, Sun } from "lucide-react";
import { Logo } from "@netgarage/ui";

const entryRoutes = new Set([
  "/login",
  "/signup",
  "/recover",
  "/join",
  "/company-invitation",
  "/logout",
]);

let fallback = false;
function preference() {
  try {
    return localStorage.getItem("ng-theme") === "dark";
  } catch {
    return fallback;
  }
}
function subscribe(update: () => void) {
  window.addEventListener("storage", update);
  window.addEventListener("ng-theme", update);
  return () => {
    window.removeEventListener("storage", update);
    window.removeEventListener("ng-theme", update);
  };
}

export function AuthShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const entry = entryRoutes.has(path) || path.startsWith("/oauth/");
  const dark = useSyncExternalStore(subscribe, preference, () => false);
  function toggle() {
    fallback = !dark;
    try {
      localStorage.setItem("ng-theme", dark ? "light" : "dark");
    } catch {}
    window.dispatchEvent(new Event("ng-theme"));
  }

  return (
    <div
      className={`auth-shell ${entry ? "entry" : "console"}${dark ? " dark" : ""}`}
    >
      {entry && <div className="art" aria-hidden="true" />}
      <header className="masthead">
        <Link href="/" className="wordmark">
          <Logo size={30} />
          NetGarage
        </Link>
        <button
          type="button"
          className="appearance"
          aria-label={dark ? "Use light mode" : "Use dark mode"}
          onClick={toggle}
        >
          {dark ? <Sun size={20} /> : <Moon size={20} />}
        </button>
      </header>
      <div className="content">{children}</div>
    </div>
  );
}

export function PasswordField({
  label = "Password",
  creating,
  value,
  onChange,
  recovery,
}: {
  label?: string;
  creating?: boolean;
  value: string;
  onChange: (value: string) => void;
  recovery?: boolean;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div>
      <div className="field-title">
        <label htmlFor={label.replaceAll(" ", "-")}>{label}</label>
        {recovery && <Link href="/recover">Forgot password?</Link>}
      </div>
      <div className="password">
        <input
          id={label.replaceAll(" ", "-")}
          type={visible ? "text" : "password"}
          required
          minLength={creating ? 12 : undefined}
          autoComplete={creating ? "new-password" : "current-password"}
          placeholder={
            creating ? "At least 12 characters" : "Enter your password"
          }
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
        <button
          type="button"
          aria-label={`${visible ? "Hide" : "Show"} ${label.toLowerCase()}`}
          onClick={() => setVisible(!visible)}
        >
          {visible ? <EyeOff size={19} /> : <Eye size={19} />}
        </button>
      </div>
    </div>
  );
}
