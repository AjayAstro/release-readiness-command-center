import { describe, it, expect } from "vitest";
import {
  createReleaseSchema,
  createDefectSchema,
  createTestCaseSchema,
  manualAdjustmentSchema,
  updateTestStatusSchema,
} from "../validations";

describe("createReleaseSchema", () => {
  const valid = {
    name: "Checkout Revamp",
    version: "2.4.0",
    targetDate: "2026-07-04",
    scopeSummary: "A redesigned checkout flow with saved carts.",
    features: [],
    riskFactors: [],
  };

  it("accepts a valid release and converts the target date to a Date", () => {
    const result = createReleaseSchema.safeParse(valid);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.targetDate).toBeInstanceOf(Date);
      expect(result.data.status).toBe("in_qa"); // default applied
    }
  });

  it("rejects a missing name", () => {
    const result = createReleaseSchema.safeParse({ ...valid, name: "" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.flatten().fieldErrors.name).toBeDefined();
    }
  });

  it("rejects a version with spaces", () => {
    const result = createReleaseSchema.safeParse({ ...valid, version: "2 4 0" });
    expect(result.success).toBe(false);
  });

  it("rejects an invalid date", () => {
    const result = createReleaseSchema.safeParse({ ...valid, targetDate: "not-a-date" });
    expect(result.success).toBe(false);
  });

  it("rejects a too-short scope summary", () => {
    const result = createReleaseSchema.safeParse({ ...valid, scopeSummary: "short" });
    expect(result.success).toBe(false);
  });

  it("validates nested feature rows", () => {
    const result = createReleaseSchema.safeParse({
      ...valid,
      features: [{ title: "ok title", area: "Checkout" }],
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.features[0].type).toBe("feature");
      expect(result.data.features[0].riskLevel).toBe("medium");
    }
  });
});

describe("manualAdjustmentSchema", () => {
  it("coerces a numeric string and accepts in-range values", () => {
    const result = manualAdjustmentSchema.safeParse({
      releaseId: "r1",
      manualRiskAdjustment: "-5",
    });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.manualRiskAdjustment).toBe(-5);
  });

  it("rejects values outside the allowed range", () => {
    expect(
      manualAdjustmentSchema.safeParse({ releaseId: "r1", manualRiskAdjustment: 50 }).success,
    ).toBe(false);
    expect(
      manualAdjustmentSchema.safeParse({ releaseId: "r1", manualRiskAdjustment: -50 }).success,
    ).toBe(false);
  });
});

describe("createDefectSchema", () => {
  it("requires a release id, title and area", () => {
    const ok = createDefectSchema.safeParse({
      releaseId: "r1",
      title: "Broken checkout",
      area: "Checkout",
    });
    expect(ok.success).toBe(true);
    if (ok.success) {
      expect(ok.data.severity).toBe("major");
      expect(ok.data.status).toBe("open");
    }
    expect(createDefectSchema.safeParse({ title: "x", area: "Checkout" }).success).toBe(false);
  });
});

describe("createTestCaseSchema and updateTestStatusSchema", () => {
  it("defaults a new test case to not run", () => {
    const result = createTestCaseSchema.safeParse({
      releaseId: "r1",
      title: "Login works",
      area: "Authentication",
    });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.status).toBe("not_run");
  });

  it("rejects an unknown test status", () => {
    expect(
      updateTestStatusSchema.safeParse({ id: "t1", status: "exploded" }).success,
    ).toBe(false);
    expect(updateTestStatusSchema.safeParse({ id: "t1", status: "passed" }).success).toBe(true);
  });
});
