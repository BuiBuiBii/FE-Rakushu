"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Film,
  Sparkles,
  MessageSquareQuote,
  HelpCircle,
  Clock,
  AlertTriangle,
} from "lucide-react";
import { CuratorWorkloadBacklogDto } from "@/types/curator-analytics";

interface CuratorWorkloadStripProps {
  workload: CuratorWorkloadBacklogDto;
}

export function CuratorWorkloadStrip({ workload }: CuratorWorkloadStripProps) {
  return (
    <section
      aria-label="Hàng đợi tác nghiệp cần xử lý"
      className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-12 gap-4"
    >
      {/* Card 1: Video chờ kiểm định phụ đề */}
      <div className="xl:col-span-4 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 p-5 flex flex-col justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Video chờ duyệt phụ đề
            </span>
            <div className="w-8 h-8 rounded-xl bg-[#2E90D9]/10 text-[#2E90D9] flex items-center justify-center shrink-0">
              <Film className="w-4 h-4" />
            </div>
          </div>

          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold tabular-nums text-[#2D3436] dark:text-white">
              {workload.pendingVideosCount}
            </span>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              video mới
            </span>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Whisper ASR đã xong ·{" "}
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              {workload.totalVideosUnderReview} video
            </span>{" "}
            trong kho bài học
          </p>
        </div>

        <Link
          href="/curator/videos"
          className="inline-flex items-center justify-center gap-1.5 w-full min-h-[38px] px-3.5 py-2 rounded-xl bg-[#2E90D9] hover:bg-[#1d7bc0] text-white text-xs font-bold transition-colors"
        >
          <span>Kiểm tra phụ đề video</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Card 2: Báo cáo phụ đề từ học viên */}
      <div className="xl:col-span-4 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 p-5 flex flex-col justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Báo cáo phụ đề học viên
            </span>
            <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-[#E8A33D] flex items-center justify-center shrink-0">
              <MessageSquareQuote className="w-4 h-4" />
            </div>
          </div>

          <div className="flex items-baseline gap-2">
            <span
              className={
                workload.urgentReportsCount > 0
                  ? "text-3xl font-extrabold tabular-nums text-rose-600 dark:text-rose-400"
                  : "text-3xl font-extrabold tabular-nums text-[#2D3436] dark:text-white"
              }
            >
              {workload.pendingReportsCount}
            </span>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              yêu cầu cần xử lý
            </span>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums flex items-center gap-1.5">
            {workload.urgentReportsCount > 0 ? (
              <>
                <AlertTriangle className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                <span className="font-semibold text-rose-600 dark:text-rose-400">
                  {workload.urgentReportsCount} ca khẩn cấp
                </span>{" "}
                (nhiều upvote)
              </>
            ) : (
              <span>Không có ca khẩn cấp</span>
            )}
          </p>
        </div>

        <Link
          href="/curator/reports"
          className="inline-flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-[#5B8267] dark:hover:text-emerald-400 pt-2 border-t border-slate-100 dark:border-slate-800/90 transition-colors"
        >
          <span>Xem danh sách khiếu nại</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Card 3: Ngân hàng Đề thi SRS */}
      <div className="xl:col-span-4 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 p-5 flex flex-col justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Đề thi SRS & Tái thẩm định
            </span>
            <div className="w-8 h-8 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
              <HelpCircle className="w-4 h-4" />
            </div>
          </div>

          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold tabular-nums text-[#2D3436] dark:text-white">
              {workload.draftQuestionsCount}
            </span>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              câu hỏi bản nháp
            </span>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            <span className="font-semibold text-[#5B8267] dark:text-emerald-400">
              {workload.pendingShadowingReevalCount} bài Shadowing
            </span>{" "}
            học viên yêu cầu chấm lại
          </p>
        </div>

        <Link
          href="/curator/question-bank"
          className="inline-flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-[#5B8267] dark:hover:text-emerald-400 pt-2 border-t border-slate-100 dark:border-slate-800/90 transition-colors"
        >
          <span>Mở ngân hàng câu hỏi</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </section>
  );
}
