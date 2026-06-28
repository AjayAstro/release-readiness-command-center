import Link from "next/link";
import { CalendarClock, FileText } from "lucide-react";
import type { ReleaseBundle } from "@/db/queries";
import type { ReleaseStatus } from "@/lib/domain";
import { buttonVariants } from "@/components/ui/button";
import { RecommendationBadge, ReleaseStatusBadge } from "@/components/ui/status";
import { PageHeader } from "@/components/layout/page-header";
import { cn, formatDate, relativeDays } from "@/lib/utils";
import { scoreTone, toneText } from "@/components/ui/tone";

export function ReleaseHeader({
  bundle,
  showSummaryAction = true,
}: {
  bundle: ReleaseBundle;
  showSummaryAction?: boolean;
}) {
  const { release, report } = bundle;
  const tone = scoreTone(report.score);

  return (
    <PageHeader
      backHref="/releases"
      backLabel="All releases"
      eyebrow={
        <span className="font-mono normal-case tracking-normal text-foreground-subtle">
          v{release.version}
        </span>
      }
      title={
        <span className="flex flex-wrap items-center gap-3">
          {release.name}
          <ReleaseStatusBadge status={release.status as ReleaseStatus} />
        </span>
      }
      description={
        <span className="flex flex-col gap-2">
          <span className="flex items-center gap-1.5 text-foreground-muted">
            <CalendarClock className="h-4 w-4" aria-hidden />
            Target {formatDate(release.targetDate)} · {relativeDays(release.targetDate)}
          </span>
          <span className="max-w-2xl">{release.scopeSummary}</span>
        </span>
      }
      actions={
        <div className="flex items-center gap-4">
          <div className="flex flex-col items-end">
            <span className={cn("text-3xl font-semibold tabular-nums", toneText[tone])}>
              {report.score}
            </span>
            <RecommendationBadge recommendation={report.recommendation} />
          </div>
          {showSummaryAction && (
            <Link
              href={`/releases/${release.id}/summary`}
              className={buttonVariants({ variant: "secondary" })}
            >
              <FileText className="h-4 w-4" aria-hidden />
              Summary
            </Link>
          )}
        </div>
      }
    />
  );
}
