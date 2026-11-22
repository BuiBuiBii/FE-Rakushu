"use client";

import React, { useState, useEffect, useCallback } from "react";
import { RefreshCw, AlertCircle } from "lucide-react";
import { CuratorDashboardData } from "@/types/curator-dashboard";
import { curatorDashboardService } from "@/services/curator-dashboard.service";
import { CuratorDashboardSkeleton } from "./CuratorDashboardSkeleton";
import { ReportAnalyticsSection } from "./sections/ReportAnalyticsSection";
import { VideoAnalyticsSection } from "./sections/VideoAnalyticsSection";
import { QuizAnalyticsSection } from "./sections/QuizAnalyticsSection";
import { KnowledgeAnalyticsSection } from "./sections/KnowledgeAnalyticsSection";
import { cn } from "@/lib/utils";

type PeriodFilter = 7 | 30 | 90;

const PERIOD_OPTIONS: Array<{ value: PeriodFilter; label: string }> = [
  { value: 7, label: "7 ngày qua" },
  { value: 30, label: "30 ngày qua" },
  { value: 90, label: "90 ngày qua" },
];

export function CuratorDashboardClient() {
  const [periodDays, setPeriodDays] = useState<PeriodFilter>(30);
  const [data, setData] = useState<CuratorDashboardData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadData = useCallback(async (isInitial = false) => {
    if (isInitial) {
      setIsLoading(true);
    } else {
      setIsRefreshing(true);
    }
    setErrorMessage(null);

    try {
      const res = await curatorDashboardService.getDashboardData();
      setData(res);
    } catch (err: unknown) {
      console.error("Lỗi tải dữ liệu thống kê kiểm định:", err);
      setErrorMessage("Không thể kết nối với máy chủ hoặc tải dữ liệu. Vui lòng thử lại.");
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData(true);
  }, [loadData]);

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
            onClick={() => loadData(true)}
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

  const {
    reportsAnalytics,
    videosAnalytics,
    questionsQualityAnalytics,
    knowledgeAnalytics,
    evidence,
  } = data;

  return (
    <div className="w-full max-w-[1400px] mx-auto space-y-6 pb-12 pt-1 text-slate-800 dark:text-slate-100 font-sans">
      {/* =========================================================================
          1. HEADER ĐƠN GIẢN: Tiêu đề rõ ràng + Chọn thời gian + Nút làm mới
         ========================================================================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-200/80 dark:border-slate-800/80">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
            Thống kê số liệu kiểm định
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Mô hình 4 khối độc lập theo chuẩn Learner Analytics: Mỗi phần gồm một bên Thông số tổng hợp và một bên Dữ liệu chứng minh đối chiếu từ Database
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          {/* Bộ chọn thời gian */}
          <div className="inline-flex items-center p-1 rounded-xl bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 shadow-2xs">
            {PERIOD_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setPeriodDays(opt.value)}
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
            onClick={() => loadData(false)}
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

      {/* =========================================================================
          2. PHẦN 1: BÁO CÁO LỖI HỌC VIÊN (curation.reports)
             Trái (5/12): Thông số tổng hợp (Tiến độ, SLA, Target type, Category)
             Phải (7/12): Bảng dữ liệu chứng minh danh sách vé báo cáo
         ========================================================================= */}
      <ReportAnalyticsSection
        analytics={reportsAnalytics}
        reports={evidence.reports}
      />

      {/* =========================================================================
          3. PHẦN 2: KHO VIDEO BÀI HỌC (material.videos)
             Trái (5/12): Thông số tổng hợp (Tỷ lệ Ready, Reviewing/Pending, Draft)
             Phải (7/12): Bảng dữ liệu chứng minh danh sách video hệ thống
         ========================================================================= */}
      <VideoAnalyticsSection
        analytics={videosAnalytics}
        videos={evidence.videos}
      />

      {/* =========================================================================
          4. PHẦN 3: NGÂN HÀNG CÂU HỎI QUIZ SRS (srs.questions)
             Trái (5/12): Thông số tổng hợp (Tỷ lệ phát hành, Published vs Draft)
             Phải (7/12): Bảng dữ liệu chứng minh danh sách câu hỏi nháp cần thẩm định
         ========================================================================= */}
      <QuizAnalyticsSection
        analytics={questionsQualityAnalytics}
        questions={evidence.draftQuestions}
      />

      {/* =========================================================================
          5. PHẦN 4: TRUNG TÂM TRI THỨC & KHO TỪ ĐIỂN (knowledge.knowledge_collections)
             Trái (5/12): Thông số tổng hợp (Tỷ lệ hoạt động, Scope, Type phân bố)
             Phải (7/12): Bảng dữ liệu chứng minh danh sách bộ sưu tập Master
         ========================================================================= */}
      <KnowledgeAnalyticsSection
        analytics={knowledgeAnalytics}
        collections={evidence.knowledgeCollections}
      />
    </div>
  );
}
