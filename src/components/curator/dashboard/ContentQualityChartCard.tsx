"use client";

import React from "react";
import Link from "next/link";
import {
  HelpCircle,
  Film,
  ArrowRight,
  Video,
  Volume2,
  CheckCircle2,
} from "lucide-react";
import { CuratorQuestionBankAnalyticsDto } from "@/types/curator-analytics";
import { ContentHealthMetrics } from "@/types/curator-dashboard";

interface ContentQualityChartCardProps {
  questionBank: CuratorQuestionBankAnalyticsDto;
  contentHealth: ContentHealthMetrics;
}

export function ContentQualityChartCard({
  questionBank,
  contentHealth,
}: ContentQualityChartCardProps) {
  const {
    totalActiveMeanings,
    meaningsWithQuestions,
    coverageRate,
    totalQuestions,
    publishedQuestions,
    draftQuestions,
    byQuestionType,
  } = questionBank;

  const readyPercent = contentHealth.readyPercentage;
  const reviewingCount = contentHealth.totalReviewingVideos;
  const draftVideosCount = contentHealth.totalDraftVideos;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
      {/* CỘT TRÁI (6/12): Độ phủ Ngân hàng Câu hỏi SRS */}
      <div className="lg:col-span-6 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-2xs flex flex-col justify-between space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800/80">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm sm:text-base font-bold text-[#2D3436] dark:text-slate-100">
                Độ phủ Ngân hàng Câu hỏi SRS
              </h2>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                srs.questions
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Tỷ lệ từ vựng người học đã có câu hỏi trắc nghiệm & phân loại 7 dạng đề
            </p>
          </div>
          <Link
            href="/curator/question-bank"
            className="text-xs font-semibold text-[#5B8267] dark:text-[#7da78c] hover:underline flex items-center gap-1"
          >
            <span>Soạn đề</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Coverage Highlight Metric */}
        <div className="rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800/80 p-3 sm:p-3.5 flex items-center justify-between gap-3">
          <div className="space-y-1">
            <span className="text-xs font-bold text-slate-600 dark:text-slate-400 block">
              Độ phủ đề thi trên kho từ vựng
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-extrabold font-mono text-[#5B8267] dark:text-emerald-400">
                {coverageRate.toFixed(1)}%
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                ({meaningsWithQuestions}/{totalActiveMeanings} từ vựng đã có câu hỏi)
              </span>
            </div>
          </div>

          <div className="text-right shrink-0">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
              Trạng thái câu hỏi
            </span>
            <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 font-mono">
              {publishedQuestions} Published
            </span>
            <span className="text-[11px] text-amber-600 dark:text-amber-400 font-mono block">
              {draftQuestions} Draft
            </span>
          </div>
        </div>

        {/* Breakdown 7 Dạng câu hỏi chuẩn trong DB */}
        <div className="space-y-2">
          <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
            Phân bổ theo 7 dạng câu hỏi (SRS Question Types)
          </span>

          <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
            {byQuestionType.map((q) => (
              <div
                key={q.typeCode}
                className="p-2 rounded-lg bg-slate-50/80 dark:bg-slate-900/40 border border-slate-200/60 dark:border-slate-800/60 flex items-center justify-between text-xs"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                    {q.typeName}
                  </span>
                  {q.mediaEnrichedCount > 0 && (
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded text-[10px] font-medium bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800 shrink-0">
                      <Video className="w-2.5 h-2.5" />
                      {q.mediaEnrichedCount} video
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0 font-mono text-slate-700 dark:text-slate-300">
                  <span className="font-bold">{q.questionCount} câu</span>
                  <span className="text-slate-400 text-[11px] w-9 text-right">
                    {q.shareRate}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* CỘT PHẢI (6/12): Trạng thái Kho Video bài giảng */}
      <div className="lg:col-span-6 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-2xs flex flex-col justify-between space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800/80">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm sm:text-base font-bold text-[#2D3436] dark:text-slate-100">
                Trạng thái Kho Video Bài giảng
              </h2>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                material.videos
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Tỷ lệ video sẵn sàng vào học vs video đang trong chu kỳ ASR & kiểm định
            </p>
          </div>
          <Link
            href="/curator/videos"
            className="text-xs font-semibold text-[#5B8267] dark:text-[#7da78c] hover:underline flex items-center gap-1"
          >
            <span>Quản lý video</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Stacked Progress Bar */}
        <div className="rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800/80 p-3.5 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-700 dark:text-slate-300">
              Tiến độ khả dụng kho video
            </span>
            <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
              {readyPercent}% Sẵn sàng học
            </span>
          </div>

          <div className="h-3 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden flex">
            <div
              style={{ width: `${readyPercent}%` }}
              className="bg-emerald-500 h-full"
              title={`Ready: ${readyPercent}%`}
            />
            <div
              style={{
                width: `${contentHealth.totalVideos > 0 ? (reviewingCount / contentHealth.totalVideos) * 100 : 10}%`,
              }}
              className="bg-amber-500 h-full"
              title={`Reviewing/Pending: ${reviewingCount} video`}
            />
            <div
              style={{
                width: `${contentHealth.totalVideos > 0 ? (draftVideosCount / contentHealth.totalVideos) * 100 : 5}%`,
              }}
              className="bg-slate-400 dark:bg-slate-600 h-full"
              title={`Draft: ${draftVideosCount} video`}
            />
          </div>

          {/* 3 Status Cards */}
          <div className="grid grid-cols-3 gap-2 pt-1 text-center">
            <div className="p-2 rounded-lg bg-white dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 shadow-2xs">
              <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium block">
                Ready (Khả dụng)
              </span>
              <span className="text-sm sm:text-base font-extrabold font-mono text-emerald-600 dark:text-emerald-400">
                {contentHealth.totalReadyVideos}
              </span>
              <span className="text-[10px] text-slate-400 block font-mono">({readyPercent}%)</span>
            </div>
            <div className="p-2 rounded-lg bg-white dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 shadow-2xs">
              <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium block">
                Reviewing / Pending
              </span>
              <span className="text-sm sm:text-base font-extrabold font-mono text-amber-600 dark:text-amber-400">
                {reviewingCount}
              </span>
              <span className="text-[10px] text-slate-400 block">chờ kiểm duyệt</span>
            </div>
            <div className="p-2 rounded-lg bg-white dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 shadow-2xs">
              <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium block">
                Draft (Bản nháp)
              </span>
              <span className="text-sm sm:text-base font-extrabold font-mono text-slate-600 dark:text-slate-400">
                {draftVideosCount}
              </span>
              <span className="text-[10px] text-slate-400 block">chưa bóc tách</span>
            </div>
          </div>
        </div>

        {/* Quality Standards Checklist */}
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/40 border border-slate-200/80 dark:border-slate-800/80 space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
          <div className="flex items-center gap-2 text-[11px]">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#5B8267] shrink-0" />
            <span>Phụ đề tiếng Nhật đạt chuẩn Bunsetsu Grouping & Furigana tự nhiên</span>
          </div>
          <div className="flex items-center gap-2 text-[11px]">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#5B8267] shrink-0" />
            <span>Tối thiểu 85% từ vựng trọng tâm trong video có bài tập ôn tập SRS đi kèm</span>
          </div>
        </div>
      </div>
    </div>
  );
}
