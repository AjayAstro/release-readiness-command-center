"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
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
import type { FormState } from "@/lib/form-state";

function fieldErrors(error: z.ZodError): Record<string, string> {
  const flat = error.flatten().fieldErrors;
  const result: Record<string, string> = {};
  for (const [key, messages] of Object.entries(flat)) {
    if (messages && messages.length > 0) result[key] = messages[0]!;
  }
  return result;
}

function bool(formData: FormData, key: string): boolean {
  const value = formData.get(key);
  return value === "on" || value === "true" || value === "1";
}

function str(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function refreshAll() {
  revalidatePath("/", "layout");
}

// ---------------------------------------------------------------------------
// Release creation
// ---------------------------------------------------------------------------

export async function createReleaseAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  let parsedFeatures: unknown = [];
  let parsedRisks: unknown = [];
  try {
    parsedFeatures = JSON.parse(str(formData, "features") || "[]");
    parsedRisks = JSON.parse(str(formData, "riskFactors") || "[]");
  } catch {
    return { ok: false, message: "Could not read the scope items. Please try again." };
  }

  const parsed = createReleaseSchema.safeParse({
    name: str(formData, "name"),
    version: str(formData, "version"),
    status: str(formData, "status") || undefined,
    targetDate: str(formData, "targetDate"),
    scopeSummary: str(formData, "scopeSummary"),
    releaseNotes: str(formData, "releaseNotes"),
    riskNotes: str(formData, "riskNotes"),
    features: parsedFeatures,
    riskFactors: parsedRisks,
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Please fix the highlighted fields.",
      errors: fieldErrors(parsed.error),
    };
  }

  const release = await createRelease(parsed.data);
  refreshAll();
  redirect(`/releases/${release.id}`);
}

// ---------------------------------------------------------------------------
// Defects
// ---------------------------------------------------------------------------

export async function createDefectAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = createDefectSchema.safeParse({
    releaseId: str(formData, "releaseId"),
    title: str(formData, "title"),
    description: str(formData, "description"),
    severity: str(formData, "severity") || undefined,
    priority: str(formData, "priority") || undefined,
    status: str(formData, "status") || undefined,
    area: str(formData, "area"),
    isBlocker: bool(formData, "isBlocker"),
  });
  if (!parsed.success) {
    return { ok: false, errors: fieldErrors(parsed.error) };
  }
  const defect = await createDefect(parsed.data);
  refreshAll();
  return { ok: true, message: `${defect.key} logged` };
}

export async function updateDefectAction(formData: FormData): Promise<void> {
  const parsed = updateDefectSchema.safeParse({
    id: str(formData, "id"),
    status: str(formData, "status") || undefined,
    severity: str(formData, "severity") || undefined,
  });
  if (!parsed.success) return;
  await updateDefect(parsed.data);
  refreshAll();
}

export async function toggleDefectBlockerAction(formData: FormData): Promise<void> {
  const parsed = updateDefectSchema.safeParse({
    id: str(formData, "id"),
    isBlocker: bool(formData, "isBlocker"),
  });
  if (!parsed.success) return;
  await updateDefect(parsed.data);
  refreshAll();
}

// ---------------------------------------------------------------------------
// Test cases
// ---------------------------------------------------------------------------

export async function createTestCaseAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = createTestCaseSchema.safeParse({
    releaseId: str(formData, "releaseId"),
    title: str(formData, "title"),
    area: str(formData, "area"),
    priority: str(formData, "priority") || undefined,
    type: str(formData, "type") || undefined,
    status: str(formData, "status") || undefined,
    isRegression: bool(formData, "isRegression"),
    notes: str(formData, "notes"),
  });
  if (!parsed.success) {
    return { ok: false, errors: fieldErrors(parsed.error) };
  }
  await createTestCase(parsed.data);
  refreshAll();
  return { ok: true, message: "Test case added" };
}

export async function updateTestStatusAction(formData: FormData): Promise<void> {
  const parsed = updateTestStatusSchema.safeParse({
    id: str(formData, "id"),
    status: str(formData, "status"),
    note: str(formData, "note"),
  });
  if (!parsed.success) return;
  await updateTestStatus(parsed.data);
  refreshAll();
}

// ---------------------------------------------------------------------------
// Risk factors
// ---------------------------------------------------------------------------

export async function toggleRiskMitigatedAction(formData: FormData): Promise<void> {
  const id = str(formData, "id");
  if (!id) return;
  await toggleRiskMitigated(id);
  refreshAll();
}

// ---------------------------------------------------------------------------
// Manual adjustment and decisions
// ---------------------------------------------------------------------------

export async function setManualAdjustmentAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = manualAdjustmentSchema.safeParse({
    releaseId: str(formData, "releaseId"),
    manualRiskAdjustment: str(formData, "manualRiskAdjustment"),
    manualRiskNote: str(formData, "manualRiskNote"),
  });
  if (!parsed.success) {
    return { ok: false, errors: fieldErrors(parsed.error) };
  }
  await setManualAdjustment(parsed.data);
  refreshAll();
  return { ok: true, message: "Readiness adjustment saved" };
}

export async function recordDecisionAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = recordDecisionSchema.safeParse({
    releaseId: str(formData, "releaseId"),
    decision: str(formData, "decision"),
    decidedBy: str(formData, "decidedBy") || undefined,
    notes: str(formData, "notes"),
  });
  if (!parsed.success) {
    return { ok: false, errors: fieldErrors(parsed.error) };
  }
  await recordDecision(parsed.data);
  refreshAll();
  return { ok: true, message: "Decision recorded" };
}

// ---------------------------------------------------------------------------
// Demo data reset
// ---------------------------------------------------------------------------

export async function resetDemoAction(): Promise<void> {
  const { db } = await import("@/db/client");
  const { seedDatabase } = await import("@/db/seed-core");
  seedDatabase(db);
  refreshAll();
  redirect("/?reset=1");
}
