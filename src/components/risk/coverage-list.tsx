import type { AreaCoverage } from "@/lib/risk/types";
import type { Tone } from "@/lib/domain";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { SegmentBar } from "@/components/ui/progress";
import { percent } from "@/lib/utils";

const HEALTH_META: Record<AreaCoverage["health"], { label: string; tone: Tone }> = {
  solid: { label: "Solid", tone: "ready" },
  watch: { label: "Watch", tone: "caution" },
  gap: { label: "Gap", tone: "critical" },
};

export function CoverageList({ areas }: { areas: AreaCoverage[] }) {
  if (areas.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-border px-4 py-6 text-center text-sm text-foreground-muted">
        No functional areas captured yet.
      </p>
    );
  }

  return (
    <ul className="space-y-3">
      {areas.map((area) => {
        const meta = HEALTH_META[area.health];
        return (
          <li key={area.area} className="rounded-xl border border-border bg-surface-inset/40 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-foreground">{area.area}</span>
                {area.highRisk && <Badge tone="critical">High risk</Badge>}
              </div>
              <Badge tone={meta.tone} dot>
                {meta.label}
              </Badge>
            </div>
            <div className="mt-3">
              <SegmentBar
                segments={[
                  { value: area.passed, tone: "ready", label: "Passed" },
                  { value: area.failed, tone: "critical", label: "Failed" },
                  { value: area.blocked, tone: "caution", label: "Blocked" },
                  { value: area.notRun, tone: "neutral", label: "Not run" },
                ]}
              />
            </div>
            <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-foreground-muted">
              <span>
                <span className="font-medium text-foreground">{area.testsTotal}</span> tests
              </span>
              <span className="text-ready">{area.passed} passed</span>
              {area.failed > 0 && <span className="text-critical">{area.failed} failed</span>}
              {area.blocked > 0 && <span className="text-caution">{area.blocked} blocked</span>}
              {area.notRun > 0 && (
                <span className="text-foreground-subtle">{area.notRun} not run</span>
              )}
              {area.openDefects > 0 && (
                <span className="text-critical-soft">
                  {area.openDefects} open {area.openDefects === 1 ? "defect" : "defects"}
                </span>
              )}
              <span className={cn("ml-auto font-medium", area.testsTotal > 0 ? "text-foreground" : "text-foreground-subtle")}>
                {area.testsTotal > 0 ? `${percent(area.passRate)} passing` : "no tests"}
              </span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
