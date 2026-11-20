"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { ArrowRight, Mic, Sparkles, UserCheck } from "lucide-react";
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
    <div className="max-w-[260px] rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm px-3.5 py-2.5 text-xs shadow-lg space-y-2">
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

  return (
    <section className="rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 flex flex-col justify-between gap-5 h-full">
      {/* Header + Mock Preview Toggle */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-[#2D3436] dark:text-slate-100">
            Tiến độ Shadowing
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
              className={cn(
                "px-2.5 py-1 rounded-md font-semibold transition-colors",
                !isEmptyPreview
                  ? "bg-white dark:bg-slate-900 text-[#5B8267] dark:text-emerald-400 shadow-sm"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
              )}
            >
              Có dữ liệu
            </button>
            <button
              type="button"
              onClick={() => onToggleEmptyPreview(true)}
              className={cn(
                "px-2.5 py-1 rounded-md font-semibold transition-colors",
                isEmptyPreview
                  ? "bg-white dark:bg-slate-900 text-[#5B8267] dark:text-emerald-400 shadow-sm"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
              )}
            >
              Trống (0 dòng)
            </button>
          </div>
        )}
      </div>

      {/* Empty State when assessedAttempts === 0 */}
      {isEmpty ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center py-10 px-4 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/50 border border-dashed border-slate-200 dark:border-slate-800">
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
            className="mt-5 inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-xl bg-[#5B8267] hover:bg-[#476852] text-white text-xs font-bold transition-colors"
          >
            <span>Khám phá phiên Shadowing</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      ) : (
        <div className="space-y-5 flex-1 flex flex-col justify-between">
          {/* 3 Mini KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-xl bg-[#F8FAFC] dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800 px-3.5 py-3">
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
                Lượt đã chấm
              </span>
              <div className="flex items-baseline gap-1.5 mt-1 tabular-nums">
                <span className="text-xl font-extrabold text-[#2D3436] dark:text-white">
                  {shadowing.assessedAttempts}
                </span>
                <span className="text-[11px] text-slate-400">
                  / {shadowing.totalAttempts} lượt
                </span>
              </div>
            </div>

            <div className="rounded-xl bg-[#F8FAFC] dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800 px-3.5 py-3">
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
                Tổng phút thu âm
              </span>
              <div className="mt-1 tabular-nums">
                <span className="text-xl font-extrabold text-[#2D3436] dark:text-white">
                  {formatRecordedDuration(shadowing.totalRecordedSeconds)}
                </span>
              </div>
            </div>

            <div className="rounded-xl bg-[#F8FAFC] dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800 px-3.5 py-3">
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
                Tỷ lệ bỏ qua
              </span>
              <div className="flex items-baseline gap-1.5 mt-1 tabular-nums">
                <span className="text-xl font-extrabold text-[#2D3436] dark:text-white">
                  {shadowing.skipRate.toFixed(1)}%
                </span>
                <span className="text-[11px] text-slate-400">
                  ({shadowing.skippedLinesCount}/{shadowing.totalLinesSubmitted} câu)
                </span>
              </div>
            </div>
          </div>

          {/* Legend for exactly 3 lines */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-semibold text-slate-600 dark:text-slate-300">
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
          </div>

          {/* Multi-Line Chart: Strictly 3 Lines */}
          <ChartContainer config={shadowingChartConfig} className="h-[220px] w-full">
            <LineChart
              data={trendData}
              margin={{ top: 8, right: 12, left: -18, bottom: 2 }}
            >
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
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
              />
              <ChartTooltip content={<ShadowingTooltip />} />

              <Line
                type="monotone"
                dataKey="overallScore"
                name="Tổng điểm"
                stroke="#5B8267"
                strokeWidth={2.5}
                dot={{ r: 3.5, fill: "#5B8267", stroke: "#FFFFFF", strokeWidth: 1.5 }}
                activeDot={{ r: 5 }}
              />
              <Line
                type="monotone"
                dataKey="accuracyScore"
                name="Độ chính xác"
                stroke="#2E90D9"
                strokeWidth={2}
                dot={{ r: 3, fill: "#2E90D9", stroke: "#FFFFFF", strokeWidth: 1.5 }}
                activeDot={{ r: 5 }}
              />
              <Line
                type="monotone"
                dataKey="pitchSimilarityScore"
                name="Ngữ điệu Pitch"
                stroke="#E8A33D"
                strokeWidth={2}
                dot={{ r: 3, fill: "#E8A33D", stroke: "#FFFFFF", strokeWidth: 1.5 }}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ChartContainer>

          {/* Latest Assessment Badges Strip */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800/90 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex flex-wrap items-center gap-1.5">
              {trendData.slice(-3).map((pt) => {
                const isCurator = pt.assessmentType === "CuratorReevaluation";
                return (
                  <span
                    key={pt.attemptId}
                    className={cn(
                      "inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-semibold border",
                      isCurator
                        ? "bg-sky-50 dark:bg-sky-950/50 text-[#2E90D9] dark:text-sky-300 border-sky-200/70 dark:border-sky-800/60"
                        : "bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-slate-700"
                    )}
                  >
                    <span>{pt.shortDate}</span>
                    <span className="opacity-60">·</span>
                    <span>{isCurator ? "CuratorReevaluation" : "Automated"}</span>
                  </span>
                );
              })}
            </div>

            <Link
              href="/shadowing"
              className="font-bold text-[#5B8267] dark:text-emerald-400 hover:underline inline-flex items-center gap-1 shrink-0"
            >
              <span>Luyện nói tiếp</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}
