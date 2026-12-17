"use client";

import React, { Suspense, useEffect, useState, useCallback, useRef } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import {
  Mic,
  ArrowLeft,
  AlertCircle,
  RefreshCw,
  Sparkles,
  ArrowRight,
  Headphones,
} from "lucide-react";
import {
  ShadowingAnalyticsDetailResponse,
  ShadowingAnalyticsPeriod,
} from "@/types/shadowing-analytics";
import { shadowingAnalyticsService } from "@/services/shadowing-analytics.service";
import {
  ShadowingKpiStrip,
  ShadowingScoreTrendChart,
  ShadowingHistoryTable,
} from "@/components/analytics/shadowing";
import { cn } from "@/lib/utils";

function ShadowingAnalyticsContent() {
  const searchParams = useSearchParams();
  const rawPeriod = searchParams.get("period");
  const initialPeriod: ShadowingAnalyticsPeriod =
    rawPeriod === "7d" || rawPeriod === "30d" || rawPeriod === "90d" || rawPeriod === "all"
      ? rawPeriod
      : "30d";

  const [period, setPeriod] = useState<ShadowingAnalyticsPeriod>(initialPeriod);
  const [data, setData] = useState<ShadowingAnalyticsDetailResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestSeqRef = useRef<number>(0);
  const abortControllerRef = useRef<AbortController | null>(null);

  const fetchAnalytics = useCallback(
    async (
      selectedPeriod: ShadowingAnalyticsPeriod,
      isInitial = false,
      showToast = false
    ) => {
      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;
      const seq = ++requestSeqRef.current;
      if (isInitial) {
        setIsLoading(true);
      } else {
        setIsRefreshing(true);
      }
      setError(null);

      try {
        const response = await shadowingAnalyticsService.getShadowingAnalytics({
          period: selectedPeriod,
          signal: controller.signal,
        });
        if (seq !== requestSeqRef.current) return;
        setData(response);
        if (showToast) {
          toast.success("Đã làm mới dữ liệu thống kê Shadowing.");
        }
      } catch (err: any) {
        if (err?.name === "CanceledError" || err?.code === "ERR_CANCELED") {
          return;
        }
        if (seq !== requestSeqRef.current) return;
        console.error("Failed to load shadowing analytics:", err);
        setError("Không tải được dữ liệu thống kê Shadowing. Vui lòng thử lại sau.");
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
    fetchAnalytics(period, !data);
    return () => {
      abortControllerRef.current?.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [period]);

  const handlePeriodChange = (newPeriod: ShadowingAnalyticsPeriod) => {
    setPeriod(newPeriod);
  };

  // 1. LOADING STATE (SKELETON)
  if (isLoading && !data) {
    return (
      <div className="w-full space-y-5 pb-12 pt-1 text-slate-900 dark:text-slate-100 animate-pulse">
        {/* Header Skeleton */}
        <div className="space-y-2">
          <div className="h-4 w-32 bg-slate-200 dark:bg-slate-800 rounded-md" />
          <div className="h-7 w-72 bg-slate-200 dark:bg-slate-800 rounded-xl" />
          <div className="h-4 w-96 max-w-full bg-slate-200 dark:bg-slate-800 rounded-md" />
        </div>

        {/* 4 Stat Cards Skeleton */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-28 rounded-xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-4 space-y-2.5 shadow-xs"
            >
              <div className="h-3.5 w-28 bg-slate-200 dark:bg-slate-800 rounded-md" />
              <div className="h-6 w-20 bg-slate-200 dark:bg-slate-800 rounded-md" />
              <div className="h-3 w-36 bg-slate-200 dark:bg-slate-800 rounded-md" />
            </div>
          ))}
        </div>

        {/* Charts Skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 h-80 rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-5 space-y-4 shadow-xs">
            <div className="h-5 w-48 bg-slate-200 dark:bg-slate-800 rounded-md" />
            <div className="h-56 w-full bg-slate-100 dark:bg-slate-800/60 rounded-xl" />
          </div>
          <div className="lg:col-span-4 h-80 rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-5 space-y-4 shadow-xs">
            <div className="h-5 w-36 bg-slate-200 dark:bg-slate-800 rounded-md" />
            <div className="h-56 w-full bg-slate-100 dark:bg-slate-800/60 rounded-xl" />
          </div>
        </div>

        {/* Table Skeleton */}
        <div className="h-96 rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-5 space-y-4 shadow-xs">
          <div className="h-5 w-56 bg-slate-200 dark:bg-slate-800 rounded-md" />
          <div className="h-64 w-full bg-slate-100 dark:bg-slate-800/60 rounded-xl" />
        </div>
      </div>
    );
  }

  // 2. ERROR STATE
  if (error && !data) {
    return (
      <div className="w-full space-y-5 pb-12 pt-1 flex items-center justify-center min-h-[400px]">
        <div className="max-w-md w-full rounded-2xl bg-white dark:bg-[#111923] border border-rose-500/40 p-6 sm:p-8 text-center space-y-4 shadow-lg">
          <div className="w-12 h-12 rounded-full bg-rose-500/15 text-rose-500 dark:text-rose-400 flex items-center justify-center mx-auto border border-rose-500/30">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Không thể tải dữ liệu Shadowing</h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">{error}</p>
          <div className="pt-2 flex items-center justify-center gap-3">
            <Link
              href="/statistics"
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-700 transition-colors min-h-[40px] flex items-center"
            >
              Về Thống kê
            </Link>
            <button
              type="button"
              onClick={() => fetchAnalytics(period, true)}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#5B8267] hover:bg-[#4d6f57] text-white transition-all shadow-sm flex items-center gap-2 cursor-pointer min-h-[40px]"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Thử lại</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 3. EMPTY STATE (When totalAttempts === 0)
  const isZeroData = !data || data.totalAttempts === 0;

  return (
    <div className="w-full space-y-5 pb-12 pt-1 text-slate-900 dark:text-slate-100">
      {/* KHỐI 1: HEADER & CÁC THẺ CHỈ SỐ TỔNG KẾT */}
      {data && (
        <ShadowingKpiStrip
          data={data}
          onRefresh={() => fetchAnalytics(period, false, true)}
          isRefreshing={isRefreshing}
        />
      )}

      {error && (
        <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200/80 dark:border-rose-900/60 px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-rose-700 dark:text-rose-300">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => fetchAnalytics(period, false)}
            className="font-bold underline hover:no-underline cursor-pointer shrink-0"
          >
            Thử lại
          </button>
        </div>
      )}

      {/* EMPTY STATE VIEW */}
      {isZeroData ? (
        <div className="rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-8 sm:p-12 text-center flex flex-col items-center justify-center space-y-4 shadow-xs">
          <div className="inline-flex items-center bg-slate-100 dark:bg-[#0b1017] p-1 rounded-xl border border-slate-200 dark:border-slate-800">
            {(
              [
                { value: "7d", label: "7 ngày qua" },
                { value: "30d", label: "30 ngày qua" },
                { value: "90d", label: "90 ngày qua" },
                { value: "all", label: "Tất cả" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => handlePeriodChange(opt.value)}
                className={cn(
                  "px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer",
                  period === opt.value
                    ? "bg-[#5B8267] text-white shadow-xs"
                    : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <div className="w-16 h-16 rounded-2xl bg-[#5B8267]/15 border border-[#5B8267]/30 text-[#5B8267] dark:text-[#7ca889] flex items-center justify-center">
            <Headphones className="w-8 h-8" />
          </div>

          <div className="space-y-1.5 max-w-md">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              Chưa có dữ liệu bài tập Shadowing
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
              Bạn chưa hoàn thành bài luyện nói nào. Hãy tham gia phòng luyện tập để thu âm, cải thiện phản xạ và so khớp cao độ Pitch Accent với người bản xứ!
            </p>
          </div>

          <div className="pt-3">
            <Link
              href="/shadowing"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs bg-[#5B8267] hover:bg-[#4d6f57] text-white shadow-md transition-all hover:scale-[1.02] cursor-pointer min-h-[44px]"
            >
              <Mic className="w-4 h-4" />
              <span>Khám phá các bài Shadowing ngay</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      ) : (
        <div
          className={cn(
            "space-y-5 transition-opacity duration-200",
            isRefreshing && "opacity-60 pointer-events-none"
          )}
        >
          {/* KHỐI 2: KHU VỰC BIỂU ĐỒ TIẾN BỘ ĐIỂM SỐ */}
          <ShadowingScoreTrendChart
            scoreTrend={data.scoreTrend}
            history={data.history}
            gradeDistribution={data.gradeDistribution}
            selectedPeriod={period}
            onPeriodChange={handlePeriodChange}
          />

          {/* KHỐI 3: BẢNG LỊCH SỬ TẤT CẢ CÁC BÀI ĐÃ LUYỆN TẬP */}
          <ShadowingHistoryTable history={data.history} />
        </div>
      )}
    </div>
  );
}

export default function ShadowingAnalyticsPage() {
  return (
    <Suspense
      fallback={
        <div className="w-full py-20 flex items-center justify-center">
          <div className="w-7 h-7 rounded-full border-2 border-[#5B8267] border-t-transparent animate-spin" />
        </div>
      }
    >
      <ShadowingAnalyticsContent />
    </Suspense>
  );
}
