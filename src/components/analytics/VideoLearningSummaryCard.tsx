"use client";

import React from "react";
import { useRouter } from "next/navigation";
import {
  Tv,
  BookOpen,
  Clapperboard,
  Flame,
  ArrowRight,
  TrendingUp,
  Clock,
  CheckCircle2,
  Loader2,
  Plus,
  Play,
  ExternalLink,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

// ============================================================================
// TypeScript Interfaces (Props Contract)
// ============================================================================

export interface SampleWordItem {
  expression: string; // e.g. "仕様"
  reading: string; // e.g. "しよう"
  meaning: string; // e.g. "spec / thông số kỹ thuật"
}

export interface HarvestedVideoSummary {
  id: string;
  title: string;
  savedWordsCount: number;
  sampleWords: SampleWordItem[];
}

export type JlptLevel = "N5" | "N4" | "N3" | "N2" | "N1";

export interface JlptDistributionItem {
  level: JlptLevel;
  count: number;
  percentage: number;
}

export interface F1DashboardSectionData {
  // Thẻ 1: Hoạt động khai thác video
  exploredVideosCount: number; // 48
  avgWordsPerVideo: number; // 3.3
  weeklyHarvestCount: number; // 18
  weeklyGrowthPercentage: number; // 25
  lastStudiedDateText: string; // "Hôm qua (21/11)"
  uploadedVideosCount: number; // 4
  uploadedTotalDurationText: string; // "45p 30s"
  aiReadyCount: number; // 3
  aiProcessingCount: number; // 1

  // Thẻ 2: Vốn từ thu hoạch & JLPT
  totalSavedWords: number; // 156
  topCategoryName: string; // "IT & Công nghệ"
  topCategoryPercentage: number; // 58
  jlptDistribution: JlptDistributionItem[];

  // Thẻ 3: Top video bội thu từ vựng
  topVideos: HarvestedVideoSummary[];
}

// Backward-compatible type aliases
export type VideoLearningSummaryData = F1DashboardSectionData;
export type VideoHarvestItem = HarvestedVideoSummary;
export type SampleHarvestedWord = SampleWordItem;

export interface VideoLearningSummaryCardProps {
  data?: F1DashboardSectionData;
  isLoading?: boolean;
  className?: string;
  onOpenVideo?: (videoId: string) => void;
  onFilterJlptLevel?: (level: JlptLevel) => void;
}

// ============================================================================
// Default Mock Data
// ============================================================================

export const DEFAULT_F1_SECTION_DATA: F1DashboardSectionData = {
  exploredVideosCount: 48,
  avgWordsPerVideo: 3.3,
  weeklyHarvestCount: 18,
  weeklyGrowthPercentage: 25,
  lastStudiedDateText: "Hôm qua (21/11)",
  uploadedVideosCount: 4,
  uploadedTotalDurationText: "45p 30s",
  aiReadyCount: 3,
  aiProcessingCount: 1,

  totalSavedWords: 156,
  topCategoryName: "IT & Công nghệ",
  topCategoryPercentage: 58,
  jlptDistribution: [
    { level: "N5", count: 52, percentage: 33 },
    { level: "N4", count: 28, percentage: 18 },
    { level: "N3", count: 65, percentage: 42 },
    { level: "N2", count: 11, percentage: 7 },
    { level: "N1", count: 0, percentage: 0 },
  ],

  topVideos: [
    {
      id: "it-kickoff-meeting",
      title: "Họp Kick-off dự án IT",
      savedWordsCount: 14,
      sampleWords: [
        {
          expression: "仕様",
          reading: "しよう",
          meaning: "spec / thông số kỹ thuật",
        },
        {
          expression: "キックオフ",
          reading: "きっくおふ",
          meaning: "kick-off / khởi động",
        },
      ],
    },
    {
      id: "spec-change-discussion",
      title: "Thảo luận thay đổi spec",
      savedWordsCount: 11,
      sampleWords: [
        {
          expression: "要件",
          reading: "ようけん",
          meaning: "yêu cầu",
        },
        {
          expression: "修正",
          reading: "しゅうせい",
          meaning: "chỉnh sửa",
        },
      ],
    },
    {
      id: "weekend-planning",
      title: "Kế hoạch cuối tuần",
      savedWordsCount: 8,
      sampleWords: [
        {
          expression: "予定",
          reading: "よてい",
          meaning: "dự định",
        },
        {
          expression: "温泉",
          reading: "おんせん",
          meaning: "suối nước nóng",
        },
      ],
    },
    {
      id: "job-interview-japanese",
      title: "Phỏng vấn xin việc tiếng Nhật",
      savedWordsCount: 7,
      sampleWords: [
        {
          expression: "志望動機",
          reading: "しぼうどうき",
          meaning: "lý do ứng tuyển",
        },
        {
          expression: "自己PR",
          reading: "じこピーアール",
          meaning: "giới thiệu bản thân",
        },
      ],
    },
    {
      id: "client-communication-jp",
      title: "Giao tiếp khách hàng đối tác",
      savedWordsCount: 6,
      sampleWords: [
        {
          expression: "ご確認",
          reading: "ごかくにん",
          meaning: "xác nhận lại",
        },
        {
          expression: "恐れ入ります",
          reading: "おそれいります",
          meaning: "xin phép / thứ lỗi",
        },
      ],
    },
  ],
};

// ============================================================================
// JLPT Color Definitions
// ============================================================================

const JLPT_COLOR_MAP: Record<
  JlptLevel,
  {
    hex: string;
    bgClass: string;
    textClass: string;
    borderClass: string;
    badgeBg: string;
  }
> = {
  N5: {
    hex: "#0EA5E9",
    bgClass: "bg-[#0EA5E9]",
    textClass: "text-[#0EA5E9]",
    borderClass: "border-[#0EA5E9]/30",
    badgeBg: "bg-[#0EA5E9]/10",
  },
  N4: {
    hex: "#8B5CF6",
    bgClass: "bg-[#8B5CF6]",
    textClass: "text-[#8B5CF6]",
    borderClass: "border-[#8B5CF6]/30",
    badgeBg: "bg-[#8B5CF6]/10",
  },
  N3: {
    hex: "#10B981",
    bgClass: "bg-[#10B981]",
    textClass: "text-[#10B981]",
    borderClass: "border-[#10B981]/30",
    badgeBg: "bg-[#10B981]/10",
  },
  N2: {
    hex: "#F59E0B",
    bgClass: "bg-[#F59E0B]",
    textClass: "text-[#F59E0B]",
    borderClass: "border-[#F59E0B]/30",
    badgeBg: "bg-[#F59E0B]/10",
  },
  N1: {
    hex: "#64748B",
    bgClass: "bg-[#64748B]",
    textClass: "text-[#64748B]",
    borderClass: "border-[#64748B]/30",
    badgeBg: "bg-[#64748B]/10",
  },
};

// ============================================================================
// THẺ 1 (4/12 CỘT): HOẠT ĐỘNG KHAI THÁC VIDEO
// ============================================================================

export function F1VideoActivityCard({
  data = DEFAULT_F1_SECTION_DATA,
  className,
}: {
  data?: F1DashboardSectionData;
  className?: string;
}) {
  const router = useRouter();

  return (
    <section
      className={cn(
        "rounded-2xl p-5 sm:p-6",
        "bg-white dark:bg-[#111923]",
        "border border-slate-200/80 dark:border-slate-800",
        "shadow-sm flex flex-col justify-between gap-5 h-full",
        "transition-colors",
        className
      )}
    >
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-xl bg-indigo-500/10 dark:bg-indigo-500/20 text-[#6366F1] border border-[#6366F1]/20 flex items-center justify-center shrink-0">
            <Tv className="w-4 h-4 text-[#6366F1]" />
          </span>
          <h2 className="text-sm sm:text-base font-bold text-slate-800 dark:text-[#F8FAFC] tracking-tight">
            Hoạt động khai thác Video
          </h2>
        </div>

        {/* 1. Video bài giảng đã học */}
        <div className="p-3.5 rounded-xl bg-slate-50/80 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
              Video bài giảng đã học
            </span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-2xl sm:text-3xl font-black text-slate-800 dark:text-[#F8FAFC] tabular-nums tracking-tight">
                {data.exploredVideosCount}
              </span>
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                video
              </span>
            </div>
          </div>
          <span className="text-[11px] text-slate-500 dark:text-[#94A3B8] text-right font-medium">
            Trung bình ~{data.avgWordsPerVideo} từ / video
          </span>
        </div>

        {/* 2. Nhịp độ thu hoạch (7 ngày qua) */}
        <div className="p-3.5 rounded-xl bg-slate-50/80 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Nhịp độ thu hoạch (7 ngày qua)
            </span>
            <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md text-[11px] font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60 tabular-nums">
              <TrendingUp className="w-3 h-3" />
              ↑ {data.weeklyGrowthPercentage}%
            </span>
          </div>

          <div className="flex items-baseline justify-between pt-0.5">
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl sm:text-3xl font-black text-[#F59E0B] tabular-nums tracking-tight">
                +{data.weeklyHarvestCount}
              </span>
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                từ mới
              </span>
              <Flame className="w-4 h-4 text-amber-500 fill-amber-500 inline ml-0.5" />
            </div>

            <span className="text-[11px] text-slate-400 dark:text-slate-500 flex items-center gap-1">
              <Clock className="w-3 h-3 text-slate-400" />
              <span>Lần cuối: {data.lastStudiedDateText}</span>
            </span>
          </div>
        </div>

        {/* 3. Video cá nhân tự nạp */}
        <div className="p-3.5 rounded-xl bg-slate-50/80 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-700 dark:text-slate-200">
              Video cá nhân tự nạp
            </span>
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              {data.uploadedVideosCount} video ({data.uploadedTotalDurationText})
            </span>
          </div>

          {/* Tag trạng thái AI */}
          <div className="flex items-center gap-2 pt-0.5">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/60">
              <CheckCircle2 className="w-3 h-3 text-[#10B981]" />
              <span>{data.aiReadyCount} Sẵn sàng</span>
            </span>

            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800/60">
              <Loader2 className="w-3 h-3 text-amber-500 animate-spin" />
              <span>{data.aiProcessingCount} Đang xử lý AI</span>
            </span>
          </div>
        </div>
      </div>

      {/* Footer Actions: Hàng 2 nút bấm nhỏ */}
      <div className="grid grid-cols-2 gap-2.5 pt-1">
        <button
          type="button"
          onClick={() => router.push("/upload")}
          className={cn(
            "min-h-[38px] px-3 py-2 rounded-xl",
            "bg-[#5B8267] hover:bg-[#476852] text-white",
            "text-xs font-bold inline-flex items-center justify-center gap-1.5",
            "transition-all duration-150 shadow-xs active:scale-95"
          )}
          title="Tải video bài học mới lên để AI bóc tách"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Nhập video mới</span>
        </button>

        <button
          type="button"
          onClick={() => router.push("/my-videos")}
          className={cn(
            "min-h-[38px] px-3 py-2 rounded-xl",
            "bg-slate-100 hover:bg-slate-200/90 dark:bg-slate-800 dark:hover:bg-slate-700",
            "text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700",
            "text-xs font-bold inline-flex items-center justify-center gap-1.5",
            "transition-all duration-150 active:scale-95"
          )}
          title="Mở danh sách video cá nhân của bạn"
        >
          <span>Quản lý video của tôi</span>
          <ArrowRight className="w-3 h-3" />
        </button>
      </div>
    </section>
  );
}

// ============================================================================
// THẺ 2 (4/12 CỘT): VỐN TỪ THU HOẠCH & CẤP ĐỘ JLPT
// ============================================================================

export function F1VocabJlptCard({
  data = DEFAULT_F1_SECTION_DATA,
  className,
  onFilterJlptLevel,
}: {
  data?: F1DashboardSectionData;
  className?: string;
  onFilterJlptLevel?: (level: JlptLevel) => void;
}) {
  const router = useRouter();

  const handleLevelClick = (level: JlptLevel) => {
    if (onFilterJlptLevel) {
      onFilterJlptLevel(level);
    } else {
      router.push(`/srs/items?level=${level}`);
    }
  };

  return (
    <section
      className={cn(
        "rounded-2xl p-5 sm:p-6",
        "bg-white dark:bg-[#111923]",
        "border border-slate-200/80 dark:border-slate-800",
        "shadow-sm flex flex-col justify-between gap-5 h-full",
        "transition-colors",
        className
      )}
    >
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-xl bg-emerald-500/10 dark:bg-emerald-500/20 text-[#10B981] border border-[#10B981]/20 flex items-center justify-center shrink-0">
            <BookOpen className="w-4 h-4 text-[#10B981]" />
          </span>
          <h2 className="text-sm sm:text-base font-bold text-slate-800 dark:text-[#F8FAFC] tracking-tight">
            Vốn từ Thu hoạch & Cấp độ
          </h2>
        </div>

        {/* 1. Tổng vốn từ đã lưu */}
        <div className="p-3.5 rounded-xl bg-slate-50/80 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800 space-y-1">
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
            Tổng vốn từ đã lưu
          </span>
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl sm:text-3xl font-black text-[#10B981] tabular-nums tracking-tight">
              {data.totalSavedWords}
            </span>
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
              từ
            </span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-[#94A3B8] leading-tight pt-0.5">
            Lĩnh vực chủ đạo:{" "}
            <strong className="text-[#F59E0B] font-bold">
              {data.topCategoryName}
            </strong>{" "}
            (Chiếm {data.topCategoryPercentage}% tổng số từ)
          </p>
        </div>

        {/* 2. Phân bổ theo 5 cấp độ JLPT (Clickable Rows) */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-700 dark:text-slate-200">
              Phân bổ JLPT (Bấm cấp độ để lọc)
            </span>
            <span className="text-[11px] text-slate-400 dark:text-slate-500">
              /srs/items
            </span>
          </div>

          <div className="space-y-1.5">
            {data.jlptDistribution.map((item) => {
              const config = JLPT_COLOR_MAP[item.level];
              const isTop = item.level === "N3";

              return (
                <button
                  key={item.level}
                  type="button"
                  onClick={() => handleLevelClick(item.level)}
                  className={cn(
                    "w-full p-2 rounded-xl border text-left",
                    "bg-slate-50/70 dark:bg-slate-900/50",
                    "border-slate-200/60 dark:border-slate-800",
                    "hover:border-indigo-400 dark:hover:border-indigo-500/80",
                    "hover:bg-indigo-50/40 dark:hover:bg-slate-800/80",
                    "transition-all duration-150 cursor-pointer group",
                    "flex items-center justify-between gap-3 text-xs",
                    "focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                  )}
                  title={`Xem danh sách từ vựng cấp độ ${item.level}`}
                >
                  {/* Left: Level Pill & Progress bar */}
                  <div className="flex items-center gap-2.5 flex-1 min-w-0">
                    <span
                      className={cn(
                        "w-7 h-6 rounded-md text-[11px] font-black flex items-center justify-center shrink-0 border",
                        config.badgeBg,
                        config.textClass,
                        config.borderClass
                      )}
                    >
                      {item.level}
                    </span>

                    {/* Mini Progress Bar */}
                    <div className="flex-1 h-2 rounded-full bg-slate-200/70 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={cn(
                          "h-full rounded-full transition-all duration-300",
                          config.bgClass
                        )}
                        style={{ width: `${Math.max(item.percentage, 2)}%` }}
                      />
                    </div>
                  </div>

                  {/* Right: Count, Percentage & Tag */}
                  <div className="flex items-center gap-2 shrink-0">
                    {isTop && (
                      <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-[#10B981] text-white tracking-tight">
                        Học nhiều nhất
                      </span>
                    )}

                    <span className="text-xs font-bold text-slate-800 dark:text-[#F8FAFC] tabular-nums">
                      {item.count} từ
                    </span>

                    <span className="text-[11px] text-slate-400 dark:text-slate-500 tabular-nums w-8 text-right">
                      ({item.percentage}%)
                    </span>

                    <ExternalLink className="w-3 h-3 text-slate-400 group-hover:text-indigo-500 transition-colors" />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

// ============================================================================
// THẺ 3 (4/12 CỘT): TOP VIDEO BỘI THU TỪ VỰNG
// ============================================================================

export function F1TopHarvestVideosCard({
  topVideos = DEFAULT_F1_SECTION_DATA.topVideos,
  className,
  onOpenVideo,
}: {
  topVideos?: HarvestedVideoSummary[];
  className?: string;
  onOpenVideo?: (videoId: string) => void;
}) {
  const router = useRouter();

  const handleOpenVideo = (videoId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (onOpenVideo) {
      onOpenVideo(videoId);
    } else {
      router.push(`/videos/${videoId}`);
    }
  };

  return (
    <TooltipProvider delayDuration={100}>
      <section
        className={cn(
          "rounded-2xl p-5 sm:p-6",
          "bg-white dark:bg-[#111923]",
          "border border-slate-200/80 dark:border-slate-800",
          "shadow-sm flex flex-col justify-between gap-4 h-full",
          "transition-colors",
          className
        )}
      >
        <div className="space-y-3.5">
          {/* Header */}
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-amber-500/10 dark:bg-amber-500/20 text-amber-600 border border-amber-500/20 flex items-center justify-center shrink-0">
              <Clapperboard className="w-4 h-4 text-amber-600" />
            </span>
            <h2 className="text-sm sm:text-base font-bold text-slate-800 dark:text-[#F8FAFC] tracking-tight">
              Top video lưu nhiều từ nhất
            </h2>
          </div>

          {/* Top 4 Video Cards */}
          <div className="space-y-2">
            {topVideos.slice(0, 4).map((video) => {
              return (
                <div
                  key={video.id}
                  className={cn(
                    "group p-2.5 rounded-xl border",
                    "bg-slate-50/80 dark:bg-slate-900/50",
                    "border-slate-200/70 dark:border-slate-800",
                    "hover:border-indigo-300 dark:hover:border-indigo-600/50",
                    "hover:bg-indigo-50/30 dark:hover:bg-slate-800/60",
                    "transition-all duration-150 space-y-1.5"
                  )}
                >
                  {/* Top Line: Title & Badge */}
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="text-xs sm:text-sm font-bold text-slate-800 dark:text-[#F8FAFC] group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors truncate min-w-0"
                      title={video.title}
                    >
                      {video.title}
                    </span>

                    {/* Badge +X từ */}
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/60 shrink-0 tabular-nums">
                      +{video.savedWordsCount} từ
                    </span>
                  </div>

                  {/* Bottom Line: Word chips with Tooltip + Action Button */}
                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/50 dark:border-slate-800/60">
                    {/* Word chips with Hover Tooltip Popover */}
                    <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                      {video.sampleWords.map((word, wIdx) => (
                        <Tooltip key={wIdx}>
                          <TooltipTrigger asChild>
                            <span
                              className={cn(
                                "inline-flex items-center px-2 py-0.5 rounded-md text-[11px]",
                                "bg-white dark:bg-slate-800",
                                "border border-slate-200/80 dark:border-slate-700/80",
                                "hover:border-indigo-400 dark:hover:border-indigo-500",
                                "text-slate-800 dark:text-slate-200 font-japanese font-bold",
                                "cursor-help transition-all shadow-2xs select-none"
                              )}
                            >
                              {word.expression}
                            </span>
                          </TooltipTrigger>
                          <TooltipContent
                            side="top"
                            className="bg-slate-900 dark:bg-black border border-slate-700 text-xs px-2.5 py-1.5 rounded-lg shadow-xl"
                          >
                            <div className="font-sans flex items-baseline gap-1">
                              <span className="font-japanese font-bold text-emerald-400">
                                {word.reading}
                              </span>
                              <span className="text-slate-300">: {word.meaning}</span>
                            </div>
                          </TooltipContent>
                        </Tooltip>
                      ))}
                    </div>

                    {/* Action Button: [Mở video học lại ↗] */}
                    <button
                      type="button"
                      onClick={(e) => handleOpenVideo(video.id, e)}
                      className={cn(
                        "min-h-[28px] px-2.5 py-1 rounded-lg shrink-0",
                        "bg-indigo-50 hover:bg-[#6366F1] text-[#6366F1] hover:text-white",
                        "dark:bg-indigo-950/70 dark:hover:bg-[#6366F1] dark:text-indigo-300 dark:hover:text-white",
                        "border border-indigo-200/80 dark:border-indigo-800/80 hover:border-[#6366F1] dark:hover:border-[#6366F1]",
                        "text-[11px] font-bold inline-flex items-center gap-1.5",
                        "transition-all duration-150 shadow-2xs hover:shadow-xs active:scale-95 ml-auto"
                      )}
                      title={`Mở video ${video.title} để học lại`}
                    >
                      <Play className="w-2.5 h-2.5 fill-current shrink-0" />
                      <span>Mở video học lại</span>
                      <ExternalLink className="w-3 h-3 shrink-0 opacity-80" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </TooltipProvider>
  );
}

// ============================================================================
// MAIN COMPONENT: 3-BENTO GRID (4 - 4 - 4 CỘT)
// ============================================================================

export function VideoLearningSummaryCard({
  data = DEFAULT_F1_SECTION_DATA,
  isLoading = false,
  className,
  onOpenVideo,
  onFilterJlptLevel,
}: VideoLearningSummaryCardProps) {
  // Skeleton Loading State
  if (isLoading) {
    return (
      <div
        aria-label="Đang tải thống kê video"
        className={cn(
          "grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch w-full animate-pulse",
          className
        )}
      >
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="rounded-2xl p-6 bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 space-y-4 min-h-[360px]"
          >
            <div className="h-6 w-44 bg-slate-200 dark:bg-slate-700/60 rounded-md" />
            <div className="h-20 w-full bg-slate-100 dark:bg-slate-800/60 rounded-xl" />
            <div className="h-20 w-full bg-slate-100 dark:bg-slate-800/60 rounded-xl" />
            <div className="h-10 w-full bg-slate-200 dark:bg-slate-700/60 rounded-xl" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div
      className={cn(
        "grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch w-full",
        className
      )}
    >
      {/* THẺ 1: HOẠT ĐỘNG KHAI THÁC VIDEO (4/12 CỘT) */}
      <F1VideoActivityCard data={data} />

      {/* THẺ 2: VỐN TỪ THU HOẠCH & CẤP ĐỘ JLPT (4/12 CỘT) */}
      <F1VocabJlptCard
        data={data}
        onFilterJlptLevel={onFilterJlptLevel}
      />

      {/* THẺ 3: TOP VIDEO BỘI THU TỪ VỰNG (4/12 CỘT) */}
      <F1TopHarvestVideosCard
        topVideos={data.topVideos}
        onOpenVideo={onOpenVideo}
      />
    </div>
  );
}

export default VideoLearningSummaryCard;
