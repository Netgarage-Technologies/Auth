"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { AccountGate } from "@/src/components/account-gate";

type Project = {
  slug: string;
  name: string;
  origin: string;
  enabled: boolean;
  netgarage_login: boolean;
};
export default function AuthProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function load() {
    const response = await fetch("/api/project-admin");
    if (!response.ok)
      throw Error("Project management is available to provider operators.");
    setProjects(await response.json());
  }
  useEffect(() => {
    void Promise.resolve()
      .then(load)
      .catch((error) => setError(error.message));
  }, []);
  async function save(project: Project) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/project-admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...project,
          netgarageLogin: project.netgarage_login,
        }),
      });
      if (!response.ok)
        throw Error((await response.json()).error || "Unable to save project.");
      await load();
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Unable to save project.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <AccountGate>
      <main className="mx-auto max-w-xl space-y-6 p-6">
        <Link href="/account">Back to account</Link>
        <h1 className="text-2xl font-semibold">Auth projects</h1>
        {error && <p role="alert">{error}</p>}
        <ul className="space-y-4">
          {projects.map((project) => (
            <li key={project.slug} className="space-y-2 rounded border p-4">
              <h2 className="font-semibold">{project.name}</h2>
              <p>
                {project.slug} · {project.origin} ·{" "}
                {project.enabled ? "Active" : "Disabled"}
              </p>
              <label>
                <input
                  type="checkbox"
                  disabled={busy}
                  checked={project.netgarage_login}
                  onChange={(event) =>
                    void save({
                      ...project,
                      netgarage_login: event.target.checked,
                    })
                  }
                />{" "}
                Sign in with NetGarage
              </label>
              <button
                className="block underline"
                disabled={busy}
                onClick={() =>
                  void save({ ...project, enabled: !project.enabled })
                }
              >
                {project.enabled ? "Disable project" : "Enable project"}
              </button>
            </li>
          ))}
        </ul>
        <form
          className="space-y-3 rounded border p-4"
          onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            void save({
              slug: String(form.get("slug")),
              name: String(form.get("name")),
              origin: String(form.get("origin")),
              enabled: true,
              netgarage_login: form.has("netgarage"),
            });
          }}
        >
          <h2 className="font-semibold">Create project</h2>
          <label className="block">
            Name{" "}
            <input
              className="block w-full rounded border p-2"
              required
              maxLength={80}
              name="name"
            />
          </label>
          <label className="block">
            Project slug{" "}
            <input
              className="block w-full rounded border p-2"
              required
              pattern="[a-z][a-z0-9-]{2,39}"
              name="slug"
            />
          </label>
          <label className="block">
            Application origin{" "}
            <input
              className="block w-full rounded border p-2"
              required
              type="url"
              placeholder="https://app.example.com"
              name="origin"
            />
          </label>
          <label className="block">
            <input type="checkbox" name="netgarage" /> Sign in with NetGarage
          </label>
          <button className="rounded border px-4 py-2" disabled={busy}>
            Create project
          </button>
        </form>
      </main>
    </AccountGate>
  );
}
