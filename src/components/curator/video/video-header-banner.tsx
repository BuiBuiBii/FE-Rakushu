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
  ShieldCheck,
  Loader2,
} from "lucide-react";
import { StudioVideo } from "./types";

interface VideoHeaderBannerProps {
  video: StudioVideo;
  hasUnsavedChanges: boolean;
  isAligningAi: boolean;
  completionInfo?: {
    isFullyComplete: boolean;
    completedCuesCount: number;
    totalCues: number;
    missingDetails: string[];
  };
  onAiAutoAlign: () => void;
  onExportSrt: () => void;
  onExportJson: () => void;
  onSaveWorkspace: () => void;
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
      {/* ── Breadcrumb Navigation ── */}
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 overflow-x-auto whitespace-nowrap"
      >
        <Link
          href="/curator/videos"
          className="flex items-center gap-1.5 hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-colors mr-2 px-2.5 py-1 bg-slate-100 dark:bg-slate-800 rounded-lg text-xs font-medium"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Quay lại Danh sách Video</span>
        </Link>
        <Link
          href="/curator/videos"
          className="flex items-center gap-1 hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-colors"
        >
          <Home className="w-3.5 h-3.5 shrink-0" />
          <span>Curator</span>
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        <Link
          href="/curator/videos"
          className="hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-colors"
        >
          {video.videoType === "Curated" ? "Video Tuyển chọn" : "Video Học viên"}
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        <span className="font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[200px] sm:max-w-none">
          {video.title}
        </span>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        <span className="px-2 py-0.5 rounded text-[11px] font-mono font-medium bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989]">
          Kiểm định Video &amp; Phụ đề
        </span>
      </nav>

