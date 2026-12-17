"use client";

import React, { useMemo, useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  TrendingUp,
  Award,
  Sparkles,
  Info,
  Calendar,
  CheckCircle2,
  AlertCircle,
  Activity,
  Layers,
} from "lucide-react";
import {
  ScoreGradeDistribution,
  ShadowingAnalyticsPeriod,
  ShadowingHistoryItem,
  ShadowingScoreTrendPoint,
} from "@/types/shadowing-analytics";
import { cn } from "@/lib/utils";

interface ShadowingScoreTrendChartProps {
  scoreTrend: ShadowingScoreTrendPoint[];
  history: ShadowingHistoryItem[];
  gradeDistribution?: ScoreGradeDistribution | null;
  selectedPeriod: ShadowingAnalyticsPeriod;
  onPeriodChange: (period: ShadowingAnalyticsPeriod) => void;
}

// Colors for the 3 trend lines
const LINE_COLORS = {
  overall: "#5B8267", // Matcha green (Primary)
  accuracy: "#2E90D9", // Sky blue (Accuracy)
  pitch: "#E8A33D", // Honey amber (Pitch accent)
};

// Colors for Grade Donut matching F3 (room-assessments.tsx)
const GRADE_COLORS = {
  pass: "#10B981",       // >= 80 Emerald (Good / Pass)
  tier60To79: "#F59E0B", // 60 - 79 Amber (Dưới 80)
  tier30To59: "#F97316", // 30 - 59 Orange (Dưới 60)
  under30: "#EF4444",    // < 30 Red (Dưới 30)
};

