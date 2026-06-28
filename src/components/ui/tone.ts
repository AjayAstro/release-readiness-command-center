import type { Tone } from "@/lib/domain";

/** Soft badge styles per tone. Full class strings so Tailwind detects them. */
export const toneBadge: Record<Tone, string> = {
  ready: "bg-ready-surface text-ready-soft ring-1 ring-inset ring-ready/30",
  caution: "bg-caution-surface text-caution-soft ring-1 ring-inset ring-caution/30",
  critical: "bg-critical-surface text-critical-soft ring-1 ring-inset ring-critical/30",
  info: "bg-info-surface text-info-soft ring-1 ring-inset ring-info/30",
  brand: "bg-brand-glow text-brand-soft ring-1 ring-inset ring-brand/30",
  neutral: "bg-white/[0.05] text-foreground-muted ring-1 ring-inset ring-white/10",
};

/** Small status dot color per tone. */
export const toneDot: Record<Tone, string> = {
  ready: "bg-ready",
  caution: "bg-caution",
  critical: "bg-critical",
  info: "bg-info",
  brand: "bg-brand",
  neutral: "bg-foreground-subtle",
};

/** Foreground text color per tone. */
export const toneText: Record<Tone, string> = {
  ready: "text-ready",
  caution: "text-caution",
  critical: "text-critical",
  info: "text-info",
  brand: "text-brand",
  neutral: "text-foreground-muted",
};

/** Solid fill color per tone, used for progress bars and gauges. */
export const toneFill: Record<Tone, string> = {
  ready: "bg-ready",
  caution: "bg-caution",
  critical: "bg-critical",
  info: "bg-info",
  brand: "bg-brand",
  neutral: "bg-foreground-subtle",
};

/** Stroke color (currentColor based) per tone for SVG. */
export const toneStroke: Record<Tone, string> = {
  ready: "text-ready",
  caution: "text-caution",
  critical: "text-critical",
  info: "text-info",
  brand: "text-brand",
  neutral: "text-foreground-subtle",
};

/** Maps a readiness score to a tone for consistent colour coding. */
export function scoreTone(score: number): Tone {
  if (score >= 80) return "ready";
  if (score >= 55) return "caution";
  return "critical";
}
