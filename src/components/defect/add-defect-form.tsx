"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { Plus, X } from "lucide-react";
import { createDefectAction } from "@/lib/actions";
import { idleFormState } from "@/lib/form-state";
import {
  DEFECT_SEVERITIES,
  DEFECT_SEVERITY_LABELS,
  TEST_PRIORITIES,
} from "@/lib/domain";
import { AREA_OPTIONS } from "@/lib/validations";
import { Button } from "@/components/ui/button";
import { SubmitButton } from "@/components/ui/submit-button";
import { Field, Input, Textarea, Select, Checkbox } from "@/components/ui/field";
import { FormFeedback } from "@/components/ui/form-feedback";
import { Card, CardContent } from "@/components/ui/card";

export function AddDefectForm({ releaseId }: { releaseId: string }) {
  const [open, setOpen] = useState(false);
  const [state, formAction] = useActionState(createDefectAction, idleFormState);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);

  if (!open) {
    return (
      <div className="flex justify-end">
        <Button variant="secondary" onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" aria-hidden />
          Log defect
        </Button>
      </div>
    );
  }

  return (
    <Card>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-foreground">New defect</h3>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="text-foreground-subtle hover:text-foreground"
            aria-label="Close form"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <form ref={formRef} action={formAction} className="space-y-4">
          <input type="hidden" name="releaseId" value={releaseId} />
          <Field label="Title" htmlFor="defect-title" required error={state.errors?.title}>
            <Input
              id="defect-title"
              name="title"
              placeholder="Checkout fails when applying a saved discount"
              required
            />
          </Field>
          <Field label="Description" htmlFor="defect-description" error={state.errors?.description}>
            <Textarea
              id="defect-description"
              name="description"
              placeholder="Steps to reproduce, expected and actual behaviour."
            />
          </Field>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Area" htmlFor="defect-area" required error={state.errors?.area}>
              <Select id="defect-area" name="area" defaultValue="Checkout">
                {AREA_OPTIONS.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Severity" htmlFor="defect-severity">
              <Select id="defect-severity" name="severity" defaultValue="major">
                {DEFECT_SEVERITIES.map((s) => (
                  <option key={s} value={s}>
                    {DEFECT_SEVERITY_LABELS[s]}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Priority" htmlFor="defect-priority">
              <Select id="defect-priority" name="priority" defaultValue="P2">
                {TEST_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Status" htmlFor="defect-status">
              <Select id="defect-status" name="status" defaultValue="open">
                <option value="open">Open</option>
                <option value="in_progress">In progress</option>
                <option value="resolved">Resolved</option>
                <option value="closed">Closed</option>
                <option value="wont_fix">Won&apos;t fix</option>
              </Select>
            </Field>
          </div>
          <Checkbox name="isBlocker" value="true" label="This defect blocks the release" />
          <FormFeedback state={state} />
          <div className="flex items-center gap-2">
            <SubmitButton pendingLabel="Logging...">Log defect</SubmitButton>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
