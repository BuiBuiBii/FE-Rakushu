"use client";

import React, { useState } from "react";
import { TrendingUp, Clock, Flame, Zap, Info } from "lucide-react";
import { cn } from "@/lib/utils";

interface LearningTimeLineChartProps {
  dailyLearningMinutes?: number;
  sessionDurationMinutes?: number;
  isEditing?: boolean;
  onDailyLearningMinutesChange?: (minutes: number) => void;
  onSessionDurationMinutesChange?: (minutes: number) => void;
}

interface DayPoint {
  key: string;
  label: string;
  short: string;
  dayFactor: number;
}

const DAYS: DayPoint[] = [
  { key: "mon", label: "Thứ 2", short: "T2", dayFactor: 0.95 },
  { key: "tue", label: "Thứ 3", short: "T3", dayFactor: 1.0 },
  { key: "wed", label: "Thứ 4", short: "T4", dayFactor: 1.05 },
  { key: "thu", label: "Thứ 5", short: "T5", dayFactor: 0.9 },
  { key: "fri", label: "Thứ 6", short: "T6", dayFactor: 1.0 },
  { key: "sat", label: "Thứ 7", short: "T7", dayFactor: 1.25 },
  { key: "sun", label: "Chủ Nhật", short: "CN", dayFactor: 1.2 },
];

function getCurvedPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;

  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;

  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i === 0 ? 0 : i - 1];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2 < points.length ? i + 2 : i + 1];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;

    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }

  return d;
}

function getAreaPath(points: { x: number; y: number }[], baseY: number): string {
  if (points.length === 0) return "";
  const curve = getCurvedPath(points);
  const last = points[points.length - 1];
  const first = points[0];
  return `${curve} L ${last.x.toFixed(1)} ${baseY} L ${first.x.toFixed(1)} ${baseY} Z`;
}

