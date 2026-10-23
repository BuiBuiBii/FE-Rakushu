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
} from "lucide-react";
import { StudioVideo } from "./types";

interface VideoHeaderBannerProps {
  video: StudioVideo;
  hasUnsavedChanges: boolean;
  isAligningAi: boolean;
  onAiAutoAlign: () => void;
  onExportSrt: () => void;
  onExportJson: () => void;
  onSaveWorkspace: () => void;
  onPublishApprove: () => void;
}

export function VideoHeaderBanner({
  video,
  hasUnsavedChanges,
  isAligningAi,
  onAiAutoAlign,
  onExportSrt,
  onExportJson,
  onSaveWorkspace,
  onPublishApprove,
}: VideoHeaderBannerProps) {
  return (
    <div className="space-y-4">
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
          Video Học viên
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
            <Link
              href="/curator/videos"
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#151f28] transition-colors"
              title="Quay lại danh sách"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              {video.title}
            </h1>
            <span className="px-2 py-0.5 rounded font-mono font-bold text-[11px] bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
              {video.proficiency}
            </span>
            <span
              className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                video.status === "approved"
                  ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30"
                  : video.status === "rejected"
                  ? "bg-red-500/15 text-red-600 dark:text-red-400 border border-red-500/30"
                  : "bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30"
              }`}
            >
              {video.status === "approved"
                ? "Đã duyệt"
                : video.status === "rejected"
                ? "Từ chối"
                : "Chờ duyệt"}
            </span>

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
          <button
            type="button"
            onClick={onAiAutoAlign}
            disabled={isAligningAi}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-indigo-500/30 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/20 transition-colors disabled:opacity-50 min-h-[44px]"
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
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-[#5B8267]/40 bg-[#5B8267]/10 text-[#5B8267] dark:text-[#7ba989] hover:bg-[#5B8267]/20 transition-colors min-h-[44px]"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Lưu thay đổi</span>
          </button>

          <button
            type="button"
            onClick={onPublishApprove}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[#5B8267] text-white hover:bg-[#4a6b54] shadow-sm transition-colors min-h-[44px]"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Duyệt xuất bản</span>
          </button>
        </div>
      </div>

      {/* ── Video & Learner Information Banner ── */}
      <div className="rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/90 dark:border-slate-800/80 shadow-xs p-3.5 sm:p-4 space-y-2.5">
        {/* 1. Dòng 1: FullName Learner - Email - JLPT Level (Chỉ có ở video của Learner, video của Curator không có dòng 1) */}
        {video.videoType !== "Curated" && (
          <div className="flex items-center justify-between gap-2.5 flex-wrap pb-2.5 border-b border-slate-100 dark:border-slate-800/70 text-xs sm:text-sm">
            <div className="flex items-center gap-2 sm:gap-3 flex-wrap text-slate-700 dark:text-slate-300">
              <span className="inline-flex items-center gap-1.5 font-bold text-slate-900 dark:text-white">
                <span className="w-6 h-6 rounded-full bg-[#5B8267]/15 text-[#5B8267] flex items-center justify-center shrink-0">
                  <User className="w-3.5 h-3.5" />
                </span>
                <span>{video.uploaderName || "Nguyễn Văn Tuấn"}</span>
              </span>

              <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">•</span>

              <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-400 font-mono text-xs">
                <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>{video.uploaderEmail || "tuan.nguyen@rakushu.edu.vn"}</span>
              </span>

              <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">•</span>

              <div className="flex items-center gap-1.5">
                <span className="text-slate-500 dark:text-slate-400 text-xs">Trình độ JLPT:</span>
                <span className="px-2 py-0.5 rounded-md font-bold text-[11px] font-mono bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                  {video.proficiency || "N5"}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/25 flex items-center gap-1">
                <GraduationCap className="w-3.5 h-3.5" />
                Video Học viên (Learner)
              </span>
            </div>
          </div>
        )}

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
                {video.category || "Anime"}
              </span>
            </div>

            <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">•</span>

            <div className="flex items-center gap-1.5">
              <span className="text-slate-500 dark:text-slate-400 text-xs">Chuỗi bài học (Series):</span>
              <span className="px-2 py-0.5 rounded-md font-semibold text-xs bg-purple-500/10 text-purple-700 dark:text-purple-300 border border-purple-500/25 flex items-center gap-1">
                <Layers className="w-3 h-3 text-purple-600 dark:text-purple-400" />
                {video.seriesName || "Anime Shounen Phiêu lưu – Mùa 1"}
              </span>
            </div>
          </div>

          {video.videoType === "Curated" && (
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#5B8267]/10 text-[#5B8267] dark:text-[#7ba989] border border-[#5B8267]/25 flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                Nội dung Tuyển chọn (Curated)
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
