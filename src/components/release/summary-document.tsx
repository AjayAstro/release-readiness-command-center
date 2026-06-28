import { AlertOctagon, CheckCircle2 } from "lucide-react";
import type { ReleaseBundle } from "@/db/queries";
import type { AssistantReport } from "@/lib/risk/assistant";
import type {
  DecisionState,
  DefectSeverity,
  ReleaseStatus,
} from "@/lib/domain";
import {
  DECISION_STATE_LABELS,
  RECOMMENDATION_LABELS,
  RELEASE_STATUS_LABELS,
} from "@/lib/domain";
import { cn, formatDate, percent } from "@/lib/utils";
import { scoreTone, toneText } from "@/components/ui/tone";

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="border-t border-border py-5 print:border-[#d4d9e4]">
      <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-foreground-subtle print-muted">
        {title}
      </h2>
      {children}
    </section>
  );
}

function MetricCell({
  label,
  value,
  tone,
}: {
  label: string;
  value: string | number;
  tone?: "critical" | "caution" | "ready";
}) {
  return (
    <div className="rounded-lg border border-border p-3 print:border-[#d4d9e4]">
      <p className="text-xs text-foreground-subtle print-muted">{label}</p>
      <p
        className={cn(
          "mt-0.5 text-xl font-semibold tabular-nums",
          tone === "critical" && "text-critical",
          tone === "caution" && "text-caution",
          tone === "ready" && "text-ready",
          !tone && "text-foreground",
        )}
      >
        {value}
      </p>
    </div>
  );
}

