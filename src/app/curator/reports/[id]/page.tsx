"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  ChevronRight,
  Home,
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Clock,
  ThumbsUp,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Sparkles,
  BookOpen,
  Send,
  User,
  Film,
  Sliders,
  Check,
  Ban,
  Save,
  MessageSquareQuote,
  ShieldCheck,
  Info,
} from "lucide-react";
import {
  getReportById,
  updateReportInStorage,
  MOCK_SUBTITLE_REPORTS,
} from "@/services/curator-reports-mock-data";
import type { SubtitleReport, SubtitleReportCategory, SubtitleReportPriority } from "@/types/curator";

const CATEGORY_TAGS: Record<SubtitleReportCategory, { label: string; icon: string }> = {
  mistranslation: { label: "Dịch sai nghĩa / Sắc thái", icon: "🔄" },
  timing_mismatch: { label: "Lệch thời gian / Audio sync", icon: "⏱️" },
  wrong_spelling: { label: "Sai chính tả / Kanji", icon: "✍️" },
  grammar_error: { label: "Lỗi ngữ pháp / Kính ngữ", icon: "📚" },
  inappropriate_context: { label: "Không hợp ngữ cảnh / Thô tục", icon: "⚠️" },
  other: { label: "Góp ý khác", icon: "💬" },
};

const PRIORITY_BADGES: Record<
  SubtitleReportPriority,
  { label: string; className: string }
> = {
  urgent: {
    label: "Khẩn cấp",
    className:
      "bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800/60 font-bold",
  },
  high: {
    label: "Ưu tiên cao",
    className:
      "bg-[#E8A33D]/15 dark:bg-[#E8A33D]/25 text-[#b8761a] dark:text-[#E8A33D] border border-[#E8A33D]/40 font-bold",
  },
  medium: {
    label: "Trung bình",
    className:
      "bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800/60",
  },
  low: {
    label: "Thấp",
    className:
      "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700",
  },
};

