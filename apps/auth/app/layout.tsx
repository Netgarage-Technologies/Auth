import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "NetGarage Account & Security",
  description: "Unified Authentication and Single Sign-On for NetGarage Automotive Enterprise Cloud",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-[var(--canvas-subtle)] text-[var(--ink-primary)]">
        {children}
      </body>
    </html>
  );
}
