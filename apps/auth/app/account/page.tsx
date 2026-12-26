"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { authClient, SecurityPanel } from "@netgarage/auth";
import { AccountGate } from "@/src/components/account-gate";
type Info = {
  grants: { id: string; name: string; scopes: string[] }[];
  companies: { id: string; name: string; role: string; status: string }[];
  active?: string;
};
export default function Portal() {
  const { data } = authClient.useSession();
  const { data: keys } = authClient.useListPasskeys();
  const [info, setInfo] = useState<Info>();
  const [devices, setDevices] = useState<{ name: string; token: string }[]>([]);
  const [notice, setNotice] = useState("");
  async function refresh() {
    const res = await fetch("/api/account", { cache: "no-store" });
    if (!res.ok) throw Error("Unable to load connected apps.");
    setInfo(await res.json());
    const list = await authClient.multiSession.listDeviceSessions();
    setDevices(
      (list.data || []).map((d) => ({
        name: d.user.email,
        token: d.session.token,
      })),
    );
  }
  useEffect(() => {
    if (data)
      void Promise.resolve()
        .then(refresh)
        .catch(() => setNotice("Account details unavailable."));
  }, [data]);
  async function run(task: () => Promise<{ error?: unknown }>) {
    try {
      const r = await task();
      if (r.error) throw Error();
      await refresh();
      setNotice("Saved.");
    } catch {
      setNotice("Could not complete this change. Sign in again and retry.");
    }
  }
  const action = (action: string, id: string) =>
    run(async () => ({
      error: !(
        await fetch("/api/account", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action, id }),
        })
      ).ok,
    }));
  return (
    <AccountGate>
      <main className="mx-auto max-w-2xl space-y-7 p-6 [&_section]:space-y-3 [&_h2]:font-semibold [&_button]:rounded-lg [&_button]:border [&_button]:p-2 [&_button]:text-sm [&_a]:text-violet-600">
        <h1 className="text-2xl font-semibold">NetGarage Account</h1>
        <p role="status">{notice}</p>
        <section>
          <h2>Profile</h2>
          <p>{data?.user.email}</p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const name = String(new FormData(e.currentTarget).get("name"));
              void run(() => authClient.updateUser({ name }));
            }}
          >
            <label>
              Display name{" "}
              <input
                key={data?.user.name}
                name="name"
                defaultValue={data?.user.name}
                required
                maxLength={120}
                className="rounded-lg border p-2"
              />
            </label>{" "}
            <button>Save</button>
          </form>
        </section>
        <section>
          <h2>Accounts on this device</h2>
          {devices.map((d) => (
            <button
              key={d.name}
              onClick={() =>
                run(async () => {
                  const r = await authClient.multiSession.setActive({
                    sessionToken: d.token,
                  });
                  if (!r.error) location.reload();
                  return r;
                })
              }
            >
              {d.name}
            </button>
          ))}{" "}
          <Link href="/login?add=1">Add account</Link>
        </section>
        <section>
          <h2>Passkeys</h2>
          {keys?.map((k) => (
            <div key={k.id}>
              {k.name || "Passkey"}{" "}
              <button
                onClick={() =>
                  run(() => authClient.passkey.deletePasskey({ id: k.id }))
                }
              >
                Remove
              </button>
            </div>
          ))}
          <button
            onClick={() =>
              run(() =>
                authClient.passkey.addPasskey({ name: "NetGarage Account" }),
              )
            }
          >
            Add passkey
          </button>
        </section>
        <section>
          <h2>Organizations</h2>
          {info?.companies.map((c) => (
            <div key={c.id}>
              {c.name} · {c.role}{" "}
              <button
                disabled={c.status !== "active" || c.id === info.active}
                onClick={() => action("activate", c.id)}
              >
                {c.id === info.active ? "Active" : "Select"}
              </button>
            </div>
          ))}
          <Link href="/companies">Manage organizations and invitations</Link>
        </section>
        <section>
          <h2>Connected client apps</h2>
          {info?.grants.length === 0 && <p>No connected apps.</p>}
          {info?.grants.map((g) => (
            <div key={g.id}>
              {g.name} · {g.scopes.join(", ")}{" "}
              <button onClick={() => action("revoke", g.id)}>
                Revoke access
              </button>
            </div>
          ))}
        </section>
        <h2>Security and sessions</h2>
        <SecurityPanel />
        <Link href="/logout">Sign out</Link>
      </main>
    </AccountGate>
  );
}
