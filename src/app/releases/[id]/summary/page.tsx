import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getReleaseBundle, getAssistantReport } from "@/db/queries";
import { ReleaseTabs } from "@/components/release/release-tabs";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PrintButton } from "@/components/release/print-button";
import { DecisionForm } from "@/components/release/decision-form";
import { ReadinessSummaryDocument } from "@/components/release/summary-document";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const bundle = await getReleaseBundle(id);
  return { title: bundle ? `Summary · ${bundle.release.name}` : "Summary" };
}

export default async function SummaryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const bundle = await getReleaseBundle(id);
  if (!bundle) notFound();

  const assistant = getAssistantReport(bundle);
  const generatedAt = new Date();

  return (
    <div>
      <div className="no-print">
        <PageHeader
          backHref={`/releases/${bundle.release.id}`}
          backLabel="Back to workspace"
          eyebrow="Decision document"
          title="Release readiness summary"
          description="An executive-friendly snapshot you can print or save as a PDF for sign off."
          actions={<PrintButton />}
        />
        <ReleaseTabs releaseId={bundle.release.id} />
      </div>

      <ReadinessSummaryDocument
        bundle={bundle}
        assistant={assistant}
        generatedAt={generatedAt}
      />

      <Card className="no-print mt-6">
        <CardHeader>
          <CardTitle>Record the ship decision</CardTitle>
        </CardHeader>
        <CardContent className="pt-1">
          <DecisionForm
            releaseId={bundle.release.id}
            recommendation={bundle.report.recommendation}
          />
        </CardContent>
      </Card>
    </div>
  );
}
