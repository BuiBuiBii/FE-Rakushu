"use client";

import React, { useState } from "react";
import { TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";

export type ChartMetric = "interval" | "quality" | "repetition";

export interface SrsChartPoint {
  id: string;
  score: number;
  displayValue: string;
  label: string;
  source?: "quiz" | "flashcard" | "init" | string;
  date?: string;
  note?: string;
  rawEvent?: any;
}

export interface SrsRetentionChartProps {
  points: SrsChartPoint[];
  metric: ChartMetric;
  activePointIndex?: number | null;
  onActivePointChange?: (index: number | null) => void;
  onPointClick?: (index: number, point: SrsChartPoint) => void;
  compact?: boolean;
  className?: string;
  chartId?: string;
}

export const SrsRetentionChart: React.FC<SrsRetentionChartProps> = ({
  points,
  metric,
  activePointIndex: controlledActiveIndex,
  onActivePointChange,
  onPointClick,
  compact = false,
  className,
  chartId = "default",
}) => {
  const [internalActiveIndex, setInternalActiveIndex] = useState<number | null>(null);
  const activeIndex =
    controlledActiveIndex !== undefined ? controlledActiveIndex : internalActiveIndex;

  const setActiveIndex = (idx: number | null) => {
    if (onActivePointChange) {
      onActivePointChange(idx);
    }
    setInternalActiveIndex(idx);
  };

  // Kích thước và căn lề SVG theo chế độ hiển thị (compact cho thẻ flip card, full cho trang chi tiết)
  const svgWidth = compact ? 560 : 850;
  const svgHeight = compact ? 190 : 270;

  // Tách biệt lề trái riêng biệt cho cột chú thích trục Y (1d, 2d... hoặc Xuất sắc, Nhớ tốt...)
  const gridX1 = compact ? 58 : 70;
  const gridX2 = svgWidth - (compact ? 24 : 32);
  const yAxisLabelX = gridX1 - (compact ? 10 : 12);

  const paddingTop = compact ? 22 : 25;
  const paddingBottom = compact ? 28 : 34;
  const plotHeight = svgHeight - paddingTop - paddingBottom;

  // Điểm đầu tiên (Point 0) bắt đầu lùi vào trong một khoảng đệm thông thoáng ("ở giữa một chút")
  // để các chấm tròn, nhãn giá trị (1d, 2d...) và nhãn X (Quiz #1) không bao giờ bị đè hay che mất chú thích trục Y
  const plotLeft = gridX1 + (compact ? 28 : 36);
  const plotRight = gridX2 - (compact ? 22 : 28);
  const plotWidth = plotRight - plotLeft;

  const pointsCount = Math.max(1, points.length);

  // Dynamic Min & Max based on metric với các bước nhảy số nguyên đều đặn (Nice Numbers - Đồng bộ với trang detail)
  let minVal = 0;
  let maxVal = 5;
  let unitLabel = "";
  let gridValues: number[] = [5, 4, 3, 2, 1];

  if (metric === "quality") {
    minVal = 1;
    maxVal = 5;
    unitLabel = "";
    gridValues = [5, 4, 3, 2, 1];
  } else if (metric === "repetition") {
    minVal = 0;
    const maxRep = Math.max(1, ...points.map((p) => p.score));
    let ceiling = 4;
    let step = 1;
    if (maxRep <= 4) {
      ceiling = 4;
      step = 1;
    } else if (maxRep <= 8) {
      ceiling = 8;
      step = 2;
    } else if (maxRep <= 15) {
      ceiling = 15;
      step = 3;
    } else {
      step = 5;
      ceiling = Math.ceil(maxRep / 5) * 5;
    }
    maxVal = ceiling;
    unitLabel = " lần";
    const gridVals: number[] = [];
    for (let v = ceiling; v >= 0; v -= step) {
      gridVals.push(v);
    }
    gridValues = gridVals;
  } else {
    // interval (Khoảng cách ôn tập - bắt đầu từ mốc tối thiểu 1d, loại bỏ hoàn toàn mốc 0d)
    minVal = 1;
    const maxDay = Math.max(1, ...points.map((p) => Math.max(1, p.score)));
    let ceiling = 7;
    let step = 1;

    if (maxDay <= 7) {
      ceiling = 7;
      step = 1; // 7, 6, 5, 4, 3, 2, 1 (mỗi mốc cách nhau đúng 1 ngày, dừng ở 1d)
    } else if (maxDay <= 14) {
      ceiling = 14;
      step = 3; // 14, 10, 7, 4, 1
    } else if (maxDay <= 30) {
      ceiling = 30;
      step = 5; // 30, 25, 20, 15, 10, 5, 1
    } else if (maxDay <= 60) {
      ceiling = 60;
      step = 10; // 60, 50, 40, 30, 20, 10, 1
    } else if (maxDay <= 120) {
      ceiling = 120;
      step = 20; // 120, 100, 80, 60, 40, 20, 1
    } else {
      step = 50;
      ceiling = Math.ceil(maxDay / 50) * 50;
    }

    maxVal = ceiling;
    unitLabel = "d";
    const gridVals: number[] = [];
    if (maxDay > 7 && maxDay <= 14) {
      gridVals.push(14, 10, 7, 4, 1);
    } else {
      for (let v = ceiling; v >= 1; v -= step) {
        gridVals.push(v);
      }
      if (!gridVals.includes(1)) {
        gridVals.push(1);
      }
    }
    gridValues = gridVals;
  }

  const valRange = Math.max(0.001, maxVal - minVal);

  const coords = points.map((pt, idx) => {
    const x =
      pointsCount === 1
        ? (plotLeft + plotRight) / 2
        : plotLeft + (idx / (pointsCount - 1)) * plotWidth;
    const clampedScore = Math.max(minVal, Math.min(maxVal, pt.score));
    const ratio = (clampedScore - minVal) / valRange;
    const y = paddingTop + plotHeight - ratio * plotHeight;
    return { ...pt, x, y };
  });

  const pathD =
    coords.length === 0
      ? ""
      : coords.length === 1
      ? `M ${gridX1} ${coords[0].y} L ${gridX2} ${coords[0].y}`
      : coords.reduce((acc, pt, i) => {
          if (i === 0) return `M ${pt.x} ${pt.y}`;
          const prev = coords[i - 1];
          const cx1 = prev.x + (pt.x - prev.x) / 2;
          const cy1 = prev.y;
          const cx2 = prev.x + (pt.x - prev.x) / 2;
          const cy2 = pt.y;
          return `${acc} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${pt.x} ${pt.y}`;
        }, "");

  const areaD =
    coords.length === 0
      ? ""
      : coords.length === 1
      ? `M ${gridX1} ${coords[0].y} L ${gridX2} ${coords[0].y} L ${
          gridX2
        } ${paddingTop + plotHeight} L ${gridX1} ${paddingTop + plotHeight} Z`
      : `${pathD} L ${coords[coords.length - 1].x} ${paddingTop + plotHeight} L ${
          coords[0].x
        } ${paddingTop + plotHeight} Z`;

  const gradId = `retention-grad-${chartId.replace(/[^a-zA-Z0-9_-]/g, "")}`;

  if (points.length === 0) {
    return (
      <div className={cn("w-full h-full flex flex-col items-center justify-center gap-1.5 text-center px-4 text-slate-400", className)}>
        <TrendingUp className="w-6 h-6 text-slate-300 dark:text-slate-600" />
        <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
          Chưa có dữ liệu biến thiên
        </p>
        <p className="text-[10.5px] text-slate-400 max-w-xs">
          Hãy làm bài Quiz hoặc ôn Flashcard để hệ thống bắt đầu ghi nhận lịch sử biến thiên.
        </p>
      </div>
    );
  }

  return (
    <div className={cn("relative w-full h-full", className)}>
      <svg
        viewBox={`0 0 ${svgWidth} ${svgHeight}`}
        className="w-full h-full overflow-visible"
        preserveAspectRatio="xMidYMid meet"
        onMouseLeave={() => setActiveIndex(null)}
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#5B8267" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#5B8267" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {/* Đường lưới ngang theo metric (Không hiển thị 0d khi metric là interval) */}
        {gridValues
          .filter((val) => !(metric === "interval" && val === 0))
          .map((val) => {
          const ratio = (val - minVal) / valRange;
          const y = paddingTop + plotHeight - ratio * plotHeight;
          const isBenchmark =
            metric === "interval"
              ? val >= 21 || (maxVal <= 7 && val === 7)
              : metric === "quality"
              ? val >= 4
              : val >= 3;
          return (
            <g key={`grid-line-${val}`}>
              <line
                x1={gridX1}
                y1={y}
                x2={gridX2}
                y2={y}
                stroke={isBenchmark ? "#10b981" : "#cbd5e1"}
                strokeDasharray={isBenchmark ? "4 3" : "2 2"}
                strokeWidth={isBenchmark ? 1.4 : 0.75}
                className={isBenchmark ? "opacity-75" : "opacity-45 dark:opacity-20"}
              />
              <text
                x={yAxisLabelX}
                y={y + 3.5}
                textAnchor="end"
                fontSize={compact ? "8.5" : "9"}
                fill={isBenchmark ? "#059669" : "#94a3b8"}
                fontWeight={isBenchmark ? "bold" : "normal"}
              >
                {metric === "quality"
                  ? val === 5
                    ? "Xuất sắc"
                    : val === 4
                    ? "Nhớ tốt"
                    : val === 3
                    ? "Do dự"
                    : val === 2
                    ? "Khó"
                    : "Quên"
                  : `${val}${unitLabel}`}
              </text>
            </g>
          );
        })}

        {/* Vùng Gradient bên dưới đường line */}
        <path d={areaD} fill={`url(#${gradId})`} />

        {/* Đường cong Line Chart chính */}
        <path
          d={pathD}
          fill="none"
          stroke="#5B8267"
          strokeWidth={compact ? "2.5" : "2.75"}
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Đường gióng dọc đứt nét khi hover vào điểm */}
        {activeIndex !== null && coords[activeIndex] && (
          <line
            x1={coords[activeIndex].x}
            y1={paddingTop}
            x2={coords[activeIndex].x}
            y2={paddingTop + plotHeight}
            stroke="#5B8267"
            strokeDasharray="3 3"
            strokeWidth="1.3"
            className="opacity-70 dark:opacity-90 pointer-events-none"
          />
        )}

        {/* Các điểm nút (Data Points) */}
        {coords.map((pt, idx) => {
          const isHovered = activeIndex === idx;
          const pointColor =
            pt.source === "quiz"
              ? "#5B8267"
              : pt.source === "flashcard"
              ? "#0284c7"
              : "#6366f1";

          return (
            <g key={`pt-${pt.id}-${idx}`} className="pointer-events-none">
              {isHovered && (
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={compact ? "9" : "11"}
                  fill={pointColor}
                  opacity="0.25"
                  className="transition-all duration-150"
                />
              )}

              <circle
                cx={pt.x}
                cy={pt.y}
                r={isHovered ? (compact ? "5.5" : "6") : (compact ? "3.8" : "4")}
                fill={pointColor}
                stroke="#ffffff"
                strokeWidth="2"
                className="transition-all duration-150"
              />

              {/* Nhãn giá trị ngay trên đầu */}
              {(coords.length <= 8 || isHovered || idx === coords.length - 1) && (
                <text
                  x={pt.x}
                  y={pt.y - (compact ? 7 : 8)}
                  textAnchor="middle"
                  fontSize={compact ? "9" : "9.5"}
                  fontFamily="monospace"
                  fontWeight="bold"
                  fill={isHovered ? "#5B8267" : "#334155"}
                  className="dark:fill-slate-200 select-none transition-colors duration-150"
                >
                  {pt.displayValue}
                </text>
              )}

              {/* Nhãn nguồn bên dưới trục X */}
              {(coords.length <= 7 || idx === 0 || idx === coords.length - 1 || isHovered) && (
                <text
                  x={pt.x}
                  y={svgHeight - (compact ? 9 : 12)}
                  textAnchor="middle"
                  fontSize={compact ? "8.5" : "9"}
                  fontWeight="700"
                  fill={isHovered ? "#0f172a" : "#64748b"}
                  className="dark:fill-slate-300 select-none transition-colors duration-150"
                >
                  {pt.label}
                </text>
              )}
            </g>
          );
        })}

        {/* Vùng cảm ứng theo cột rộng rãi để rê chuột mượt mà (Con trỏ pointer tiêu chuẩn, không dùng crosshair) */}
        {coords.map((pt, idx) => {
          const prevX =
            idx === 0
              ? gridX1
              : (coords[idx - 1].x + pt.x) / 2;
          const nextX =
            idx === pointsCount - 1
              ? gridX2
              : (pt.x + coords[idx + 1].x) / 2;
          const bandX = prevX;
          const actualWidth = Math.max(1, nextX - prevX);

          return (
            <rect
              key={`hit-band-${idx}`}
              x={bandX}
              y={0}
              width={actualWidth}
              height={svgHeight}
              fill="transparent"
              className="cursor-pointer"
              onMouseEnter={() => setActiveIndex(idx)}
              onClick={(e) => {
                if (onPointClick) {
                  e.stopPropagation();
                  onPointClick(idx, pt);
                }
              }}
            />
          );
        })}
      </svg>

      {/* Tooltip bám theo tọa độ điểm mượt mà (Đồng bộ logic thông minh từ detail) */}
      {activeIndex !== null && coords[activeIndex] && (() => {
        const activePt = coords[activeIndex];
        const xPercent = (activePt.x / svgWidth) * 100;
        const yPercent = (activePt.y / svgHeight) * 100;
        const isNearTop = activePt.y < (compact ? 65 : 90);

        let transformStyle = "translate(-50%, calc(-100% - 14px))";
        if (isNearTop) {
          transformStyle = "translate(-50%, 14px)";
        }
        if (xPercent < 22) {
          transformStyle = isNearTop
            ? "translate(-15%, 14px)"
            : "translate(-15%, calc(-100% - 14px))";
        } else if (xPercent > 78) {
          transformStyle = isNearTop
            ? "translate(-85%, 14px)"
            : "translate(-85%, calc(-100% - 14px))";
        }

        return (
          <div
            className="absolute pointer-events-none z-30 px-2.5 py-1.5 rounded-xl bg-slate-900/95 dark:bg-slate-800/95 text-white text-[10.5px] shadow-xl backdrop-blur-xs border border-slate-700/80 transition-all duration-150 ease-out whitespace-nowrap space-y-0.5"
            style={{
              left: `${xPercent}%`,
              top: `${yPercent}%`,
              transform: transformStyle,
            }}
          >
            <div className="flex items-center gap-1.5 font-bold">
              <span>{activePt.label}</span>
              {activePt.date && (
                <span className="text-[9.5px] text-slate-400 font-mono font-normal">
                  • {activePt.date}
                </span>
              )}
            </div>
            <div className="text-[11px] font-mono font-bold text-emerald-400">
              {metric === "interval"
                ? `Ôn lại sau: ${activePt.displayValue}`
                : metric === "quality"
                ? `Đánh giá: ${activePt.displayValue}`
                : `Chuỗi đúng: ${activePt.displayValue}`}
            </div>
          </div>
        );
      })()}
    </div>
  );
};
