"use client";

import { AMBIENT_FRAMES } from "./landing-data";

export type WallTone = "soft" | "cinema";

interface AmbientVideoWallProps {
  variant: "hero" | "dark";
  tone?: WallTone;
  animated?: boolean;
}

const HERO_ROWS: Array<{ offset: number; directionClass: string }> = [
  { offset: 0, directionClass: "animate-landing-marquee-left" },
  { offset: 2, directionClass: "animate-landing-marquee-right" },
  { offset: 4, directionClass: "animate-landing-marquee-left" },
  { offset: 6, directionClass: "animate-landing-marquee-right" },
];

const STATIC_HERO_ROWS: Array<{ offset: number; directionClass: string }> = [
  ...HERO_ROWS,
  { offset: 1, directionClass: "" },
  { offset: 3, directionClass: "" },
];

const DARK_ROWS: Array<{ offset: number; directionClass: string }> = [
  { offset: 2, directionClass: "animate-landing-marquee-right" },
  { offset: 4, directionClass: "animate-landing-marquee-left" },
  { offset: 0, directionClass: "animate-landing-marquee-right" },
];

export function AmbientVideoWall({
  variant,
  tone = "soft",
  animated = true,
}: AmbientVideoWallProps) {
  const rows =
    variant === "hero" ? (animated ? HERO_ROWS : STATIC_HERO_ROWS) : DARK_ROWS;

  if (variant === "dark") {
    return (
      <>
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-[0.26] pointer-events-none select-none overflow-hidden"
        >
          <div className="flex flex-col gap-4 -rotate-2 scale-110">
            {rows.map((row, rowIdx) => {
              const shifted = [
                ...AMBIENT_FRAMES.slice(row.offset),
                ...AMBIENT_FRAMES.slice(0, row.offset),
              ];
              const doubled = [...shifted, ...shifted];
              return (
                <div
                  key={rowIdx}
                  className={`flex gap-4 w-max ${
                    animated
                      ? row.directionClass
                      : rowIdx % 2 === 1
                        ? "-translate-x-16"
                        : "-translate-x-4"
                  }`}
                >
                  {doubled.map((src, i) => (
                    <div
                      key={`${rowIdx}-${i}`}
                      className="w-48 sm:w-64 aspect-video rounded-2xl overflow-hidden shrink-0 bg-slate-900/40 border border-white/15 shadow-sm"
                    >
                      <img
                        src={src}
                        alt=""
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-slate-950/92 via-slate-950/65 to-slate-950/95 pointer-events-none"
        />
      </>
    );
  }

  const toneFilter =
    tone === "cinema"
      ? "contrast-[1.12] saturate-[1.15]"
      : "saturate-[0.9] contrast-[1.03]";

  return (
    <div
      aria-hidden="true"
      className={`absolute inset-0 z-0 overflow-hidden pointer-events-none select-none ${
        animated ? "transition-all duration-700 " : ""
      }${toneFilter}`}
    >
      <div className="flex flex-col gap-4 -rotate-3 scale-110 opacity-[0.45] dark:opacity-[0.38]">
        {rows.map((row, rowIdx) => {
          const shifted = [
            ...AMBIENT_FRAMES.slice(row.offset),
            ...AMBIENT_FRAMES.slice(0, row.offset),
          ];
          const doubled = [...shifted, ...shifted];
          return (
            <div
              key={rowIdx}
              className={`flex gap-4 w-max ${
                animated
                  ? row.directionClass
                  : rowIdx % 2 === 1
                    ? "-translate-x-16"
                    : "-translate-x-4"
              }`}
            >
              {doubled.map((src, i) => (
                <div
                  key={`${rowIdx}-${i}`}
                  className="w-48 sm:w-64 aspect-video rounded-2xl overflow-hidden shrink-0 bg-slate-900/15 dark:bg-slate-900/50 border border-white/25 dark:border-white/10 shadow-sm"
                >
                  <img
                    src={src}
                    alt=""
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                </div>
              ))}
            </div>
          );
        })}
      </div>

      {/* Subtle top/bottom edge fade only (no white haze over the center) */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#f8fafc]/70 via-transparent to-[#f8fafc]/85 dark:from-slate-950/85 dark:via-transparent dark:to-slate-950/95" />
    </div>
  );
}
