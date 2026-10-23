"use client";

import React, { useRef, useState, useLayoutEffect } from "react";

interface CueCardPerimeterRunnerProps {
  isActive: boolean;
  cueProgress: number;
  speakerColor: string;
}

export function CueCardPerimeterRunner({
  isActive,
  cueProgress,
  speakerColor,
}: CueCardPerimeterRunnerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const [size, setSize] = useState<{ width: number; height: number }>({ width: 0, height: 0 });
  const [measuredLength, setMeasuredLength] = useState(0);

  // Continuously track parent card dimensions whether active or inactive
  useLayoutEffect(() => {
    const el = containerRef.current?.parentElement;
    if (!el) return;

    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setSize((prev) => {
          if (prev.width === rect.width && prev.height === rect.height) return prev;
          return { width: rect.width, height: rect.height };
        });
      }
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [isActive]);

  const { width: w, height: h } = size;
  const pad = 2;
  const r = 14;
  const x1 = pad;
  const y1 = pad;
  const x2 = w - pad;
  const y2 = h - pad;

  // Single continuous, counter-clockwise closed path around the rounded card
  // Start Top-Right -> Top-Left -> Bottom-Left -> Bottom-Right -> Top-Right
  const pathD =
    w > 0 && h > 0
      ? `M ${x2 - r} ${y1} H ${x1 + r} A ${r} ${r} 0 0 0 ${x1} ${y1 + r} V ${y2 - r} A ${r} ${r} 0 0 0 ${x1 + r} ${y2} H ${x2 - r} A ${r} ${r} 0 0 0 ${x2} ${y2 - r} V ${y1 + r} A ${r} ${r} 0 0 0 ${x2 - r} ${y1} Z`
      : "";

  useLayoutEffect(() => {
    if (isActive && pathRef.current && pathD) {
      try {
        const len = pathRef.current.getTotalLength();
        if (len > 0) setMeasuredLength(len);
      } catch {}
    }
  }, [isActive, pathD]);

  // Keep containerRef mounted so parentElement is always tracked even before becoming active
  if (!isActive) {
    return <div ref={containerRef} className="absolute inset-0 pointer-events-none" />;
  }

  const fallbackLength = Math.max(1, 2 * (x2 - x1 - 2 * r) + 2 * (y2 - y1 - 2 * r) + 2 * Math.PI * r);
  const totalLength = measuredLength > 0 ? measuredLength : fallbackLength;

  const clampedProgress = Math.min(1, Math.max(0, cueProgress));
  const dashOffset = (1 - clampedProgress) * totalLength;

  let beadPos: { x: number; y: number } | null = null;
  if (pathRef.current && clampedProgress > 0 && clampedProgress < 1) {
    try {
      const pt = pathRef.current.getPointAtLength(clampedProgress * totalLength);
      beadPos = { x: pt.x, y: pt.y };
    } catch {}
  } else if (w > 0) {
    beadPos = { x: x2 - r, y: y1 };
  }

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 pointer-events-none z-20 overflow-visible rounded-2xl"
    >
      {w > 0 && h > 0 && pathD && (
        <>
          <svg className="w-full h-full overflow-visible" width={w} height={h}>
            {/* 1. Subtle background track guide */}
            <path
              d={pathD}
              fill="none"
              stroke={speakerColor}
              strokeWidth="2"
              strokeOpacity="0.22"
            />

            {/* 2. Seamless continuous counter-clockwise progress runner */}
            <path
              ref={pathRef}
              d={pathD}
              fill="none"
              stroke={speakerColor}
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={totalLength}
              strokeDashoffset={dashOffset}
              style={{
                filter: `drop-shadow(0 0 8px ${speakerColor}) drop-shadow(0 0 3px ${speakerColor})`,
              }}
            />
          </svg>

          {/* 3. Glowing Laser Bead gliding at the tip */}
          {beadPos && (
            <div
              className="absolute w-4 h-4 rounded-full z-30 pointer-events-none -translate-x-1/2 -translate-y-1/2"
              style={{
                left: beadPos.x,
                top: beadPos.y,
                backgroundColor: "#ffffff",
                border: `2.5px solid ${speakerColor}`,
                boxShadow: `0 0 16px 5px ${speakerColor}, 0 0 6px ${speakerColor}`,
              }}
            />
          )}
        </>
      )}
    </div>
  );
}
