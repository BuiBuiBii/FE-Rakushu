"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Layers } from "lucide-react";
import { Cell, Pie, PieChart } from "recharts";
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { FlashcardSummaryDto } from "@/types/learner-analytics";
import { learnerAnalyticsService } from "@/services/learner-analytics.service";

const ratingChartConfig: ChartConfig = {
  Easy: { label: "Dễ (Easy)", color: "#5B8267" },
  Hard: { label: "Khó (Hard)", color: "#E8A33D" },
  Forgot: { label: "Quên (Forgot)", color: "#E11D48" },
};

export function SrsHistoryFlashcardChart() {
  const [summary, setSummary] = useState<FlashcardSummaryDto | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    let isCancelled = false;
    async function loadData() {
      try {
        const bundle = await learnerAnalyticsService.getLearnerDashboardBundle({
          days: 30,
        });
        if (!isCancelled && bundle?.dashboard?.practicePerformance?.flashcardSummary) {
          setSummary(bundle.dashboard.practicePerformance.flashcardSummary);
        }
      } catch (err) {
        console.warn("Không thể tải thống kê flashcard:", err);
      } finally {
        if (!isCancelled) setIsLoading(false);
      }
    }
    void loadData();
    return () => {
      isCancelled = true;
    };
  }, []);

  const donutData = useMemo(() => {
    const dist = summary?.ratingDistribution ?? { Easy: 0, Hard: 0, Forgot: 0 };
    return [
      {
        key: "Easy",
        name: "Easy (Dễ)",
        value: dist.Easy ?? 0,
        fill: "#5B8267",
      },
      {
        key: "Hard",
        name: "Hard (Khó)",
        value: dist.Hard ?? 0,
        fill: "#E8A33D",
      },
      {
        key: "Forgot",
        name: "Forgot (Quên)",
        value: dist.Forgot ?? 0,
        fill: "#E11D48",
      },
    ];
  }, [summary]);

  const totalReviewedCards = summary?.totalReviewedCards ?? 0;
  const completedSessions = summary?.completedSessions ?? 0;
  const safeTotal = Math.max(totalReviewedCards, 1);

  if (isLoading) {
    return (
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-4 sm:p-5 shadow-xs flex flex-col justify-between h-full min-h-[175px] animate-pulse">
        <div className="flex items-center justify-between gap-2">
          <div className="h-4 w-36 rounded bg-slate-200 dark:bg-slate-800" />
          <div className="h-4 w-20 rounded-full bg-slate-200 dark:bg-slate-800" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center pt-2">
          <div className="sm:col-span-5 h-[95px] w-[95px] mx-auto rounded-full bg-slate-100 dark:bg-slate-800" />
          <div className="sm:col-span-7 space-y-2">
            <div className="h-3 w-3/4 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-3 w-full rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-3 w-2/3 rounded bg-slate-200 dark:bg-slate-800" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-4 sm:p-5 shadow-xs flex flex-col justify-between gap-2.5 h-full">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-6 h-6 rounded-lg bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-400 flex items-center justify-center shrink-0">
            <Layers className="w-3.5 h-3.5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-xs sm:text-[13px] font-bold text-slate-900 dark:text-slate-100 truncate">
              Phân bổ phản xạ Flashcard
            </h2>
            <p className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
              Thống kê {completedSessions} phiên hoàn thành
            </p>
          </div>
        </div>
        <Link
          href="/statistics"
          className="text-[11px] font-bold text-[#5B8267] hover:text-[#4a6b54] dark:text-emerald-400 dark:hover:text-emerald-300 inline-flex items-center gap-0.5 shrink-0 transition-colors"
          title="Xem chi tiết trên Trang thống kê"
        >
          <span>Chi tiết</span>
          <ArrowUpRight className="w-3 h-3" />
        </Link>
      </div>

      {/* Donut Chart & Legend */}
      <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-3 pt-0.5">
        {/* Donut Chart with center count */}
        <div className="sm:col-span-5 relative h-[100px] flex items-center justify-center">
          <ChartContainer config={ratingChartConfig} className="h-full w-full">
            <PieChart>
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    hideLabel
                    valueFormatter={(val) => `${val} thẻ`}
                  />
                }
              />
              <Pie
                data={donutData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={30}
                outerRadius={46}
                paddingAngle={3}
                strokeWidth={0}
              >
                {donutData.map((entry) => (
                  <Cell key={entry.key} fill={entry.fill} />
                ))}
              </Pie>
            </PieChart>
          </ChartContainer>
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="text-sm sm:text-base font-black tabular-nums text-slate-900 dark:text-white leading-none">
              {totalReviewedCards}
            </span>
            <span className="text-[9px] font-semibold text-slate-400 mt-0.5">
              lượt thẻ
            </span>
          </div>
        </div>

        {/* Legend */}
        <div className="sm:col-span-7 space-y-1.5">
          {donutData.map((item) => {
            const pct = Math.round((item.value / safeTotal) * 100);
            return (
              <div
                key={item.key}
                className="flex items-center justify-between gap-1.5 text-[11px]"
              >
                <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300 font-medium">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: item.fill }}
                  />
                  <span>{item.name}</span>
                </span>
                <span className="tabular-nums font-bold text-slate-800 dark:text-slate-100">
                  {item.value}{" "}
                  <span className="font-normal text-slate-400">({pct}%)</span>
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
