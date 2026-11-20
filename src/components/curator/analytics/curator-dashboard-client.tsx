"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AlertCircle, RefreshCw } from "lucide-react";
import {
  CuratorDashboardBundleDto,
  CuratorPeriodDays,
} from "@/types/curator-analytics";
import {
  curatorAnalyticsService,
  USE_MOCK_DATA,
} from "@/services/curator-analytics.service";
import { TooltipProvider } from "@/components/ui/tooltip";
import { CuratorHeader } from "./curator-header";
import { CuratorWorkloadStrip } from "./curator-workload-strip";
import { CuratorQuestionBankCard } from "./curator-question-bank-card";
import { CuratorReportsCard } from "./curator-reports-card";
import { CuratorShadowingCard } from "./curator-shadowing-card";
import { CuratorUrgentTasks } from "./curator-urgent-tasks";
import { CuratorDashboardSkeleton } from "./curator-dashboard-skeleton";

export function CuratorDashboardClient() {
  const [periodDays, setPeriodDays] = useState<CuratorPeriodDays>(30);
  const [data, setData] = useState<CuratorDashboardBundleDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadData = useCallback(
    async (days: CuratorPeriodDays, isInitialLoad = false) => {
      if (isInitialLoad) {
        setIsLoading(true);
      } else {
        setIsRefreshing(true);
      }
      setErrorMessage(null);

      try {
        const bundle = await curatorAnalyticsService.getCuratorAnalytics(days);
        setData(bundle);
      } catch (err) {
        console.error("Failed to load Curator Analytics:", err);
        setErrorMessage("Không thể nạp dữ liệu điều hành kiểm định. Vui lòng kiểm tra lại kết nối.");
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    []
  );

  useEffect(() => {
    loadData(periodDays, data === null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [periodDays]);

  if (isLoading && !data) {
    return <CuratorDashboardSkeleton />;
  }

  if (errorMessage && !data) {
    return (
      <div className="w-full py-16 flex flex-col items-center justify-center text-center px-4">
        <div className="max-w-md w-full rounded-2xl bg-white dark:bg-[#151f28] border border-rose-200/80 dark:border-rose-900/60 p-6 space-y-3">
          <div className="w-11 h-11 rounded-full bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
            <AlertCircle className="w-5 h-5" />
          </div>
          <h2 className="text-base font-bold text-[#2D3436] dark:text-slate-100">
            Lỗi nạp dữ liệu điều hành
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            {errorMessage}
          </p>
          <button
            type="button"
            onClick={() => loadData(periodDays, true)}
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
      <div className="w-full max-w-[1440px] mx-auto space-y-5 pb-12 pt-1">
        {/* Inline Refresh Error Banner (if stale data exists) */}
        {errorMessage && (
          <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200/80 dark:border-rose-900/60 px-4 py-3 flex items-center justify-between gap-3 text-xs text-rose-700 dark:text-rose-300">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => loadData(periodDays, false)}
              className="px-3 py-1 rounded-lg bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-800 font-bold text-rose-700 dark:text-rose-300 hover:bg-rose-100/50 transition-colors shrink-0"
            >
              Thử lại
            </button>
          </div>
        )}

        {/* Header */}
        <CuratorHeader
          periodDays={periodDays}
          onPeriodChange={setPeriodDays}
          isRefreshing={isRefreshing}
          onRefresh={() => loadData(periodDays, false)}
          isMockMode={USE_MOCK_DATA}
        />

        {/* Content Container (dim gently when refreshing) */}
        <div
          className={`space-y-5 transition-opacity duration-200 ${
            isRefreshing ? "opacity-65 pointer-events-none" : "opacity-100"
          }`}
        >
          {/* Row 1: Actionable Workload Strip (3 x 4 col) */}
          <CuratorWorkloadStrip workload={data.workload} />

          {/* Row 2: Reports Analytics (6 col) + Shadowing Calibration (6 col) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <div className="lg:col-span-6 flex flex-col">
              <CuratorReportsCard analytics={data.reportsAnalytics} />
            </div>
            <div className="lg:col-span-6 flex flex-col">
              <CuratorShadowingCard analytics={data.shadowingAnalytics} />
            </div>
          </div>

          {/* Row 3: SRS Question Bank (4 col) + Urgent Tasks (8 col) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <div className="lg:col-span-4 flex flex-col">
              <CuratorQuestionBankCard analytics={data.questionBankAnalytics} />
            </div>
            <div className="lg:col-span-8 flex flex-col">
              <CuratorUrgentTasks
                tasks={data.urgentTasks.filter((t) => t.type !== "oov")}
              />
            </div>
          </div>
        </div>
      </div>
    </TooltipProvider>
  );
}
