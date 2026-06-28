import { describe, it, expect } from "vitest";
import { computeReadiness, READINESS_WEIGHTS } from "../engine";
import type {
  ReleaseSnapshot,
  SnapshotDefect,
  SnapshotTest,
  SnapshotFeature,
  SnapshotRiskFactor,
} from "../types";

const NOW = new Date("2026-07-01T00:00:00Z");

function snapshot(overrides: Partial<ReleaseSnapshot> = {}): ReleaseSnapshot {
  return {
    release: {
      id: "rel-1",
      name: "Test Release",
      version: "1.0.0",
      targetDate: new Date("2026-07-15T00:00:00Z"),
      status: "in_qa",
      manualRiskAdjustment: 0,
      manualRiskNote: null,
    },
    features: [],
    riskFactors: [],
    tests: [],
    defects: [],
    now: NOW,
    ...overrides,
  };
}

function test(over: Partial<SnapshotTest> = {}): SnapshotTest {
  return {
    id: Math.random().toString(36).slice(2),
    title: "A test",
    area: "Checkout",
    priority: "P2",
    type: "functional",
    status: "passed",
    isRegression: false,
    ...over,
  };
}

function defect(over: Partial<SnapshotDefect> = {}): SnapshotDefect {
  return {
    id: Math.random().toString(36).slice(2),
    key: "DEF-1",
    title: "A defect",
    severity: "major",
    status: "open",
    area: "Checkout",
    isBlocker: false,
    reportedAt: new Date("2026-06-25T00:00:00Z"),
    ...over,
  };
}

function feature(over: Partial<SnapshotFeature> = {}): SnapshotFeature {
  return {
    id: Math.random().toString(36).slice(2),
    title: "A feature",
    area: "Checkout",
    type: "feature",
    riskLevel: "medium",
    ...over,
  };
}

function risk(over: Partial<SnapshotRiskFactor> = {}): SnapshotRiskFactor {
  return {
    id: Math.random().toString(36).slice(2),
    label: "A risk",
    category: "scope",
    severity: "medium",
    mitigated: false,
    ...over,
  };
}

describe("computeReadiness scoring", () => {
  it("a clean release with passing critical tests scores 100 and is ready", () => {
    const report = computeReadiness(
      snapshot({
        tests: [
          test({ priority: "P0", status: "passed", area: "Checkout" }),
          test({ priority: "P0", status: "passed", area: "Payments" }),
          test({ priority: "P1", status: "passed" }),
        ],
      }),
    );
    expect(report.score).toBe(100);
    expect(report.recommendation).toBe("ready");
    expect(report.factors).toHaveLength(0);
  });

  it("an empty release defaults to a perfect score and ready", () => {
    const report = computeReadiness(snapshot());
    expect(report.score).toBe(100);
    expect(report.recommendation).toBe("ready");
  });

  it("subtracts the documented weight for each open major defect", () => {
    const report = computeReadiness(
      snapshot({
        tests: [test({ priority: "P0", status: "passed" })],
        defects: [defect({ severity: "major" }), defect({ severity: "major", key: "DEF-2" })],
      }),
    );
    expect(report.baseScore).toBe(100 - 2 * READINESS_WEIGHTS.defect.major);
  });

  it("never returns a score below 0 or above 100", () => {
    const manyBlockers = Array.from({ length: 12 }, (_, i) =>
      defect({ severity: "blocker", isBlocker: true, key: `DEF-${i}` }),
    );
    const low = computeReadiness(snapshot({ defects: manyBlockers }));
    expect(low.score).toBeGreaterThanOrEqual(0);
    expect(low.score).toBe(0);

    const high = computeReadiness(
      snapshot({ release: { ...snapshot().release, manualRiskAdjustment: 25 } }),
    );
    expect(high.score).toBeLessThanOrEqual(100);
  });
});

