"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowUpRight,
  Boxes,
  Building2,
  Fingerprint,
  KeyRound,
  LayoutGrid,
  Monitor,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Users,
} from "lucide-react";
import { AccountGate } from "@/src/components/account-gate";
import { companyRequest } from "@/src/components/company-console";
import { authClient } from "@netgarage/auth/client";

const tabs = {
  overview: ["Overview", LayoutGrid],
  internal: ["NetGarage apps", Boxes],
  projects: ["Client projects", Fingerprint],
  external: ["OAuth clients", KeyRound],
  users: ["Users", Users],
  sessions: ["Sessions", Monitor],
  companies: ["Companies", Building2],
  audit: ["Audit log", Activity],
} as const;
type View = keyof typeof tabs;
type Project = {
  slug: string;
  name: string;
  origin: string;
  enabled: boolean;
  netgarage_login: boolean;
};
type EventRow = {
  action: string;
  created_at: string;
  target: string;
  actor: string;
};
type Summary = {
  trend: { day: string; total: number }[];
  users: number;
  sessions: number;
  internal: number;
  external: number;
  companies: number;
  enabled: boolean;
  projects: Project[];
  events: EventRow[];
};
type Row = EventRow & {
  id: string;
  name: string;
  email: string;
  active: boolean;
  verified: boolean;
  sessions: number;
  expires: string;
  device: string;
  status: string;
  members: number;
  disabled: boolean;
  redirect: string[];
  scopes: string[];
  product: string;
  identity_only: boolean;
  consent_skipped: boolean;
};
const api = "/api/company-operators/v1";
const date = (value: string) =>
  new Date(value).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });

function useRecords<T>(
  url: string,
  revision: number,
): { data?: T; error?: string } {
  const [result, set] = useState<{ key: string; data?: T; error?: string }>();
  const key = revision + url;
  useEffect(() => {
    let current = true;
    if (url)
      void companyRequest(url)
        .then((data) => {
          if (current) set({ key, data });
        })
        .catch((error) => {
          if (current) set({ key, error: error.message });
        });
    return () => {
      current = false;
    };
  }, [key, url]);
  return result?.key === key ? result : {};
}

function Events({ rows }: { rows: EventRow[] }) {
  return rows.length ? (
    rows.map((row, index) => (
      <div className="record" key={index}>
        <Activity size={18} aria-hidden />
        <div>
          <strong>{row.action}</strong>
          <p>
            By {row.actor} · {row.target}
          </p>
        </div>
        <time dateTime={row.created_at}>{date(row.created_at)}</time>
      </div>
    ))
  ) : (
    <p>No activity to show.</p>
  );
}

function Trend({ days }: { days: Summary["trend"] }) {
  const max = Math.max(1, ...days.map((day) => day.total));
  return (
    <div className="panel">
      <div className="line">
        <h2>New NetGarage sessions</h2>
        <span>Last 14 days · UTC</span>
      </div>
      <div className="trend">
        {days.map(({ day, total }) => (
          <div key={day} title={day + " · " + total + " sessions"}>
            <span>{total}</span>
            <div
              style={{
                height: Math.max(2, (90 * total) / max),
                opacity: total ? 1 : 0.2,
              }}
            />
            <time dateTime={day}>{day.slice(-2)}</time>
          </div>
        ))}
      </div>
    </div>
  );
}