export function ReadinessSummaryDocument({
  bundle,
  assistant,
  generatedAt,
}: {
  bundle: ReleaseBundle;
  assistant: AssistantReport;
  generatedAt: Date;
}) {
  const { release, report, features, defects, decisions } = bundle;
  const m = report.metrics;
  const tone = scoreTone(report.score);
  const topRisks = assistant.findings.filter((f) => f.severity !== "low").slice(0, 6);
  const openBlockers = defects.filter(
    (d) =>
      (d.isBlocker || d.severity === "blocker" || d.severity === "critical") &&
      ["open", "in_progress"].includes(d.status),
  );
  const latestDecision = decisions[0];

  return (
    <article className="print-surface glass rounded-2xl border border-border bg-surface/70 p-6 sm:p-8">
      {/* Header */}
      <header className="flex flex-col gap-4 pb-5 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-soft">
            Release Readiness Summary
          </p>
          <h1 className="mt-1 text-2xl font-semibold text-foreground">
            {release.name}{" "}
            <span className="font-mono text-base text-foreground-subtle print-muted">
              v{release.version}
            </span>
          </h1>
          <p className="mt-1 text-sm text-foreground-muted print-muted">
            Status {RELEASE_STATUS_LABELS[release.status as ReleaseStatus]} · Target{" "}
            {formatDate(release.targetDate)}
          </p>
        </div>
        <div className="text-right">
          <div className={cn("text-4xl font-bold tabular-nums", toneText[tone])}>
            {report.score}
          </div>
          <p className="text-xs uppercase tracking-wider text-foreground-subtle print-muted">
            Readiness
          </p>
        </div>
      </header>

      {/* Recommendation banner */}
      <div
        className={cn(
          "rounded-xl border p-4",
          report.recommendation === "ready" && "border-ready/30 bg-ready-surface",
          report.recommendation === "ready_with_risks" && "border-caution/30 bg-caution-surface",
          report.recommendation === "not_ready" && "border-critical/30 bg-critical-surface",
        )}
      >
        <p className={cn("text-lg font-semibold", toneText[scoreTone(report.score)])}>
          {RECOMMENDATION_LABELS[report.recommendation]}
        </p>
        <p className="mt-1 text-sm text-foreground-muted print-muted">
          {report.recommendationReason}
        </p>
      </div>

      {/* Key metrics */}
      <Section title="Key metrics">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <MetricCell label="Open blockers" value={m.blockers} tone={m.blockers > 0 ? "critical" : "ready"} />
          <MetricCell label="Critical defects" value={m.criticalDefects} tone={m.criticalDefects > 0 ? "critical" : "ready"} />
          <MetricCell label="Open defects" value={m.openDefects} tone={m.openDefects > 0 ? "caution" : "ready"} />
          <MetricCell label="High-risk areas" value={m.highRiskAreas} />
          <MetricCell label="Tests passing" value={`${m.testsPassed}/${m.testsTotal}`} />
          <MetricCell label="Pass rate" value={percent(m.passRate)} />
          <MetricCell label="Execution" value={percent(m.executionRate)} />
          <MetricCell label="Tests remaining" value={m.testsRemaining} tone={m.testsRemaining > 0 ? "caution" : "ready"} />
        </div>
      </Section>

      {/* Scope */}
      <Section title={`Release scope (${features.length} items)`}>
        {features.length === 0 ? (
          <p className="text-sm text-foreground-muted print-muted">No scope items captured.</p>
        ) : (
          <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {features.map((f) => (
              <li key={f.id} className="flex items-baseline gap-2 text-sm text-foreground">
                <span className="text-foreground-subtle print-muted">·</span>
                <span>
                  {f.title}{" "}
                  <span className="text-foreground-subtle print-muted">({f.area})</span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </Section>

      {/* Open blockers */}
      <Section title="Open blockers and critical defects">
        {openBlockers.length === 0 ? (
          <p className="flex items-center gap-2 text-sm text-ready">
            <CheckCircle2 className="h-4 w-4" aria-hidden />
            None open.
          </p>
        ) : (
          <ul className="space-y-1.5">
            {openBlockers.map((d) => (
              <li key={d.id} className="flex items-start gap-2 text-sm text-foreground">
                <AlertOctagon className="mt-0.5 h-4 w-4 shrink-0 text-critical" aria-hidden />
                <span>
                  <span className="font-mono text-xs text-foreground-muted print-muted">
                    {d.key}
                  </span>{" "}
                  {d.title}{" "}
                  <span className="text-foreground-subtle print-muted">
                    ({d.severity as DefectSeverity}, {d.area})
                  </span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </Section>

      {/* Top risks */}
      <Section title="Top risks">
        {topRisks.length === 0 ? (
          <p className="text-sm text-foreground-muted print-muted">
            No high or medium severity findings.
          </p>
        ) : (
          <ol className="space-y-2">
            {topRisks.map((f) => (
              <li key={f.id} className="text-sm">
                <span className="font-medium text-foreground">{f.title}.</span>{" "}
                <span className="text-foreground-muted print-muted">{f.recommendation}</span>
              </li>
            ))}
          </ol>
        )}
      </Section>

      {/* Next actions */}
      <Section title="Required next actions">
        <ol className="space-y-1.5">
          {assistant.nextActions.map((action, i) => (
            <li key={i} className="flex gap-2 text-sm text-foreground">
              <span className="font-mono text-xs text-foreground-subtle print-muted">{i + 1}.</span>
              {action}
            </li>
          ))}
        </ol>
      </Section>

      {/* Decision */}
      <Section title="Release decision">
        {latestDecision ? (
          <div className="text-sm">
            <p className="font-medium text-foreground">
              {DECISION_STATE_LABELS[latestDecision.decision as DecisionState]}
            </p>
            <p className="mt-0.5 text-foreground-muted print-muted">
              Recorded by {latestDecision.decidedBy} at readiness score{" "}
              {latestDecision.scoreSnapshot} on {formatDate(latestDecision.createdAt)}.
            </p>
            {latestDecision.notes && (
              <p className="mt-2 text-foreground-muted print-muted">{latestDecision.notes}</p>
            )}
          </div>
        ) : (
          <p className="text-sm text-foreground-muted print-muted">
            No decision has been recorded yet. Use the decision panel below to sign off.
          </p>
        )}
      </Section>

      <footer className="border-t border-border pt-4 text-xs text-foreground-subtle print-muted print:border-[#d4d9e4]">
        Generated {formatDate(generatedAt)} · {assistant.methodology}
      </footer>
    </article>
  );
}
