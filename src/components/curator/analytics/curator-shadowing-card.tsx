"use client";

import React from "react";
import Link from "next/link";
import { AlertCircle, ArrowUpRight, Mic, Sparkles, UserCheck } from "lucide-react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { CuratorShadowingAnalyticsDto } from "@/types/curator-analytics";
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";

interface CuratorShadowingCardProps {
  analytics: CuratorShadowingAnalyticsDto;
}

const shadowingCalibConfig: ChartConfig = {
  automatedAvg: {
    label: "AI Automated",
    color: "#2E90D9",
  },
  curatorAvg: {
    label: "Curator chấm lại",
    color: "#5B8267",
  },
};

export function CuratorShadowingCard({ analytics }: CuratorShadowingCardProps) {
  const { totalAssessedAttempts, curatorReevaluatedCount, automatedOnlyCount, scoreComparison, recommendationNote } =
    analytics;

  return (
    <section className="rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 flex flex-col justify-between gap-5 h-full">
      <div className="space-y-4">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[#2D3436] dark:text-slate-100">
              Cân chỉnh Đánh giá Phát âm Shadowing
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              So sánh độ lệch điểm giữa AI chấm tự động vs Chuyên viên thẩm định lại
            </p>
          </div>
          <Link
            href="/curator/shadowing"
            className="text-xs font-semibold text-[#2E90D9] hover:text-[#1d7bc0] inline-flex items-center gap-0.5 shrink-0"
          >
            <span>Phòng luyện nói</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* 2 KPI Pills */}
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-[#F8FAFC] dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800 p-3">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
              Tổng lượt đã chấm
            </span>
            <div className="flex items-baseline gap-1.5 mt-1 tabular-nums">
              <span className="text-2xl font-extrabold text-[#2D3436] dark:text-white">
                {totalAssessedAttempts}
              </span>
              <span className="text-[11px] text-slate-400">lượt làm bài</span>
            </div>
          </div>

          <div className="rounded-xl bg-[#F8FAFC] dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800 p-3">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
              Curator đã chấm lại
            </span>
            <div className="flex items-baseline gap-1.5 mt-1 tabular-nums">
              <span className="text-2xl font-extrabold text-[#5B8267] dark:text-emerald-400">
                {curatorReevaluatedCount}
              </span>
              <span className="text-[11px] text-slate-400">
                ({Math.round((curatorReevaluatedCount / totalAssessedAttempts) * 100)}% ca)
              </span>
            </div>
          </div>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-4 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#2E90D9]" />
            AI Automated
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#5B8267]" />
            Curator chấm lại
          </span>
        </div>

        {/* Grouped Bar Chart comparing AI vs Curator */}
        <ChartContainer config={shadowingCalibConfig} className="h-[175px] w-full">
          <BarChart
            data={scoreComparison}
            margin={{ top: 8, right: 8, left: -20, bottom: 2 }}
            barGap={4}
          >
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            <XAxis
              dataKey="metricLabel"
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 11, fontWeight: 600 }}
              dy={4}
            />
            <YAxis
              domain={[60, 100]}
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 11 }}
            />
            <ChartTooltip
              content={
                <ChartTooltipContent
                  valueFormatter={(val, item) => {
                    const row = item.payload as { gap?: number };
                    return `${val}đ (Lệch ${row.gap && row.gap > 0 ? `+${row.gap}` : row.gap}đ)`;
                  }}
                />
              }
            />
            <Bar
              dataKey="automatedAvg"
              name="AI Automated"
              fill="#2E90D9"
              radius={[4, 4, 0, 0]}
              maxBarSize={28}
            />
            <Bar
              dataKey="curatorAvg"
              name="Curator chấm lại"
              fill="#5B8267"
              radius={[4, 4, 0, 0]}
              maxBarSize={28}
            />
          </BarChart>
        </ChartContainer>

        {/* Calibration Insight Callout */}
        <div className="rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-900/60 p-3 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-[#E8A33D] shrink-0 mt-0.5" />
          <p className="text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
            <strong className="font-bold">Khuyến nghị thuật toán: </strong>
            {recommendationNote}
          </p>
        </div>
      </div>
    </section>
  );
}
