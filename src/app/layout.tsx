import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AppNav } from "@/components/layout/app-nav";

export const metadata: Metadata = {
  title: {
    default: "Release Readiness Command Center",
    template: "%s · Release Readiness",
  },
  description:
    "A SaaS-style release readiness workspace for risk-based QA decisions, test execution, defects, and ship or no-ship summaries.",
  applicationName: "Release Readiness Command Center",
  authors: [{ name: "Ali Awad" }],
  keywords: [
    "release management",
    "QA",
    "test management",
    "defect tracking",
    "risk assessment",
    "software quality",
  ],
};

export const viewport: Viewport = {
  themeColor: "#070a12",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-brand focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
        >
          Skip to content
        </a>
        <div className="app-grid-backdrop min-h-screen">
          <AppNav />
          <main id="main-content" className="lg:pl-64">
            <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
              {children}
            </div>
          </main>
        </div>
      </body>
    </html>
  );
}
