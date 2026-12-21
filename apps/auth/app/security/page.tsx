"use client";
import Link from "next/link";
import { SecurityPanel } from "@netgarage/auth";
import { AccountGate } from "@/src/components/account-gate";

export default function AccountSecurityPage() {
  return <AccountGate><main className="mx-auto max-w-2xl p-6 space-y-6">
    <Link href="/" className="text-sm text-violet-600">Back to account</Link>
    <h1 className="text-xl font-semibold">Security & sessions</h1>
    <SecurityPanel />
  </main></AccountGate>;
}
