/**
 * Database mutations for the Release Readiness Command Center.
 *
 * These are plain async functions (not server actions) so they can be exercised
 * directly by integration tests. The thin "use server" wrappers in actions.ts
 * call into these and then handle revalidation and redirects.
 */
import { desc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import {
  activityEvents,
  defects,
  features,
  releaseDecisions,
  releases,
  riskFactors,
  testCases,
  testResults,
  type DefectRow,
  type ReleaseRow,
  type TestCaseRow,
} from "@/db/schema";
import { getReleaseBundle } from "@/db/queries";
import {
  ACTIVE_DEFECT_STATUSES,
  type ActivityType,
  type DecisionState,
  type DefectStatus,
} from "@/lib/domain";
import type {
  CreateDefectInput,
  CreateReleaseParsed,
  CreateTestCaseInput,
  ManualAdjustmentInput,
  RecordDecisionInput,
  RiskFactorInput,
  UpdateDefectInput,
  UpdateTestStatusInput,
} from "@/lib/validations";

function emptyToNull(value: string | undefined | null): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

async function recordActivity(input: {
  releaseId: string | null;
  type: ActivityType;
  summary: string;
  detail?: string | null;
  actor?: string;
}) {
  await db.insert(activityEvents).values({
    releaseId: input.releaseId,
    type: input.type,
    summary: input.summary,
    detail: input.detail ?? null,
    actor: input.actor ?? "QA",
  });
}

/** Computes the next human-friendly defect key, e.g. DEF-104. */
async function nextDefectKey(): Promise<string> {
  const rows = await db.select({ key: defects.key }).from(defects);
  let max = 100;
  for (const row of rows) {
    const match = /DEF-(\d+)/.exec(row.key);
    if (match) max = Math.max(max, Number(match[1]));
  }
  return `DEF-${max + 1}`;
}

export async function createRelease(data: CreateReleaseParsed): Promise<ReleaseRow> {
  const inserted = db
    .insert(releases)
    .values({
      name: data.name,
      version: data.version,
      status: data.status,
      targetDate: data.targetDate,
      scopeSummary: data.scopeSummary,
      releaseNotes: emptyToNull(data.releaseNotes),
      riskNotes: emptyToNull(data.riskNotes),
      updatedAt: new Date(),
    })
    .returning()
    .get();

  if (data.features.length > 0) {
    await db.insert(features).values(
      data.features.map((f) => ({
        releaseId: inserted.id,
        title: f.title,
        description: emptyToNull(f.description),
        area: f.area,
        type: f.type,
        riskLevel: f.riskLevel,
      })),
    );
  }

  if (data.riskFactors.length > 0) {
    await db.insert(riskFactors).values(
      data.riskFactors.map((r) => ({
        releaseId: inserted.id,
        label: r.label,
        category: r.category,
        severity: r.severity,
        note: emptyToNull(r.note),
        mitigated: r.mitigated,
      })),
    );
  }

  await recordActivity({
    releaseId: inserted.id,
    type: "release_created",
    summary: `Release ${inserted.name} (${inserted.version}) created`,
    detail: `${data.features.length} features and ${data.riskFactors.length} risk factors captured.`,
  });

  return inserted;
}

export async function createTestCase(data: CreateTestCaseInput): Promise<TestCaseRow> {
  const inserted = db
    .insert(testCases)
    .values({
      releaseId: data.releaseId,
      title: data.title,
      area: data.area,
      priority: data.priority,
      type: data.type,
      status: data.status,
      isRegression: data.isRegression,
      notes: emptyToNull(data.notes),
      updatedAt: new Date(),
    })
    .returning()
    .get();

  if (data.status !== "not_run") {
    await db.insert(testResults).values({
      testCaseId: inserted.id,
      status: data.status,
      note: emptyToNull(data.notes),
    });
  }

  await recordActivity({
    releaseId: data.releaseId,
    type: "test_updated",
    summary: `Test case added: ${data.title}`,
    detail: `${data.priority} ${data.type} test in ${data.area}.`,
  });

  return inserted;
}

export async function updateTestStatus(
  data: UpdateTestStatusInput,
): Promise<TestCaseRow | null> {
  const existing = db.select().from(testCases).where(eq(testCases.id, data.id)).get();
  if (!existing) return null;

  const updated = db
    .update(testCases)
    .set({ status: data.status, updatedAt: new Date() })
    .where(eq(testCases.id, data.id))
    .returning()
    .get();

  await db.insert(testResults).values({
    testCaseId: data.id,
    status: data.status,
    note: emptyToNull(data.note),
  });

  await recordActivity({
    releaseId: existing.releaseId,
    type: "test_updated",
    summary: `Test "${existing.title}" marked ${data.status.replace("_", " ")}`,
    detail: emptyToNull(data.note),
  });

  return updated;
}

export async function createDefect(data: CreateDefectInput): Promise<DefectRow> {
  const key = await nextDefectKey();
  const isResolved = !ACTIVE_DEFECT_STATUSES.includes(data.status as DefectStatus);
  const inserted = db
    .insert(defects)
    .values({
      releaseId: data.releaseId,
      key,
      title: data.title,
      description: emptyToNull(data.description),
      severity: data.severity,
      priority: data.priority,
      status: data.status,
      area: data.area,
      isBlocker: data.isBlocker || data.severity === "blocker",
      resolvedAt: isResolved ? new Date() : null,
      updatedAt: new Date(),
    })
    .returning()
    .get();

  await recordActivity({
    releaseId: data.releaseId,
    type: "defect_added",
    summary: `${key} logged: ${data.title}`,
    detail: `${data.severity}${inserted.isBlocker ? " blocker" : ""} in ${data.area}.`,
  });

  return inserted;
}

export async function updateDefect(data: UpdateDefectInput): Promise<DefectRow | null> {
  const existing = db.select().from(defects).where(eq(defects.id, data.id)).get();
  if (!existing) return null;

  const nextStatus = (data.status ?? existing.status) as DefectStatus;
  const isResolved = !ACTIVE_DEFECT_STATUSES.includes(nextStatus);
  const nextSeverity = data.severity ?? existing.severity;
  const nextBlocker =
    data.isBlocker ?? (existing.isBlocker || nextSeverity === "blocker");

  const updated = db
    .update(defects)
    .set({
      status: nextStatus,
      severity: nextSeverity,
      isBlocker: nextBlocker || nextSeverity === "blocker",
      resolvedAt: isResolved ? (existing.resolvedAt ?? new Date()) : null,
      updatedAt: new Date(),
    })
    .where(eq(defects.id, data.id))
    .returning()
    .get();

  await recordActivity({
    releaseId: existing.releaseId,
    type: "defect_updated",
    summary: `${existing.key} updated to ${nextStatus.replace("_", " ")}`,
    detail: data.severity ? `Severity set to ${data.severity}.` : null,
  });

  return updated;
}

export async function addRiskFactor(releaseId: string, data: RiskFactorInput) {
  const inserted = db
    .insert(riskFactors)
    .values({
      releaseId,
      label: data.label,
      category: data.category,
      severity: data.severity,
      note: emptyToNull(data.note),
      mitigated: data.mitigated,
    })
    .returning()
    .get();
  await recordActivity({
    releaseId,
    type: "risk_updated",
    summary: `Risk factor added: ${data.label}`,
    detail: `${data.severity} ${data.category} risk.`,
  });
  return inserted;
}

export async function toggleRiskMitigated(id: string): Promise<void> {
  const existing = db.select().from(riskFactors).where(eq(riskFactors.id, id)).get();
  if (!existing) return;
  db.update(riskFactors)
    .set({ mitigated: !existing.mitigated })
    .where(eq(riskFactors.id, id))
    .run();
  await recordActivity({
    releaseId: existing.releaseId,
    type: "risk_updated",
    summary: `Risk "${existing.label}" marked ${!existing.mitigated ? "mitigated" : "open"}`,
  });
}

export async function setManualAdjustment(data: ManualAdjustmentInput) {
  const updated = db
    .update(releases)
    .set({
      manualRiskAdjustment: data.manualRiskAdjustment,
      manualRiskNote: emptyToNull(data.manualRiskNote),
      updatedAt: new Date(),
    })
    .where(eq(releases.id, data.releaseId))
    .returning()
    .get();
  await recordActivity({
    releaseId: data.releaseId,
    type: "risk_updated",
    summary: `Manual readiness adjustment set to ${data.manualRiskAdjustment > 0 ? "+" : ""}${data.manualRiskAdjustment}`,
    detail: emptyToNull(data.manualRiskNote),
  });
  return updated;
}

export async function recordDecision(data: RecordDecisionInput) {
  // Snapshot the current computed readiness score for an auditable record.
  const bundle = await getReleaseBundle(data.releaseId);
  if (!bundle) throw new Error("Release not found");
  const score = bundle.report.score;

  const inserted = db
    .insert(releaseDecisions)
    .values({
      releaseId: data.releaseId,
      decision: data.decision as DecisionState,
      scoreSnapshot: score,
      decidedBy: data.decidedBy,
      notes: emptyToNull(data.notes),
    })
    .returning()
    .get();

  await recordActivity({
    releaseId: data.releaseId,
    type: "decision_recorded",
    summary: `Decision recorded: ${data.decision.replace(/_/g, " ")}`,
    detail: `Readiness score ${score} at time of decision.`,
    actor: data.decidedBy,
  });

  return inserted;
}

export async function getMostRecentDecision(releaseId: string) {
  return db
    .select()
    .from(releaseDecisions)
    .where(eq(releaseDecisions.releaseId, releaseId))
    .orderBy(desc(releaseDecisions.createdAt))
    .limit(1)
    .get();
}
