import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FlaskConical } from "lucide-react";
import { getReleaseBundle } from "@/db/queries";
import { ReleaseHeader } from "@/components/release/release-header";
import { ReleaseTabs } from "@/components/release/release-tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatCard } from "@/components/ui/stat-card";
import { SegmentBar } from "@/components/ui/progress";
import { EmptyState } from "@/components/ui/empty-state";
import { TestTable } from "@/components/test/test-table";
import { AddTestForm } from "@/components/test/add-test-form";
import { CoverageList } from "@/components/risk/coverage-list";
import { percent } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const bundle = await getReleaseBundle(id);
  return { title: bundle ? `Tests · ${bundle.release.name}` : "Tests" };
}

export default async function TestsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const bundle = await getReleaseBundle(id);
  if (!bundle) notFound();

  const { release, tests, report } = bundle;
  const m = report.metrics;

  return (
    <div>
      <ReleaseHeader bundle={bundle} />
      <ReleaseTabs releaseId={release.id} />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>Execution progress</CardTitle>
              <span className="text-sm text-foreground-muted">
                {m.testsExecuted}/{m.testsTotal} executed · {percent(m.passRate)} passing
              </span>
            </CardHeader>
            <CardContent className="space-y-4 pt-1">
              <SegmentBar
                segments={[
                  { value: m.testsPassed, tone: "ready", label: "Passed" },
                  { value: m.testsFailed, tone: "critical", label: "Failed" },
                  { value: m.testsBlocked, tone: "caution", label: "Blocked" },
                  { value: m.testsNotRun, tone: "neutral", label: "Not run" },
                ]}
              />
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <StatCard label="Passed" value={m.testsPassed} tone="ready" />
                <StatCard label="Failed" value={m.testsFailed} tone={m.testsFailed > 0 ? "critical" : "neutral"} />
                <StatCard label="Blocked" value={m.testsBlocked} tone={m.testsBlocked > 0 ? "caution" : "neutral"} />
                <StatCard label="Not run" value={m.testsNotRun} tone="neutral" />
              </div>
            </CardContent>
          </Card>

          <AddTestForm releaseId={release.id} />

          <Card>
            <CardHeader>
              <CardTitle>Test cases</CardTitle>
            </CardHeader>
            <CardContent className="pt-1">
              {tests.length === 0 ? (
                <EmptyState
                  icon={FlaskConical}
                  title="No test cases yet"
                  description="Add the tests that verify this release, then record their results here."
                />
              ) : (
                <TestTable tests={tests} />
              )}
            </CardContent>
          </Card>
        </div>

        <Card className="h-fit">
          <CardHeader>
            <CardTitle>Coverage by area</CardTitle>
          </CardHeader>
          <CardContent className="pt-1">
            <CoverageList areas={report.coverageByArea} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