export function ShadowingScoreTrendChart({
  scoreTrend,
  history,
  gradeDistribution: serverGradeDistribution,
  selectedPeriod,
  onPeriodChange,
}: ShadowingScoreTrendChartProps) {
  // State to toggle lines on/off from legend
  const [visibleLines, setVisibleLines] = useState({
    overall: true,
    accuracy: true,
    pitch: true,
  });

  const toggleLine = (lineKey: "overall" | "accuracy" | "pitch") => {
    setVisibleLines((prev) => ({
      ...prev,
      [lineKey]: !prev[lineKey],
    }));
  };

  const yAxisMin = useMemo(() => {
    if (scoreTrend.length === 0) return 50;
    const minScore = Math.min(
      ...scoreTrend.flatMap((d) => [
        d.overallScore,
        d.accuracyScore,
        d.pitchScore,
      ])
    );
    return minScore < 50 ? 0 : 50;
  }, [scoreTrend]);

  // Prefer server-computed 4-tier gradeDistribution from Backend; fallback to history loop only if absent
  const gradeDistribution = useMemo(() => {
    let pass = 0;
    let tier60To79 = 0;
    let tier30To59 = 0;
    let under30 = 0;

    if (serverGradeDistribution) {
      pass = serverGradeDistribution.pass ?? 0;
      tier60To79 = serverGradeDistribution.tier60To79 ?? 0;
      tier30To59 = serverGradeDistribution.tier30To59 ?? 0;
      under30 = serverGradeDistribution.under30 ?? 0;
    } else {
      history.forEach((item) => {
        if (item.overallScore >= 80) {
          pass += 1;
        } else if (item.overallScore >= 60) {
          tier60To79 += 1;
        } else if (item.overallScore >= 30) {
          tier30To59 += 1;
        } else {
          under30 += 1;
        }
      });
    }

    const totalCount = pass + tier60To79 + tier30To59 + under30;
    const total = totalCount || 1;

    return {
      pass,
      tier60To79,
      tier30To59,
      under30,
      totalCount,
      passPct: Number(((pass / total) * 100).toFixed(1)),
      tier60To79Pct: Number(((tier60To79 / total) * 100).toFixed(1)),
      tier30To59Pct: Number(((tier30To59 / total) * 100).toFixed(1)),
      under30Pct: Number(((under30 / total) * 100).toFixed(1)),
      chartData: [
        { name: "Đạt chuẩn (≥ 80đ)", value: pass, color: GRADE_COLORS.pass },
        { name: "Dưới 80đ (60 - 79đ)", value: tier60To79, color: GRADE_COLORS.tier60To79 },
        { name: "Dưới 60đ (30 - 59đ)", value: tier30To59, color: GRADE_COLORS.tier30To59 },
        { name: "Dưới 30đ (< 30đ)", value: under30, color: GRADE_COLORS.under30 },
      ].filter((item) => item.value > 0),
    };
  }, [serverGradeDistribution, history]);

  // Custom Tooltip for Line Chart
  const CustomLineTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload || !payload.length) return null;
    const pointData = payload[0]?.payload as ShadowingScoreTrendPoint;

    return (
      <div className="rounded-xl bg-white dark:bg-[#111923] border border-slate-200 dark:border-slate-800 p-2.5 shadow-xl text-xs space-y-1.5 min-w-[200px] z-50">
        <div className="border-b border-slate-100 dark:border-slate-800 pb-1">
          <p className="font-bold text-slate-800 dark:text-slate-200">{pointData?.date}</p>
          <p className="text-[11px] text-[#5B8267] dark:text-[#7ca889] font-medium font-japanese truncate">
            {pointData?.materialName || "Bài luyện Shadowing"}
          </p>
        </div>
        <div className="space-y-1">
          {payload.map((entry: any) => (
            <div key={entry.name} className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300 text-[11px]">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: entry.color }}
                />
                {entry.name}:
              </span>
              <span className="font-bold tabular-nums text-slate-900 dark:text-white text-[11.5px]">
                {Number(entry.value).toFixed(1)}đ
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  };

  // Custom Tooltip for Donut Chart
  const CustomDonutTooltip = ({ active, payload }: any) => {
    if (!active || !payload || !payload.length) return null;
    const item = payload[0];
    const pct = gradeDistribution.totalCount > 0
      ? ((item.value / gradeDistribution.totalCount) * 100).toFixed(1)
      : 0;

    return (
      <div className="rounded-xl bg-white dark:bg-[#111923] border border-slate-200 dark:border-slate-800 p-2 shadow-xl text-xs min-w-[150px] z-50">
        <div className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-200">
          <span
            className="w-2 h-2 rounded-full shrink-0"
            style={{ backgroundColor: item.payload?.color }}
          />
          <span>{item.name}</span>
        </div>
        <div className="mt-1 flex items-baseline justify-between text-slate-500 dark:text-slate-400 text-[11px]">
          <span>Số lượng:</span>
          <span className="font-extrabold text-slate-900 dark:text-white text-xs tabular-nums">
            {item.value} bài ({pct}%)
          </span>
        </div>
      </div>
    );
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* BIỂU ĐỒ 1: XU HƯỚNG ĐIỂM SỐ THEO THỜI GIAN (8 CỘT) */}
      <div className="lg:col-span-8 rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-xs flex flex-col justify-between">
        <div className="space-y-3.5">
          {/* Header & Bộ lọc thời gian */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800/80">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#5B8267]/15 border border-[#5B8267]/30 text-[#5B8267] dark:text-[#7ca889] flex items-center justify-center shrink-0">
                <TrendingUp className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">
                  Xu hướng điểm số theo thời gian
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Đối sánh Tổng điểm, Độ chính xác &amp; Cao độ Pitch Accent
                </p>
              </div>
            </div>

            {/* Time Filter Tabs */}
            <div className="inline-flex items-center bg-slate-100 dark:bg-[#0b1017] p-1 rounded-xl border border-slate-200 dark:border-slate-800 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => onPeriodChange("7d")}
                className={cn(
                  "px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer min-h-[32px]",
                  selectedPeriod === "7d"
                    ? "bg-[#5B8267] text-white shadow-xs"
                    : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                )}
              >
                7 ngày qua
              </button>
              <button
                type="button"
                onClick={() => onPeriodChange("30d")}
                className={cn(
                  "px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer min-h-[32px]",
                  selectedPeriod === "30d"
                    ? "bg-[#5B8267] text-white shadow-xs"
                    : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                )}
              >
                30 ngày qua
              </button>
              <button
                type="button"
                onClick={() => onPeriodChange("90d")}
                className={cn(
                  "px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer min-h-[32px]",
                  selectedPeriod === "90d"
                    ? "bg-[#5B8267] text-white shadow-xs"
                    : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                )}
              >
                90 ngày qua
              </button>
              <button
                type="button"
                onClick={() => onPeriodChange("all")}
                className={cn(
                  "px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer min-h-[32px]",
                  selectedPeriod === "all"
                    ? "bg-[#5B8267] text-white shadow-xs"
                    : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                )}
              >
                Tất cả
              </button>
            </div>
          </div>

          {/* Interactive Legend: click to show/hide lines (Đã bỏ hậu tố tiếng Anh per user request) */}
          <div className="flex items-center justify-end gap-2.5 flex-wrap text-xs">
            <button
              type="button"
              onClick={() => toggleLine("overall")}
              className={cn(
                "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-medium transition-all cursor-pointer",
                visibleLines.overall
                  ? "bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ca889] border-[#5B8267]/40"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 border-slate-200 dark:border-slate-700 line-through opacity-60"
              )}
            >
              <span className="w-2 h-2 rounded-full bg-[#5B8267]" />
              <span>Tổng điểm</span>
            </button>

            <button
              type="button"
              onClick={() => toggleLine("accuracy")}
              className={cn(
                "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-medium transition-all cursor-pointer",
                visibleLines.accuracy
                  ? "bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/40"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 border-slate-200 dark:border-slate-700 line-through opacity-60"
              )}
            >
              <span className="w-2 h-2 rounded-full bg-[#2E90D9]" />
              <span>Độ chính xác</span>
            </button>

            <button
              type="button"
              onClick={() => toggleLine("pitch")}
              className={cn(
                "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-medium transition-all cursor-pointer",
                visibleLines.pitch
                  ? "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/40"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 border-slate-200 dark:border-slate-700 line-through opacity-60"
              )}
            >
              <span className="w-2 h-2 rounded-full bg-[#E8A33D]" />
              <span>Ngữ điệu cao độ</span>
            </button>
          </div>

          {/* Line Chart Area (Tăng chiều cao xuống dưới theo yêu cầu) */}
          <div className="w-full h-[380px] sm:h-[420px] lg:h-[450px] pt-1">
            {scoreTrend.length === 0 ? (
              <div className="w-full h-full flex flex-col items-center justify-center text-center p-4 rounded-xl bg-slate-50 dark:bg-[#0b1017] border border-slate-200 dark:border-slate-800">
                <Activity className="w-7 h-7 text-slate-400 dark:text-slate-500 mb-1.5" />
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">Chưa có đủ dữ liệu biểu đồ</p>
                <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                  Hãy hoàn thành thêm các bài luyện Shadowing để kích hoạt biểu đồ tiến độ.
                </p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={scoreTrend}
                  margin={{ top: 15, right: 15, left: -15, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#94A3B8" opacity={0.2} />
                  <XAxis
                    dataKey="date"
                    stroke="#94A3B8"
                    fontSize={11}
                    tickLine={false}
                    axisLine={{ stroke: "#94A3B8", opacity: 0.3 }}
                  />
                  <YAxis
                    domain={[yAxisMin, 100]}
                    stroke="#94A3B8"
                    fontSize={11}
                    tickLine={false}
                    axisLine={{ stroke: "#94A3B8", opacity: 0.3 }}
                    ticks={yAxisMin === 0 ? [0, 25, 50, 75, 100] : [50, 60, 70, 80, 90, 100]}
                    unit="đ"
                  />
                  <RechartsTooltip content={<CustomLineTooltip />} />

                  {visibleLines.overall && (
                    <Line
                      type="monotone"
                      dataKey="overallScore"
                      name="Tổng điểm"
                      stroke={LINE_COLORS.overall}
                      strokeWidth={2.5}
                      dot={{ r: 3.5, fill: LINE_COLORS.overall, strokeWidth: 1.5, stroke: "#ffffff" }}
                      activeDot={{ r: 5.5, fill: LINE_COLORS.overall, stroke: "#ffffff", strokeWidth: 2 }}
                    />
                  )}

                  {visibleLines.accuracy && (
                    <Line
                      type="monotone"
                      dataKey="accuracyScore"
                      name="Độ chính xác"
                      stroke={LINE_COLORS.accuracy}
                      strokeWidth={2}
                      dot={{ r: 3, fill: LINE_COLORS.accuracy, strokeWidth: 1.5, stroke: "#ffffff" }}
                      activeDot={{ r: 5, fill: LINE_COLORS.accuracy, stroke: "#ffffff", strokeWidth: 2 }}
                    />
                  )}

                  {visibleLines.pitch && (
                    <Line
                      type="monotone"
                      dataKey="pitchScore"
                      name="Ngữ điệu cao độ"
                      stroke={LINE_COLORS.pitch}
                      strokeWidth={2}
                      strokeDasharray="4 4"
                      dot={{ r: 3, fill: LINE_COLORS.pitch, strokeWidth: 1.5, stroke: "#ffffff" }}
                      activeDot={{ r: 5, fill: LINE_COLORS.pitch, stroke: "#ffffff", strokeWidth: 2 }}
                    />
                  )}
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* BIỂU ĐỒ 2: PHÂN BỔ XẾP LOẠI KẾT QUẢ (4 CỘT) */}
      <div className="lg:col-span-4 rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-xs flex flex-col">
        {/* Header */}
        <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800/80 shrink-0">
          <div className="w-8 h-8 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-500 dark:text-amber-400 flex items-center justify-center shrink-0">
            <Award className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">
              Phân bổ xếp loại
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Thống kê các cấp độ thành tích bài làm
            </p>
          </div>
        </div>

        {/* Donut Chart Visual */}
        <div className="relative w-full h-[180px] sm:h-[195px] flex items-center justify-center shrink-0 my-1">
          {gradeDistribution.totalCount === 0 ? (
            <div className="text-center text-xs text-slate-400">Chưa có bài tập nào</div>
          ) : (
            <>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={gradeDistribution.chartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={74}
                    paddingAngle={3}
                    dataKey="value"
                    stroke="transparent"
                    strokeWidth={1}
                  >
                    {gradeDistribution.chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <RechartsTooltip content={<CustomDonutTooltip />} />
                </PieChart>
              </ResponsiveContainer>

              {/* Center metric */}
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-xl font-extrabold text-slate-900 dark:text-white tabular-nums tracking-tight">
                  {gradeDistribution.totalCount}
                </span>
                <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">
                  Bài tập
                </span>
              </div>
            </>
          )}
        </div>

        {/* Grade Items List (4 Tiers matching F3 getScoreTier - Kích thước mở rộng fit đều tràn xuống đáy) */}
        <div className="flex-1 flex flex-col justify-between gap-2 sm:gap-2.5 pt-1 min-h-0">
          {/* Tier 1: Đạt chuẩn (>= 80đ) */}
          <div className="px-3.5 py-2.5 sm:py-3 rounded-xl bg-slate-50/80 dark:bg-[#0b1017] border border-slate-200/80 dark:border-slate-800/80 flex items-center justify-between gap-3 transition-colors hover:border-slate-300 dark:hover:border-slate-700">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs sm:text-[13px] font-bold text-slate-800 dark:text-slate-200 truncate">
                  Đạt chuẩn (≥ 80đ)
                </p>
                <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium truncate">
                  Pass · Chuẩn âm sắc &amp; cao độ
                </p>
              </div>
            </div>
            <div className="text-right shrink-0">
              <span className="text-xs sm:text-sm font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">
                {gradeDistribution.pass} bài
              </span>
              <p className="text-[10px] sm:text-[11px] text-slate-400 font-semibold tabular-nums">
                {gradeDistribution.passPct}%
              </p>
            </div>
          </div>

          {/* Tier 2: Dưới 80đ (60 - 79đ) */}
          <div className="px-3.5 py-2.5 sm:py-3 rounded-xl bg-slate-50/80 dark:bg-[#0b1017] border border-slate-200/80 dark:border-slate-800/80 flex items-center justify-between gap-3 transition-colors hover:border-slate-300 dark:hover:border-slate-700">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs sm:text-[13px] font-bold text-slate-800 dark:text-slate-200 truncate">
                  Dưới 80đ (60 – 79đ)
                </p>
                <p className="text-[11px] text-amber-600 dark:text-amber-400 font-medium truncate">
                  Khá · Cần luyện thêm ngữ điệu
                </p>
              </div>
            </div>
            <div className="text-right shrink-0">
              <span className="text-xs sm:text-sm font-extrabold text-amber-600 dark:text-amber-400 tabular-nums">
                {gradeDistribution.tier60To79} bài
              </span>
              <p className="text-[10px] sm:text-[11px] text-slate-400 font-semibold tabular-nums">
                {gradeDistribution.tier60To79Pct}%
              </p>
            </div>
          </div>

          {/* Tier 3: Dưới 60đ (30 - 59đ) */}
          <div className="px-3.5 py-2.5 sm:py-3 rounded-xl bg-slate-50/80 dark:bg-[#0b1017] border border-slate-200/80 dark:border-slate-800/80 flex items-center justify-between gap-3 transition-colors hover:border-slate-300 dark:hover:border-slate-700">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-2.5 h-2.5 rounded-full bg-orange-500 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs sm:text-[13px] font-bold text-slate-800 dark:text-slate-200 truncate">
                  Dưới 60đ (30 – 59đ)
                </p>
                <p className="text-[11px] text-orange-600 dark:text-orange-400 font-medium truncate">
                  Trung bình · Lệch Mora / Nuốt âm
                </p>
              </div>
            </div>
            <div className="text-right shrink-0">
              <span className="text-xs sm:text-sm font-extrabold text-orange-600 dark:text-orange-400 tabular-nums">
                {gradeDistribution.tier30To59} bài
              </span>
              <p className="text-[10px] sm:text-[11px] text-slate-400 font-semibold tabular-nums">
                {gradeDistribution.tier30To59Pct}%
              </p>
            </div>
          </div>

          {/* Tier 4: Dưới 30đ (< 30đ) */}
          <div className="px-3.5 py-2.5 sm:py-3 rounded-xl bg-slate-50/80 dark:bg-[#0b1017] border border-slate-200/80 dark:border-slate-800/80 flex items-center justify-between gap-3 transition-colors hover:border-slate-300 dark:hover:border-slate-700">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs sm:text-[13px] font-bold text-slate-800 dark:text-slate-200 truncate">
                  Dưới 30đ (&lt; 30đ)
                </p>
                <p className="text-[11px] text-rose-600 dark:text-rose-400 font-medium truncate">
                  Cần cải thiện · Chưa đạt
                </p>
              </div>
            </div>
            <div className="text-right shrink-0">
              <span className="text-xs sm:text-sm font-extrabold text-rose-600 dark:text-rose-400 tabular-nums">
                {gradeDistribution.under30} bài
              </span>
              <p className="text-[10px] sm:text-[11px] text-slate-400 font-semibold tabular-nums">
                {gradeDistribution.under30Pct}%
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
