"use client";

import React from "react";
import Link from "next/link";
import {
  BookOpen,
  Sparkles,
  Trash2,
  AlertTriangle,
  ExternalLink,
  Youtube,
  FileVideo,
  Loader2,
  Edit3,
  Tag,
  Archive,
  Layers,
  ChevronRight,
} from "lucide-react";
import { ImportedVideo } from "@/types/video-management";
import { getCategoryVietnameseName } from "@/types/category-videos";
import { LearnerVideoStatusBadge } from "./learner-video-status-badge";
import { RichTextViewer } from "@/components/ui/rich-text-viewer";
import { cn } from "@/lib/utils";

interface VideoStatusCardProps {
  video: ImportedVideo;
  onCancel?: (id: string) => void;
  onRetry?: (id: string) => void;
  onDelete?: (id: string) => void;
  onEdit?: (video: ImportedVideo) => void;
  isDeleting?: boolean;
}

export function VideoStatusCard({
  video,
  onDelete,
  onEdit,
  isDeleting = false,
}: VideoStatusCardProps) {
  const isSoftDeleted = Boolean(video.isSoftDeleted) || video.status === "archived";
  const isImporting = !isSoftDeleted && video.status === "importing";
  const isModerating = !isSoftDeleted && video.status === "moderating";
  const isApproved = !isSoftDeleted && (video.status === "approved" || video.status === "completed");
  const isPendingReview = !isSoftDeleted && video.status === "pending_review";
  const isRejected = !isSoftDeleted && video.status === "rejected";
  const isProcessing = !isSoftDeleted && video.status === "processing";
  const isYouTubeSource =
    video.sourceType === "url" &&
    (!video.sourceUrl || /youtube\.com|youtu\.be/i.test(video.sourceUrl));
  const hasApprovedStats =
    isApproved &&
    (video.vocabularyCount !== undefined || video.grammarPointsCount !== undefined);
  const categoryViName =
    getCategoryVietnameseName(video.category, video.categorySlug) || video.category;
  const categoryJaName = video.categoryJapaneseName?.trim();

  return (
    <div
      className={cn(
        "h-full rounded-3xl border p-5 shadow-2xs transition-all duration-200 flex flex-col sm:flex-row gap-5 items-stretch relative group",
        isSoftDeleted
          ? "bg-slate-100/90 dark:bg-[#121920]/90 border-slate-300 dark:border-slate-800 grayscale contrast-90 opacity-75 hover:opacity-90 shadow-none"
          : "bg-white dark:bg-slate-900 border-slate-200/90 dark:border-slate-800 hover:shadow-md"
      )}
    >
      {/* 1. Thumbnail Container */}
      <div
        className={cn(
          "w-full sm:w-52 lg:w-56 xl:w-72 aspect-video sm:aspect-auto sm:min-h-[200px] sm:self-stretch rounded-2xl overflow-hidden relative shrink-0 border",
          isSoftDeleted
            ? "bg-slate-200 dark:bg-slate-800 border-slate-300 dark:border-slate-700"
            : "bg-slate-100 dark:bg-slate-800 border-slate-100 dark:border-slate-750"
        )}
      >
        <img
          src={video.thumbnail}
          alt={video.title}
          className={cn(
            "w-full h-full sm:absolute sm:inset-0 object-cover transition-all duration-300",
            isSoftDeleted ? "grayscale brightness-90" : "group-hover:scale-103"
          )}
          onError={(e) => {
            (e.target as HTMLImageElement).src =
              "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?q=80&w=400&auto=format&fit=crop";
          }}
        />

        {/* Source Badge: YouTube hoặc Tệp từ máy tính */}
        {!isSoftDeleted && (
          <div className="absolute top-2.5 left-2.5 z-10 pointer-events-none">
            {video.sourceType === "url" ? (
              isYouTubeSource ? (
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-black/70 text-white backdrop-blur-md border border-white/15 flex items-center gap-1 shadow-xs">
                  <Youtube className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                  <span>YouTube</span>
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-black/70 text-white backdrop-blur-md border border-white/15 flex items-center gap-1 shadow-xs">
                  <ExternalLink className="w-3 h-3 text-sky-300 shrink-0" />
                  <span>Link URL</span>
                </span>
              )
            ) : (
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-black/70 text-white backdrop-blur-md border border-white/15 flex items-center gap-1 shadow-xs">
                <FileVideo className="w-3 h-3 text-[#a3c4ad] shrink-0" />
                <span>Tệp từ máy</span>
              </span>
            )}
          </div>
        )}

        {/* Duration or File Size Badge */}
        {!isSoftDeleted && (video.duration || video.fileSize) && (
          <div className="absolute bottom-2.5 right-2.5 z-10 pointer-events-none">
            <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-black/75 text-white backdrop-blur-xs">
              {video.duration || video.fileSize}
            </span>
          </div>
        )}

        {/* Clickable thumbnail link for Approved (without center Play icon) */}
        {isApproved && (
          <Link
            href={`/watch/${video.id}`}
            className="absolute inset-0 bg-transparent hover:bg-black/10 transition-colors"
            title="Bấm để vào học ngay"
            aria-label={`Vào học ${video.title}`}
          />
        )}

        {/* Overlay Spinner for Importing / Moderating / Processing / Pending */}
        {(isImporting || isModerating || isProcessing || isPendingReview) && (
          <div className="absolute inset-0 bg-black/50 backdrop-blur-[2px] flex flex-col items-center justify-center gap-1.5 text-white pointer-events-none px-3 text-center">
            <div className="w-10 h-10 rounded-full bg-black/60 backdrop-blur-md border border-white/20 text-white flex items-center justify-center shadow-lg">
              <Loader2
                className={cn(
                  "w-5 h-5 animate-spin",
                  isImporting || isProcessing
                    ? "text-sky-400"
                    : isModerating
                      ? "text-violet-400"
                      : "text-[#E8A33D]"
                )}
              />
            </div>
            <span className="text-[11px] font-bold text-white/95 drop-shadow-sm">
              {isImporting
                ? "Đang nhập video từ YouTube..."
                : isModerating
                  ? "Đang kiểm duyệt nội dung..."
                  : isPendingReview
                    ? "Đang chờ kiểm định..."
                    : "Đang xử lý..."}
            </span>
          </div>
        )}

        {/* Overlay for Soft Deleted video */}
        {isSoftDeleted && (
          <div className="absolute inset-0 bg-black/65 backdrop-blur-[2px] flex flex-col items-center justify-center gap-1.5 text-slate-200 p-2 text-center pointer-events-none select-none">
            <div className="w-10 h-10 rounded-full bg-slate-800/90 border border-slate-600/70 text-slate-300 flex items-center justify-center shadow-lg">
              <Archive className="w-5 h-5" />
            </div>
            <span className="text-[11px] font-bold text-slate-200 drop-shadow-sm">
              Đã bị xóa bởi Curator
            </span>
          </div>
        )}
      </div>

      {/* 2. Video Details Content */}
      <div className="flex-1 min-w-0 w-full flex flex-col justify-between space-y-3">
        <div>
          {/* Header Row: Category + Reject Reason & Status Badge */}
          <div className="flex items-start justify-between gap-2 flex-wrap mb-1.5">
            <div className="flex items-center gap-2 flex-wrap min-w-0 flex-1">
              {/* Category Badge tiếng Việt & tiếng Nhật với màu sắc Curator */}
              {video.category && video.category !== "Chưa phân loại" ? (
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-xs font-bold transition-all shadow-2xs shrink-0 max-w-full",
                    isSoftDeleted && "bg-slate-200! text-slate-600! dark:bg-slate-800! dark:text-slate-400! border-slate-300! dark:border-slate-700!"
                  )}
                  style={
                    isSoftDeleted
                      ? undefined
                      : {
                          backgroundColor: `${video.categoryColor || "#5B8267"}18`,
                          color: video.categoryColor || "#5B8267",
                          border: `1px solid ${video.categoryColor || "#5B8267"}40`,
                        }
                  }
                  title={
                    categoryJaName && categoryJaName !== categoryViName
                      ? `${categoryViName} · ${categoryJaName}`
                      : categoryViName
                  }
                >
                  <Tag className="w-3 h-3 shrink-0" />
                  <span className="truncate">{categoryViName}</span>
                  {categoryJaName && categoryJaName !== categoryViName && (
                    <>
                      <span className="opacity-60 shrink-0">·</span>
                      <span className="font-japanese font-medium truncate">
                        {categoryJaName}
                      </span>
                    </>
                  )}
                </span>
              ) : (
                <span className="text-xs font-semibold text-slate-400 shrink-0">
                  Chưa phân loại
                </span>
              )}

              {/* Link sang trang Series nếu video thuộc một chuỗi bài học */}
              {video.seriesId && (
                <Link
                  href={`/my-series/${video.seriesId}`}
                  className={cn(
                    "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-xs font-bold transition-all shadow-2xs shrink-0 max-w-[260px]",
                    isSoftDeleted
                      ? "bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400 border border-slate-300 dark:border-slate-700"
                      : "bg-slate-100 hover:bg-[#5B8267]/15 dark:bg-slate-800 dark:hover:bg-[#5B8267]/25 text-slate-700 hover:text-[#3d654a] dark:text-slate-200 dark:hover:text-[#b5dec0] border border-slate-200 hover:border-[#5B8267]/40 dark:border-slate-700 dark:hover:border-[#7da78c]/50"
                  )}
                  title={`Xem chuỗi bài học: ${video.seriesName || "Series"}`}
                >
                  <Layers className="w-3 h-3 shrink-0 text-[#5B8267] dark:text-[#88be96]" />
                  <span className="truncate">{video.seriesName || "Series"}</span>
                  <ChevronRight className="w-3 h-3 shrink-0 opacity-70" />
                </Link>
              )}

            </div>

            {/* Status Pill & Action Icons ở góc trên bên phải */}
            <div className="flex items-center gap-1.5 shrink-0">
              <LearnerVideoStatusBadge
                status={video.status}
                isSoftDeleted={isSoftDeleted}
                size="sm"
              />
              {(isPendingReview || isRejected || isApproved) && (
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => onEdit?.(video)}
                  className="p-1.5 rounded-lg border border-slate-200/80 dark:border-slate-700/80 text-slate-400 hover:text-[#5B8267] hover:bg-[#5B8267]/10 dark:hover:bg-[#5B8267]/20 hover:border-[#5B8267]/30 transition-colors cursor-pointer disabled:opacity-50"
                  title="Chỉnh sửa thông tin video"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
              )}
              {isPendingReview && (
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => onDelete?.(video.id)}
                  className="p-1.5 rounded-lg border border-slate-200/80 dark:border-slate-700/80 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/20 hover:border-rose-200 dark:hover:border-rose-900/50 transition-colors cursor-pointer disabled:opacity-50"
                  title="Xóa yêu cầu video này"
                >
                  {isDeleting ? <Loader2 className="w-3.5 h-3.5 animate-spin text-rose-500" /> : <Trash2 className="w-3.5 h-3.5" />}
                </button>
              )}
            </div>
          </div>

          {/* Title & Description */}
          <div className="space-y-1">
            <div className="flex-1 min-w-0">
              <div>
                {isApproved ? (
                  <Link href={`/watch/${video.id}`} className="block group/title">
                    <h3 className="text-sm sm:text-base font-bold leading-snug line-clamp-1 transition-colors text-slate-900 dark:text-white group-hover/title:text-[#5B8267]">
                      {video.title}
                    </h3>
                  </Link>
                ) : (
                  <h3
                    className={cn(
                      "text-sm sm:text-base font-bold leading-snug line-clamp-1 transition-colors",
                      isSoftDeleted
                        ? "text-slate-600 dark:text-slate-400"
                        : "text-slate-900 dark:text-white group-hover:text-[#5B8267]"
                    )}
                  >
                    {video.title}
                  </h3>
                )}
              </div>

              {video.japaneseTitle && (
                <p className="text-xs text-slate-500 dark:text-slate-400 font-japanese mt-0.5 line-clamp-1">
                  {video.japaneseTitle}
                </p>
              )}

              {/* Lý do từ chối thay thế mô tả nếu video bị từ chối */}
              {isRejected && video.rejectReason ? (
                <div className="mt-2 p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/70 text-xs font-medium flex items-start gap-2 leading-relaxed">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
                  <p className="whitespace-normal break-words">
                    <strong className="font-bold">Lý do từ chối:</strong> {video.rejectReason}
                  </p>
                </div>
              ) : video.description ? (
                <div className="mt-2 bg-slate-50 dark:bg-slate-800/50 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800">
                  <RichTextViewer content={video.description} compact />
                </div>
              ) : null}

              {/* Panel: Đã bị xóa bởi Curator */}
              {isSoftDeleted && (
                <div className="mt-2.5 p-2.5 rounded-xl bg-slate-200/60 dark:bg-slate-800/60 border border-slate-300 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-400 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-slate-400" />
                  <p className="leading-snug">
                    Video này đã bị ban biên tập (Curator) xóa mềm khỏi hệ thống. Nội dung tạm thời không khả dụng cho việc học tập.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 3. Bottom Row: Chỉ hiển thị cho trạng thái cần CTA/thống kê dưới cùng */}
        {((isApproved && hasApprovedStats) || isSoftDeleted || isProcessing) && (
          <div
            className={cn(
              "flex items-center pt-2 border-t border-slate-100 dark:border-slate-800/80 flex-wrap gap-2",
              hasApprovedStats ? "justify-between" : "justify-end"
            )}
          >
            {/* Metadata: Vocab & Grammar count */}
            {hasApprovedStats && (
              <div className="flex items-center gap-3 text-xs text-slate-400">
                {video.vocabularyCount !== undefined && (
                  <span className="flex items-center gap-1 font-medium text-slate-600 dark:text-slate-300">
                    <BookOpen className="w-3.5 h-3.5 text-[#5B8267]" />
                    <span>{video.vocabularyCount} từ vựng</span>
                  </span>
                )}

                {video.grammarPointsCount !== undefined && (
                  <span className="hidden sm:inline-flex items-center gap-1 font-medium text-slate-600 dark:text-slate-300">
                    <Sparkles className="w-3.5 h-3.5 text-[#2E90D9]" />
                    <span>{video.grammarPointsCount} ngữ pháp</span>
                  </span>
                )}
              </div>
            )}

            {/* Action CTAs */}
            {(isSoftDeleted || isProcessing) && (
              <div className="flex items-center gap-2">
                {isSoftDeleted && (
                  <div className="flex items-center gap-2">
                    <span className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-slate-200/90 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-xs font-bold inline-flex items-center select-none border border-slate-300/80 dark:border-slate-700">
                      Không khả dụng
                    </span>
                    {onDelete && (
                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={() => onDelete(video.id)}
                        className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/20 transition-colors cursor-pointer disabled:opacity-50"
                        title="Xóa thẻ video này khỏi danh sách"
                      >
                        {isDeleting ? <Loader2 className="w-4 h-4 animate-spin text-rose-500" /> : <Trash2 className="w-4 h-4" />}
                      </button>
                    )}
                  </div>
                )}

                {isProcessing && (
                  <div className="min-h-[40px] px-4 py-2 rounded-xl bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800 font-bold text-xs inline-flex items-center gap-2 select-none shadow-2xs">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-600 dark:text-sky-400" />
                    <span>Đang xử lý...</span>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
