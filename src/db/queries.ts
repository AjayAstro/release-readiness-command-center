import { desc, eq } from "drizzle-orm";
import { db } from "./client";
import {
  activityEvents,
  defects as defectsTable,
  features as featuresTable,
  releaseDecisions,
  releases as releasesTable,
  riskFactors as riskFactorsTable,
  testCases as testCasesTable,
  type ActivityEventRow,
  type DefectRow,
  type FeatureRow,
  type ReleaseDecisionRow,
  type ReleaseRow,
  type RiskFactorRow,
  type TestCaseRow,
} from "./schema";
import { computeReadiness } from "@/lib/risk/engine";
import { reviewRelease, type AssistantReport } from "@/lib/risk/assistant";
import type {
  DefectSeverity,
  DefectStatus,
  FeatureType,
  RiskCategory,
  RiskLevel,
  TestPriority,
  TestStatus,
  TestType,
} from "@/lib/domain";
import type { ReadinessReport, ReleaseSnapshot } from "@/lib/risk/types";

export interface ReleaseBundle {
  release: ReleaseRow;
  features: FeatureRow[];
  riskFactors: RiskFactorRow[];
  tests: TestCaseRow[];
  defects: DefectRow[];
  decisions: ReleaseDecisionRow[];
  snapshot: ReleaseSnapshot;
  report: ReadinessReport;
}

function toSnapshot(
  release: ReleaseRow,
  features: FeatureRow[],
  riskFactors: RiskFactorRow[],
  tests: TestCaseRow[],
  defects: DefectRow[],
  now: Date,
): ReleaseSnapshot {
  return {
    release: {
      id: release.id,
      name: release.name,
      version: release.version,
      targetDate: release.targetDate,
      status: release.status,
      manualRiskAdjustment: release.manualRiskAdjustment,
      manualRiskNote: release.manualRiskNote,
    },
    features: features.map((f) => ({
      id: f.id,
      title: f.title,
      area: f.area,
      type: f.type as FeatureType,
      riskLevel: f.riskLevel as RiskLevel,
    })),
    riskFactors: riskFactors.map((r) => ({
      id: r.id,
      label: r.label,
      category: r.category as RiskCategory,
      severity: r.severity as RiskLevel,
      mitigated: r.mitigated,
    })),
    tests: tests.map((t) => ({
      id: t.id,
      title: t.title,
      area: t.area,
      priority: t.priority as TestPriority,
      type: t.type as TestType,
      status: t.status as TestStatus,
      isRegression: t.isRegression,
    })),
    defects: defects.map((d) => ({
      id: d.id,
      key: d.key,
      title: d.title,
      severity: d.severity as DefectSeverity,
      status: d.status as DefectStatus,
      area: d.area,
      isBlocker: d.isBlocker,
      reportedAt: d.reportedAt,
    })),
    now,
  };
}

/** Loads every release with its related data and a computed readiness report. */
export async function loadAllReleaseBundles(now = new Date()): Promise<ReleaseBundle[]> {
  const [releases, features, riskFactors, tests, defects, decisions] = await Promise.all([
    db.select().from(releasesTable),
    db.select().from(featuresTable),
    db.select().from(riskFactorsTable),
    db.select().from(testCasesTable),
    db.select().from(defectsTable),
    db.select().from(releaseDecisions),
  ]);

  const byRelease = <T extends { releaseId: string }>(rows: T[]) => {
    const map = new Map<string, T[]>();
    for (const row of rows) {
      const list = map.get(row.releaseId) ?? [];
      list.push(row);
      map.set(row.releaseId, list);
    }
    return map;
  };

  const featureMap = byRelease(features);
  const riskMap = byRelease(riskFactors);
  const testMap = byRelease(tests);
  const defectMap = byRelease(defects);
  const decisionMap = byRelease(decisions);

  const bundles = releases.map((release) => {
    const rf = featureMap.get(release.id) ?? [];
    const rk = riskMap.get(release.id) ?? [];
    const tc = testMap.get(release.id) ?? [];
    const df = defectMap.get(release.id) ?? [];
    const dc = (decisionMap.get(release.id) ?? []).sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
    );
    const snapshot = toSnapshot(release, rf, rk, tc, df, now);
    return {
      release,
      features: rf,
      riskFactors: rk,
      tests: tc,
      defects: df,
      decisions: dc,
      snapshot,
      report: computeReadiness(snapshot),
    } satisfies ReleaseBundle;
  });

  // Sort by target date ascending so list and trend logic share an order.
  return bundles.sort(
    (a, b) => a.release.targetDate.getTime() - b.release.targetDate.getTime(),
  );
}

