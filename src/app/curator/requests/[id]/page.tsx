"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ChevronRight,
  ChevronLeft,
  Home,
  CheckCircle2,
  Clock,
  XCircle,
  AlertTriangle,
  User,
  CreditCard,
  Film,
  Calendar,
  Sparkles,
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
  Check,
  FileVideo,
  FileAudio,
  HardDrive,
  Layers,
  Activity,
  Zap,
  X,
  ExternalLink,
  Cpu,
  Sliders,
  MessageSquare,
  Play,
  MonitorPlay,
  ListVideo,
} from "lucide-react";
import {
  IngestionRequest,
  IngestionRequestStatus,
  mockIngestionRequests,
  mockProcessingPolicies,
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

  // Find request from mock data (case-insensitive & supports both id & requestNumber)
  const initialRequest = useMemo(() => {
    if (!requestId) return mockIngestionRequests[0];
    const q = requestId.toLowerCase().replace(/[^a-z0-9]/g, "");
    return (
      mockIngestionRequests.find((r) => {
        const rId = r.id.toLowerCase().replace(/[^a-z0-9]/g, "");
        const rNum = r.requestNumber.toLowerCase().replace(/[^a-z0-9]/g, "");
        return rId === q || rNum === q || r.id === requestId || r.requestNumber === requestId;
      }) || mockIngestionRequests[0]
    );
  }, [requestId]);

  const [request] = useState<IngestionRequest>(initialRequest);
  const [selectedVideoIndex, setSelectedVideoIndex] = useState<number>(0);
  const activeVideo = request.videos[selectedVideoIndex] || request.videos[0];

  // Dynamic interactive review state
  const [reviewStep, setReviewStep] = useState<1 | 2 | 3>(1); // 1: Chính sách AI, 2: Bản quyền, 3: Phê duyệt & Kích hoạt
  const [requestStatus, setRequestStatus] = useState<IngestionRequestStatus>(initialRequest.status);
  const [selectedPolicyId, setSelectedPolicyId] = useState<string>(initialRequest.selectedPolicyId);
  const [checklist, setChecklist] = useState(initialRequest.copyright.checklist);
  const [curatorNotes, setCuratorNotes] = useState<string>(initialRequest.curatorNotes || "");
  const [rejectionReason, setRejectionReason] = useState<string>(initialRequest.rejectionReason || "");
  const [isRejectModalOpen, setIsRejectModalOpen] = useState<boolean>(false);
  const [rejectReasonInput, setRejectReasonInput] = useState<string>("");
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const selectedPolicy = useMemo(() => {
    return mockProcessingPolicies.find((p) => p.id === selectedPolicyId) || mockProcessingPolicies[0];
  }, [selectedPolicyId]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4000);
  };

  const toggleChecklistItem = (key: keyof typeof checklist) => {
    setChecklist((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const allChecklistPassed = Object.values(checklist).every(Boolean);

  // Trigger AI Engine (Whisper + GiNZA) -> Step 4
  const handleTriggerEngine = () => {
    setRequestStatus("engine_processing");
    showToast(
      `⚡ Đã kích hoạt AI Engine bóc tách tự động cho yêu cầu 「${request.requestNumber}」! Đang gửi sang pipeline xử lý.`
    );
  };

  // Confirm Rejection
  const handleConfirmRejection = () => {
    if (!rejectReasonInput.trim()) {
      alert("Vui lòng nhập lý do từ chối yêu cầu.");
      return;
    }
    setRequestStatus("rejected");
    setRejectionReason(rejectReasonInput.trim());
    setIsRejectModalOpen(false);
    showToast(`Đã từ chối yêu cầu 「${request.requestNumber}」. Đã bảo lưu hạn mức cho người học.`);
  };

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
          {requestStatus === "pending_review" && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-400/30">
              <Clock className="w-4 h-4" />
              Chờ thẩm định bản quyền
            </span>
          )}
          {requestStatus === "engine_processing" && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-400/30 animate-pulse">
              <Sparkles className="w-4 h-4" />
              Đang chạy AI Engine
            </span>
          )}
          {requestStatus === "rejected" && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full bg-rose-500/15 text-rose-700 dark:text-rose-400 border border-rose-400/30">
              <XCircle className="w-4 h-4" />
              Đã từ chối yêu cầu
            </span>
          )}
          {requestStatus === "completed" && (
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

      {/* ── Status Feedback Banner (if Processing or Rejected) ── */}
      {requestStatus === "engine_processing" && (
        <div className="p-4 rounded-xl border border-sky-400/40 bg-sky-500/10 dark:bg-sky-500/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in fade-in">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-sky-500/20 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5 animate-spin" />
            </div>
            <div>
              <p className="text-sm font-bold text-sky-900 dark:text-sky-200">
                AI Engine đang bóc tách tự động (Flow 1: Digestion • Bước 4)
              </p>
              <p className="text-xs text-sky-700 dark:text-sky-300 mt-0.5">
                Whisper Large-v3 đang trích xuất Subtitle Cues và GiNZA spaCy đang bóc tách Furigana/OOV.
              </p>
            </div>
          </div>
          <Link
            href="/curator/videos"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-sky-600 text-white hover:bg-sky-700 transition-colors shrink-0"
          >
            <span>Đến Kho Video &amp; Studio</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}

      {requestStatus === "rejected" && (
        <div className="p-4 rounded-xl border border-rose-400/40 bg-rose-500/10 dark:bg-rose-500/15 flex flex-col sm:flex-row sm:items-start justify-between gap-3 animate-in fade-in">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-rose-500/20 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0 mt-0.5">
              <XCircle className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-rose-900 dark:text-rose-200">
                Yêu cầu đã bị từ chối tiếp nhận
              </p>
              <p className="text-xs text-rose-700 dark:text-rose-300 mt-1 leading-relaxed">
                Lý do: <strong>{rejectionReason || "Không đạt chuẩn bản quyền hoặc chính sách cộng đồng."}</strong>
              </p>
              <p className="text-[11px] text-rose-600/80 dark:text-rose-400/80 mt-1">
                * Hạn mức tài khoản của học viên đã được hoàn trả nguyên vẹn.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ── SECTION 2: THANH CHỌN TẬP TOÀN KHUNG (FULL-WIDTH EPISODE SELECTOR BAR) ── */}
      <div className="w-full p-4 rounded-xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#151f28] shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800/80 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] flex items-center justify-center shrink-0">
              <ListVideo className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                  Thanh Chọn Tập ({request.videos.length} Video trong Yêu cầu)
                </h2>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                  Playlist
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Chọn từng tập để xem trước video, đối soát thông số âm thanh và bóc tách AI
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Đang chọn: <strong className="text-[#5B8267] dark:text-[#7ba989]">Tập {activeVideo.videoOrder} / {request.videos.length}</strong>
            </span>
          </div>
        </div>

        {/* Episode Tabs / Pills Bar (Khung ngang chọn tập) */}
        <div className="flex items-center gap-2.5 overflow-x-auto pb-1 pt-0.5 scrollbar-thin">
          {request.videos.map((vid, idx) => {
            const isSelected = idx === selectedVideoIndex;
            return (
              <button
                key={vid.id}
                type="button"
                onClick={() => setSelectedVideoIndex(idx)}
                className={`shrink-0 flex items-center gap-3 px-3.5 py-2.5 rounded-xl border text-xs transition-all cursor-pointer min-h-[46px] ${
                  isSelected
                    ? "border-[#5B8267] bg-[#5B8267]/15 dark:bg-[#5B8267]/20 text-[#5B8267] dark:text-[#7ba989] ring-2 ring-[#5B8267]/40 font-semibold shadow-sm"
                    : "border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-[#0e161e] text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#1a2632]"
                }`}
              >
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${
                    isSelected
                      ? "bg-[#5B8267] text-white shadow-sm"
                      : "bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300"
                  }`}
                >
                  {vid.videoOrder}
                </div>
                <div className="text-left max-w-[220px] truncate">
                  <p className="truncate text-xs font-medium">{vid.title}</p>
                  <div className="flex items-center gap-2 text-[10px] opacity-75 font-mono">
                    <span>{vid.durationFormatted}</span>
                    <span>•</span>
                    <span>{vid.fileSizeFormatted}</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── SECTION 3: HÀNG NGANG CHỨA VIDEO (TRÁI) & CÁC BƯỚC THẨM ĐỊNH (PHẢI) ── */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        {/* ══════════════════════════════════════════════════════════════════════
            CỘT TRÁI (7 Cột): TRÌNH PHÁT VIDEO & THÔNG SỐ KỸ THUẬT
            ══════════════════════════════════════════════════════════════════════ */}
        <div className="xl:col-span-7 flex flex-col space-y-4">
          {/* Player Container */}
          <div className="p-3.5 rounded-xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#151f28] shadow-sm space-y-3">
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

            {/* Title & Japanese subtitle preview & Action button */}
            <div className="px-1 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-bold text-sm text-slate-900 dark:text-white truncate">
                  {activeVideo.title}
                </h3>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                    {activeVideo.durationFormatted}
                  </span>
                  {/* Nút Mở video (làm màu lên, icon MonitorPlay) */}
                  <Link
                    href={`/curator/videos/${selectedVideoIndex === 0 ? "v1" : selectedVideoIndex === 1 ? "v2" : "v3"}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-[#5B8267] hover:bg-[#4a6b54] shadow-sm hover:shadow ring-1 ring-[#5B8267]/30 transition-all active:scale-95"
                    title="Mở video này trong Studio Kiểm định Phụ đề"
                  >
                    <MonitorPlay className="w-3.5 h-3.5" />
                    <span>Mở video</span>
                  </Link>
                </div>
              </div>

              {activeVideo.japaneseTitle && (
                <p className="text-xs text-slate-500 dark:text-slate-400 font-japanese">
                  Tiêu đề gốc tiếng Nhật:{" "}
                  <span className="font-medium text-slate-800 dark:text-slate-200">
                    {activeVideo.japaneseTitle}
                  </span>
                </p>
              )}

              {/* Mô tả & Mục đích học tập */}
              <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0e161e] border border-slate-200/80 dark:border-slate-800/80 text-xs text-slate-600 dark:text-slate-300 space-y-1">
                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase">
                  Mục đích học tập của người học:
                </p>
                <p className="leading-relaxed">
                  {activeVideo.description || "Học viên chưa cung cấp mô tả chi tiết."}
                </p>
              </div>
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

        {/* ══════════════════════════════════════════════════════════════════════
            CỘT PHẢI (5 Cột): QUY TRÌNH THẨM ĐỊNH TỪNG BƯỚC (STEP-BY-STEP WIZARD)
            ══════════════════════════════════════════════════════════════════════ */}
        <div className="xl:col-span-5 flex flex-col">
          <div className="p-4 rounded-xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#151f28] shadow-sm flex flex-col flex-1 space-y-4">
            {/* Stepper Navigation Indicator */}
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/80 pb-3">
              <div className="flex items-center gap-1.5 w-full">
                {/* Step 1 Tab */}
                <button
                  type="button"
                  onClick={() => setReviewStep(1)}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    reviewStep === 1
                      ? "bg-[#5B8267] text-white shadow-sm"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200"
                  }`}
                >
                  <span className="w-4 h-4 rounded-full bg-white/20 text-center text-[10px] leading-4">1</span>
                  <span>Chính sách AI</span>
                </button>

                <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />

                {/* Step 2 Tab */}
                <button
                  type="button"
                  onClick={() => setReviewStep(2)}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    reviewStep === 2
                      ? "bg-[#5B8267] text-white shadow-sm"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200"
                  }`}
                >
                  <span className="w-4 h-4 rounded-full bg-white/20 text-center text-[10px] leading-4">2</span>
                  <span>Bản quyền</span>
                </button>

                <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />

                {/* Step 3 Tab */}
                <button
                  type="button"
                  onClick={() => setReviewStep(3)}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    reviewStep === 3
                      ? "bg-[#5B8267] text-white shadow-sm"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200"
                  }`}
                >
                  <span className="w-4 h-4 rounded-full bg-white/20 text-center text-[10px] leading-4">3</span>
                  <span>Kích hoạt</span>
                </button>
              </div>
            </div>

            {/* ── BƯỚC 1: CHỌN CHÍNH SÁCH BÓC TÁCH AI (CHỈ ĐƯỢC CHỌN 1 LOẠI) ── */}
            {reviewStep === 1 && (
              <div className="space-y-3.5 animate-in fade-in duration-200">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-indigo-500/10 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                    <Cpu className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                      Bước 1: Chọn Chính Sách Bóc Tách AI
                    </h2>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Chỉ được chọn 1 cấu hình tối ưu nhất cho thể loại video
                    </p>
                  </div>
                </div>

                {/* Single Choice Radio Policies */}
                <div className="space-y-2">
                  {mockProcessingPolicies.map((pol) => {
                    const isChosen = pol.id === selectedPolicyId;
                    return (
                      <button
                        key={pol.id}
                        type="button"
                        onClick={() => setSelectedPolicyId(pol.id)}
                        className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer ${
                          isChosen
                            ? "border-[#5B8267] bg-[#5B8267]/10 dark:bg-[#5B8267]/15 ring-1 ring-[#5B8267]"
                            : "border-slate-200/80 dark:border-slate-800/80 bg-slate-50/60 dark:bg-[#0e161e]/60 hover:bg-slate-100 dark:hover:bg-[#1a2632]"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div
                              className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                                isChosen
                                  ? "border-[#5B8267] bg-[#5B8267]"
                                  : "border-slate-400"
                              }`}
                            >
                              {isChosen && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                            </div>
                            <span className="font-semibold text-xs text-slate-900 dark:text-white">
                              {pol.name}
                            </span>
                          </div>
                          <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-slate-200/70 dark:bg-slate-700/70 text-slate-600 dark:text-slate-300">
                            {pol.code}
                          </span>
                        </div>

                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 pl-6">
                          {pol.description}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {/* Breakdown specs of selected policy */}
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0e161e] border border-slate-200/80 dark:border-slate-800/80 text-xs space-y-1.5">
                  <p className="text-[10px] font-bold text-slate-400 uppercase">Thông số kỹ thuật của chính sách:</p>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-500">Mô hình Nhận dạng ASR:</span>
                    <strong className="text-slate-700 dark:text-slate-300 font-mono text-right">
                      {selectedPolicy.asrEngine}
                    </strong>
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-500">Bộ tách từ &amp; Furigana NLP:</span>
                    <strong className="text-slate-700 dark:text-slate-300 font-mono text-right">
                      {selectedPolicy.nlpEngine}
                    </strong>
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-500">Độ nhạy phát hiện OOV:</span>
                    <span className="font-semibold text-amber-600 dark:text-amber-400 uppercase text-[10px]">
                      {selectedPolicy.oovSensitivity}
                    </span>
                  </div>
                </div>

                {/* Step 1 Next Button */}
                <button
                  type="button"
                  onClick={() => setReviewStep(2)}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#5B8267] text-white font-semibold text-xs hover:bg-[#4a6b54] active:scale-[0.98] transition-all min-h-[44px] shadow-sm cursor-pointer"
                >
                  <span>Tiếp tục: Thẩm định Bản quyền</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* ── BƯỚC 2: THẨM ĐỊNH BẢN QUYỀN SỞ HỮU TRÍ TUỆ ── */}
            {reviewStep === 2 && (
              <div className="space-y-3.5 animate-in fade-in duration-200">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] flex items-center justify-center">
                      <ShieldCheck className="w-4 h-4" />
                    </div>
                    <div>
                      <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                        Bước 2: Thẩm Định Bản Quyền &amp; Fair Use
                      </h2>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Kiểm tra nguồn gốc và tiêu chuẩn giáo dục
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
                      allChecklistPassed
                        ? "bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] border-[#5B8267]/30"
                        : "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-400/30"
                    }`}
                  >
                    {allChecklistPassed ? "✓ Đạt chuẩn" : "⚠️ Cần kiểm tra"}
                  </span>
                </div>

                {/* Origin Overview */}
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0e161e] border border-slate-200/80 dark:border-slate-800/80 text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Nền tảng / Phương thức:</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {request.copyright.sourcePlatform}
                    </span>
                  </div>
                  {request.copyright.originalAuthorOrChannel && (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Tác giả / Kênh gốc:</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200 text-right truncate max-w-[200px]">
                        {request.copyright.originalAuthorOrChannel}
                      </span>
                    </div>
                  )}
                </div>

                {/* Interactive Checklist */}
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Checklist tiêu chuẩn Fair Use giáo dục:
                  </p>

                  <label className="flex items-start gap-2.5 p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-[#0e161e] cursor-pointer transition-colors text-xs border border-transparent hover:border-slate-200 dark:hover:border-slate-800">
                    <input
                      type="checkbox"
                      checked={checklist.personalStudyUse}
                      onChange={() => toggleChecklistItem("personalStudyUse")}
                      className="mt-0.5 w-4 h-4 rounded text-[#5B8267] focus:ring-[#5B8267] accent-[#5B8267]"
                    />
                    <span className="text-slate-700 dark:text-slate-300">
                      Phục vụ mục đích học tập cá nhân &amp; phi thương mại
                    </span>
                  </label>

                  <label className="flex items-start gap-2.5 p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-[#0e161e] cursor-pointer transition-colors text-xs border border-transparent hover:border-slate-200 dark:hover:border-slate-800">
                    <input
                      type="checkbox"
                      checked={checklist.nonCommercialDistribution}
                      onChange={() => toggleChecklistItem("nonCommercialDistribution")}
                      className="mt-0.5 w-4 h-4 rounded text-[#5B8267] focus:ring-[#5B8267] accent-[#5B8267]"
                    />
                    <span className="text-slate-700 dark:text-slate-300">
                      Cam kết không tái phân phối nhằm mục đích trục lợi
                    </span>
                  </label>

                  <label className="flex items-start gap-2.5 p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-[#0e161e] cursor-pointer transition-colors text-xs border border-transparent hover:border-slate-200 dark:hover:border-slate-800">
                    <input
                      type="checkbox"
                      checked={checklist.noHarmfulContent}
                      onChange={() => toggleChecklistItem("noHarmfulContent")}
                      className="mt-0.5 w-4 h-4 rounded text-[#5B8267] focus:ring-[#5B8267] accent-[#5B8267]"
                    />
                    <span className="text-slate-700 dark:text-slate-300">
                      Không chứa nội dung đồi trụy hoặc vi phạm thuần phong mỹ tục
                    </span>
                  </label>

                  <label className="flex items-start gap-2.5 p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-[#0e161e] cursor-pointer transition-colors text-xs border border-transparent hover:border-slate-200 dark:hover:border-slate-800">
                    <input
                      type="checkbox"
                      checked={checklist.fairUseCompliance}
                      onChange={() => toggleChecklistItem("fairUseCompliance")}
                      className="mt-0.5 w-4 h-4 rounded text-[#5B8267] focus:ring-[#5B8267] accent-[#5B8267]"
                    />
                    <span className="text-slate-700 dark:text-slate-300">
                      Tuân thủ nguyên tắc Fair Use và dẫn chiếu nguồn hợp lý
                    </span>
                  </label>
                </div>

                {/* Curator Note Area */}
                <div className="space-y-1">
                  <span className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    <MessageSquare className="w-3.5 h-3.5" />
                    Ghi chú nội bộ của Curator:
                  </span>
                  <input
                    type="text"
                    placeholder="Nhập lưu ý bản quyền hoặc chất lượng..."
                    value={curatorNotes}
                    onChange={(e) => setCuratorNotes(e.target.value)}
                    className="w-full text-xs px-3 py-2 bg-slate-50 dark:bg-[#0e161e] border border-slate-200 dark:border-slate-700/80 rounded-lg focus:outline-none focus:border-[#5B8267] text-slate-800 dark:text-slate-200"
                  />
                </div>

                {/* Step 2 Navigation Buttons */}
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setReviewStep(1)}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold text-xs hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors min-h-[44px] cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Quay lại</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setReviewStep(3)}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[#5B8267] text-white font-semibold text-xs hover:bg-[#4a6b54] active:scale-[0.98] transition-all min-h-[44px] shadow-sm cursor-pointer"
                  >
                    <span>Tiếp tục: Kích hoạt</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* ── BƯỚC 3: TỔNG KẾT & KÍCH HOẠT ENGINE (ACTION) ── */}
            {reviewStep === 3 && (
              <div className="space-y-4 animate-in fade-in duration-200 flex flex-col flex-1">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] flex items-center justify-center">
                    <Zap className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                      Bước 3: Xác Nhận &amp; Kích Hoạt Pipeline
                    </h2>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Kiểm tra tóm tắt quyết định và lộ trình bóc tách trước khi kích hoạt
                    </p>
                  </div>
                </div>

                {/* Summary Decision Box */}
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0e161e] border border-slate-200/80 dark:border-slate-800/80 text-xs space-y-2">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-200/60 dark:border-slate-800/60">
                    <span className="text-slate-500">Chính sách AI đã chọn:</span>
                    <div className="text-right">
                      <strong className="text-[#5B8267] dark:text-[#7ba989]">{selectedPolicy.name}</strong>
                      <span className="ml-1.5 text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                        {selectedPolicy.code}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between pb-2 border-b border-slate-200/60 dark:border-slate-800/60">
                    <span className="text-slate-500">Mô hình ASR / NLP:</span>
                    <strong className="font-mono text-slate-700 dark:text-slate-300 text-[11px]">
                      {selectedPolicy.asrEngine} • {selectedPolicy.nlpEngine}
                    </strong>
                  </div>
                  <div className="flex items-center justify-between pb-2 border-b border-slate-200/60 dark:border-slate-800/60">
                    <span className="text-slate-500">Tình trạng bản quyền:</span>
                    <strong className={allChecklistPassed ? "text-[#5B8267]" : "text-amber-600"}>
                      {allChecklistPassed ? "✓ Đạt chuẩn Fair Use (4/4 tiêu chí)" : "⚠️ Cần rà soát"}
                    </strong>
                  </div>
                  <div className="flex items-center justify-between pb-2 border-b border-slate-200/60 dark:border-slate-800/60">
                    <span className="text-slate-500">Hạn mức sẽ khấu trừ:</span>
                    <strong className="font-mono text-slate-800 dark:text-slate-200">
                      ~{totalDurationMinutes} phút ({request.videos.length} videos)
                    </strong>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Hạn mức còn lại sau nạp:</span>
                    <strong className="font-mono text-[#5B8267]">
                      {Math.max(0, request.learner.remainingMinutes - totalDurationMinutes)} phút
                    </strong>
                  </div>
                </div>

                {/* AI Pipeline Execution Flow Preview */}
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0e161e] border border-slate-200/80 dark:border-slate-800/80 text-xs space-y-2.5">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#5B8267]" />
                    Tiến trình bóc tách tự động sau khi kích hoạt:
                  </p>
                  <div className="space-y-2.5 text-[11px]">
                    <div className="flex items-start gap-2.5">
                      <div className="w-5 h-5 rounded-full bg-[#5B8267]/20 text-[#5B8267] dark:text-[#7ba989] font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                        1
                      </div>
                      <div>
                        <p className="font-semibold text-slate-800 dark:text-slate-200">
                          Trích xuất âm thanh &amp; Lọc tạp âm (VAD)
                        </p>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">
                          Chuẩn hóa âm thanh 16kHz Mono WAV theo tiêu chuẩn Whisper ASR
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <div className="w-5 h-5 rounded-full bg-[#5B8267]/20 text-[#5B8267] dark:text-[#7ba989] font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                        2
                      </div>
                      <div>
                        <p className="font-semibold text-slate-800 dark:text-slate-200">
                          Bóc tách phụ đề tiếng Nhật (Whisper Large-v3)
                        </p>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">
                          Sinh subtitle cues tự động kèm timestamps chính xác từng mili-giây
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <div className="w-5 h-5 rounded-full bg-[#5B8267]/20 text-[#5B8267] dark:text-[#7ba989] font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                        3
                      </div>
                      <div>
                        <p className="font-semibold text-slate-800 dark:text-slate-200">
                          Phân tích ngữ pháp &amp; Furigana (GiNZA NLP)
                        </p>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">
                          Tách từ Sudachi, gắn nhãn Furigana, phát hiện từ lóng OOV &amp; cấp độ JLPT
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <div className="w-5 h-5 rounded-full bg-[#5B8267]/20 text-[#5B8267] dark:text-[#7ba989] font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                        4
                      </div>
                      <div>
                        <p className="font-semibold text-slate-800 dark:text-slate-200">
                          Bàn giao sang Studio Kiểm định Phụ đề
                        </p>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">
                          Chuyển trạng thái yêu cầu sang Sẵn sàng cho Curator rà soát và xuất bản
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Pre-launch Assurance & SLA note */}
                <div className="p-3 rounded-xl bg-[#5B8267]/10 dark:bg-[#5B8267]/15 border border-[#5B8267]/25 text-xs text-slate-600 dark:text-slate-300 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-500 dark:text-slate-400">Thời gian xử lý dự kiến:</span>
                    <strong className="text-[#5B8267] dark:text-[#7ba989] font-mono">
                      ~{Math.max(1, Math.ceil(totalDurationMinutes * 0.4))} - {Math.ceil(totalDurationMinutes * 0.6)} phút
                    </strong>
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-500 dark:text-slate-400">Cam kết bảo lưu hạn mức:</span>
                    <span className="text-slate-700 dark:text-slate-300 font-medium">Tự động hoàn trả nếu phát sinh lỗi bóc tách</span>
                  </div>
                </div>

                {/* Final Action Buttons - Pushed to bottom with mt-auto */}
                <div className="space-y-2 pt-2 mt-auto">
                  {/* Trigger Engine Button */}
                  <button
                    type="button"
                    onClick={handleTriggerEngine}
                    disabled={requestStatus === "engine_processing"}
                    className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs font-bold bg-[#5B8267] text-white hover:bg-[#4a6b54] active:scale-[0.98] transition-all shadow-md min-h-[46px] cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    <Zap className="w-4 h-4 fill-white" />
                    <span>
                      {requestStatus === "engine_processing"
                        ? "Đang chạy AI Engine..."
                        : "⚡ Xác nhận & Kích hoạt AI Engine"}
                    </span>
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setReviewStep(2)}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400 font-medium text-xs hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer min-h-[40px]"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      <span>Xem lại bước 2</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsRejectModalOpen(true)}
                      disabled={requestStatus === "engine_processing"}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg border border-rose-300 dark:border-rose-800/80 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors text-xs font-medium cursor-pointer disabled:opacity-50 min-h-[40px]"
                    >
                      <span>Từ chối yêu cầu</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Rejection Reason Modal ── */}
      {isRejectModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-md w-full p-5 space-y-4 animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400">
                <XCircle className="w-5 h-5" />
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                  Từ Chối Yêu Cầu Nạp Video
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsRejectModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Vui lòng cung cấp lý do từ chối để gửi thông báo đến học viên. Hạn mức thời lượng ({totalDurationMinutes} phút) sẽ được hoàn trả nguyên vẹn vào gói tài khoản của họ.
            </p>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Lý do từ chối cụ thể:
              </label>
              <textarea
                rows={3}
                placeholder="Ví dụ: Video vi phạm bản quyền đài truyền hình Nhật Bản, chất lượng âm thanh quá nhiều tạp âm..."
                value={rejectReasonInput}
                onChange={(e) => setRejectReasonInput(e.target.value)}
                className="w-full text-xs p-3 bg-slate-50 dark:bg-[#0e161e] border border-slate-200 dark:border-slate-700/80 rounded-xl focus:outline-none focus:border-rose-500 text-slate-900 dark:text-white"
              />
            </div>

            {/* Quick reason suggestions */}
            <div className="space-y-1">
              <span className="text-[11px] text-slate-400">Gợi ý lý do nhanh:</span>
              <div className="flex flex-wrap gap-1.5">
                {[
                  "Vi phạm bản quyền truyền hình thương mại",
                  "Âm thanh có quá nhiều tạp âm BGM đè tiếng nói",
                  "Video không chứa giọng nói tiếng Nhật",
                ].map((reason) => (
                  <button
                    key={reason}
                    type="button"
                    onClick={() => setRejectReasonInput(reason)}
                    className="text-[10px] px-2 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 transition-colors text-left cursor-pointer"
                  >
                    + {reason}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setIsRejectModalOpen(false)}
                className="px-4 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors min-h-[44px] cursor-pointer"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={handleConfirmRejection}
                className="px-4 py-2 rounded-lg text-xs font-bold bg-rose-600 text-white hover:bg-rose-700 active:scale-[0.98] transition-all min-h-[44px] cursor-pointer"
              >
                Xác nhận từ chối
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Toast Feedback Notification ── */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-60 flex items-center gap-2 px-4 py-3 rounded-xl shadow-xl bg-[#5B8267] text-white text-xs font-semibold animate-in fade-in slide-in-from-bottom-2">
          <Check className="w-4 h-4 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
}
