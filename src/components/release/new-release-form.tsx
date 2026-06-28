"use client";

import { useActionState, useState } from "react";
import { Plus, Trash2, Layers, ShieldAlert } from "lucide-react";
import { createReleaseAction } from "@/lib/actions";
import { idleFormState } from "@/lib/form-state";
import {
  FEATURE_TYPES,
  FEATURE_TYPE_LABELS,
  RELEASE_STATUSES,
  RELEASE_STATUS_LABELS,
  RISK_CATEGORIES,
  RISK_CATEGORY_LABELS,
  RISK_LEVELS,
  RISK_LEVEL_LABELS,
  type FeatureType,
  type RiskCategory,
  type RiskLevel,
} from "@/lib/domain";
import { AREA_OPTIONS } from "@/lib/validations";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SubmitButton } from "@/components/ui/submit-button";
import { Field, Input, Textarea, Select } from "@/components/ui/field";
import { FormFeedback } from "@/components/ui/form-feedback";

interface FeatureRow {
  title: string;
  area: string;
  type: FeatureType;
  riskLevel: RiskLevel;
}
interface RiskRow {
  label: string;
  category: RiskCategory;
  severity: RiskLevel;
}

function defaultTargetDate() {
  const d = new Date(Date.now() + 14 * 86_400_000);
  return d.toISOString().slice(0, 10);
}

