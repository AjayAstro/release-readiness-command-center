import { z } from "zod";
import {
  DEFECT_SEVERITIES,
  DEFECT_STATUSES,
  DECISION_STATES,
  FEATURE_TYPES,
  FUNCTIONAL_AREAS,
  RELEASE_STATUSES,
  RISK_CATEGORIES,
  RISK_LEVELS,
  TEST_PRIORITIES,
  TEST_STATUSES,
  TEST_TYPES,
} from "./domain";

/** Builds a Zod enum from a readonly domain tuple while preserving the union. */
function zEnum<T extends readonly [string, ...string[]]>(values: T) {
  return z.enum(values as unknown as [T[number], ...T[number][]]);
}

const areaSchema = z
  .string()
  .trim()
  .min(2, "Choose a functional area")
  .max(40, "Area name is too long");

/** Accepts a yyyy-mm-dd or ISO string and converts it to a valid Date. */
const dateInput = z
  .string()
  .min(1, "A target date is required")
  .refine((v) => !Number.isNaN(new Date(v).getTime()), "Enter a valid date")
  .transform((v) => new Date(v));

export const featureInputSchema = z.object({
  title: z.string().trim().min(3, "Add a short feature title").max(120),
  description: z.string().trim().max(500).optional().or(z.literal("")),
  area: areaSchema,
  type: zEnum(FEATURE_TYPES).default("feature"),
  riskLevel: zEnum(RISK_LEVELS).default("medium"),
});
export type FeatureInput = z.infer<typeof featureInputSchema>;

export const riskFactorInputSchema = z.object({
  label: z.string().trim().min(3, "Describe the risk").max(140),
  category: zEnum(RISK_CATEGORIES).default("scope"),
  severity: zEnum(RISK_LEVELS).default("medium"),
  note: z.string().trim().max(400).optional().or(z.literal("")),
  mitigated: z.boolean().default(false),
});
export type RiskFactorInput = z.infer<typeof riskFactorInputSchema>;

export const createReleaseSchema = z.object({
  name: z.string().trim().min(3, "Give the release a clear name").max(80),
  version: z
    .string()
    .trim()
    .min(1, "Add a version")
    .max(30)
    .regex(/^[A-Za-z0-9][A-Za-z0-9.\-_+]*$/, "Use letters, numbers, dots or dashes"),
  status: zEnum(RELEASE_STATUSES).default("in_qa"),
  targetDate: dateInput,
  scopeSummary: z
    .string()
    .trim()
    .min(10, "Summarise the release scope in a sentence or two")
    .max(800),
  releaseNotes: z.string().trim().max(2000).optional().or(z.literal("")),
  riskNotes: z.string().trim().max(1000).optional().or(z.literal("")),
  features: z.array(featureInputSchema).max(40).default([]),
  riskFactors: z.array(riskFactorInputSchema).max(20).default([]),
});
export type CreateReleaseInput = z.input<typeof createReleaseSchema>;
export type CreateReleaseParsed = z.infer<typeof createReleaseSchema>;

export const updateReleaseSchema = createReleaseSchema
  .partial()
  .extend({ id: z.string().min(1) });

export const manualAdjustmentSchema = z.object({
  releaseId: z.string().min(1),
  manualRiskAdjustment: z.coerce
    .number()
    .int("Use a whole number")
    .min(-25, "Adjustment cannot be below -25")
    .max(25, "Adjustment cannot be above 25"),
  manualRiskNote: z.string().trim().max(400).optional().or(z.literal("")),
});
export type ManualAdjustmentInput = z.infer<typeof manualAdjustmentSchema>;

export const createDefectSchema = z.object({
  releaseId: z.string().min(1),
  title: z.string().trim().min(4, "Describe the defect").max(140),
  description: z.string().trim().max(1000).optional().or(z.literal("")),
  severity: zEnum(DEFECT_SEVERITIES).default("major"),
  priority: zEnum(TEST_PRIORITIES).default("P2"),
  status: zEnum(DEFECT_STATUSES).default("open"),
  area: areaSchema,
  isBlocker: z.boolean().default(false),
});
export type CreateDefectInput = z.infer<typeof createDefectSchema>;

export const updateDefectSchema = z.object({
  id: z.string().min(1),
  status: zEnum(DEFECT_STATUSES).optional(),
  severity: zEnum(DEFECT_SEVERITIES).optional(),
  isBlocker: z.boolean().optional(),
});
export type UpdateDefectInput = z.infer<typeof updateDefectSchema>;

export const createTestCaseSchema = z.object({
  releaseId: z.string().min(1),
  title: z.string().trim().min(4, "Describe the test case").max(140),
  area: areaSchema,
  priority: zEnum(TEST_PRIORITIES).default("P2"),
  type: zEnum(TEST_TYPES).default("functional"),
  status: zEnum(TEST_STATUSES).default("not_run"),
  isRegression: z.boolean().default(false),
  notes: z.string().trim().max(600).optional().or(z.literal("")),
});
export type CreateTestCaseInput = z.infer<typeof createTestCaseSchema>;

export const updateTestStatusSchema = z.object({
  id: z.string().min(1),
  status: zEnum(TEST_STATUSES),
  note: z.string().trim().max(400).optional().or(z.literal("")),
});
export type UpdateTestStatusInput = z.infer<typeof updateTestStatusSchema>;

export const recordDecisionSchema = z.object({
  releaseId: z.string().min(1),
  decision: zEnum(DECISION_STATES),
  decidedBy: z.string().trim().min(2).max(60).default("Release Owner"),
  notes: z.string().trim().max(800).optional().or(z.literal("")),
});
export type RecordDecisionInput = z.infer<typeof recordDecisionSchema>;

/** The fixed list of areas offered in the UI, exported for convenience. */
export const AREA_OPTIONS = FUNCTIONAL_AREAS;
