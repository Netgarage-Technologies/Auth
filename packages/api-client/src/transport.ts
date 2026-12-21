import { getAccessToken, clearAuthToken } from "./auth-token";

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

const isValidUuid = (str?: string) =>
  Boolean(str && /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(str));

export async function fetchWithAuth(endpoint: string, options: RequestInit = {}, tenantId?: string | null) {
  let token: string | undefined;
  try {
    token = await getAccessToken();
  } catch {
    // In SSR or non-session contexts
  }

  const headers = new Headers(options.headers || {});
  headers.set("Content-Type", "application/json");

  // Only attach an Authorization header when a real session token exists.
  // Never send a hardcoded fallback token — the backend rejects unauthenticated
  // requests to protected routes with 401.
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  if (tenantId && isValidUuid(tenantId)) {
    headers.set("X-Tenant-ID", tenantId);
  }

  try {
    let response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });

    if (response.status === 401) {
      clearAuthToken();
      if (["GET", "HEAD"].includes((options.method || "GET").toUpperCase())) {
        const refreshed = await getAccessToken();
        if (refreshed) {
          headers.set("Authorization", `Bearer ${refreshed}`);
          response = await fetch(`${API_BASE_URL}${endpoint}`, { ...options, headers });
        }
      }
    }

    if (response.status === 401) {
      console.warn("Unauthorized API call to Rust Backend:", endpoint);
    }

    return response;
  } catch (error) {
    console.error(`API Fetch Error (${endpoint}):`, error);
    throw error;
  }
}

