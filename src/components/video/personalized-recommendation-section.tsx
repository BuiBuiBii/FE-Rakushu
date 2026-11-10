"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Play,
  CheckCircle2,
  AlertTriangle,
  Info,
  TrendingUp,
  Sparkles,
  ChevronDown,
  ChevronUp,
  BookOpen,
  Layers,
  ArrowRight,
  Clock,
  Compass,
} from "lucide-react";
import {
  videoRecommendationService,
  RecommendedVideoFit,
} from "@/services/video-recommendation-service";
import { cn } from "@/lib/utils";

interface PersonalizedRecommendationSectionProps {
  userLevel?: string;
  className?: string;
}

export function PersonalizedRecommendationSection({
  userLevel = "N3",
  className,
}: PersonalizedRecommendationSectionProps) {
  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const [selectedVideoId, setSelectedVideoId] = useState<string>("rec-vlog-tokyo-n3");

  const allVideos = videoRecommendationService.getAllEvaluatedVideos();
  const optimalVideo = videoRecommendationService.getOptimalRecommendation();
  const currentVideo = allVideos.find((v) => v.id === selectedVideoId) || optimalVideo;

  return (
    <section className={cn("w-full space-y-4", className)}>
      {/* ── 1. Main Recommendation Banner Card ── */}
      <div className="relative rounded-3xl bg-gradient-to-br from-emerald-500/10 via-white to-slate-50 dark:from-emerald-950/20 dark:via-[#121924] dark:to-[#0e141d] border border-emerald-500/30 dark:border-emerald-500/20 p-5 sm:p-7 shadow-sm overflow-hidden">
        {/* Decorative corner accent */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row gap-6 lg:gap-8 items-start">
          {/* Left: Video Thumbnail with Play Overlay */}
          <div className="w-full lg:w-[420px] shrink-0">
            <Link
              href={`/watch/${currentVideo.videoId}`}
              className="group relative block aspect-video w-full rounded-2xl overflow-hidden shadow-md border border-slate-200/80 dark:border-slate-800 bg-slate-900 cursor-pointer"
            >
              <img
                src={currentVideo.thumbnail}
                alt={currentVideo.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />

              {/* Badges on Thumbnail */}
              <div className="absolute top-3 left-3 flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-xl text-xs font-bold bg-[#1c3f24] text-white backdrop-blur-md shadow-xs">
                  Trình độ {currentVideo.targetLevel}
                </span>
                <span className="px-2.5 py-1 rounded-xl text-xs font-semibold bg-black/60 text-white backdrop-blur-md">
                  {currentVideo.categoryName}
                </span>
              </div>

              <div className="absolute bottom-3 right-3 px-2 py-0.5 rounded-lg bg-black/80 text-white font-mono text-[11px] font-semibold backdrop-blur-xs flex items-center gap-1">
                <Clock className="w-3 h-3 text-slate-300" />
                <span>{currentVideo.duration}</span>
              </div>

              {/* Center Play Button Overlay */}
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-13 h-13 rounded-full bg-white/95 text-[#1c3f24] flex items-center justify-center shadow-xl group-hover:scale-110 group-active:scale-95 transition-transform duration-200 pl-0.5">
                  <Play className="w-6 h-6 fill-current" />
                </div>
              </div>
            </Link>
          </div>

          {/* Right: Recommendation Details */}
          <div className="flex-1 min-w-0 space-y-4">
            {/* Header: Label + Match Score Pill */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-800 dark:text-emerald-300 text-xs font-extrabold uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Video dành riêng cho bạn hôm nay</span>
              </div>

              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#5B8267] text-white text-xs font-bold shadow-xs">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>Độ phù hợp: {currentVideo.fitScorePercent}%</span>
              </div>
            </div>

            {/* Video Title & Japanese Subtitle */}
            <div className="space-y-1">
              <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white leading-snug">
                {currentVideo.title}
              </h3>
              {currentVideo.japaneseTitle && (
                <p className="text-xs sm:text-[13px] font-japanese font-medium text-slate-500 dark:text-slate-400">
                  {currentVideo.japaneseTitle}
                </p>
              )}
            </div>

            {/* 2 Key Reasons (As defined in use case) */}
            <div className="space-y-2 py-1">
              <div className="flex items-start gap-2.5 text-xs sm:text-[13px] text-slate-800 dark:text-slate-200">
                <div className="w-5 h-5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                </div>
                <span className="font-semibold">
                  {currentVideo.reasons[0]}
                </span>
              </div>

              <div className="flex items-start gap-2.5 text-xs sm:text-[13px] text-slate-800 dark:text-slate-200">
                <div className="w-5 h-5 rounded-full bg-sky-500/15 text-sky-700 dark:text-sky-400 flex items-center justify-center shrink-0 mt-0.5">
                  <TrendingUp className="w-3.5 h-3.5" />
                </div>
                <span className="font-semibold">
                  {currentVideo.reasons[1]}
                </span>
              </div>
            </div>

            {/* Vocabulary Balance Bar (Visual Breakdown: Known vs New Words) */}
            <div className="p-3.5 rounded-2xl bg-white/80 dark:bg-[#151f2c]/80 border border-slate-200/80 dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-[#5B8267]" />
                  <span>Phân bổ từ vựng bài học:</span>
                </span>
                <span className="text-[11px] font-mono text-slate-500">
                  Tổng cộng {currentVideo.totalWords} từ
                </span>
              </div>

              {/* Progress Split Bar */}
              <div className="h-3 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden flex shadow-inner">
                <div
                  className="bg-[#5B8267] h-full transition-all duration-500"
                  style={{ width: `${currentVideo.knownWordsPercent}%` }}
                  title={`Từ quen thuộc: ${currentVideo.knownWordsPercent}%`}
                />
                <div
                  className="bg-sky-500 h-full transition-all duration-500"
                  style={{ width: `${currentVideo.newWordsPercent}%` }}
                  title={`Từ mới cần học: ${currentVideo.newWordsPercent}%`}
                />
              </div>

              {/* Bar Legend */}
              <div className="flex items-center justify-between text-[11px] pt-0.5">
                <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#5B8267]" />
                  <span>{currentVideo.knownWordsCount} từ quen thuộc ({currentVideo.knownWordsPercent}%)</span>
                </span>

                <span className="inline-flex items-center gap-1.5 font-semibold text-sky-700 dark:text-sky-400">
                  <span className="w-2.5 h-2.5 rounded-full bg-sky-500" />
                  <span>{currentVideo.newWordsCount} từ mới ({currentVideo.newWordsPercent}%)</span>
                </span>
              </div>
            </div>

            {/* Sample New Words Preview Chips */}
            {currentVideo.sampleNewWords.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                  <span>Một số từ mới tiêu biểu trong video:</span>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  {currentVideo.sampleNewWords.map((item, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700"
                      title={`${item.word} 【${item.reading}】: ${item.meaning}`}
                    >
                      <span className="font-japanese font-bold text-slate-900 dark:text-white">
                        {item.word}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        ({item.level})
                      </span>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <Link
                href={`/watch/${currentVideo.videoId}`}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-[#1c3f24] hover:bg-[#255230] text-white text-xs sm:text-sm font-bold shadow-md hover:shadow-lg transition-all active:scale-95 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current shrink-0" />
                <span>Xem ngay video này</span>
              </Link>

              <button
                type="button"
                onClick={() => setIsExpanded(!isExpanded)}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700/70 text-slate-700 dark:text-slate-200 text-xs sm:text-sm font-semibold transition-all cursor-pointer shadow-2xs"
              >
                <Layers className="w-4 h-4 text-slate-400" />
                <span>
                  {isExpanded
                    ? "Thu gọn phân tích so sánh"
                    : "So sánh mức độ vừa sức với video khác"}
                </span>
                {isExpanded ? (
                  <ChevronUp className="w-4 h-4 text-slate-400" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-400" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── 2. Comparative Analysis Drawer: 3 Video Scenarios ── */}
      {isExpanded && (
        <div className="rounded-3xl bg-white dark:bg-[#121924] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4 shadow-sm animate-in fade-in duration-200">
          <div className="flex items-center justify-between gap-3 flex-wrap border-b border-slate-100 dark:border-slate-800 pb-3">
            <div className="space-y-0.5">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Compass className="w-4 h-4 text-[#5B8267]" />
                <span>Đối chiếu mức độ vừa sức của các video trong kho bài học</span>
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Dựa trên vốn từ vựng bạn đã tích lũy từ các bài học trước (trình độ mục tiêu N3 lên N2)
              </p>
            </div>

            <span className="px-2.5 py-1 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              3 kịch bản đối chiếu
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {allVideos.map((video) => {
              const isSelected = video.id === currentVideo.id;
              const isOptimal = video.fitCategory === "optimal";
              const isTooHard = video.fitCategory === "too_hard";
              const isTooEasy = video.fitCategory === "too_easy";

              return (
                <div
                  key={video.id}
                  onClick={() => setSelectedVideoId(video.id)}
                  className={cn(
                    "rounded-2xl border p-4 space-y-3 cursor-pointer transition-all flex flex-col justify-between",
                    isSelected
                      ? "ring-2 ring-emerald-500 border-emerald-500/50 bg-emerald-500/5 dark:bg-emerald-950/20"
                      : "border-slate-200/90 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 hover:border-slate-300 dark:hover:border-slate-700"
                  )}
                >
                  <div className="space-y-2.5">
                    {/* Badge & Fit Category Tag */}
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={cn(
                          "px-2.5 py-0.5 rounded-full text-[11px] font-bold",
                          isOptimal && "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-500/30",
                          isTooHard && "bg-rose-500/15 text-rose-800 dark:text-rose-300 border border-rose-500/30",
                          isTooEasy && "bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30"
                        )}
                      >
                        {video.fitBadgeText} ({video.fitScorePercent}%)
                      </span>

                      <span className="text-[11px] font-mono text-slate-400">
                        {video.targetLevel}
                      </span>
                    </div>

                    {/* Video Title */}
                    <h5 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white line-clamp-2 leading-snug">
                      {video.title}
                    </h5>

                    {/* Word Split */}
                    <div className="space-y-1.5 pt-1">
                      <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden flex">
                        <div
                          className="bg-[#5B8267] h-full"
                          style={{ width: `${video.knownWordsPercent}%` }}
                        />
                        <div
                          className={cn("h-full", isTooHard ? "bg-rose-500" : "bg-sky-500")}
                          style={{ width: `${video.newWordsPercent}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-[10.5px] text-slate-500">
                        <span>{video.knownWordsPercent}% từ quen ({video.knownWordsCount})</span>
                        <span>{video.newWordsPercent}% từ mới ({video.newWordsCount})</span>
                      </div>
                    </div>

                    {/* Evaluation Note */}
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed pt-1">
                      {video.evaluationNote}
                    </p>
                  </div>

                  {/* Bottom selection button */}
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-slate-400">
                      Thời lượng: {video.duration}
                    </span>

                    <span
                      className={cn(
                        "inline-flex items-center gap-1 text-xs font-bold",
                        isSelected
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                      )}
                    >
                      <span>{isSelected ? "Đang chọn xem" : "Chọn video này"}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}

