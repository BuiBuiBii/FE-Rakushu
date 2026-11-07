"use client";

import React, { useState, useEffect } from "react";

export type LevelGrade = "A1" | "A2" | "B1" | "B2" | "C1" | "all";

export const LEVEL_COLORS = {
  A1: { name: "Hồng", hex: "#FF88AA" },
  A2: { name: "Vàng", hex: "#FFD21A" },
  B1: { name: "Xanh lá", hex: "#84D15A" },
  B2: { name: "Xanh dương", hex: "#7FA8E6" },
  C1: { name: "Tím", hex: "#C75BFF" },
} as const;

interface AiAssistantOrbProps {
  isSpeaking?: boolean;
  size?: "xs" | "sm" | "md" | "lg";
  level?: LevelGrade;
  className?: string;
  showReflection?: boolean;
}

export function AiAssistantOrb({
  isSpeaking = false,
  size = "md",
  level = "all",
  className = "",
  showReflection = true,
}: AiAssistantOrbProps) {
  const [isBlinking, setIsBlinking] = useState(false);

  // Natural blinking effect every 3.5 seconds
  useEffect(() => {
    const blinkInterval = setInterval(() => {
      setIsBlinking(true);
      setTimeout(() => {
        setIsBlinking(false);
      }, 160);
    }, 3600);

    return () => clearInterval(blinkInterval);
  }, []);

  const dimensions = {
    xs: { container: "w-6 h-6", aura: "w-5.5 h-5.5", visorW: 20, visorH: 10 },
    sm: { container: "w-12 h-12", aura: "w-11 h-11", visorW: 34, visorH: 18 },
    md: { container: "w-28 h-28", aura: "w-24 h-24", visorW: 68, visorH: 34 },
    lg: { container: "w-36 h-36", aura: "w-32 h-32", visorW: 88, visorH: 44 },
  };

  const dim = dimensions[size];

  // Colors mapping for background aura
  const getAuraBackground = () => {
    if (level === "all") {
      // 5-color continuous blend matching reference image:
      // Top: Pink (#FF88AA) -> Right: Purple (#C75BFF) -> Bottom: Blue (#7FA8E6) -> Left: Green (#84D15A) / Yellow (#FFD21A)
      return "conic-gradient(from -45deg, #FFD21A 0%, #FF88AA 25%, #C75BFF 50%, #7FA8E6 75%, #84D15A 88%, #FFD21A 100%)";
    }
    const color = LEVEL_COLORS[level as keyof typeof LEVEL_COLORS]?.hex || "#C75BFF";
    return `radial-gradient(circle, ${color} 0%, ${color}99 50%, transparent 80%)`;
  };

  return (
    <div className={`relative flex flex-col items-center justify-center select-none ${className}`}>
      {/* ── Main Orb Group ── */}
      <div
        className={`relative flex items-center justify-center ${dim.container} transition-transform duration-300 ${
          isSpeaking ? "scale-105" : "hover:scale-105"
        }`}
      >
        {/* 1. Diffuse Colorful Aura Background (Soft glowing radial blur as in reference image) */}
        <div
          className={`absolute rounded-full transition-all duration-700 ${dim.aura} ${
            isSpeaking ? "scale-115 opacity-95 animate-pulse" : "opacity-90"
          }`}
          style={{
            background: getAuraBackground(),
            filter:
              size === "xs"
                ? "blur(2.5px)"
                : size === "sm"
                ? "blur(5px)"
                : "blur(11px)",
          }}
        />

        {/* 2. Secondary soft inner ambient circle to blend colors smoothly */}
        <div
          className={`absolute rounded-full ${dim.aura} opacity-70`}
          style={{
            background:
              "radial-gradient(circle at 45% 35%, rgba(255,255,255,0.7) 0%, rgba(255,255,255,0) 65%)",
          }}
        />

        {/* 3. Floating Visor Face (3D Glossy Goggles with Cute Vertical Capsule Eyes) */}
        <div
          className="relative z-10 flex items-center justify-center transition-all duration-300"
          style={{
            filter:
              size === "xs"
                ? "drop-shadow(0 2px 4px rgba(20, 24, 48, 0.28))"
                : "drop-shadow(0 6px 12px rgba(20, 24, 48, 0.32))",
          }}
        >
          <svg
            width={dim.visorW}
            height={dim.visorH}
            viewBox="0 0 120 60"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="overflow-visible"
          >
            {/* Visor Drop Shadow Simulation */}
            <path
              d="M 35 12 C 55 12, 55 18, 60 18 C 65 18, 65 12, 85 12 C 104 12, 110 20, 110 30 C 110 40, 104 48, 85 48 C 65 48, 65 42, 60 42 C 55 42, 55 48, 35 48 C 16 48, 10 40, 10 30 C 10 20, 16 12, 35 12 Z"
              fill="rgba(0, 0, 0, 0.15)"
              transform="translate(0, 2)"
            />

            {/* Main Visor Curved Body */}
            <path
              d="M 35 12 C 55 12, 55 18, 60 18 C 65 18, 65 12, 85 12 C 104 12, 110 20, 110 30 C 110 40, 104 48, 85 48 C 65 48, 65 42, 60 42 C 55 42, 55 48, 35 48 C 16 48, 10 40, 10 30 C 10 20, 16 12, 35 12 Z"
              fill="url(#visorGradient)"
            />

            {/* Specular White Top Rim / Glossy Highlight as in photo */}
            <path
              d="M 22 20 C 30 14, 45 13, 60 17.5 C 75 13, 90 14, 98 20"
              stroke="url(#rimHighlight)"
              strokeWidth="2.8"
              strokeLinecap="round"
              fill="none"
              opacity="0.9"
            />

            {/* Bottom Inner Ambient Tint */}
            <path
              d="M 24 38 C 38 46, 52 42.5, 60 41.5 C 68 42.5, 82 46, 96 38"
              stroke="rgba(255, 255, 255, 0.25)"
              strokeWidth="1.2"
              strokeLinecap="round"
              fill="none"
            />

            {/* ── Left Eye (Glowing Vertical Rounded Capsule) ── */}
            <rect
              x="41"
              y={isBlinking ? "28" : "21"}
              width="7"
              height={isBlinking ? "2" : "15"}
              rx={isBlinking ? "1" : "3.5"}
              fill="#ffffff"
              className="transition-all duration-100"
              style={{
                filter: "drop-shadow(0 0 4px rgba(255, 255, 255, 0.95))",
              }}
            />

            {/* ── Right Eye (Glowing Vertical Rounded Capsule) ── */}
            <rect
              x="72"
              y={isBlinking ? "28" : "21"}
              width="7"
              height={isBlinking ? "2" : "15"}
              rx={isBlinking ? "1" : "3.5"}
              fill="#ffffff"
              className="transition-all duration-100"
              style={{
                filter: "drop-shadow(0 0 4px rgba(255, 255, 255, 0.95))",
              }}
            />

            {/* Gradients */}
            <defs>
              {/* Visor Surface: High-gloss metallic navy / indigo with lilac reflection */}
              <linearGradient id="visorGradient" x1="60" y1="12" x2="60" y2="48" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#7e8fb8" />
                <stop offset="28%" stopColor="#43557e" />
                <stop offset="68%" stopColor="#253254" />
                <stop offset="100%" stopColor="#151d38" />
              </linearGradient>

              {/* Glossy Top Edge Highlight */}
              <linearGradient id="rimHighlight" x1="20" y1="15" x2="100" y2="15" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.4" />
                <stop offset="25%" stopColor="#ffffff" stopOpacity="1" />
                <stop offset="50%" stopColor="#ffffff" stopOpacity="0.95" />
                <stop offset="75%" stopColor="#ffffff" stopOpacity="1" />
                <stop offset="100%" stopColor="#ffffff" stopOpacity="0.4" />
              </linearGradient>
            </defs>
          </svg>
        </div>
      </div>

      {/* ── Optional Floor Reflection (Mirror effect from reference image) ── */}
      {showReflection && size !== "sm" && size !== "xs" && (
        <div
          className={`overflow-hidden pointer-events-none -mt-2 transition-opacity duration-300 opacity-20 dark:opacity-10`}
          style={{
            transform: "scaleY(-0.35)",
            filter: "blur(3px)",
            maskImage: "linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,0) 80%)",
            WebkitMaskImage: "linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,0) 80%)",
          }}
        >
          <div
            className={`rounded-full ${dim.aura}`}
            style={{
              background: getAuraBackground(),
            }}
          />
        </div>
      )}
    </div>
  );
}

/**
 * Avatar Orb nhỏ gọn đại diện cho AI trong khung chat
 */
export function AiAvatar({
  className = "",
  isSpeaking = false,
}: {
  className?: string;
  isSpeaking?: boolean;
}) {
  return (
    <div
      className={`w-6 h-6 rounded-full overflow-hidden flex items-center justify-center bg-white/95 dark:bg-slate-900/95 border border-slate-200/90 dark:border-slate-700/80 shadow-2xs shrink-0 select-none ${className}`}
      title="Trợ lý AI Rakushu"
    >
      <AiAssistantOrb size="xs" showReflection={false} isSpeaking={isSpeaking} />
    </div>
  );
}
