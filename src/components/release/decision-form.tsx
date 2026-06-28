"use client";

import { useActionState } from "react";
import { recordDecisionAction } from "@/lib/actions";
import { idleFormState } from "@/lib/form-state";
import { DECISION_STATES, DECISION_STATE_LABELS, type Recommendation } from "@/lib/domain";
import { Field, Input, Textarea, Select } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { FormFeedback } from "@/components/ui/form-feedback";

const RECOMMENDED_DECISION: Record<Recommendation, string> = {
  ready: "ready",
  ready_with_risks: "ready_with_risks",
  not_ready: "not_ready",
};

export function DecisionForm({
  releaseId,
  recommendation,
}: {
  releaseId: string;
  recommendation: Recommendation;
}) {
  const [state, formAction] = useActionState(recordDecisionAction, idleFormState);

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="releaseId" value={releaseId} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Decision" htmlFor="decision" required error={state.errors?.decision}>
          <Select
            id="decision"
            name="decision"
            defaultValue={RECOMMENDED_DECISION[recommendation]}
          >
            {DECISION_STATES.map((d) => (
              <option key={d} value={d}>
                {DECISION_STATE_LABELS[d]}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Decided by" htmlFor="decidedBy" error={state.errors?.decidedBy}>
          <Input id="decidedBy" name="decidedBy" defaultValue="Release Owner" />
        </Field>
      </div>
      <Field label="Decision notes" htmlFor="decision-notes" error={state.errors?.notes}>
        <Textarea
          id="decision-notes"
          name="notes"
          placeholder="Context for the decision, accepted risks, and any conditions for shipping."
        />
      </Field>
      <FormFeedback state={state} />
      <SubmitButton pendingLabel="Recording...">Record decision</SubmitButton>
    </form>
  );
}
