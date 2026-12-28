import { AuthShell } from "@/src/components/auth-shell";
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "NetGarage Account & Security",
  description: "Sign in and manage your NetGarage account, security and connected apps.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-[var(--canvas-subtle)] text-[var(--ink-primary)]">
        <AuthShell>{children}</AuthShell>
      </body>
    </html>
  );
}
