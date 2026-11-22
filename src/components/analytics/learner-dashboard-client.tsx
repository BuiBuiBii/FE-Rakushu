"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AlertCircle, RefreshCw } from "lucide-react";
import {
  AnalyticsPeriodDays,
  LearnerAnalyticsBundle,
} from "@/types/learner-analytics";
import {
  learnerAnalyticsService,
  USE_MOCK_DATA,
} from "@/services/learner-analytics.service";
import { TooltipProvider } from "@/components/ui/tooltip";
import { LearnerDashboardHeader } from "./learner-dashboard-header";
import { LearnerDashboardSkeleton } from "./learner-dashboard-skeleton";
import { SrsTopDueWordsCard } from "./srs-top-due-words-card";
import { SrsWorkloadCard } from "./srs-workload-card";
import { KnowledgeCoverageCard } from "./knowledge-coverage-card";
import { KnowledgeItemsShowcaseCard } from "./knowledge-items-showcase-card";
import { VideoLearningSummaryCard } from "./VideoLearningSummaryCard";
import { QuizDiagnosticsCard } from "./quiz-diagnostics-card";
import { ShadowingProgressCard } from "./shadowing-progress-card";
import { KnowledgeUnitType } from "@/types/learner-analytics";

export function LearnerDashboardClient() {
  const [periodDays, setPeriodDays] = useState<AnalyticsPeriodDays>(30);
  const [emptyShadowingPreview, setEmptyShadowingPreview] = useState(false);
  const [data, setData] = useState<LearnerAnalyticsBundle | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Interactive filtering state between KnowledgeCoverageCard and KnowledgeItemsShowcaseCard
  const [selectedLevel, setSelectedLevel] = useState<string | "ALL">("ALL");
  const [selectedType, setSelectedType] = useState<KnowledgeUnitType | "ALL">("ALL");
  const [selectedMastery, setSelectedMastery] = useState<"ALL" | "MASTERED" | "LEARNING">("ALL");

  // Interactive selected day on SRS 14-day forecast chart (0 = Today, 1 = Tomorrow, ...)
  const [selectedForecastIndex, setSelectedForecastIndex] = useState<number>(0);

  const handleToggleForecastIndex = useCallback((index: number) => {
    setSelectedForecastIndex((prev) => (prev === index ? 0 : index));
  }, []);

  const handleResetKnowledgeFilters = useCallback(() => {
    setSelectedLevel("ALL");
    setSelectedType("ALL");
    setSelectedMastery("ALL");
  }, []);

  const loadAnalytics = useCallback(
    async (
      days: AnalyticsPeriodDays,
      emptyShadowing: boolean,
      isInitialLoad = false
    ) => {
      if (isInitialLoad) {
        setIsLoading(true);
      } else {
        setIsRefreshing(true);
      }
      setErrorMessage(null);

      try {
        const result = await learnerAnalyticsService.getLearnerDashboardBundle({
          days,
          forecastDays: 14,
          timeZone: "Asia/Ho_Chi_Minh",
          emptyShadowing,
        });
        setData(result);
      } catch (err) {
        console.error("Failed to fetch learner analytics dashboard:", err);
        setErrorMessage(
          "Không thể tải dữ liệu thống kê học tập. Vui lòng kiểm tra kết nối và thử lại."
        );
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    []
  );

  useEffect(() => {
    loadAnalytics(periodDays, emptyShadowingPreview, data === null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [periodDays, emptyShadowingPreview]);

  if (isLoading && !data) {
    return <LearnerDashboardSkeleton />;
  }

  if (errorMessage && !data) {
    return (
      <div className="w-full py-16 flex flex-col items-center justify-center text-center px-4">
        <div className="max-w-md w-full rounded-2xl bg-white dark:bg-[#111923] border border-rose-200/80 dark:border-rose-900/60 p-6 space-y-3">
          <div className="w-11 h-11 rounded-full bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
            <AlertCircle className="w-5 h-5" />
          </div>
          <h2 className="text-base font-bold text-[#2D3436] dark:text-slate-100">
            Không thể tải thống kê học tập
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            {errorMessage}
          </p>
          <button
            type="button"
            onClick={() => loadAnalytics(periodDays, emptyShadowingPreview, true)}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-xl bg-[#5B8267] hover:bg-[#476852] text-white text-xs font-bold transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Thử lại</span>
          </button>
        </div>
      </div>
    );
  }

  if (!data) return null;

  return (
    <TooltipProvider delayDuration={150}>
      <div className="w-full space-y-5 pb-12 pt-1">
        {/* Inline Refresh Error Banner (if stale data exists) */}
        {errorMessage && (
          <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200/80 dark:border-rose-900/60 px-4 py-3 flex items-center justify-between gap-3 text-xs text-rose-700 dark:text-rose-300">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => loadAnalytics(periodDays, emptyShadowingPreview, false)}
              className="px-3 py-1 rounded-lg bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-800 font-bold text-rose-700 dark:text-rose-300 hover:bg-rose-100/50 transition-colors shrink-0"
            >
              Thử lại
            </button>
          </div>
        )}

        {/* Header */}
        <LearnerDashboardHeader
          periodDays={periodDays}
          onPeriodChange={setPeriodDays}
          profile={data.profile}
          isRefreshing={isRefreshing}
          onRefresh={() => loadAnalytics(periodDays, emptyShadowingPreview, false)}
        />

        {/* Main Content Grid (dim gently while period switch reloads) */}
        <div
          className={`space-y-5 transition-opacity duration-200 ${
            isRefreshing ? "opacity-65 pointer-events-none" : "opacity-100"
          }`}
        >
          {/* Row 1: Độ phủ kiến thức (Trái 60%) + Chi tiết đơn vị kiến thức (Phải 40%) */}
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-5 items-stretch">
            <div className="lg:col-span-3">
              <KnowledgeCoverageCard
                coverage={data.dashboard.knowledgeCoverage}
                selectedLevel={selectedLevel}
                selectedType={selectedType}
                selectedMastery={selectedMastery}
                onSelectLevel={setSelectedLevel}
                onSelectType={setSelectedType}
                onSelectMastery={setSelectedMastery}
              />
            </div>
            <div className="lg:col-span-2">
              <KnowledgeItemsShowcaseCard
                selectedLevel={selectedLevel}
                selectedType={selectedType}
                selectedMastery={selectedMastery}
                onSelectLevel={setSelectedLevel}
                onSelectType={setSelectedType}
                onSelectMastery={setSelectedMastery}
                onResetFilters={handleResetKnowledgeFilters}
              />
            </div>
          </div>

          {/* Row 2: Hiệu suất Quiz theo 7 dạng câu hỏi (Toàn chiều rộng: Trái Biểu đồ + Phải Dữ liệu chứng minh) */}
          <QuizDiagnosticsCard
            quizSummary={data.dashboard.practicePerformance.quizSummary}
            byQuestionType={data.dashboard.practicePerformance.byQuestionType}
          />

          {/* Row 3: Tiến độ Shadowing (Toàn chiều rộng) */}
          <ShadowingProgressCard
            shadowing={data.dashboard.shadowingProgress}
            showMockToggle={USE_MOCK_DATA}
            isEmptyPreview={emptyShadowingPreview}
            onToggleEmptyPreview={setEmptyShadowingPreview}
          />

          {/* Row 4: Bento Card "Học tập qua Video & Thu hoạch từ vựng" (F1 Video Learning Summary - 12/12 Full Width) */}
          <div className="w-full">
            <VideoLearningSummaryCard />
          </div>

          {/* Row 5: Dự báo & Nhịp độ ôn tập SRS (Trái 70%) + Top từ cần ôn tập (Phải 30%) */}
          <div className="grid grid-cols-1 lg:grid-cols-10 gap-5 items-stretch">
            <div className="lg:col-span-7 flex flex-col">
              <SrsWorkloadCard
                srsAnalytics={data.dashboard.srsAnalytics}
                selectedForecastIndex={selectedForecastIndex}
                onSelectForecastIndex={handleToggleForecastIndex}
              />
            </div>
            <div className="lg:col-span-3 flex flex-col">
              <SrsTopDueWordsCard
                totalDueCount={
                  data.dashboard.srsAnalytics.upcomingDueForecast[selectedForecastIndex]?.dueCount ??
                  data.srsMetrics.totalDueCount
                }
                selectedForecastDate={
                  data.dashboard.srsAnalytics.upcomingDueForecast[selectedForecastIndex]?.date
                }
                selectedForecastIndex={selectedForecastIndex}
              />
            </div>
          </div>
        </div>
      </div>
    </TooltipProvider>
  );
}
