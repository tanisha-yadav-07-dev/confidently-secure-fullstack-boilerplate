import type { Metadata } from "next";
import type { ReactNode } from "react";
import { connection } from "next/server";
import "./globals.css";

export const metadata: Metadata = {
  title: "SecureStack — Build SaaS. Start secure.",
  description: "A security-first SaaS boilerplate for full-stack developers."
};

export default async function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  // Request-time rendering is required so the per-request CSP nonce is applied.
  await connection();

  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}