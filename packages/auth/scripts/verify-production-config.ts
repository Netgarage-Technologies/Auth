import assert from "node:assert/strict";
import { Client } from "pg";
import { databaseConnectionConfig } from "../src/database-config";
import { productionConfigErrors } from "../src/production-config";
import { sanitizeRedirectUrl } from "../src/auth-options";

const valid = {
  BETTER_AUTH_URL: "https://auth.netgarage.in",
  NEXT_PUBLIC_AUTH_URL: "https://auth.netgarage.in",
  API_BASE_URL: "https://api.netgarage.in",
  NEXT_PUBLIC_API_URL: "https://api.netgarage.in",
  BETTER_AUTH_SECRET: "synthetic-test-secret-".repeat(3),
  AUTH_DATABASE_URL: "postgresql://auth_runtime:synthetic@db.example.com/tenant_db?sslmode=verify-full",
  AUTH_API_AUDIENCE: "netgarage-api",
  AUTH_EMAIL_FROM: "NetGarage <accounts@netgarage.in>",
  RESEND_API_KEY: "synthetic-test-key",
  AUTH_TRUSTED_ORIGINS: "https://auth.netgarage.in,https://apps.netgarage.in",
  AUTH_COOKIE_DOMAIN: "netgarage.in",
};
let checks = 0;
function check(condition: boolean) { assert.ok(condition); checks++; }
check(productionConfigErrors(valid).length === 0);
for (const patch of [
  { BETTER_AUTH_URL: "http://auth.netgarage.in" },
  { NEXT_PUBLIC_AUTH_URL: "https://other.netgarage.in" },
  { API_BASE_URL: "http://localhost:8080" },
  { NEXT_PUBLIC_API_URL: "https://other.netgarage.in" },
  { BETTER_AUTH_SECRET: "short" },
  { AUTH_DATABASE_URL: "not-a-database-url" },
  { AUTH_DATABASE_URL: "postgresql://user:password@db.example.com/tenant_db?sslmode=disable" },
  { AUTH_EMAIL_FROM: "" }, { RESEND_API_KEY: "" }, { AUTH_API_AUDIENCE: "" },
  { AUTH_TRUSTED_ORIGINS: "https://*.netgarage.in" },
  { AUTH_TRUSTED_ORIGINS: "https://apps.netgarage.in" },
  { AUTH_COOKIE_DOMAIN: "unrelated.example" }, { AUTH_COOKIE_DOMAIN: "vercel.app" },
  { RESEND_API_KEY: "", SMTP_HOST: "smtp.example.com", SMTP_PORT: "1025" },
  { RESEND_API_KEY: "", SMTP_HOST: "smtp.example.com", SMTP_USER: "incomplete" },
]) check(productionConfigErrors({ ...valid, ...patch }).length > 0);
check(productionConfigErrors({ ...valid, RESEND_API_KEY: "", SMTP_HOST: "smtp.example.com", SMTP_PORT: "587" }).length === 0);
check(productionConfigErrors({ ...valid, AUTH_COOKIE_DOMAIN: "" }).length === 0);
check(productionConfigErrors({ ...valid, NEXT_PUBLIC_AUTH_PRODUCT_MODE: "provider", API_BASE_URL: "", NEXT_PUBLIC_API_URL: "" }).length === 0);
// Regression: pg must retain the explicit CA despite sslmode in the URL.
const syntheticCA = "-----BEGIN CERTIFICATE-----\\nsynthetic\\n-----END CERTIFICATE-----";
const tlsClient = new Client(databaseConnectionConfig(valid.AUTH_DATABASE_URL, syntheticCA));
const effectiveSSL = (tlsClient as unknown as { connectionParameters: { ssl: { ca: string; rejectUnauthorized: boolean } } }).connectionParameters.ssl;
check(effectiveSSL.ca === syntheticCA.replace(/\\n/g, "\n"));
check(effectiveSSL.rejectUnauthorized === true);
check(databaseConnectionConfig(valid.AUTH_DATABASE_URL).connectionString === valid.AUTH_DATABASE_URL);
check(productionConfigErrors({ ...valid, AUTH_COMPANIES_ENABLED: "1" }).length === 0);
check(productionConfigErrors({ ...valid, AUTH_COMPANIES_ENABLED: "invalid" }).length > 0);
check(productionConfigErrors({ ...valid, AUTH_COMPANIES_ENABLED: "1", CRON_SECRET: "short" }).length > 0);
check(productionConfigErrors({ ...valid, AUTH_COMPANIES_ENABLED: "1", AUTH_COMPANY_WEBHOOK_KEYS: '{"fixture":"short"}' }).length > 0);
const old = process.env.NODE_ENV;
try {
  process.env.NODE_ENV = "production";
  check(sanitizeRedirectUrl("http://apps.netgarage.in/profile") === "/");
  check(sanitizeRedirectUrl("https://localhost/profile") === "/");
  check(sanitizeRedirectUrl("https://apps.netgarage.in/profile") === "https://apps.netgarage.in/profile");
  check(sanitizeRedirectUrl("/recover") === "/recover");
  process.env.NODE_ENV = "development";
  check(sanitizeRedirectUrl("http://localhost:3000/profile") === "http://localhost:3000/profile");
} finally {
  if (old === undefined) delete process.env.NODE_ENV;
  else process.env.NODE_ENV = old;
}
console.log(`${checks} production configuration and redirect checks passed`);
