import { z } from "zod";
const config = z.object({
  BETTER_AUTH_SECRET: z.string().trim().min(32),
  BETTER_AUTH_URL: z.url({ protocol: /^https$/ }),
  AUTH_DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  AUTH_EMAIL_FROM: z.string().trim().min(1),
  AUTH_DATABASE_CA_CERT: z
    .union([z.literal(""), z.string().includes("BEGIN CERTIFICATE")])
    .optional(),
  RESEND_API_KEY: z
    .union([z.literal(""), z.string().trim().min(12)])
    .optional(),
  NEXT_PUBLIC_AUTH_URL: z.url({ protocol: /^https$/ }),
  AUTH_TRUSTED_ORIGINS: z.string().trim().min(1),
  AUTH_API_AUDIENCE: z.string().trim().min(1),
  AUTH_PROVIDER_ADMIN_EMAILS: z.string().optional(),
  AUTH_COMPANY_WEBHOOK_URLS: z.string().optional(),
  AUTH_COMPANY_WEBHOOK_KEYS: z.string().optional(),
  CRON_SECRET: z.string().optional(),
  AUTH_COMPANIES_ENABLED: z.enum(["0", "1"]).optional(),
});
type Environment = Record<string, string | undefined>;

// Shared by runtime initialization and the offline deployment preflight.
// Report variable names only: database URLs and secrets must stay out of logs.
export function productionConfigErrors(env: Environment): string[] {
  const errors: string[] = [];
  const result = config.safeParse(env);
  if (!result.success)
    for (const issue of result.error.issues)
      errors.push(String(issue.path[0]) + " is invalid");
  for (const entry of (env.AUTH_COMPANY_WEBHOOK_URLS || "")
    .split(",")
    .filter(Boolean)) {
    try {
      const u = new URL(entry);
      if (
        u.protocol !== "https:" ||
        u.username ||
        u.password ||
        u.port ||
        u.search ||
        u.hash ||
        u.href !== entry
      )
        throw Error();
    } catch {
      errors.push(
        "AUTH_COMPANY_WEBHOOK_URLS must contain canonical HTTPS destinations",
      );
    }
  }
  const origin = (name: string): URL | undefined => {
    try {
      const url = new URL(env[name] || "");
      if (
        url.protocol !== "https:" ||
        url.username ||
        url.password ||
        url.pathname !== "/" ||
        url.search ||
        url.hash
      )
        throw new Error();
      if (["localhost", "127.0.0.1", "[::1]"].includes(url.hostname))
        throw new Error();
      return url;
    } catch {
      errors.push(
        `${name} must be an HTTPS origin without a path or credentials`,
      );
    }
  };
  const base = origin("BETTER_AUTH_URL");
  const publicBase = origin("NEXT_PUBLIC_AUTH_URL");
  if (base && publicBase && base.origin !== publicBase.origin)
    errors.push("NEXT_PUBLIC_AUTH_URL must match BETTER_AUTH_URL");
  const providerOnly = env.NEXT_PUBLIC_AUTH_PRODUCT_MODE === "provider";
  if (
    env.NEXT_PUBLIC_AUTH_PRODUCT_MODE &&
    !["provider", "erp"].includes(env.NEXT_PUBLIC_AUTH_PRODUCT_MODE)
  )
    errors.push("NEXT_PUBLIC_AUTH_PRODUCT_MODE must be provider or erp");
  const api =
    !providerOnly || env.API_BASE_URL ? origin("API_BASE_URL") : undefined;
  const publicApi =
    !providerOnly || env.NEXT_PUBLIC_API_URL
      ? origin("NEXT_PUBLIC_API_URL")
      : undefined;
  if (api && publicApi && api.origin !== publicApi.origin)
    errors.push("NEXT_PUBLIC_API_URL must match API_BASE_URL");
  if (!env.BETTER_AUTH_SECRET || env.BETTER_AUTH_SECRET.length < 32)
    errors.push("BETTER_AUTH_SECRET must contain at least 32 characters");
  try {
    const db = new URL(env.AUTH_DATABASE_URL || "");
    if (
      !["postgres:", "postgresql:"].includes(db.protocol) ||
      !db.hostname ||
      db.pathname.length < 2
    )
      throw new Error();
    if (db.searchParams.get("sslmode") === "disable")
      errors.push("AUTH_DATABASE_URL must not disable TLS in production");
  } catch {
    errors.push("AUTH_DATABASE_URL must be a PostgreSQL connection URL");
  }
  if (!env.AUTH_API_AUDIENCE?.trim())
    errors.push("AUTH_API_AUDIENCE must be configured");
  if (!env.AUTH_EMAIL_FROM?.trim())
    errors.push("AUTH_EMAIL_FROM must be configured");
  if (!env.RESEND_API_KEY?.trim()) {
    if (!env.SMTP_HOST?.trim())
      errors.push(
        "Configure RESEND_API_KEY or SMTP_HOST for transactional email",
      );
    if (env.SMTP_PORT && !["465", "587"].includes(env.SMTP_PORT))
      errors.push("Production SMTP_PORT must be 465 or 587");
    if (Boolean(env.SMTP_USER) !== Boolean(env.SMTP_PASS))
      errors.push("SMTP_USER and SMTP_PASS must be configured together");
  }
  const origins = (env.AUTH_TRUSTED_ORIGINS || "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  if (!origins.length)
    errors.push(
      "AUTH_TRUSTED_ORIGINS must list exact HTTPS application origins",
    );
  for (const value of origins) {
    const result = productionOrigin(value);
    if (!result)
      errors.push("AUTH_TRUSTED_ORIGINS must contain only exact HTTPS origins");
  }
  if (base && !origins.includes(base.origin))
    errors.push("AUTH_TRUSTED_ORIGINS must include BETTER_AUTH_URL");
  const domain = env.AUTH_COOKIE_DOMAIN?.replace(/^\./, "");
  if (
    domain &&
    (!base ||
      !domain.includes(".") ||
      domain === "vercel.app" ||
      domain.endsWith(".vercel.app") ||
      !(base.hostname === domain || base.hostname.endsWith(`.${domain}`)))
  ) {
    errors.push(
      "AUTH_COOKIE_DOMAIN must be a domain you control containing the auth hostname; leave it unset for isolated previews",
    );
  }
  if (
    env.AUTH_COMPANIES_ENABLED &&
    !["0", "1"].includes(env.AUTH_COMPANIES_ENABLED)
  )
    errors.push("AUTH_COMPANIES_ENABLED must be 0 or 1");
  if (env.AUTH_COMPANIES_ENABLED === "1") {
    if (env.CRON_SECRET && env.CRON_SECRET.length < 32)
      errors.push(
        "CRON_SECRET must contain at least 32 characters when configured",
      );
    if (env.AUTH_COMPANY_WEBHOOK_KEYS) {
      try {
        const keys = JSON.parse(env.AUTH_COMPANY_WEBHOOK_KEYS);
        if (!keys || typeof keys !== "object" || Array.isArray(keys))
          throw new Error();
        for (const value of Object.values(keys))
          if (
            typeof value !== "string" ||
            !value.startsWith("whsec_") ||
            Buffer.from(value.slice(6), "base64").length < 32
          )
            throw new Error();
      } catch {
        errors.push(
          "AUTH_COMPANY_WEBHOOK_KEYS must map key references to Standard Webhooks secrets of at least 32 bytes",
        );
      }
    }
  }
  return errors;
}

function productionOrigin(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      url.origin === value &&
      !url.hostname.includes("*") &&
      !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)
    );
  } catch {
    return false;
  }
}
