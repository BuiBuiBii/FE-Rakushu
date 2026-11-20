"use client";

import React from "react";
import Link from "next/link";
import { ArrowUpRight, HelpCircle, Film, Volume2 } from "lucide-react";
import { PolarAngleAxis, RadialBar, RadialBarChart } from "recharts";
import { CuratorQuestionBankAnalyticsDto } from "@/types/curator-analytics";
import { ChartConfig, ChartContainer } from "@/components/ui/chart";

interface CuratorQuestionBankCardProps {
  analytics: CuratorQuestionBankAnalyticsDto;
}

const coverageChartConfig: ChartConfig = {
  coverage: {
    label: "Độ phủ đề thi",
    color: "#5B8267",
  },
};

export function CuratorQuestionBankCard({ analytics }: CuratorQuestionBankCardProps) {
  const {
    totalActiveMeanings,
    meaningsWithQuestions,
    coverageRate,
    totalQuestions,
    publishedQuestions,
    draftQuestions,
    byQuestionType,
  } = analytics;

  const coverageData = [
    { name: "coverage", value: Math.min(100, Math.max(0, coverageRate)) },
  ];

  return (
    <section className="rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 flex flex-col justify-between gap-5 h-full">
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[#2D3436] dark:text-slate-100">
              Độ phủ Ngân hàng Câu hỏi SRS
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Tỷ lệ từ vựng người học đang học đã có câu hỏi trắc nghiệm / điền từ
            </p>
          </div>
          <Link
            href="/curator/question-bank"
            className="text-xs font-semibold text-[#2E90D9] hover:text-[#1d7bc0] inline-flex items-center gap-0.5 shrink-0"
          >
            <span>Soạn đề</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Coverage Radial Gauge & Metrics */}
        <div className="rounded-xl bg-[#F8FAFC] dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800 p-3.5 flex items-center justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
              Độ phủ đề thi hệ thống
            </span>
            <div className="flex items-baseline gap-1.5 tabular-nums">
              <span className="text-2xl font-extrabold text-[#5B8267] dark:text-emerald-400">
                {coverageRate.toFixed(1)}%
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
              <span className="font-bold text-slate-700 dark:text-slate-200">
                {meaningsWithQuestions}
              </span>{" "}
              / {totalActiveMeanings} từ vựng đã có đề
            </p>
          </div>

          <div className="relative w-[76px] h-[76px] shrink-0">
            <ChartContainer config={coverageChartConfig} className="w-full h-full">
              <RadialBarChart
                data={coverageData}
                startAngle={90}
                endAngle={-270}
                innerRadius={28}
                outerRadius={36}
                barSize={7}
              >
                <PolarAngleAxis
                  type="number"
                  domain={[0, 100]}
                  angleAxisId={0}
                  tick={false}
                />
                <RadialBar
                  background={{ fill: "rgba(148, 163, 184, 0.2)" }}
                  dataKey="value"
                  cornerRadius={6}
                  fill="#5B8267"
                />
              </RadialBarChart>
            </ChartContainer>
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <span className="text-xs font-extrabold tabular-nums text-[#2D3436] dark:text-slate-100">
                {Math.round(coverageRate)}%
              </span>
            </div>
          </div>
        </div>

        {/* Questions Status Strip */}
        <div className="flex items-center justify-between text-xs px-1 tabular-nums">
          <span className="text-slate-500 dark:text-slate-400">
            Tổng: <strong className="text-slate-800 dark:text-slate-200">{totalQuestions} câu hỏi</strong>
          </span>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 text-[#5B8267] dark:text-emerald-400 font-semibold text-[11px]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#5B8267]" />
              {publishedQuestions} xuất bản
            </span>
            <span className="inline-flex items-center gap-1 text-[#E8A33D] dark:text-amber-400 font-semibold text-[11px]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#E8A33D]" />
              {draftQuestions} nháp
            </span>
          </div>
        </div>

        {/* List of 7 Question Types */}
        <div className="space-y-1.5 pt-1 border-t border-slate-100 dark:border-slate-800/90">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 block mb-1">
            Phân bổ 7 dạng câu hỏi chuẩn
          </span>

          <div className="space-y-1.5 max-h-[190px] overflow-y-auto pr-1">
            {byQuestionType.map((item) => (
              <div
                key={item.typeCode}
                className="flex items-center justify-between gap-2 p-1.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/50 text-xs transition-colors"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-semibold text-slate-700 dark:text-slate-200 truncate">
                    {item.typeName}
                  </span>
                  {item.mediaEnrichedCount > 0 && (
                    <span
                      title={`${item.mediaEnrichedCount} câu kèm đa phương tiện`}
                      className="inline-flex items-center gap-0.5 px-1 py-0.2 rounded text-[10px] font-bold bg-sky-50 dark:bg-sky-950/60 text-[#2E90D9] dark:text-sky-300 border border-sky-200/60 dark:border-sky-800/60 shrink-0"
                    >
                      <Film className="w-2.5 h-2.5" />
                      {item.mediaEnrichedCount}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0 tabular-nums">
                  <span className="font-bold text-[#2D3436] dark:text-white">
                    {item.questionCount}
                  </span>
                  <span className="text-[11px] text-slate-400 w-8 text-right">
                    {item.shareRate}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="pt-2 border-t border-slate-100 dark:border-slate-800/90 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
        <span>Từ vựng thiếu đề sẽ tự động bị bỏ qua (Skipped) khi sinh Quiz</span>
      </div>
    </section>
  );
}
