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
  Loader2,
  CheckCircle2,
  FileVideo,
  ExternalLink,
} from "lucide-react";
import { ImportedVideo } from "@/types/video-management";
import { RichTextViewer } from "@/components/ui/rich-text-viewer";

interface VideoStatusCardProps {
  video: ImportedVideo;
  onCancel?: (id: string) => void;
  onRetry?: (id: string) => void;
  onDelete?: (id: string) => void;
}

export function VideoStatusCard({
  video,
  onCancel,
  onRetry,
  onDelete,
}: VideoStatusCardProps) {
  const isCompleted = video.status === "completed";
  const isProcessing = video.status === "processing";
  const isCanceled = video.status === "canceled";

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

        {/* Center Overlay Icon for Completed */}
        {isCompleted && (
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
      </div>

      {/* 2. Video Details Content */}
      <div className="flex-1 min-w-0 w-full flex flex-col justify-between space-y-3">
        <div>
          {/* Header Row: Category & Status Badge */}
          <div className="flex items-center justify-between gap-2 flex-wrap mb-1.5">
            <span className="text-xs font-semibold text-[#5B8267] dark:text-emerald-400">
              {video.category}
            </span>

            {/* Status Pills */}
            {isCompleted && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-[#5B8267]/10 text-[#5B8267] dark:bg-[#5B8267]/20 dark:text-emerald-300">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Sẵn sàng học</span>
              </span>
            )}

            {isProcessing && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-[#2E90D9]/10 text-[#2E90D9] dark:bg-[#2E90D9]/20 dark:text-sky-300">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Đang tải lên ({video.processingProgress || 50}%)</span>
              </span>
            )}

            {isCanceled && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-[#E8A33D]/10 text-[#E8A33D] dark:bg-[#E8A33D]/20 dark:text-amber-300">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Đã hủy / Lỗi</span>
              </span>
            )}
          </div>

          {/* Titles */}
          <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-snug line-clamp-1 group-hover:text-[#5B8267] transition-colors">
            {video.title}
          </h3>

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

          {/* Processing Progress Bar */}
          {isProcessing && (
            <div className="mt-3 space-y-1.5 p-3 rounded-2xl bg-sky-50/70 dark:bg-sky-950/20 border border-sky-100 dark:border-sky-900/30">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  {video.processingStage || "Tiến độ tải lên"}
                </span>
                <span className="font-bold font-mono text-[#2E90D9]">
                  {video.processingProgress || 45}%
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#2E90D9] transition-all duration-500"
                  style={{ width: `${video.processingProgress || 45}%` }}
                />
              </div>
            </div>
          )}

          {/* Canceled Reason Alert */}
          {isCanceled && (
            <div className="mt-2.5 p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#E8A33D]" />
              <p className="leading-snug">
                {video.cancelReason || "Tiến trình phân tích video bị gián đoạn hoặc hủy bởi người dùng."}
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

            {isCompleted && video.vocabularyCount !== undefined && (
              <span className="flex items-center gap-1 font-medium text-slate-600 dark:text-slate-300">
                <BookOpen className="w-3.5 h-3.5 text-[#5B8267]" />
                <span>{video.vocabularyCount} từ vựng</span>
              </span>
            )}
          </div>

          {/* Action CTAs */}
          <div className="flex items-center gap-2">
            {isCompleted && (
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
                  onClick={() => onDelete?.(video.id)}
                  className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/20 transition-colors"
                  title="Xóa video khỏi danh sách"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </>
            )}

            {isProcessing && (
              <button
                type="button"
                onClick={() => onCancel?.(video.id)}
                className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold text-xs inline-flex items-center gap-1.5 transition-colors"
              >
                <X className="w-3.5 h-3.5" />
                <span>Hủy xử lý</span>
              </button>
            )}

            {isCanceled && (
              <>
                <button
                  type="button"
                  onClick={() => onRetry?.(video.id)}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#2E90D9] hover:bg-[#257ab8] text-white font-bold text-xs inline-flex items-center gap-1.5 shadow-sm active:scale-98 transition-all"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>Thử lại</span>
                </button>
                <button
                  type="button"
                  onClick={() => onDelete?.(video.id)}
                  className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/20 transition-colors"
                  title="Xóa video này"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
