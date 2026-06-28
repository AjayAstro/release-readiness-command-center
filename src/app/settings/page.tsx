import type { Metadata } from "next";
import { Database, RefreshCw, Gauge, Info } from "lucide-react";
import { loadAllReleaseBundles } from "@/db/queries";
import { isEphemeral } from "@/db/client";
import { READINESS_WEIGHTS } from "@/lib/risk/engine";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ResetDemoButton } from "@/components/settings/reset-demo-button";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Settings",
  description: "Workspace settings and demo data.",
};

export default async function SettingsPage() {
  const bundles = await loadAllReleaseBundles();
  const ephemeral = isEphemeral();
  const totals = bundles.reduce(
    (acc, b) => {
      acc.tests += b.tests.length;
      acc.defects += b.defects.length;
      acc.features += b.features.length;
      return acc;
    },
    { tests: 0, defects: 0, features: 0 },
  );

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        eyebrow="Workspace"
        title="Settings"
        description="Manage the seeded demo workspace and review how readiness is calculated."
      />

      <div className="space-y-5">
        <Card>
          <CardHeader className="flex-row items-center gap-2">
            <RefreshCw className="h-5 w-5 text-brand-soft" aria-hidden />
            <CardTitle>Demo data</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 pt-1">
            <p className="text-sm text-foreground-muted">
              Reset the workspace back to the seeded demo. This replaces all releases, tests,
              defects, risks and decisions with a fresh, coherent example. Useful after exploring
              or before taking screenshots.
            </p>
            <ResetDemoButton />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center gap-2">
            <Database className="h-5 w-5 text-info" aria-hidden />
            <CardTitle>Storage</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={ephemeral ? "caution" : "ready"} dot>
                {ephemeral ? "Ephemeral in-memory" : "Persistent local SQLite"}
              </Badge>
            </div>
            <p className="text-sm text-foreground-muted">
              {ephemeral
                ? "No DATABASE_URL is set, so this instance uses an in-memory database that is seeded on startup. It is ideal for a hosted demo. Changes are not persisted across restarts."
                : "A local SQLite file backs this workspace, so your changes persist between runs."}
            </p>
            <div className="grid grid-cols-3 gap-3">
              <Stat label="Releases" value={bundles.length} />
              <Stat label="Tests" value={totals.tests} />
              <Stat label="Defects" value={totals.defects} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center gap-2">
            <Gauge className="h-5 w-5 text-brand-soft" aria-hidden />
            <CardTitle>How readiness is calculated</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 pt-1 text-sm text-foreground-muted">
            <p>
              The readiness score starts at 100 and deterministic penalties are subtracted for open
              defects, failing or unexecuted tests, weak coverage of high-risk areas, unmitigated
              risks and schedule pressure. A manual adjustment can nudge the result with a
              documented rationale.
            </p>
            <ul className="space-y-1.5">
              <WeightRow label="Open blocker defect" value={`-${READINESS_WEIGHTS.defect.blocker}`} />
              <WeightRow label="Open critical defect" value={`-${READINESS_WEIGHTS.defect.critical}`} />
              <WeightRow label="Failing P0 test" value={`-${READINESS_WEIGHTS.test.failedP0}`} />
              <WeightRow label="Under-covered high-risk area" value={`-${READINESS_WEIGHTS.coverage.uncoveredHighRiskArea}`} />
            </ul>
            <p className="flex items-start gap-2 rounded-lg border border-border bg-surface-inset/50 p-3 text-xs">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-info" aria-hidden />
              Hard gates override the score: any open blocker caps the recommendation at Not ready,
              and open criticals, failing or unrun P0 tests, or low execution cap it at Ready with
              risks. The model is fully rule-based with no machine learning.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-border bg-surface-inset/40 p-3 text-center">
      <p className="text-xl font-semibold tabular-nums text-foreground">{value}</p>
      <p className="text-xs text-foreground-subtle">{label}</p>
    </div>
  );
}

function WeightRow({ label, value }: { label: string; value: string }) {
  return (
    <li className="flex items-center justify-between border-b border-border/50 pb-1.5 last:border-0">
      <span className="text-foreground">{label}</span>
      <span className="font-mono text-critical">{value}</span>
    </li>
  );
}
