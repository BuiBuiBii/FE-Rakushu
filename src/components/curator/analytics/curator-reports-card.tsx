"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { ArrowUpRight, CheckCircle2, Clock } from "lucide-react";
import { Cell, Pie, PieChart } from "recharts";
import { CuratorReportsAnalyticsDto } from "@/types/curator-analytics";
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";

interface CuratorReportsCardProps {
  analytics: CuratorReportsAnalyticsDto;
}

const reportsChartConfig: ChartConfig = {
  TimestampDesync: { label: "Lệch mốc thời gian", color: "#2E90D9" },
  Mistranslation: { label: "Dịch nghĩa chưa chuẩn", color: "#5B8267" },
  WrongKanji: { label: "Sai chữ Hán / Kanji", color: "#E8A33D" },
  WrongAnswerKey: { label: "Đáp án câu hỏi Quiz", color: "#E11D48" },
  Other: { label: "Khác", color: "#94A3B8" },
};

export function CuratorReportsCard({ analytics }: CuratorReportsCardProps) {
  const { totalReports, pendingReports, resolvedReports, resolutionRate, avgResolutionHours, byCategory } =
    analytics;

  const donutData = useMemo(
    () =>
      byCategory.map((item) => ({
        ...item,
        name: item.label,
        value: item.count,
        fill: item.color,
      })),
    [byCategory]
  );

  return (
    <section className="rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 flex flex-col justify-between gap-5 h-full">
      <div className="space-y-4">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[#2D3436] dark:text-slate-100">
              Báo cáo Phụ đề từ Học viên
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Phân tích phản hồi sai lệch phụ đề do học viên gắn cờ từ trình phát video & câu hỏi
            </p>
          </div>
          <Link
            href="/curator/reports"
            className="text-xs font-semibold text-[#2E90D9] hover:text-[#1d7bc0] inline-flex items-center gap-0.5 shrink-0"
          >
            <span>Xử lý báo cáo</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* 2 KPI Pills */}
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-[#F8FAFC] dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800 p-3">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
              Tỷ lệ giải quyết
            </span>
            <div className="flex items-baseline gap-1.5 mt-1 tabular-nums">
              <span className="text-2xl font-extrabold text-[#5B8267] dark:text-emerald-400">
                {resolutionRate}%
              </span>
              <span className="text-[11px] text-slate-400">
                ({resolvedReports}/{totalReports} ca)
              </span>
            </div>
          </div>

          <div className="rounded-xl bg-[#F8FAFC] dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800 p-3">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
              Thời gian xử lý TB
            </span>
            <div className="flex items-baseline gap-1.5 mt-1 tabular-nums">
              <span className="text-2xl font-extrabold text-[#2E90D9] dark:text-sky-400">
                {avgResolutionHours}h
              </span>
              <span className="text-[11px] text-slate-400">
                ({pendingReports} ca đang chờ)
              </span>
            </div>
          </div>
        </div>

        {/* Donut Chart + Category Breakdown */}
        <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-4 pt-1">
          <div className="sm:col-span-5 relative h-[160px]">
            <ChartContainer config={reportsChartConfig} className="h-full w-full">
              <PieChart>
                <ChartTooltip
                  content={
                    <ChartTooltipContent
                      hideLabel
                      valueFormatter={(val) => `${val} báo cáo`}
                    />
                  }
                />
                <Pie
                  data={donutData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={46}
                  outerRadius={68}
                  paddingAngle={2}
                  strokeWidth={0}
                >
                  {donutData.map((entry) => (
                    <Cell key={entry.code} fill={entry.fill} />
                  ))}
                </Pie>
              </PieChart>
            </ChartContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-lg font-extrabold tabular-nums text-[#2D3436] dark:text-white leading-none">
                {totalReports}
              </span>
              <span className="text-[10px] font-medium text-slate-400 mt-0.5">
                báo cáo
              </span>
            </div>
          </div>

          <div className="sm:col-span-7 space-y-2">
            {byCategory.map((cat) => (
              <div
                key={cat.code}
                className="flex items-center justify-between gap-2 text-xs"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: cat.color }}
                  />
                  <span className="font-semibold text-slate-700 dark:text-slate-200 truncate">
                    {cat.label}
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0 tabular-nums">
                  <span className="font-bold text-[#2D3436] dark:text-white">
                    {cat.count}
                  </span>
                  <span className="text-[11px] text-slate-400 w-9 text-right">
                    {cat.percentage}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="pt-2 border-t border-slate-100 dark:border-slate-800/90 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
        <span>Lỗi lệch Timestamp chiếm tỷ trọng lớn nhất do video nói nhanh</span>
      </div>
    </section>
  );
}
