"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { Plus, X } from "lucide-react";
import { createTestCaseAction } from "@/lib/actions";
import { idleFormState } from "@/lib/form-state";
import { TEST_PRIORITIES, TEST_TYPES, TEST_TYPE_LABELS } from "@/lib/domain";
import { AREA_OPTIONS } from "@/lib/validations";
import { Button } from "@/components/ui/button";
import { SubmitButton } from "@/components/ui/submit-button";
import { Field, Input, Select, Checkbox } from "@/components/ui/field";
import { FormFeedback } from "@/components/ui/form-feedback";
import { Card, CardContent } from "@/components/ui/card";

export function AddTestForm({ releaseId }: { releaseId: string }) {
  const [open, setOpen] = useState(false);
  const [state, formAction] = useActionState(createTestCaseAction, idleFormState);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);

  if (!open) {
    return (
      <div className="flex justify-end">
        <Button variant="secondary" onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" aria-hidden />
          Add test case
        </Button>
      </div>
    );
  }

  return (
    <Card>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-foreground">New test case</h3>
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
          <Field label="Title" htmlFor="test-title" required error={state.errors?.title}>
            <Input
              id="test-title"
              name="title"
              placeholder="Checkout completes with saved card"
              required
            />
          </Field>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Area" htmlFor="test-area" required error={state.errors?.area}>
              <Select id="test-area" name="area" defaultValue="Checkout">
                {AREA_OPTIONS.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Type" htmlFor="test-type">
              <Select id="test-type" name="type" defaultValue="functional">
                {TEST_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {TEST_TYPE_LABELS[t]}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Priority" htmlFor="test-priority">
              <Select id="test-priority" name="priority" defaultValue="P2">
                {TEST_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Initial status" htmlFor="test-status">
              <Select id="test-status" name="status" defaultValue="not_run">
                <option value="not_run">Not run</option>
                <option value="passed">Passed</option>
                <option value="failed">Failed</option>
                <option value="blocked">Blocked</option>
              </Select>
            </Field>
          </div>
          <Checkbox name="isRegression" value="true" label="This is a regression test" />
          <FormFeedback state={state} />
          <div className="flex items-center gap-2">
            <SubmitButton pendingLabel="Adding...">Add test case</SubmitButton>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
