import type { Tone } from "@/lib/domain";
import { DEFECT_SEVERITY_LABELS } from "@/lib/domain";
import type { ReadinessReport, ReleaseSnapshot } from "./types";

export type FindingSeverity = "high" | "medium" | "low";

export type FindingCategory =
  | "blocker"
  | "defects"
  | "coverage"
  | "tests"
  | "risk"
  | "schedule"
  | "process"
  | "positive";

export interface AssistantFinding {
  id: string;
  severity: FindingSeverity;
  category: FindingCategory;
  title: string;
  detail: string;
  recommendation: string;
  evidence: string[];
  tone: Tone;
}

export interface AssistantReport {
  releaseId: string;
  headline: string;
  findings: AssistantFinding[];
  nextActions: string[];
  summary: { high: number; medium: number; low: number };
  methodology: string;
}

const SEVERITY_RANK: Record<FindingSeverity, number> = { high: 0, medium: 1, low: 2 };

/**
 * The Risk Review Assistant. It inspects a release snapshot and its readiness
 * report and returns prioritised, plain-language findings with concrete next
 * actions. It is deliberately rule-based and deterministic: every finding maps
 * to data you can verify yourself. No language model or external service is
 * involved, which is why the same release always produces the same review.
 */
export function reviewRelease(
  snapshot: ReleaseSnapshot,
  report: ReadinessReport,
): AssistantReport {
  const findings: AssistantFinding[] = [];
  const { metrics } = report;
  const activeDefects = snapshot.defects.filter((d) =>
    ["open", "in_progress"].includes(d.status),
  );

  // 1. Open blockers ---------------------------------------------------------
  const blockerDefects = activeDefects.filter(
    (d) => d.isBlocker || d.severity === "blocker",
  );
  if (blockerDefects.length > 0) {
    findings.push({
      id: "open-blockers",
      severity: "high",
      category: "blocker",
      title: `${blockerDefects.length} open ${blockerDefects.length === 1 ? "blocker must" : "blockers must"} be resolved before shipping`,
      detail:
        "Blockers are hard gates. The release cannot be recommended for ship while any blocker is unresolved.",
      recommendation:
        "Drive each blocker to resolution or formally descope the affected work before deciding to ship.",
      evidence: blockerDefects.map((d) => `${d.key} ${d.title} (${d.area})`),
      tone: "critical",
    });
  }

  // 2. Open critical defects -------------------------------------------------
  const criticalDefects = activeDefects.filter(
    (d) => d.severity === "critical" && !d.isBlocker,
  );
  if (criticalDefects.length > 0) {
    findings.push({
      id: "critical-defects",
      severity: "high",
      category: "defects",
      title: `${criticalDefects.length} open critical ${criticalDefects.length === 1 ? "defect" : "defects"}`,
      detail:
        "Critical defects cap the recommendation at ship with risks until they are resolved or accepted.",
      recommendation:
        "Resolve the critical defects, or record an explicit risk acceptance with an owner and a follow-up plan.",
      evidence: criticalDefects.map((d) => `${d.key} ${d.title} (${d.area})`),
      tone: "critical",
    });
  }

  // 3. Failing P0 tests ------------------------------------------------------
  const p0Failed = snapshot.tests.filter(
    (t) => t.priority === "P0" && t.status === "failed",
  );
  if (p0Failed.length > 0) {
    findings.push({
      id: "p0-failing",
      severity: "high",
      category: "tests",
      title: `${p0Failed.length} critical-path P0 ${p0Failed.length === 1 ? "test is" : "tests are"} failing`,
      detail: "P0 tests cover the most important user journeys and must pass to ship cleanly.",
      recommendation:
        "Investigate each P0 failure, file or link a defect, and re-run once a fix lands.",
      evidence: p0Failed.map((t) => `${t.title} (${t.area})`),
      tone: "critical",
    });
  }

  // 4. Regression failures ---------------------------------------------------
  const regressionFailures = snapshot.tests.filter(
    (t) => t.isRegression && t.status === "failed",
  );
  if (regressionFailures.length > 0) {
    findings.push({
      id: "regression-failures",
      severity: "high",
      category: "tests",
      title: `${regressionFailures.length} regression ${regressionFailures.length === 1 ? "failure" : "failures"} detected`,
      detail:
        "Regression failures indicate that something which previously worked has broken in this candidate.",
      recommendation:
        "Treat regressions as release risks. Confirm whether they are new defects and block on the most severe.",
      evidence: regressionFailures.map((t) => `${t.title} (${t.area})`),
      tone: "critical",
    });
  }

  // 5. Under-covered high-risk areas ----------------------------------------
  const gapAreas = report.coverageByArea.filter(
    (c) => c.highRisk && c.health === "gap",
  );
  if (gapAreas.length > 0) {
    findings.push({
      id: "high-risk-coverage",
      severity: "high",
      category: "coverage",
      title: `${gapAreas.length} high-risk ${gapAreas.length === 1 ? "area is" : "areas are"} under-covered`,
      detail:
        "These areas contain high-risk features but have failing tests, open defects, or low execution.",
      recommendation:
        "Prioritise verification here. Add or run targeted tests until each area reaches a passing baseline.",
      evidence: gapAreas.map(
        (c) =>
          `${c.area}: ${c.passed}/${c.testsTotal} passing, ${c.openDefects} open ${c.openDefects === 1 ? "defect" : "defects"}`,
      ),
      tone: "critical",
    });
  }

  // 6. Risky combinations ----------------------------------------------------
  const riskyCombos = report.coverageByArea.filter((c) => {
    const hasNotRunOrFailed = c.notRun > 0 || c.failed > 0;
    return c.highRisk && hasNotRunOrFailed && c.openDefects > 0 && c.health !== "gap";
  });
  if (riskyCombos.length > 0) {
    findings.push({
      id: "risky-combinations",
      severity: "medium",
      category: "risk",
      title: `${riskyCombos.length} risky ${riskyCombos.length === 1 ? "combination" : "combinations"} of high risk, weak tests and open defects`,
      detail:
        "High-risk work paired with incomplete testing and an open defect is a common source of escaped bugs.",
      recommendation:
        "Close the loop in each area: finish the tests and resolve or accept the defect before sign off.",
      evidence: riskyCombos.map(
        (c) =>
          `${c.area}: ${c.notRun} not run, ${c.failed} failing, ${c.openDefects} open ${c.openDefects === 1 ? "defect" : "defects"}`,
      ),
      tone: "caution",
    });
  }

  // 7. P0 tests not executed -------------------------------------------------
  const p0NotRun = snapshot.tests.filter(
    (t) => t.priority === "P0" && t.status === "not_run",
  );
  if (p0NotRun.length > 0) {
    findings.push({
      id: "p0-not-run",
      severity: "high",
      category: "coverage",
      title: `${p0NotRun.length} P0 ${p0NotRun.length === 1 ? "test has" : "tests have"} not been executed`,
      detail: "Critical-path coverage is incomplete while these tests remain unexecuted.",
      recommendation: "Schedule and run the outstanding P0 tests before the readiness review.",
      evidence: p0NotRun.map((t) => `${t.title} (${t.area})`),
      tone: "caution",
    });
  }

  // 8. Features with no test coverage ---------------------------------------
  const areasWithTests = new Set(snapshot.tests.map((t) => t.area));
  const untestedFeatures = snapshot.features.filter(
    (f) => !areasWithTests.has(f.area),
  );
  if (untestedFeatures.length > 0) {
    findings.push({
      id: "untested-features",
      severity: untestedFeatures.some((f) => f.riskLevel === "high") ? "high" : "medium",
      category: "coverage",
      title: `${untestedFeatures.length} scoped ${untestedFeatures.length === 1 ? "feature has" : "features have"} no tests in that area`,
      detail: "Shipping a feature without any verification in its area is a coverage blind spot.",
      recommendation: "Add at least one test case per scoped feature area, starting with high-risk work.",
      evidence: untestedFeatures.map((f) => `${f.title} (${f.area}, ${f.riskLevel} risk)`),
      tone: "caution",
    });
  }

  // 9. Aging defects ---------------------------------------------------------
  const AGING_THRESHOLD_DAYS = 10;
  const agingDefects = activeDefects
    .map((d) => ({
      defect: d,
      ageDays: Math.max(
        0,
        Math.floor((snapshot.now.getTime() - d.reportedAt.getTime()) / 86_400_000),
      ),
    }))
    .filter((x) => x.ageDays >= AGING_THRESHOLD_DAYS)
    .sort((a, b) => b.ageDays - a.ageDays);
  if (agingDefects.length > 0) {
    findings.push({
      id: "aging-defects",
      severity: "medium",
      category: "defects",
      title: `${agingDefects.length} open ${agingDefects.length === 1 ? "defect has" : "defects have"} been open over ${AGING_THRESHOLD_DAYS} days`,
      detail: "Aging defects tend to signal hidden complexity or unclear ownership.",
      recommendation: "Review aging defects for ownership and a decision: fix now, defer, or accept.",
      evidence: agingDefects.map(
        (x) =>
          `${x.defect.key} ${x.defect.title} (${x.ageDays} days, ${DEFECT_SEVERITY_LABELS[x.defect.severity]})`,
      ),
      tone: "caution",
    });
  }

  // 10. Execution gap --------------------------------------------------------
  if (metrics.testsTotal > 0 && metrics.executionRate < 0.85) {
    findings.push({
      id: "execution-gap",
      severity: metrics.executionRate < 0.6 ? "high" : "medium",
      category: "tests",
      title: `Only ${Math.round(metrics.executionRate * 100)}% of planned tests have run`,
      detail: `${metrics.testsNotRun} of ${metrics.testsTotal} tests are still not run, so readiness is based on partial evidence.`,
      recommendation: "Increase execution coverage before the decision, prioritising P0 and P1 tests.",
      evidence: [],
      tone: metrics.executionRate < 0.6 ? "critical" : "caution",
    });
  }

  // 11. Blocked tests --------------------------------------------------------
  if (metrics.testsBlocked > 0) {
    const blocked = snapshot.tests.filter((t) => t.status === "blocked");
    findings.push({
      id: "blocked-tests",
      severity: "medium",
      category: "tests",
      title: `${metrics.testsBlocked} ${metrics.testsBlocked === 1 ? "test is" : "tests are"} blocked`,
      detail: "Blocked tests cannot confirm behaviour and usually depend on an environment or fix.",
      recommendation: "Identify and clear the blockers so these tests can be executed.",
      evidence: blocked.slice(0, 6).map((t) => `${t.title} (${t.area})`),
      tone: "caution",
    });
  }

  // 12. Unmitigated high-severity risk factors -------------------------------
  const highRiskFactors = snapshot.riskFactors.filter(
    (r) => !r.mitigated && r.severity === "high",
  );
  if (highRiskFactors.length > 0) {
    findings.push({
      id: "unmitigated-risk",
      severity: "medium",
      category: "risk",
      title: `${highRiskFactors.length} high-severity risk ${highRiskFactors.length === 1 ? "factor is" : "factors are"} unmitigated`,
      detail: "Recorded high-severity risks have no mitigation marked.",
      recommendation: "Add a mitigation plan and mark each risk as mitigated, or accept it explicitly.",
      evidence: highRiskFactors.map((r) => `${r.label} (${r.category})`),
      tone: "caution",
    });
  }

  // 13. Schedule pressure ----------------------------------------------------
  if (
    (report.schedule.proximity === "imminent" || report.schedule.proximity === "overdue") &&
    report.recommendation !== "ready"
  ) {
    findings.push({
      id: "schedule-pressure",
      severity: "medium",
      category: "schedule",
      title:
        report.schedule.proximity === "overdue"
          ? "Target date has passed with open work remaining"
          : "Target date is days away with open work remaining",
      detail:
        "There is limited time to resolve the outstanding risks before the planned date.",
      recommendation:
        "Decide explicitly: extend the date, reduce scope, or accept the documented risks.",
      evidence: [
        `${report.schedule.daysToTarget} day${Math.abs(report.schedule.daysToTarget) === 1 ? "" : "s"} ${report.schedule.isPastDue ? "past" : "to"} target`,
      ],
      tone: "caution",
    });
  }

  // 14. Positive signal ------------------------------------------------------
  const solidAreas = report.coverageByArea.filter(
    (c) => c.health === "solid" && c.testsTotal > 0,
  );
  if (solidAreas.length > 0 && findings.length < 8) {
    findings.push({
      id: "solid-areas",
      severity: "low",
      category: "positive",
      title: `${solidAreas.length} ${solidAreas.length === 1 ? "area is" : "areas are"} fully verified and clean`,
      detail: "These areas have all tests executed and passing with no open defects.",
      recommendation: "No action needed. Keep these areas green through to release.",
      evidence: solidAreas.map((c) => `${c.area}: ${c.passed}/${c.testsTotal} passing`),
      tone: "ready",
    });
  }

  findings.sort((a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity]);

  const nextActions = buildNextActions(findings);

  const headline =
    report.recommendation === "ready"
      ? "No blocking issues found. This release looks ready to ship."
      : report.recommendation === "ready_with_risks"
        ? "This release can ship if the risks below are accepted and tracked."
        : "This release is not ready. Resolve the high-severity findings before shipping.";

  return {
    releaseId: report.releaseId,
    headline,
    findings,
    nextActions,
    summary: {
      high: findings.filter((f) => f.severity === "high").length,
      medium: findings.filter((f) => f.severity === "medium").length,
      low: findings.filter((f) => f.severity === "low").length,
    },
    methodology:
      "Rule-based analysis. Findings are generated from deterministic checks on this release's defects, tests, coverage and schedule. No language model is used.",
  };
}

function buildNextActions(findings: AssistantFinding[]): string[] {
  const actions: string[] = [];
  for (const finding of findings) {
    if (finding.severity === "low") continue;
    if (actions.length >= 5) break;
    const lead = finding.evidence[0] ? ` Start with ${finding.evidence[0]}.` : "";
    actions.push(`${finding.recommendation}${lead}`.trim());
  }
  if (actions.length === 0) {
    actions.push("Keep all areas green and record the ship decision with sign off.");
  }
  return actions;
}
