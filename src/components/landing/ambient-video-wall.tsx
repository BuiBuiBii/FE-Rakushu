"use client";

import { AMBIENT_FRAMES } from "./landing-data";

export type WallTone = "soft" | "cinema";

interface AmbientVideoWallProps {
  variant: "hero" | "dark";
  tone?: WallTone;
}

const HERO_ROWS: Array<{ offset: number; directionClass: string }> = [
  { offset: 0, directionClass: "animate-landing-marquee-left" },
  { offset: 2, directionClass: "animate-landing-marquee-right" },
  { offset: 4, directionClass: "animate-landing-marquee-left" },
  { offset: 6, directionClass: "animate-landing-marquee-right" },
];

const DARK_ROWS: Array<{ offset: number; directionClass: string }> = [
  { offset: 2, directionClass: "animate-landing-marquee-right" },
  { offset: 4, directionClass: "animate-landing-marquee-left" },
  { offset: 0, directionClass: "animate-landing-marquee-right" },
];

export function AmbientVideoWall({
  variant,
  tone = "soft",
}: AmbientVideoWallProps) {
  const rows = variant === "hero" ? HERO_ROWS : DARK_ROWS;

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
                  className={`flex gap-4 w-max ${row.directionClass}`}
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
          className="absolute inset-0 bg-gradient-to-b from-[#0b1218]/92 via-[#0e161e]/65 to-[#0b1218]/95 pointer-events-none"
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
      className={`absolute inset-0 z-0 overflow-hidden pointer-events-none select-none transition-all duration-700 ${toneFilter}`}
    >
      <div className="flex flex-col gap-4 -rotate-3 scale-110 opacity-[0.55] dark:opacity-[0.30]">
        {rows.map((row, rowIdx) => {
          const shifted = [
            ...AMBIENT_FRAMES.slice(row.offset),
            ...AMBIENT_FRAMES.slice(0, row.offset),
          ];
          const doubled = [...shifted, ...shifted];
          return (
            <div
              key={rowIdx}
              className={`flex gap-4 w-max ${row.directionClass}`}
            >
              {doubled.map((src, i) => (
                <div
                  key={`${rowIdx}-${i}`}
                  className="w-48 sm:w-64 aspect-video rounded-2xl overflow-hidden shrink-0 bg-slate-900/15 dark:bg-slate-900/50 border border-white/35 dark:border-white/10 shadow-sm"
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

      {/* Vertical & radial scrims keeping the hero headline crisp in both light and dark modes */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#f8fafc]/75 via-[#f3f7f4]/55 to-[#f8fafc]/92 dark:from-slate-950/82 dark:via-[#0e161e]/68 dark:to-slate-950/95" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(248,250,252,0.52)_0%,rgba(243,247,244,0.84)_85%)] dark:bg-[radial-gradient(circle_at_center,rgba(14,22,30,0.45)_0%,rgba(2,6,23,0.9)_85%)]" />
    </div>
  );
}
