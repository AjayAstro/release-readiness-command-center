import { Layers } from "lucide-react";
import type { FeatureRow } from "@/db/schema";
import type { FeatureType, RiskLevel } from "@/lib/domain";
import { FEATURE_TYPE_LABELS } from "@/lib/domain";
import { Badge } from "@/components/ui/badge";
import { RiskLevelBadge } from "@/components/ui/status";
import { EmptyState } from "@/components/ui/empty-state";

export function FeatureList({ features }: { features: FeatureRow[] }) {
  if (features.length === 0) {
    return (
      <EmptyState
        icon={Layers}
        title="No scope captured"
        description="Features and work items added to this release will appear here."
      />
    );
  }

  return (
    <ul className="divide-y divide-border">
      {features.map((feature) => (
        <li key={feature.id} className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0">
          <div className="min-w-0 space-y-1">
            <p className="text-sm font-medium text-foreground">{feature.title}</p>
            {feature.description && (
              <p className="text-xs text-foreground-muted">{feature.description}</p>
            )}
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <Badge tone="neutral">{feature.area}</Badge>
              <span className="text-xs text-foreground-subtle">
                {FEATURE_TYPE_LABELS[feature.type as FeatureType]}
              </span>
            </div>
          </div>
          <RiskLevelBadge level={feature.riskLevel as RiskLevel} />
        </li>
      ))}
    </ul>
  );
}
