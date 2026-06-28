import type {
  DefectSeverity,
  DefectStatus,
  FeatureType,
  Recommendation,
  RiskCategory,
  RiskLevel,
  TestPriority,
  TestStatus,
  TestType,
  Tone,
} from "@/lib/domain";

/**
 * A plain, database-free snapshot of everything the readiness engine needs.
 * Keeping this decoupled from Drizzle rows makes the engine pure and trivially
 * unit testable with hand-written fixtures.
 */
export interface ReleaseSnapshot {
  release: {
    id: string;
    name: string;
    version: string;
    targetDate: Date;
    status: string;
    manualRiskAdjustment: number;
    manualRiskNote?: string | null;
  };
  features: SnapshotFeature[];
  riskFactors: SnapshotRiskFactor[];
  tests: SnapshotTest[];
  defects: SnapshotDefect[];
  /** Reference time for schedule proximity and defect aging. */
  now: Date;
}

export interface SnapshotFeature {
  id: string;
  title: string;
  area: string;
  type: FeatureType;
  riskLevel: RiskLevel;
}

export interface SnapshotRiskFactor {
  id: string;
  label: string;
  category: RiskCategory;
  severity: RiskLevel;
  mitigated: boolean;
}

export interface SnapshotTest {
  id: string;
  title: string;
  area: string;
  priority: TestPriority;
  type: TestType;
  status: TestStatus;
  isRegression: boolean;
}

export interface SnapshotDefect {
  id: string;
  key: string;
  title: string;
  severity: DefectSeverity;
  status: DefectStatus;
  area: string;
  isBlocker: boolean;
  reportedAt: Date;
}

export type ScheduleProximity = "comfortable" | "approaching" | "imminent" | "overdue";

export type FactorCategory =
  | "defects"
  | "tests"
  | "coverage"
  | "scope"
  | "schedule"
  | "risk"
  | "manual";

/** A single, explainable contribution to the readiness score. */
export interface ScoreFactor {
  id: string;
  label: string;
  category: FactorCategory;
  /** Negative values reduce readiness, positive values increase it. */
  impact: number;
  detail: string;
  tone: Tone;
}

export type AreaHealth = "solid" | "watch" | "gap";

export interface AreaCoverage {
  area: string;
  featureCount: number;
  highRisk: boolean;
  testsTotal: number;
  passed: number;
  failed: number;
  blocked: number;
  notRun: number;
  executed: number;
  passRate: number;
  executionRate: number;
  openDefects: number;
  health: AreaHealth;
}

export interface ReadinessMetrics {
  blockers: number;
  criticalDefects: number;
  majorDefects: number;
  openDefects: number;
  totalDefects: number;
  resolvedDefects: number;
  testsTotal: number;
  testsExecuted: number;
  testsPassed: number;
  testsFailed: number;
  testsBlocked: number;
  testsNotRun: number;
  testsRemaining: number;
  passRate: number;
  executionRate: number;
  p0Total: number;
  p0Passed: number;
  p0Failed: number;
  p0NotRun: number;
  p0Blocked: number;
  regressionFailures: number;
  highRiskAreas: number;
  uncoveredHighRiskAreas: string[];
  oldestOpenDefectDays: number;
  unmitigatedRiskFactors: number;
}

export interface ScheduleInfo {
  daysToTarget: number;
  isPastDue: boolean;
  proximity: ScheduleProximity;
}

export interface ReadinessReport {
  releaseId: string;
  score: number;
  baseScore: number;
  recommendation: Recommendation;
  recommendationReason: string;
  gateCeiling: Recommendation;
  gateReasons: string[];
  scoreBand: Recommendation;
  factors: ScoreFactor[];
  metrics: ReadinessMetrics;
  schedule: ScheduleInfo;
  coverageByArea: AreaCoverage[];
}
