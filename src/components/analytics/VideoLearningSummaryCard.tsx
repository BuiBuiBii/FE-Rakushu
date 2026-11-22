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
  Compass,
  Laptop,
  Handshake,
  Building2,
  Coffee,
  FolderTree,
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

  // Thẻ 2: Chủ đề & Lĩnh vực Video
  totalSavedWords: number; // 156
  totalTopicsCount?: number; // 6
  topCategoryName: string; // "IT & Phát triển phần mềm"
  topCategoryPercentage: number; // 58
  topicDistribution?: VideoTopicDistributionItem[];
  jlptDistribution?: JlptDistributionItem[];

  // Thẻ 3: Top video lưu nhiều từ nhất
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
  onSelectTopic?: (topicId: string) => void;
}

// ============================================================================
// Default Mock Data
// ============================================================================

export const DEFAULT_TOPIC_DISTRIBUTION: VideoTopicDistributionItem[] = [
  {
    id: "it-software",
    name: "IT & Phát triển phần mềm",
    count: 90,
    percentage: 58,
    icon: "💻",
    colorHex: "#6366F1",
    bgClass: "bg-[#6366F1]",
    badgeBg: "bg-indigo-50 dark:bg-indigo-950/60",
    textClass: "text-[#6366F1] dark:text-indigo-400",
    borderClass: "border-indigo-200/80 dark:border-indigo-800/80",
  },
  {
    id: "business-meeting",
    name: "Họp hành & Đàm phán",
    count: 35,
    percentage: 22,
    icon: "🤝",
    colorHex: "#10B981",
    bgClass: "bg-[#10B981]",
    badgeBg: "bg-emerald-50 dark:bg-emerald-950/60",
    textClass: "text-[#10B981] dark:text-emerald-400",
    borderClass: "border-emerald-200/80 dark:border-emerald-800/80",
  },
  {
    id: "other-topics",
    name: "Chủ đề khác",
    count: 31,
    percentage: 20,
    icon: "📁",
    colorHex: "#8B5CF6",
    bgClass: "bg-[#8B5CF6]",
    badgeBg: "bg-purple-50 dark:bg-purple-950/60",
    textClass: "text-[#8B5CF6] dark:text-purple-400",
    borderClass: "border-purple-200/80 dark:border-purple-800/80",
  },
];

