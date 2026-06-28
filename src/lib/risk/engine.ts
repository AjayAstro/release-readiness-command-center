import {
  ACTIVE_DEFECT_STATUSES,
  EXECUTED_TEST_STATUSES,
  type Recommendation,
} from "@/lib/domain";
import type {
  AreaCoverage,
  AreaHealth,
  ReadinessMetrics,
  ReadinessReport,
  ReleaseSnapshot,
  ScheduleInfo,
  ScoreFactor,
  SnapshotDefect,
} from "./types";

/**
 * Penalty weights for the readiness model, in score points. They are exported
 * so the logic is transparent, documented in the UI, and asserted by tests.
 * The model is fully deterministic: the same snapshot always yields the same
 * score and recommendation. There is no machine learning or hidden state.
 */
export const READINESS_WEIGHTS = {
  defect: {
    blocker: 26,
    critical: 13,
    major: 6,
    minor: 2,
    trivial: 0.5,
  },
  test: {
    failedP0: 9,
    failedP1: 5,
    failedOther: 3,
    blocked: 2.5,
    regressionFailureBonus: 3,
  },
  coverage: {
    notRunP0: 6,
    notRunP1: 3,
    executionGapMax: 14,
    uncoveredHighRiskArea: 7,
  },
  risk: {
    unmitigatedHigh: 5,
    unmitigatedMedium: 2.5,
    unmitigatedLow: 1,
  },
  schedule: {
    overdue: 6,
    imminent: 3,
  },
  manualAdjustmentClamp: 25,
} as const;

const DAY_MS = 24 * 60 * 60 * 1000;
const RECOMMENDATION_RANK: Record<Recommendation, number> = {
  not_ready: 0,
  ready_with_risks: 1,
  ready: 2,
};

