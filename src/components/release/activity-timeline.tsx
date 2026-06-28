import {
  Bug,
  CircleCheck,
  FileEdit,
  FlaskConical,
  GitCommitHorizontal,
  Rocket,
  ShieldAlert,
} from "lucide-react";
import type { ActivityEventRow } from "@/db/schema";
import type { ActivityType } from "@/lib/domain";
import { EmptyState } from "@/components/ui/empty-state";
import { timeAgo } from "@/lib/utils";

const ICONS: Record<ActivityType, typeof Bug> = {
  release_created: Rocket,
  feature_added: Rocket,
  defect_added: Bug,
  defect_updated: Bug,
  test_updated: FlaskConical,
  decision_recorded: CircleCheck,
  risk_updated: ShieldAlert,
};

export function ActivityTimeline({
  events,
  now = new Date(),
}: {
  events: ActivityEventRow[];
  now?: Date;
}) {
  if (events.length === 0) {
    return (
      <EmptyState
        icon={FileEdit}
        title="No activity yet"
        description="Changes to tests, defects, risks and decisions will appear here."
      />
    );
  }

  return (
    <ol className="relative space-y-5 pl-2">
      {events.map((event, index) => {
        const Icon = ICONS[event.type as ActivityType] ?? GitCommitHorizontal;
        const isLast = index === events.length - 1;
        return (
          <li key={event.id} className="relative flex gap-3">
            {!isLast && (
              <span
                aria-hidden
                className="absolute left-[15px] top-8 h-[calc(100%-4px)] w-px bg-border"
              />
            )}
            <span className="z-10 mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border bg-surface-inset text-foreground-subtle">
              <Icon className="h-4 w-4" aria-hidden />
            </span>
            <div className="min-w-0 flex-1 pb-1">
              <p className="text-sm text-foreground">{event.summary}</p>
              {event.detail && (
                <p className="mt-0.5 text-xs text-foreground-muted">{event.detail}</p>
              )}
              <p className="mt-1 text-xs text-foreground-subtle">
                {event.actor} · {timeAgo(event.createdAt, now)}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
