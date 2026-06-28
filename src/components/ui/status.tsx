import {
  DEFECT_SEVERITY_LABELS,
  DEFECT_SEVERITY_TONES,
  DEFECT_STATUS_LABELS,
  DEFECT_STATUS_TONES,
  RECOMMENDATION_LABELS,
  RECOMMENDATION_TONES,
  RELEASE_STATUS_LABELS,
  RISK_LEVEL_LABELS,
  RISK_LEVEL_TONES,
  TEST_STATUS_LABELS,
  TEST_STATUS_TONES,
  type DefectSeverity,
  type DefectStatus,
  type Recommendation,
  type ReleaseStatus,
  type RiskLevel,
  type TestPriority,
  type TestStatus,
  type Tone,
} from "@/lib/domain";
import { cn } from "@/lib/utils";
import { Badge } from "./badge";

export function RecommendationBadge({
  recommendation,
  className,
}: {
  recommendation: Recommendation;
  className?: string;
}) {
  return (
    <Badge tone={RECOMMENDATION_TONES[recommendation]} dot className={className}>
      {RECOMMENDATION_LABELS[recommendation]}
    </Badge>
  );
}

export function TestStatusBadge({ status }: { status: TestStatus }) {
  return <Badge tone={TEST_STATUS_TONES[status]}>{TEST_STATUS_LABELS[status]}</Badge>;
}

export function DefectSeverityBadge({ severity }: { severity: DefectSeverity }) {
  return (
    <Badge tone={DEFECT_SEVERITY_TONES[severity]}>{DEFECT_SEVERITY_LABELS[severity]}</Badge>
  );
}

export function DefectStatusBadge({ status }: { status: DefectStatus }) {
  return <Badge tone={DEFECT_STATUS_TONES[status]}>{DEFECT_STATUS_LABELS[status]}</Badge>;
}

export function RiskLevelBadge({ level }: { level: RiskLevel }) {
  return <Badge tone={RISK_LEVEL_TONES[level]}>{RISK_LEVEL_LABELS[level]} risk</Badge>;
}

const RELEASE_STATUS_TONES: Record<ReleaseStatus, Tone> = {
  planning: "info",
  in_qa: "brand",
  staged: "caution",
  released: "ready",
  cancelled: "neutral",
};

export function ReleaseStatusBadge({ status }: { status: ReleaseStatus }) {
  return (
    <Badge tone={RELEASE_STATUS_TONES[status]} dot>
      {RELEASE_STATUS_LABELS[status]}
    </Badge>
  );
}

export function PriorityTag({ priority }: { priority: TestPriority }) {
  return (
    <span
      className={cn(
        "inline-flex h-5 items-center rounded-md px-1.5 text-[0.7rem] font-semibold tabular-nums",
        priority === "P0" && "bg-critical-surface text-critical-soft",
        priority === "P1" && "bg-caution-surface text-caution-soft",
        priority === "P2" && "bg-info-surface text-info-soft",
        priority === "P3" && "bg-white/[0.06] text-foreground-muted",
      )}
    >
      {priority}
    </span>
  );
}
