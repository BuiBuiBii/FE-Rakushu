"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, RefreshCw } from "lucide-react";
import toast from "react-hot-toast";
import {
  AnalyticsPeriodDays,
  LearnerAnalyticsBundle,
} from "@/types/learner-analytics";
import { learnerAnalyticsService } from "@/services/learner-analytics.service";
import { TooltipProvider } from "@/components/ui/tooltip";
import { LearnerDashboardHeader } from "./learner-dashboard-header";
import { LearnerDashboardSkeleton } from "./learner-dashboard-skeleton";
import { KnowledgeCoverageCard } from "./knowledge-coverage-card";
import { KnowledgeItemsShowcaseCard } from "./knowledge-items-showcase-card";
import { VideoLearningSummaryCard } from "./VideoLearningSummaryCard";
import { QuizDiagnosticsCard } from "./quiz-diagnostics-card";
import { ShadowingProgressCard } from "./shadowing-progress-card";
import { KnowledgeUnitType } from "@/types/learner-analytics";

export function LearnerDashboardClient() {
  const [periodDays, setPeriodDays] = useState<AnalyticsPeriodDays>(30);
  const [data, setData] = useState<LearnerAnalyticsBundle | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const requestSeqRef = useRef<number>(0);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Interactive filtering state between KnowledgeCoverageCard and KnowledgeItemsShowcaseCard
  const [selectedLevel, setSelectedLevel] = useState<string | "ALL">("ALL");
  const [selectedType, setSelectedType] = useState<KnowledgeUnitType | "ALL">("ALL");
  const [selectedMastery, setSelectedMastery] = useState<"ALL" | "MASTERED" | "LEARNING">("ALL");

  const handleResetKnowledgeFilters = useCallback(() => {
    setSelectedLevel("ALL");
    setSelectedType("ALL");
    setSelectedMastery("ALL");
  }, []);

  const loadAnalytics = useCallback(
    async (
      days: AnalyticsPeriodDays,
      isInitialLoad = false,
      showToast = false
    ) => {
      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;
      const seq = ++requestSeqRef.current;
      if (isInitialLoad) {
        setIsLoading(true);
      } else {
        setIsRefreshing(true);
      }
      setErrorMessage(null);

      try {
        const result = await learnerAnalyticsService.getLearnerDashboardBundle(
          {
            days,
            forecastDays: 14,
            timeZone:
              typeof Intl !== "undefined"
                ? Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Ho_Chi_Minh"
                : "Asia/Ho_Chi_Minh",
          },
          controller.signal
        );
        if (seq !== requestSeqRef.current) return;
        setData(result);
        if (showToast) {
          toast.success("Đã làm mới dữ liệu thống kê học tập.");
        }
      } catch (err: any) {
        if (err?.name === "CanceledError" || err?.code === "ERR_CANCELED") {
          return;
        }
        if (seq !== requestSeqRef.current) return;
        console.error("Failed to fetch learner analytics dashboard:", err);
        setErrorMessage(
          "Không tải được dữ liệu thống kê học tập. Vui lòng kiểm tra kết nối và thử lại."
        );
      } finally {
        if (seq === requestSeqRef.current) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    loadAnalytics(periodDays, data === null);
    return () => {
      abortControllerRef.current?.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [periodDays]);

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
            onClick={() => loadAnalytics(periodDays, true)}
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
              onClick={() => loadAnalytics(periodDays, false)}
              className="px-3 py-1 rounded-lg bg-white dark:bg-[#151f28] border border-rose-200 dark:border-rose-800 font-bold text-rose-700 dark:text-rose-300 hover:bg-rose-100/50 transition-colors shrink-0"
            >
              Thử lại
            </button>
          </div>
        )}

        {/* Header */}
        <LearnerDashboardHeader
          periodDays={periodDays}
          onPeriodChange={setPeriodDays}
          isRefreshing={isRefreshing}
          onRefresh={() => loadAnalytics(periodDays, false, true)}
        />

        {/* Main Content Grid (dim gently while period switch reloads) */}
        <div
          className={`space-y-5 transition-opacity duration-200 ${
            isRefreshing ? "opacity-65 pointer-events-none" : "opacity-100"
          }`}
        >
          {/* Row 1 (Main Concept): Học tập qua Video — Chủ đề & Thể loại Video — Top video lưu nhiều từ nhất */}
          <div className="w-full">
            <VideoLearningSummaryCard data={data.dashboard.videoLearningSummary} />
          </div>

          {/* Row 2: Độ phủ kiến thức (Trái 60%) + Chi tiết đơn vị kiến thức (Phải 40%) */}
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

          {/* Row 3: Hiệu suất Quiz theo 7 dạng câu hỏi (Toàn chiều rộng: Trái Biểu đồ + Phải Dữ liệu chứng minh) */}
          <QuizDiagnosticsCard
            quizSummary={data.dashboard.practicePerformance.quizSummary}
            byQuestionType={data.dashboard.practicePerformance.byQuestionType}
            bestPerformingSkill={data.dashboard.bestPerformingSkill}
            periodDays={periodDays}
          />

          {/* Row 4: Tiến độ Shadowing (Toàn chiều rộng) */}
          <ShadowingProgressCard
            shadowing={data.dashboard.shadowingProgress}
            assessmentCompletionRate={data.dashboard.assessmentCompletionRate}
            periodDays={periodDays}
          />
        </div>
      </div>
    </TooltipProvider>
  );
}