/** Loads a single release bundle, or null if it does not exist. */
export async function getReleaseBundle(
  releaseId: string,
  now = new Date(),
): Promise<ReleaseBundle | null> {
  const release = db
    .select()
    .from(releasesTable)
    .where(eq(releasesTable.id, releaseId))
    .get();
  if (!release) return null;

  const [features, riskFactors, tests, defects, decisions] = await Promise.all([
    db.select().from(featuresTable).where(eq(featuresTable.releaseId, releaseId)),
    db.select().from(riskFactorsTable).where(eq(riskFactorsTable.releaseId, releaseId)),
    db.select().from(testCasesTable).where(eq(testCasesTable.releaseId, releaseId)),
    db.select().from(defectsTable).where(eq(defectsTable.releaseId, releaseId)),
    db
      .select()
      .from(releaseDecisions)
      .where(eq(releaseDecisions.releaseId, releaseId))
      .orderBy(desc(releaseDecisions.createdAt)),
  ]);

  const snapshot = toSnapshot(release, features, riskFactors, tests, defects, now);
  return {
    release,
    features,
    riskFactors,
    tests,
    defects,
    decisions,
    snapshot,
    report: computeReadiness(snapshot),
  };
}

export function getAssistantReport(bundle: ReleaseBundle): AssistantReport {
  return reviewRelease(bundle.snapshot, bundle.report);
}

/** Picks the release the dashboard should focus on: the soonest active one. */
export function pickCurrentBundle(bundles: ReleaseBundle[]): ReleaseBundle | null {
  if (bundles.length === 0) return null;
  const active = bundles.filter((b) =>
    ["planning", "in_qa", "staged"].includes(b.release.status),
  );
  if (active.length > 0) return active[0];
  return bundles[bundles.length - 1];
}

export interface ReleaseTrend {
  previous: ReleaseBundle;
  scoreDelta: number;
  blockerDelta: number;
  openDefectDelta: number;
  passRateDelta: number;
}

/** Computes a trend for a release against the release that precedes it. */
export function computeTrend(
  current: ReleaseBundle,
  bundles: ReleaseBundle[],
): ReleaseTrend | null {
  const index = bundles.findIndex((b) => b.release.id === current.release.id);
  if (index <= 0) return null;
  const previous = bundles[index - 1];
  return {
    previous,
    scoreDelta: current.report.score - previous.report.score,
    blockerDelta: current.report.metrics.blockers - previous.report.metrics.blockers,
    openDefectDelta:
      current.report.metrics.openDefects - previous.report.metrics.openDefects,
    passRateDelta: current.report.metrics.passRate - previous.report.metrics.passRate,
  };
}

export async function getRecentActivity(
  releaseId?: string,
  limit = 12,
): Promise<ActivityEventRow[]> {
  const base = db.select().from(activityEvents).orderBy(desc(activityEvents.createdAt));
  const rows = releaseId
    ? await db
        .select()
        .from(activityEvents)
        .where(eq(activityEvents.releaseId, releaseId))
        .orderBy(desc(activityEvents.createdAt))
        .limit(limit)
    : await base.limit(limit);
  return rows;
}

export interface DashboardData {
  current: ReleaseBundle | null;
  assistant: AssistantReport | null;
  trend: ReleaseTrend | null;
  activity: ActivityEventRow[];
  allBundles: ReleaseBundle[];
}

export async function getDashboardData(now = new Date()): Promise<DashboardData> {
  const allBundles = await loadAllReleaseBundles(now);
  const current = pickCurrentBundle(allBundles);
  if (!current) {
    return { current: null, assistant: null, trend: null, activity: [], allBundles };
  }
  const assistant = getAssistantReport(current);
  const trend = computeTrend(current, allBundles);
  const activity = await getRecentActivity(current.release.id, 10);
  return { current, assistant, trend, activity, allBundles };
}
