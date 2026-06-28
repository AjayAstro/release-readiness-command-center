import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Bug } from "lucide-react";
import { getReleaseBundle } from "@/db/queries";
import type { DefectStatus } from "@/lib/domain";
import { ACTIVE_DEFECT_STATUSES } from "@/lib/domain";
import { ReleaseHeader } from "@/components/release/release-header";
import { ReleaseTabs } from "@/components/release/release-tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatCard } from "@/components/ui/stat-card";
import { EmptyState } from "@/components/ui/empty-state";
import { DefectTable } from "@/components/defect/defect-table";
import { AddDefectForm } from "@/components/defect/add-defect-form";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const bundle = await getReleaseBundle(id);
  return { title: bundle ? `Defects · ${bundle.release.name}` : "Defects" };
}

export default async function DefectsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const bundle = await getReleaseBundle(id);
  if (!bundle) notFound();

  const { release, defects, report } = bundle;
  const m = report.metrics;
  const now = new Date();
  const active = defects.filter((d) => ACTIVE_DEFECT_STATUSES.includes(d.status as DefectStatus));
  const oldest = active.reduce(
    (max, d) => Math.max(max, Math.floor((now.getTime() - d.reportedAt.getTime()) / 86_400_000)),
    0,
  );

  return (
    <div>
      <ReleaseHeader bundle={bundle} />
      <ReleaseTabs releaseId={release.id} />

      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard
          label="Blockers"
          value={m.blockers}
          tone={m.blockers > 0 ? "critical" : "ready"}
          emphasis={m.blockers > 0}
        />
        <StatCard
          label="Critical"
          value={m.criticalDefects}
          tone={m.criticalDefects > 0 ? "critical" : "ready"}
        />
        <StatCard
          label="Open total"
          value={m.openDefects}
          tone={m.openDefects > 0 ? "caution" : "ready"}
          hint={`${m.resolvedDefects} resolved`}
        />
        <StatCard
          label="Oldest open"
          value={active.length > 0 ? `${oldest}d` : "0"}
          tone={oldest >= 10 ? "caution" : "neutral"}
        />
      </div>

      <div className="mb-5">
        <AddDefectForm releaseId={release.id} />
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>Defects</CardTitle>
          <span className="text-sm text-foreground-muted">
            {defects.length} total · {m.openDefects} open
          </span>
        </CardHeader>
        <CardContent className="pt-1">
          {defects.length === 0 ? (
            <EmptyState
              icon={Bug}
              title="No defects logged"
              description="Track bugs and blockers here. Severity and status feed directly into the readiness score."
            />
          ) : (
            <DefectTable defects={defects} now={now} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
