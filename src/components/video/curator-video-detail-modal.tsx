"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  X,
  Play,
  ShieldCheck,
  Clock,
  FolderKanban,
  Tag,
  BookOpen,
  ChevronRight,
  ExternalLink,
} from "lucide-react";
import { VideoItem } from "@/types/discovery";
import { TagBadge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface CuratorVideoDetailModalProps {
  video: VideoItem | null;
  isOpen: boolean;
  onClose: () => void;
}

function cleanDescription(text?: string): string {
  if (!text) return "";
  return text
    .replace(/<\/p>/gi, "\n\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .trim();
}

export function CuratorVideoDetailModal({
  video,
  isOpen,
  onClose,
}: CuratorVideoDetailModalProps) {
  const [isMounted, setIsMounted] = useState<boolean>(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Đóng modal khi nhấn phím Escape
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isMounted || !isOpen || !video) {
    return null;
  }

  const seriesLink =
    video.seriesId || video.seriesSlug
      ? `/series/${video.seriesId || video.seriesSlug}?episode=${video.id}`
      : null;

  const desc = cleanDescription(video.description);

  const modalContent = (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header với Huy hiệu Curator & Nút đóng */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 shrink-0">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#f3f7f4] dark:bg-[#5B8267]/25 text-[#395342] dark:text-[#b5dec0] border border-[#c7dccd] dark:border-[#7da78c]/50 shadow-2xs">
              <ShieldCheck className="w-3.5 h-3.5 text-[#5B8267] dark:text-[#a3c4ad]" />
              <span>Video Tuyển Chọn Bởi Curator</span>
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            title="Đóng cửa sổ"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Nội dung chi tiết cuộn được */}
        <div className="overflow-y-auto px-5 sm:px-6 py-5 space-y-4">
          {/* 16:9 Thumbnail có Duration & stats */}
          <div className="relative aspect-video w-full rounded-2xl overflow-hidden bg-slate-950 shadow-md border border-slate-200/80 dark:border-slate-800">
            <img
              src={video.thumbnail}
              alt={video.title}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent pointer-events-none" />

            {/* Fit score badge on top-left */}
            {video.comprehensibilityScore != null && (
              <div className="absolute top-2.5 left-2.5 z-10">
                <span className="px-2.5 py-0.5 rounded-md bg-[#5B8267]/95 text-white text-[10.5px] font-extrabold tracking-tight shadow-md backdrop-blur-xs">
                  Phù hợp {video.comprehensibilityScore}%
                </span>
              </div>
            )}

            {/* Vocabulary stats badge */}
            {video.knownWordsCount != null && video.newWordsCount != null && (
              <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5 z-10">
                {video.knownRatio != null && (
                  <span className="px-2 py-0.5 rounded-md bg-[#5B8267]/95 text-white text-[10.5px] font-extrabold tracking-tight shadow-md backdrop-blur-xs ring-1 ring-[#a3c4ad]/40">
                    Độ quen thuộc ước tính {Math.round(video.knownRatio * 100)}%
                  </span>
                )}
                <span className="px-2 py-0.5 rounded-md bg-sky-600/95 text-white text-[10.5px] font-extrabold tracking-tight shadow-md backdrop-blur-xs">
                  {video.newWordsCount} từ có thể chưa quen
                </span>
              </div>
            )}

            {/* Thời lượng */}
            {video.duration && (
              <div className="absolute bottom-2.5 right-2.5 px-2.5 py-1 rounded-md bg-black/80 backdrop-blur-sm text-white text-xs font-mono font-medium flex items-center gap-1 shadow-sm">
                <Clock className="w-3 h-3 text-[#a3c4ad]" />
                <span>{video.duration}</span>
              </div>
            )}
          </div>

          {/* Tiêu đề & Danh mục */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <TagBadge theme={video.tagTheme}>{video.tag}</TagBadge>
              {video.seriesName && (
                <span className="inline-flex items-center gap-1 text-xs text-[#5B8267] dark:text-[#7ba989] font-semibold bg-[#5B8267]/10 dark:bg-[#5B8267]/20 px-2.5 py-0.5 rounded-full">
                  <FolderKanban className="w-3 h-3" />
                  <span>Chuỗi: {video.seriesName}</span>
                </span>
              )}
            </div>

            <h2 className="text-lg sm:text-xl font-black text-[#2d3436] dark:text-white leading-snug">
              {video.title}
            </h2>
          </div>

          {video.recommendationReason && (
            <div className="p-3 rounded-2xl bg-[#5B8267]/12 dark:bg-[#5B8267]/25 border border-[#5B8267]/30 dark:border-[#7da78c]/45 text-xs text-[#395342] dark:text-[#c7dccd] font-medium">
              {video.recommendationReason}
            </div>
          )}

          {/* Mô tả chi tiết do Curator biên soạn */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 space-y-1.5">
            <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
              <BookOpen className="w-3.5 h-3.5 text-[#5B8267]" />
              <span className="text-[11px] font-bold uppercase tracking-wider">
                Mô tả &amp; Mục tiêu bài học từ Curator
              </span>
            </div>

            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
              {desc ||
                "Video bài học chất lượng cao được tuyển chọn và kiểm duyệt kỹ lưỡng bởi đội ngũ Curator Rakushu, tích hợp đầy đủ phụ đề Furigana song ngữ chuẩn xác, giải thích từ vựng ngữ cảnh và bài tập tương tác."}
            </p>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 sm:px-6 sm:py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 flex flex-col sm:flex-row items-center justify-between gap-2.5 shrink-0">
          <div className="flex items-center gap-2 w-full sm:w-auto">
            {seriesLink && (
              <Link
                href={seriesLink}
                onClick={onClose}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-all cursor-pointer shadow-2xs"
              >
                <FolderKanban className="w-3.5 h-3.5 text-[#5B8267]" />
                <span>Xem chuỗi bài học</span>
              </Link>
            )}

            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold transition-colors cursor-pointer"
            >
              Đóng
            </button>
          </div>

          <Link
            href={`/watch/${video.id}`}
            onClick={onClose}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#5B8267] hover:bg-[#486b53] text-white text-xs sm:text-sm font-bold shadow-md hover:shadow-lg transition-all active:scale-95 cursor-pointer"
          >
            <Play className="w-4 h-4 fill-white" />
            <span>Vào xem trực tiếp</span>
          </Link>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}