function Dashboard() {
  const { data: session } = authClient.useSession();
  const [view, setView] = useState<View>("overview");
  const [project, setProject] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const [revision, refresh] = useState(0);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { data: summary, error: blocked } = useRecords<Summary>(
    api + "?view=overview",
    revision,
  );
  const scoped = view === "users" || view === "sessions";
  const list = view !== "overview" && view !== "projects";
  const params = new URLSearchParams({ view, page: String(page), q: query });
  if (scoped && project) params.set("project", project);
  const { data: results, error: failure } = useRecords<{
    rows: Row[];
    more: boolean;
  }>(list && summary ? api + "?" + params : "", revision);
  const selected = summary?.projects.find((item) => item.slug === project);
  function open(next: View, slug = "") {
    setView(next);
    setPage(0);
    setProject(slug);
    setQuery("");
    setNotice("");
    setError("");
  }
  async function apply(body: object, prompt: string) {
    if (!window.confirm(prompt)) return;
    setBusy(true);
    setNotice("");
    setError("");
    try {
      await companyRequest(api, body);
      refresh((n) => n + 1);
      setNotice("Changes saved.");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  if (blocked)
    return (
      <main className="mx-auto space-y-5">
        <Link href="/">Back to account</Link>
        <h1>Dashboard unavailable</h1>
        <p role="alert">{blocked}</p>
        <button onClick={() => refresh((n) => n + 1)}>Retry</button>
      </main>
    );
  if (!summary)
    return (
      <main className="mx-auto" role="status">
        Loading dashboard…
      </main>
    );
  const directory = project
    ? selected?.name + " (" + project + ")"
    : "NetGarage";
  const totals = {
    users: summary.users,
    sessions: summary.sessions,
    internal: summary.internal,
    projects: summary.projects.length,
    companies: summary.companies,
    external: summary.external,
  };
  return (
    <main className="dashboard">
      <nav aria-label="Administration">
        {(Object.keys(tabs) as View[]).map((id) => {
          const [label, Icon] = tabs[id];
          return (
            <button
              key={id}
              disabled={busy}
              aria-current={view === id ? "page" : undefined}
              onClick={() =>
                open(
                  id,
                  scoped && (id === "users" || id === "sessions")
                    ? project
                    : "",
                )
              }
            >
              <Icon size={18} />
              {label}
            </button>
          );
        })}
        <Link href="/company-operators">
          <SlidersHorizontal size={18} />
          Integrations
        </Link>
        <Link href="/account">
          <ShieldCheck size={18} />
          My account
        </Link>
      </nav>
      <div className="workspace">
        <div className="tools">
          <div>
            <small>Administration</small>
            <h1>{tabs[view][0]}</h1>
          </div>
          <button
            disabled={busy}
            aria-label="Refresh dashboard"
            onClick={() => refresh((n) => n + 1)}
          >
            <RefreshCw size={17} />
          </button>
          {view === "projects"
            ? summary.enabled && (
                <Link href="/projects">
                  <Plus size={18} />
                  Manage projects
                </Link>
              )
            : ["overview", "external", "internal"].includes(view) && (
                <Link href="/applications">
                  <Plus size={18} />
                  Register app
                </Link>
              )}
        </div>
        {error && (
          <p role="alert">
            {error}{" "}
            {error.includes("Sign in again") && (
              <Link href="/login?add=1&redirect_url=%2Fdashboard">
                Sign in again
              </Link>
            )}
          </p>
        )}
        {notice && <p role="status">{notice}</p>}
        {view === "overview" && (
          <>
            <div className="metrics">
              {(Object.keys(totals) as (keyof typeof totals)[]).map((key) => {
                const [label, Icon] = tabs[key];
                return (
                  <button key={key} onClick={() => open(key)}>
                    <Icon size={21} />
                    <span>
                      {key === "users" || key === "sessions"
                        ? "NetGarage " + label.toLowerCase()
                        : label}
                    </span>
                    <strong>
                      {key === "projects" && !summary.enabled
                        ? "Off"
                        : totals[key]}
                    </strong>
                  </button>
                );
              })}
            </div>
            <Trend days={summary.trend} />
            <div className="panel">
              <div className="line">
                <h2>Recent activity</h2>
                <button onClick={() => open("audit")}>
                  View log <ArrowUpRight size={16} />
                </button>
              </div>
              <Events rows={summary.events} />
            </div>
          </>
        )}
        {view === "projects" && (
          <div className="panel">
            <h2>Isolated directories</h2>
            {!summary.enabled ? (
              <p>Hosted projects are disabled on this deployment.</p>
            ) : (
              <>
                <p>
                  Each project has its own database. Manage signup and NetGarage
                  sign-in in project settings.
                </p>
                {!summary.projects.length && (
                  <Link href="/projects">Set up your first project →</Link>
                )}
                {summary.projects.map((item) => (
                  <div className="record" key={item.slug}>
                    <div>
                      <strong>{item.name}</strong>
                      <p>{item.origin}</p>
                      <p>
                        {item.enabled ? "Active" : "Disabled"} · NetGarage
                        sign-in {item.netgarage_login ? "on" : "off"}
                      </p>
                    </div>
                    <button
                      disabled={!item.enabled}
                      onClick={() => open("users", item.slug)}
                    >
                      Users
                    </button>
                    <button
                      disabled={!item.enabled}
                      onClick={() => open("sessions", item.slug)}
                    >
                      Sessions
                    </button>
                  </div>
                ))}
              </>
            )}
          </div>
        )}
        {list && (
          <div className="panel">
            {view === "internal" && (
              <p>
                These apps use NetGarage accounts. New registrations start as
                external clients until an operator approves first-party trust on
                the server.
              </p>
            )}
            {view === "external" && (
              <p>
                These applications request permission to use a NetGarage
                identity.
              </p>
            )}
            <div className="line">
              {scoped && (
                <select
                  disabled={busy}
                  aria-label="User directory"
                  value={project}
                  onChange={(e) => open(view, e.target.value)}
                >
                  <option value="">NetGarage accounts</option>
                  {summary.projects.map((p) => (
                    <option key={p.slug} value={p.slug} disabled={!p.enabled}>
                      {p.name} · {p.slug}
                    </option>
                  ))}
                </select>
              )}
              <form
                key={view + project}
                onSubmit={(e) => {
                  e.preventDefault();
                  setQuery(
                    String(new FormData(e.currentTarget).get("q") || ""),
                  );
                  setPage(0);
                }}
              >
                <input
                  name="q"
                  type="search"
                  aria-label="Search records"
                  maxLength={120}
                  placeholder={
                    scoped
                      ? "Name, email or user ID"
                      : "Search " + tabs[view][0].toLowerCase()
                  }
                  defaultValue={query}
                  onChange={(e) => {
                    if (!e.target.value) {
                      setQuery("");
                      setPage(0);
                    }
                  }}
                />
                <button disabled={busy} aria-label="Search">
                  <Search size={18} />
                </button>
              </form>
            </div>
            {failure ? (
              <p role="alert">{failure}</p>
            ) : !results ? (
              <p role="status">Loading records…</p>
            ) : (
              <>
                {!results.rows.length ? (
                  <p>No matching records.</p>
                ) : view === "audit" ? (
                  <Events rows={results.rows} />
                ) : (
                  results.rows.map((row) => {
                    const active =
                      view === "users" ? row.active : row.status === "active";
                    const client = view === "internal" || view === "external";
                    return (
                      <div className="record" key={row.id}>
                        <div>
                          <strong>{row.name || row.id}</strong>
                          {scoped && <p>{row.email}</p>}
                          {view === "users" && (
                            <p>
                              {row.verified ? "Verified" : "Unverified"} ·{" "}
                              {row.sessions} sessions
                              {!active ? " · Suspended" : ""}
                            </p>
                          )}
                          {view === "companies" && (
                            <p>
                              {row.members} members · {row.status}
                            </p>
                          )}
                          {view === "sessions" && (
                            <p>Expires {date(row.expires)}</p>
                          )}
                          {client && (
                            <p>
                              {row.disabled ? "Disabled" : "Enabled"} ·{" "}
                              {row.verified ? "Verified" : "Unverified"}
                              {row.product ? " · " + row.product : ""}
                            </p>
                          )}
                          <details>
                            <summary>Details</summary>
                            <p>ID · {row.id}</p>
                            {row.created_at && (
                              <p>Created {date(row.created_at)}</p>
                            )}
                            {row.device && <p>{row.device}</p>}
                            {client && (
                              <>
                                <p>
                                  {row.identity_only
                                    ? "Identity only"
                                    : row.consent_skipped
                                      ? "Company access"
                                      : "Consent required"}
                                </p>
                                <p>Scopes · {row.scopes?.join(", ")}</p>
                                {row.redirect?.map((uri) => (
                                  <p key={uri}>Callback · {uri}</p>
                                ))}
                              </>
                            )}
                          </details>
                        </div>
                        {view === "users" && (
                          <button
                            disabled={busy || !row.sessions}
                            onClick={() =>
                              apply(
                                {
                                  action: "revokeAll",
                                  target: row.id,
                                  project: project || undefined,
                                },
                                `End all ${directory} sessions for ${row.email}?`,
                              )
                            }
                          >
                            Sign out all
                          </button>
                        )}
                        {view === "sessions" && (
                          <button
                            disabled={busy}
                            onClick={() =>
                              apply(
                                {
                                  action: "revoke",
                                  target: row.id,
                                  project: project || undefined,
                                },
                                `End this ${directory} session for ${row.email}?`,
                              )
                            }
                          >
                            Revoke
                          </button>
                        )}
                        {((view === "users" &&
                          (project || session?.user.id !== row.id)) ||
                          view === "companies") && (
                          <button
                            disabled={busy}
                            onClick={() =>
                              apply(
                                {
                                  action: project ? "projectStatus" : "status",
                                  project: project || undefined,
                                  kind: view === "users" ? "user" : "company",
                                  target: row.id,
                                  active: !active,
                                },
                                `${active ? "Suspend access for" : "Restore access for"} ${row.email || row.name} in ${directory}?${active && row.email && !project ? " Sessions and OAuth grants will be revoked." : ""}`,
                              )
                            }
                          >
                            {active ? "Suspend" : "Reactivate"}
                          </button>
                        )}
                        {client && (
                          <button
                            disabled={busy}
                            onClick={() =>
                              apply(
                                {
                                  action: "client",
                                  target: row.id,
                                  active: !!row.disabled,
                                },
                                row.disabled
                                  ? `Enable ${row.name}? Company access must be enabled separately.`
                                  : `Disable ${row.name}? This revokes tokens and company integrations.`,
                              )
                            }
                          >
                            {row.disabled ? "Enable" : "Disable"}
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
                <div className="line">
                  <button
                    disabled={busy || !page}
                    onClick={() => setPage(page - 1)}
                  >
                    Previous
                  </button>
                  <span>Page {page + 1}</span>
                  <button
                    disabled={busy || !results.more}
                    onClick={() => setPage(page + 1)}
                  >
                    Next
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
export default function Page() {
  const { data } = authClient.useSession();
  return (
    <AccountGate>
      <Dashboard key={data?.user.id} />
    </AccountGate>
  );
}