export const DEFAULT_F1_SECTION_DATA: F1DashboardSectionData = {
  exploredVideosCount: 48,
  avgWordsPerVideo: 3.3,
  weeklyHarvestCount: 18,
  weeklyGrowthPercentage: 25,
  weeklyGrowthCount: 4,
  lastStudiedDateText: "Hôm qua (21/11)",
  uploadedVideosCount: 4,
  uploadedTotalDurationText: "45p 30s",
  aiReadyCount: 3,
  aiProcessingCount: 1,

  totalSavedWords: 156,
  totalTopicsCount: 6,
  topCategoryName: "IT & Phát triển phần mềm",
  topCategoryPercentage: 58,
  topicDistribution: DEFAULT_TOPIC_DISTRIBUTION,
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
        "rounded-2xl p-4 sm:p-4.5",
        "bg-white dark:bg-[#111923]",
        "border border-slate-200/80 dark:border-slate-800",
        "shadow-sm flex flex-col justify-between gap-3 h-full",
        "transition-colors",
        className
      )}
    >
      <div className="space-y-2.5">
        {/* Header */}
        <div className="flex items-center gap-2">
          <span className="w-7 h-7 rounded-lg bg-indigo-500/10 dark:bg-indigo-500/20 text-[#6366F1] border border-[#6366F1]/20 flex items-center justify-center shrink-0">
            <Tv className="w-3.5 h-3.5 text-[#6366F1]" />
          </span>
          <h2 className="text-sm font-bold text-slate-800 dark:text-[#F8FAFC] tracking-tight">
            Học tập qua Video
          </h2>
        </div>

        {/* 1. Video bài giảng đã học */}
        <div className="p-2.5 rounded-xl bg-slate-50/80 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
              Video bài giảng đã học
            </span>
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="text-xl sm:text-2xl font-black text-slate-800 dark:text-[#F8FAFC] tabular-nums tracking-tight">
                {data.exploredVideosCount}
              </span>
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                video
              </span>
            </div>
          </div>
          <span className="text-[11px] text-slate-500 dark:text-[#94A3B8] text-right font-medium">
            ~{data.avgWordsPerVideo} từ / video
          </span>
        </div>

        {/* 2. Từ mới đã lưu (7 ngày qua) */}
        <div className="p-2.5 rounded-xl bg-slate-50/80 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Từ mới đã lưu (7 ngày qua)
            </span>
            <span
              className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60 tabular-nums"
              title={`Tăng ${data.weeklyGrowthCount ?? 4} từ so với 7 ngày trước`}
            >
              <TrendingUp className="w-2.5 h-2.5" />
              ↑ {data.weeklyGrowthCount ?? 4} từ
            </span>
          </div>

          <div className="flex items-baseline justify-between">
            <div className="flex items-baseline gap-1">
              <span className="text-xl sm:text-2xl font-black text-[#F59E0B] tabular-nums tracking-tight">
                +{data.weeklyHarvestCount}
              </span>
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                từ mới
              </span>
              <Flame className="w-3.5 h-3.5 text-amber-500 fill-amber-500 inline ml-0.5" />
            </div>

            <span className="text-[10px] text-slate-400 dark:text-slate-500 flex items-center gap-1">
              <Clock className="w-2.5 h-2.5 text-slate-400" />
              <span>Lần cuối: {data.lastStudiedDateText}</span>
            </span>
          </div>
        </div>

        {/* 3. Video cá nhân */}
        <div className="p-2.5 rounded-xl bg-slate-50/80 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800 space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-700 dark:text-slate-200 text-[11px]">
              Video cá nhân
            </span>
            <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
              {data.uploadedVideosCount} video ({data.uploadedTotalDurationText})
            </span>
          </div>

          {/* Tag trạng thái AI */}
          <div className="flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/60">
              <CheckCircle2 className="w-2.5 h-2.5 text-[#10B981]" />
              <span>{data.aiReadyCount} Sẵn sàng</span>
            </span>

            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800/60">
              <Loader2 className="w-2.5 h-2.5 text-amber-500 animate-spin" />
              <span>{data.aiProcessingCount} Đang xử lý</span>
            </span>
          </div>
        </div>
      </div>

      {/* Footer Actions: Hàng 2 nút bấm nhỏ */}
      <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-100 dark:border-slate-800/80">
        <button
          type="button"
          onClick={() => router.push("/upload")}
          className={cn(
            "min-h-[34px] px-2.5 py-1.5 rounded-lg",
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
            "min-h-[34px] px-2.5 py-1.5 rounded-lg",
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

function renderTopicIcon(topicId: string) {
  switch (topicId) {
    case "it-software":
      return <Laptop className="w-3.5 h-3.5 text-[#6366F1]" />;
    case "business-meeting":
      return <Handshake className="w-3.5 h-3.5 text-[#10B981]" />;
    case "office-communication":
      return <Building2 className="w-3.5 h-3.5 text-[#F59E0B]" />;
    case "daily-life":
      return <Coffee className="w-3.5 h-3.5 text-[#8B5CF6]" />;
    case "other-topics":
      return <FolderTree className="w-3.5 h-3.5 text-[#8B5CF6]" />;
    default:
      return <Compass className="w-3.5 h-3.5 text-[#10B981]" />;
  }
}

// ============================================================================
// THẺ 2: CHỦ ĐỀ & THỂ LOẠI VIDEO
// ============================================================================

export function F1VideoTopicsCard({
  data = DEFAULT_F1_SECTION_DATA,
  className,
  onSelectTopic,
}: {
  data?: F1DashboardSectionData;
  className?: string;
  onSelectTopic?: (topicId: string) => void;
}) {
  const router = useRouter();
  const rawTopics = data.topicDistribution ?? DEFAULT_TOPIC_DISTRIBUTION;

  // Xử lý hiển thị đúng 2 chủ đề nhiều từ nhất rồi mới tới "Chủ đề khác"
  const displayTopics = React.useMemo(() => {
    if (!rawTopics || rawTopics.length <= 2) {
      return rawTopics || [];
    }

    // Nếu đã có mục id "other-topics" hoặc tên chứa "Khác"
    const hasOther = rawTopics.some(
      (t) => t.id === "other-topics" || t.name.toLowerCase().includes("khác")
    );
    if (hasOther) {
      const top2 = rawTopics
        .filter((t) => t.id !== "other-topics" && !t.name.toLowerCase().includes("khác"))
        .slice(0, 2);
      const other = rawTopics.find(
        (t) => t.id === "other-topics" || t.name.toLowerCase().includes("khác")
      )!;
      return [...top2, other];
    }

    // Tách 2 chủ đề nhiều từ nhất
    const top2 = rawTopics.slice(0, 2);
    const rest = rawTopics.slice(2);

    const otherCount = rest.reduce((sum, item) => sum + item.count, 0);
    const otherPercentage = rest.reduce((sum, item) => sum + item.percentage, 0);

    const otherItem: VideoTopicDistributionItem = {
      id: "other-topics",
      name: "Chủ đề khác",
      count: otherCount,
      percentage: otherPercentage,
      icon: "📁",
      colorHex: "#8B5CF6",
      bgClass: "bg-[#8B5CF6]",
      badgeBg: "bg-purple-50 dark:bg-purple-950/60",
      textClass: "text-[#8B5CF6] dark:text-purple-400",
      borderClass: "border-purple-200/80 dark:border-purple-800/80",
    };

    return [...top2, otherItem];
  }, [rawTopics]);

  const handleTopicClick = (topicId: string) => {
    if (topicId === "other-topics") {
      router.push("/videos/categories");
      return;
    }
    if (onSelectTopic) {
      onSelectTopic(topicId);
    } else {
      router.push(`/videos/categories?contentCategoryId=${topicId}`);
    }
  };

  return (
    <section
      className={cn(
        "rounded-2xl p-4 sm:p-4.5",
        "bg-white dark:bg-[#111923]",
        "border border-slate-200/80 dark:border-slate-800",
        "shadow-sm flex flex-col justify-between gap-3 h-full",
        "transition-colors",
        className
      )}
    >
      <div className="space-y-2.5">
        {/* Header - Đã bỏ dòng phụ đề theo yêu cầu */}
        <div className="flex items-center gap-2">
          <span className="w-7 h-7 rounded-lg bg-emerald-500/10 dark:bg-emerald-500/20 text-[#10B981] border border-[#10B981]/20 flex items-center justify-center shrink-0">
            <Compass className="w-3.5 h-3.5 text-[#10B981]" />
          </span>
          <h2 className="text-sm font-bold text-slate-800 dark:text-[#F8FAFC] tracking-tight">
            Chủ đề & Thể loại Video
          </h2>
        </div>

        {/* 1. Tổng từ vựng theo chủ đề (Thu gọn nhỏ gọn) */}
        <div className="p-2.5 rounded-xl bg-slate-50/80 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800 space-y-1">
          <div className="flex items-center justify-between">
            <div className="flex items-baseline gap-1.5">
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                Tổng vốn từ:
              </span>
              <span className="text-xl sm:text-2xl font-black text-[#10B981] tabular-nums tracking-tight">
                {data.totalSavedWords}
              </span>
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                từ
              </span>
            </div>

            <span className="text-[10px] font-bold text-[#10B981] bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-md border border-emerald-200/70 dark:border-emerald-800/60">
              {data.totalTopicsCount ?? 6} chủ đề
            </span>
          </div>

          <p className="text-[11px] text-slate-500 dark:text-[#94A3B8] leading-tight truncate">
            Chủ đạo:{" "}
            <strong className="text-[#F59E0B] font-bold">
              {data.topCategoryName}
            </strong>{" "}
            ({data.topCategoryPercentage}%)
          </p>
        </div>

        {/* 2. 2 Chủ đề nhiều từ nhất rồi mới tới Chủ đề khác */}
        <div className="space-y-1">
          {displayTopics.map((item) => {
            const isOther = item.id === "other-topics" || item.name.toLowerCase().includes("khác");

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleTopicClick(item.id)}
                className={cn(
                  "w-full px-2.5 py-1.5 rounded-lg border text-left",
                  isOther
                    ? "bg-slate-50/50 dark:bg-slate-900/40 border-slate-200/70 dark:border-slate-800 hover:border-purple-400 dark:hover:border-purple-500 hover:bg-purple-50/30 dark:hover:bg-purple-950/20"
                    : "bg-slate-50/70 dark:bg-slate-900/50 border-slate-200/60 dark:border-slate-800 hover:border-[#5B8267] dark:hover:border-emerald-500/80 hover:bg-[#5B8267]/5 dark:hover:bg-emerald-950/20",
                  "hover:shadow-2xs",
                  "transition-all duration-150 cursor-pointer group",
                  "flex items-center justify-between gap-2 text-xs",
                  "focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40"
                )}
                title={
                  isOther
                    ? "Xem tất cả các chủ đề bài giảng khác"
                    : `Khám phá video và từ vựng thể loại ${item.name}`
                }
              >
                {/* Left: Lucide Icon + Name */}
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <div
                    className={cn(
                      "w-6 h-6 rounded-md flex items-center justify-center shrink-0 border",
                      item.badgeBg,
                      item.borderClass
                    )}
                  >
                    {renderTopicIcon(item.id)}
                  </div>

                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 truncate min-w-0 flex-1">
                    {item.name}
                  </span>

                  {isOther && (
                    <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-purple-100 dark:bg-purple-900/60 text-purple-700 dark:text-purple-300 shrink-0">
                      Khác
                    </span>
                  )}
                </div>

                {/* Right: Count & Percentage + Progress bar + Arrow */}
                <div className="flex items-center gap-1.5 shrink-0">
                  <div className="text-right tabular-nums">
                    <span className="text-xs font-bold text-slate-800 dark:text-[#F8FAFC]">
                      {item.count} từ
                    </span>
                    <span className="text-[10px] text-slate-400 dark:text-slate-500 ml-1">
                      ({item.percentage}%)
                    </span>
                  </div>

                  {/* Mini Progress Bar */}
                  <div className="w-8 h-1.5 rounded-full bg-slate-200/70 dark:bg-slate-800 overflow-hidden shrink-0 hidden sm:block">
                    <div
                      className={cn(
                        "h-full rounded-full transition-all duration-300",
                        item.bgClass ?? "bg-[#10B981]"
                      )}
                      style={{ width: `${Math.max(item.percentage, 4)}%` }}
                    />
                  </div>

                  <ArrowRight className="w-3 h-3 text-slate-400 group-hover:text-[#5B8267] dark:group-hover:text-emerald-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Footer Action: Nút lớn xem chi tiết các thể loại video */}
      <div className="pt-1.5 border-t border-slate-100 dark:border-slate-800">
        <button
          type="button"
          onClick={() => router.push("/videos/categories")}
          className="w-full min-h-[34px] py-1.5 px-3 rounded-lg font-bold text-xs bg-slate-100 hover:bg-[#5B8267]/10 dark:bg-slate-800/80 dark:hover:bg-[#5B8267]/20 text-[#2D3436] hover:text-[#5B8267] dark:text-slate-100 dark:hover:text-emerald-300 border border-slate-200/80 dark:border-slate-700/80 transition-all flex items-center justify-center gap-2 group shadow-2xs cursor-pointer"
        >
          <Compass className="w-3.5 h-3.5 text-[#5B8267] dark:text-emerald-400" />
          <span>Chi tiết các thể loại video</span>
          <ArrowRight className="w-3 h-3 text-slate-400 group-hover:text-[#5B8267] dark:group-hover:text-emerald-400 group-hover:translate-x-0.5 transition-transform" />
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
          "rounded-2xl p-4 sm:p-4.5",
          "bg-white dark:bg-[#111923]",
          "border border-slate-200/80 dark:border-slate-800",
          "shadow-sm flex flex-col justify-between gap-3 h-full",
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
              Top video lưu nhiều từ nhất
            </h2>
          </div>

          {/* Top 4 Video Cards */}
          <div className="space-y-1.5">
            {topVideos.slice(0, 4).map((video) => {
              return (
                <div
                  key={video.id}
                  className={cn(
                    "group p-2 rounded-lg border",
                    "bg-slate-50/80 dark:bg-slate-900/50",
                    "border-slate-200/70 dark:border-slate-800",
                    "hover:border-indigo-300 dark:hover:border-indigo-600/50",
                    "hover:bg-indigo-50/30 dark:hover:bg-slate-800/60",
                    "transition-all duration-150 space-y-1"
                  )}
                >
                  {/* Top Line: Title & Badge */}
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="text-xs font-bold text-slate-800 dark:text-[#F8FAFC] group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors truncate min-w-0"
                      title={video.title}
                    >
                      {video.title}
                    </span>

                    {/* Badge +X từ */}
                    <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/60 shrink-0 tabular-nums">
                      +{video.savedWordsCount} từ
                    </span>
                  </div>

                  {/* Bottom Line: Word chips with Tooltip + Action Button */}
                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/50 dark:border-slate-800/60">
                    {/* Word chips with Hover Tooltip Popover */}
                    <div className="flex flex-wrap items-center gap-1 min-w-0">
                      {video.sampleWords.map((word, wIdx) => (
                        <Tooltip key={wIdx}>
                          <TooltipTrigger asChild>
                            <span
                              className={cn(
                                "inline-flex items-center px-1.5 py-0.5 rounded text-[10px]",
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

                    {/* Action Button: [Xem video] */}
                    <button
                      type="button"
                      onClick={(e) => handleOpenVideo(video.id, e)}
                      className={cn(
                        "min-h-[24px] px-2 py-0.5 rounded-md shrink-0",
                        "bg-indigo-50 hover:bg-[#6366F1] text-[#6366F1] hover:text-white",
                        "dark:bg-indigo-950/70 dark:hover:bg-[#6366F1] dark:text-indigo-300 dark:hover:text-white",
                        "border border-indigo-200/80 dark:border-indigo-800/80 hover:border-[#6366F1] dark:hover:border-[#6366F1]",
                        "text-[10px] font-bold inline-flex items-center gap-1",
                        "transition-all duration-150 shadow-2xs hover:shadow-xs active:scale-95 ml-auto cursor-pointer"
                      )}
                      title={`Xem video ${video.title}`}
                    >
                      <Play className="w-2.5 h-2.5 fill-current shrink-0" />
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
// Thẻ 3: Top video lưu nhiều từ nhất
// ============================================================================

export function VideoLearningSummaryCard({
  data = DEFAULT_F1_SECTION_DATA,
  isLoading = false,
  className,
  onOpenVideo,
  onFilterJlptLevel,
  onSelectTopic,
}: VideoLearningSummaryCardProps) {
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

  return (
    <div
      className={cn(
        "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch w-full",
        className
      )}
    >
      {/* THẺ 1: HỌC TẬP QUA VIDEO (1/3 CỘT) */}
      <F1VideoActivityCard data={data} />

      {/* THẺ 2: CHỦ ĐỀ & THỂ LOẠI VIDEO (1/3 CỘT) */}
      <F1VideoTopicsCard
        data={data}
        onSelectTopic={onSelectTopic}
      />

      {/* THẺ 3: TOP VIDEO LƯU NHIỀU TỪ NHẤT (1/3 CỘT) */}
      <F1TopHarvestVideosCard
        topVideos={data.topVideos}
        onOpenVideo={onOpenVideo}
      />
    </div>
  );
}

export default VideoLearningSummaryCard;
