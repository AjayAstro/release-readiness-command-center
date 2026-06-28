import Link from "next/link";
import { Compass } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand/15 ring-1 ring-inset ring-brand/30">
        <Compass className="h-7 w-7 text-brand-soft" aria-hidden />
      </span>
      <h1 className="mt-6 text-2xl font-semibold text-foreground">Page not found</h1>
      <p className="mt-2 max-w-sm text-sm text-foreground-muted">
        The release or page you are looking for does not exist. It may have been removed or the
        link is incorrect.
      </p>
      <div className="mt-6 flex gap-2">
        <Link href="/" className={buttonVariants({ variant: "primary" })}>
          Back to dashboard
        </Link>
        <Link href="/releases" className={buttonVariants({ variant: "secondary" })}>
          View releases
        </Link>
      </div>
    </div>
  );
}
