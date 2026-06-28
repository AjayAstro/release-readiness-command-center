import { Ban } from "lucide-react";
import type { DefectRow } from "@/db/schema";
import type { DefectSeverity, DefectStatus, TestPriority } from "@/lib/domain";
import { ACTIVE_DEFECT_STATUSES } from "@/lib/domain";
import { DefectSeverityBadge, PriorityTag } from "@/components/ui/status";
import { cn } from "@/lib/utils";
import { DefectStatusControl } from "./defect-status-control";

const SEVERITY_ORDER: Record<DefectSeverity, number> = {
  blocker: 0,
  critical: 1,
  major: 2,
  minor: 3,
  trivial: 4,
};
const STATUS_ORDER: Record<DefectStatus, number> = {
  open: 0,
  in_progress: 1,
  resolved: 2,
  closed: 3,
  wont_fix: 4,
};

function ageDays(from: Date, now: Date): number {
  return Math.max(0, Math.floor((now.getTime() - from.getTime()) / 86_400_000));
}

export function DefectTable({ defects, now = new Date() }: { defects: DefectRow[]; now?: Date }) {
  const sorted = [...defects].sort((a, b) => {
    const s = STATUS_ORDER[a.status as DefectStatus] - STATUS_ORDER[b.status as DefectStatus];
    if (s !== 0) return s;
    return (
      SEVERITY_ORDER[a.severity as DefectSeverity] - SEVERITY_ORDER[b.severity as DefectSeverity]
    );
  });

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[680px] border-collapse text-sm">
        <thead>
          <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-foreground-subtle">
            <th scope="col" className="px-3 py-2 font-medium">ID</th>
            <th scope="col" className="px-3 py-2 font-medium">Defect</th>
            <th scope="col" className="px-3 py-2 font-medium">Severity</th>
            <th scope="col" className="px-3 py-2 font-medium">Area</th>
            <th scope="col" className="px-3 py-2 font-medium">Age</th>
            <th scope="col" className="px-3 py-2 text-right font-medium">Status</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((defect) => {
            const active = ACTIVE_DEFECT_STATUSES.includes(defect.status as DefectStatus);
            const age = ageDays(defect.reportedAt, now);
            return (
              <tr
                key={defect.id}
                className="border-b border-border/60 align-top transition-colors hover:bg-white/[0.02]"
              >
                <td className="px-3 py-3">
                  <span className="font-mono text-xs text-foreground-muted">{defect.key}</span>
                </td>
                <td className="px-3 py-3">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-foreground">{defect.title}</span>
                    {defect.isBlocker && (
                      <span
                        className="inline-flex items-center gap-1 rounded-md bg-critical-surface px-1.5 py-0.5 text-[0.65rem] font-semibold text-critical-soft"
                        title="Release blocker"
                      >
                        <Ban className="h-3 w-3" aria-hidden />
                        Blocker
                      </span>
                    )}
                    <PriorityTag priority={defect.priority as TestPriority} />
                  </div>
                  {defect.description && (
                    <p className="mt-0.5 max-w-md text-xs text-foreground-muted">
                      {defect.description}
                    </p>
                  )}
                </td>
                <td className="px-3 py-3">
                  <DefectSeverityBadge severity={defect.severity as DefectSeverity} />
                </td>
                <td className="px-3 py-3 text-foreground-muted">{defect.area}</td>
                <td className="px-3 py-3">
                  <span
                    className={cn(
                      "text-xs tabular-nums",
                      active && age >= 10
                        ? "text-caution"
                        : active
                          ? "text-foreground-muted"
                          : "text-foreground-subtle",
                    )}
                  >
                    {active ? `${age}d open` : "resolved"}
                  </span>
                </td>
                <td className="px-3 py-3 text-right">
                  <DefectStatusControl id={defect.id} status={defect.status as DefectStatus} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
