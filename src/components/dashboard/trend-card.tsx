import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import type { ReleaseTrend } from "@/db/queries";
import { cn } from "@/lib/utils";

function DeltaRow({
  label,
  delta,
  goodDirection,
  suffix = "",
}: {
  label: string;
  delta: number;
  goodDirection: "up" | "down";
  suffix?: string;
}) {
  const isFlat = delta === 0;
  const isGood = goodDirection === "up" ? delta > 0 : delta < 0;
  const Icon = isFlat ? Minus : delta > 0 ? TrendingUp : TrendingDown;
  return (
    <div className="flex items-center justify-between py-2">
      <span className="text-sm text-foreground-muted">{label}</span>
      <span
        className={cn(
          "inline-flex items-center gap-1.5 font-mono text-sm font-semibold tabular-nums",
          isFlat ? "text-foreground-subtle" : isGood ? "text-ready" : "text-critical",
        )}
      >
        <Icon className="h-4 w-4" aria-hidden />
        {delta > 0 ? "+" : ""}
        {delta}
        {suffix}
      </span>
    </div>
  );
}

export function TrendCard({ trend }: { trend: ReleaseTrend }) {
  return (
    <div>
      <p className="mb-1 text-sm text-foreground-muted">
        Compared with the previous release
      </p>
      <p className="mb-3 text-sm font-medium text-foreground">
        {trend.previous.release.name}{" "}
        <span className="font-mono text-xs text-foreground-subtle">
          v{trend.previous.release.version}
        </span>
      </p>
      <div className="divide-y divide-border">
        <DeltaRow label="Readiness score" delta={trend.scoreDelta} goodDirection="up" />
        <DeltaRow label="Open blockers" delta={trend.blockerDelta} goodDirection="down" />
        <DeltaRow label="Open defects" delta={trend.openDefectDelta} goodDirection="down" />
        <DeltaRow
          label="Pass rate"
          delta={Math.round(trend.passRateDelta * 100)}
          goodDirection="up"
          suffix="%"
        />
      </div>
    </div>
  );
}