export function NewReleaseForm() {
  const [state, formAction] = useActionState(createReleaseAction, idleFormState);
  const [features, setFeatures] = useState<FeatureRow[]>([
    { title: "", area: "Checkout", type: "feature", riskLevel: "medium" },
  ]);
  const [risks, setRisks] = useState<RiskRow[]>([]);

  const updateFeature = (i: number, patch: Partial<FeatureRow>) =>
    setFeatures((rows) => rows.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));
  const updateRisk = (i: number, patch: Partial<RiskRow>) =>
    setRisks((rows) => rows.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));

  // Only send rows that have meaningful content.
  const cleanFeatures = features.filter((f) => f.title.trim().length > 0);
  const cleanRisks = risks.filter((r) => r.label.trim().length > 0);

  return (
    <form action={formAction} className="space-y-6">
      <input type="hidden" name="features" value={JSON.stringify(cleanFeatures)} />
      <input type="hidden" name="riskFactors" value={JSON.stringify(cleanRisks)} />

      <Card>
        <CardHeader>
          <CardTitle>Release details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Release name" htmlFor="name" required error={state.errors?.name}>
              <Input id="name" name="name" placeholder="Checkout Revamp" required />
            </Field>
            <Field label="Version" htmlFor="version" required error={state.errors?.version}>
              <Input id="version" name="version" placeholder="2.4.0" required />
            </Field>
            <Field label="Target date" htmlFor="targetDate" required error={state.errors?.targetDate}>
              <Input id="targetDate" name="targetDate" type="date" defaultValue={defaultTargetDate()} required />
            </Field>
            <Field label="Status" htmlFor="status">
              <Select id="status" name="status" defaultValue="in_qa">
                {RELEASE_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {RELEASE_STATUS_LABELS[s]}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <Field
            label="Scope summary"
            htmlFor="scopeSummary"
            required
            error={state.errors?.scopeSummary}
            hint="A sentence or two describing what this release delivers."
          >
            <Textarea
              id="scopeSummary"
              name="scopeSummary"
              placeholder="Redesigned checkout with a faster flow, saved carts and clearer error recovery."
              required
            />
          </Field>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Release notes" htmlFor="releaseNotes" error={state.errors?.releaseNotes}>
              <Textarea id="releaseNotes" name="releaseNotes" placeholder="Notable changes and migrations." />
            </Field>
            <Field label="Risk notes" htmlFor="riskNotes" error={state.errors?.riskNotes}>
              <Textarea id="riskNotes" name="riskNotes" placeholder="Anything the team should watch closely." />
            </Field>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <div className="flex items-center gap-2">
            <Layers className="h-5 w-5 text-brand-soft" aria-hidden />
            <CardTitle>Scope items</CardTitle>
          </div>
          <Button
            type="button"
            variant="subtle"
            size="sm"
            onClick={() =>
              setFeatures((r) => [
                ...r,
                { title: "", area: "Checkout", type: "feature", riskLevel: "medium" },
              ])
            }
          >
            <Plus className="h-4 w-4" aria-hidden />
            Add item
          </Button>
        </CardHeader>
        <CardContent className="space-y-3">
          {features.length === 0 && (
            <p className="text-sm text-foreground-muted">No scope items yet.</p>
          )}
          {features.map((feature, i) => (
            <div
              key={i}
              className="grid grid-cols-1 gap-2 rounded-xl border border-border bg-surface-inset/40 p-3 sm:grid-cols-[1fr_auto_auto_auto_auto] sm:items-center"
            >
              <Input
                aria-label={`Feature ${i + 1} title`}
                placeholder="Feature or work item"
                value={feature.title}
                onChange={(e) => updateFeature(i, { title: e.target.value })}
              />
              <Select
                aria-label={`Feature ${i + 1} area`}
                value={feature.area}
                onChange={(e) => updateFeature(i, { area: e.target.value })}
              >
                {AREA_OPTIONS.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </Select>
              <Select
                aria-label={`Feature ${i + 1} type`}
                value={feature.type}
                onChange={(e) => updateFeature(i, { type: e.target.value as FeatureType })}
              >
                {FEATURE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {FEATURE_TYPE_LABELS[t]}
                  </option>
                ))}
              </Select>
              <Select
                aria-label={`Feature ${i + 1} risk level`}
                value={feature.riskLevel}
                onChange={(e) => updateFeature(i, { riskLevel: e.target.value as RiskLevel })}
              >
                {RISK_LEVELS.map((l) => (
                  <option key={l} value={l}>
                    {RISK_LEVEL_LABELS[l]} risk
                  </option>
                ))}
              </Select>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`Remove feature ${i + 1}`}
                onClick={() => setFeatures((r) => r.filter((_, idx) => idx !== i))}
              >
                <Trash2 className="h-4 w-4 text-foreground-subtle" aria-hidden />
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-caution" aria-hidden />
            <CardTitle>Risk factors</CardTitle>
          </div>
          <Button
            type="button"
            variant="subtle"
            size="sm"
            onClick={() =>
              setRisks((r) => [...r, { label: "", category: "scope", severity: "medium" }])
            }
          >
            <Plus className="h-4 w-4" aria-hidden />
            Add risk
          </Button>
        </CardHeader>
        <CardContent className="space-y-3">
          {risks.length === 0 && (
            <p className="text-sm text-foreground-muted">
              Optional. Capture qualitative risks to track and mitigate.
            </p>
          )}
          {risks.map((risk, i) => (
            <div
              key={i}
              className="grid grid-cols-1 gap-2 rounded-xl border border-border bg-surface-inset/40 p-3 sm:grid-cols-[1fr_auto_auto_auto] sm:items-center"
            >
              <Input
                aria-label={`Risk ${i + 1} label`}
                placeholder="Describe the risk"
                value={risk.label}
                onChange={(e) => updateRisk(i, { label: e.target.value })}
              />
              <Select
                aria-label={`Risk ${i + 1} category`}
                value={risk.category}
                onChange={(e) => updateRisk(i, { category: e.target.value as RiskCategory })}
              >
                {RISK_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {RISK_CATEGORY_LABELS[c]}
                  </option>
                ))}
              </Select>
              <Select
                aria-label={`Risk ${i + 1} severity`}
                value={risk.severity}
                onChange={(e) => updateRisk(i, { severity: e.target.value as RiskLevel })}
              >
                {RISK_LEVELS.map((l) => (
                  <option key={l} value={l}>
                    {RISK_LEVEL_LABELS[l]}
                  </option>
                ))}
              </Select>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`Remove risk ${i + 1}`}
                onClick={() => setRisks((r) => r.filter((_, idx) => idx !== i))}
              >
                <Trash2 className="h-4 w-4 text-foreground-subtle" aria-hidden />
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>

      <FormFeedback state={state} />
      <div className="flex items-center gap-3">
        <SubmitButton size="lg" pendingLabel="Creating release...">
          Create release
        </SubmitButton>
        <p className="text-sm text-foreground-subtle">
          {cleanFeatures.length} scope {cleanFeatures.length === 1 ? "item" : "items"} ·{" "}
          {cleanRisks.length} risk {cleanRisks.length === 1 ? "factor" : "factors"}
        </p>
      </div>
    </form>
  );
}
