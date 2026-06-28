import type { Metadata } from "next";
import Link from "next/link";
import { Plus, Rocket } from "lucide-react";
import { loadAllReleaseBundles } from "@/db/queries";
import { PageHeader } from "@/components/layout/page-header";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ReleaseCard } from "@/components/release/release-card";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Releases",
  description: "All release candidates and their readiness.",
};

export default async function ReleasesPage() {
  const bundles = await loadAllReleaseBundles();
  const ordered = bundles.slice().reverse();

  return (
    <div>
      <PageHeader
        eyebrow="Release portfolio"
        title="Releases"
        description="Every release candidate with its live readiness score and recommendation."
        actions={
          <Link href="/releases/new" className={buttonVariants({ variant: "primary" })}>
            <Plus className="h-4 w-4" aria-hidden />
            New release
          </Link>
        }
      />

      {ordered.length === 0 ? (
        <EmptyState
          icon={Rocket}
          title="No releases yet"
          description="Create your first release candidate, or load the seeded demo workspace from Settings."
        >
          <Link href="/releases/new" className={buttonVariants({ variant: "primary" })}>
            Create a release
          </Link>
        </EmptyState>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {ordered.map((bundle) => (
            <ReleaseCard key={bundle.release.id} bundle={bundle} />
          ))}
        </div>
      )}
    </div>
  );
}
