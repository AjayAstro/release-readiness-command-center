import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertOctagon,
  Bug,
  FlaskConical,
  Layers,
  ShieldAlert,
  ArrowRight,
  CircleCheck,
  Info,
} from "lucide-react";
import { getReleaseBundle, getAssistantReport, getRecentActivity } from "@/db/queries";
import type { DecisionState } from "@/lib/domain";
import { DECISION_STATE_LABELS } from "@/lib/domain";
import { ReleaseHeader } from "@/components/release/release-header";
import { ReleaseTabs } from "@/components/release/release-tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScoreGauge } from "@/components/ui/score-gauge";
import { StatCard } from "@/components/ui/stat-card";
import { Badge } from "@/components/ui/badge";
import { FeatureList } from "@/components/release/feature-list";
import { ActivityTimeline } from "@/components/release/activity-timeline";
import { FindingList } from "@/components/risk/finding-list";
import { timeAgo } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const bundle = await getReleaseBundle(id);
  if (!bundle) return { title: "Release not found" };
  return { title: `${bundle.release.name} v${bundle.release.version}` };
}

export default async function ReleaseOverviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const bundle = await getReleaseBundle(id);
  if (!bundle) notFound();

  const { release, report, features, riskFactors, decisions } = bundle;
  const assistant = getAssistantReport(bundle);
  const attention = assistant.findings.filter((f) => f.severity !== "low");
  const activity = await getRecentActivity(release.id, 8);
  const metrics = report.metrics;
  const latestDecision = decisions[0];

  return (
    <div>
      <ReleaseHeader bundle={bundle} />
      <ReleaseTabs releaseId={release.id} />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Readiness */}
        <Card className="flex flex-col items-center justify-center p-6 text-center">
          <ScoreGauge score={report.score} recommendation={report.recommendation} />
          <p className="mt-4 max-w-xs text-sm text-foreground-muted">
            {report.recommendationReason}
          </p>
          {report.gateReasons.length > 0 && (
            <ul className="mt-4 w-full space-y-1.5 text-left">
              {report.gateReasons.map((reason, i) => (
                <li key={i} className="flex items-start gap-2 text-xs text-critical-soft">
                  <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
                  {reason}
                </li>
              ))}
            </ul>
          )}
        </Card>

        <div className="space-y-5 lg:col-span-2">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatCard
              label="Blockers"
              value={metrics.blockers}
              icon={AlertOctagon}
              tone={metrics.blockers > 0 ? "critical" : "ready"}
              emphasis={metrics.blockers > 0}
            />
            <StatCard
              label="Open defects"
              value={metrics.openDefects}
              icon={Bug}
              tone={metrics.openDefects > 0 ? "caution" : "ready"}
            />
            <StatCard
              label="Tests passing"
              value={`${metrics.testsPassed}/${metrics.testsTotal}`}
              icon={FlaskConical}
              tone={metrics.testsFailed > 0 ? "critical" : "ready"}
            />
            <StatCard
              label="High-risk areas"
              value={metrics.highRiskAreas}
              icon={Layers}
              tone={metrics.uncoveredHighRiskAreas.length > 0 ? "critical" : "neutral"}
            />
          </div>

          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>What needs attention</CardTitle>
              <Link
                href={`/releases/${release.id}/risk`}
                className="inline-flex items-center gap-1 text-sm text-brand-soft hover:text-brand"
              >
                Full risk review <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </CardHeader>
            <CardContent className="pt-1">
              <FindingList findings={attention} compact limit={4} />
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>Scope</CardTitle>
              <Badge tone="neutral">{features.length} items</Badge>
            </CardHeader>
            <CardContent className="pt-1">
              <FeatureList features={features} />
            </CardContent>
          </Card>

          {(release.releaseNotes || release.riskNotes) && (
            <Card>
              <CardHeader>
                <CardTitle>Notes</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 pt-1 text-sm text-foreground-muted">
                {release.releaseNotes && (
                  <div>
                    <p className="mb-1 font-medium text-foreground">Release notes</p>
                    <p className="whitespace-pre-line">{release.releaseNotes}</p>
                  </div>
                )}
                {release.riskNotes && (
                  <div>
                    <p className="mb-1 font-medium text-foreground">Risk notes</p>
                    <p className="whitespace-pre-line">{release.riskNotes}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>Decision</CardTitle>
            </CardHeader>
            <CardContent className="pt-1">
              {latestDecision ? (
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <CircleCheck className="h-5 w-5 text-ready" aria-hidden />
                    <span className="text-sm font-medium text-foreground">
                      {DECISION_STATE_LABELS[latestDecision.decision as DecisionState]}
                    </span>
                  </div>
                  <p className="text-xs text-foreground-muted">
                    Score {latestDecision.scoreSnapshot} · {latestDecision.decidedBy} ·{" "}
                    {timeAgo(latestDecision.createdAt)}
                  </p>
                  {latestDecision.notes && (
                    <p className="text-sm text-foreground-muted">{latestDecision.notes}</p>
                  )}
                  <Link
                    href={`/releases/${release.id}/summary`}
                    className="inline-flex items-center gap-1 pt-1 text-sm text-brand-soft hover:text-brand"
                  >
                    View summary <ArrowRight className="h-4 w-4" aria-hidden />
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-start gap-2 text-sm text-foreground-muted">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-info" aria-hidden />
                    No ship decision recorded yet.
                  </div>
                  <Link
                    href={`/releases/${release.id}/summary`}
                    className="inline-flex items-center gap-1 text-sm text-brand-soft hover:text-brand"
                  >
                    Record a decision <ArrowRight className="h-4 w-4" aria-hidden />
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>Risk factors</CardTitle>
              <Badge tone={riskFactors.some((r) => !r.mitigated) ? "caution" : "ready"}>
                {riskFactors.filter((r) => r.mitigated).length}/{riskFactors.length} mitigated
              </Badge>
            </CardHeader>
            <CardContent className="pt-1">
              {riskFactors.length === 0 ? (
                <p className="text-sm text-foreground-muted">No risk factors recorded.</p>
              ) : (
                <ul className="space-y-2">
                  {riskFactors.map((rf) => (
                    <li key={rf.id} className="flex items-start gap-2 text-sm">
                      <span
                        className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${rf.mitigated ? "bg-ready" : "bg-caution"}`}
                        aria-hidden
                      />
                      <span className={rf.mitigated ? "text-foreground-subtle line-through" : "text-foreground"}>
                        {rf.label}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              <Link
                href={`/releases/${release.id}/risk`}
                className="mt-3 inline-flex items-center gap-1 text-sm text-brand-soft hover:text-brand"
              >
                Manage risk <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </CardContent>
          </Card>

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
