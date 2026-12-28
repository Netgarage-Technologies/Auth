import { CompanyConsole } from "@/src/components/company-console";

export default async function CompaniesPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string | string[] }>;
}) {
  const fromCodeMap = (await searchParams).from === "codemap";
  return (
    <CompanyConsole
      fromCodeMap={fromCodeMap}
      creationEnabled={process.env.AUTH_COMPANIES_ENABLED === "1"}
    />
  );
}
