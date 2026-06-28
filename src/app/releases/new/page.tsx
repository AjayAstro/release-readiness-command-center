import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { NewReleaseForm } from "@/components/release/new-release-form";

export const metadata: Metadata = {
  title: "New release",
  description: "Create a new release candidate.",
};

export default function NewReleasePage() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        backHref="/releases"
        backLabel="All releases"
        eyebrow="New release candidate"
        title="Create a release"
        description="Capture the scope, schedule and known risks. Tests and defects can be added once the release exists."
      />
      <NewReleaseForm />
    </div>
  );
}
