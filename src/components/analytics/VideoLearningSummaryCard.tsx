"use client";

import React from "react";
import { useRouter } from "next/navigation";
import {
  Tv,
  BookOpen,
  Clapperboard,
  ArrowRight,
  Clock,
  CheckCircle2,
  Loader2,
  XCircle,
  Plus,
  Play,
  ExternalLink,
  Compass,
  FolderTree,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { F1VideoLearningSummaryDto } from "@/types/learner-analytics";
import type { WatchedVocabulary } from "@/services/watched-vocabulary";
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

export interface VideoTopicDistributionItem {
  id: string;
  name: string;
  count: number;
  percentage: number;
  icon?: string;
  colorHex?: string;
  bgClass?: string;
  badgeBg?: string;
  textClass?: string;
  borderClass?: string;
}

export interface F1DashboardSectionData {
  // Thẻ 1: Học tập qua Video
  exploredVideosCount: number; // 48
  avgWordsPerVideo: number; // 3.3
  weeklyHarvestCount: number; // 18
  weeklyGrowthPercentage?: number; // 25
  weeklyGrowthCount?: number; // 4 (tăng 4 từ so với tuần trước)
  lastStudiedDateText: string; // "Hôm qua (21/11)"
  uploadedVideosCount: number; // 4
  uploadedTotalDurationText: string; // "45p 30s"
  aiReadyCount: number; // 3
  aiProcessingCount: number; // 1
  rejectedCount?: number; // 0

  // Thẻ 2: Chủ đề & Lĩnh vực Video
  totalSavedWords: number; // 156
  totalTopicsCount?: number; // 6
  topCategoryName: string; // "IT & Phát triển phần mềm"
  topCategoryPercentage: number; // 58
  topicDistribution?: VideoTopicDistributionItem[];
  jlptDistribution?: JlptDistributionItem[];

  // Thẻ 3: Video có từ bạn đã lưu
  topVideos: HarvestedVideoSummary[];
}

// Backward-compatible type aliases
export type VideoLearningSummaryData = F1DashboardSectionData;
export type VideoHarvestItem = HarvestedVideoSummary;
export type SampleHarvestedWord = SampleWordItem;

export interface VideoLearningSummaryCardProps {
  data?: F1DashboardSectionData | F1VideoLearningSummaryDto;
  vocabulary: WatchedVocabulary | "loading" | "error";
  retryHistory: () => void;
  isLoading?: boolean;
  className?: string;
  onOpenVideo?: (videoId: string) => void;
  onFilterJlptLevel?: (level: JlptLevel) => void;
  onSelectTopic?: (topicId: string) => void;
}

export const EMPTY_F1_SECTION_DATA: F1DashboardSectionData = {
  exploredVideosCount: 0,
  avgWordsPerVideo: 0,
  weeklyHarvestCount: 0,
  weeklyGrowthPercentage: 0,
  weeklyGrowthCount: 0,
  lastStudiedDateText: "Chưa học",
  uploadedVideosCount: 0,
  uploadedTotalDurationText: "0p 00s",
  aiReadyCount: 0,
  aiProcessingCount: 0,
  rejectedCount: undefined,
  totalSavedWords: 0,
  totalTopicsCount: 0,
  topCategoryName: "Chưa có dữ liệu",
  topCategoryPercentage: 0,
  topicDistribution: [],
  jlptDistribution: [
    { level: "N5", count: 0, percentage: 0 },
    { level: "N4", count: 0, percentage: 0 },
    { level: "N3", count: 0, percentage: 0 },
    { level: "N2", count: 0, percentage: 0 },
    { level: "N1", count: 0, percentage: 0 },
  ],
  topVideos: [],
};

function formatVietnameseStudyDate(iso?: string | null): string {
  if (!iso) return "Chưa học";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Chưa học";
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const targetStart = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diffDays = Math.round((todayStart - targetStart) / 86_400_000);
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  if (diffDays === 0) return `Hôm nay (${dd}/${mm})`;
  if (diffDays === 1) return `Hôm qua (${dd}/${mm})`;
  return `${dd}/${mm}/${d.getFullYear()}`;
}

function formatTotalDurationText(totalSeconds?: number): string {
  if (!totalSeconds || totalSeconds <= 0) return "0p 00s";
  const mins = Math.floor(totalSeconds / 60);
  const secs = Math.floor(totalSeconds % 60);
  return `${mins}p ${String(secs).padStart(2, "0")}s`;
}

export function normalizeF1VideoData(
  raw?: F1DashboardSectionData | F1VideoLearningSummaryDto
): F1DashboardSectionData {
  if (!raw) return EMPTY_F1_SECTION_DATA;
  if ("lastStudiedDateText" in raw && "uploadedTotalDurationText" in raw) {
    return raw;
  }
  const dto = raw as F1VideoLearningSummaryDto;
  return {
    exploredVideosCount: dto.exploredVideosCount ?? 0,
    avgWordsPerVideo: dto.avgWordsPerVideo ?? 0,
    weeklyHarvestCount: dto.weeklyHarvestCount ?? 0,
    weeklyGrowthPercentage: dto.weeklyGrowthPercentage ?? undefined,
    weeklyGrowthCount: dto.weeklyGrowthCount ?? 0,
    lastStudiedDateText: formatVietnameseStudyDate(dto.lastStudiedAt),
    uploadedVideosCount: dto.uploadedVideosCount ?? 0,
    uploadedTotalDurationText: formatTotalDurationText(dto.uploadedTotalDurationSeconds),
    aiReadyCount: dto.aiReadyCount ?? 0,
    aiProcessingCount: dto.aiProcessingCount ?? 0,
    rejectedCount:
      typeof dto.rejectedCount === "number" ? dto.rejectedCount : undefined,
    totalSavedWords: dto.totalSavedWords ?? 0,
    totalTopicsCount: dto.totalTopicsCount ?? (dto.topicDistribution?.length ?? 0),
    topCategoryName: dto.topCategoryName || "Chưa có dữ liệu",
    topCategoryPercentage: dto.topCategoryPercentage ?? 0,
    topicDistribution: (dto.topicDistribution ?? []).map((t) => ({
      id: t.id,
      name: t.name,
      count: t.count,
      percentage: t.percentage,
      colorHex: t.themeColor || undefined,
    })),
    jlptDistribution: (dto.jlptDistribution ?? []).filter(
      (j): j is JlptDistributionItem => /^N[1-5]$/.test(j.level)
    ),
    topVideos: (dto.exploredVideosCount > 0 ? dto.topVideos ?? [] : []).map((v) => ({
      id: v.id,
      title: v.title,
      savedWordsCount: v.savedWordsCount,
      sampleWords: (v.sampleWords ?? []).map((w) => ({
        expression: w.expression,
        reading: w.reading ?? "",
        meaning: w.meaning,
      })),
    })),
  };
}

// ============================================================================
// Empty Safe Fallback (used strictly when no data prop is supplied)
// ============================================================================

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
  data = EMPTY_F1_SECTION_DATA,
  watchedAverage,
  className,
  embedded = false,
  headerRight,
}: {
  data?: F1DashboardSectionData;
  watchedAverage?: number | null;
  className?: string;
  embedded?: boolean;
  headerRight?: React.ReactNode;
}) {
  const router = useRouter();
  const weeklyGrowth = data.weeklyGrowthCount ?? 0;

  return (
    <section
      className={cn(
        embedded
          ? "flex flex-col justify-between gap-3.5 h-full"
          : "rounded-2xl p-4 sm:p-5 bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col justify-between gap-3.5 h-full transition-colors",
        className
      )}
    >
      <div className="space-y-2.5">
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-7 h-7 rounded-lg bg-indigo-500/10 dark:bg-indigo-500/20 text-[#6366F1] border border-[#6366F1]/20 flex items-center justify-center shrink-0">
              <Tv className="w-3.5 h-3.5 text-[#6366F1]" />
            </span>
            <h2 className="text-sm font-bold text-slate-800 dark:text-[#F8FAFC] tracking-tight truncate">
              Học tập qua Video
            </h2>
          </div>
          {headerRight}
        </div>

        {/* 1. Video bài giảng đã học */}
        <div className="p-3 sm:p-3.5 rounded-xl bg-slate-50/80 dark:bg-[#0e161e]/60 border border-slate-200/70 dark:border-slate-800 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
              Video đã học từ trước đến nay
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
            {data.exploredVideosCount === 0 ? "Chưa có lịch sử học" : watchedAverage != null
              ? `TB ${watchedAverage} từ đã lưu/video đã xem` : "—"}
          </span>
        </div>

        {/* 2. Từ mới đã lưu (7 ngày qua) */}
        <div className="p-3 sm:p-3.5 rounded-xl bg-slate-50/80 dark:bg-[#0e161e]/60 border border-slate-200/70 dark:border-slate-800 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Từ mới đã lưu (7 ngày qua)
            </span>
            <span
              className={cn(
                "inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold border tabular-nums",
                weeklyGrowth > 0
                  ? "bg-[#f3f7f4] dark:bg-[#5B8267]/25 text-[#395342] dark:text-[#b5dec0] border-[#c7dccd] dark:border-[#7da78c]/50"
                  : weeklyGrowth < 0
                  ? "bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200/70 dark:border-rose-800/60"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-slate-700"
              )}
              title={
                weeklyGrowth > 0
                  ? `Tăng ${weeklyGrowth} từ so với 7 ngày trước`
                  : weeklyGrowth < 0
                  ? `Giảm ${Math.abs(weeklyGrowth)} từ so với 7 ngày trước`
                  : "Không đổi so với 7 ngày trước"
              }
            >
              {weeklyGrowth > 0
                ? `↑ ${weeklyGrowth} từ`
                : weeklyGrowth < 0
                ? `↓ ${Math.abs(weeklyGrowth)} từ`
                : "0 từ"}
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
            </div>

            <span className="text-[11px] text-slate-400 dark:text-slate-500 flex items-center gap-1">
              <Clock className="w-3 h-3 text-slate-400" />
              <span>Xem video lần cuối · {data.lastStudiedDateText}</span>
            </span>
          </div>
        </div>

        {/* 3. Video cá nhân */}
        <div className="p-3 sm:p-3.5 rounded-xl bg-slate-50/80 dark:bg-[#0e161e]/60 border border-slate-200/70 dark:border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-700 dark:text-slate-200 text-xs">
              Video cá nhân
            </span>
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              {data.uploadedVideosCount} video ({data.uploadedTotalDurationText})
            </span>
          </div>

          {/* Tag trạng thái AI */}
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[#f3f7f4] dark:bg-[#5B8267]/25 text-[#395342] dark:text-[#b5dec0] border border-[#c7dccd] dark:border-[#7da78c]/50">
              <CheckCircle2 className="w-3 h-3 text-[#5B8267] dark:text-[#a3c4ad]" />
              <span>{data.aiReadyCount} Sẵn sàng</span>
            </span>

            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800/60">
              <Loader2 className={cn("w-3 h-3 text-amber-500", data.aiProcessingCount > 0 && "animate-spin")} />
              <span>{data.aiProcessingCount} Đang xử lý</span>
            </span>

            {typeof data.rejectedCount === "number" && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200/70 dark:border-rose-800/60">
                <XCircle className="w-3 h-3 text-rose-500" />
                <span>{data.rejectedCount} Bị từ chối</span>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Footer Actions: Hàng 2 nút bấm */}
      <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800/80">
        <button
          type="button"
          onClick={() => router.push("/upload")}
          className={cn(
            "min-h-[36px] px-3 py-2 rounded-xl",
            "bg-[#5B8267] hover:bg-[#476852] text-white",
            "text-xs font-bold inline-flex items-center justify-center gap-1.5",
            "transition-all duration-150 shadow-2xs active:scale-95 cursor-pointer"
          )}
          title="Tải video bài học mới lên để AI bóc tách"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Nhập video</span>
        </button>

        <button
          type="button"
          onClick={() => router.push("/my-videos")}
          className={cn(
            "min-h-[36px] px-3 py-2 rounded-xl",
            "bg-slate-100 hover:bg-slate-200/90 dark:bg-slate-800 dark:hover:bg-slate-700",
            "text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700",
            "text-xs font-bold inline-flex items-center justify-center gap-1.5",
            "transition-all duration-150 active:scale-95 cursor-pointer"
          )}
          title="Mở danh sách video cá nhân của bạn"
        >
          <span>Quản lý video</span>
          <ArrowRight className="w-3 h-3" />
        </button>
      </div>
    </section>
  );
}

// ============================================================================
// THẺ 2: CHỦ ĐỀ & THỂ LOẠI VIDEO
// ============================================================================

export function F1VideoTopicsCard({
  data = EMPTY_F1_SECTION_DATA,
  className,
  onSelectTopic,
}: {
  data?: F1DashboardSectionData;
  className?: string;
  onSelectTopic?: (topicId: string) => void;
}) {
  const router = useRouter();
  const topics = data.topicDistribution ?? [];

  const handleTopicClick = (item: VideoTopicDistributionItem) => {
    if (onSelectTopic) {
      onSelectTopic(item.id);
    } else {
      const params = new URLSearchParams();
      params.set("contentCategoryId", item.id);
      params.set("categoryName", item.name);
      router.push(`/videos/categories?${params.toString()}`);
    }
  };

  return (
    <section
      className={cn(
        "rounded-2xl p-4 sm:p-5",
        "bg-white dark:bg-[#111923]",
        "border border-slate-200/80 dark:border-slate-800",
        "shadow-sm flex flex-col justify-between gap-3.5 h-full",
        "transition-colors",
        className
      )}
    >
      <div className="space-y-2.5">
        {/* Header - Sử dụng FolderTree đồng bộ với trang Thể loại Video */}
        <div className="flex items-center gap-2">
          <span className="w-7 h-7 rounded-lg bg-[#5B8267]/10 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#a3c4ad] border border-[#5B8267]/20 dark:border-[#7da78c]/45 flex items-center justify-center shrink-0">
            <FolderTree className="w-3.5 h-3.5 text-[#5B8267] dark:text-[#a3c4ad]" />
          </span>
          <h2 className="text-sm font-bold text-slate-800 dark:text-[#F8FAFC] tracking-tight">
            Chủ đề video liên quan đến từ đã lưu
          </h2>
        </div>

        {/* 1. Tổng từ vựng theo chủ đề */}
        <div className="p-3 sm:p-3.5 rounded-xl bg-slate-50/80 dark:bg-[#0e161e]/60 border border-slate-200/70 dark:border-slate-800 space-y-1.5">
          <div className="flex items-center justify-between">
            <div className="flex items-baseline gap-1.5">
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                Tổng số từ đã lưu
              </span>
              <span className="text-2xl sm:text-3xl font-black text-[#5B8267] dark:text-[#a3c4ad] tabular-nums tracking-tight">
                {data.totalSavedWords}
              </span>
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                từ
              </span>
            </div>

            <span className="text-[11px] font-bold text-[#395342] dark:text-[#b5dec0] bg-[#f3f7f4] dark:bg-[#5B8267]/25 px-2 py-0.5 rounded-md border border-[#c7dccd] dark:border-[#7da78c]/50">
              {data.totalTopicsCount ?? (data.topicDistribution?.length ?? 0)} chủ đề
            </span>
          </div>

          <p className="text-[11px] text-slate-500 dark:text-[#94A3B8] leading-tight truncate">
            Chủ đạo:{" "}
            <strong className="text-[#F59E0B] font-bold">
              {data.topCategoryName}
            </strong>
          </p>
        </div>

        {/* 2. 4 Thể loại Video dạng Nút Bấm Tương Tác (Tăng kích thước để fit khoảng trống) */}
        <div className="space-y-2">
          {topics.length > 0 && (
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Hiển thị {topics.length}/{data.totalTopicsCount ?? topics.length} chủ đề. Chỉ tính từ gắn được với chủ đề video.
            </p>
          )}
          {topics.length === 0 && (
            <div className="py-5 px-3 rounded-xl bg-slate-50/70 dark:bg-[#0e161e]/50 border border-dashed border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500 dark:text-slate-400">
              Chưa có từ vựng nào theo chủ đề video.
            </div>
          )}
          {topics.map((item) => {
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleTopicClick(item)}
                className={cn(
                  "w-full min-h-[44px] sm:min-h-[46px] px-3.5 py-2.5 rounded-xl border text-left",
                  "bg-slate-50/70 dark:bg-[#0e161e]/50",
                  "border-slate-200/60 dark:border-slate-800",
                  "hover:border-[#5B8267] dark:hover:border-[#7da78c]",
                  "hover:bg-[#5B8267]/5 dark:hover:bg-[#5B8267]/20",
                  "hover:shadow-xs",
                  "transition-all duration-150 cursor-pointer group",
                  "flex items-center justify-between gap-3 text-xs",
                  "focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40"
                )}
                title={`Khám phá video và từ vựng thể loại ${item.name}`}
              >
                {/* Left: Tên thể loại (Không dùng icon, đồng bộ phong cách với trang thể loại video) */}
                <span className="text-xs sm:text-[13px] font-bold text-slate-800 dark:text-slate-100 truncate min-w-0 flex-1 group-hover:text-[#5B8267] dark:group-hover:text-[#a3c4ad] transition-colors">
                  {item.name}
                </span>

                {/* Right: Số từ & Arrow điều hướng */}
                <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
                  <span className="text-xs sm:text-[13px] font-bold text-slate-800 dark:text-[#F8FAFC] tabular-nums">
                    {item.count} từ
                  </span>

                  <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#5B8267] dark:group-hover:text-[#a3c4ad] group-hover:translate-x-0.5 transition-transform shrink-0" />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Footer Action: Nút lớn xem chi tiết các thể loại video */}
      <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
        <button
          type="button"
          onClick={() => router.push("/videos/categories")}
          className="w-full min-h-[36px] py-2 px-3 rounded-xl font-bold text-xs bg-slate-100 hover:bg-[#5B8267]/10 dark:bg-slate-800/80 dark:hover:bg-[#5B8267]/25 text-[#2D3436] hover:text-[#5B8267] dark:text-slate-100 dark:hover:text-[#b5dec0] border border-slate-200/80 dark:border-slate-700/80 transition-all flex items-center justify-center gap-2 group shadow-2xs cursor-pointer"
        >
          <FolderTree className="w-3.5 h-3.5 text-[#5B8267] dark:text-[#a3c4ad]" />
          <span>Chi tiết các thể loại video</span>
          <ArrowRight className="w-3 h-3 text-slate-400 group-hover:text-[#5B8267] dark:group-hover:text-[#a3c4ad] group-hover:translate-x-0.5 transition-transform" />
        </button>
      </div>
    </section>
  );
}

// Backward-compatible alias
export const F1VocabJlptCard = F1VideoTopicsCard;

// ============================================================================
// THẺ 3 (4/12 CỘT): TOP VIDEO BỘI THU TỪ VỰNG
// ============================================================================

export function F1TopHarvestVideosCard({
  topVideos = EMPTY_F1_SECTION_DATA.topVideos,
  status,
  retryHistory,
  className,
  onOpenVideo,
}: {
  topVideos?: HarvestedVideoSummary[];
  status?: "loading" | "error";
  retryHistory?: () => void;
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
          "rounded-2xl p-4 sm:p-5",
          "bg-white dark:bg-[#111923]",
          "border border-slate-200/80 dark:border-slate-800",
          "shadow-sm flex flex-col justify-between gap-3.5 h-full",
          "transition-colors",
          className
        )}
      >
        <div className="space-y-2.5">
          {/* Header */}
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-amber-500/10 dark:bg-amber-500/20 text-amber-600 border border-amber-500/20 flex items-center justify-center shrink-0">
              <Clapperboard className="w-3.5 h-3.5 text-amber-600" />
            </span>
            <h2 className="text-sm font-bold text-slate-800 dark:text-[#F8FAFC] tracking-tight">
              Video đã xem có nhiều từ đã lưu nhất
            </h2>
          </div>

          {topVideos.length > 0 && (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Chỉ tính từ đã gặp trong đoạn bạn xem. Mỗi nghĩa được tính một lần trong mỗi video.
            </p>
          )}
          <div className="space-y-2">
            {status === "loading" && <p role="status" className="text-sm">Đang đối chiếu lịch sử xem…</p>}
            {status === "error" && (
              <p role="alert" className="text-sm text-amber-700 dark:text-amber-300">
                Không tải được lịch sử xem.{" "}
                <button type="button" className="underline" onClick={retryHistory}>Thử lại</button>
              </p>
            )}
            {!status && topVideos.length === 0 && (
              <div className="py-8 px-4 rounded-xl bg-slate-50/70 dark:bg-[#0e161e]/50 border border-dashed border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500 dark:text-slate-400">
                Chưa ghi nhận từ đã lưu nào trong các đoạn video bạn đã xem.
              </div>
            )}
            {topVideos.slice(0, 4).map((video) => {
              return (
                <div
                  key={video.id}
                  className={cn(
                    "group p-2.5 sm:p-3 rounded-xl border",
                    "bg-slate-50/80 dark:bg-[#0e161e]/50",
                    "border-slate-200/70 dark:border-slate-800",
                    "hover:border-indigo-300 dark:hover:border-indigo-600/50",
                    "hover:bg-indigo-50/30 dark:hover:bg-slate-800/60",
                    "transition-all duration-150 space-y-1.5"
                  )}
                >
                  {/* Top Line: Title & Badge */}
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="text-xs sm:text-[13px] font-bold text-slate-800 dark:text-[#F8FAFC] group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors truncate min-w-0"
                      title={video.title}
                    >
                      {video.title}
                    </span>

                    {/* Badge +X từ */}
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#f3f7f4] dark:bg-[#5B8267]/25 text-[#395342] dark:text-[#b5dec0] border border-[#c7dccd] dark:border-[#7da78c]/50 shrink-0 tabular-nums">
                      {video.savedWordsCount} từ trùng khớp
                    </span>
                  </div>

                  {/* Bottom Line: Word chips with Tooltip + Action Button */}
                  <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-200/50 dark:border-slate-800/60">
                    {/* Word chips with Hover Tooltip Popover */}
                    <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                      {video.sampleWords.map((word, wIdx) => (
                        <Tooltip key={wIdx}>
                          <TooltipTrigger asChild>
                            <span
                              className={cn(
                                "inline-flex items-center px-2 py-0.5 rounded-md text-[11px] max-w-[120px] sm:max-w-[140px] truncate",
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
                              <span className="font-japanese font-bold text-[#a3c4ad]">
                                {word.reading}
                              </span>
                              <span className="text-slate-300">: {word.meaning}</span>
                            </div>
                          </TooltipContent>
                        </Tooltip>
                      ))}
                    </div>

                    {/* Action Button: [Xem video] */}
                    <button
                      type="button"
                      onClick={(e) => handleOpenVideo(video.id, e)}
                      className={cn(
                        "min-h-[26px] sm:min-h-[28px] px-2.5 py-1 rounded-lg shrink-0",
                        "bg-indigo-50 hover:bg-[#6366F1] text-[#6366F1] hover:text-white",
                        "dark:bg-indigo-950/70 dark:hover:bg-[#6366F1] dark:text-indigo-300 dark:hover:text-white",
                        "border border-indigo-200/80 dark:border-indigo-800/80 hover:border-[#6366F1] dark:hover:border-[#6366F1]",
                        "text-[11px] font-bold inline-flex items-center gap-1.5",
                        "transition-all duration-150 shadow-2xs hover:shadow-xs active:scale-95 ml-auto cursor-pointer"
                      )}
                      title={`Xem video ${video.title}`}
                    >
                      <Play className="w-2.5 h-2.5 sm:w-3 sm:h-3 fill-current shrink-0" />
                      <span>Xem video</span>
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
// MAIN COMPONENT: BENTO F1 WORKSPACE
// Cả 3 Thẻ Ngang Hàng Nhau (3 Cột: lg:grid-cols-3)
// Thẻ 1: Học tập qua Video
// Thẻ 2: Chủ đề & Thể loại Video
// Thẻ 3: Video có từ bạn đã lưu
// ============================================================================

export function VideoLearningSummaryCard({
  data,
  vocabulary,
  retryHistory,
  isLoading = false,
  className,
  onOpenVideo,
  onFilterJlptLevel,
  onSelectTopic,
}: VideoLearningSummaryCardProps) {
  const normalizedData = normalizeF1VideoData(data);

  // Skeleton Loading State
  if (isLoading) {
    return (
      <div
        className={cn(
          "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch w-full animate-pulse",
          className
        )}
      >
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="rounded-2xl p-4 sm:p-5 bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 space-y-3 min-h-[320px]"
          >
            <div className="h-5 w-40 bg-slate-200 dark:bg-slate-700/60 rounded-md" />
            <div className="h-16 w-full bg-slate-100 dark:bg-slate-800/60 rounded-xl" />
            <div className="h-16 w-full bg-slate-100 dark:bg-slate-800/60 rounded-xl" />
            <div className="h-8 w-full bg-slate-200 dark:bg-slate-700/60 rounded-lg" />
          </div>
        ))}
      </div>
    );
  }

  if (!data) {
    return (
      <p role="status" className="text-sm text-slate-500 dark:text-slate-400">
        Chưa tải được thống kê học qua video.
      </p>
    );
  }

  return (
    <div
      className={cn(
        "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch w-full",
        className
      )}
    >
      {/* THẺ 1: HỌC TẬP QUA VIDEO (1/3 CỘT) */}
      <F1VideoActivityCard
        data={normalizedData}
        watchedAverage={typeof vocabulary === "object" ? vocabulary.avgWordsPerVideo : null}
      />

      {/* THẺ 2: CHỦ ĐỀ & THỂ LOẠI VIDEO (1/3 CỘT) */}
      <F1VideoTopicsCard
        data={normalizedData}
        onSelectTopic={onSelectTopic}
      />

      {/* THẺ 3: TOP VIDEO LƯU NHIỀU TỪ NHẤT (1/3 CỘT) */}
      <F1TopHarvestVideosCard
        topVideos={typeof vocabulary === "object" ? vocabulary.topVideos : []}
        status={typeof vocabulary === "string" ? vocabulary : undefined}
        retryHistory={retryHistory}
        onOpenVideo={onOpenVideo}
      />
    </div>
  );
}

export default VideoLearningSummaryCard;
