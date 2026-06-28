"use client";

import { useActionState, useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { setManualAdjustmentAction } from "@/lib/actions";
import { idleFormState } from "@/lib/form-state";
import { Field, Textarea } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { FormFeedback } from "@/components/ui/form-feedback";
import { cn } from "@/lib/utils";

export function ManualAdjustmentForm({
  releaseId,
  value,
  note,
}: {
  releaseId: string;
  value: number;
  note: string | null;
}) {
  const [state, formAction] = useActionState(setManualAdjustmentAction, idleFormState);
  const [val, setVal] = useState(value);

  const tone = val > 0 ? "text-ready" : val < 0 ? "text-critical" : "text-foreground";

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="releaseId" value={releaseId} />
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label htmlFor="adjust" className="flex items-center gap-2 text-sm font-medium text-foreground">
            <SlidersHorizontal className="h-4 w-4 text-brand-soft" aria-hidden />
            Manual adjustment
          </label>
          <span className={cn("font-mono text-lg font-semibold tabular-nums", tone)}>
            {val > 0 ? "+" : ""}
            {val}
          </span>
        </div>
        <input
          id="adjust"
          name="manualRiskAdjustment"
          type="range"
          min={-25}
          max={25}
          step={1}
          value={val}
          onChange={(e) => setVal(Number(e.target.value))}
          className="w-full accent-brand"
        />
        <div className="flex justify-between text-xs text-foreground-subtle">
          <span>More cautious (-25)</span>
          <span>Accept risk (+25)</span>
        </div>
      </div>
      <Field label="Rationale" htmlFor="adjust-note" hint="Documented reason for the adjustment.">
        <Textarea
          id="adjust-note"
          name="manualRiskNote"
          defaultValue={note ?? ""}
          placeholder="Why is the score being nudged up or down?"
          className="min-h-[64px]"
        />
      </Field>
      <FormFeedback state={state} />
      <SubmitButton pendingLabel="Saving..." size="sm">
        Save adjustment
      </SubmitButton>
    </form>
  );
}
