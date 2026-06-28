import { AlertOctagon, AlertTriangle, CheckCircle2, Info } from "lucide-react";
import type { AssistantFinding, FindingSeverity } from "@/lib/risk/assistant";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

const SEVERITY_META: Record<
  FindingSeverity,
  { label: string; tone: "critical" | "caution" | "info"; icon: typeof AlertOctagon }
> = {
  high: { label: "High", tone: "critical", icon: AlertOctagon },
  medium: { label: "Medium", tone: "caution", icon: AlertTriangle },
  low: { label: "Low", tone: "info", icon: Info },
};

export function FindingList({
  findings,
  compact = false,
  limit,
}: {
  findings: AssistantFinding[];
  compact?: boolean;
  limit?: number;
}) {
  const shown = limit ? findings.slice(0, limit) : findings;

  if (shown.length === 0) {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-ready/25 bg-ready-surface px-4 py-3 text-sm text-ready-soft">
        <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden />
        <span>No outstanding findings. This release looks clean.</span>
      </div>
    );
  }

  return (
    <ul className="space-y-3">
      {shown.map((finding) => {
        const meta = SEVERITY_META[finding.severity];
        const Icon = finding.category === "positive" ? CheckCircle2 : meta.icon;
        const tone = finding.category === "positive" ? "ready" : meta.tone;
        return (
          <li
            key={finding.id}
            className={cn(
              "rounded-xl border border-border bg-surface-inset/50 p-4",
              tone === "critical" && "border-l-2 border-l-critical",
              tone === "caution" && "border-l-2 border-l-caution",
            )}
          >
            <div className="flex items-start gap-3">
              <Icon
                className={cn(
                  "mt-0.5 h-5 w-5 shrink-0",
                  tone === "critical" && "text-critical",
                  tone === "caution" && "text-caution",
                  tone === "info" && "text-info",
                  tone === "ready" && "text-ready",
                )}
                aria-hidden
              />
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold text-foreground">{finding.title}</p>
                  {finding.category !== "positive" && (
                    <Badge tone={meta.tone}>{meta.label}</Badge>
                  )}
                </div>
                <p className="text-sm text-foreground-muted">{finding.detail}</p>
                {!compact && finding.evidence.length > 0 && (
                  <ul className="mt-1 space-y-0.5">
                    {finding.evidence.slice(0, 5).map((item, i) => (
                      <li
                        key={i}
                        className="flex gap-2 text-xs text-foreground-subtle"
                      >
                        <span aria-hidden className="text-foreground-subtle">
                          ·
                        </span>
                        <span className="font-mono">{item}</span>
                      </li>
                    ))}
                  </ul>
                )}
                {!compact && (
                  <p className="pt-1 text-sm text-foreground">
                    <span className="font-medium text-brand-soft">Recommended: </span>
                    {finding.recommendation}
                  </p>
                )}
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
