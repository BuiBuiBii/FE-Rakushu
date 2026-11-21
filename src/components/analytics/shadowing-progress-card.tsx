"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Mic,
  Sparkles,
  UserCheck,
  TrendingUp,
  Clock,
  ShieldCheck,
  Activity,
  Waves,
  HelpCircle,
  Volume2,
} from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  XAxis,
  YAxis,
} from "recharts";
import {
  LearnerShadowingProgressDto,
  ShadowingScoreTrendPointDto,
} from "@/types/learner-analytics";
import { ChartConfig, ChartContainer, ChartTooltip } from "@/components/ui/chart";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

interface ShadowingProgressCardProps {
  shadowing: LearnerShadowingProgressDto;
  /** Preview switch exposed when USE_MOCK_DATA === true to test both populated and 0-row DB states */
  showMockToggle?: boolean;
  isEmptyPreview?: boolean;
  onToggleEmptyPreview?: (empty: boolean) => void;
}

const shadowingChartConfig: ChartConfig = {
  overallScore: {
    label: "Tổng điểm",
    color: "#5B8267",
  },
  accuracyScore: {
    label: "Độ chính xác",
    color: "#2E90D9",
  },
  pitchSimilarityScore: {
    label: "Ngữ điệu Pitch",
    color: "#E8A33D",
  },
};

function formatRecordedDuration(totalSeconds: number): string {
  if (totalSeconds <= 0) return "0 phút";
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  if (mins === 0) return `${secs} giây`;
  if (secs === 0) return `${mins} phút`;
  return `${mins}p ${secs}s`;
}

function formatShortTimestamp(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  return `${dd}/${mm}`;
}

function formatFullTimestamp(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, "0");
  const min = String(d.getMinutes()).padStart(2, "0");
  return `${hh}:${min} · ${dd}/${mm}/${yyyy}`;
}

function ShadowingTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload: ShadowingScoreTrendPointDto & { shortDate: string } }>;
}) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  const isCurator = row.assessmentType === "CuratorReevaluation";

  return (
    <div className="max-w-[270px] rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm px-3.5 py-2.5 text-xs shadow-lg space-y-2">
      <div className="space-y-1 border-b border-slate-100 dark:border-slate-800 pb-1.5">
        <p className="font-japanese font-bold text-[#2D3436] dark:text-slate-100 leading-snug">
          {row.materialName}
        </p>
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] text-slate-400 tabular-nums">
            {formatShortTimestamp(row.completedAt)}
          </span>
          <span
            className={cn(
              "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border",
              isCurator
                ? "bg-sky-50 dark:bg-sky-950/60 text-[#2E90D9] dark:text-sky-300 border-sky-200/70 dark:border-sky-800/60"
                : "bg-emerald-50 dark:bg-emerald-950/60 text-[#476852] dark:text-emerald-300 border-[#5B8267]/25"
            )}
          >
            {isCurator ? (
              <>
                <UserCheck className="w-3 h-3" />
                Curator chấm lại
              </>
            ) : (
              <>
                <Sparkles className="w-3 h-3" />
                Automated
              </>
            )}
          </span>
        </div>
      </div>

      <div className="space-y-1 tabular-nums">
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
            <span className="w-2 h-2 rounded-full bg-[#5B8267]" />
            Tổng điểm
          </span>
          <span className="font-bold text-[#2D3436] dark:text-white">
            {row.overallScore.toFixed(1)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
            <span className="w-2 h-2 rounded-full bg-[#2E90D9]" />
            Độ chính xác
          </span>
          <span className="font-bold text-[#2D3436] dark:text-white">
            {row.accuracyScore.toFixed(1)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
            <span className="w-2 h-2 rounded-full bg-[#E8A33D]" />
            Ngữ điệu Pitch
          </span>
          <span className="font-bold text-[#2D3436] dark:text-white">
            {row.pitchSimilarityScore.toFixed(1)}
          </span>
        </div>
      </div>
    </div>
  );
}

