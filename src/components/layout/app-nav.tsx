"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Rocket,
  Settings,
  Menu,
  X,
  Plus,
  Radar,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/releases", label: "Releases", icon: Rocket, exact: false },
  { href: "/settings", label: "Settings", icon: Settings, exact: false },
] as const;

function isActive(pathname: string, href: string, exact: boolean) {
  if (exact) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

function BrandMark() {
  return (
    <Link href="/" className="flex items-center gap-3 px-2 py-1">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand/15 ring-1 ring-inset ring-brand/30">
        <Radar className="h-5 w-5 text-brand-soft" aria-hidden />
      </span>
      <span className="flex flex-col leading-tight">
        <span className="text-sm font-semibold text-foreground">Release Readiness</span>
        <span className="text-xs text-foreground-subtle">Command Center</span>
      </span>
    </Link>
  );
}

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav className="flex flex-col gap-1" aria-label="Primary">
      {NAV_ITEMS.map((item) => {
        const active = isActive(pathname, item.href, item.exact);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "group flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
              active
                ? "bg-brand/15 text-foreground ring-1 ring-inset ring-brand/25"
                : "text-foreground-muted hover:bg-white/[0.05] hover:text-foreground",
            )}
          >
            <Icon
              className={cn(
                "h-[1.15rem] w-[1.15rem]",
                active ? "text-brand-soft" : "text-foreground-subtle group-hover:text-foreground-muted",
              )}
              aria-hidden
            />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function AppNav() {
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* Desktop rail */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-border bg-surface-inset/70 px-4 py-5 backdrop-blur-xl lg:flex">
        <BrandMark />
        <div className="mt-8 flex-1">
          <NavLinks />
        </div>
        <div className="space-y-4">
          <Link href="/releases/new" className={cn(buttonVariants({ variant: "primary", size: "md" }), "w-full")}>
            <Plus className="h-4 w-4" aria-hidden />
            New release
          </Link>
          <p className="px-2 text-xs leading-relaxed text-foreground-subtle">
            Demo workspace with seeded data. Reset anytime from Settings.
          </p>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-border bg-surface-inset/80 px-4 py-3 backdrop-blur-xl lg:hidden">
        <BrandMark />
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-border text-foreground-muted"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>

      {open && (
        <div className="fixed inset-0 top-[57px] z-20 bg-canvas/95 px-4 py-4 backdrop-blur-xl lg:hidden">
          <NavLinks onNavigate={() => setOpen(false)} />
          <Link
            href="/releases/new"
            onClick={() => setOpen(false)}
            className={cn(buttonVariants({ variant: "primary", size: "md" }), "mt-4 w-full")}
          >
            <Plus className="h-4 w-4" aria-hidden />
            New release
          </Link>
        </div>
      )}
    </>
  );
}
