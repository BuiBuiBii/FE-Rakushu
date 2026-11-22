"use client";

import React from "react";
import Link from "next/link";
import {
  Film,
  HelpCircle,
  AlertCircle,
  ArrowUpRight,
  Sparkles,
} from "lucide-react";
import { ContentHealthMetrics } from "@/types/curator-dashboard";

interface ContentHealthCardProps {
  metrics: ContentHealthMetrics;
}

export function ContentHealthCard({ metrics }: ContentHealthCardProps) {
  const readyPercent = metrics.readyPercentage;
  const reviewingCount = metrics.totalReviewingVideos;
  const draftVideosCount = metrics.totalDraftVideos;

  const publishedQuestions = metrics.publishedQuestionsCount;
  const draftQuestions = metrics.draftQuestionsCount;
  const publishedPercent = metrics.publishedPercentage;

  return (
    <div className="flex flex-col h-full rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-2xs space-y-4">
      {/* 1. Header Card */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800/80">
        <div>
          <h2 className="text-sm font-bold text-[#2D3436] dark:text-slate-100">
            Sức khỏe kho học liệu & Độ tin cậy AI
          </h2>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Chất lượng dữ liệu ASR, ngân hàng câu hỏi & cảnh báo rủi ro mô hình
          </p>
        </div>
      </div>

      {/* 2. Cảnh báo độ tin cậy AI thấp (Low Confidence AI Alert) */}
      <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 p-3 sm:p-3.5 space-y-2.5 shadow-2xs">
        <div className="flex items-start gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
            <AlertCircle className="w-4 h-4" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="px-1.5 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-amber-200/80 dark:bg-amber-900/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
                ĐỘ TIN CẬY AI THẤP
              </span>
              <span className="text-[11px] font-mono font-bold text-amber-800 dark:text-amber-400">
                confidence &lt; 0.7
              </span>
            </div>
            <p className="text-xs font-bold text-amber-900 dark:text-amber-100 mt-1">
              Có <span className="text-amber-700 dark:text-amber-300 font-mono text-sm underline">{metrics.lowConfidenceUnitsCount} từ vựng</span> (bảng <code className="text-slate-700 dark:text-slate-300 font-mono text-[11px]">material.learning_units</code>) chưa được thẩm định
            </p>
            <p className="text-[11px] text-amber-700 dark:text-amber-300/90 mt-0.5">
              Cần rà soát và xác nhận nghĩa chính xác để tránh học viên học sai lệch ngữ cảnh.
            </p>
          </div>
        </div>

        <div className="pt-2 border-t border-amber-200/80 dark:border-amber-800/40 flex items-center justify-between">
          <span className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-amber-600 dark:text-amber-400" />
            GiNZA Lemmatization / Whisper Token
          </span>
          <Link
            href="/curator/videos"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition-colors shadow-2xs"
          >
            <span>Mở danh sách cần thẩm định lại</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* 3. Trạng thái kho Video bài giảng (material.videos) */}
      <div className="rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800/80 p-3 sm:p-3.5 space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Film className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wide">
              Trạng thái kho Video bài giảng
            </span>
          </div>
          <Link
            href="/curator/videos"
            className="text-[11px] font-semibold text-[#5B8267] dark:text-[#7da78c] hover:underline flex items-center gap-0.5"
          >
            <span>Quản lý video</span>
            <ArrowUpRight className="w-3 h-3" />
          </Link>
        </div>

        {/* Horizontal Stacked Bar */}
        <div className="h-2.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden flex">
          <div
            style={{ width: `${readyPercent}%` }}
            className="bg-emerald-500 h-full"
            title={`Ready: ${readyPercent}%`}
          />
          <div
            style={{
              width: `${metrics.totalVideos > 0 ? (reviewingCount / metrics.totalVideos) * 100 : 10}%`,
            }}
            className="bg-amber-500 h-full"
            title={`Reviewing/Pending: ${reviewingCount} video`}
          />
          <div
            style={{
              width: `${metrics.totalVideos > 0 ? (draftVideosCount / metrics.totalVideos) * 100 : 5}%`,
            }}
            className="bg-slate-400 dark:bg-slate-600 h-full"
            title={`Draft: ${draftVideosCount} video`}
          />
        </div>

        {/* Video Statistics breakdown */}
        <div className="grid grid-cols-3 gap-2 pt-0.5 text-center">
          <div className="p-2 rounded-lg bg-white dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 shadow-2xs">
            <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium block">
              Ready (Khả dụng)
            </span>
            <span className="text-xs sm:text-sm font-extrabold font-mono text-emerald-600 dark:text-emerald-400">
              {metrics.totalReadyVideos} <span className="text-[10px] font-normal text-slate-400">({readyPercent}%)</span>
            </span>
          </div>
          <div className="p-2 rounded-lg bg-white dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 shadow-2xs">
            <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium block">
              Reviewing / Pending
            </span>
            <span className="text-xs sm:text-sm font-extrabold font-mono text-amber-600 dark:text-amber-400">
              {reviewingCount}
            </span>
          </div>
          <div className="p-2 rounded-lg bg-white dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 shadow-2xs">
            <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium block">
              Draft (Bản nháp)
            </span>
            <span className="text-xs sm:text-sm font-extrabold font-mono text-slate-600 dark:text-slate-400">
              {draftVideosCount}
            </span>
          </div>
        </div>
      </div>

      {/* 4. Độ phủ Ngân hàng câu hỏi (srs.questions) */}
      <div className="rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800/80 p-3 sm:p-3.5 space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <HelpCircle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wide">
              Độ phủ Ngân hàng câu hỏi SRS
            </span>
          </div>
          <Link
            href="/curator/question-bank"
            className="text-[11px] font-semibold text-[#5B8267] dark:text-[#7da78c] hover:underline flex items-center gap-0.5"
          >
            <span>Ngân hàng câu hỏi</span>
            <ArrowUpRight className="w-3 h-3" />
          </Link>
        </div>

        {/* Questions progress bar */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500 dark:text-slate-400 text-[11px]">
              Tỷ lệ câu hỏi phát hành:
            </span>
            <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
              {publishedPercent}% Khả dụng
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden flex">
            <div
              style={{ width: `${publishedPercent}%` }}
              className="bg-emerald-500 h-full rounded-l-full"
            />
            <div
              style={{ width: `${100 - publishedPercent}%` }}
              className="bg-yellow-500 h-full rounded-r-full"
            />
          </div>
        </div>

        {/* Breakdown 2 tags */}
        <div className="grid grid-cols-2 gap-2.5 pt-0.5">
          <div className="p-2 sm:p-2.5 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-500/20 flex items-center justify-between shadow-2xs">
            <div>
              <span className="text-[10px] font-bold text-emerald-800 dark:text-emerald-400 uppercase tracking-wider block">
                Published (Status = 2)
              </span>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Đã kiểm duyệt</p>
            </div>
            <span className="text-sm sm:text-base font-extrabold font-mono text-emerald-700 dark:text-emerald-300">
              {publishedQuestions.toLocaleString("vi-VN")}
            </span>
          </div>

          <div className="p-2 sm:p-2.5 rounded-lg bg-yellow-50/70 dark:bg-yellow-950/20 border border-yellow-200 dark:border-yellow-500/20 flex items-center justify-between shadow-2xs">
            <div>
              <span className="text-[10px] font-bold text-yellow-800 dark:text-yellow-400 uppercase tracking-wider block">
                Draft (Status = 1)
              </span>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Chờ thẩm định</p>
            </div>
            <span className="text-sm sm:text-base font-extrabold font-mono text-yellow-700 dark:text-yellow-300">
              {draftQuestions.toLocaleString("vi-VN")}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
