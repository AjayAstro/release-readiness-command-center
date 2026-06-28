import Link from "next/link";
import {
  ShieldAlert,
  Bug,
  FlaskConical,
  AlertOctagon,
  Layers,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  Rocket,
} from "lucide-react";
import { getDashboardData } from "@/db/queries";
import type { ReleaseStatus } from "@/lib/domain";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { ScoreGauge } from "@/components/ui/score-gauge";
import { StatCard } from "@/components/ui/stat-card";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { ReleaseStatusBadge } from "@/components/ui/status";
import { ReleaseCard } from "@/components/release/release-card";
import { ActivityTimeline } from "@/components/release/activity-timeline";
import { TrendCard } from "@/components/dashboard/trend-card";
import { FindingList } from "@/components/risk/finding-list";
import { formatDate, relativeDays } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ reset?: string }>;
}) {
  const { reset } = await searchParams;
  const { current, assistant, trend, activity, allBundles } = await getDashboardData();

  if (!current || !assistant) {
    return (
      <div>
        <PageHeader
          eyebrow="Release Readiness"
          title="Are we ready to release?"
          description="Create your first release candidate to start tracking readiness, risk, tests and defects."
        />
        <EmptyState
          icon={Rocket}
          title="No releases yet"
          description="Spin up a release candidate, or load the seeded demo workspace from Settings to explore a populated example."
        >
          <div className="mt-2 flex gap-2">
            <Link href="/releases/new" className={buttonVariants({ variant: "primary" })}>
              Create a release
            </Link>
            <Link href="/settings" className={buttonVariants({ variant: "secondary" })}>
              Load demo data
            </Link>
          </div>
        </EmptyState>
      </div>
    );
  }

  const { release, report } = current;
  const metrics = report.metrics;
  const attention = assistant.findings.filter((f) => f.severity !== "low");

  return (
    <div>
      {reset && (
        <div className="no-print mb-6 flex items-center gap-2 rounded-xl border border-ready/25 bg-ready-surface px-4 py-3 text-sm text-ready-soft">
          <CheckCircle2 className="h-4 w-4" aria-hidden />
          Demo workspace reset. You are looking at fresh seeded data.
        </div>
      )}

      <PageHeader
        eyebrow="Release command center"
        title="Are we ready to release?"
        description={
          <>
            Tracking <span className="font-medium text-foreground">{release.name}</span>{" "}
            <span className="font-mono text-foreground-subtle">v{release.version}</span>, targeted
            for {formatDate(release.targetDate)} ({relativeDays(release.targetDate)}).
          </>
        }
        actions={
          <>
            <Link
              href={`/releases/${release.id}`}
              className={buttonVariants({ variant: "secondary" })}
            >
              Open workspace
            </Link>
            <Link
              href={`/releases/${release.id}/summary`}
              className={buttonVariants({ variant: "primary" })}
            >
              Readiness summary
            </Link>
          </>
        }
      />

      {/* Hero: readiness + what needs attention */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card className="flex flex-col items-center justify-center p-6 text-center">
          <ScoreGauge score={report.score} recommendation={report.recommendation} />
          <p className="mt-4 max-w-xs text-sm text-foreground-muted">
            {report.recommendationReason}
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <ReleaseStatusBadge status={release.status as ReleaseStatus} />
            {report.schedule.isPastDue ? (
              <Badge tone="critical">Past target date</Badge>
            ) : (
              <Badge tone="neutral">{relativeDays(release.targetDate)}</Badge>
            )}
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-caution" aria-hidden />
              <CardTitle>What needs attention now</CardTitle>
            </div>
            <Link
              href={`/releases/${release.id}/risk`}
              className="inline-flex items-center gap-1 text-sm text-brand-soft hover:text-brand"
            >
              Risk review <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </CardHeader>
          <CardContent className="pt-1">
            {attention.length > 0 ? (
              <FindingList findings={attention} compact limit={4} />
            ) : (
              <div className="flex items-center gap-3 rounded-xl border border-ready/25 bg-ready-surface px-4 py-3 text-sm text-ready-soft">
                <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden />
                <span>No high or medium findings. This release looks clean.</span>
              </div>
            )}
            <div className="mt-4 flex items-center gap-2 text-xs text-foreground-subtle">
              <Sparkles className="h-3.5 w-3.5 text-brand-soft" aria-hidden />
              <span>
                {assistant.summary.high} high · {assistant.summary.medium} medium ·{" "}
                {assistant.summary.low} low findings from the rule-based Risk Review Assistant.
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Key metrics */}
      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <StatCard
          label="Blockers"
          value={metrics.blockers}
          icon={AlertOctagon}
          tone={metrics.blockers > 0 ? "critical" : "ready"}
          emphasis={metrics.blockers > 0}
          hint={metrics.blockers > 0 ? "Must resolve to ship" : "None open"}
        />
        <StatCard
          label="Critical defects"
          value={metrics.criticalDefects}
          icon={Bug}
          tone={metrics.criticalDefects > 0 ? "critical" : "ready"}
          hint="Open and unresolved"
        />
        <StatCard
          label="Open defects"
          value={metrics.openDefects}
          icon={Bug}
          tone={metrics.openDefects > 0 ? "caution" : "ready"}
          hint={`${metrics.resolvedDefects} resolved`}
        />
        <StatCard
          label="Tests remaining"
          value={metrics.testsRemaining}
          icon={FlaskConical}
          tone={metrics.testsRemaining > 0 ? "caution" : "ready"}
          hint={`${metrics.testsExecuted}/${metrics.testsTotal} executed`}
        />
        <StatCard
          label="High-risk areas"
          value={metrics.highRiskAreas}
          icon={Layers}
          tone={metrics.uncoveredHighRiskAreas.length > 0 ? "critical" : "neutral"}
          hint={`${metrics.uncoveredHighRiskAreas.length} under-covered`}
        />
      </div>

      {/* Releases + context */}
      <div className="mt-8 grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-foreground">Release portfolio</h2>
            <Link
              href="/releases"
              className="inline-flex items-center gap-1 text-sm text-brand-soft hover:text-brand"
            >
              All releases <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {allBundles
              .slice()
              .reverse()
              .map((bundle) => (
                <ReleaseCard key={bundle.release.id} bundle={bundle} />
              ))}
          </div>
        </div>

        <div className="space-y-5">
          {trend && (
            <Card>
              <CardHeader>
                <CardTitle>Trend</CardTitle>
              </CardHeader>
              <CardContent className="pt-1">
                <TrendCard trend={trend} />
              </CardContent>
            </Card>
          )}
          <Card>
            <CardHeader>
              <CardTitle>Recent activity</CardTitle>
            </CardHeader>
            <CardContent className="pt-1">
              <ActivityTimeline events={activity} />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
