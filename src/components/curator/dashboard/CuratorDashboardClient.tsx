"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { RefreshCw, AlertCircle, Home, ChevronRight } from "lucide-react";
import toast from "react-hot-toast";
import { CuratorDashboardData } from "@/types/curator-dashboard";
import { curatorDashboardService } from "@/services/curator-dashboard.service";
import { CuratorDashboardSkeleton } from "./CuratorDashboardSkeleton";
import { ReportAnalyticsSection } from "./sections/ReportAnalyticsSection";
import { VideoAnalyticsSection } from "./sections/VideoAnalyticsSection";
import { QuizAnalyticsSection } from "./sections/QuizAnalyticsSection";
import { KnowledgeAnalyticsSection } from "./sections/KnowledgeAnalyticsSection";
import { LearnerSubmissionsAnalyticsSection } from "./sections/LearnerSubmissionsAnalyticsSection";
import { cn } from "@/lib/utils";

type PeriodFilter = 7 | 30 | 90;

const PERIOD_OPTIONS: Array<{ value: PeriodFilter; label: string }> = [
  { value: 7, label: "7 ngày qua" },
  { value: 30, label: "30 ngày qua" },
  { value: 90, label: "90 ngày qua" },
];

function parsePeriod(raw: string | null): PeriodFilter {
  if (raw === "7") return 7;
  if (raw === "90") return 90;
  return 30;
}

export function CuratorDashboardClient() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const periodDays = parsePeriod(searchParams.get("days"));
  const [data, setData] = useState<CuratorDashboardData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const requestSeqRef = useRef<number>(0);
  const abortControllerRef = useRef<AbortController | null>(null);

  const loadData = useCallback(
    async (days: PeriodFilter, isInitial = false, showToast = false) => {
      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;
      const seq = ++requestSeqRef.current;
      if (isInitial) {
        setIsLoading(true);
      } else {
        setIsRefreshing(true);
      }
      setErrorMessage(null);

      try {
        const res = await curatorDashboardService.getDashboardData(days, controller.signal);
        if (seq !== requestSeqRef.current) return;
        setData(res);
        if (showToast) {
          toast.success("Đã làm mới số liệu kiểm định.");
        }
      } catch (err: unknown) {
        const maybeCanceled = err as { name?: string; code?: string };
        if (maybeCanceled?.name === "CanceledError" || maybeCanceled?.code === "ERR_CANCELED") {
          return;
        }
        if (seq !== requestSeqRef.current) return;
        console.error("Lỗi tải dữ liệu thống kê kiểm định:", err);
        setErrorMessage("Không tải được dữ liệu. Vui lòng thử lại.");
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
    loadData(periodDays, data === null);
    return () => {
      abortControllerRef.current?.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [periodDays, loadData]);

  if (isLoading && !data) {
    return <CuratorDashboardSkeleton />;
  }

  if (errorMessage && !data) {
    return (
      <div className="w-full py-16 flex flex-col items-center justify-center text-center px-4">
        <div className="max-w-md w-full rounded-2xl bg-white dark:bg-[#151f28] border border-rose-200 dark:border-rose-900/60 p-6 space-y-3 shadow-xs">
          <div className="w-10 h-10 rounded-full bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
            <AlertCircle className="w-5 h-5" />
          </div>
          <h2 className="text-base font-bold text-slate-800 dark:text-slate-100">
            Không tải được số liệu
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {errorMessage}
          </p>
          <button
            type="button"
            onClick={() => loadData(periodDays, true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5B8267] hover:bg-[#476852] text-white text-xs font-bold transition-all cursor-pointer"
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
    <div className="w-full space-y-6 pb-12 pt-1 text-slate-800 dark:text-slate-100 font-sans">
      {/* 1. HEADER: Breadcrumb chuẩn Curator + Bộ chọn khoảng thời gian + Nút làm mới */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-slate-200/80 dark:border-slate-800/80">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400"
        >
          <Link
            href="/curator/dashboard"
            className="flex items-center gap-1 hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-colors font-medium"
          >
            <Home className="w-3.5 h-3.5 shrink-0" />
            <span>Curator</span>
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="font-semibold text-[#5B8267] dark:text-[#88be96]">
            Tổng quan
          </span>
        </nav>

        <div className="flex items-center gap-2.5">
          {/* Bộ chọn thời gian */}
          <div className="inline-flex items-center p-1 rounded-xl bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 shadow-2xs">
            {PERIOD_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                disabled={isRefreshing && periodDays === opt.value}
                onClick={() => {
                  if (opt.value === periodDays) return;
                  const next = new URLSearchParams(searchParams.toString());
                  if (opt.value === 30) {
                    next.delete("days");
                  } else {
                    next.set("days", String(opt.value));
                  }
                  const qs = next.toString();
                  router.replace(qs ? `${pathname}?${qs}` : pathname, {
                    scroll: false,
                  });
                }}
                className={cn(
                  "px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer",
                  periodDays === opt.value
                    ? "bg-[#5B8267] text-white font-bold shadow-2xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Nút làm mới */}
          <button
            type="button"
            onClick={() => loadData(periodDays, false, true)}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-[#151f28] hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-slate-800 transition-all disabled:opacity-50 shadow-2xs cursor-pointer"
          >
            <RefreshCw
              className={cn("w-3.5 h-3.5 text-[#5B8267]", isRefreshing && "animate-spin")}
            />
            <span className="hidden sm:inline">
              {isRefreshing ? "Đang tải..." : "Làm mới"}
            </span>
          </button>
        </div>
      </div>

      {errorMessage && (
        <div className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-rose-700 dark:text-rose-300">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => loadData(periodDays, false)}
            className="font-bold underline hover:no-underline cursor-pointer shrink-0"
          >
            Thử lại
          </button>
        </div>
      )}

      <div
        className={cn(
          "space-y-6 transition-opacity duration-200",
          isRefreshing && "opacity-60 pointer-events-none"
        )}
      >
        {/* 2. PHẦN 1: BÁO CÁO LỖI HỌC VIÊN (curation.reports) */}
        <ReportAnalyticsSection
          analytics={data.reports}
          periodDays={data.periodDays}
        />

        {/* 3. PHẦN 2: KHO VIDEO BÀI HỌC (material.videos) */}
        <VideoAnalyticsSection
          analytics={data.videos}
          periodDays={data.periodDays}
        />

        {/* 4. PHẦN 3: NGÂN HÀNG CÂU HỎI QUIZ SRS (srs.questions) */}
        <QuizAnalyticsSection
          analytics={data.questionBank}
          periodDays={data.periodDays}
        />

        {/* 5. PHẦN 4: TRUNG TÂM TRI THỨC & KHO TỪ ĐIỂN (knowledge.*) */}
        <KnowledgeAnalyticsSection
          analytics={data.knowledge}
          periodDays={data.periodDays}
        />

        {/* 6. PHẦN 5: THỐNG KÊ BÀI LÀM CỦA HỌC VIÊN THEO LEVEL JLPT */}
        <LearnerSubmissionsAnalyticsSection
          analytics={data.learnerActivity}
          periodDays={data.periodDays}
        />
      </div>
    </div>
  );
}
