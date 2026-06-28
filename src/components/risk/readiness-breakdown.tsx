import type { ReadinessReport } from "@/lib/risk/types";
import { cn } from "@/lib/utils";
import { CheckCircle2 } from "lucide-react";

const CATEGORY_LABELS: Record<string, string> = {
  defects: "Defects",
  tests: "Test results",
  coverage: "Coverage",
  scope: "Scope",
  schedule: "Schedule",
  risk: "Risk factors",
  manual: "Manual",
};

export function ReadinessBreakdown({ report }: { report: ReadinessReport }) {
  const { factors } = report;

  if (factors.length === 0) {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-ready/25 bg-ready-surface px-4 py-3 text-sm text-ready-soft">
        <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden />
        <span>Nothing is reducing readiness. The score is a full 100.</span>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between rounded-xl bg-surface-inset/60 px-4 py-3 text-sm">
        <span className="text-foreground-muted">Starting score</span>
        <span className="font-mono tabular-nums text-foreground">100</span>
      </div>
      <ul className="space-y-2">
        {factors.map((factor) => {
          const positive = factor.impact > 0;
          return (
            <li
              key={factor.id}
              className="flex items-start justify-between gap-4 rounded-xl border border-border bg-surface-inset/40 px-4 py-3"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium text-foreground">{factor.label}</span>
                  <span className="rounded-md bg-white/[0.05] px-1.5 py-0.5 text-[0.65rem] font-medium uppercase tracking-wide text-foreground-subtle">
                    {CATEGORY_LABELS[factor.category] ?? factor.category}
                  </span>
                </div>
                <p className="text-xs text-foreground-muted">{factor.detail}</p>
              </div>
              <span
                className={cn(
                  "shrink-0 font-mono text-sm font-semibold tabular-nums",
                  positive ? "text-ready" : "text-critical",
                )}
              >
                {positive ? "+" : ""}
                {factor.impact}
              </span>
            </li>
          );
        })}
      </ul>
      <div className="flex items-center justify-between rounded-xl bg-brand/10 px-4 py-3 text-sm ring-1 ring-inset ring-brand/20">
        <span className="font-medium text-foreground">Readiness score</span>
        <span className="font-mono text-lg font-semibold tabular-nums text-foreground">
          {report.score}
        </span>
      </div>
    </div>
  );
}