export function ShadowingProgressCard({
  shadowing,
  showMockToggle = false,
  isEmptyPreview = false,
  onToggleEmptyPreview,
}: ShadowingProgressCardProps) {
  const trendData = useMemo(
    () =>
      shadowing.scoreTrend.map((pt) => ({
        ...pt,
        shortDate: formatShortTimestamp(pt.completedAt),
      })),
    [shadowing.scoreTrend]
  );

  const isEmpty = shadowing.assessedAttempts === 0;

  // State chọn hoặc hover vào một phiên luyện nói
  const defaultSelectedId = useMemo(() => {
    return trendData[trendData.length - 1]?.attemptId || "";
  }, [trendData]);

  const [selectedAttemptId, setSelectedAttemptId] = useState<string>(defaultSelectedId);
  const [hoveredAttemptId, setHoveredAttemptId] = useState<string | null>(null);

  const activeAttemptId = hoveredAttemptId || selectedAttemptId || defaultSelectedId;
  const activeItem = useMemo(() => {
    return trendData.find((d) => d.attemptId === activeAttemptId) || trendData[trendData.length - 1] || null;
  }, [trendData, activeAttemptId]);

  const isCurator = activeItem?.assessmentType === "CuratorReevaluation";

  // Phân tích tương quan giữa Độ chính xác và Ngữ điệu Pitch
  const pitchDelta = activeItem ? activeItem.pitchSimilarityScore - activeItem.accuracyScore : 0;

  // Trạng thái trống (0 dòng dữ liệu)
  if (isEmpty) {
    return (
      <section className="rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-xs flex flex-col gap-5">
        <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="text-base font-bold text-[#2D3436] dark:text-slate-100 flex items-center gap-2">
              <Mic className="w-5 h-5 text-[#5B8267]" />
              <span>Tiến độ Shadowing & Luyện phát âm</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Theo dõi điểm phát âm tổng thể, độ chính xác và tương đồng ngữ điệu Pitch
            </p>
          </div>

          {showMockToggle && onToggleEmptyPreview && (
            <div
              role="group"
              aria-label="Chuyển đổi trạng thái mẫu Shadowing"
              className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700 text-[11px]"
            >
              <button
                type="button"
                onClick={() => onToggleEmptyPreview(false)}
                className="px-2.5 py-1 rounded-md font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
              >
                Có dữ liệu
              </button>
              <button
                type="button"
                onClick={() => onToggleEmptyPreview(true)}
                className="px-2.5 py-1 rounded-md font-semibold bg-white dark:bg-slate-900 text-[#5B8267] dark:text-emerald-400 shadow-xs cursor-pointer"
              >
                Trống (0 dòng)
              </button>
            </div>
          )}
        </div>

        <div className="flex-1 flex flex-col items-center justify-center text-center py-12 px-4 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/50 border border-dashed border-slate-200 dark:border-slate-800">
          <div className="w-12 h-12 rounded-full bg-[#5B8267]/10 dark:bg-emerald-950/60 flex items-center justify-center mb-3.5">
            <Mic className="w-5 h-5 text-[#5B8267] dark:text-emerald-400" />
          </div>
          <h3 className="text-sm font-bold text-[#2D3436] dark:text-slate-100">
            Chưa có phiên Shadowing nào được chấm điểm
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 max-w-sm leading-relaxed">
            Hoàn thành lượt luyện nói đầu tiên để theo dõi xu hướng tổng điểm, độ chính xác phát âm và ngữ điệu Pitch theo thời gian.
          </p>
          <Link
            href="/shadowing"
            className="mt-5 inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-xl bg-[#5B8267] hover:bg-[#476852] text-white text-xs font-bold transition-colors cursor-pointer"
          >
            <span>Khám phá phiên Shadowing</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </section>
    );
  }

  // Trạng thái có dữ liệu: Tách thành 2 THẺ RIÊNG BIỆT đặt cạnh nhau
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
      {/* THẺ 1: CỘT TRÁI (7 phần) - Biểu đồ xu hướng 3 trục phát âm */}
      <section className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-xs flex flex-col justify-between gap-4">
        <div className="space-y-4">
          {/* Header Thẻ 1 */}
          <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-base font-bold text-[#2D3436] dark:text-slate-100 flex items-center gap-2">
                <Mic className="w-5 h-5 text-[#5B8267]" />
                <span>Tiến độ Shadowing & Luyện phát âm</span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Theo dõi xu hướng 3 trục: Tổng điểm, Độ chính xác & Ngữ điệu Pitch
              </p>
            </div>

            <div className="flex items-center gap-3">
              {showMockToggle && onToggleEmptyPreview && (
                <div
                  role="group"
                  aria-label="Chuyển đổi trạng thái mẫu Shadowing"
                  className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700 text-[11px]"
                >
                  <button
                    type="button"
                    onClick={() => onToggleEmptyPreview(false)}
                    className={cn(
                      "px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer",
                      !isEmptyPreview
                        ? "bg-white dark:bg-slate-900 text-[#5B8267] dark:text-emerald-400 shadow-xs"
                        : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                    )}
                  >
                    Có dữ liệu
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleEmptyPreview(true)}
                    className={cn(
                      "px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer",
                      isEmptyPreview
                        ? "bg-white dark:bg-slate-900 text-[#5B8267] dark:text-emerald-400 shadow-xs"
                        : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                    )}
                  >
                    Trống (0 dòng)
                  </button>
                </div>
              )}

              <div className="text-right tabular-nums hidden sm:block">
                <span className="text-xs text-slate-400 block">Điểm TB phát âm</span>
                <span className="text-xl font-extrabold text-[#5B8267] dark:text-emerald-400 leading-tight">
                  {shadowing.averageOverallScore?.toFixed(1) ?? "—"}
                </span>
              </div>
            </div>
          </div>

          {/* 3 Mini KPIs Strip */}
          <div className="grid grid-cols-3 gap-2.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800 p-3 text-xs tabular-nums">
            <div>
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block">
                Lượt đã chấm
              </span>
              <div className="flex items-baseline gap-1 mt-0.5">
                <span className="font-extrabold text-base text-[#2D3436] dark:text-white">
                  {shadowing.assessedAttempts}
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  / {shadowing.totalAttempts} lượt
                </span>
              </div>
              <span className="text-[10px] text-slate-400 block mt-0.5">
                Tỷ lệ hoàn tất {Math.round((shadowing.assessedAttempts / Math.max(1, shadowing.totalAttempts)) * 100)}%
              </span>
            </div>

            <div className="border-l border-slate-200/80 dark:border-slate-800 pl-3">
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block truncate">
                Tổng phút thu âm
              </span>
              <div className="mt-0.5">
                <span className="font-extrabold text-base text-[#5B8267] dark:text-emerald-400">
                  {formatRecordedDuration(shadowing.totalRecordedSeconds)}
                </span>
              </div>
              <span className="text-[10px] text-slate-400 block mt-0.5">
                Thời lượng nói thực tế
              </span>
            </div>

            <div className="border-l border-slate-200/80 dark:border-slate-800 pl-3">
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block truncate">
                Tỷ lệ bỏ qua
              </span>
              <div className="flex items-baseline gap-1 mt-0.5">
                <span className="font-extrabold text-base text-[#2E90D9] dark:text-sky-400">
                  {shadowing.skipRate.toFixed(1)}%
                </span>
              </div>
              <span className="text-[10px] text-slate-400 block mt-0.5">
                {shadowing.skippedLinesCount}/{shadowing.totalLinesSubmitted} câu thoại
              </span>
            </div>
          </div>

          {/* Legend 3 trục phát âm */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-slate-600 dark:text-slate-300 pt-1">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#5B8267]" />
                Tổng điểm{" "}
                <strong className="tabular-nums text-[#2D3436] dark:text-white">
                  ({shadowing.averageOverallScore?.toFixed(1) ?? "—"})
                </strong>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#2E90D9]" />
                Độ chính xác{" "}
                <strong className="tabular-nums text-[#2D3436] dark:text-white">
                  ({shadowing.averageAccuracyScore?.toFixed(1) ?? "—"})
                </strong>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#E8A33D]" />
                Ngữ điệu Pitch{" "}
                <strong className="tabular-nums text-[#2D3436] dark:text-white">
                  ({shadowing.averagePitchSimilarityScore?.toFixed(1) ?? "—"})
                </strong>
              </span>
            </div>
            <span className="text-[10px] text-slate-400 hidden sm:inline-block">
              Bấm vào điểm để chọn phiên
            </span>
          </div>

          {/* Multi-Line Chart: 3 Lines có tương tác Click/Hover */}
          <ChartContainer config={shadowingChartConfig} className="h-[270px] w-full">
            <LineChart
              data={trendData}
              margin={{ top: 12, right: 12, left: -18, bottom: 6 }}
              onMouseMove={(state) => {
                const payload = state?.activePayload?.[0]?.payload as (ShadowingScoreTrendPointDto & { shortDate: string }) | undefined;
                if (payload?.attemptId) {
                  setHoveredAttemptId(payload.attemptId);
                }
              }}
              onMouseLeave={() => setHoveredAttemptId(null)}
              onClick={(state) => {
                const payload = state?.activePayload?.[0]?.payload as (ShadowingScoreTrendPointDto & { shortDate: string }) | undefined;
                if (payload?.attemptId) {
                  setSelectedAttemptId(payload.attemptId);
                }
              }}
            >
              <CartesianGrid vertical={false} strokeDasharray="3 3" opacity={0.4} />
              <XAxis
                dataKey="shortDate"
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 11 }}
                dy={4}
              />
              <YAxis
                domain={[50, 100]}
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 11 }}
                tickFormatter={(v) => `${v}`}
              />
              <ChartTooltip content={<ShadowingTooltip />} />

              {/* 1. Đường Tổng điểm (Matcha green) */}
              <Line
                type="monotone"
                dataKey="overallScore"
                name="Tổng điểm"
                stroke="#5B8267"
                strokeWidth={2.75}
                dot={(props) => {
                  const { cx, cy, payload } = props as {
                    cx?: number;
                    cy?: number;
                    payload?: ShadowingScoreTrendPointDto;
                  };
                  if (typeof cx !== "number" || typeof cy !== "number") return <g key="empty" />;
                  const isActive = payload?.attemptId === activeAttemptId;
                  return (
                    <circle
                      key={`overall-${payload?.attemptId}`}
                      cx={cx}
                      cy={cy}
                      r={isActive ? 6 : 3.5}
                      fill="#5B8267"
                      stroke="#FFFFFF"
                      strokeWidth={isActive ? 2.5 : 1.5}
                      className="cursor-pointer transition-all duration-200"
                    />
                  );
                }}
                activeDot={{ r: 6.5 }}
              />

              {/* 2. Đường Độ chính xác (Blue) */}
              <Line
                type="monotone"
                dataKey="accuracyScore"
                name="Độ chính xác"
                stroke="#2E90D9"
                strokeWidth={2}
                dot={(props) => {
                  const { cx, cy, payload } = props as {
                    cx?: number;
                    cy?: number;
                    payload?: ShadowingScoreTrendPointDto;
                  };
                  if (typeof cx !== "number" || typeof cy !== "number") return <g key="empty" />;
                  const isActive = payload?.attemptId === activeAttemptId;
                  return (
                    <circle
                      key={`acc-${payload?.attemptId}`}
                      cx={cx}
                      cy={cy}
                      r={isActive ? 5.5 : 3}
                      fill="#2E90D9"
                      stroke="#FFFFFF"
                      strokeWidth={isActive ? 2 : 1.2}
                      className="cursor-pointer transition-all duration-200"
                    />
                  );
                }}
                activeDot={{ r: 5 }}
              />

              {/* 3. Đường Ngữ điệu Pitch (Warm Amber) */}
              <Line
                type="monotone"
                dataKey="pitchSimilarityScore"
                name="Ngữ điệu Pitch"
                stroke="#E8A33D"
                strokeWidth={2}
                dot={(props) => {
                  const { cx, cy, payload } = props as {
                    cx?: number;
                    cy?: number;
                    payload?: ShadowingScoreTrendPointDto;
                  };
                  if (typeof cx !== "number" || typeof cy !== "number") return <g key="empty" />;
                  const isActive = payload?.attemptId === activeAttemptId;
                  return (
                    <circle
                      key={`pitch-${payload?.attemptId}`}
                      cx={cx}
                      cy={cy}
                      r={isActive ? 5.5 : 3}
                      fill="#E8A33D"
                      stroke="#FFFFFF"
                      strokeWidth={isActive ? 2 : 1.2}
                      className="cursor-pointer transition-all duration-200"
                    />
                  );
                }}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ChartContainer>
        </div>

        {/* Dải tóm tắt phương thức thẩm định & Điều hướng nhanh */}
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-slate-400">Các phiên gần nhất:</span>
            {trendData.slice(-3).map((pt) => {
              const isCuratorItem = pt.assessmentType === "CuratorReevaluation";
              const isItemActive = pt.attemptId === activeAttemptId;
              return (
                <button
                  key={pt.attemptId}
                  type="button"
                  onClick={() => setSelectedAttemptId(pt.attemptId)}
                  className={cn(
                    "inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-semibold border transition-all cursor-pointer",
                    isItemActive
                      ? "ring-2 ring-[#5B8267]/40 shadow-xs"
                      : "opacity-85 hover:opacity-100",
                    isCuratorItem
                      ? "bg-sky-50 dark:bg-sky-950/50 text-[#2E90D9] dark:text-sky-300 border-sky-200/70 dark:border-sky-800/60"
                      : "bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-slate-700"
                  )}
                >
                  <span>{pt.shortDate}</span>
                  <span className="opacity-60">·</span>
                  <span>{isCuratorItem ? "Curator" : "AI Auto"}</span>
                </button>
              );
            })}
          </div>

          <Link
            href="/shadowing"
            className="font-bold text-[#5B8267] dark:text-emerald-400 hover:underline inline-flex items-center gap-1 shrink-0 cursor-pointer"
          >
            <span>Vào phòng Shadowing</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </section>

      {/* THẺ 2: CỘT PHẢI (5 phần) - Dữ liệu chứng minh & Thẩm định */}
      {activeItem && (
        <section className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-xs flex flex-col justify-between gap-4">
          <div className="space-y-4">
            {/* Header Thẻ 2: Tiêu đề và mô tả toàn bộ chiều ngang, không bị chèn ép gây xuống dòng */}
            <div className="pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-[#2D3436] dark:text-slate-100 flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#5B8267]" />
                <span>Dữ liệu chứng minh & Thẩm định</span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                Chi tiết thông số & phân tích cao độ phiên luyện nói đang chọn
              </p>
            </div>

            {/* Sub-header phiên luyện nói: Chứa badge thẩm định gọn gàng bên phải */}
            <div className="flex items-center justify-between gap-2.5 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-100 dark:border-slate-800/80">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-[#5B8267]/15 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <Volume2 className="w-4 h-4" />
                </div>
                <div className="truncate">
                  <div className="flex items-center gap-1.5">
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white font-japanese truncate">
                      {activeItem.materialName}
                    </h4>
                    {hoveredAttemptId && hoveredAttemptId !== selectedAttemptId && (
                      <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-[#2E90D9]/15 text-[#2E90D9] dark:text-sky-300 shrink-0">
                        Xem trước
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] text-slate-400 tabular-nums">
                    {formatFullTimestamp(activeItem.completedAt)}
                  </p>
                </div>
              </div>

              <span
                className={cn(
                  "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0",
                  isCurator
                    ? "bg-sky-50 dark:bg-sky-950/60 text-[#2E90D9] dark:text-sky-300 border-sky-200/70 dark:border-sky-800/60"
                    : "bg-emerald-50 dark:bg-emerald-950/60 text-[#476852] dark:text-emerald-300 border-[#5B8267]/25"
                )}
              >
                {isCurator ? (
                  <>
                    <UserCheck className="w-3 h-3" />
                    Curator thẩm định
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3 h-3" />
                    AI Automated
                  </>
                )}
              </span>
            </div>

            {/* 2 Khối Dữ Liệu Chứng Minh Thực Tế */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {/* Thẻ 1: Tổng điểm phát âm */}
              <div className="p-3 rounded-xl bg-[#5B8267]/10 dark:bg-[#5B8267]/20 border border-[#5B8267]/20 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    <span>Tổng điểm phát âm</span>
                    <ShieldCheck className="w-3.5 h-3.5 text-[#5B8267] dark:text-emerald-400" />
                  </div>
                  <div className="flex items-baseline gap-1 mt-1">
                    <span className="text-2xl font-black text-[#5B8267] dark:text-emerald-400 tabular-nums">
                      {activeItem.overallScore.toFixed(1)}
                    </span>
                    <span className="text-[11px] text-slate-400">/ 100</span>
                  </div>
                </div>

                <div className="mt-2 space-y-1">
                  <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#5B8267] transition-all duration-300"
                      style={{ width: `${Math.min(100, activeItem.overallScore)}%` }}
                    />
                  </div>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">
                    {activeItem.overallScore >= 85
                      ? "Phát âm tự nhiên & mượt mà"
                      : activeItem.overallScore >= 75
                      ? "Đạt chuẩn giao tiếp trôi chảy"
                      : "Cần cải thiện độ liền mạch"}
                  </p>
                </div>
              </div>

              {/* Thẻ 2: 2 Trục phát âm cốt lõi */}
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 flex flex-col justify-between space-y-2">
                <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  <span>Đối chiếu 2 trục âm thanh</span>
                  <Waves className="w-3.5 h-3.5 text-[#2E90D9] dark:text-sky-400" />
                </div>

                <div className="space-y-1.5 text-xs tabular-nums">
                  <div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-[#2E90D9] dark:text-sky-400 font-semibold flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-[#2E90D9]" />
                        Độ chính xác (Mora)
                      </span>
                      <span className="font-extrabold text-[#2D3436] dark:text-white">
                        {activeItem.accuracyScore.toFixed(1)}
                      </span>
                    </div>
                    <div className="w-full h-1 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden mt-0.5">
                      <div
                        className="h-full rounded-full bg-[#2E90D9]"
                        style={{ width: `${Math.min(100, activeItem.accuracyScore)}%` }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-[#E8A33D] font-semibold flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-[#E8A33D]" />
                        Ngữ điệu Pitch (Cao độ)
                      </span>
                      <span className="font-extrabold text-[#2D3436] dark:text-white">
                        {activeItem.pitchSimilarityScore.toFixed(1)}
                      </span>
                    </div>
                    <div className="w-full h-1 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden mt-0.5">
                      <div
                        className="h-full rounded-full bg-[#E8A33D]"
                        style={{ width: `${Math.min(100, activeItem.pitchSimilarityScore)}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Khối nhận định sư phạm & Phân tích phát âm */}
            <div className="p-3 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800 space-y-2 text-xs">
              <div className="flex items-center justify-between pb-1.5 border-b border-slate-200/60 dark:border-slate-800 text-[11px]">
                <span className="font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5 text-[#5B8267]" />
                  <span>Đánh giá nhịp điệu phát âm:</span>
                </span>
                <span className="font-bold text-[#5B8267] dark:text-emerald-400">
                  {pitchDelta >= 0
                    ? "Ngữ điệu tự nhiên (+ " + pitchDelta.toFixed(1) + "đ)"
                    : "Lệch cao độ (" + pitchDelta.toFixed(1) + "đ)"}
                </span>
              </div>

              <div>
                <p className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                  Nhận định chuyên môn:
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                  {isCurator
                    ? "Bài luyện đã qua hiệu chỉnh trực tiếp từ Curator. Trọng âm và cao độ âm tiết phản ánh độ thuần thục thực tế của bạn."
                    : activeItem.pitchSimilarityScore >= 80
                    ? "Độ khớp cao độ (Pitch Accent) mô phỏng rất chuẩn xác ngữ điệu người bản xứ trong video ngữ cảnh."
                    : "Phát âm các âm tiết khá rõ ràng, tuy nhiên đường cong cao độ (Pitch Contour) còn hơi phẳng ở cuối câu."}
                </p>
              </div>

              <div className="pt-1 border-t border-slate-200/60 dark:border-slate-800">
                <p className="text-[11px] font-bold text-[#5B8267] dark:text-emerald-400 flex items-center gap-1">
                  <Sparkles className="w-3 h-3 shrink-0" />
                  <span>Gợi ý hoàn thiện:</span>
                </p>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
                  {activeItem.pitchSimilarityScore < activeItem.accuracyScore
                    ? "Hãy đeo tai nghe và nhại theo ngữ điệu lên xuống của câu 2 lần trước khi nhấn nút thu âm."
                    : "Duy trì nhịp thở và phản xạ nói đều đặn theo tốc độ chuẩn của diễn giả trong video."}
                </p>
              </div>
            </div>

            {/* Bảng đối chiếu nhanh các phiên luyện nói */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 dark:text-slate-400 px-1">
                <span>Lịch sử các phiên ({trendData.length}):</span>
                <span>Tổng điểm · Độ chuẩn</span>
              </div>

              <div className="space-y-1 max-h-[160px] overflow-y-auto pr-1">
                {trendData.map((item) => {
                  const isItemCurator = item.assessmentType === "CuratorReevaluation";
                  const isSelected = item.attemptId === selectedAttemptId;
                  const isHovered = item.attemptId === hoveredAttemptId;
                  const isActive = item.attemptId === activeAttemptId;

                  return (
                    <button
                      key={item.attemptId}
                      type="button"
                      onClick={() => setSelectedAttemptId(item.attemptId)}
                      onMouseEnter={() => setHoveredAttemptId(item.attemptId)}
                      onMouseLeave={() => setHoveredAttemptId(null)}
                      className={cn(
                        "w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs transition-all cursor-pointer",
                        isActive
                          ? "bg-[#5B8267]/15 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-emerald-400 font-bold border border-[#5B8267]/40 shadow-xs"
                          : "hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300 border border-transparent"
                      )}
                    >
                      <div className="flex items-center gap-2 truncate">
                        <Mic className={cn("w-3.5 h-3.5 shrink-0", isActive ? "text-[#5B8267]" : "text-slate-400")} />
                        <span className="truncate font-japanese text-[11.5px]">{item.materialName}</span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 tabular-nums">
                        <span className="text-[10px] text-slate-400 font-mono">
                          {item.shortDate}
                        </span>
                        <span className="px-1.5 py-0.2 rounded-sm text-[10px] font-bold bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-300">
                          {item.overallScore.toFixed(1)}đ
                        </span>
                        <span
                          className={cn(
                            "text-[9.5px] font-semibold px-1 py-0.2 rounded-xs",
                            isItemCurator
                              ? "bg-sky-100 dark:bg-sky-950/60 text-[#2E90D9] dark:text-sky-300"
                              : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
                          )}
                        >
                          {isItemCurator ? "Curator" : "Auto"}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}