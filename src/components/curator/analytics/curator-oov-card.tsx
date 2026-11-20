"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { ArrowUpRight, CheckCircle2, Filter, Sparkles } from "lucide-react";
import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  XAxis,
  YAxis,
} from "recharts";
import { CuratorOovAnalyticsDto } from "@/types/curator-analytics";
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

interface CuratorOovCardProps {
  analytics: CuratorOovAnalyticsDto;
}

const oovChartConfig: ChartConfig = {
  detectedCount: {
    label: "Từ mới phát hiện",
    color: "#2E90D9",
  },
  approvedCount: {
    label: "Đã duyệt vào từ điển",
    color: "#5B8267",
  },
  asrArtifactsFiltered: {
    label: "Lỗi ảo giác ASR lọc bỏ",
    color: "#E8A33D",
  },
};

function formatShortDate(iso: string): string {
  const parts = iso.split("-");
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}`;
}

export function CuratorOovCard({ analytics }: CuratorOovCardProps) {
  const { totalDetected, approvedCount, rejectedCount, aiPrecisionRate, trend, byCategory } = analytics;

  const chartData = useMemo(
    () =>
      trend.map((pt) => ({
        ...pt,
        shortDate: formatShortDate(pt.date),
      })),
    [trend]
  );

  return (
    <section className="rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 flex flex-col justify-between gap-6 h-full">
      <div className="space-y-5">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-[#2D3436] dark:text-slate-100">
                Thẩm định & Thích ứng Từ mới (Flow 4 OOV)
              </h2>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#5B8267]/12 text-[#476852] dark:bg-emerald-950/60 dark:text-emerald-300 border border-[#5B8267]/25">
                <Sparkles className="w-3 h-3" />
                Độ chính xác AI: {aiPrecisionRate}%
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Tỷ lệ từ lóng/từ mới thực tế được bổ sung vào từ điển hệ thống vs lỗi nhận diện ASR (Whisper Hallucination) bị loại trừ
            </p>
          </div>

          <Link
            href="/curator/oov-queue"
            className="text-xs font-semibold text-[#2E90D9] hover:text-[#1d7bc0] inline-flex items-center gap-0.5 shrink-0"
          >
            <span>Duyệt từ mới</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* 3 Summary KPIs Strip */}
        <div className="grid grid-cols-3 gap-2.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800 p-3 text-xs tabular-nums">
          <div>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
              Tổng phát hiện
            </span>
            <span className="font-extrabold text-sm text-[#2D3436] dark:text-white">
              {totalDetected} từ
            </span>
          </div>
          <div className="border-l border-slate-200/80 dark:border-slate-800 pl-2.5">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
              Đã đưa vào từ điển
            </span>
            <span className="font-bold text-sm text-[#5B8267] dark:text-emerald-400">
              {approvedCount} từ
            </span>
          </div>
          <div className="border-l border-slate-200/80 dark:border-slate-800 pl-2.5">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
              Lỗi ASR đã loại
            </span>
            <span className="font-bold text-sm text-[#E8A33D] dark:text-amber-400">
              {rejectedCount} từ
            </span>
          </div>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#2E90D9]" />
            Từ mới phát hiện
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#5B8267]" />
            Đã duyệt vào từ điển
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3.5 h-0 border-t-2 border-dashed border-[#E8A33D]" />
            Lỗi ASR lọc bỏ
          </span>
        </div>

        {/* Composed Chart */}
        <ChartContainer config={oovChartConfig} className="h-[210px] w-full">
          <ComposedChart
            data={chartData}
            margin={{ top: 8, right: 8, left: -18, bottom: 2 }}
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
              tickLine={false}
              axisLine={false}
              allowDecimals={false}
              tick={{ fontSize: 11 }}
            />
            <ChartTooltip
              content={
                <ChartTooltipContent
                  labelFormatter={(_, payload) => {
                    const row = payload?.[0]?.payload as { date?: string } | undefined;
                    return row?.date ? `Ngày ${row.date}` : "";
                  }}
                  valueFormatter={(val) => `${val} từ`}
                />
              }
            />
            <Bar
              dataKey="detectedCount"
              name="Từ mới phát hiện"
              fill="#2E90D9"
              radius={[4, 4, 0, 0]}
              maxBarSize={20}
            />
            <Bar
              dataKey="approvedCount"
              name="Đã duyệt vào từ điển"
              fill="#5B8267"
              radius={[4, 4, 0, 0]}
              maxBarSize={20}
            />
            <Line
              type="monotone"
              dataKey="asrArtifactsFiltered"
              name="Lỗi ảo giác ASR lọc bỏ"
              stroke="#E8A33D"
              strokeWidth={2}
              strokeDasharray="4 4"
              dot={{ r: 3, fill: "#E8A33D", strokeWidth: 0 }}
              activeDot={{ r: 5 }}
            />
          </ComposedChart>
        </ChartContainer>

        {/* 100% Category Distribution Stacked Bar */}
        <div className="space-y-2 pt-1 border-t border-slate-100 dark:border-slate-800/90">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 text-[11px]">
              Phân bổ từ mới theo thể loại video
            </span>
            <span className="text-[11px] text-slate-400">
              Anime & Vlog chiếm &gt; 65% từ lóng
            </span>
          </div>

          <div className="h-3 w-full rounded-full overflow-hidden flex bg-slate-100 dark:bg-slate-800 gap-0.5 p-0.5">
            {byCategory.map((cat) => (
              <Tooltip key={cat.categoryCode}>
                <TooltipTrigger asChild>
                  <div
                    className="h-full first:rounded-l-full last:rounded-r-full transition-all hover:opacity-90 cursor-pointer"
                    style={{
                      width: `${cat.percentage}%`,
                      backgroundColor: cat.color,
                    }}
                  />
                </TooltipTrigger>
                <TooltipContent>
                  <p className="font-bold">{cat.categoryName}</p>
                  <p className="tabular-nums text-slate-200 mt-0.5">
                    {cat.count} từ ({cat.percentage}%)
                  </p>
                </TooltipContent>
              </Tooltip>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5">
            {byCategory.map((cat) => (
              <div key={cat.categoryCode} className="flex items-center gap-1.5 text-[11px]">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: cat.color }}
                />
                <span className="text-slate-600 dark:text-slate-300 font-medium">
                  {cat.categoryName}:
                </span>
                <span className="font-bold tabular-nums text-[#2D3436] dark:text-slate-100">
                  {cat.percentage}%
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
