import { describe, it, expect } from "vitest";
import { computeReadiness } from "../engine";
import { reviewRelease } from "../assistant";
import type { ReleaseSnapshot, SnapshotTest, SnapshotDefect } from "../types";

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

function review(snap: ReleaseSnapshot) {
  return reviewRelease(snap, computeReadiness(snap));
}

describe("Risk Review Assistant", () => {
  it("labels itself as rule-based with no language model", () => {
    const report = review(snapshot());
    expect(report.methodology.toLowerCase()).toContain("rule-based");
    expect(report.methodology.toLowerCase()).toContain("no language model");
  });

  it("raises a high finding for an open blocker with evidence", () => {
    const report = review(
      snapshot({
        defects: [
          defect({ key: "DEF-9", title: "Data loss", severity: "blocker", isBlocker: true }),
        ],
      }),
    );
    const finding = report.findings.find((f) => f.id === "open-blockers");
    expect(finding).toBeDefined();
    expect(finding?.severity).toBe("high");
    expect(finding?.evidence.join(" ")).toContain("DEF-9");
    expect(report.summary.high).toBeGreaterThan(0);
  });

  it("flags failing P0 tests", () => {
    const report = review(
      snapshot({ tests: [test({ priority: "P0", status: "failed", title: "Checkout e2e" })] }),
    );
    const finding = report.findings.find((f) => f.id === "p0-failing");
    expect(finding?.severity).toBe("high");
    expect(finding?.evidence.join(" ")).toContain("Checkout e2e");
  });

  it("identifies under-covered high-risk areas", () => {
    const report = review(
      snapshot({
        features: [
          {
            id: "f1",
            title: "Payments core",
            area: "Payments",
            type: "feature",
            riskLevel: "high",
          },
        ],
        tests: [test({ area: "Payments", priority: "P0", status: "failed" })],
      }),
    );
    expect(report.findings.some((f) => f.id === "high-risk-coverage")).toBe(true);
  });

  it("produces concrete next actions when issues exist", () => {
    const report = review(
      snapshot({
        defects: [defect({ severity: "blocker", isBlocker: true })],
        tests: [test({ priority: "P0", status: "failed" })],
      }),
    );
    expect(report.nextActions.length).toBeGreaterThan(0);
    expect(report.nextActions.length).toBeLessThanOrEqual(5);
  });

  it("sorts findings with high severity first", () => {
    const report = review(
      snapshot({
        defects: [
          defect({ severity: "blocker", isBlocker: true }),
          defect({ severity: "minor", key: "DEF-2", reportedAt: new Date("2026-06-01") }),
        ],
        tests: [test({ status: "blocked" })],
      }),
    );
    const severities = report.findings.map((f) => f.severity);
    const firstMediumIndex = severities.indexOf("medium");
    const lastHighIndex = severities.lastIndexOf("high");
    if (firstMediumIndex !== -1 && lastHighIndex !== -1) {
      expect(lastHighIndex).toBeLessThan(firstMediumIndex);
    }
  });

  it("gives a clean release a positive headline", () => {
    const report = review(
      snapshot({
        tests: [test({ priority: "P0", status: "passed" }), test({ status: "passed" })],
      }),
    );
    expect(report.headline.toLowerCase()).toContain("ready");
    expect(report.summary.high).toBe(0);
  });
});
