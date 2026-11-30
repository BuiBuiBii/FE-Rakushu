"use client";

import React from "react";
import { cn } from "@/lib/utils";

export type ResultRingTone = "sage" | "amber" | "rose" | "blue" | "slate";

interface SrsResultRingProps {
  /** Progress percentage from 0 to 100 */
  percentage: number;
  /** Main bold text centered inside the ring (e.g. "85%" or "12/20") */
  primaryLabel: string;
  /** Secondary tiny caption underneath primaryLabel */
  secondaryLabel?: string;
  tone?: ResultRingTone;
  size?: number;
  strokeWidth?: number;
  className?: string;
}

const TONE_STYLES: Record<
  ResultRingTone,
  { stroke: string; text: string; bgGlow: string }
> = {
  sage: {
    stroke: "stroke-[#5B8267] dark:stroke-[#84b291]",
    text: "text-[#35533F] dark:text-[#b5dec0]",
    bgGlow: "bg-[#5B8267]/[0.06] dark:bg-[#5B8267]/15",
  },
  amber: {
    stroke: "stroke-amber-500 dark:stroke-amber-400",
    text: "text-amber-700 dark:text-amber-300",
    bgGlow: "bg-amber-50/70 dark:bg-amber-950/25",
  },
  rose: {
    stroke: "stroke-rose-500 dark:stroke-rose-400",
    text: "text-rose-700 dark:text-rose-300",
    bgGlow: "bg-rose-50/70 dark:bg-rose-950/25",
  },
  blue: {
    stroke: "stroke-blue-500 dark:stroke-blue-400",
    text: "text-blue-700 dark:text-blue-300",
    bgGlow: "bg-blue-50/70 dark:bg-blue-950/25",
  },
  slate: {
    stroke: "stroke-slate-400 dark:stroke-slate-500",
    text: "text-slate-600 dark:text-slate-300",
    bgGlow: "bg-slate-100/80 dark:bg-slate-800/50",
  },
};

export function getScoreRingTone(score: number): ResultRingTone {
  if (score >= 80) return "sage";
  if (score >= 50) return "amber";
  return "rose";
}

export function SrsResultRing({
  percentage,
  primaryLabel,
  secondaryLabel,
  tone = "sage",
  size = 92,
  strokeWidth = 8,
  className,
}: SrsResultRingProps) {
  const clamped = Math.min(100, Math.max(0, Number.isFinite(percentage) ? percentage : 0));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (clamped / 100) * circumference;
  const palette = TONE_STYLES[tone];

  return (
    <div
      className={cn(
        "relative inline-flex items-center justify-center rounded-full shrink-0 select-none",
        palette.bgGlow,
        className
      )}
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          className="stroke-slate-200/85 dark:stroke-slate-800"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          className={cn("transition-all duration-700 ease-out", palette.stroke)}
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-1">
        <span
          className={cn(
            "text-lg sm:text-xl font-black font-mono tabular-nums leading-none tracking-tight",
            palette.text
          )}
        >
          {primaryLabel}
        </span>
        {secondaryLabel && (
          <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 mt-1 leading-none">
            {secondaryLabel}
          </span>
        )}
      </div>
    </div>
  );
}
