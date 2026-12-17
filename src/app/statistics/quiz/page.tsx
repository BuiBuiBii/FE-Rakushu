"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertCircle, ArrowLeft, Loader2, RefreshCw } from "lucide-react";
import toast from "react-hot-toast";
import { QuizQuestionTypeAnalytics } from "@/components/analytics/quiz/QuizQuestionTypeAnalytics";
import { learnerAnalyticsService } from "@/services/learner-analytics.service";
import { QuestionTypeDetailResponse } from "@/types/quiz-evidence";
import { cn } from "@/lib/utils";

function QuizStatisticsContent() {
  const searchParams = useSearchParams();
  const initialTypeCode = searchParams.get("type");
  const rawDays = searchParams.get("days");
  const initialDays =
    rawDays === "7" ? 7 : rawDays === "30" ? 30 : rawDays === "90" ? 90 : undefined;

  const [daysFilter, setDaysFilter] = useState<number | undefined>(initialDays);
  const [data, setData] = useState<QuestionTypeDetailResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestSeqRef = useRef<number>(0);
  const abortControllerRef = useRef<AbortController | null>(null);

  const loadQuizDiagnostics = useCallback(
    async (days?: number, initial = false, showToast = false) => {
      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;
      const seq = ++requestSeqRef.current;
      try {
        if (initial) {
          setIsLoading(true);
        } else {
          setIsRefreshing(true);
        }
        setError(null);

        const res = await learnerAnalyticsService.getQuizDiagnostics({
          days,
          questionTypeCode: initialTypeCode || undefined,
          signal: controller.signal,
        });
        if (seq !== requestSeqRef.current) return;
        setData(res);
        if (showToast) {
          toast.success("Đã làm mới dữ liệu phân tích Quiz.");
        }
      } catch (err: any) {
        if (err?.name === "CanceledError" || err?.code === "ERR_CANCELED") {
          return;
        }
        if (seq !== requestSeqRef.current) return;
        console.error("Failed to fetch quiz diagnostics:", err);
        setError("Không tải được dữ liệu phân tích Quiz. Vui lòng thử lại.");
      } finally {
        if (seq === requestSeqRef.current) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      }
    },
    [initialTypeCode]
  );

  useEffect(() => {
    loadQuizDiagnostics(daysFilter, data === null);
    return () => {
      abortControllerRef.current?.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [daysFilter]);

  return (
    <div className="w-full flex-1 flex flex-col space-y-3 pb-2 pt-1 text-[#2D3436] dark:text-slate-100 min-h-0 h-full">
      {/* Top Standard Breadcrumb Navigation & Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-slate-200/80 dark:border-slate-800/80 shrink-0">
        <nav aria-label="Breadcrumb" className="py-0 shrink-0">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <Link
              href="/statistics"
              className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-colors group font-semibold"
            >
              <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform text-[#5B8267]" />
              <span>Quay lại Thống kê</span>
            </Link>
            <span className="text-slate-300 dark:text-slate-700">/</span>
            <span className="font-bold text-slate-900 dark:text-white">
              Phân tích 7 Dạng câu hỏi Quiz SRS
            </span>
          </div>
        </nav>

        {/* Period Filter & Refresh */}
        <div className="flex items-center gap-2">
          <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-[#0e161e] border border-slate-200/80 dark:border-slate-800 text-xs">
            {[
              { label: "Tất cả", value: undefined },
              { label: "7 ngày", value: 7 },
              { label: "30 ngày", value: 30 },
              { label: "90 ngày", value: 90 },
            ].map((opt) => (
              <button
                key={opt.label}
                type="button"
                onClick={() => setDaysFilter(opt.value)}
                className={`px-2.5 py-1 rounded-lg font-semibold transition-colors cursor-pointer ${
                  daysFilter === opt.value
                    ? "bg-white dark:bg-slate-800 text-[#5B8267] dark:text-emerald-400 shadow-xs"
                    : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => loadQuizDiagnostics(daysFilter, false, true)}
            disabled={isRefreshing || isLoading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#111923] text-slate-600 dark:text-slate-300 hover:border-[#5B8267]/50 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 shadow-2xs"
            title="Làm mới dữ liệu"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#5B8267] ${isRefreshing ? "animate-spin" : ""}`} />
            <span className="hidden sm:inline">
              {isRefreshing ? "Đang tải..." : "Làm mới"}
            </span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 min-h-0 w-full flex flex-col h-full">
        {isLoading ? (
          <div className="rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-12 flex flex-col items-center justify-center gap-3 min-h-[360px]">
            <Loader2 className="w-7 h-7 animate-spin text-[#5B8267]" />
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Đang tải dữ liệu phân tích 7 dạng câu hỏi Quiz...
            </p>
          </div>
        ) : error && !data ? (
          <div className="rounded-2xl bg-white dark:bg-[#111923] border border-rose-200/80 dark:border-rose-900/60 p-10 flex flex-col items-center justify-center text-center gap-3 min-h-[320px]">
            <AlertCircle className="w-7 h-7 text-rose-500" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Không thể tải dữ liệu phân tích Quiz
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md">
              {error}
            </p>
            <button
              type="button"
              onClick={() => loadQuizDiagnostics(daysFilter, true)}
              className="mt-1 px-4 py-2 rounded-xl text-xs font-semibold bg-[#5B8267] hover:bg-[#4d6f57] text-white transition-colors flex items-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Thử lại</span>
            </button>
          </div>
        ) : (
          <div
            className={cn(
              "flex-1 min-h-0 w-full flex flex-col h-full transition-opacity duration-200",
              isRefreshing && "opacity-60 pointer-events-none"
            )}
          >
            {error && (
              <div className="mb-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200/80 dark:border-rose-900/60 px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-rose-700 dark:text-rose-300">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
                <button
                  type="button"
                  onClick={() => loadQuizDiagnostics(daysFilter, false)}
                  className="font-bold underline hover:no-underline cursor-pointer shrink-0"
                >
                  Thử lại
                </button>
              </div>
            )}
            <QuizQuestionTypeAnalytics
              typesOverview={data?.typesOverview ?? []}
              wordsByType={data?.wordsByType ?? {}}
              initialTypeCode={initialTypeCode}
              defaultWeakestTypeCode={data?.defaultSelectedWeakestTypeId}
            />
          </div>
        )}
      </div>
    </div>
  );
}

export default function QuizStatisticsPage() {
  return (
    <Suspense
      fallback={
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-10 max-w-7xl flex items-center justify-center min-h-[360px]">
          <Loader2 className="w-7 h-7 animate-spin text-[#5B8267]" />
        </div>
      }
    >
      <QuizStatisticsContent />
    </Suspense>
  );
}