describe("hard gates", () => {
  it("caps the recommendation at not ready when a blocker is open", () => {
    const report = computeReadiness(
      snapshot({
        tests: [test({ priority: "P0", status: "passed" })],
        defects: [defect({ severity: "blocker", isBlocker: true })],
      }),
    );
    expect(report.recommendation).toBe("not_ready");
    expect(report.gateReasons.join(" ")).toMatch(/blocker/i);
  });

  it("caps at ready with risks when a critical defect is open", () => {
    const report = computeReadiness(
      snapshot({
        tests: [test({ priority: "P0", status: "passed" })],
        defects: [defect({ severity: "critical" })],
      }),
    );
    expect(report.recommendation).not.toBe("ready");
    expect(report.gateCeiling).toBe("ready_with_risks");
  });

  it("caps at ready with risks when a P0 test is failing", () => {
    const report = computeReadiness(
      snapshot({ tests: [test({ priority: "P0", status: "failed" })] }),
    );
    expect(report.recommendation).not.toBe("ready");
    expect(report.gateReasons.join(" ")).toMatch(/P0/);
  });

  it("caps at ready with risks when a P0 test has not run", () => {
    const report = computeReadiness(
      snapshot({
        tests: [
          test({ priority: "P0", status: "not_run" }),
          test({ priority: "P0", status: "passed" }),
          test({ priority: "P1", status: "passed" }),
          test({ priority: "P2", status: "passed" }),
          test({ priority: "P2", status: "passed" }),
        ],
      }),
    );
    expect(report.gateCeiling).toBe("ready_with_risks");
  });

  it("caps at ready with risks when execution is below 80 percent", () => {
    const report = computeReadiness(
      snapshot({
        tests: [
          test({ priority: "P1", status: "passed" }),
          test({ priority: "P1", status: "not_run" }),
        ],
      }),
    );
    expect(report.metrics.executionRate).toBeLessThan(0.8);
    expect(report.gateCeiling).toBe("ready_with_risks");
  });
});

describe("manual adjustment", () => {
  it("clamps the manual adjustment to the allowed range", () => {
    const report = computeReadiness(
      snapshot({
        release: { ...snapshot().release, manualRiskAdjustment: 100 },
      }),
    );
    const manual = report.factors.find((f) => f.category === "manual");
    expect(manual?.impact).toBe(READINESS_WEIGHTS.manualAdjustmentClamp);
  });

  it("applies a negative manual adjustment to lower the score", () => {
    const base = computeReadiness(
      snapshot({ tests: [test({ priority: "P0", status: "passed" })] }),
    );
    const adjusted = computeReadiness(
      snapshot({
        tests: [test({ priority: "P0", status: "passed" })],
        release: { ...snapshot().release, manualRiskAdjustment: -10 },
      }),
    );
    expect(adjusted.score).toBe(base.score - 10);
  });
});

describe("metrics and coverage", () => {
  it("counts blockers, open defects and remaining tests correctly", () => {
    const report = computeReadiness(
      snapshot({
        tests: [
          test({ status: "passed" }),
          test({ status: "not_run" }),
          test({ status: "blocked" }),
        ],
        defects: [
          defect({ severity: "blocker", isBlocker: true }),
          defect({ severity: "major", status: "open", key: "DEF-2" }),
          defect({ severity: "minor", status: "resolved", key: "DEF-3" }),
        ],
      }),
    );
    expect(report.metrics.blockers).toBe(1);
    expect(report.metrics.openDefects).toBe(2);
    expect(report.metrics.resolvedDefects).toBe(1);
    expect(report.metrics.testsRemaining).toBe(2); // not_run + blocked
  });

  it("marks a high-risk area with failing tests as a coverage gap", () => {
    const report = computeReadiness(
      snapshot({
        features: [feature({ area: "Payments", riskLevel: "high" })],
        tests: [test({ area: "Payments", priority: "P0", status: "failed" })],
      }),
    );
    const payments = report.coverageByArea.find((c) => c.area === "Payments");
    expect(payments?.health).toBe("gap");
    expect(report.metrics.uncoveredHighRiskAreas).toContain("Payments");
  });

  it("treats unmitigated risk factors as a penalty", () => {
    const withRisk = computeReadiness(
      snapshot({
        tests: [test({ priority: "P0", status: "passed" })],
        riskFactors: [risk({ severity: "high", mitigated: false })],
      }),
    );
    const withoutRisk = computeReadiness(
      snapshot({
        tests: [test({ priority: "P0", status: "passed" })],
        riskFactors: [risk({ severity: "high", mitigated: true })],
      }),
    );
    expect(withRisk.score).toBeLessThan(withoutRisk.score);
  });
});

describe("schedule", () => {
  it("flags an overdue release", () => {
    const report = computeReadiness(
      snapshot({
        release: { ...snapshot().release, targetDate: new Date("2026-06-20T00:00:00Z") },
      }),
    );
    expect(report.schedule.isPastDue).toBe(true);
    expect(report.schedule.proximity).toBe("overdue");
  });

  it("classifies an imminent release", () => {
    const report = computeReadiness(
      snapshot({
        release: { ...snapshot().release, targetDate: new Date("2026-07-02T00:00:00Z") },
      }),
    );
    expect(report.schedule.proximity).toBe("imminent");
  });
});

describe("determinism", () => {
  it("produces identical output for identical input", () => {
    const input = snapshot({
      tests: [test({ priority: "P0", status: "failed" }), test({ status: "blocked" })],
      defects: [defect({ severity: "critical" })],
    });
    const a = computeReadiness(input);
    const b = computeReadiness(input);
    expect(JSON.stringify(a)).toEqual(JSON.stringify(b));
  });
});
