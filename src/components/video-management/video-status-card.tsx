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
  ShieldCheck,
  FileVideo,
  ExternalLink,
  Loader2,
  Edit3,
  Tag,
} from "lucide-react";
import { ImportedVideo } from "@/types/video-management";
import { RichTextViewer } from "@/components/ui/rich-text-viewer";
import { toSlug } from "@/lib/slug";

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
  const isApproved = video.status === "approved" || video.status === "completed";
  const isPendingReview = video.status === "pending_review";
  const isRejected = video.status === "rejected";
  const isCanceled = video.status === "canceled";
  const isProcessing = video.status === "processing";

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/90 dark:border-slate-800 p-4 sm:p-5 shadow-2xs hover:shadow-md transition-all duration-200 flex flex-col md:flex-row gap-4 sm:gap-5 items-start relative group">
      {/* 1. Thumbnail Container */}
      <div className="w-full md:w-56 lg:w-64 aspect-video rounded-2xl overflow-hidden relative shrink-0 bg-slate-100 dark:bg-slate-800 border border-slate-100 dark:border-slate-750">
        <img
          src={video.thumbnail}
          alt={video.title}
          className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300"
          onError={(e) => {
            (e.target as HTMLImageElement).src =
              "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?q=80&w=400&auto=format&fit=crop";
          }}
        />

        {/* Source Badge (Youtube link vs Uploaded file) */}
        <div className="absolute top-2.5 left-2.5">
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-black/60 text-white backdrop-blur-md flex items-center gap-1">
            {video.sourceType === "url" ? (
              <>
                <ExternalLink className="w-3 h-3" />
                <span>Link URL</span>
              </>
            ) : (
              <>
                <FileVideo className="w-3 h-3" />
                <span>File tải lên</span>
              </>
            )}
          </span>
        </div>

        {/* Duration or File Size Badge */}
        {(video.duration || video.fileSize) && (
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

        {/* Overlay Icon for Processing AI */}
        {isProcessing && (
          <div className="absolute inset-0 bg-violet-950/35 backdrop-blur-[1px] flex flex-col items-center justify-center text-white gap-1.5 p-2 text-center pointer-events-none">
            <div className="w-9 h-9 rounded-full bg-violet-600/90 text-white flex items-center justify-center shadow-md border border-violet-300/40">
              <Sparkles className="w-4 h-4 animate-pulse text-amber-200" />
            </div>
            <span className="text-[10px] font-bold text-violet-100 tracking-wide uppercase bg-black/50 px-2 py-0.5 rounded-full">
              AI Analyzing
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
                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-xs font-bold transition-all shadow-2xs font-mono"
                style={{
                  backgroundColor: `${video.categoryColor || "#5B8267"}18`,
                  color: video.categoryColor || "#5B8267",
                  border: `1px solid ${video.categoryColor || "#5B8267"}40`,
                }}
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
            {isProcessing && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-violet-500/15 text-violet-700 dark:text-violet-300 border border-violet-500/30 shadow-2xs animate-pulse">
                <Sparkles className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
                <span>AI đang phân tích</span>
              </span>
            )}

            {isPendingReview && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#E8A33D]/15 text-[#9A5C05] dark:text-[#E8A33D] border border-[#E8A33D]/30 shadow-2xs">
                <Clock className="w-3.5 h-3.5 text-[#E8A33D]" />
                <span>Đang kiểm tra</span>
              </span>
            )}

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
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-snug line-clamp-1 group-hover:text-[#5B8267] transition-colors">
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

          {/* 0. Panel: AI đang phân tích (Processing by Whisper AI Engine) */}
          {isProcessing && (
            <div className="mt-3 p-3.5 rounded-2xl bg-gradient-to-r from-violet-50/90 via-indigo-50/80 to-purple-50/90 dark:from-violet-950/30 dark:via-indigo-950/20 dark:to-purple-950/30 border border-violet-200/90 dark:border-violet-800/40 text-xs space-y-2.5">
              <div className="flex items-center justify-between text-violet-900 dark:text-violet-200 font-bold">
                <span className="flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-violet-600 dark:text-violet-400 animate-pulse" />
                  <span>AI Engine đang nhận diện &amp; phân tích nội dung</span>
                </span>
                <span className="text-[10px] font-mono font-bold text-violet-700 dark:text-violet-300 px-2 py-0.5 rounded-md bg-violet-200/70 dark:bg-violet-900/60">
                  {video.processingProgress !== undefined ? `${video.processingProgress}%` : "Đang xử lý"}
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-violet-100 dark:bg-violet-900/50 overflow-hidden shadow-inner">
                <div
                  className="h-full bg-gradient-to-r from-violet-500 via-indigo-500 to-[#5B8267] rounded-full transition-all duration-500"
                  style={{ width: `${video.processingProgress ?? 65}%` }}
                />
              </div>
              <p className="text-[11px] text-violet-700 dark:text-violet-300 leading-relaxed">
                {video.processingStage || "Hệ thống Whisper AI đang bóc tách âm thanh, nhận diện phụ đề tiếng Nhật tự động, phiên âm Furigana và trích xuất điểm ngữ pháp."}
              </p>
            </div>
          )}

          {/* 1. Panel: Đang kiểm tra (Pending Review by Curator) */}
          {isPendingReview && (
            <div className="mt-3 p-3.5 rounded-2xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-900/30 text-xs space-y-1.5">
              <div className="flex items-center justify-between text-amber-800 dark:text-amber-200 font-bold">
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#E8A33D]" />
                  <span>Curator đang thẩm định bản quyền & nội dung</span>
                </span>
                <span className="text-[10px] font-medium text-amber-600 dark:text-amber-400">
                  Thường mất 5 - 15 phút
                </span>
              </div>
              <p className="text-[11px] text-amber-700 dark:text-amber-300 leading-relaxed">
                Yêu cầu đã được chuyển vào hàng đợi tiếp nhận. Curator sẽ xác thực giấy phép Fair Use phi thương mại trước khi duyệt nạp vào hệ thống học tập.
              </p>
            </div>
          )}

          {/* 2. Panel: Bị từ chối (Rejection Reason & Curator Feedback) */}
          {isRejected && (
            <div className="mt-3 p-3.5 rounded-2xl bg-rose-50/80 dark:bg-rose-950/25 border border-rose-200/90 dark:border-rose-900/40 text-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-rose-800 dark:text-rose-300 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>Lý do Curator từ chối yêu cầu nạp video:</span>
                </span>
                {video.reviewedAt && (
                  <span className="text-[10px] text-rose-600/80 dark:text-rose-400 font-medium">
                    {video.reviewedAt}
                  </span>
                )}
              </div>
              <p className="text-rose-800 dark:text-rose-200 text-xs leading-relaxed font-semibold bg-white/80 dark:bg-rose-950/50 p-2.5 rounded-xl border border-rose-200/70 dark:border-rose-900/40">
                {video.rejectReason || "Video chưa đáp ứng tiêu chuẩn bản quyền học tập hoặc chất lượng âm thanh."}
              </p>
              {video.curatorFeedback && (
                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug">
                  <span className="font-bold text-slate-800 dark:text-slate-200">Gợi ý từ Curator:</span> {video.curatorFeedback}
                </p>
              )}
            </div>
          )}

          {/* 3. Panel: Đã hủy bởi người dùng */}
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
            {/* Nếu đã duyệt -> Nút Vào học */}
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
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => onDelete?.(video.id)}
                  className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/20 transition-colors cursor-pointer disabled:opacity-50"
                  title="Xóa video khỏi danh sách"
                >
                  {isDeleting ? <Loader2 className="w-4 h-4 animate-spin text-rose-500" /> : <Trash2 className="w-4 h-4" />}
                </button>
              </>
            )}

            {/* Nếu đang xử lý AI */}
            {isProcessing && (
              <>
                <div className="min-h-[40px] px-3.5 py-2 rounded-xl bg-violet-50 dark:bg-violet-950/40 text-violet-700 dark:text-violet-300 border border-violet-200 dark:border-violet-800 font-bold text-xs inline-flex items-center gap-1.5 select-none shadow-2xs">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-violet-600 dark:text-violet-400" />
                  <span>AI đang phân tích...</span>
                </div>
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => onCancel?.(video.id)}
                  className="min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold text-xs inline-flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-50"
                  title="Hủy tiến trình"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Hủy</span>
                </button>
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => onDelete?.(video.id)}
                  className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/20 transition-colors cursor-pointer disabled:opacity-50"
                  title="Xóa video này"
                >
                  {isDeleting ? <Loader2 className="w-4 h-4 animate-spin text-rose-500" /> : <Trash2 className="w-4 h-4" />}
                </button>
              </>
            )}

            {/* Nếu đang kiểm tra (chờ duyệt) */}
            {isPendingReview && (
              <>
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => onCancel?.(video.id)}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Hủy yêu cầu</span>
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
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => onDelete?.(video.id)}
                  className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/20 transition-colors cursor-pointer disabled:opacity-50"
                  title="Xóa video bị từ chối này"
                >
                  {isDeleting ? <Loader2 className="w-4 h-4 animate-spin text-rose-500" /> : <Trash2 className="w-4 h-4" />}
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
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => onDelete?.(video.id)}
                  className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/20 transition-colors cursor-pointer disabled:opacity-50"
                  title="Xóa video này"
                >
                  {isDeleting ? <Loader2 className="w-4 h-4 animate-spin text-rose-500" /> : <Trash2 className="w-4 h-4" />}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
