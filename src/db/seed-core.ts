/**
 * Seed data for the Release Readiness Command Center demo workspace.
 *
 * The data tells a coherent story across three releases so reviewers can
 * immediately explore a populated product:
 *   - v2.3.0 shipped cleanly and acts as the trend baseline.
 *   - v2.4.0 is the current candidate and lands on "Ready with risks".
 *   - v2.5.0 is upcoming and is clearly "Not ready" with an open blocker.
 *
 * All dates are relative to the moment of seeding, so the narrative stays
 * coherent whenever the demo is run.
 */
import type { BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import * as schema from "./schema";
import {
  activityEvents,
  defects,
  features,
  releaseDecisions,
  releases,
  riskFactors,
  testCases,
  testResults,
} from "./schema";
import type {
  ActivityType,
  DecisionState,
  DefectSeverity,
  DefectStatus,
  FeatureType,
  RiskCategory,
  RiskLevel,
  TestPriority,
  TestStatus,
  TestType,
} from "@/lib/domain";

type SeedDb = BetterSQLite3Database<typeof schema>;

const DAY = 86_400_000;
const HOUR = 3_600_000;

interface SeedFeature {
  title: string;
  description: string;
  area: string;
  type: FeatureType;
  riskLevel: RiskLevel;
}
interface SeedRisk {
  label: string;
  category: RiskCategory;
  severity: RiskLevel;
  note: string;
  mitigated: boolean;
}
interface SeedTest {
  title: string;
  area: string;
  priority: TestPriority;
  type: TestType;
  status: TestStatus;
  isRegression?: boolean;
  notes?: string;
  executedDaysAgo?: number;
}
interface SeedDefect {
  key: string;
  title: string;
  description: string;
  severity: DefectSeverity;
  priority: TestPriority;
  status: DefectStatus;
  area: string;
  isBlocker?: boolean;
  reportedDaysAgo: number;
  resolvedDaysAgo?: number;
}
interface SeedDecision {
  decision: DecisionState;
  scoreSnapshot: number;
  decidedBy: string;
  notes: string;
  daysAgo: number;
}
interface SeedActivity {
  type: ActivityType;
  summary: string;
  detail?: string;
  actor: string;
  hoursAgo: number;
}
interface SeedRelease {
  name: string;
  version: string;
  status: string;
  targetDaysFromNow: number;
  createdDaysAgo: number;
  scopeSummary: string;
  releaseNotes: string;
  riskNotes: string;
  manualRiskAdjustment?: number;
  manualRiskNote?: string;
  features: SeedFeature[];
  risks: SeedRisk[];
  tests: SeedTest[];
  defects: SeedDefect[];
  decisions: SeedDecision[];
  activity: SeedActivity[];
}

function buildReleases(): SeedRelease[] {
  return [
    // -----------------------------------------------------------------------
    // v2.3.0 - shipped cleanly, trend baseline
    // -----------------------------------------------------------------------
    {
      name: "Spring Reliability",
      version: "2.3.0",
      status: "released",
      targetDaysFromNow: -39,
      createdDaysAgo: 72,
      scopeSummary:
        "Reliability focused release hardening sign in, search relevance and notification delivery ahead of the summer roadmap.",
      releaseNotes:
        "Stabilised session handling, improved search ranking and reduced notification latency. No schema changes.",
      riskNotes: "Low risk maintenance release. Shipped on schedule with all critical tests green.",
      features: [
        { title: "Session refresh hardening", description: "Silent token refresh to cut spurious sign outs.", area: "Authentication", type: "improvement", riskLevel: "medium" },
        { title: "Search ranking tune", description: "Improved relevance for short queries.", area: "Search", type: "improvement", riskLevel: "low" },
        { title: "Notification batching", description: "Batched delivery to reduce duplicate alerts.", area: "Notifications", type: "improvement", riskLevel: "low" },
      ],
      risks: [
        { label: "Search ranking change could shift conversion", category: "performance", severity: "low", note: "Monitored with an A/B guardrail.", mitigated: true },
      ],
      tests: [
        { title: "Sign in with valid credentials", area: "Authentication", priority: "P0", type: "e2e", status: "passed", executedDaysAgo: 41 },
        { title: "Session survives token refresh", area: "Authentication", priority: "P0", type: "functional", status: "passed", isRegression: true, executedDaysAgo: 41 },
        { title: "Password reset flow", area: "Authentication", priority: "P1", type: "functional", status: "passed", executedDaysAgo: 42 },
        { title: "Search returns relevant results", area: "Search", priority: "P1", type: "functional", status: "passed", executedDaysAgo: 41 },
        { title: "Search pagination", area: "Search", priority: "P2", type: "functional", status: "passed", executedDaysAgo: 42 },
        { title: "Notification delivered once", area: "Notifications", priority: "P1", type: "integration", status: "passed", isRegression: true, executedDaysAgo: 40 },
        { title: "Notification preferences respected", area: "Notifications", priority: "P2", type: "functional", status: "passed", executedDaysAgo: 41 },
        { title: "Reporting export integrity", area: "Reporting", priority: "P2", type: "regression", status: "passed", isRegression: true, executedDaysAgo: 43 },
      ],
      defects: [
        { key: "DEF-101", title: "Duplicate notification on retry", description: "Retry path occasionally double sent.", severity: "major", priority: "P1", status: "closed", area: "Notifications", reportedDaysAgo: 60, resolvedDaysAgo: 47 },
        { key: "DEF-102", title: "Search highlight misaligned on mobile", description: "Cosmetic offset in result highlight.", severity: "minor", priority: "P3", status: "closed", area: "Search", reportedDaysAgo: 58, resolvedDaysAgo: 45 },
      ],
      decisions: [
        { decision: "ready", scoreSnapshot: 92, decidedBy: "Ali Awad", notes: "All critical paths green, no open defects. Approved to ship.", daysAgo: 40 },
      ],
      activity: [
        { type: "decision_recorded", summary: "Decision recorded: ready", detail: "Readiness score 92 at time of decision.", actor: "Ali Awad", hoursAgo: 40 * 24 },
        { type: "test_updated", summary: 'Test "Reporting export integrity" marked passed', actor: "QA", hoursAgo: 43 * 24 },
        { type: "defect_updated", summary: "DEF-101 updated to closed", detail: "Fix verified in staging.", actor: "QA", hoursAgo: 47 * 24 },
      ],
    },

    // -----------------------------------------------------------------------
    // v2.4.0 - current candidate, "Ready with risks"
    // -----------------------------------------------------------------------
    {
      name: "Checkout Revamp",
      version: "2.4.0",
      status: "staged",
      targetDaysFromNow: 6,
      createdDaysAgo: 24,
      scopeSummary:
        "Redesigned checkout with a faster three step flow, saved carts and clearer error recovery. Includes onboarding polish and reporting filters.",
      releaseNotes:
        "New checkout funnel, saved cart persistence, refreshed onboarding checklist and additional reporting filters. One database migration for saved carts.",
      riskNotes:
        "Checkout is a high traffic, high revenue path. The new funnel is well tested but a couple of edge cases and a reporting filter defect remain open.",
      manualRiskAdjustment: -3,
      manualRiskNote: "Slight caution applied. Checkout funnel is new and the saved cart migration runs on first deploy.",
      features: [
        { title: "Three step checkout funnel", description: "Condensed cart to confirmation into three clear steps.", area: "Checkout", type: "feature", riskLevel: "high" },
        { title: "Saved carts", description: "Persist carts across sessions and devices.", area: "Checkout", type: "feature", riskLevel: "medium" },
        { title: "Inline checkout error recovery", description: "Recover from payment declines without losing the cart.", area: "Checkout", type: "improvement", riskLevel: "medium" },
        { title: "Onboarding checklist polish", description: "Clearer first run checklist with progress.", area: "Onboarding", type: "improvement", riskLevel: "low" },
        { title: "Reporting saved filters", description: "Save and reuse report filter sets.", area: "Reporting", type: "feature", riskLevel: "medium" },
      ],
      risks: [
        { label: "Saved cart migration runs on first deploy", category: "data", severity: "high", note: "Migration rehearsed on a production copy. Rollback script prepared.", mitigated: false },
        { label: "Checkout funnel is a brand new flow", category: "scope", severity: "medium", note: "Covered by P0 e2e tests and a staged rollout.", mitigated: true },
        { label: "Reporting filters add query load", category: "performance", severity: "low", note: "Indexed and load tested.", mitigated: true },
      ],
      tests: [
        { title: "Complete checkout with saved card", area: "Checkout", priority: "P0", type: "e2e", status: "passed", executedDaysAgo: 2 },
        { title: "Checkout recovers from payment decline", area: "Checkout", priority: "P0", type: "e2e", status: "passed", executedDaysAgo: 2 },
        { title: "Saved cart restored across sessions", area: "Checkout", priority: "P0", type: "functional", status: "passed", isRegression: true, executedDaysAgo: 3 },
        { title: "Checkout funnel step validation", area: "Checkout", priority: "P1", type: "functional", status: "passed", executedDaysAgo: 3 },
        { title: "Saved cart migration integrity", area: "Checkout", priority: "P1", type: "integration", status: "passed", executedDaysAgo: 4 },
        { title: "Apply discount code at checkout", area: "Checkout", priority: "P2", type: "functional", status: "passed", executedDaysAgo: 4 },
        { title: "Onboarding checklist completes", area: "Onboarding", priority: "P1", type: "functional", status: "passed", executedDaysAgo: 5 },
        { title: "Onboarding skip and resume", area: "Onboarding", priority: "P2", type: "functional", status: "passed", executedDaysAgo: 5 },
        { title: "Reporting saved filter persists", area: "Reporting", priority: "P1", type: "functional", status: "failed", notes: "Filter set does not persist after re-login.", executedDaysAgo: 1 },
        { title: "Reporting export with saved filter", area: "Reporting", priority: "P2", type: "integration", status: "blocked", notes: "Blocked by the saved filter defect.", executedDaysAgo: 1 },
        { title: "Search still ranks correctly", area: "Search", priority: "P2", type: "regression", status: "passed", isRegression: true, executedDaysAgo: 6 },
        { title: "Notification on order confirmation", area: "Notifications", priority: "P2", type: "integration", status: "passed", executedDaysAgo: 6 },
        { title: "Mobile checkout layout", area: "Mobile", priority: "P2", type: "functional", status: "passed", executedDaysAgo: 4 },
        { title: "Checkout accessibility pass", area: "Checkout", priority: "P3", type: "functional", status: "not_run", notes: "Scheduled for the final QA day." },
      ],
      defects: [
        { key: "DEF-110", title: "Saved report filter lost after re-login", description: "Filter set is not restored when the user signs back in.", severity: "major", priority: "P1", status: "open", area: "Reporting", reportedDaysAgo: 4 },
        { key: "DEF-111", title: "Discount code field accepts trailing spaces", description: "Codes with trailing whitespace are rejected with an unclear error.", severity: "major", priority: "P2", status: "open", area: "Checkout", reportedDaysAgo: 12 },
        { key: "DEF-112", title: "Onboarding progress bar off by one", description: "Progress shows 3 of 4 when all steps complete.", severity: "minor", priority: "P3", status: "open", area: "Onboarding", reportedDaysAgo: 6 },
        { key: "DEF-113", title: "Saved cart icon tooltip truncated on mobile", description: "Tooltip text is clipped on small screens.", severity: "minor", priority: "P3", status: "open", area: "Mobile", reportedDaysAgo: 3 },
        { key: "DEF-114", title: "Checkout spinner flicker on slow networks", description: "Brief double spinner during step transition.", severity: "critical", priority: "P1", status: "resolved", area: "Checkout", reportedDaysAgo: 9, resolvedDaysAgo: 2 },
        { key: "DEF-115", title: "Confirmation email missing order link", description: "Order link omitted in one email template.", severity: "trivial", priority: "P3", status: "closed", area: "Notifications", reportedDaysAgo: 10, resolvedDaysAgo: 5 },
      ],
      decisions: [],
      activity: [
        { type: "test_updated", summary: 'Test "Reporting saved filter persists" marked failed', detail: "Filter set does not persist after re-login.", actor: "QA", hoursAgo: 26 },
        { type: "defect_added", summary: "DEF-110 logged: Saved report filter lost after re-login", detail: "major in Reporting.", actor: "QA", hoursAgo: 4 * 24 },
        { type: "defect_updated", summary: "DEF-114 updated to resolved", detail: "Spinner flicker fixed and verified.", actor: "QA", hoursAgo: 2 * 24 },
        { type: "test_updated", summary: 'Test "Complete checkout with saved card" marked passed', actor: "QA", hoursAgo: 2 * 24 + 3 },
        { type: "risk_updated", summary: "Manual readiness adjustment set to -3", detail: "Checkout funnel is new and the saved cart migration runs on first deploy.", actor: "Ali Awad", hoursAgo: 30 },
        { type: "feature_added", summary: "Release Checkout Revamp (2.4.0) created", detail: "5 features and 3 risk factors captured.", actor: "Ali Awad", hoursAgo: 24 * 24 },
      ],
    },

    // -----------------------------------------------------------------------
    // v2.5.0 - upcoming, "Not ready" with an open blocker
    // -----------------------------------------------------------------------
    {
      name: "Payments Platform",
      version: "2.5.0",
      status: "in_qa",
      targetDaysFromNow: 27,
      createdDaysAgo: 12,
      scopeSummary:
        "New payments platform with multiple providers, stored payment methods and a public payments API. The largest and riskiest release of the quarter.",
      releaseNotes:
        "Adds a provider abstraction, stored payment methods, partial refunds and a versioned public payments API. Several schema changes.",
      riskNotes:
        "High risk. Money movement, a public API surface and several providers. A double charge blocker is currently open and critical paths are not fully verified.",
      features: [
        { title: "Multi provider payments", description: "Abstraction over multiple payment providers with failover.", area: "Payments", type: "feature", riskLevel: "high" },
        { title: "Stored payment methods", description: "Securely store and reuse payment methods.", area: "Payments", type: "feature", riskLevel: "high" },
        { title: "Partial refunds", description: "Refund part of an order.", area: "Payments", type: "feature", riskLevel: "high" },
        { title: "Public payments API v1", description: "Versioned, documented public API for payments.", area: "Public API", type: "feature", riskLevel: "high" },
        { title: "Checkout uses new payments core", description: "Route checkout through the new payments platform.", area: "Checkout", type: "improvement", riskLevel: "high" },
        { title: "Payment receipts", description: "Generate and email receipts.", area: "Notifications", type: "feature", riskLevel: "medium" },
      ],
      risks: [
        { label: "Real money movement across providers", category: "data", severity: "high", note: "Reconciliation suite in progress.", mitigated: false },
        { label: "Public API becomes a long term contract", category: "scope", severity: "high", note: "API review not yet complete.", mitigated: false },
        { label: "Provider failover under load", category: "dependency", severity: "high", note: "Chaos test pending.", mitigated: false },
        { label: "PCI scope expansion for stored methods", category: "security", severity: "medium", note: "Security review scheduled.", mitigated: false },
      ],
      tests: [
        { title: "Charge succeeds on primary provider", area: "Payments", priority: "P0", type: "e2e", status: "failed", notes: "Double charge observed under retry. Linked to DEF-120.", executedDaysAgo: 2 },
        { title: "Failover to secondary provider", area: "Payments", priority: "P0", type: "e2e", status: "not_run", notes: "Awaiting a stable test environment." },
        { title: "Stored payment method reused", area: "Payments", priority: "P0", type: "functional", status: "not_run" },
        { title: "Partial refund processes correctly", area: "Payments", priority: "P1", type: "functional", status: "failed", notes: "Refund amount rounding mismatch.", executedDaysAgo: 3 },
        { title: "Public API auth and rate limit", area: "Public API", priority: "P1", type: "integration", status: "not_run" },
        { title: "Public API schema contract", area: "Public API", priority: "P1", type: "integration", status: "not_run" },
        { title: "Checkout routes through new core", area: "Checkout", priority: "P0", type: "e2e", status: "passed", isRegression: true, executedDaysAgo: 4 },
        { title: "Receipt email generated", area: "Notifications", priority: "P2", type: "integration", status: "passed", executedDaysAgo: 5 },
        { title: "Refund receipt generated", area: "Notifications", priority: "P3", type: "integration", status: "not_run" },
        { title: "Provider timeout handled gracefully", area: "Payments", priority: "P1", type: "functional", status: "blocked", notes: "Blocked by environment instability.", executedDaysAgo: 2 },
      ],
      defects: [
        { key: "DEF-120", title: "Double charge on payment retry", description: "A network retry can charge the customer twice. Reproduced on the primary provider.", severity: "blocker", priority: "P0", status: "open", area: "Payments", isBlocker: true, reportedDaysAgo: 14 },
        { key: "DEF-121", title: "Partial refund rounding mismatch", description: "Refund amount is off by a cent on certain totals.", severity: "critical", priority: "P1", status: "open", area: "Payments", reportedDaysAgo: 8 },
        { key: "DEF-122", title: "Public API returns 500 on unknown field", description: "Unknown request fields cause an unhandled error instead of a 400.", severity: "major", priority: "P1", status: "open", area: "Public API", reportedDaysAgo: 6 },
        { key: "DEF-123", title: "Stored method list not paginated", description: "Accounts with many methods load slowly.", severity: "major", priority: "P2", status: "in_progress", area: "Payments", reportedDaysAgo: 5 },
        { key: "DEF-124", title: "Receipt total formatting locale issue", description: "Totals use the wrong decimal separator in some locales.", severity: "minor", priority: "P3", status: "open", area: "Notifications", reportedDaysAgo: 4 },
      ],
      decisions: [
        { decision: "not_ready", scoreSnapshot: 38, decidedBy: "Ali Awad", notes: "Blocker DEF-120 must be fixed and critical paths verified before we reconsider.", daysAgo: 1 },
      ],
      activity: [
        { type: "decision_recorded", summary: "Decision recorded: not ready", detail: "Readiness score 38 at time of decision.", actor: "Ali Awad", hoursAgo: 22 },
        { type: "defect_added", summary: "DEF-120 logged: Double charge on payment retry", detail: "blocker in Payments.", actor: "QA", hoursAgo: 14 * 24 },
        { type: "test_updated", summary: 'Test "Charge succeeds on primary provider" marked failed', detail: "Double charge observed under retry.", actor: "QA", hoursAgo: 2 * 24 },
        { type: "defect_added", summary: "DEF-121 logged: Partial refund rounding mismatch", detail: "critical in Payments.", actor: "QA", hoursAgo: 8 * 24 },
        { type: "risk_updated", summary: "Risk factor added: Provider failover under load", detail: "high dependency risk.", actor: "Ali Awad", hoursAgo: 9 * 24 },
        { type: "feature_added", summary: "Release Payments Platform (2.5.0) created", detail: "6 features and 4 risk factors captured.", actor: "Ali Awad", hoursAgo: 12 * 24 },
      ],
    },
  ];
}

/** Clears every table and inserts the demo workspace. Safe to run repeatedly. */
export function seedDatabase(db: SeedDb, now = Date.now()): { releaseCount: number } {
  // Delete children first to respect foreign keys, including null-release activity.
  db.delete(testResults).run();
  db.delete(activityEvents).run();
  db.delete(releaseDecisions).run();
  db.delete(defects).run();
  db.delete(riskFactors).run();
  db.delete(testCases).run();
  db.delete(features).run();
  db.delete(releases).run();

  const data = buildReleases();

  for (const r of data) {
    const release = db
      .insert(releases)
      .values({
        name: r.name,
        version: r.version,
        status: r.status,
        targetDate: new Date(now + r.targetDaysFromNow * DAY),
        scopeSummary: r.scopeSummary,
        releaseNotes: r.releaseNotes,
        riskNotes: r.riskNotes,
        manualRiskAdjustment: r.manualRiskAdjustment ?? 0,
        manualRiskNote: r.manualRiskNote ?? null,
        isDemo: true,
        createdAt: new Date(now - r.createdDaysAgo * DAY),
        updatedAt: new Date(now - HOUR),
      })
      .returning()
      .get();

    for (const f of r.features) {
      db.insert(features)
        .values({
          releaseId: release.id,
          title: f.title,
          description: f.description,
          area: f.area,
          type: f.type,
          riskLevel: f.riskLevel,
          createdAt: new Date(now - r.createdDaysAgo * DAY + HOUR),
        })
        .run();
    }

    for (const rk of r.risks) {
      db.insert(riskFactors)
        .values({
          releaseId: release.id,
          label: rk.label,
          category: rk.category,
          severity: rk.severity,
          note: rk.note,
          mitigated: rk.mitigated,
          createdAt: new Date(now - r.createdDaysAgo * DAY + 2 * HOUR),
        })
        .run();
    }

    for (const t of r.tests) {
      const testCase = db
        .insert(testCases)
        .values({
          releaseId: release.id,
          title: t.title,
          area: t.area,
          priority: t.priority,
          type: t.type,
          status: t.status,
          isRegression: t.isRegression ?? false,
          notes: t.notes ?? null,
          createdAt: new Date(now - r.createdDaysAgo * DAY + 3 * HOUR),
          updatedAt:
            t.executedDaysAgo !== undefined
              ? new Date(now - t.executedDaysAgo * DAY)
              : new Date(now - r.createdDaysAgo * DAY + 3 * HOUR),
        })
        .returning()
        .get();

      if (t.status !== "not_run" && t.executedDaysAgo !== undefined) {
        db.insert(testResults)
          .values({
            testCaseId: testCase.id,
            status: t.status,
            note: t.notes ?? null,
            executedBy: "QA",
            executedAt: new Date(now - t.executedDaysAgo * DAY),
          })
          .run();
      }
    }

    for (const d of r.defects) {
      db.insert(defects)
        .values({
          releaseId: release.id,
          key: d.key,
          title: d.title,
          description: d.description,
          severity: d.severity,
          priority: d.priority,
          status: d.status,
          area: d.area,
          isBlocker: d.isBlocker ?? d.severity === "blocker",
          reportedAt: new Date(now - d.reportedDaysAgo * DAY),
          resolvedAt:
            d.resolvedDaysAgo !== undefined ? new Date(now - d.resolvedDaysAgo * DAY) : null,
          updatedAt: new Date(
            now - (d.resolvedDaysAgo ?? d.reportedDaysAgo) * DAY,
          ),
        })
        .run();
    }

    for (const dec of r.decisions) {
      db.insert(releaseDecisions)
        .values({
          releaseId: release.id,
          decision: dec.decision,
          scoreSnapshot: dec.scoreSnapshot,
          decidedBy: dec.decidedBy,
          notes: dec.notes,
          createdAt: new Date(now - dec.daysAgo * DAY),
        })
        .run();
    }

    for (const a of r.activity) {
      db.insert(activityEvents)
        .values({
          releaseId: release.id,
          type: a.type,
          summary: a.summary,
          detail: a.detail ?? null,
          actor: a.actor,
          createdAt: new Date(now - a.hoursAgo * HOUR),
        })
        .run();
    }
  }

  return { releaseCount: data.length };
}
