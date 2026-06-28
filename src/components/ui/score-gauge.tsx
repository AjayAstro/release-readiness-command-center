import type { Recommendation } from "@/lib/domain";
import { RECOMMENDATION_LABELS, RECOMMENDATION_TONES } from "@/lib/domain";
import { cn } from "@/lib/utils";
import { scoreTone, toneStroke } from "./tone";

interface ScoreGaugeProps {
  score: number;
  recommendation?: Recommendation;
  size?: number;
  strokeWidth?: number;
  className?: string;
  showLabel?: boolean;
}

/**
 * A circular readiness gauge rendered as pure SVG, so it is server friendly and
 * needs no client JavaScript. The arc and number share a tone derived from the
 * score, with the recommendation shown beneath.
 */
export function ScoreGauge({
  score,
  recommendation,
  size = 208,
  strokeWidth = 14,
  className,
  showLabel = true,
}: ScoreGaugeProps) {
  const clamped = Math.max(0, Math.min(100, score));
  const tone = recommendation ? RECOMMENDATION_TONES[recommendation] : scoreTone(clamped);
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  // Use a 270 degree sweep for a modern, open gauge look.
  const sweep = 0.75;
  const arcLength = circumference * sweep;
  const filled = arcLength * (clamped / 100);
  const rotation = 135; // start at lower-left

  return (
    <div
      className={cn("relative inline-flex items-center justify-center", className)}
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        role="img"
        aria-label={`Readiness score ${Math.round(clamped)} out of 100`}
      >
        <g transform={`rotate(${rotation} ${size / 2} ${size / 2})`}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            strokeWidth={strokeWidth}
            stroke="rgba(255,255,255,0.07)"
            strokeLinecap="round"
            strokeDasharray={`${arcLength} ${circumference}`}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            strokeWidth={strokeWidth}
            stroke="currentColor"
            strokeLinecap="round"
            strokeDasharray={`${filled} ${circumference}`}
            className={cn("transition-all duration-700", toneStroke[tone])}
          />
        </g>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-[2.75rem] font-semibold leading-none tabular-nums text-foreground">
          {Math.round(clamped)}
        </span>
        <span className="mt-1 text-xs font-medium uppercase tracking-wider text-foreground-subtle">
          Readiness
        </span>
        {showLabel && recommendation && (
          <span className={cn("mt-2 text-sm font-semibold", toneStroke[tone])}>
            {RECOMMENDATION_LABELS[recommendation]}
          </span>
        )}
      </div>
    </div>
  );
}
