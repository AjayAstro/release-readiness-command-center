import { describe, it, expect, beforeEach } from "vitest";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { seedDatabase } from "@/db/seed-core";
import { activityEvents, defects, testResults } from "@/db/schema";
import {
  getReleaseBundle,
  loadAllReleaseBundles,
} from "@/db/queries";
import {
  createDefect,
  createRelease,
  createTestCase,
  recordDecision,
  setManualAdjustment,
  toggleRiskMitigated,
  updateDefect,
  updateTestStatus,
} from "@/lib/mutations";
import {
  createDefectSchema,
  createReleaseSchema,
  createTestCaseSchema,
  manualAdjustmentSchema,
  recordDecisionSchema,
  updateDefectSchema,
  updateTestStatusSchema,
} from "@/lib/validations";

async function releaseByVersion(version: string) {
  const bundles = await loadAllReleaseBundles();
  const bundle = bundles.find((b) => b.release.version === version);
  if (!bundle) throw new Error(`No seeded release ${version}`);
  return bundle;
}

beforeEach(() => {
  // Reset to the canonical seeded workspace before each test.
  seedDatabase(db);
});

describe("createRelease", () => {
  it("creates a release with features and risk factors and an activity event", async () => {
    const input = createReleaseSchema.parse({
      name: "Notifications Refresh",
      version: "2.6.0",
      targetDate: "2026-08-01",
      scopeSummary: "Reworked notification delivery and preferences.",
      features: [
        { title: "Digest emails", area: "Notifications", type: "feature", riskLevel: "medium" },
      ],
      riskFactors: [
        { label: "Email provider change", category: "dependency", severity: "high" },
      ],
    });
    const release = await createRelease(input);
    expect(release.id).toBeTruthy();

    const bundle = await getReleaseBundle(release.id);
    expect(bundle).not.toBeNull();
    expect(bundle!.features).toHaveLength(1);
    expect(bundle!.riskFactors).toHaveLength(1);

    const events = db
      .select()
      .from(activityEvents)
      .where(eq(activityEvents.releaseId, release.id))
      .all();
    expect(events.some((e) => e.type === "release_created")).toBe(true);
  });
});

describe("createDefect", () => {
  it("assigns the next sequential key and flags blockers", async () => {
    const target = await releaseByVersion("2.4.0");
    const input = createDefectSchema.parse({
      releaseId: target.release.id,
      title: "Cart total miscalculated",
      area: "Checkout",
      severity: "blocker",
    });
    const defect = await createDefect(input);
    // Seeded data reaches DEF-124, so the next key is DEF-125.
    expect(defect.key).toBe("DEF-125");
    expect(defect.isBlocker).toBe(true);
  });
});

describe("updateDefect", () => {
  it("sets resolvedAt when a defect is resolved and clears blockers", async () => {
    const target = await releaseByVersion("2.5.0");
    const blocker = target.defects.find((d) => d.isBlocker)!;
    expect(blocker).toBeTruthy();

    await updateDefect(updateDefectSchema.parse({ id: blocker.id, status: "resolved" }));

    const row = db.select().from(defects).where(eq(defects.id, blocker.id)).get();
    expect(row?.status).toBe("resolved");
    expect(row?.resolvedAt).toBeInstanceOf(Date);

    const after = await getReleaseBundle(target.release.id);
    expect(after!.report.metrics.blockers).toBe(0);
  });
});

describe("test execution", () => {
  it("records a result row and updates status", async () => {
    const target = await releaseByVersion("2.4.0");
    const notRun = target.tests.find((t) => t.status === "not_run")!;
    await updateTestStatus(
      updateTestStatusSchema.parse({ id: notRun.id, status: "passed", note: "Verified" }),
    );

    const results = db
      .select()
      .from(testResults)
      .where(eq(testResults.testCaseId, notRun.id))
      .all();
    expect(results.some((r) => r.status === "passed")).toBe(true);
  });

  it("creates a new test case", async () => {
    const target = await releaseByVersion("2.4.0");
    const before = target.tests.length;
    await createTestCase(
      createTestCaseSchema.parse({
        releaseId: target.release.id,
        title: "Gift card redemption",
        area: "Checkout",
        priority: "P1",
        status: "passed",
      }),
    );
    const after = await getReleaseBundle(target.release.id);
    expect(after!.tests.length).toBe(before + 1);
  });
});

describe("readiness responds to changes", () => {
  it("a release flips from not ready to ready once its only blocker is resolved", async () => {
    // Build a focused release: one passing P0 test and one open blocker.
    const release = await createRelease(
      createReleaseSchema.parse({
        name: "Gate Test",
        version: "9.9.0",
        targetDate: "2026-08-15",
        scopeSummary: "A release used to verify the blocker gate behaviour.",
      }),
    );
    await createTestCase(
      createTestCaseSchema.parse({
        releaseId: release.id,
        title: "Critical path",
        area: "Checkout",
        priority: "P0",
        status: "passed",
      }),
    );
    const blocker = await createDefect(
      createDefectSchema.parse({
        releaseId: release.id,
        title: "Severe issue",
        area: "Checkout",
        severity: "blocker",
      }),
    );

    const before = await getReleaseBundle(release.id);
    expect(before!.report.recommendation).toBe("not_ready");

    await updateDefect(updateDefectSchema.parse({ id: blocker.id, status: "resolved" }));

    const after = await getReleaseBundle(release.id);
    expect(after!.report.metrics.blockers).toBe(0);
    expect(after!.report.recommendation).toBe("ready");
  });
});

describe("manual adjustment and decisions", () => {
  it("applies a manual adjustment that changes the computed score", async () => {
    const target = await releaseByVersion("2.4.0");
    const before = target.report.score;
    await setManualAdjustment(
      manualAdjustmentSchema.parse({
        releaseId: target.release.id,
        manualRiskAdjustment: 5,
        manualRiskNote: "Confident in the migration",
      }),
    );
    const after = await getReleaseBundle(target.release.id);
    // The seeded release already carries a -3 adjustment, so +5 raises it by 8.
    expect(after!.report.score).toBe(before + 8);
  });

  it("records a decision with the current readiness score", async () => {
    const target = await releaseByVersion("2.4.0");
    const decision = await recordDecision(
      recordDecisionSchema.parse({
        releaseId: target.release.id,
        decision: "ready_with_risks",
        notes: "Shipping with documented risks.",
      }),
    );
    expect(decision.scoreSnapshot).toBe(target.report.score);
  });
});

describe("risk factor mitigation", () => {
  it("toggles a risk factor between open and mitigated", async () => {
    const target = await releaseByVersion("2.5.0");
    const unmitigated = target.riskFactors.find((r) => !r.mitigated)!;
    await toggleRiskMitigated(unmitigated.id);
    const after = await getReleaseBundle(target.release.id);
    const updated = after!.riskFactors.find((r) => r.id === unmitigated.id);
    expect(updated?.mitigated).toBe(true);
  });
});
