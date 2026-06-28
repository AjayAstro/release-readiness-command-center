/**
 * Drizzle schema for the Release Readiness Command Center.
 *
 * Stored in SQLite for a zero-config local experience. Enum-like columns are
 * plain text validated by Zod in the application layer (see src/lib/domain.ts),
 * which keeps the schema portable. Timestamps are millisecond integers.
 */
import { relations } from "drizzle-orm";
import { sqliteTable, text, integer, index } from "drizzle-orm/sqlite-core";
import { createId } from "@/lib/id";

const id = () =>
  text("id")
    .primaryKey()
    .$defaultFn(() => createId());

const createdAt = () =>
  integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date());

export const releases = sqliteTable(
  "releases",
  {
    id: id(),
    name: text("name").notNull(),
    version: text("version").notNull(),
    status: text("status").notNull().default("in_qa"),
    targetDate: integer("target_date", { mode: "timestamp_ms" }).notNull(),
    scopeSummary: text("scope_summary").notNull(),
    releaseNotes: text("release_notes"),
    riskNotes: text("risk_notes"),
    manualRiskAdjustment: integer("manual_risk_adjustment").notNull().default(0),
    manualRiskNote: text("manual_risk_note"),
    isDemo: integer("is_demo", { mode: "boolean" }).notNull().default(false),
    createdAt: createdAt(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => ({
    statusIdx: index("releases_status_idx").on(t.status),
    targetIdx: index("releases_target_idx").on(t.targetDate),
  }),
);

export const features = sqliteTable(
  "features",
  {
    id: id(),
    releaseId: text("release_id")
      .notNull()
      .references(() => releases.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description"),
    area: text("area").notNull(),
    type: text("type").notNull().default("feature"),
    riskLevel: text("risk_level").notNull().default("medium"),
    createdAt: createdAt(),
  },
  (t) => ({
    releaseIdx: index("features_release_idx").on(t.releaseId),
    areaIdx: index("features_area_idx").on(t.area),
  }),
);

export const riskFactors = sqliteTable(
  "risk_factors",
  {
    id: id(),
    releaseId: text("release_id")
      .notNull()
      .references(() => releases.id, { onDelete: "cascade" }),
    label: text("label").notNull(),
    category: text("category").notNull(),
    severity: text("severity").notNull().default("medium"),
    note: text("note"),
    mitigated: integer("mitigated", { mode: "boolean" }).notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => ({
    releaseIdx: index("risk_factors_release_idx").on(t.releaseId),
  }),
);

export const testCases = sqliteTable(
  "test_cases",
  {
    id: id(),
    releaseId: text("release_id")
      .notNull()
      .references(() => releases.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    area: text("area").notNull(),
    priority: text("priority").notNull().default("P2"),
    type: text("type").notNull().default("functional"),
    status: text("status").notNull().default("not_run"),
    isRegression: integer("is_regression", { mode: "boolean" }).notNull().default(false),
    notes: text("notes"),
    createdAt: createdAt(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => ({
    releaseIdx: index("test_cases_release_idx").on(t.releaseId),
    areaIdx: index("test_cases_area_idx").on(t.area),
    statusIdx: index("test_cases_status_idx").on(t.status),
  }),
);

export const testResults = sqliteTable(
  "test_results",
  {
    id: id(),
    testCaseId: text("test_case_id")
      .notNull()
      .references(() => testCases.id, { onDelete: "cascade" }),
    status: text("status").notNull(),
    note: text("note"),
    executedBy: text("executed_by").notNull().default("QA"),
    executedAt: integer("executed_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => ({
    testCaseIdx: index("test_results_case_idx").on(t.testCaseId),
  }),
);

export const defects = sqliteTable(
  "defects",
  {
    id: id(),
    releaseId: text("release_id")
      .notNull()
      .references(() => releases.id, { onDelete: "cascade" }),
    key: text("key").notNull().unique(),
    title: text("title").notNull(),
    description: text("description"),
    severity: text("severity").notNull().default("major"),
    priority: text("priority").notNull().default("P2"),
    status: text("status").notNull().default("open"),
    area: text("area").notNull(),
    isBlocker: integer("is_blocker", { mode: "boolean" }).notNull().default(false),
    reportedAt: integer("reported_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
    resolvedAt: integer("resolved_at", { mode: "timestamp_ms" }),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => ({
    releaseIdx: index("defects_release_idx").on(t.releaseId),
    statusIdx: index("defects_status_idx").on(t.status),
    severityIdx: index("defects_severity_idx").on(t.severity),
  }),
);

export const releaseDecisions = sqliteTable(
  "release_decisions",
  {
    id: id(),
    releaseId: text("release_id")
      .notNull()
      .references(() => releases.id, { onDelete: "cascade" }),
    decision: text("decision").notNull(),
    scoreSnapshot: integer("score_snapshot").notNull(),
    decidedBy: text("decided_by").notNull().default("Release Owner"),
    notes: text("notes"),
    createdAt: createdAt(),
  },
  (t) => ({
    releaseIdx: index("release_decisions_release_idx").on(t.releaseId),
  }),
);

export const activityEvents = sqliteTable(
  "activity_events",
  {
    id: id(),
    releaseId: text("release_id").references(() => releases.id, {
      onDelete: "cascade",
    }),
    type: text("type").notNull(),
    summary: text("summary").notNull(),
    detail: text("detail"),
    actor: text("actor").notNull().default("QA"),
    createdAt: createdAt(),
  },
  (t) => ({
    releaseIdx: index("activity_release_idx").on(t.releaseId),
    createdIdx: index("activity_created_idx").on(t.createdAt),
  }),
);

// ---------------------------------------------------------------------------
// Relations
// ---------------------------------------------------------------------------

export const releasesRelations = relations(releases, ({ many }) => ({
  features: many(features),
  riskFactors: many(riskFactors),
  testCases: many(testCases),
  defects: many(defects),
  decisions: many(releaseDecisions),
  activity: many(activityEvents),
}));

export const featuresRelations = relations(features, ({ one }) => ({
  release: one(releases, { fields: [features.releaseId], references: [releases.id] }),
}));

export const riskFactorsRelations = relations(riskFactors, ({ one }) => ({
  release: one(releases, { fields: [riskFactors.releaseId], references: [releases.id] }),
}));

export const testCasesRelations = relations(testCases, ({ one, many }) => ({
  release: one(releases, { fields: [testCases.releaseId], references: [releases.id] }),
  results: many(testResults),
}));

export const testResultsRelations = relations(testResults, ({ one }) => ({
  testCase: one(testCases, {
    fields: [testResults.testCaseId],
    references: [testCases.id],
  }),
}));

export const defectsRelations = relations(defects, ({ one }) => ({
  release: one(releases, { fields: [defects.releaseId], references: [releases.id] }),
}));

export const releaseDecisionsRelations = relations(releaseDecisions, ({ one }) => ({
  release: one(releases, {
    fields: [releaseDecisions.releaseId],
    references: [releases.id],
  }),
}));

export const activityEventsRelations = relations(activityEvents, ({ one }) => ({
  release: one(releases, {
    fields: [activityEvents.releaseId],
    references: [releases.id],
  }),
}));

// Convenience row types inferred from the schema.
export type ReleaseRow = typeof releases.$inferSelect;
export type FeatureRow = typeof features.$inferSelect;
export type RiskFactorRow = typeof riskFactors.$inferSelect;
export type TestCaseRow = typeof testCases.$inferSelect;
export type TestResultRow = typeof testResults.$inferSelect;
export type DefectRow = typeof defects.$inferSelect;
export type ReleaseDecisionRow = typeof releaseDecisions.$inferSelect;
export type ActivityEventRow = typeof activityEvents.$inferSelect;
