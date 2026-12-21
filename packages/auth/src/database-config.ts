import type { PoolConfig } from "pg";

// Some managed databases use a private CA. Keep peer and hostname verification
// enabled; pg otherwise replaces an explicit ssl object with URL ssl options.
export function databaseConnectionConfig(connectionString: string, ca?: string): PoolConfig {
  if (!ca?.trim()) return { connectionString };
  const url = new URL(connectionString);
  for (const option of ["ssl", "sslmode", "sslrootcert", "sslcert", "sslkey"]) {
    url.searchParams.delete(option);
  }
  return {
    connectionString: url.toString(),
    ssl: { ca: ca.replace(/\\n/g, "\n"), rejectUnauthorized: true },
  };
}
