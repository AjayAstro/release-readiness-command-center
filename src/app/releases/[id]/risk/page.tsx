import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ShieldAlert, ShieldCheck } from "lucide-react";
import { getReleaseBundle, getAssistantReport } from "@/db/queries";
import type { RiskCategory, RiskLevel } from "@/lib/domain";
import { RISK_CATEGORY_LABELS } from "@/lib/domain";
import { ReleaseHeader } from "@/components/release/release-header";
import { ReleaseTabs } from "@/components/release/release-tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScoreGauge } from "@/components/ui/score-gauge";
import { RecommendationBadge, RiskLevelBadge } from "@/components/ui/status";
import { EmptyState } from "@/components/ui/empty-state";
import { AssistantPanel } from "@/components/risk/assistant-panel";
import { ReadinessBreakdown } from "@/components/risk/readiness-breakdown";
import { CoverageList } from "@/components/risk/coverage-list";
import { ManualAdjustmentForm } from "@/components/risk/manual-adjustment-form";
import { RiskFactorToggle } from "@/components/risk/risk-factor-toggle";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const bundle = await getReleaseBundle(id);
  return { title: bundle ? `Risk · ${bundle.release.name}` : "Risk" };
}

export default async function RiskPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const bundle = await getReleaseBundle(id);
  if (!bundle) notFound();

  const { release, report, riskFactors } = bundle;
  const assistant = getAssistantReport(bundle);

  return (
    <div>
      <ReleaseHeader bundle={bundle} />
      <ReleaseTabs releaseId={release.id} />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <AssistantPanel report={assistant} />

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>How the score is calculated</CardTitle>
              </CardHeader>
              <CardContent className="pt-1">
                <ReadinessBreakdown report={report} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Coverage by area</CardTitle>
              </CardHeader>
              <CardContent className="pt-1">
                <CoverageList areas={report.coverageByArea} />
              </CardContent>
            </Card>
          </div>
        </div>

        <div className="space-y-5">
          <Card className="flex flex-col items-center p-6 text-center">
            <ScoreGauge
              score={report.score}
              recommendation={report.recommendation}
              size={176}
            />
            <div className="mt-3">
              <RecommendationBadge recommendation={report.recommendation} />
            </div>
            <p className="mt-3 text-sm text-foreground-muted">{report.recommendationReason}</p>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Readiness adjustment</CardTitle>
            </CardHeader>
            <CardContent className="pt-1">
              <ManualAdjustmentForm
                releaseId={release.id}
                value={release.manualRiskAdjustment}
                note={release.manualRiskNote}
              />
            </CardContent>
          </Card>
        </div>
      </div>

      <Card className="mt-5">
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>Risk factors</CardTitle>
          <Badge tone={riskFactors.some((r) => !r.mitigated) ? "caution" : "ready"}>
            {riskFactors.filter((r) => r.mitigated).length}/{riskFactors.length} mitigated
          </Badge>
        </CardHeader>
        <CardContent className="pt-1">
          {riskFactors.length === 0 ? (
            <EmptyState
              icon={ShieldCheck}
              title="No risk factors recorded"
              description="Capture qualitative risks during release creation to track and mitigate them here."
            />
          ) : (
            <ul className="space-y-3">
              {riskFactors.map((rf) => (
                <li
                  key={rf.id}
                  className="flex flex-col gap-3 rounded-xl border border-border bg-surface-inset/40 p-4 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <ShieldAlert
                        className={
                          rf.mitigated ? "h-4 w-4 text-ready" : "h-4 w-4 text-caution"
                        }
                        aria-hidden
                      />
                      <span className="text-sm font-medium text-foreground">{rf.label}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="neutral">
                        {RISK_CATEGORY_LABELS[rf.category as RiskCategory]}
                      </Badge>
                      <RiskLevelBadge level={rf.severity as RiskLevel} />
                    </div>
                    {rf.note && <p className="text-xs text-foreground-muted">{rf.note}</p>}
                  </div>
                  <RiskFactorToggle id={rf.id} mitigated={rf.mitigated} />
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
