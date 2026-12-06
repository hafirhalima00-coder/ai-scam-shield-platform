"use client";

import type { EvidenceClass, RiskLevel } from "@/lib/analysis/types";
import { useI18n } from "@/lib/i18n/provider";
import { cn, formatNumber } from "@/lib/utils";

export const LEVEL_TONE: Record<
  RiskLevel,
  { text: string; bg: string; border: string; stroke: string; soft: string }
> = {
  low: {
    text: "text-emerald-soft",
    bg: "bg-emerald/10",
    border: "border-emerald/30",
    stroke: "#34d399",
    soft: "rgba(52,211,153,0.18)",
  },
  medium: {
    text: "text-amber",
    bg: "bg-amber/10",
    border: "border-amber/30",
    stroke: "#fbbf24",
    soft: "rgba(251,191,36,0.18)",
  },
  high: {
    text: "text-orange",
    bg: "bg-orange/10",
    border: "border-orange/30",
    stroke: "#fb923c",
    soft: "rgba(251,146,60,0.18)",
  },
  critical: {
    text: "text-rose",
    bg: "bg-rose/10",
    border: "border-rose/30",
    stroke: "#fb7185",
    soft: "rgba(251,113,133,0.18)",
  },
};

const LEVEL_KEY = {
  low: "levelLow",
  medium: "levelMedium",
  high: "levelHigh",
  critical: "levelCritical",
} as const;

export function RiskBadge({
  level,
  className,
}: {
  level: RiskLevel;
  className?: string;
}) {
  const { t } = useI18n();
  const tone = LEVEL_TONE[level];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider",
        tone.bg,
        tone.border,
        tone.text,
        className,
      )}
    >
      <span
        className="size-1.5 rounded-full"
        style={{ backgroundColor: tone.stroke }}
        aria-hidden
      />
      {t(LEVEL_KEY[level])}
    </span>
  );
}

export function ScoreGauge({
  score,
  level,
  size = 200,
}: {
  score: number;
  level: RiskLevel;
  size?: number;
}) {
  const { t, lang } = useI18n();
  const tone = LEVEL_TONE[level];
  const stroke = 9;
  const radius = 50 - stroke / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, score));
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div
      className="relative grid place-items-center"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${t("scoreLabel")}: ${score}/100, ${t(LEVEL_KEY[level])}`}
    >
      <div
        className="absolute inset-4 rounded-full blur-2xl"
        style={{ background: tone.soft }}
        aria-hidden
      />
      <svg
        viewBox="0 0 100 100"
        className="absolute inset-0 size-full -rotate-90"
        aria-hidden
      >
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke="rgba(148,163,184,0.14)"
          strokeWidth={stroke}
        />
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke={tone.stroke}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{
            transition: "stroke-dashoffset 900ms cubic-bezier(0.16,1,0.3,1)",
            filter: `drop-shadow(0 0 6px ${tone.soft})`,
          }}
        />
      </svg>
      <div className="relative text-center">
        <div
          className={cn("text-[2.6rem] font-semibold leading-none", tone.text)}
        >
          {formatNumber(clamped, lang)}
        </div>
        <div className="mt-1 text-[11px] uppercase tracking-[0.16em] text-faint">
          / 100
        </div>
        <div
          className={cn(
            "mt-1.5 text-[11px] font-semibold uppercase tracking-wider",
            tone.text,
          )}
        >
          {t(LEVEL_KEY[level])}
        </div>
      </div>
    </div>
  );
}

const CLASS_KEY = {
  verified_intel: "classVerified",
  technical_indicator: "classTechnical",
  ai_assessment: "classAi",
  unverified: "classUnverified",
} as const;

const CLASS_TONE: Record<EvidenceClass, string> = {
  verified_intel: "border-rose/30 bg-rose/10 text-rose",
  technical_indicator: "border-cyan/25 bg-cyan/10 text-cyan-soft",
  ai_assessment: "border-violet-400/30 bg-violet-400/10 text-violet-300",
  unverified: "border-amber/25 bg-amber/10 text-amber",
};

export function EvidenceBadge({
  value,
  className,
}: {
  value: EvidenceClass;
  className?: string;
}) {
  const { t } = useI18n();
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider",
        CLASS_TONE[value],
        className,
      )}
    >
      {t(CLASS_KEY[value])}
    </span>
  );
}
