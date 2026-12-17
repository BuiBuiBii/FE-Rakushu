"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ChevronRight,
  Home,
  Sparkles,
  Download,
  FileCode,
  Save,
  CheckCircle2,
  User,
  Mail,
  GraduationCap,
  Film,
  Tag,
  Layers,
  Archive,
  Loader2,
  Workflow,
} from "lucide-react";
import { StudioVideo } from "./types";
import { CuratorVideoStatusBadge } from "../curator-video-status-badge";

interface VideoHeaderBannerProps {
  video: StudioVideo;
  returnTo?: string | null;
  hasUnsavedChanges?: boolean;
  isAligningAi?: boolean;
  completionInfo?: {
    isFullyComplete: boolean;
    completedCuesCount: number;
    totalCues: number;
    missingDetails: string[];
  };
  onAiAutoAlign?: () => void;
  onExportSrt?: () => void;
  onExportJson?: () => void;
  onSaveWorkspace?: () => void;
  onPublishApprove: () => void;
  onToggleArchiveVideo?: () => void;
  isArchiving?: boolean;
  onMarkTranscriptReviewed?: () => void;
  isMarkingReviewed?: boolean;
  onStartGenerateTranscript?: () => void;
  isGeneratingTranscript?: boolean;
}

export function VideoHeaderBanner({
  video,
  returnTo,
  hasUnsavedChanges,
  isAligningAi,
  completionInfo,
  onAiAutoAlign,
  onExportSrt,
  onExportJson,
  onSaveWorkspace,
  onPublishApprove,
  onToggleArchiveVideo,
  isArchiving,
  onMarkTranscriptReviewed,
  isMarkingReviewed,
  onStartGenerateTranscript,
  isGeneratingTranscript,
}: VideoHeaderBannerProps) {
  return (
    <div className="space-y-3">
      {/* ── Breadcrumb & Master Video Top Header ── */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pb-2 border-b border-slate-200 dark:border-slate-800">
        {/* Breadcrumb Navigation + Status Badge on the exact same line */}
        <div className="flex items-center gap-2.5 flex-wrap py-1">
          {returnTo && (
            <Link
              href={returnTo}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 transition-colors shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#5B8267]" />
              <span>Quay lại Báo cáo</span>
            </Link>
          )}
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 overflow-x-auto whitespace-nowrap"
          >
            <Link
              href="/curator/videos"
              className="flex items-center gap-1 hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-colors shrink-0"
            >
              <Home className="w-3.5 h-3.5 shrink-0" />
              <span>Curator</span>
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <Link
              href="/curator/videos"
              className="hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-colors shrink-0"
            >
              {video.videoType === "Curated" ? "Video Tuyển chọn" : "Video Học viên"}
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[200px] sm:max-w-none shrink-0">
              {video.title}
            </span>

            {/* Badge trạng thái chuẩn Figma dạng capsule đưa ngay trên cùng hàng breadcrumb */}
            <CuratorVideoStatusBadge status={video.status} className="ml-1.5" size="sm" />
          </nav>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            href={
              video.id
                ? `/curator/processing-logs?targetId=${encodeURIComponent(video.id)}&targetType=Video&from=video&videoType=${encodeURIComponent(
                    video.videoType === "Curated" ? "Video Tuyển chọn" : "Video Học viên"
                  )}&videoTitle=${encodeURIComponent(video.title || "")}`
                : "/curator/processing-logs"
            }
            className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-700/80 hover:border-[#5B8267]/60 hover:bg-[#5B8267]/5 text-sm font-bold text-slate-700 dark:text-slate-200 hover:text-[#5B8267] dark:hover:text-[#b5dec0] transition-colors shadow-xs shrink-0"
            title="Xem nhật ký xử lý Job của video này"
          >
            <Workflow className="w-4 h-4 text-[#5B8267] dark:text-[#b5dec0] shrink-0" />
            <span>Log</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

{/* ── Video & Learner Information Card (Rendered in left column above player) ── */ }
export function VideoLearnerInfoCard({ video }: { video: StudioVideo }) {
  const isCurated =
    video.videoType === "Curated" ||
    !video.uploaderName ||
    /curator|biên tập|tuyển chọn|admin/i.test(video.uploaderName) ||
    Boolean(video.uploaderEmail && /curator|admin/i.test(video.uploaderEmail));

  return (
    <div
      className={`rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/90 dark:border-slate-800/80 shadow-xs p-3 sm:p-3.5 ${!isCurated ? "space-y-2.5" : ""
        }`}
    >
      {/* 1. Dòng 1: Chỉ hiển thị thông tin khi video do Learner gửi lên (Không hiển thị thông tin Curator) */}
      {!isCurated && (
        <div className="flex items-center gap-2 sm:gap-3 flex-wrap pb-2 border-b border-slate-100 dark:border-slate-800/70 text-xs sm:text-sm">
          <span className="inline-flex items-center gap-2 font-bold text-slate-900 dark:text-white">
            <span className="relative w-7 h-7 rounded-full overflow-hidden flex items-center justify-center shrink-0 bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/20">
              <User className="w-3.5 h-3.5" />
              {video.uploaderAvatar && (
                <img
                  src={video.uploaderAvatar}
                  alt={video.uploaderName || "Học viên"}
                  className="absolute inset-0 z-10 w-full h-full object-cover"
                  onError={(e) => {
                    (e.target as HTMLElement).style.display = "none";
                  }}
                />
              )}
            </span>
            <span>{video.uploaderName || "Học viên"}</span>
          </span>

          {video.uploaderEmail && (
            <>
              <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">•</span>
              <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-400 font-mono text-xs">
                <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>{video.uploaderEmail}</span>
              </span>
            </>
          )}

          <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">•</span>

          <div className="flex items-center gap-1.5">
            <span className="text-slate-500 dark:text-slate-400 text-xs">
              Trình độ JLPT:
            </span>
            <span className="px-2 py-0.5 rounded-md font-bold text-[11px] font-mono bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
              {video.proficiency || "N5"}
            </span>
          </div>

          <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/25 flex items-center gap-1 sm:ml-auto">
            <GraduationCap className="w-3.5 h-3.5" />
            Video Học viên (Learner)
          </span>
        </div>
      )}

      {/* 2. Dòng 2: Video Title - Thể loại - Series */}
      <div className="flex items-center justify-between gap-2.5 flex-wrap text-xs sm:text-sm">
        <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
          <span className="inline-flex items-center gap-1.5 font-bold text-slate-900 dark:text-white">
            <Film className="w-4 h-4 text-[#5B8267] shrink-0" />
            <span>{video.title}</span>
          </span>

          <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">•</span>

          <span className="px-2 py-0.5 rounded-md font-semibold text-xs bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 flex items-center gap-1">
            <Tag className="w-3 h-3 text-[#5B8267]" />
            {video.contentCategoryName || video.contentCategory?.name || video.category || "Chưa phân loại"}
          </span>

          {video.seriesName?.trim() && (
            <>
              <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">•</span>
              <span className="px-2 py-0.5 rounded-md font-semibold text-xs bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 flex items-center gap-1">
                <Layers className="w-3 h-3 text-slate-500 dark:text-slate-400" />
                {video.seriesName}
              </span>
            </>
          )}
        </div>

        {isCurated && (
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 shrink-0">
              Nội dung Tuyển chọn (Curated)
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
