"use client";

import { useEffect } from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-critical-surface ring-1 ring-inset ring-critical/30">
        <AlertTriangle className="h-7 w-7 text-critical" aria-hidden />
      </span>
      <h1 className="mt-6 text-2xl font-semibold text-foreground">Something went wrong</h1>
      <p className="mt-2 max-w-sm text-sm text-foreground-muted">
        An unexpected error occurred while loading this view. You can try again, and if it keeps
        happening, reset the demo data from Settings.
      </p>
      <div className="mt-6">
        <Button onClick={reset}>Try again</Button>
      </div>
    </div>
  );
}
