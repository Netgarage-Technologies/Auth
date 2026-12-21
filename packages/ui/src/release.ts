// NEXT_PUBLIC_ values are fixed when each app is built. The backend separately
// enforces RELEASE_PROFILE; these helpers only keep navigation consistent.
const profile = process.env.NEXT_PUBLIC_RELEASE_PROFILE || "suite";
if (profile !== "suite" && profile !== "inventory") {
  throw new Error("NEXT_PUBLIC_RELEASE_PROFILE must be inventory or suite");
}

export const isInventoryRelease = profile === "inventory";

export function isReleaseAppAvailable(app: string): boolean {
  return !isInventoryRelease || ["inventory", "launcher", "settings", "platform-admin", "auth"].includes(app);
}
