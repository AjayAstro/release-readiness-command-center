import { describe, it, expect } from "vitest";
import { computeReadiness } from "../engine";
import { reviewRelease } from "../assistant";
import type { ReleaseSnapshot } from "../types";

/**
 * A fast smoke test over a representative release. Catches gross regressions in
 * the readiness engine and assistant without exercising every branch.
 */
const REPRESENTATIVE: ReleaseSnapshot = {
  release: {
    id: "rel-smoke",
    name: "Smoke Release",
    version: "3.1.0",
    targetDate: new Date("2026-07-10T00:00:00Z"),
    status: "in_qa",
    manualRiskAdjustment: -2,
    manualRiskNote: "Caution",
  },
  features: [
    { id: "f1", title: "Pay", area: "Payments", type: "feature", riskLevel: "high" },
    { id: "f2", title: "Search", area: "Search", type: "improvement", riskLevel: "low" },
  ],
  riskFactors: [
    { id: "r1", label: "Money movement", category: "data", severity: "high", mitigated: false },
  ],
  tests: [
    { id: "t1", title: "Pay e2e", area: "Payments", priority: "P0", type: "e2e", status: "failed", isRegression: true },
    { id: "t2", title: "Search", area: "Search", priority: "P2", type: "functional", status: "passed", isRegression: false },
    { id: "t3", title: "Refund", area: "Payments", priority: "P1", type: "functional", status: "not_run", isRegression: false },
  ],
  defects: [
    { id: "d1", key: "DEF-501", title: "Double charge", severity: "blocker", status: "open", area: "Payments", isBlocker: true, reportedAt: new Date("2026-06-20T00:00:00Z") },
  ],
  now: new Date("2026-07-01T00:00:00Z"),
};

describe("smoke", () => {
  it("computes a coherent readiness report", () => {
    const report = computeReadiness(REPRESENTATIVE);
    expect(report.score).toBeGreaterThanOrEqual(0);
    expect(report.score).toBeLessThanOrEqual(100);
    expect(report.recommendation).toBe("not_ready");
    expect(report.metrics.blockers).toBe(1);
    expect(report.coverageByArea.length).toBeGreaterThan(0);
  });

  it("produces an assistant review with findings and actions", () => {
    const report = computeReadiness(REPRESENTATIVE);
    const assistant = reviewRelease(REPRESENTATIVE, report);
    expect(assistant.findings.length).toBeGreaterThan(0);
    expect(assistant.nextActions.length).toBeGreaterThan(0);
    expect(assistant.summary.high).toBeGreaterThan(0);
  });
});
