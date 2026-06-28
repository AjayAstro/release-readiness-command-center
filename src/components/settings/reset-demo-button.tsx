"use client";

import { useState } from "react";
import { RefreshCw } from "lucide-react";
import { resetDemoAction } from "@/lib/actions";
import { SubmitButton } from "@/components/ui/submit-button";

export function ResetDemoButton() {
  const [confirming, setConfirming] = useState(false);

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-brand px-4 text-sm font-medium text-white shadow-glow-brand transition-colors hover:bg-brand-deep"
      >
        <RefreshCw className="h-4 w-4" aria-hidden />
        Reset demo data
      </button>
    );
  }

  return (
    <form action={resetDemoAction} className="flex flex-wrap items-center gap-2">
      <SubmitButton variant="danger" pendingLabel="Resetting...">
        <RefreshCw className="h-4 w-4" aria-hidden />
        Confirm reset
      </SubmitButton>
      <button
        type="button"
        onClick={() => setConfirming(false)}
        className="text-sm text-foreground-muted hover:text-foreground"
      >
        Cancel
      </button>
    </form>
  );
}
