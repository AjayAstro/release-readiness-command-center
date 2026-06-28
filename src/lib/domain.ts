/**
 * Domain vocabulary for the Release Readiness Command Center.
 *
 * SQLite has no native enum type, so these string unions are the single source
 * of truth for allowed values. Zod schemas, the database layer, and the UI all
 * import from here, which keeps labels and semantics consistent everywhere.
 */

export const RELEASE_STATUSES = [
  "planning",
  "in_qa",
  "staged",
  "released",
  "cancelled",
] as const;
export type ReleaseStatus = (typeof RELEASE_STATUSES)[number];

export const FEATURE_TYPES = ["feature", "improvement", "bugfix", "chore"] as const;
export type FeatureType = (typeof FEATURE_TYPES)[number];

export const RISK_LEVELS = ["low", "medium", "high"] as const;
export type RiskLevel = (typeof RISK_LEVELS)[number];

export const RISK_CATEGORIES = [
  "scope",
  "dependency",
  "environment",
  "data",
  "performance",
  "security",
  "process",
] as const;
export type RiskCategory = (typeof RISK_CATEGORIES)[number];

export const TEST_PRIORITIES = ["P0", "P1", "P2", "P3"] as const;
export type TestPriority = (typeof TEST_PRIORITIES)[number];

export const TEST_TYPES = [
  "functional",
  "regression",
  "integration",
  "e2e",
  "performance",
  "security",
] as const;
export type TestType = (typeof TEST_TYPES)[number];

export const TEST_STATUSES = ["passed", "failed", "blocked", "not_run"] as const;
export type TestStatus = (typeof TEST_STATUSES)[number];

export const DEFECT_SEVERITIES = [
  "blocker",
  "critical",
  "major",
  "minor",
  "trivial",
] as const;
export type DefectSeverity = (typeof DEFECT_SEVERITIES)[number];

export const DEFECT_STATUSES = [
  "open",
  "in_progress",
  "resolved",
  "closed",
  "wont_fix",
] as const;
export type DefectStatus = (typeof DEFECT_STATUSES)[number];

export const RECOMMENDATIONS = ["ready", "ready_with_risks", "not_ready"] as const;
export type Recommendation = (typeof RECOMMENDATIONS)[number];

export const DECISION_STATES = [...RECOMMENDATIONS, "hold"] as const;
export type DecisionState = (typeof DECISION_STATES)[number];

export const ACTIVITY_TYPES = [
  "release_created",
  "feature_added",
  "defect_added",
  "defect_updated",
  "test_updated",
  "decision_recorded",
  "risk_updated",
] as const;
export type ActivityType = (typeof ACTIVITY_TYPES)[number];

/** Functional areas shared across features, tests and defects. */
export const FUNCTIONAL_AREAS = [
  "Authentication",
  "Onboarding",
  "Checkout",
  "Payments",
  "Search",
  "Notifications",
  "Reporting",
  "Mobile",
  "Public API",
  "Infrastructure",
] as const;
export type FunctionalArea = (typeof FUNCTIONAL_AREAS)[number];

/** Visual tone tokens consumed by UI components for consistent semantics. */
export type Tone = "ready" | "caution" | "critical" | "info" | "neutral" | "brand";

// ---------------------------------------------------------------------------
// Display metadata
// ---------------------------------------------------------------------------

export const RELEASE_STATUS_LABELS: Record<ReleaseStatus, string> = {
  planning: "Planning",
  in_qa: "In QA",
  staged: "Staged",
  released: "Released",
  cancelled: "Cancelled",
};

export const FEATURE_TYPE_LABELS: Record<FeatureType, string> = {
  feature: "Feature",
  improvement: "Improvement",
  bugfix: "Bug fix",
  chore: "Chore",
};

export const RISK_LEVEL_LABELS: Record<RiskLevel, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
};

export const RISK_LEVEL_TONES: Record<RiskLevel, Tone> = {
  low: "ready",
  medium: "caution",
  high: "critical",
};

export const RISK_CATEGORY_LABELS: Record<RiskCategory, string> = {
  scope: "Scope",
  dependency: "Dependency",
  environment: "Environment",
  data: "Data",
  performance: "Performance",
  security: "Security",
  process: "Process",
};

export const TEST_TYPE_LABELS: Record<TestType, string> = {
  functional: "Functional",
  regression: "Regression",
  integration: "Integration",
  e2e: "End to end",
  performance: "Performance",
  security: "Security",
};

export const TEST_STATUS_LABELS: Record<TestStatus, string> = {
  passed: "Passed",
  failed: "Failed",
  blocked: "Blocked",
  not_run: "Not run",
};

export const TEST_STATUS_TONES: Record<TestStatus, Tone> = {
  passed: "ready",
  failed: "critical",
  blocked: "caution",
  not_run: "neutral",
};

export const DEFECT_SEVERITY_LABELS: Record<DefectSeverity, string> = {
  blocker: "Blocker",
  critical: "Critical",
  major: "Major",
  minor: "Minor",
  trivial: "Trivial",
};

export const DEFECT_SEVERITY_TONES: Record<DefectSeverity, Tone> = {
  blocker: "critical",
  critical: "critical",
  major: "caution",
  minor: "info",
  trivial: "neutral",
};

export const DEFECT_STATUS_LABELS: Record<DefectStatus, string> = {
  open: "Open",
  in_progress: "In progress",
  resolved: "Resolved",
  closed: "Closed",
  wont_fix: "Won't fix",
};

export const DEFECT_STATUS_TONES: Record<DefectStatus, Tone> = {
  open: "critical",
  in_progress: "caution",
  resolved: "ready",
  closed: "neutral",
  wont_fix: "neutral",
};

export const RECOMMENDATION_LABELS: Record<Recommendation, string> = {
  ready: "Ready to ship",
  ready_with_risks: "Ready with risks",
  not_ready: "Not ready",
};

export const RECOMMENDATION_TONES: Record<Recommendation, Tone> = {
  ready: "ready",
  ready_with_risks: "caution",
  not_ready: "critical",
};

export const DECISION_STATE_LABELS: Record<DecisionState, string> = {
  ready: "Approved to ship",
  ready_with_risks: "Ship with risks accepted",
  not_ready: "Hold release",
  hold: "Needs more review",
};

/** A defect is considered open risk while it is not resolved, closed or waived. */
export const ACTIVE_DEFECT_STATUSES: DefectStatus[] = ["open", "in_progress"];

/** Statuses that count as executed for coverage and pass rate math. */
export const EXECUTED_TEST_STATUSES: TestStatus[] = ["passed", "failed", "blocked"];
