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
    </div>
  );
}
