"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ChevronRight,
  Home,
  CheckCircle2,
  Clock,
  XCircle,
  AlertTriangle,
  User,
  CreditCard,
  Gauge,
  Film,
  Calendar,
  Sparkles,
  ArrowLeft,
  ShieldCheck,
  Check,
  FileVideo,
  FileAudio,
  HardDrive,
  Layers,
  Activity,
  Tv,
} from "lucide-react";
import {
  IngestionRequest,
  mockIngestionRequests,
} from "@/types/curator-requests";

// Helper for user initials avatar fallback
function getInitials(name: string) {
  const parts = name.trim().split(" ");
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

export default function CuratorRequestDetailPage() {
  const params = useParams();
  const requestId = params?.id as string;

  // Find request from mock data
  const initialRequest = useMemo(() => {
    return (
      mockIngestionRequests.find((r) => r.id === requestId) ||
      mockIngestionRequests[0]
    );
  }, [requestId]);

  const [request] = useState<IngestionRequest>(initialRequest);
  const [selectedVideoIndex, setSelectedVideoIndex] = useState<number>(0);
  const activeVideo = request.videos[selectedVideoIndex] || request.videos[0];

  // Compute total duration of all videos in this request
  const totalDurationSeconds = useMemo(() => {
    return request.videos.reduce((acc, v) => acc + v.durationSeconds, 0);
  }, [request.videos]);

  const totalDurationMinutes = Math.ceil(totalDurationSeconds / 60);

  // Check quota sufficiency: remaining minutes vs total request minutes
  const isQuotaSufficient = request.learner.remainingMinutes >= totalDurationMinutes;
  const isVideoCountWithinLimit =
    request.videos.length <= request.learner.maxVideosPerRequest;

  return (
    <div className="w-full space-y-6 text-slate-800 dark:text-slate-100 pb-16">
      {/* ── Breadcrumb Navigation ── */}
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 overflow-x-auto whitespace-nowrap pb-1"
      >
        <Link
          href="/curator/videos"
          className="flex items-center gap-1 hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-colors"
        >
          <Home className="w-3.5 h-3.5 shrink-0" />
          <span>Curator</span>
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        <Link
          href="/curator/requests"
          className="hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-colors"
        >
          Hàng đợi Yêu cầu Nạp
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        <span className="font-semibold text-slate-800 dark:text-slate-200 font-mono">
          {request.requestNumber}
        </span>
      </nav>

      {/* ── Top Header with Action Bar & Badges ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200/80 dark:border-slate-800/80 pb-5">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <Link
              href="/curator/requests"
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
              title="Quay lại danh sách hàng đợi"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <span>{request.title}</span>
            </h1>
            <span className="font-mono text-xs px-2.5 py-1 rounded-md font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700">
              {request.requestNumber}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1.5 flex items-center gap-3 flex-wrap">
            <span className="flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              Nộp lúc:{" "}
              {new Date(request.createdAt).toLocaleString("vi-VN", {
                hour: "2-digit",
                minute: "2-digit",
                day: "2-digit",
                month: "2-digit",
                year: "numeric",
              })}
            </span>
            <span>•</span>
            <span className="flex items-center gap-1">
              <Film className="w-3.5 h-3.5 text-slate-400" />
              Số lượng: {request.videos.length} video đính kèm
            </span>
          </p>
        </div>

        {/* Status Pill in Header */}
        <div className="flex items-center gap-2">
          {request.status === "pending_review" && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-400/30">
              <Clock className="w-4 h-4" />
              Chờ thẩm định bản quyền
            </span>
          )}
          {request.status === "engine_processing" && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-400/30 animate-pulse">
              <Sparkles className="w-4 h-4" />
              Đang chạy AI Engine
            </span>
          )}
          {request.status === "rejected" && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full bg-rose-500/15 text-rose-700 dark:text-rose-400 border border-rose-400/30">
              <XCircle className="w-4 h-4" />
              Đã từ chối yêu cầu
            </span>
          )}
          {request.status === "completed" && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] border border-[#5B8267]/30">
              <CheckCircle2 className="w-4 h-4" />
              Hoàn tất bóc tách
            </span>
          )}
        </div>
      </div>

      {/* ── SECTION 1: Learner Profile & Subscription Quota Verification (Flow 1: Digestion) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Card 1A: Learner Profile Card */}
        <div className="p-4 rounded-xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#151f28] shadow-sm space-y-3.5">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/80 pb-3">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-indigo-500/10 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                <User className="w-4 h-4" />
              </div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Thông tin Học viên Nộp Yêu Cầu
              </h2>
            </div>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
              ID: {request.learner.learnerId}
            </span>
          </div>

          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full overflow-hidden shrink-0 border-2 border-[#5B8267]/30 bg-slate-100 dark:bg-slate-800 flex items-center justify-center font-bold text-sm text-slate-700 dark:text-slate-300">
              {request.learner.learnerAvatar ? (
                <img
                  src={request.learner.learnerAvatar}
                  alt={request.learner.learnerName}
                  className="w-full h-full object-cover"
                />
              ) : (
                getInitials(request.learner.learnerName)
              )}
            </div>
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="font-semibold text-sm text-slate-900 dark:text-white truncate">
                  {request.learner.learnerName}
                </p>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] border border-[#5B8267]/30">
                  {request.learner.packageTier}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate font-mono">
                {request.learner.learnerEmail}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Gói kích hoạt: <strong className="text-slate-700 dark:text-slate-300">{request.learner.packageName}</strong>
              </p>
            </div>
          </div>
        </div>

        {/* Card 1B: Subscription Quota & Allowance Meter (Bảng learner_subscriptions) */}
        <div className="p-4 rounded-xl border border-[#5B8267]/40 bg-white dark:bg-[#151f28] shadow-sm space-y-3.5">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/80 pb-3">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] flex items-center justify-center">
                <CreditCard className="w-4 h-4" />
              </div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Kiểm Tra Hạn Mức Gói (Subscription Quota)
              </h2>
            </div>
            <span
              className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
                isQuotaSufficient
                  ? "bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] border-[#5B8267]/30"
                  : "bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-400/30"
              }`}
            >
              {isQuotaSufficient ? "✓ Đủ hạn mức xử lý" : "⚠️ Vượt hạn mức"}
            </span>
          </div>

          <div className="space-y-2.5">
            {/* Progress bar */}
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-500 dark:text-slate-400">
                  Hạn mức đã dùng:{" "}
                  <strong className="text-slate-800 dark:text-slate-200">
                    {request.learner.usedMinutes} / {request.learner.totalMinutes} phút
                  </strong>
                </span>
                <span className="font-semibold text-[#5B8267] dark:text-[#7ba989]">
                  Còn {request.learner.remainingMinutes} phút
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-[#5B8267] rounded-full transition-all duration-300"
                  style={{
                    width: `${Math.min(
                      100,
                      (request.learner.usedMinutes / request.learner.totalMinutes) * 100
                    )}%`,
                  }}
                />
              </div>
            </div>

            {/* Quota comparison grid */}
            <div className="grid grid-cols-2 gap-2 text-xs pt-1">
              <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0e161e] border border-slate-200/80 dark:border-slate-800/80">
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Thời lượng yêu cầu này:
                </p>
                <p className="font-mono font-bold text-slate-900 dark:text-white mt-0.5">
                  ~{totalDurationMinutes} phút ({totalDurationSeconds}s)
                </p>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  {request.videos.length} video trong playlist
                </p>
              </div>

              <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0e161e] border border-slate-200/80 dark:border-slate-800/80">
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Giới hạn nạp / Request:
                </p>
                <p className="font-mono font-bold text-slate-900 dark:text-white mt-0.5">
                  Tối đa {request.learner.maxVideosPerRequest} videos
                </p>
                <p
                  className={`text-[10px] mt-0.5 font-medium ${
                    isVideoCountWithinLimit
                      ? "text-[#5B8267] dark:text-[#7ba989]"
                      : "text-rose-600"
                  }`}
                >
                  {isVideoCountWithinLimit ? "✓ Đúng giới hạn gói" : "⚠️ Vượt số lượng"}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── SECTION 2: Multi-Video Playlist & Player Preview (1-N Video Relation) ── */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-teal-500/10 dark:bg-teal-500/20 text-teal-600 dark:text-teal-400 flex items-center justify-center">
              <Film className="w-4 h-4" />
            </div>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-800 dark:text-slate-200">
              Kiểm Tra Media &amp; Video Đính Kèm ({request.videos.length} Video)
            </h2>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Đang xem: <strong className="text-slate-800 dark:text-slate-200">Tập {activeVideo.videoOrder} / {request.videos.length}</strong>
          </span>
        </div>

        {/* 2-Column Grid: Playlist Selector (if > 1) & Player + Specs */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Column: Playlist Switcher (if multi-video) or Video Overview */}
          <div className={`${request.videos.length > 1 ? "lg:col-span-5" : "lg:col-span-4"} space-y-3`}>
            <div className="p-3.5 rounded-xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#151f28] shadow-sm space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                  Playlist trong Yêu Cầu
                </span>
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-medium">
                  {request.videos.length} video
                </span>
              </div>

              <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
                {request.videos.map((vid, idx) => {
                  const isSelected = idx === selectedVideoIndex;
                  return (
                    <button
                      key={vid.id}
                      onClick={() => setSelectedVideoIndex(idx)}
                      className={`w-full text-left p-3 rounded-lg border transition-all flex items-start gap-3 min-h-[44px] ${
                        isSelected
                          ? "border-[#5B8267] bg-[#5B8267]/10 dark:bg-[#5B8267]/15 ring-1 ring-[#5B8267]"
                          : "border-slate-200/80 dark:border-slate-800/80 bg-slate-50/50 dark:bg-[#0e161e]/50 hover:bg-slate-100/80 dark:hover:bg-[#1a2632]"
                      }`}
                    >
                      {/* Thumbnail badge */}
                      <div className="relative w-16 h-11 rounded-md overflow-hidden bg-black shrink-0">
                        <img
                          src={vid.thumbnailUrl}
                          alt={vid.title}
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute bottom-0.5 right-0.5 text-[9px] font-mono bg-black/80 text-white px-1 rounded">
                          {vid.durationFormatted}
                        </span>
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
                              isSelected
                                ? "bg-[#5B8267] text-white"
                                : "bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300"
                            }`}
                          >
                            Tập {vid.videoOrder}
                          </span>
                          {vid.jlptTarget && (
                            <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300">
                              {vid.jlptTarget}
                            </span>
                          )}
                        </div>
                        <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 line-clamp-1 mt-1">
                          {vid.title}
                        </p>
                        {vid.japaneseTitle && (
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 font-japanese line-clamp-1">
                            {vid.japaneseTitle}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Video metadata snippet card */}
            <div className="p-3.5 rounded-xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#151f28] shadow-sm space-y-2">
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                Mô tả &amp; Mục đích học tập
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {activeVideo.description || "Học viên chưa cung cấp mô tả chi tiết."}
              </p>
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>Thể loại: <strong className="text-slate-800 dark:text-slate-200">{activeVideo.category}</strong></span>
                <span>Dung lượng: <strong className="text-slate-800 dark:text-slate-200">{activeVideo.fileSizeFormatted}</strong></span>
              </div>
            </div>
          </div>

          {/* Right Column: HTML5 Video Player Preview + Technical Specs Inspector */}
          <div className={`${request.videos.length > 1 ? "lg:col-span-7" : "lg:col-span-8"} space-y-3`}>
            {/* Player Container */}
            <div className="p-3 rounded-xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#151f28] shadow-sm space-y-3">
              <div className="relative aspect-video rounded-lg overflow-hidden bg-black flex items-center justify-center group">
                <video
                  key={activeVideo.id}
                  src={activeVideo.videoUrl}
                  poster={activeVideo.thumbnailUrl}
                  controls
                  className="w-full h-full object-contain"
                  preload="metadata"
                />
              </div>

              {/* Title & Japanese subtitle preview */}
              <div className="px-1 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                    {activeVideo.title}
                  </h3>
                  <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                    {activeVideo.durationFormatted}
                  </span>
                </div>
                {activeVideo.japaneseTitle && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-japanese">
                    Tiêu đề gốc tiếng Nhật:{" "}
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      {activeVideo.japaneseTitle}
                    </span>
                  </p>
                )}
              </div>
            </div>

            {/* Technical Media Specs Grid (ASR & Whisper Readiness) */}
            <div className="p-4 rounded-xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#151f28] shadow-sm space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/80 pb-2">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded bg-teal-500/10 text-teal-600 dark:text-teal-400 flex items-center justify-center">
                    <Activity className="w-3.5 h-3.5" />
                  </div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    Thông số Kỹ thuật &amp; Tiêu chuẩn Whisper ASR
                  </h3>
                </div>
                <span className="text-[11px] font-semibold text-[#5B8267] dark:text-[#7ba989]">
                  ✓ Sẵn sàng bóc tách âm thanh
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0e161e] border border-slate-200/80 dark:border-slate-800/80">
                  <p className="text-[10px] text-slate-400 flex items-center gap-1">
                    <FileVideo className="w-3 h-3" />
                    Độ phân giải
                  </p>
                  <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                    {activeVideo.resolution}
                  </p>
                  <p className="text-[10px] text-slate-400">{activeVideo.fps} FPS</p>
                </div>

                <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0e161e] border border-slate-200/80 dark:border-slate-800/80">
                  <p className="text-[10px] text-slate-400 flex items-center gap-1">
                    <Layers className="w-3 h-3" />
                    Codec Video
                  </p>
                  <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                    {activeVideo.codec}
                  </p>
                  <p className="text-[10px] text-[#5B8267] dark:text-[#7ba989]">Tương thích Web</p>
                </div>

                <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0e161e] border border-slate-200/80 dark:border-slate-800/80">
                  <p className="text-[10px] text-slate-400 flex items-center gap-1">
                    <FileAudio className="w-3 h-3" />
                    Định dạng Audio
                  </p>
                  <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                    16kHz Mono WAV
                  </p>
                  <p className="text-[10px] text-slate-400">{activeVideo.audioSampleRate}</p>
                </div>

                <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0e161e] border border-slate-200/80 dark:border-slate-800/80">
                  <p className="text-[10px] text-slate-400 flex items-center gap-1">
                    <HardDrive className="w-3 h-3" />
                    Dung lượng
                  </p>
                  <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                    {activeVideo.fileSizeFormatted}
                  </p>
                  <p className="text-[10px] text-slate-400">Đã nén tối ưu</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
