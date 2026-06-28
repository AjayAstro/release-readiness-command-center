"use client";

import { useRef, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { updateTestStatusAction } from "@/lib/actions";
import { TEST_STATUSES, TEST_STATUS_LABELS, type TestStatus } from "@/lib/domain";
import { cn } from "@/lib/utils";

const STATUS_CLASS: Record<TestStatus, string> = {
  passed: "text-ready border-ready/30",
  failed: "text-critical border-critical/30",
  blocked: "text-caution border-caution/30",
  not_run: "text-foreground-muted border-border",
};

export function TestStatusControl({ id, status }: { id: string; status: TestStatus }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, startTransition] = useTransition();

  return (
    <form ref={formRef} action={updateTestStatusAction} className="relative inline-flex">
      <input type="hidden" name="id" value={id} />
      <label className="sr-only" htmlFor={`status-${id}`}>
        Update test status
      </label>
      <select
        id={`status-${id}`}
        name="status"
        defaultValue={status}
        disabled={pending}
        onChange={() => startTransition(() => formRef.current?.requestSubmit())}
        className={cn(
          "cursor-pointer rounded-lg border bg-surface-inset/80 py-1.5 pl-2.5 pr-7 text-xs font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-brand/40",
          STATUS_CLASS[status],
        )}
      >
        {TEST_STATUSES.map((s) => (
          <option key={s} value={s} className="bg-surface text-foreground">
            {TEST_STATUS_LABELS[s]}
          </option>
        ))}
      </select>
      {pending && (
        <Loader2
          className="pointer-events-none absolute right-1.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 animate-spin text-foreground-subtle"
          aria-hidden
        />
      )}
    </form>
  );
}
