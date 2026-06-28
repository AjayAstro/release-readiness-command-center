import { CheckCircle2, AlertCircle } from "lucide-react";
import type { FormState } from "@/lib/form-state";

/** Renders an inline success or error banner from a form action result. */
export function FormFeedback({ state }: { state: FormState }) {
  if (state.ok && state.message) {
    return (
      <div
        className="flex items-center gap-2 rounded-lg border border-ready/25 bg-ready-surface px-3 py-2 text-sm text-ready-soft"
        role="status"
      >
        <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden />
        {state.message}
      </div>
    );
  }
  if (!state.ok && state.message) {
    return (
      <div
        className="flex items-center gap-2 rounded-lg border border-critical/25 bg-critical-surface px-3 py-2 text-sm text-critical-soft"
        role="alert"
      >
        <AlertCircle className="h-4 w-4 shrink-0" aria-hidden />
        {state.message}
      </div>
    );
  }
  return null;
}