export default function ReportDetailPage() {
  const params = useParams();
  const router = useRouter();
  const reportId = params?.id as string;

  const [report, setReport] = useState<SubtitleReport | null>(null);
  const [loading, setLoading] = useState(true);

  // Form State
  const [editedSubtitleJp, setEditedSubtitleJp] = useState("");
  const [editedSubtitleVn, setEditedSubtitleVn] = useState("");
  const [editedTargetToken, setEditedTargetToken] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<SubtitleReportCategory>("mistranslation");
  const [curatorNotes, setCuratorNotes] = useState("");
  const [addToCustomDict, setAddToCustomDict] = useState(true);
  const [timeOffset, setTimeOffset] = useState<number>(0);

  // Audio / Video simulation state
  const [isPlaying, setIsPlaying] = useState(false);
  const [playProgress, setPlayProgress] = useState(0);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1.0);
  const [isMuted, setIsMuted] = useState(false);

  // Rejection sub-form state
  const [isRejecting, setIsRejecting] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");

  // Submission state & toast
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Load Report data
  useEffect(() => {
    if (!reportId) return;
    const found = getReportById(reportId) || MOCK_SUBTITLE_REPORTS.find((r) => r.id === reportId) || null;
    if (found) {
      setReport(found);
      setEditedSubtitleJp(found.suggestedCorrectionJp || found.originalSubtitleJp);
      setEditedSubtitleVn(found.suggestedCorrectionVn || found.originalSubtitleVn);
      setEditedTargetToken(found.targetToken || "");
      setSelectedCategory(found.reportCategory);
      setCuratorNotes(
        found.curatorNotes ||
          "Đã tiếp thu và cập nhật phụ đề chuẩn xác. Cảm ơn đóng góp quý báu của bạn cho cộng đồng học viên Rakushu!"
      );
      setTimeOffset(0);
    }
    setLoading(false);
  }, [reportId]);

  // Audio simulation timer
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isPlaying) {
      timer = setInterval(() => {
        setPlayProgress((prev) => {
          if (prev >= 100) {
            setIsPlaying(false);
            return 0;
          }
          return prev + 12;
        });
      }, 300 / playbackSpeed);
    }
    return () => clearInterval(timer);
  }, [isPlaying, playbackSpeed]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const handleTogglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
      setPlayProgress(0);
    } else {
      setIsPlaying(true);
      setPlayProgress(0);
    }
  };

  const handleReplaySegment = () => {
    setIsPlaying(true);
    setPlayProgress(0);
  };

  // Submit Accept
  const handleAccept = () => {
    if (!report || !editedSubtitleVn.trim()) return;
    setIsSubmitting(true);

    const finalTargetToken = editedTargetToken.trim() || report.targetToken;

    const updated: SubtitleReport = {
      ...report,
      targetToken: finalTargetToken,
      suggestedCorrectionJp: editedSubtitleJp,
      suggestedCorrectionVn: editedSubtitleVn,
      reportCategory: selectedCategory,
      curatorNotes: curatorNotes,
      status: "accepted",
      reviewedAt: new Date().toISOString(),
      adjustedTimestamp: Math.max(0, report.videoTimestamp + timeOffset),
      syncStatus: "synchronized",
    };

    updateReportInStorage(updated);
    setReport(updated);
    setIsSubmitting(false);

    showToast(
      `✓ Đã cập nhật thành công phụ đề vào video! ${
        addToCustomDict ? `(Đã đồng bộ từ khóa 「${finalTargetToken}」 vào Kho từ điển)` : ""
      }`
    );

    setTimeout(() => {
      router.push("/curator/reports?accepted=1");
    }, 1200);
  };

  // Submit Reject
  const handleReject = () => {
    if (!report) return;
    if (!rejectionReason.trim()) {
      showToast("Vui lòng nhập lý do từ chối phản ánh!");
      return;
    }
    setIsSubmitting(true);

    const updated: SubtitleReport = {
      ...report,
      status: "rejected",
      curatorNotes: rejectionReason.trim(),
      reviewedAt: new Date().toISOString(),
    };

    updateReportInStorage(updated);
    setReport(updated);
    setIsSubmitting(false);

    showToast("Đã từ chối phản ánh báo cáo và lưu lý do vào hệ thống.");

    setTimeout(() => {
      router.push("/curator/reports?rejected=1");
    }, 1200);
  };

  if (loading) {
    return (
      <div className="w-full space-y-6 animate-pulse">
        <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-1/4" />
        <div className="h-10 bg-slate-200 dark:bg-slate-800 rounded w-1/2" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 h-96 bg-slate-200 dark:bg-slate-800 rounded-2xl" />
          <div className="lg:col-span-4 h-96 bg-slate-200 dark:bg-slate-800 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!report) {
    return (
      <div className="p-8 text-center space-y-4 bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200 dark:border-slate-800">
        <AlertTriangle className="w-10 h-10 text-amber-500 mx-auto" />
        <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">
          Không tìm thấy báo cáo #{reportId}
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Báo cáo này có thể đã bị xóa hoặc mã định danh không tồn tại trong hệ thống.
        </p>
        <Link
          href="/curator/reports"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-[#5B8267] text-white hover:bg-[#4a6b54] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Quay lại danh sách báo cáo</span>
        </Link>
      </div>
    );
  }

  const categoryMeta =
    CATEGORY_TAGS[report.reportCategory as SubtitleReportCategory] || CATEGORY_TAGS.other;
  const priorityMeta =
    PRIORITY_BADGES[report.priority as SubtitleReportPriority] || PRIORITY_BADGES.medium;

  return (
    <div className="w-full space-y-6 text-slate-800 dark:text-slate-100">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 bg-slate-900 text-white rounded-2xl shadow-2xl border border-slate-700/80 animate-in fade-in slide-in-from-bottom-4">
          <div className="w-5 h-5 rounded-full bg-[#5B8267] flex items-center justify-center text-white shrink-0">
            ✓
          </div>
          <span className="text-xs font-semibold">{toastMsg}</span>
        </div>
      )}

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
          href="/curator/reports"
          className="hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-colors"
        >
          Báo cáo phụ đề
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        <span className="font-semibold text-slate-800 dark:text-slate-200">
          Thẩm định #{report.id} ({report.targetToken})
        </span>
      </nav>

      {/* ── Master Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <Link
            href="/curator/reports"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#151f28] transition-colors shrink-0"
            title="Quay lại danh sách báo cáo"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                Thẩm định Báo cáo &amp; Sửa Phụ đề
              </h1>
              <span className="text-xs px-2.5 py-0.5 rounded-full font-mono font-bold bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] border border-[#5B8267]/30">
                #{report.id}
              </span>
              <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${priorityMeta.className}`}>
                {priorityMeta.label}
              </span>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                {categoryMeta.icon} {categoryMeta.label}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-2 flex-wrap">
              <span className="font-semibold text-slate-700 dark:text-slate-300">Video: {report.videoTitle}</span>
              <span>•</span>
              <span className="font-mono text-emerald-600 dark:text-emerald-400">Timestamp: {report.timestampFormatted} ({report.videoTimestamp}s)</span>
            </p>
          </div>
        </div>

      </div>

      {/* ── 2-Column Responsive Layout ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* ════════════════════════════════════════════════════════════════════
            CỘT TRÁI (8 / 12): AUDIO-VISUAL VERIFICATION & SUBTITLE WORKBENCH
        ════════════════════════════════════════════════════════════════════ */}
        <div className="lg:col-span-8 space-y-6">
          {/* ── KHỐI 1: GIẢ LẬP PHÁT ĐOẠN VIDEO/AUDIO TẠI MỐC BÁO CÁO ── */}
          <section className="bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-[#2E90D9]/10 text-[#2E90D9] flex items-center justify-center font-bold text-xs">
                  🎬
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                    Đối chiếu Nghe nhìn Đoạn thoại (Audio-Visual Check)
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Mốc thời gian: <span className="font-mono font-semibold text-[#5B8267]">{report.timestampFormatted}</span> trong video {report.videoDurationFormatted}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                  Tốc độ: {playbackSpeed}x
                </span>
              </div>
            </div>

            {/* Video Player Mockup with Active Subtitle Overlay */}
            <div className="relative rounded-xl overflow-hidden bg-slate-950 aspect-video flex flex-col justify-between p-4 shadow-inner border border-slate-800">
              {/* Background Thumbnail Image with subtle dimming */}
              <div className="absolute inset-0 z-0 opacity-40">
                <Image
                  src={report.videoThumbnail}
                  alt={report.videoTitle}
                  fill
                  className="object-cover"
                />
              </div>

              {/* Top Bar inside Player */}
              <div className="relative z-10 flex items-center justify-between text-white text-xs">
                <span className="px-2 py-1 rounded bg-black/60 backdrop-blur-xs font-mono text-[11px] font-bold">
                  ⏱️ {report.timestampFormatted} / {report.videoDurationFormatted}
                </span>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPlaybackSpeed(playbackSpeed === 1.0 ? 0.75 : 1.0)}
                    className="px-2 py-1 rounded bg-black/60 hover:bg-black/80 backdrop-blur-xs font-mono text-[10px] text-slate-300 transition-colors"
                  >
                    {playbackSpeed === 1.0 ? "0.75x (Chậm)" : "1.0x (Chuẩn)"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsMuted(!isMuted)}
                    className="p-1.5 rounded bg-black/60 hover:bg-black/80 backdrop-blur-xs text-white transition-colors"
                  >
                    {isMuted ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              {/* Center Play Button Overlay */}
              <div className="relative z-10 flex items-center justify-center my-auto">
                <button
                  type="button"
                  onClick={handleTogglePlay}
                  className="w-14 h-14 rounded-full bg-[#5B8267]/90 hover:bg-[#5B8267] text-white flex items-center justify-center shadow-lg transition-transform hover:scale-110 active:scale-95 cursor-pointer"
                  title={isPlaying ? "Tạm dừng" : "Nghe đoạn này"}
                >
                  {isPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6 ml-0.5" />}
                </button>
              </div>

              {/* Bottom: Simulated Subtitle Banner (DESIGN.md line-height >= 2.0) */}
              <div className="relative z-10 space-y-2">
                <div className="p-3 rounded-xl bg-black/75 backdrop-blur-md text-center space-y-1 border border-white/10">
                  {/* Japanese subtitle with Furigana */}
                  <div className="font-japanese text-sm sm:text-base font-semibold leading-[2.4] text-white">
                    {editedSubtitleJp || report.originalSubtitleJp}
                  </div>
                  {/* Vietnamese subtitle */}
                  <div className="text-xs text-emerald-300 font-normal">
                    {editedSubtitleVn || report.originalSubtitleVn}
                  </div>
                </div>

                {/* Progress Scrubber */}
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-1.5 bg-white/20 rounded-full overflow-hidden cursor-pointer">
                    <div
                      className="h-full bg-[#5B8267] transition-all duration-150"
                      style={{ width: `${playProgress}%` }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleReplaySegment}
                    className="p-1 rounded text-white hover:text-[#5B8267] transition-colors"
                    title="Phát lại đoạn 5s"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Audio Waveform & Offset quick controllers */}
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0e161e] border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-[#5B8267] shrink-0" />
                <div>
                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 block">
                    Căn chỉnh độ lệch nhịp âm thanh (Audio Sync Offset)
                  </span>
                  <span className="text-[10px] text-slate-400 block">
                    Bù trừ nếu phụ đề xuất hiện sớm hoặc trễ so với giọng nói
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                {[-0.5, -0.2, 0, 0.2, 0.5].map((offset) => (
                  <button
                    key={offset}
                    type="button"
                    onClick={() => setTimeOffset(offset)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-mono font-medium transition-all ${
                      timeOffset === offset
                        ? "bg-[#5B8267] text-white font-bold shadow-xs scale-105"
                        : "bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-[#5B8267]"
                    }`}
                  >
                    {offset > 0 ? `+${offset}s` : `${offset}s`}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* ── KHỐI 2: BÀN LÀM VIỆC BIÊN TẬP VĂN BẢN (WORKBENCH) ── */}
          <section className="bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-[#5B8267]/10 text-[#5B8267] flex items-center justify-center font-bold text-xs">
                  ✍️
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                    Bàn làm việc Hiệu đính Phụ đề (Subtitle Normalization)
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    So sánh nguyên văn, sửa chữa và lưu trực tiếp vào video
                  </p>
                </div>
              </div>
            </div>

            {/* Banner Hướng dẫn Quyền Hiệu đính Curator Override */}
            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-start gap-3">
              <ShieldCheck className="w-4 h-4 text-[#5B8267] mt-0.5 shrink-0" />
              <div className="text-xs space-y-1">
                <span className="font-bold text-slate-800 dark:text-slate-200 block">
                  Quyền Hiệu đính của Curator (Curator Override):
                </span>
                <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                  Nếu câu trong video bị sai và học viên đề xuất sửa cũng <strong>chưa chuẩn hoặc sai ngữ cảnh</strong>, bạn hãy gõ trực tiếp câu chuẩn vào 2 ô nhập liệu bên dưới. Văn bản do bạn nhập tại đây sẽ là <strong>nội dung chính thức</strong> được lưu đè vào video và nạp vào Từ điển.
                </p>
              </div>
            </div>

            {/* Bảng so sánh Đối chiếu Câu gốc vs Câu đề xuất */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Câu gốc trong video */}
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0e161e] border border-slate-200 dark:border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    Phụ đề gốc trong video
                  </span>
                  <span className="text-[10px] font-mono text-slate-400">Hiện tại</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block">Tiếng Nhật (JA):</span>
                  <p className="font-japanese text-xs font-semibold text-slate-800 dark:text-slate-200 leading-relaxed mt-0.5">
                    {report.originalSubtitleJp}
                  </p>
                </div>
                <div className="pt-1 border-t border-slate-200/60 dark:border-slate-800">
                  <span className="text-[10px] text-slate-400 block">Tiếng Việt (VI):</span>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                    {report.originalSubtitleVn}
                  </p>
                </div>
              </div>

              {/* Đề xuất từ học viên */}
              <div className="p-3.5 rounded-xl bg-emerald-500/5 dark:bg-emerald-500/10 border border-emerald-500/20 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 uppercase tracking-wider flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-[#5B8267]" />
                    Đề xuất từ học viên
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      if (report.suggestedCorrectionJp) setEditedSubtitleJp(report.suggestedCorrectionJp);
                      if (report.suggestedCorrectionVn) setEditedSubtitleVn(report.suggestedCorrectionVn);
                    }}
                    className="text-[10px] font-semibold text-[#5B8267] hover:underline"
                  >
                    Dùng bản này
                  </button>
                </div>
                <div>
                  <span className="text-[10px] text-emerald-600/80 dark:text-emerald-400/80 block">Tiếng Nhật đề xuất:</span>
                  <p className="font-japanese text-xs font-semibold text-emerald-900 dark:text-emerald-200 leading-relaxed mt-0.5">
                    {report.suggestedCorrectionJp || report.originalSubtitleJp}
                  </p>
                </div>
                <div className="pt-1 border-t border-emerald-500/10">
                  <span className="text-[10px] text-emerald-600/80 dark:text-emerald-400/80 block">Tiếng Việt đề xuất:</span>
                  <p className="text-xs text-emerald-800 dark:text-emerald-300 font-medium mt-0.5">
                    {report.suggestedCorrectionVn || report.originalSubtitleVn}
                  </p>
                </div>
              </div>
            </div>

            {/* 3 Nút hỗ trợ nạp nhanh dữ liệu */}
            <div className="flex items-center justify-between flex-wrap gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <span className="text-[11px] font-semibold text-slate-500">Nạp nhanh dữ liệu:</span>
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    setEditedSubtitleJp(report.originalSubtitleJp);
                    setEditedSubtitleVn(report.originalSubtitleVn);
                  }}
                  className="px-2.5 py-1 text-[11px] font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  title="Nạp lại nội dung ban đầu của video để sửa đổi nhẹ"
                >
                  ↩️ Nạp câu gốc video
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (report.suggestedCorrectionJp) setEditedSubtitleJp(report.suggestedCorrectionJp);
                    if (report.suggestedCorrectionVn) setEditedSubtitleVn(report.suggestedCorrectionVn);
                  }}
                  className="px-2.5 py-1 text-[11px] font-medium rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20 transition-colors"
                  title="Nạp đề xuất của học viên"
                >
                  ✨ Nạp đề xuất học viên
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditedSubtitleJp("");
                    setEditedSubtitleVn("");
                  }}
                  className="px-2.5 py-1 text-[11px] font-medium rounded-lg border border-[#5B8267]/30 bg-[#5B8267]/10 text-[#5B8267] dark:text-[#7ba989] hover:bg-[#5B8267]/20 transition-colors"
                  title="Xóa trắng để Curator tự gõ mới hoàn toàn"
                >
                  ✍️ Tự viết lại chuẩn xác
                </button>
              </div>
            </div>

            {/* Form sửa văn bản trực tiếp */}
            <div className="space-y-4 pt-1">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  1. Văn bản tiếng Nhật chuẩn hóa (Surface text) <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={editedSubtitleJp}
                  onChange={(e) => setEditedSubtitleJp(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-japanese rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/20 focus:border-[#5B8267]"
                  placeholder="Nhập câu tiếng Nhật chuẩn..."
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  2. Bản dịch tiếng Việt chuẩn hóa (Vietnamese Meaning) <span className="text-red-500">*</span>
                </label>
                <textarea
                  rows={2}
                  value={editedSubtitleVn}
                  onChange={(e) => setEditedSubtitleVn(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/20 focus:border-[#5B8267] resize-none"
                  placeholder="Nhập bản dịch tiếng Việt tự nhiên, chuẩn xác theo bối cảnh..."
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    3. Lời nhắn phản hồi của Curator gửi cho học viên
                  </label>
                  <span className="text-[10px] text-slate-400">Mẫu phản hồi:</span>
                </div>
                <div className="flex items-center gap-1.5 mb-2 flex-wrap">
                  {[
                    "Cảm ơn em đã báo cáo, phụ đề chuẩn đã được cập nhật!",
                    "Ghi nhận phản ánh, từ này mang sắc thái kính ngữ nên bản dịch chuẩn đã được hiệu đính.",
                    "Đã tiếp thu và biên dịch lại cho chuẩn tự nhiên nhất với ngữ cảnh.",
                  ].map((preset, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setCuratorNotes(preset)}
                      className="text-[10px] px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-[#5B8267] hover:border-[#5B8267] transition-colors"
                    >
                      Mẫu {idx + 1}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={curatorNotes}
                  onChange={(e) => setCuratorNotes(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/20 focus:border-[#5B8267]"
                  placeholder="Lời cảm ơn hoặc giải thích sắc thái từ vựng gửi cho học viên..."
                />
              </div>
            </div>
          </section>
        </div>

        {/* ════════════════════════════════════════════════════════════════════
            CỘT PHẢI (4 / 12, STICKY): COMMUNITY FEEDBACK & ACTIONS
        ════════════════════════════════════════════════════════════════════ */}
        <div className="lg:col-span-4 sticky top-6 self-start space-y-4">
          {/* ── Thẻ Thông tin người báo cáo & phản ánh ── */}
          <div className="rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-[#5B8267]" />
                Thông tin phản ánh
              </span>
              <div className="flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                <ThumbsUp className="w-3.5 h-3.5" />
                <span>{report.upvotesCount} học viên đồng tình</span>
              </div>
            </div>

            {/* Reporter Profile */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden relative shrink-0 border border-slate-200 dark:border-slate-700">
                {report.reporterAvatar ? (
                  <Image
                    src={report.reporterAvatar}
                    alt={report.reporterName}
                    fill
                    className="object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center font-bold text-slate-500">
                    {report.reporterName.charAt(0)}
                  </div>
                )}
              </div>
              <div>
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                  {report.reporterName}
                </span>
                <span className="text-[11px] text-slate-400 block mt-0.5">
                  {report.reporterLevel} • Gửi ngày {new Date(report.createdAt).toLocaleDateString("vi-VN")}
                </span>
              </div>
            </div>

            {/* Lý do báo cáo chi tiết */}
            <div className="p-3.5 rounded-xl bg-amber-500/5 dark:bg-amber-500/10 border border-amber-500/20 space-y-1.5">
              <span className="text-[11px] font-bold text-amber-700 dark:text-amber-400 block flex items-center gap-1">
                <MessageSquareQuote className="w-3.5 h-3.5" />
                Lý do báo cáo từ học viên:
              </span>
              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed italic">
                &ldquo;{report.reportedReason}&rdquo;
              </p>
            </div>

            {/* Từ khóa trọng tâm (Target Token - Curator có thể điều chỉnh) */}
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0e161e] border border-slate-200 dark:border-slate-800 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-slate-400 font-mono">Từ khóa trọng tâm (Target Token):</span>
                <span className="text-[10px] text-slate-400">Có thể sửa</span>
              </div>
              <input
                type="text"
                value={editedTargetToken}
                onChange={(e) => setEditedTargetToken(e.target.value)}
                className="w-full px-2.5 py-1.5 font-japanese font-bold text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] text-[#5B8267] dark:text-[#7ba989] focus:outline-none focus:ring-1 focus:ring-[#5B8267]"
                placeholder="Nhập từ vựng trọng tâm..."
              />
              <span className="text-[10px] text-slate-400 block">
                Từ vựng này sẽ được liên kết và đồng bộ vào Từ điển khi cập nhật.
              </span>
            </div>

            {/* Checkbox nạp vào từ điển */}
            <label className="flex items-start gap-2.5 cursor-pointer text-xs font-semibold text-slate-800 dark:text-slate-200 pt-1">
              <input
                type="checkbox"
                checked={addToCustomDict}
                onChange={(e) => setAddToCustomDict(e.target.checked)}
                className="w-4 h-4 accent-[#5B8267] rounded mt-0.5 cursor-pointer"
              />
              <div>
                <span>Đồng thời nạp vào Kho từ điển bổ sung</span>
                <span className="text-[11px] text-slate-400 font-normal block mt-0.5">
                  Lưu từ 「{editedTargetToken.trim() || report.targetToken}」 vào từ điển để AI tự động nhận diện chính xác cho các video sau.
                </span>
              </div>
            </label>

            {/* Trạng thái hiện tại */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-400 flex items-center justify-between">
              <span>Trạng thái:</span>
              <span className={`font-semibold ${
                report.status === "accepted"
                  ? "text-emerald-600"
                  : report.status === "rejected"
                  ? "text-rose-500"
                  : "text-amber-600"
              }`}>
                {report.status === "accepted"
                  ? "Đã sửa phụ đề"
                  : report.status === "rejected"
                  ? "Đã từ chối"
                  : "Đang chờ duyệt"}
              </span>
            </div>

            {/* ── Action Buttons ── */}
            <div className="space-y-2 pt-2">
              <button
                type="button"
                onClick={handleAccept}
                disabled={isSubmitting}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-xs font-bold bg-[#5B8267] hover:bg-[#4a6b54] text-white shadow-md shadow-[#5B8267]/20 transition-all min-h-[44px] cursor-pointer disabled:opacity-50"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{isSubmitting ? "Đang lưu..." : "Cập nhật phụ đề chuẩn vào Video"}</span>
              </button>

              {!isRejecting ? (
                <button
                  type="button"
                  onClick={() => setIsRejecting(true)}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
                >
                  <Ban className="w-3.5 h-3.5" />
                  <span>Từ chối báo cáo này</span>
                </button>
              ) : (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/40 space-y-2 animate-in fade-in">
                  <label className="block text-[11px] font-bold text-rose-700 dark:text-rose-400">
                    Lý do từ chối phản ánh:
                  </label>
                  <textarea
                    rows={2}
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="Giải thích vì sao giữ nguyên bản dịch cũ..."
                    className="w-full p-2 text-xs rounded-lg border border-rose-300 dark:border-rose-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 focus:outline-none"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={handleReject}
                      disabled={isSubmitting}
                      className="flex-1 py-1.5 rounded-lg text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white transition-colors"
                    >
                      Xác nhận từ chối
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsRejecting(false)}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
                    >
                      Hủy
                    </button>
                  </div>
                </div>
              )}

              <Link
                href="/curator/reports"
                className="w-full inline-flex items-center justify-center px-4 py-2 rounded-xl text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-300 transition-colors"
              >
                Quay lại danh sách
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