      {/* ── Master Video Top Header ── */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 pb-2 border-b border-slate-200 dark:border-slate-800">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${video.status === "approved"
                ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30"
                : video.status === "reviewing"
                  ? "bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border border-indigo-500/30"
                  : video.status === "processing"
                    ? "bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-400/30"
                    : video.status === "rejected"
                      ? "bg-red-500/15 text-red-600 dark:text-red-400 border border-red-500/30"
                      : video.status === "archived"
                        ? "bg-zinc-500/15 text-zinc-600 dark:text-zinc-400 border border-zinc-500/30"
                        : video.status === "draft"
                          ? "bg-slate-500/15 text-slate-700 dark:text-slate-300 border border-slate-500/30"
                          : "bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30"
                }`}
            >
              {video.status === "approved" ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Sẵn sàng (Ready)</span>
                </>
              ) : video.status === "reviewing" ? (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Đang kiểm duyệt (Review)</span>
                </>
              ) : video.status === "processing" ? (
                <>
                  <span className="w-2 h-2 rounded-full bg-sky-500 animate-pulse" />
                  <span>Đang xử lý (Processing)</span>
                </>
              ) : video.status === "rejected" ? (
                <span>Bị từ chối</span>
              ) : video.status === "archived" ? (
                <>
                  <Archive className="w-3.5 h-3.5" />
                  <span>Đã xóa mềm (Archived)</span>
                </>
              ) : video.status === "draft" ? (
                <span>Bản nháp (Draft)</span>
              ) : (
                <span>Chờ xử lý (Pending)</span>
              )}
            </span>

            {/* Checklist Step Progress Badge */}
            {completionInfo && (
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${completionInfo.isFullyComplete
                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
                  : "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25"
                  }`}
                title={
                  completionInfo.isFullyComplete
                    ? video.status === "processing"
                      ? "Trạng thái Processing: Tất cả các câu đã có văn bản tiếng Nhật & mốc thời gian hợp lệ (Bỏ qua kiểm tra phụ đề, nhân vật và học liệu)"
                      : "Tất cả các câu đã điền đủ thông tin từng bước (Thời gian, Tiếng Nhật, Bản dịch, Nhân vật)"
                    : completionInfo.missingDetails.join(" • ")
                }
              >
                {completionInfo.isFullyComplete ? (
                  <>
                    <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                    <span>
                      {video.status === "processing"
                        ? "Đã chuẩn hóa tiếng Nhật (Processing - Bỏ qua phụ đề & nhân vật)"
                        : "Đã đủ thông tin từng bước (Review)"}
                    </span>
                  </>
                ) : (
                  <>
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                    <span>
                      {completionInfo.completedCuesCount}/{completionInfo.totalCues} câu đủ bước (Thiếu {completionInfo.missingDetails.length} mục)
                    </span>
                  </>
                )}
              </span>
            )}

            {hasUnsavedChanges && (
              <span className="text-amber-600 dark:text-amber-400 flex items-center gap-1.5 font-medium bg-amber-500/10 px-2.5 py-0.5 rounded-full border border-amber-500/25 text-xs">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping" />
                Có thay đổi chưa lưu
              </span>
            )}
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          {(video.status === "draft" || video.status === "pending") && onStartGenerateTranscript && (
            <button
              type="button"
              onClick={onStartGenerateTranscript}
              disabled={isGeneratingTranscript}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#5B8267] hover:bg-[#4a6b54] text-white shadow-xs transition-colors min-h-[44px] cursor-pointer disabled:opacity-60"
              title="Bắt đầu tạo văn bản (Chuyển sang Processing để hệ thống tự động bóc tách phụ đề)"
            >
              {isGeneratingTranscript ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              <span>{isGeneratingTranscript ? "Đang xử lý..." : "Tạo văn bản"}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onAiAutoAlign}
            disabled={isAligningAi || video.status === "processing"}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-indigo-500/30 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/20 transition-colors disabled:opacity-40 disabled:cursor-not-allowed min-h-[44px]"
            title={video.status === "processing" ? "Hệ thống đang tự động xử lý, tạm khóa căn chỉnh AI" : undefined}
          >
            <Sparkles className={`w-3.5 h-3.5 ${isAligningAi ? "animate-spin" : ""}`} />
            <span>{isAligningAi ? "Đang đồng bộ AI..." : "Căn chỉnh AI"}</span>
          </button>

          <button
            type="button"
            onClick={onExportSrt}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors min-h-[44px]"
            title="Tải phụ đề định dạng SRT"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Xuất SRT</span>
          </button>

          <button
            type="button"
            onClick={onExportJson}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors min-h-[44px]"
            title="Xuất chi tiết toàn bộ transcript & cú pháp định dạng JSON"
          >
            <FileCode className="w-3.5 h-3.5" />
            <span>Xuất JSON</span>
          </button>

          <button
            type="button"
            onClick={onSaveWorkspace}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-[#5B8267]/40 bg-[#5B8267]/10 text-[#5B8267] dark:text-[#7ba989] hover:bg-[#5B8267]/20 transition-colors cursor-pointer min-h-[44px]"
            title="Lưu toàn bộ thay đổi dữ liệu phân đoạn"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Lưu thay đổi</span>
          </button>

          {/* Nút Xóa mềm (Archived) chỉ xuất hiện khi video đã được duyệt (Ready) */}
          {onToggleArchiveVideo && video.status === "approved" && (
            <button
              type="button"
              onClick={onToggleArchiveVideo}
              disabled={isArchiving}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-rose-400/40 bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 transition-all min-h-[44px] cursor-pointer"
              title="Xóa mềm (Chuyển video sang trạng thái Archived = 7)"
            >
              <Archive className="w-3.5 h-3.5" />
              <span>Xóa mềm (Lưu trữ)</span>
            </button>
          )}

          {/* Nút Đã kiểm định (Curator xác nhận toàn bộ thông tin phụ đề & học liệu đã đúng khi video đang xử lý).
              Khi hệ thống chạy xong và chuyển sang trạng thái Reviewing/Ready thì nút này sẽ biến mất. */}
          {onMarkTranscriptReviewed &&
            video.status !== "reviewing" &&
            video.status !== "approved" &&
            video.status !== "archived" && (
              <button
                type="button"
                onClick={onMarkTranscriptReviewed}
                disabled={isMarkingReviewed || video.isTranscriptReviewed}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all min-h-[44px] cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${video.isTranscriptReviewed
                  ? "bg-teal-500/15 border-teal-500/40 text-teal-700 dark:text-teal-300"
                  : "bg-teal-600 hover:bg-teal-700 text-white border-transparent shadow-xs active:scale-[0.98]"
                  }`}
                title={
                  video.isTranscriptReviewed
                    ? "Đã ghi nhận kiểm định. Đang chờ hệ thống xử lý hoàn tất để chuyển sang Reviewing."
                    : "Xác nhận toàn bộ thông tin phụ đề và học liệu đã đúng"
                }
              >
                {isMarkingReviewed ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <ShieldCheck className="w-3.5 h-3.5" />
                )}
                <span>{video.isTranscriptReviewed ? "Đã kiểm định ✓" : "Đã kiểm định"}</span>
              </button>
            )}

          {/* Nút Duyệt xuất bản chỉ hiển thị khi video đang ở trạng thái Reviewing (đã tạo xong segment và học liệu) */}
          {video.status === "reviewing" && (
            <button
              type="button"
              onClick={onPublishApprove}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[#5B8267] text-white hover:bg-[#4a6b54] shadow-sm transition-colors min-h-[44px] cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Duyệt xuất bản</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

{/* ── Video & Learner Information Card (Rendered in left column above player) ── */ }
export function VideoLearnerInfoCard({ video }: { video: StudioVideo }) {
  const isCurated = video.videoType === "Curated";

  return (
    <div className="rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/90 dark:border-slate-800/80 shadow-xs p-3 sm:p-3.5 space-y-2">
      {/* 1. Dòng 1: FullName - Email - JLPT Level - Role Badge */}
      <div className="flex items-center gap-2 sm:gap-3 flex-wrap pb-2 border-b border-slate-100 dark:border-slate-800/70 text-xs sm:text-sm">
        <span className="inline-flex items-center gap-1.5 font-bold text-slate-900 dark:text-white">
          <span
            className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${isCurated
              ? "bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989]"
              : "bg-blue-500/15 text-blue-600 dark:text-blue-400"
              }`}
          >
            {isCurated ? (
              <ShieldCheck className="w-3.5 h-3.5" />
            ) : (
              <User className="w-3.5 h-3.5" />
            )}
          </span>
          <span>{video.uploaderName || (isCurated ? "Ban biên tập (Curator)" : "Học viên")}</span>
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
            {isCurated ? "Cấp độ JLPT:" : "Trình độ JLPT:"}
          </span>
          <span className="px-2 py-0.5 rounded-md font-bold text-[11px] font-mono bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
            {video.proficiency || "N5"}
          </span>
        </div>

        {isCurated ? (
          <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] border border-[#5B8267]/30 flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5" />
            Video Tuyển chọn (Curator)
          </span>
        ) : (
          <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/25 flex items-center gap-1">
            <GraduationCap className="w-3.5 h-3.5" />
            Video Học viên (Learner)
          </span>
        )}
      </div>

      {/* 2. Dòng 2: Video Title - Video Content category - Series */}
      <div className="flex items-center justify-between gap-2.5 flex-wrap text-xs sm:text-sm">
        <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
          <span className="inline-flex items-center gap-1.5 font-bold text-slate-900 dark:text-white">
            <Film className="w-4 h-4 text-[#5B8267] shrink-0" />
            <span>{video.title}</span>
          </span>

          <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">•</span>

          <div className="flex items-center gap-1.5">
            <span className="text-slate-500 dark:text-slate-400 text-xs">Thể loại:</span>
            <span className="px-2 py-0.5 rounded-md font-semibold text-xs bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 flex items-center gap-1">
              <Tag className="w-3 h-3 text-[#5B8267]" />
              {video.contentCategoryName || video.contentCategory?.name || video.category || "Chưa phân loại"}
            </span>
          </div>

          <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">•</span>

          <div className="flex items-center gap-1.5">
            <span className="text-slate-500 dark:text-slate-400 text-xs">Chuỗi bài học (Series):</span>
            {video.seriesName ? (
              <span className="px-2 py-0.5 rounded-md font-semibold text-xs bg-purple-500/10 text-purple-700 dark:text-purple-300 border border-purple-500/25 flex items-center gap-1">
                <Layers className="w-3 h-3 text-purple-600 dark:text-purple-400" />
                {video.seriesName}
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded-md text-xs bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200/80 dark:border-slate-700 flex items-center gap-1">
                <Layers className="w-3 h-3 text-slate-400" />
                Không thuộc chuỗi (Video độc lập)
              </span>
            )}
          </div>
        </div>

        {isCurated && (
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#5B8267]/10 text-[#5B8267] dark:text-[#7ba989] border border-[#5B8267]/25 flex items-center gap-1">
              <Sparkles className="w-3 h-3" />
              Nội dung Tuyển chọn (Curated)
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
