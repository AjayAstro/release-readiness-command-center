import * as React from "react";
import type { Tone } from "@/lib/domain";
import { cn } from "@/lib/utils";
import { toneFill } from "./tone";

interface ProgressProps {
  value: number;
  max?: number;
  tone?: Tone;
  className?: string;
  trackClassName?: string;
  "aria-label"?: string;
}

export function Progress({
  value,
  max = 100,
  tone = "brand",
  className,
  trackClassName,
  ...props
}: ProgressProps) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(value)}
      aria-valuemin={0}
      aria-valuemax={max}
      className={cn(
        "h-2 w-full overflow-hidden rounded-full bg-white/[0.06]",
        trackClassName,
      )}
      {...props}
    >
      <div
        className={cn("h-full rounded-full transition-all duration-500", toneFill[tone], className)}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

/** A segmented bar showing the split of test execution statuses. */
export function SegmentBar({
  segments,
  className,
}: {
  segments: { value: number; tone: Tone; label: string }[];
  className?: string;
}) {
  const total = segments.reduce((sum, s) => sum + s.value, 0);
  return (
    <div
      className={cn(
        "flex h-2.5 w-full overflow-hidden rounded-full bg-white/[0.06]",
        className,
      )}
    >
      {total === 0 && <div className="h-full w-full" />}
      {segments.map((s, i) =>
        s.value > 0 ? (
          <div
            key={i}
            className={cn("h-full", toneFill[s.tone])}
            style={{ width: `${(s.value / total) * 100}%` }}
            title={`${s.label}: ${s.value}`}
          />
        ) : null,
      )}
    </div>
  );
}
