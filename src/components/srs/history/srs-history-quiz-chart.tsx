"use client";

import React, { useEffect, useMemo, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { Cell, Pie, PieChart } from "recharts";
import {
  ChartConfig,
  ChartContainer,
} from "@/components/ui/chart";
import { srsApi } from "@/api/srs.api";
import { learnerAnalyticsService } from "@/services/learner-analytics.service";
import type { QuizAttemptSummaryDto } from "@/types/srs-api";

const quizChartConfig: ChartConfig = {
  Correct: { label: "Đúng (Correct)", color: "#5B8267" },
  Incorrect: { label: "Sai (Incorrect)", color: "#E11D48" },
  Unanswered: { label: "Chưa làm", color: "#94A3B8" },
};

interface QuizAggregateStats {
  completedAttempts: number;
  totalQuestions: number;
  totalAnswered: number;
  totalCorrect: number;
  totalIncorrect: number;
  totalUnanswered: number;
  averageScore: number;
}

interface SrsHistoryQuizChartProps {
  /** Tuỳ chọn truyền danh sách bài làm từ component cha nếu có */
  attempts?: QuizAttemptSummaryDto[];
}

export function SrsHistoryQuizChart({ attempts: propAttempts }: SrsHistoryQuizChartProps = {}) {
  const [stats, setStats] = useState<QuizAggregateStats>({
    completedAttempts: 0,
    totalQuestions: 0,
    totalAnswered: 0,
    totalCorrect: 0,
    totalIncorrect: 0,
    totalUnanswered: 0,
    averageScore: 0,
  });
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    let isCancelled = false;

    function computeStats(items: Array<{
      status?: string | null;
      score?: number | null;
      totalItems?: number;
      answeredItems?: number;
      correctItems?: number | null;
    }>) {
      let completedCount = 0;
      let totalQ = 0;
      let totalC = 0;
      let totalA = 0;
      let scoreSum = 0;
      let scoreCount = 0;

      for (const item of items) {
        const isFinished =
          item.status === "Completed" ||
          item.status === "Expired" ||
          typeof item.score === "number" ||
          typeof item.correctItems === "number";

        if (!isFinished) continue;

        completedCount += 1;
        const total = item.totalItems || 0;
        const answered = item.answeredItems || 0;
        const correct =
          typeof item.correctItems === "number"
            ? item.correctItems
            : Math.round(((item.score ?? 0) / 100) * total);

        totalQ += total;
        totalA += Math.min(answered, total);
        totalC += Math.min(correct, total);

        if (typeof item.score === "number" && !isNaN(item.score)) {
          scoreSum += item.score;
          scoreCount += 1;
        } else if (total > 0) {
          scoreSum += Math.round((correct / total) * 100);
          scoreCount += 1;
        }
      }

      const incorrect = Math.max(0, totalA - totalC);
      const unanswered = Math.max(0, totalQ - totalA);
      const avgScore =
        scoreCount > 0
          ? Math.round(scoreSum / scoreCount)
          : totalQ > 0
          ? Math.round((totalC / totalQ) * 100)
          : 0;

      if (!isCancelled) {
        setStats({
          completedAttempts: completedCount,
          totalQuestions: totalQ,
          totalAnswered: totalA,
          totalCorrect: totalC,
          totalIncorrect: incorrect,
          totalUnanswered: unanswered,
          averageScore: avgScore,
        });
        setIsLoading(false);
      }
    }

    async function loadData() {
      try {
        // 1. Thử gọi API lấy danh sách bài quiz gần nhất (tối đa 50 bài)
        const res = await srsApi.getAttempts({ pageSize: 50 });
        const rawItems = res?.items ?? [];

        if (!isCancelled && rawItems.length > 0) {
          computeStats(rawItems);
          return;
        }

        // 2. Dự phòng lấy từ Learner Dashboard Bundle
        const bundle = await learnerAnalyticsService.getLearnerDashboardBundle({
          days: 30,
        });

        if (isCancelled) return;

        if (bundle?.recentQuizAttempts && bundle.recentQuizAttempts.length > 0) {
          computeStats(bundle.recentQuizAttempts);
          return;
        }

        const quizSummary = bundle?.dashboard?.practicePerformance?.quizSummary;
        if (quizSummary && quizSummary.totalCompletedAttempts > 0) {
          const avg = Math.round(quizSummary.averageScore || 0);
          const estimatedQuestions = quizSummary.totalCompletedAttempts * 10;
          setStats({
            completedAttempts: quizSummary.totalCompletedAttempts,
            totalQuestions: estimatedQuestions,
            totalAnswered: estimatedQuestions,
            totalCorrect: Math.round((estimatedQuestions * avg) / 100),
            totalIncorrect: Math.round((estimatedQuestions * (100 - avg)) / 100),
            totalUnanswered: 0,
            averageScore: avg,
          });
        }
      } catch (err) {
        console.warn("Không thể tải thống kê phân bổ kết quả Quiz:", err);
      } finally {
        if (!isCancelled) setIsLoading(false);
      }
    }

    if (propAttempts && propAttempts.length > 0) {
      computeStats(propAttempts);
    } else {
      void loadData();
    }

    return () => {
      isCancelled = true;
    };
  }, [propAttempts]);

  const donutData = useMemo(() => {
    const list = [
      {
        key: "Correct",
        name: "Đúng (Correct)",
        value: stats.totalCorrect,
        fill: "#5B8267",
      },
      {
        key: "Incorrect",
        name: "Sai (Incorrect)",
        value: stats.totalIncorrect,
        fill: "#E11D48",
      },
    ];

    if (stats.totalUnanswered > 0) {
      list.push({
        key: "Unanswered",
        name: "Chưa làm",
        value: stats.totalUnanswered,
        fill: "#94A3B8",
      });
    }

    return list;
  }, [stats]);

  const totalQuestions = stats.totalQuestions;
  const safeTotal = Math.max(totalQuestions, 1);
  const displayTotalQuestions =
    stats.totalQuestions > 0
      ? stats.totalQuestions
      : stats.totalAnswered > 0
      ? stats.totalAnswered
      : stats.completedAttempts;

  // Hiển thị vòng tròn mờ nhẹ nếu chưa có câu hỏi nào để tránh pie chart rỗng hoàn toàn
  const chartData = useMemo(() => {
    if (totalQuestions > 0) return donutData;
    return [{ key: "Empty", name: "Chưa có dữ liệu", value: 1, fill: "rgba(148, 163, 184, 0.25)" }];
  }, [donutData, totalQuestions]);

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
            <CheckCircle2 className="w-3.5 h-3.5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-xs sm:text-[13px] font-bold text-slate-900 dark:text-slate-100 truncate">
              Phân bổ kết quả Quiz
            </h2>
            <p className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
              {displayTotalQuestions > 0
                ? `Thống kê ${displayTotalQuestions} câu đã làm`
                : "Chưa có câu hỏi nào"}
            </p>
          </div>
        </div>
      </div>

      {/* Donut Chart & Legend */}
      <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-3 pt-0.5">
        {/* Donut Chart with center total questions */}
        <div className="sm:col-span-5 relative h-[100px] flex items-center justify-center">
          <ChartContainer config={quizChartConfig} className="h-full w-full pointer-events-none">
            <PieChart>
              <Pie
                data={chartData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={30}
                outerRadius={46}
                paddingAngle={totalQuestions > 0 ? 3 : 0}
                strokeWidth={0}
              >
                {chartData.map((entry) => (
                  <Cell key={entry.key} fill={entry.fill} />
                ))}
              </Pie>
            </PieChart>
          </ChartContainer>
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="text-sm sm:text-base font-black tabular-nums text-slate-900 dark:text-white leading-none">
              {displayTotalQuestions}
            </span>
            <span className="text-[9px] font-semibold text-slate-400 mt-0.5">
              câu đã làm
            </span>
          </div>
        </div>

        {/* Legend */}
        <div className="sm:col-span-7 space-y-1.5">
          {donutData.map((item) => {
            const pct =
              totalQuestions > 0
                ? Math.round((item.value / safeTotal) * 100)
                : 0;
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
