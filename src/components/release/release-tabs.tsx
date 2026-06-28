"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Gauge, ShieldAlert, FlaskConical, Bug, FileText } from "lucide-react";
import { cn } from "@/lib/utils";

export function ReleaseTabs({ releaseId }: { releaseId: string }) {
  const pathname = usePathname();
  const base = `/releases/${releaseId}`;
  const tabs = [
    { href: base, label: "Overview", icon: Gauge, exact: true },
    { href: `${base}/risk`, label: "Risk", icon: ShieldAlert, exact: false },
    { href: `${base}/tests`, label: "Tests", icon: FlaskConical, exact: false },
    { href: `${base}/defects`, label: "Defects", icon: Bug, exact: false },
    { href: `${base}/summary`, label: "Summary", icon: FileText, exact: false },
  ];

  return (
    <div className="no-print mb-6 overflow-x-auto">
      <div className="inline-flex min-w-full gap-1 rounded-xl border border-border bg-surface-inset/60 p-1 sm:min-w-0">
        {tabs.map((tab) => {
          const active = tab.exact ? pathname === tab.href : pathname.startsWith(tab.href);
          const Icon = tab.icon;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "inline-flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                active
                  ? "bg-surface-raised text-foreground shadow-card"
                  : "text-foreground-muted hover:text-foreground",
              )}
            >
              <Icon className="h-4 w-4" aria-hidden />
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
