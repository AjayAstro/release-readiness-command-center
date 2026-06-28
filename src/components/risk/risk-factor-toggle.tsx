"use client";

import { useTransition } from "react";
import { Check, Circle, Loader2 } from "lucide-react";
import { toggleRiskMitigatedAction } from "@/lib/actions";
import { cn } from "@/lib/utils";

export function RiskFactorToggle({
  id,
  mitigated,
}: {
  id: string;
  mitigated: boolean;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <form
      action={(formData) => startTransition(() => toggleRiskMitigatedAction(formData))}
    >
      <input type="hidden" name="id" value={id} />
      <button
        type="submit"
        disabled={pending}
        aria-pressed={mitigated}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors",
          mitigated
            ? "border-ready/30 bg-ready-surface text-ready-soft"
            : "border-border text-foreground-muted hover:border-border-strong hover:text-foreground",
        )}
      >
        {pending ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
        ) : mitigated ? (
          <Check className="h-3.5 w-3.5" aria-hidden />
        ) : (
          <Circle className="h-3.5 w-3.5" aria-hidden />
        )}
        {mitigated ? "Mitigated" : "Mark mitigated"}
      </button>
    </form>
  );
}