export const LearningTimeLineChart: React.FC<LearningTimeLineChartProps> = ({
  dailyLearningMinutes = 20,
  sessionDurationMinutes = 10,
  isEditing = false,
  onDailyLearningMinutesChange,
  onSessionDurationMinutesChange,
}) => {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  // SVG Canvas configuration
  const width = 640;
  const height = 190;
  const paddingTop = 26;
  const paddingBottom = 32;
  const paddingLeft = 46;
  const paddingRight = 24;

  const chartWidth = width - paddingLeft - paddingRight;
  const chartHeight = height - paddingTop - paddingBottom;
  const baseY = height - paddingBottom;

  // Max scale calculation (ensures values comfortably fit)
  const maxValue = Math.max(
    60,
    Math.ceil((dailyLearningMinutes * 1.35) / 10) * 10
  );

  const valueToY = (val: number) => {
    const clamped = Math.max(0, Math.min(val, maxValue));
    return baseY - (clamped / maxValue) * chartHeight;
  };

  const indexToX = (idx: number) => {
    return paddingLeft + (idx / (DAYS.length - 1)) * chartWidth;
  };

  // 1. Data points for daily learning (Amber curve)
  const dailyPoints = DAYS.map((d, i) => {
    // Subtle realistic curve based on daily goal with weekend immersion bump
    const val = Math.round(dailyLearningMinutes * d.dayFactor);
    return {
      x: indexToX(i),
      y: valueToY(val),
      value: val,
      day: d.label,
      short: d.short,
    };
  });

  // 2. Data points for session duration (Sky Blue curve)
  const sessionPoints = DAYS.map((d, i) => {
    const val = sessionDurationMinutes;
    return {
      x: indexToX(i),
      y: valueToY(val),
      value: val,
      day: d.label,
      short: d.short,
    };
  });

  const dailyCurve = getCurvedPath(dailyPoints);
  const dailyArea = getAreaPath(dailyPoints, baseY);

  const sessionCurve = getCurvedPath(sessionPoints);
  const sessionArea = getAreaPath(sessionPoints, baseY);

  // Grid steps (Y-Axis ticks: 4 levels)
  const yTicks = [0, Math.round(maxValue / 3), Math.round((maxValue * 2) / 3), maxValue];

  const activeDaily = hoveredIndex !== null ? dailyPoints[hoveredIndex] : null;
  const activeSession = hoveredIndex !== null ? sessionPoints[hoveredIndex] : null;

  return (
    <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4 md:p-5 shadow-2xs space-y-4 transition-all">
      {/* 1. Header */}
      <div className="flex items-center gap-2.5 pb-3 border-b border-slate-200/70 dark:border-slate-800">
        <div className="w-8 h-8 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 border border-amber-500/25">
          <TrendingUp className="w-4 h-4" />
        </div>
        <div>
          <h4 className="text-xs md:text-sm font-black text-slate-900 dark:text-white uppercase tracking-tight">
            Biểu đồ nhịp độ học tập (Learning Rhythm)
          </h4>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Mục tiêu học hàng ngày so sánh với thời lượng từng phiên tập trung
          </p>
        </div>
      </div>

      {/* 2. Main Content: Left Stats / Controls + Right Line Chart */}
      <div className="flex flex-col md:flex-row items-stretch gap-4 md:gap-5">
        {/* Left: Mục tiêu tuần, Độ dài phiên, Nhịp độ đề xuất (hoặc Controls trong Edit Mode) */}
        {isEditing ? (
          <div className="w-full md:w-72 lg:w-80 shrink-0 space-y-3">
            {/* Điều chỉnh Mục tiêu học hàng ngày */}
            <div className="p-3 rounded-xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-white">
                  <Flame className="w-3.5 h-3.5 text-amber-500" />
                  <span>Mục tiêu ngày:</span>
                </div>
                <span className="font-mono font-black text-amber-600 dark:text-amber-400">
                  {dailyLearningMinutes}p / ngày
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {[15, 20, 30, 45, 60].map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => onDailyLearningMinutesChange?.(mins)}
                    className={cn(
                      "px-2.5 py-1 rounded-lg text-xs font-bold transition-all",
                      dailyLearningMinutes === mins
                        ? "bg-amber-500 text-white shadow-xs"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:border-amber-400"
                    )}
                  >
                    {mins}p
                  </button>
                ))}
              </div>
            </div>

            {/* Điều chỉnh Thời lượng mỗi phiên */}
            <div className="p-3 rounded-xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-white">
                  <Clock className="w-3.5 h-3.5 text-sky-500" />
                  <span>Thời lượng phiên:</span>
                </div>
                <span className="font-mono font-black text-sky-600 dark:text-sky-400">
                  {sessionDurationMinutes}p / phiên
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {[5, 10, 15, 20, 30].map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => onSessionDurationMinutesChange?.(mins)}
                    className={cn(
                      "px-2.5 py-1 rounded-lg text-xs font-bold transition-all",
                      sessionDurationMinutes === mins
                        ? "bg-sky-500 text-white shadow-xs"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:border-sky-400"
                    )}
                  >
                    {mins}p
                  </button>
                ))}
              </div>
            </div>

            {/* Tóm tắt nhanh nhịp học khi edit */}
            <div className="p-2.5 rounded-xl bg-slate-100/70 dark:bg-slate-900/40 border border-slate-200/60 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
              <span>Mục tiêu tuần: <strong className="text-slate-800 dark:text-white font-mono">{dailyLearningMinutes * 7}p</strong></span>
              <span>•</span>
              <span>Đề xuất: <strong className="text-emerald-600 dark:text-emerald-400 font-mono">~{Math.max(1, Math.round(dailyLearningMinutes / (sessionDurationMinutes || 10)))} phiên</strong></span>
            </div>
          </div>
        ) : (
          /* View Mode: 3 thẻ thống số nằm bên trái bảng Line Chart */
          <div className="w-full md:w-64 lg:w-72 shrink-0 grid grid-cols-1 sm:grid-cols-3 md:flex md:flex-col md:justify-between gap-2.5">
            {/* 1. Mục tiêu tuần */}
            <div className="p-3 rounded-xl bg-white dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800/80 flex items-center gap-3 shadow-2xs hover:shadow-xs transition-shadow">
              <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 border border-amber-500/20">
                <Flame className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Mục tiêu tuần
                </div>
                <div className="text-sm font-black font-mono text-slate-900 dark:text-white truncate">
                  {dailyLearningMinutes * 7} <span className="text-xs font-normal text-slate-500">phút</span>
                </div>
              </div>
            </div>

            {/* 2. Độ dài phiên */}
            <div className="p-3 rounded-xl bg-white dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800/80 flex items-center gap-3 shadow-2xs hover:shadow-xs transition-shadow">
              <div className="w-9 h-9 rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0 border border-sky-500/20">
                <Clock className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Độ dài phiên
                </div>
                <div className="text-sm font-black font-mono text-slate-900 dark:text-white truncate">
                  {sessionDurationMinutes} <span className="text-xs font-normal text-slate-500">phút</span>
                </div>
              </div>
            </div>

            {/* 3. Nhịp độ đề xuất */}
            <div className="p-3 rounded-xl bg-white dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800/80 flex items-center gap-3 shadow-2xs hover:shadow-xs transition-shadow">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-500/20">
                <Zap className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Nhịp độ đề xuất
                </div>
                <div className="text-sm font-black font-mono text-slate-900 dark:text-white truncate">
                  ~{Math.max(1, Math.round(dailyLearningMinutes / (sessionDurationMinutes || 10)))} <span className="text-xs font-normal text-slate-500">phiên/ngày</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Right: Main SVG Line Chart */}
        <div className="flex-1 min-w-0 relative flex items-center">
          <div className="w-full relative overflow-hidden">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              className="w-full h-44 md:h-48 select-none overflow-visible"
            >
              <defs>
                {/* Amber gradient for daily learning area */}
                <linearGradient id="amberGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.32" />
                  <stop offset="100%" stopColor="#F59E0B" stopOpacity="0.0" />
                </linearGradient>

                {/* Sky Blue gradient for session duration area */}
                <linearGradient id="skyGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0EA5E9" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="#0EA5E9" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {/* Y-Axis Horizontal Grid Lines & Ticks */}
              {yTicks.map((tick) => {
                const y = valueToY(tick);
                return (
                  <g key={tick} className="text-slate-400 dark:text-slate-600">
                    <line
                      x1={paddingLeft}
                      y1={y}
                      x2={width - paddingRight}
                      y2={y}
                      stroke="currentColor"
                      strokeDasharray="4 4"
                      strokeWidth="0.8"
                      opacity="0.5"
                    />
                    <text
                      x={paddingLeft - 8}
                      y={y + 3.5}
                      textAnchor="end"
                      className="text-[10px] font-mono fill-slate-400 dark:fill-slate-500"
                    >
                      {tick}m
                    </text>
                  </g>
                );
              })}

              {/* 1. Daily Learning Area Fill & Stroke Curve */}
              <path d={dailyArea} fill="url(#amberGradient)" />
              <path
                d={dailyCurve}
                fill="none"
                stroke="#F59E0B"
                strokeWidth="2.75"
                strokeLinecap="round"
                className="transition-all duration-300 drop-shadow-xs"
              />

              {/* 2. Session Duration Area Fill & Stroke Curve */}
              <path d={sessionArea} fill="url(#skyGradient)" />
              <path
                d={sessionCurve}
                fill="none"
                stroke="#0EA5E9"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeDasharray="6 3"
                className="transition-all duration-300"
              />

              {/* Vertical Guides & Data Points */}
              {DAYS.map((d, i) => {
                const x = indexToX(i);
                const isHovered = hoveredIndex === i;
                const pDaily = dailyPoints[i];
                const pSession = sessionPoints[i];

                return (
                  <g key={d.key}>
                    {/* Vertical hover line indicator */}
                    {isHovered && (
                      <line
                        x1={x}
                        y1={paddingTop - 6}
                        x2={x}
                        y2={baseY}
                        stroke="#5B8267"
                        strokeWidth="1.5"
                        strokeDasharray="2 2"
                        opacity="0.8"
                      />
                    )}

                    {/* X-Axis day labels */}
                    <text
                      x={x}
                      y={baseY + 18}
                      textAnchor="middle"
                      className={cn(
                        "text-[11px] font-bold transition-colors",
                        isHovered
                          ? "fill-slate-900 dark:fill-white"
                          : "fill-slate-500 dark:fill-slate-400"
                      )}
                    >
                      {d.short}
                    </text>

                    {/* Daily Learning Point Dot */}
                    <circle
                      cx={pDaily.x}
                      cy={pDaily.y}
                      r={isHovered ? 6 : 4}
                      fill="#F59E0B"
                      stroke="#FFFFFF"
                      strokeWidth={isHovered ? 2.5 : 1.5}
                      className="transition-all duration-200 drop-shadow-2xs"
                    />

                    {/* Session Duration Point Dot */}
                    <circle
                      cx={pSession.x}
                      cy={pSession.y}
                      r={isHovered ? 5 : 3.5}
                      fill="#0EA5E9"
                      stroke="#FFFFFF"
                      strokeWidth={isHovered ? 2 : 1.5}
                      className="transition-all duration-200 drop-shadow-2xs"
                    />

                    {/* Transparent hover column trigger */}
                    <rect
                      x={x - chartWidth / (DAYS.length * 2)}
                      y={paddingTop}
                      width={chartWidth / DAYS.length}
                      height={chartHeight + paddingBottom}
                      fill="transparent"
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredIndex(i)}
                      onMouseLeave={() => setHoveredIndex(null)}
                    />
                  </g>
                );
              })}
            </svg>

            {/* Hover Tooltip Overlay */}
            {hoveredIndex !== null && activeDaily && activeSession && (
              <div
                className="absolute top-2 pointer-events-none transform -translate-x-1/2 bg-slate-900/95 dark:bg-slate-950/95 text-white p-2.5 rounded-xl shadow-xl border border-slate-700/80 text-xs backdrop-blur-xs transition-all z-20 space-y-1"
                style={{
                  left: `${(activeDaily.x / width) * 100}%`,
                }}
              >
                <div className="font-bold text-[11px] text-slate-300 pb-0.5 border-b border-slate-700">
                  {activeDaily.day}
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-amber-400" />
                  <span className="text-[11px] text-slate-300">Mục tiêu:</span>
                  <strong className="text-amber-400 font-mono text-[11px]">{activeDaily.value} phút</strong>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-sky-400" />
                  <span className="text-[11px] text-slate-300">Phiên học:</span>
                  <strong className="text-sky-400 font-mono text-[11px]">{activeSession.value} phút</strong>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
