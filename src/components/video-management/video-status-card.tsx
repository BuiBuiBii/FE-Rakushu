"use client";

import React from "react";
import Link from "next/link";
import {
  Play,
  Clock,
  BookOpen,
  Sparkles,
  RotateCw,
  X,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  ExternalLink,
  Loader2,
  Edit3,
  Tag,
  Archive,
} from "lucide-react";
import { ImportedVideo } from "@/types/video-management";
import { RichTextViewer } from "@/components/ui/rich-text-viewer";
import { toSlug } from "@/lib/slug";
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
  onCancel,
  onRetry,
  onDelete,
  onEdit,
  isDeleting = false,
}: VideoStatusCardProps) {
  const isSoftDeleted = Boolean(video.isSoftDeleted) || video.status === "archived";
  const isApproved = !isSoftDeleted && (video.status === "approved" || video.status === "completed");
  const isPendingReview = !isSoftDeleted && video.status === "pending_review";
  const isRejected = !isSoftDeleted && video.status === "rejected";
  const isCanceled = !isSoftDeleted && video.status === "canceled";
  const isProcessing = !isSoftDeleted && video.status === "processing";

  return (
    <div
      className={cn(
        "rounded-3xl border p-4 sm:p-5 shadow-2xs transition-all duration-200 flex flex-col md:flex-row gap-4 sm:gap-5 items-start relative group",
        isSoftDeleted
          ? "bg-slate-100/90 dark:bg-[#121920]/90 border-slate-300 dark:border-slate-800 grayscale contrast-90 opacity-75 hover:opacity-90 shadow-none"
          : "bg-white dark:bg-slate-900 border-slate-200/90 dark:border-slate-800 hover:shadow-md"
      )}
    >
      {/* 1. Thumbnail Container */}
      <div
        className={cn(
          "w-full md:w-56 lg:w-64 aspect-video rounded-2xl overflow-hidden relative shrink-0 border",
          isSoftDeleted
            ? "bg-slate-200 dark:bg-slate-800 border-slate-300 dark:border-slate-700"
            : "bg-slate-100 dark:bg-slate-800 border-slate-100 dark:border-slate-750"
        )}
      >
        <img
          src={video.thumbnail}
          alt={video.title}
          className={cn(
            "w-full h-full object-cover transition-all duration-300",
            isSoftDeleted ? "grayscale brightness-90" : "group-hover:scale-103"
          )}
          onError={(e) => {
            (e.target as HTMLImageElement).src =
              "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?q=80&w=400&auto=format&fit=crop";
          }}
        />

        {/* Source Badge (Youtube link) */}
        {!isSoftDeleted && video.sourceType === "url" && (
          <div className="absolute top-2.5 left-2.5">
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-black/60 text-white backdrop-blur-md flex items-center gap-1">
              <ExternalLink className="w-3 h-3" />
              <span>Link URL</span>
            </span>
          </div>
        )}

        {/* Duration or File Size Badge */}
        {!isSoftDeleted && (video.duration || video.fileSize) && (
          <div className="absolute bottom-2.5 right-2.5">
            <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-black/75 text-white backdrop-blur-xs">
              {video.duration || video.fileSize}
            </span>
          </div>
        )}

        {/* Center Overlay Icon for Approved */}
        {isApproved && (
          <Link
            href="/watch/demo"
            className="absolute inset-0 bg-black/20 hover:bg-black/35 flex items-center justify-center transition-colors group/play"
            title="Bấm để vào học ngay"
          >
            <div className="w-11 h-11 rounded-full bg-[#5B8267] text-white flex items-center justify-center shadow-lg group-hover/play:scale-110 active:scale-95 transition-all">
              <Play className="w-5 h-5 fill-white ml-0.5" />
            </div>
          </Link>
        )}

        {/* Overlay Spinner for Loading / Processing video */}
        {(isProcessing || isPendingReview) && (
          <div className="absolute inset-0 bg-black/50 backdrop-blur-[2px] flex flex-col items-center justify-center gap-1.5 text-white pointer-events-none">
            <div className="w-10 h-10 rounded-full bg-black/60 backdrop-blur-md border border-white/20 text-white flex items-center justify-center shadow-lg">
              <Loader2 className="w-5 h-5 animate-spin text-[#E8A33D]" />
            </div>
            <span className="text-[11px] font-bold text-white/95 drop-shadow-sm">
              Đang tải video...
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
          {/* Header Row: Category & Status Badge */}
          <div className="flex items-center justify-between gap-2 flex-wrap mb-1.5">
            {/* Category Slug Badge với màu sắc Curator */}
            {video.category && video.category !== "Chưa phân loại" ? (
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-xs font-bold transition-all shadow-2xs font-mono",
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
                title={video.category}
              >
                <Tag className="w-3 h-3 shrink-0" />
                <span>{video.categorySlug || toSlug(video.category)}</span>
              </span>
            ) : (
              <span className="text-xs font-semibold text-slate-400">
                Chưa phân loại
              </span>
            )}

            {/* Status Pills */}
            {isSoftDeleted && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700 shadow-2xs">
                <Archive className="w-3.5 h-3.5 text-slate-500" />
                <span>Đã bị xóa bởi Curator</span>
              </span>
            )}

            {isProcessing || isPendingReview ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#E8A33D]/15 text-[#9A5C05] dark:text-[#E8A33D] border border-[#E8A33D]/30 shadow-2xs">
                <Loader2 className="w-3.5 h-3.5 text-[#E8A33D] animate-spin" />
                <span>Đang tải video</span>
              </span>
            ) : null}

            {isApproved && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#5B8267]/15 text-[#5B8267] dark:bg-[#5B8267]/20 dark:text-emerald-300 border border-[#5B8267]/30 shadow-2xs">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#5B8267]" />
                <span>Đã duyệt</span>
              </span>
            )}

            {isRejected && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30 shadow-2xs">
                <XCircle className="w-3.5 h-3.5 text-rose-600" />
                <span>Bị từ chối</span>
              </span>
            )}

            {isCanceled && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Đã hủy bởi người dùng</span>
              </span>
            )}
          </div>

          {/* Title */}
          <div>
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
          </div>

          {video.japaneseTitle && (
            <p className="text-xs text-slate-500 dark:text-slate-400 font-japanese mt-0.5 line-clamp-1">
              {video.japaneseTitle}
            </p>
          )}

          {/* User Description */}
          {video.description && (
            <div className="mt-2 bg-slate-50 dark:bg-slate-800/50 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800">
              <RichTextViewer content={video.description} compact />
            </div>
          )}

          {/* Panel: Đã bị xóa bởi Curator */}
          {isSoftDeleted && (
            <div className="mt-2.5 p-2.5 rounded-xl bg-slate-200/60 dark:bg-slate-800/60 border border-slate-300 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-400 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-slate-400" />
              <p className="leading-snug">
                Video này đã bị ban biên tập (Curator) xóa mềm khỏi hệ thống. Nội dung tạm thời không khả dụng cho việc học tập.
              </p>
            </div>
          )}

          {/* Panel: Đã hủy bởi người dùng */}
          {isCanceled && (
            <div className="mt-2.5 p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-slate-400" />
              <p className="leading-snug">
                {video.cancelReason || "Tiến trình nạp video bị gián đoạn hoặc hủy bởi người dùng."}
              </p>
            </div>
          )}
        </div>

        {/* 3. Bottom Row: Stats & Action Buttons */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800/80 flex-wrap gap-2">
          {/* Metadata: Vocab count / Time */}
          <div className="flex items-center gap-3 text-xs text-slate-400">
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              <span>{video.importedAt}</span>
            </span>

            {isApproved && video.vocabularyCount !== undefined && (
              <span className="flex items-center gap-1 font-medium text-slate-600 dark:text-slate-300">
                <BookOpen className="w-3.5 h-3.5 text-[#5B8267]" />
                <span>{video.vocabularyCount} từ vựng</span>
              </span>
            )}

            {isApproved && video.grammarPointsCount !== undefined && (
              <span className="hidden sm:inline-flex items-center gap-1 font-medium text-slate-600 dark:text-slate-300">
                <Sparkles className="w-3.5 h-3.5 text-[#2E90D9]" />
                <span>{video.grammarPointsCount} ngữ pháp</span>
              </span>
            )}
          </div>

          {/* Action CTAs */}
          <div className="flex items-center gap-2">
            {/* Nếu đã duyệt -> Nút Vào học và Chỉnh sửa (Đã xử lý xong, không cho phép hủy hoặc xóa) */}
            {isApproved && (
              <>
                <Link
                  href="/watch/demo"
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-[#5B8267] hover:bg-[#4d6f57] text-white font-bold text-xs inline-flex items-center gap-1.5 shadow-sm active:scale-98 transition-all"
                >
                  <Play className="w-3.5 h-3.5 fill-white" />
                  <span>Vào học</span>
                </Link>
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => onEdit?.(video)}
                  className="p-2 rounded-xl text-slate-400 hover:text-[#5B8267] hover:bg-[#5B8267]/10 dark:hover:bg-[#5B8267]/20 transition-colors cursor-pointer disabled:opacity-50"
                  title="Chỉnh sửa thông tin video"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
              </>
            )}

            {/* Nếu đã bị xóa mềm bởi Curator */}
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

            {/* Nếu đang xử lý */}
            {isProcessing && (
              <div className="min-h-[40px] px-4 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 font-bold text-xs inline-flex items-center gap-2 select-none shadow-2xs">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#E8A33D]" />
                <span>Đang tải video...</span>
              </div>
            )}

            {/* Nếu đang kiểm tra (chờ duyệt) */}
            {isPendingReview && (
              <>
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => onEdit?.(video)}
                  className="p-2 rounded-xl text-slate-400 hover:text-[#5B8267] hover:bg-[#5B8267]/10 dark:hover:bg-[#5B8267]/20 transition-colors cursor-pointer disabled:opacity-50"
                  title="Chỉnh sửa thông tin video"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => onDelete?.(video.id)}
                  className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/20 transition-colors cursor-pointer disabled:opacity-50"
                  title="Xóa yêu cầu video này"
                >
                  {isDeleting ? <Loader2 className="w-4 h-4 animate-spin text-rose-500" /> : <Trash2 className="w-4 h-4" />}
                </button>
              </>
            )}

            {/* Nếu bị từ chối */}
            {isRejected && (
              <>
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => onRetry?.(video.id)}
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-[#5B8267] hover:bg-[#4d6f57] text-white font-bold text-xs inline-flex items-center gap-1.5 shadow-sm active:scale-98 transition-all cursor-pointer disabled:opacity-50"
                  title="Chỉnh sửa và gửi lại yêu cầu duyệt"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>Gửi lại yêu cầu</span>
                </button>
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => onEdit?.(video)}
                  className="p-2 rounded-xl text-slate-400 hover:text-[#5B8267] hover:bg-[#5B8267]/10 dark:hover:bg-[#5B8267]/20 transition-colors cursor-pointer disabled:opacity-50"
                  title="Chỉnh sửa thông tin video"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
              </>
            )}

            {/* Nếu đã hủy */}
            {isCanceled && (
              <>
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => onRetry?.(video.id)}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#2E90D9] hover:bg-[#257ab8] text-white font-bold text-xs inline-flex items-center gap-1.5 shadow-sm active:scale-98 transition-all cursor-pointer disabled:opacity-50"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>Thử lại</span>
                </button>
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => onEdit?.(video)}
                  className="p-2 rounded-xl text-slate-400 hover:text-[#5B8267] hover:bg-[#5B8267]/10 dark:hover:bg-[#5B8267]/20 transition-colors cursor-pointer disabled:opacity-50"
                  title="Chỉnh sửa thông tin video"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
