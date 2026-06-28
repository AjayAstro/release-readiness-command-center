import * as React from "react";
import type { LucideIcon } from "lucide-react";
import type { Tone } from "@/lib/domain";
import { cn } from "@/lib/utils";
import { toneText } from "./tone";

interface StatCardProps {
  label: string;
  value: React.ReactNode;
  icon?: LucideIcon;
  tone?: Tone;
  hint?: string;
  emphasis?: boolean;
}

export function StatCard({
  label,
  value,
  icon: Icon,
  tone = "neutral",
  hint,
  emphasis = false,
}: StatCardProps) {
  return (
    <div
      className={cn(
        "glass flex flex-col gap-2 rounded-xl border border-border bg-surface/60 p-4",
        emphasis && tone !== "neutral" && "ring-1 ring-inset",
        emphasis && tone === "critical" && "ring-critical/30",
        emphasis && tone === "caution" && "ring-caution/30",
        emphasis && tone === "ready" && "ring-ready/30",
      )}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-wide text-foreground-subtle">
          {label}
        </span>
        {Icon && <Icon className={cn("h-4 w-4", toneText[tone])} aria-hidden />}
      </div>
      <div className="flex items-baseline gap-2">
        <span
          className={cn(
            "text-2xl font-semibold tabular-nums",
            tone === "neutral" ? "text-foreground" : toneText[tone],
          )}
        >
          {value}
        </span>
      </div>
      {hint && <span className="text-xs text-foreground-muted">{hint}</span>}
    </div>
  );
}