function strictest(a: Recommendation, b: Recommendation): Recommendation {
  return RECOMMENDATION_RANK[a] <= RECOMMENDATION_RANK[b] ? a : b;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function isActive(defect: SnapshotDefect): boolean {
  return (ACTIVE_DEFECT_STATUSES as string[]).includes(defect.status);
}

function daysBetween(later: Date, earlier: Date): number {
  return Math.max(0, Math.floor((later.getTime() - earlier.getTime()) / DAY_MS));
}

function computeSchedule(snapshot: ReleaseSnapshot): ScheduleInfo {
  const diffDays = Math.ceil(
    (snapshot.release.targetDate.getTime() - snapshot.now.getTime()) / DAY_MS,
  );
  let proximity: ScheduleInfo["proximity"];
  if (diffDays < 0) proximity = "overdue";
  else if (diffDays <= 3) proximity = "imminent";
  else if (diffDays <= 10) proximity = "approaching";
  else proximity = "comfortable";
  return { daysToTarget: diffDays, isPastDue: diffDays < 0, proximity };
}

function buildAreaCoverage(snapshot: ReleaseSnapshot): AreaCoverage[] {
  const areas = new Set<string>();
  for (const f of snapshot.features) areas.add(f.area);
  for (const t of snapshot.tests) areas.add(t.area);
  for (const d of snapshot.defects) areas.add(d.area);

  const coverage: AreaCoverage[] = [];
  for (const area of areas) {
    const features = snapshot.features.filter((f) => f.area === area);
    const tests = snapshot.tests.filter((t) => t.area === area);
    const openDefects = snapshot.defects.filter(
      (d) => d.area === area && isActive(d),
    );
    const passed = tests.filter((t) => t.status === "passed").length;
    const failed = tests.filter((t) => t.status === "failed").length;
    const blocked = tests.filter((t) => t.status === "blocked").length;
    const notRun = tests.filter((t) => t.status === "not_run").length;
    const executed = tests.filter((t) =>
      EXECUTED_TEST_STATUSES.includes(t.status),
    ).length;
    const highRisk = features.some((f) => f.riskLevel === "high");
    const passRate = tests.length > 0 ? passed / tests.length : 0;
    const executionRate = tests.length > 0 ? executed / tests.length : 0;
    const hasBlockingDefect = openDefects.some(
      (d) => d.isBlocker || d.severity === "blocker" || d.severity === "critical",
    );

    let health: AreaHealth = "solid";
    const weakCoverage =
      (features.length > 0 && tests.length === 0) ||
      (tests.length > 0 && (passRate < 0.5 || executionRate < 0.6));
    if (hasBlockingDefect || failed > 0 || (highRisk && weakCoverage)) {
      health = "gap";
    } else if (notRun > 0 || blocked > 0 || openDefects.length > 0 || weakCoverage) {
      health = "watch";
    }

    coverage.push({
      area,
      featureCount: features.length,
      highRisk,
      testsTotal: tests.length,
      passed,
      failed,
      blocked,
      notRun,
      executed,
      passRate,
      executionRate,
      openDefects: openDefects.length,
      health,
    });
  }
  return coverage.sort((a, b) => {
    const rank: Record<AreaHealth, number> = { gap: 0, watch: 1, solid: 2 };
    if (rank[a.health] !== rank[b.health]) return rank[a.health] - rank[b.health];
    return a.area.localeCompare(b.area);
  });
}

function computeMetrics(
  snapshot: ReleaseSnapshot,
  coverage: AreaCoverage[],
): ReadinessMetrics {
  const active = snapshot.defects.filter(isActive);
  const blockers = active.filter(
    (d) => d.isBlocker || d.severity === "blocker",
  ).length;
  const criticalDefects = active.filter(
    (d) => d.severity === "critical" && !d.isBlocker,
  ).length;
  const majorDefects = active.filter((d) => d.severity === "major").length;
  const resolvedDefects = snapshot.defects.length - active.length;

  const tests = snapshot.tests;
  const testsPassed = tests.filter((t) => t.status === "passed").length;
  const testsFailed = tests.filter((t) => t.status === "failed").length;
  const testsBlocked = tests.filter((t) => t.status === "blocked").length;
  const testsNotRun = tests.filter((t) => t.status === "not_run").length;
  const testsExecuted = tests.filter((t) =>
    EXECUTED_TEST_STATUSES.includes(t.status),
  ).length;

  const p0 = tests.filter((t) => t.priority === "P0");
  const regressionFailures = tests.filter(
    (t) => t.isRegression && t.status === "failed",
  ).length;

  const oldestOpenDefectDays = active.reduce(
    (max, d) => Math.max(max, daysBetween(snapshot.now, d.reportedAt)),
    0,
  );

  const uncoveredHighRiskAreas = coverage
    .filter((c) => c.highRisk && c.health === "gap")
    .map((c) => c.area);

  return {
    blockers,
    criticalDefects,
    majorDefects,
    openDefects: active.length,
    totalDefects: snapshot.defects.length,
    resolvedDefects,
    testsTotal: tests.length,
    testsExecuted,
    testsPassed,
    testsFailed,
    testsBlocked,
    testsNotRun,
    testsRemaining: testsNotRun + testsBlocked,
    passRate: testsExecuted > 0 ? testsPassed / testsExecuted : 0,
    executionRate: tests.length > 0 ? testsExecuted / tests.length : 0,
    p0Total: p0.length,
    p0Passed: p0.filter((t) => t.status === "passed").length,
    p0Failed: p0.filter((t) => t.status === "failed").length,
    p0NotRun: p0.filter((t) => t.status === "not_run").length,
    p0Blocked: p0.filter((t) => t.status === "blocked").length,
    regressionFailures,
    highRiskAreas: coverage.filter((c) => c.highRisk).length,
    uncoveredHighRiskAreas,
    oldestOpenDefectDays,
    unmitigatedRiskFactors: snapshot.riskFactors.filter((r) => !r.mitigated).length,
  };
}

function buildFactors(
  snapshot: ReleaseSnapshot,
  metrics: ReadinessMetrics,
  coverage: AreaCoverage[],
  schedule: ScheduleInfo,
): ScoreFactor[] {
  const W = READINESS_WEIGHTS;
  const factors: ScoreFactor[] = [];
  const active = snapshot.defects.filter(isActive);

  // --- Defect penalties, grouped by severity -------------------------------
  const severityGroups: Array<{
    key: keyof typeof W.defect;
    count: number;
    label: string;
  }> = [
    { key: "blocker", count: metrics.blockers, label: "blocker" },
    { key: "critical", count: metrics.criticalDefects, label: "critical" },
    { key: "major", count: metrics.majorDefects, label: "major" },
    {
      key: "minor",
      count: active.filter((d) => d.severity === "minor").length,
      label: "minor",
    },
    {
      key: "trivial",
      count: active.filter((d) => d.severity === "trivial").length,
      label: "trivial",
    },
  ];
  for (const group of severityGroups) {
    if (group.count <= 0) continue;
    const impact = -(group.count * W.defect[group.key]);
    factors.push({
      id: `defects-${group.key}`,
      label: `${group.count} open ${group.label} ${group.count === 1 ? "defect" : "defects"}`,
      category: "defects",
      impact: round1(impact),
      detail: `Each unresolved ${group.label} defect reduces readiness by ${W.defect[group.key]} points.`,
      tone:
        group.key === "blocker" || group.key === "critical"
          ? "critical"
          : group.key === "major"
            ? "caution"
            : "info",
    });
  }

  // --- Failed tests, weighted by priority ----------------------------------
  const failedTests = snapshot.tests.filter((t) => t.status === "failed");
  if (failedTests.length > 0) {
    let impact = 0;
    for (const t of failedTests) {
      impact -=
        t.priority === "P0"
          ? W.test.failedP0
          : t.priority === "P1"
            ? W.test.failedP1
            : W.test.failedOther;
    }
    factors.push({
      id: "tests-failed",
      label: `${failedTests.length} failing ${failedTests.length === 1 ? "test" : "tests"}`,
      category: "tests",
      impact: round1(impact),
      detail: "Failing tests are weighted by priority, with P0 failures penalised most.",
      tone: "critical",
    });
  }

  if (metrics.regressionFailures > 0) {
    factors.push({
      id: "tests-regression",
      label: `${metrics.regressionFailures} regression ${metrics.regressionFailures === 1 ? "failure" : "failures"}`,
      category: "tests",
      impact: round1(-(metrics.regressionFailures * W.test.regressionFailureBonus)),
      detail: "Regression failures suggest previously working behaviour has broken.",
      tone: "critical",
    });
  }

  if (metrics.testsBlocked > 0) {
    factors.push({
      id: "tests-blocked",
      label: `${metrics.testsBlocked} blocked ${metrics.testsBlocked === 1 ? "test" : "tests"}`,
      category: "tests",
      impact: round1(-(metrics.testsBlocked * W.test.blocked)),
      detail: "Blocked tests cannot confirm behaviour and leave verification gaps.",
      tone: "caution",
    });
  }

  // --- Critical-path tests not yet executed --------------------------------
  const notRunImpact =
    metrics.p0NotRun * W.coverage.notRunP0 +
    snapshot.tests.filter((t) => t.priority === "P1" && t.status === "not_run").length *
      W.coverage.notRunP1;
  if (notRunImpact > 0) {
    const p1NotRun = snapshot.tests.filter(
      (t) => t.priority === "P1" && t.status === "not_run",
    ).length;
    const parts = [
      metrics.p0NotRun > 0 ? `${metrics.p0NotRun} P0` : null,
      p1NotRun > 0 ? `${p1NotRun} P1` : null,
    ].filter(Boolean);
    factors.push({
      id: "coverage-critical-not-run",
      label: `${parts.join(" and ")} ${parts.length === 1 ? "test" : "tests"} not executed`,
      category: "coverage",
      impact: round1(-notRunImpact),
      detail: "High priority tests on the critical path have not been run yet.",
      tone: "caution",
    });
  }

  // --- General execution gap (smooth) --------------------------------------
  if (metrics.testsTotal > 0 && metrics.executionRate < 1) {
    const gapFraction = metrics.testsNotRun / metrics.testsTotal;
    const impact = -(gapFraction * W.coverage.executionGapMax);
    if (impact <= -0.5) {
      factors.push({
        id: "coverage-execution-gap",
        label: `${Math.round(metrics.executionRate * 100)}% of tests executed`,
        category: "coverage",
        impact: round1(impact),
        detail: `${metrics.testsNotRun} of ${metrics.testsTotal} planned tests have not been run.`,
        tone: "info",
      });
    }
  }

  // --- Uncovered high-risk areas -------------------------------------------
  if (metrics.uncoveredHighRiskAreas.length > 0) {
    factors.push({
      id: "coverage-high-risk-areas",
      label: `${metrics.uncoveredHighRiskAreas.length} high-risk ${metrics.uncoveredHighRiskAreas.length === 1 ? "area" : "areas"} under-covered`,
      category: "coverage",
      impact: round1(
        -(metrics.uncoveredHighRiskAreas.length * W.coverage.uncoveredHighRiskArea),
      ),
      detail: `Weak verification in: ${metrics.uncoveredHighRiskAreas.join(", ")}.`,
      tone: "critical",
    });
  }

  // --- Unmitigated risk factors --------------------------------------------
  const unmitigated = snapshot.riskFactors.filter((r) => !r.mitigated);
  if (unmitigated.length > 0) {
    let impact = 0;
    for (const r of unmitigated) {
      impact -=
        r.severity === "high"
          ? W.risk.unmitigatedHigh
          : r.severity === "medium"
            ? W.risk.unmitigatedMedium
            : W.risk.unmitigatedLow;
    }
    factors.push({
      id: "risk-factors",
      label: `${unmitigated.length} unmitigated risk ${unmitigated.length === 1 ? "factor" : "factors"}`,
      category: "risk",
      impact: round1(impact),
      detail: "Recorded release risks that have not yet been marked as mitigated.",
      tone: "caution",
    });
  }

  // --- Schedule pressure ----------------------------------------------------
  const outstanding =
    metrics.blockers +
    metrics.criticalDefects +
    metrics.p0Failed +
    metrics.p0NotRun +
    metrics.testsFailed;
  if (outstanding > 0 && (schedule.proximity === "overdue" || schedule.proximity === "imminent")) {
    const impact =
      schedule.proximity === "overdue" ? -W.schedule.overdue : -W.schedule.imminent;
    factors.push({
      id: "schedule-pressure",
      label:
        schedule.proximity === "overdue"
          ? "Target date has passed with open work"
          : "Target date is imminent with open work",
      category: "schedule",
      impact: round1(impact),
      detail: "Little time remains to resolve outstanding defects and tests before the target date.",
      tone: "caution",
    });
  }

  return factors;
}

/**
 * Computes a complete, explainable readiness report from a release snapshot.
 * Pure and deterministic: identical input always produces identical output.
 */
export function computeReadiness(snapshot: ReleaseSnapshot): ReadinessReport {
  const schedule = computeSchedule(snapshot);
  const coverageByArea = buildAreaCoverage(snapshot);
  const metrics = computeMetrics(snapshot, coverageByArea);
  const factors = buildFactors(snapshot, metrics, coverageByArea, schedule);

  const totalPenalty = factors.reduce((sum, f) => sum + Math.min(0, f.impact), 0);
  const baseScore = clamp(Math.round(100 + totalPenalty), 0, 100);

  // Manual adjustment is applied last and surfaced as its own factor.
  const manualAdjustment = clamp(
    snapshot.release.manualRiskAdjustment,
    -READINESS_WEIGHTS.manualAdjustmentClamp,
    READINESS_WEIGHTS.manualAdjustmentClamp,
  );
  if (manualAdjustment !== 0) {
    factors.push({
      id: "manual-adjustment",
      label: `Manual adjustment ${manualAdjustment > 0 ? "+" : ""}${manualAdjustment}`,
      category: "manual",
      impact: manualAdjustment,
      detail:
        snapshot.release.manualRiskNote?.trim() ||
        "Documented adjustment applied by the release owner.",
      tone: manualAdjustment > 0 ? "ready" : "caution",
    });
  }
  const score = clamp(baseScore + manualAdjustment, 0, 100);

  // --- Hard gates cap the recommendation regardless of score ---------------
  const gateReasons: string[] = [];
  let gateCeiling: Recommendation = "ready";
  if (metrics.blockers > 0) {
    gateCeiling = "not_ready";
    gateReasons.push(
      `${metrics.blockers} open ${metrics.blockers === 1 ? "blocker" : "blockers"} must be resolved before shipping.`,
    );
  }
  if (metrics.criticalDefects > 0) {
    gateCeiling = strictest(gateCeiling, "ready_with_risks");
    gateReasons.push(
      `${metrics.criticalDefects} open critical ${metrics.criticalDefects === 1 ? "defect" : "defects"} remain.`,
    );
  }
  if (metrics.p0Failed > 0) {
    gateCeiling = strictest(gateCeiling, "ready_with_risks");
    gateReasons.push(
      `${metrics.p0Failed} P0 ${metrics.p0Failed === 1 ? "test is" : "tests are"} failing.`,
    );
  }
  if (metrics.p0NotRun > 0) {
    gateCeiling = strictest(gateCeiling, "ready_with_risks");
    gateReasons.push(
      `${metrics.p0NotRun} P0 ${metrics.p0NotRun === 1 ? "test has" : "tests have"} not been executed.`,
    );
  }
  if (metrics.testsTotal > 0 && metrics.executionRate < 0.8) {
    gateCeiling = strictest(gateCeiling, "ready_with_risks");
    gateReasons.push(
      `Only ${Math.round(metrics.executionRate * 100)}% of planned tests have been executed.`,
    );
  }

  // --- Score band -----------------------------------------------------------
  const scoreBand: Recommendation =
    score >= 80 ? "ready" : score >= 55 ? "ready_with_risks" : "not_ready";

  const recommendation = strictest(gateCeiling, scoreBand);

  let recommendationReason: string;
  if (recommendation === "ready") {
    recommendationReason =
      "All critical-path checks pass, there are no open blockers or critical defects, and the readiness score is strong.";
  } else if (gateReasons.length > 0 && RECOMMENDATION_RANK[gateCeiling] <= RECOMMENDATION_RANK[scoreBand]) {
    recommendationReason = gateReasons[0];
  } else if (recommendation === "not_ready") {
    recommendationReason = `The readiness score of ${score} is below the threshold needed to ship with confidence.`;
  } else {
    recommendationReason = `The release can ship if the remaining risks are accepted and tracked. Readiness score is ${score}.`;
  }

  // Stable ordering: largest negative impact first, manual adjustment last.
  factors.sort((a, b) => {
    if (a.category === "manual") return 1;
    if (b.category === "manual") return -1;
    return a.impact - b.impact;
  });

  return {
    releaseId: snapshot.release.id,
    score,
    baseScore,
    recommendation,
    recommendationReason,
    gateCeiling,
    gateReasons,
    scoreBand,
    factors,
    metrics,
    schedule,
    coverageByArea,
  };
}
