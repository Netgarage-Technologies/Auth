// Shared browser token transport. This module has no React or auth-package imports.
let cached: { token: string; until: number } | undefined;
let pending: Promise<string | undefined> | undefined;
let generation = 0;

export function clearAuthToken() {
  generation += 1;
  cached = undefined;
  pending = undefined;
}

export async function getAccessToken(): Promise<string | undefined> {
  if (typeof window === "undefined") return undefined;
  if (cached && cached.until > Date.now()) return cached.token;
  if (pending) return pending;
  const currentGeneration = generation;
  const origin = process.env.NEXT_PUBLIC_AUTH_URL ||
    (window.location.hostname === "localhost" ? "http://localhost:3010" : "https://auth.netgarage.in");
  const request = fetch(`${origin.replace(/\/$/, "")}/api/auth/token`, {
    credentials: "include", cache: "no-store", signal: AbortSignal.timeout(10_000),
  }).then(async (response) => {
    if (!response.ok) return undefined;
    const data: { token?: string } = await response.json();
    if (currentGeneration !== generation) return undefined;
    if (data.token) cached = { token: data.token, until: Date.now() + 60_000 };
    return data.token;
  }).finally(() => { if (pending === request) pending = undefined; });
  pending = request;
  return request;
}

if (typeof window !== "undefined") {
  window.addEventListener("focus", clearAuthToken);
  window.addEventListener("storage", (event) => {
    if (event.key === "netgarage-auth-change") clearAuthToken();
  });
}
