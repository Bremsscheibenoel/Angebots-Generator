import type { Metadata } from "next";
import "./globals.css";
import { branding } from "@/lib/branding";

export const metadata: Metadata = {
  title: branding.appName,
  description: `Angebots-Workflow für ${branding.companyName}`
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="de">
      <body>{children}</body>
    </html>
  );
}
