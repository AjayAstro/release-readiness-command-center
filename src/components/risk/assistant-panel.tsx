import { Sparkles, ListChecks, Info } from "lucide-react";
import type { AssistantReport } from "@/lib/risk/assistant";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { FindingList } from "./finding-list";

export function AssistantPanel({ report }: { report: AssistantReport }) {
  return (
    <Card>
      <CardHeader className="gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand/15 ring-1 ring-inset ring-brand/30">
              <Sparkles className="h-4 w-4 text-brand-soft" aria-hidden />
            </span>
            <CardTitle>Risk Review Assistant</CardTitle>
          </div>
          <Badge tone="brand">Rule-based analysis</Badge>
        </div>
        <p className="text-sm text-foreground-muted">{report.headline}</p>
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <Badge tone="critical">{report.summary.high} high</Badge>
          <Badge tone="caution">{report.summary.medium} medium</Badge>
          <Badge tone="info">{report.summary.low} low</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-5 pt-1">
        <FindingList findings={report.findings} />

        {report.nextActions.length > 0 && (
          <div className="rounded-xl border border-brand/20 bg-brand/[0.06] p-4">
            <div className="mb-2 flex items-center gap-2">
              <ListChecks className="h-4 w-4 text-brand-soft" aria-hidden />
              <h4 className="text-sm font-semibold text-foreground">Recommended next actions</h4>
            </div>
            <ol className="space-y-2">
              {report.nextActions.map((action, i) => (
                <li key={i} className="flex gap-2 text-sm text-foreground-muted">
                  <span className="font-mono text-xs text-brand-soft">{i + 1}.</span>
                  <span>{action}</span>
                </li>
              ))}
            </ol>
          </div>
        )}

        <p className="flex items-start gap-2 text-xs text-foreground-subtle">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
          {report.methodology}
        </p>
      </CardContent>
    </Card>
  );
}
