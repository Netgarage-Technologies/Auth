"use client";
import {
  useCallback,
  useEffect,
  useState,
  useRef,
  type FormEvent,
} from "react";
import Link from "next/link";
import { AccountGate } from "./account-gate";
import { authClient } from "@netgarage/auth/client";

type Company = {
  id: string;
  name: string;
  role: string;
  status: string;
  version: string;
};
type Details = {
  customRoles?: string[];
  company: Company;
  members: { user_id: string; name: string; role: string; active: boolean }[];
  invitations: {
    id: string;
    email: string;
    role: string;
    expires_at: string;
  }[];
  applications: {
    client_id: string;
    name: string;
    active: boolean;
    enabled: boolean;
  }[];
};
export async function companyRequest(path: string, body?: object) {
  const result = await fetch(path, {
    method: body ? "POST" : "GET",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  const data = await result.json();
  if (!result.ok)
    throw new Error(
      result.status === 404
        ? "Company or feature unavailable. Check your access or ask an administrator."
        : data.error || "Unable to complete this request",
    );
  return data;
}
const field = "block w-full rounded-lg border bg-transparent p-3 mt-1";
export function CompanyConsole({
  fromCodeMap,
  creationEnabled,
}: {
  fromCodeMap: boolean;
  creationEnabled: boolean;
}) {
  const { data: session } = authClient.useSession();
  const generation = useRef(0);
  const [companies, setCompanies] = useState<Company[]>([]),
    [selected, setSelected] = useState("");
  const [details, setDetails] = useState<Details>(),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(true),
    [busy, setBusy] = useState(false);
  const [name, setName] = useState(""),
    [email, setEmail] = useState(""),
    [role, setRole] = useState("member");
  const [createdName, setCreatedName] = useState("");
  const load = useCallback(async () => {
    const ticket = ++generation.current;
    try {
      const [list, detail] = await Promise.all([
        companyRequest("/api/companies/v1"),
        selected
          ? companyRequest(`/api/companies/v1/${selected}`)
          : Promise.resolve(undefined),
      ]);
      if (ticket !== generation.current) return;
      setCompanies(list.companies);
      setDetails(detail);
    } catch (e) {
      if (ticket === generation.current) {
        setDetails(undefined);
        setError((e as Error).message);
      }
    } finally {
      if (ticket === generation.current) setLoading(false);
    }
  }, [selected]);
  useEffect(() => {
    if (fromCodeMap || !session?.user.id) return;
    const counter = generation;
    const ticket = ++counter.current;
    void Promise.all([
      companyRequest("/api/companies/v1"),
      selected
        ? companyRequest(`/api/companies/v1/${selected}`)
        : Promise.resolve(undefined),
    ])
      .then(([list, detail]) => {
        if (ticket === counter.current) {
          setCompanies(list.companies);
          setDetails(detail);
          setLoading(false);
        }
      })
      .catch((e) => {
        if (ticket === counter.current) {
          setDetails(undefined);
          setError((e as Error).message);
          setLoading(false);
        }
      });
    return () => {
      counter.current++;
    };
  }, [fromCodeMap, selected, session?.user.id]);
  async function act(action: string, body: object = {}) {
    setBusy(true);
    setError("");
    try {
      await companyRequest(`/api/companies/v1/${selected}/${action}`, body);
      if (action === "leave") {
        setSelected("");
        setDetails(undefined);
      } else await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function create(event: FormEvent) {
    event.preventDefault();
    if (busy || !session) return;
    const companyName = name.trim();
    if (!companyName) {
      setError("Enter an organization name.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const value = await companyRequest("/api/companies/v1", { name: companyName });
      setName("");
      if (fromCodeMap) {
        setCreatedName(companyName);
      } else {
        setLoading(true);
        setSelected(value.id);
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const createForm = (
    <form onSubmit={create} className="rounded-xl border p-4 space-y-3">
      {!fromCodeMap && <h2 className="font-semibold">Create a company</h2>}
      <p className="text-sm">Verified users may create up to three {fromCodeMap ? "organizations" : "companies"}.</p>
      <label className="block">
        {fromCodeMap ? "Organization name" : "Company name"}
        <input
          required
          maxLength={120}
          className={field}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      <button disabled={busy} className="rounded bg-violet-600 p-3 text-white">
        {fromCodeMap ? "Create organization" : "Create company"}
      </button>
    </form>
  );
  if (fromCodeMap) {
    return (
      <AccountGate>
        <main className="mx-auto max-w-lg p-5 sm:p-10 space-y-6">
          <a className="text-violet-600" href="https://codemap.netgarage.in/?view=dashboard&page=settings">Return to CodeMap</a>
          <h1 className="text-2xl font-semibold">Create a NetGarage organization</h1>
          {!creationEnabled ? (
            <p role="alert">Organization creation is currently unavailable.</p>
          ) : createdName ? (
            <>
              <p role="status"><strong>{createdName}</strong> was created. You’re the owner.</p>
              <Link className="text-violet-600" href="/companies">Manage organizations and memberships</Link>
            </>
          ) : (
            <>
              <p>Your organization will be available to connected NetGarage apps.</p>
              <div className="space-y-1">
                <p className="break-all">Signed in as <strong>{session?.user.email}</strong></p>
                <Link className="text-violet-600" href="/login?add=1&redirect_url=%2Fcompanies%3Ffrom%3Dcodemap">Use a different NetGarage account</Link>
              </div>
              {error && <p role="alert" className="rounded-lg border border-rose-500 p-3">{error}</p>}
              {createForm}
            </>
          )}
        </main>
      </AccountGate>
    );
  }
  const owner = details?.company.role === "owner",
    manager = owner || details?.company.role === "admin";
  return (
    <AccountGate>
      <main className="mx-auto max-w-3xl p-5 sm:p-10 space-y-6">
        <Link href="/" className="text-violet-600">
          Back to account
        </Link>
        <h1 className="text-2xl font-semibold">Companies</h1>
        <p>
          Manage company identity and membership. Connected products manage
          their own permissions.
        </p>
        {error && (
          <p role="alert" className="rounded-lg border border-rose-500 p-3">
            {error}
          </p>
        )}
        {loading && <p role="status">Loading companies…</p>}
        <button
          disabled={busy || loading}
          onClick={() => {
            setLoading(true);
            setError("");
            void load();
          }}
        >
          Refresh
        </button>
        <label className="block">
          Company
          <select
            className={field}
            disabled={busy || loading}
            value={selected}
            onChange={(e) => {
              setLoading(true);
              setError("");
              setSelected(e.target.value);
              setDetails(undefined);
            }}
          >
            <option value="">Choose a company</option>
            {companies.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} · {c.role} · {c.status}
              </option>
            ))}
          </select>
        </label>
        {!loading && !companies.length && !error && (
          <p>
            You do not belong to a company yet. Create one or accept an
            invitation.
          </p>
        )}
        {createForm}
        {details && !loading && (
          <>
            <section className="rounded-xl border p-4 space-y-3">
              <h2 className="text-xl font-semibold">{details.company.name}</h2>
              <p>
                {details.company.status} · version {details.company.version} ·
                Your role: {details.company.role}
              </p>
              {manager && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const input = new FormData(e.currentTarget);
                    void act("profile", { name: input.get("name") });
                  }}
                >
                  <label>
                    Company name
                    <input
                      name="name"
                      defaultValue={details.company.name}
                      required
                      maxLength={120}
                      className={field}
                    />
                  </label>
                  <button disabled={busy} className="p-3">
                    Save details
                  </button>
                </form>
              )}
              <button
                disabled={busy}
                className="text-rose-600"
                onClick={() => void act("leave")}
              >
                Leave company
              </button>
              <p className="text-sm">
                The last owner must transfer ownership before leaving.
              </p>
            </section>
            <section className="rounded-xl border p-4 space-y-4">
              <h2 className="font-semibold">Members</h2>
              <ul className="space-y-4">
                {details.members.map((m) => (
                  <li
                    key={m.user_id}
                    className="flex flex-wrap items-center gap-3 border-b pb-3"
                  >
                    <span className="grow break-all">
                      {m.name} · {m.role}
                      {!m.active && " · account suspended"}
                    </span>
                    {manager &&
                      m.user_id !== session?.user.id &&
                      (owner || m.role === "member") && (
                        <>
                          {owner && (
                            <label>
                              Role
                              <select
                                aria-label={`Role for ${m.name}`}
                                value={m.role}
                                disabled={busy}
                                className="border rounded p-2 bg-transparent"
                                onChange={(e) =>
                                  void act("role", {
                                    user_id: m.user_id,
                                    role: e.target.value,
                                  })
                                }
                              >
                                <option value="owner">Owner</option>
                                <option value="admin">Admin</option>
                                <option value="member">Member</option>
                                {details.customRoles?.map((r) => (
                                  <option key={r}>{r}</option>
                                ))}
                              </select>
                            </label>
                          )}
                          <button
                            disabled={busy}
                            onClick={() =>
                              void act("remove", { user_id: m.user_id })
                            }
                          >
                            Remove
                          </button>
                        </>
                      )}
                  </li>
                ))}
              </ul>
              {owner && (
                <form
                  className="space-y-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const form = new FormData(e.currentTarget);
                    void act("create-role", {
                      name: form.get("name"),
                      apps: form.getAll("apps"),
                    });
                  }}
                >
                  <h3 className="font-semibold">Custom role</h3>
                  <label>
                    Role name
                    <input
                      name="name"
                      required
                      pattern="[a-z][a-z0-9_-]+"
                      maxLength={40}
                      className={field}
                    />
                  </label>
                  <fieldset>
                    <legend>Product permissions</legend>
                    {["erp", "codemap", "billing", "webhooks"].map((a) => (
                      <label key={a} className="mr-3">
                        <input name="apps" type="checkbox" value={a} /> {a}
                      </label>
                    ))}
                  </fieldset>
                  <button disabled={busy}>Create role</button>
                </form>
              )}
              {owner && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void act("transfer", {
                      user_id: new FormData(e.currentTarget).get("user_id"),
                    });
                  }}
                  className="space-y-3"
                >
                  <h3 className="font-semibold">Transfer ownership</h3>
                  <p className="text-sm">
                    The selected member becomes an owner and your role becomes
                    admin.
                  </p>
                  <label>
                    New owner
                    <select required name="user_id" className={field}>
                      <option value="">Choose a member</option>
                      {details.members
                        .filter(
                          (m) => m.user_id !== session?.user.id && m.active,
                        )
                        .map((m) => (
                          <option key={m.user_id} value={m.user_id}>
                            {m.name}
                          </option>
                        ))}
                    </select>
                  </label>
                  <button disabled={busy}>
                    Transfer ownership to selected member
                  </button>
                </form>
              )}
            </section>
            {manager && (
              <section className="rounded-xl border p-4 space-y-4">
                <h2 className="font-semibold">Invitations</h2>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void act("invite", { email, role });
                  }}
                  className="space-y-3"
                >
                  <label>
                    Email
                    <input
                      type="email"
                      required
                      maxLength={254}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className={field}
                    />
                  </label>
                  <label>
                    Company role
                    <select
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      className={field}
                    >
                      <option value="member">Member</option>
                      {owner && <option value="admin">Admin</option>}
                    </select>
                  </label>
                  <button disabled={busy}>Send invitation</button>
                </form>
                {!details.invitations.length && <p>No pending invitations.</p>}
                <ul className="space-y-3">
                  {details.invitations.map((i) => (
                    <li key={i.id} className="flex flex-wrap gap-3">
                      <span className="grow break-all">
                        {i.email} · {i.role} · expires{" "}
                        {new Date(i.expires_at).toLocaleString()}
                      </span>
                      {(owner || i.role === "member") && (
                        <>
                          <button
                            disabled={busy}
                            onClick={() =>
                              void act("invite", {
                                email: i.email,
                                role: i.role,
                              })
                            }
                          >
                            Resend
                          </button>
                          <button
                            disabled={busy}
                            onClick={() =>
                              void act("cancel-invitation", {
                                invitation_id: i.id,
                              })
                            }
                          >
                            Cancel
                          </button>
                        </>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            )}
            <section className="rounded-xl border p-4 space-y-3">
              <h2 className="font-semibold">Enabled applications</h2>
              <p className="text-sm">
                Enabling an application permits consented company lookups. It
                does not grant application-specific roles or repository access.
              </p>
              {!details.applications.length && (
                <p>No applications approved by the platform operator yet.</p>
              )}
              {details.applications.map((a) => (
                <label key={a.client_id} className="flex gap-3">
                  <input
                    type="checkbox"
                    disabled={!owner || busy || (!a.active && !a.enabled)}
                    checked={a.enabled}
                    onChange={(e) =>
                      void act("application", {
                        client_id: a.client_id,
                        enabled: e.target.checked,
                      })
                    }
                  />
                  {a.name}
                  {!a.active && " (unavailable)"}
                </label>
              ))}
            </section>
          </>
        )}
      </main>
    </AccountGate>
  );
}
