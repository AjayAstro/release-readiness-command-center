import Link from "next/link";
import { CalendarClock, Bug, ShieldAlert, FlaskConical, ArrowRight } from "lucide-react";
import type { ReleaseBundle } from "@/db/queries";
import type { ReleaseStatus } from "@/lib/domain";
import { Card } from "@/components/ui/card";
import { RecommendationBadge, ReleaseStatusBadge } from "@/components/ui/status";
import { cn, formatDate, relativeDays } from "@/lib/utils";
import { scoreTone, toneText } from "@/components/ui/tone";

function MetricChip({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: typeof Bug;
  label: string;
  value: string | number;
  tone?: "critical" | "caution" | "neutral";
}) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-foreground-muted">
      <Icon
        className={cn(
          "h-3.5 w-3.5",
          tone === "critical" && "text-critical",
          tone === "caution" && "text-caution",
          (!tone || tone === "neutral") && "text-foreground-subtle",
        )}
        aria-hidden
      />
      <span className="font-medium text-foreground">{value}</span>
      <span>{label}</span>
    </span>
  );
}

export function ReleaseCard({ bundle }: { bundle: ReleaseBundle }) {
  const { release, report } = bundle;
  const metrics = report.metrics;
  const tone = scoreTone(report.score);

  return (
    <Card interactive className="group relative overflow-hidden">
      <Link
        href={`/releases/${release.id}`}
        className="block p-5 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/50 sm:p-6"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <ReleaseStatusBadge status={release.status as ReleaseStatus} />
              <span className="font-mono text-xs text-foreground-subtle">v{release.version}</span>
            </div>
            <h3 className="truncate text-lg font-semibold text-foreground">{release.name}</h3>
            <p className="flex items-center gap-1.5 text-xs text-foreground-muted">
              <CalendarClock className="h-3.5 w-3.5" aria-hidden />
              Target {formatDate(release.targetDate)} · {relativeDays(release.targetDate)}
            </p>
          </div>
          <div className="flex flex-col items-end gap-1">
            <span className={cn("text-3xl font-semibold tabular-nums", toneText[tone])}>
              {report.score}
            </span>
            <span className="text-[0.65rem] uppercase tracking-wider text-foreground-subtle">
              readiness
            </span>
          </div>
        </div>

        <div className="mt-4">
          <RecommendationBadge recommendation={report.recommendation} />
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border pt-4">
          <MetricChip
            icon={ShieldAlert}
            label="blockers"
            value={metrics.blockers}
            tone={metrics.blockers > 0 ? "critical" : "neutral"}
          />
          <MetricChip
            icon={Bug}
            label="open defects"
            value={metrics.openDefects}
            tone={metrics.openDefects > 0 ? "caution" : "neutral"}
          />
          <MetricChip
            icon={FlaskConical}
            label="tests passing"
            value={`${metrics.testsPassed}/${metrics.testsTotal}`}
          />
          <span className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-brand-soft opacity-0 transition-opacity group-hover:opacity-100">
            Open <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </span>
        </div>
      </Link>
    </Card>
  );
}
