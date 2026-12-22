import { after } from "next/server";
import { handleCompanies, drainDeliveries } from "@netgarage/auth/companies";
import { getIdentityPool } from "@netgarage/auth/server";
import { Companies } from "@netgarage/auth/company-store";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;
async function handler(request: Request) {
 const response = await handleCompanies(request);
 if (process.env.AUTH_COMPANIES_ENABLED === "1" && request.method === "POST" && response.ok) after(async () => { try { await drainDeliveries(new Companies(getIdentityPool())); } catch { console.error("Company delivery batch deferred"); } });
 return response;
}
export { handler as GET, handler as POST };
