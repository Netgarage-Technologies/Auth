import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const PORT_SUBDOMAIN_MAP: Record<string, string> = {
  "3000": "apps",
  "3001": "settings",
  "3002": "crm",
  "3003": "", // Root domain (website)
  "3004": "inventory",
  "3005": "admin",
  "3006": "mail",
  "3007": "builder",
  "3010": "auth",
};

/**
 * Resolve application links against the configured auth origin so server
 * rendering and hydration produce the same destination hostname.
 */
export function resolveAppUrl(urlOrPort: string | number, path = ""): string {
  const configuredAuth = process.env.NEXT_PUBLIC_AUTH_URL ||
    (process.env.NODE_ENV === "production"
      ? `https://auth.${process.env.NEXT_PUBLIC_ROOT_DOMAIN || "netgarage.in"}`
      : "http://localhost:3010");
  let authOrigin: URL;
  try {
    authOrigin = new URL(configuredAuth.includes("://") ? configuredAuth : `https://${configuredAuth}`);
  } catch {
    return typeof urlOrPort === "string" ? urlOrPort : `http://localhost:${urlOrPort}${path}`;
  }
  const localAuth = ["localhost", "127.0.0.1", "[::1]"].includes(authOrigin.hostname) || /^(\d{1,3}\.){3}\d{1,3}$/.test(authOrigin.hostname);
  const rootDomain = process.env.NEXT_PUBLIC_ROOT_DOMAIN ||
    (localAuth ? "netgarage.in" : authOrigin.hostname.startsWith("auth.") ? authOrigin.hostname.slice(5) : authOrigin.hostname.split(".").slice(-2).join("."));
  let port = String(urlOrPort);
  let targetPath = path;
  if (typeof urlOrPort === "string") {
    if (urlOrPort.startsWith("/")) return urlOrPort;
    if (/^https?:\/\//.test(urlOrPort)) {
      let target: URL;
      try { target = new URL(urlOrPort); } catch { return urlOrPort; }
      targetPath = path || `${target.pathname === "/" && !urlOrPort.endsWith("/") ? "" : target.pathname}${target.search}${target.hash}`;
      const localTarget = ["localhost", "127.0.0.1", "[::1]"].includes(target.hostname) || /^(\d{1,3}\.){3}\d{1,3}$/.test(target.hostname);
      const subdomain = target.hostname === rootDomain ? "" : target.hostname.replace(`.${rootDomain}`, "");
      const mappedPort = Object.entries(PORT_SUBDOMAIN_MAP).find(([, sub]) => sub === subdomain)?.[0];
      port = target.port || mappedPort || "";
      if ((!localTarget && !mappedPort) || !(port in PORT_SUBDOMAIN_MAP)) {
        return `${target.origin}${targetPath}`;
      }
    }
  }
  const normalizedPath = targetPath && !targetPath.startsWith("/") ? `/${targetPath}` : targetPath;
  if (localAuth) return `${authOrigin.protocol}//${authOrigin.hostname}:${port}${normalizedPath}`;
  if (port in PORT_SUBDOMAIN_MAP) {
    const subdomain = PORT_SUBDOMAIN_MAP[port];
    return `${authOrigin.protocol}//${subdomain ? `${subdomain}.` : ""}${rootDomain}${normalizedPath}`;
  }
  return `${authOrigin.protocol}//${authOrigin.hostname}:${port}${normalizedPath}`;
}

/**
 * Standard currency formatter with locale fallback.
 */
export function formatCurrency(
  val: number | string | null | undefined,
  currency: string = "USD",
  maximumFractionDigits: number = 0
): string {
  const num = typeof val === "string" ? parseFloat(val) : Number(val || 0);
  if (isNaN(num)) return "$0";

  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency || "USD",
      maximumFractionDigits,
    }).format(num);
  } catch {
    return `$${num.toLocaleString("en-US", { maximumFractionDigits })}`;
  }
}

/**
 * Standard localized date formatter.
 */
export function formatDate(
  date: string | number | Date | null | undefined,
  options?: Intl.DateTimeFormatOptions
): string {
  if (!date) return "—";
  try {
    const d = new Date(date);
    if (isNaN(d.getTime())) return "—";
    return d.toLocaleDateString("en-US", options || {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return "—";
  }
}

/**
 * Standard localized date/time formatter.
 */
export function formatDateTime(
  date: string | number | Date | null | undefined
): string {
  if (!date) return "—";
  try {
    const d = new Date(date);
    if (isNaN(d.getTime())) return "—";
    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return "—";
  }
}

/**
 * Standard relative time string formatter (e.g. "2 hours ago", "yesterday", "in 3 days").
 */
export function formatRelativeTime(
  date: string | number | Date | null | undefined
): string {
  if (!date) return "—";
  try {
    const d = new Date(date);
    const now = new Date();
    const diffSec = Math.round((d.getTime() - now.getTime()) / 1000);

    const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
    const absDiff = Math.abs(diffSec);

    if (absDiff < 60) return "just now";
    if (absDiff < 3600) return rtf.format(Math.round(diffSec / 60), "minute");
    if (absDiff < 86400) return rtf.format(Math.round(diffSec / 3600), "hour");
    if (absDiff < 2592000) return rtf.format(Math.round(diffSec / 86400), "day");
    if (absDiff < 31536000) return rtf.format(Math.round(diffSec / 2592000), "month");
    return rtf.format(Math.round(diffSec / 31536000), "year");
  } catch {
    return formatDate(date);
  }
}
