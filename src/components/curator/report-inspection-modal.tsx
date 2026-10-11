"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  X,
  Play,
  RotateCcw,
  Volume2,
  Check,
  Ban,
  Clock,
  ThumbsUp,
  AlertTriangle,
  Info,
  Sparkles,
  BookOpen,
  Send,
  User,
  ArrowRight,
  ExternalLink,
} from "lucide-react";
import {
  SubtitleReport,
  SubtitleReportCategory,
  SubtitleReportPriority,
} from "@/types/curator";
import { cn } from "@/lib/utils";

interface ReportInspectionModalProps {
  isOpen: boolean;
  report: SubtitleReport | null;
  onClose: () => void;
  onAcceptReport: (updatedReport: SubtitleReport, addToCustomDict: boolean) => void;
  onRejectReport: (reportId: string, reason: string) => void;
}

const CATEGORY_OPTIONS: { value: SubtitleReportCategory; label: string }[] = [
  { value: "mistranslation", label: "Dịch sai nghĩa / Sắc thái" },
  { value: "timing_mismatch", label: "Lệch thời gian / Audio sync" },
  { value: "wrong_spelling", label: "Sai chính tả / Kanji" },
  { value: "grammar_error", label: "Lỗi ngữ pháp / Kính ngữ" },
  { value: "inappropriate_context", label: "Không hợp ngữ cảnh / Thô tục" },
  { value: "other", label: "Góp ý khác" },
];

export function ReportInspectionModal({
  isOpen,
  report,
  onClose,
  onAcceptReport,
  onRejectReport,
}: ReportInspectionModalProps) {
  // Form State
  const [editedSubtitleJp, setEditedSubtitleJp] = useState("");
  const [editedSubtitleVn, setEditedSubtitleVn] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<SubtitleReportCategory>("mistranslation");
  const [curatorNotes, setCuratorNotes] = useState("");
  const [addToCustomDict, setAddToCustomDict] = useState(true);

  // Audio / Video simulation state
  const [isPlaying, setIsPlaying] = useState(false);
  const [playProgress, setPlayProgress] = useState(0);

  // Rejection sub-form state
  const [isRejecting, setIsRejecting] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");

  // Submitting state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [timeOffset, setTimeOffset] = useState<number>(0);

  // Populate state when report opens
  useEffect(() => {
    if (report) {
      setEditedSubtitleJp(report.suggestedCorrectionJp || report.originalSubtitleJp);
      setEditedSubtitleVn(report.suggestedCorrectionVn || report.originalSubtitleVn);
      setSelectedCategory(report.reportCategory);
      setCuratorNotes(
        report.curatorNotes ||
          "Đã tiếp thu và cập nhật phụ đề chuẩn xác. Cảm ơn đóng góp quý báu của bạn cho cộng đồng học viên Rakushu!"
      );
      setAddToCustomDict(true);
      setIsRejecting(false);
      setRejectionReason("");
      setIsPlaying(false);
      setPlayProgress(0);
      setTimeOffset(0);
    }
  }, [report]);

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
          return prev + 10;
        });
      }, 300);
    }
    return () => clearInterval(timer);
  }, [isPlaying]);

  if (!isOpen || !report) return null;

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

  const handleAccept = () => {
    if (!editedSubtitleVn.trim()) return;
    setIsSubmitting(true);

    const updated: SubtitleReport = {
      ...report,
      suggestedCorrectionJp: editedSubtitleJp,
      suggestedCorrectionVn: editedSubtitleVn,
      reportCategory: selectedCategory,
      curatorNotes: curatorNotes,
      status: "accepted",
      reviewedAt: new Date().toISOString(),
      adjustedTimestamp: Math.max(0, report.videoTimestamp + timeOffset),
      syncStatus: "synchronized",
    };

    setTimeout(() => {
      setIsSubmitting(false);
      onAcceptReport(updated, addToCustomDict);
    }, 400);
  };

  const handleRejectConfirm = () => {
    if (!rejectionReason.trim()) return;
    setIsSubmitting(true);

    setTimeout(() => {
      setIsSubmitting(false);
      onRejectReport(report.id, rejectionReason);
    }, 400);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
    >
      {/* Click outside to close */}
      <div className="absolute inset-0" onClick={onClose} />

      {/* Modal Card - 2 Column Layout */}
      <div className="relative w-full max-w-5xl bg-white dark:bg-[#131c24] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col max-h-[92vh] overflow-hidden z-10 animate-in zoom-in-95 duration-200">
        {/* Top Header */}
        <div className="px-5 py-3.5 border-b border-slate-200/80 dark:border-slate-800/80 flex items-center justify-between bg-slate-50/50 dark:bg-slate-900/40 shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-[#5B8267]/15 text-[#5B8267] dark:text-[#a3c4ad] flex items-center justify-center font-bold text-xs">
              04
            </span>
            <div>
              <h2
                id="report-modal-title"
                className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2"
              >
                <span>Thẩm định báo cáo phụ đề</span>
                <span className="text-xs font-japanese font-semibold px-2 py-0.5 rounded-lg bg-[#5B8267]/15 text-[#5B8267] dark:text-[#a3c4ad]">
                  「{report.targetToken}」
                </span>
                <span className="text-xs text-slate-400 font-normal hidden sm:inline">
                  • Timestamp: {report.timestampFormatted}
                </span>
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-xl">
                Video: {report.videoTitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href={`/curator/videos/${report.videoId}?t=${report.videoTimestamp}`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] text-[#2E90D9] hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold shadow-xs transition-colors shrink-0"
              title={`Mở Studio tại mốc ${report.timestampFormatted} để chỉnh sửa`}
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Chuyển tới Studio</span>
              <span>({report.timestampFormatted})</span>
            </Link>

            <button
              onClick={onClose}
              aria-label="Đóng thẩm định"
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal 2-Column Split Content */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-100 dark:divide-slate-800">
          {/* ========================================================================= */}
          {/* CỘT TRÁI (LEFT COLUMN): VIDEO PREVIEW + TIMESTAMP CONTEXT + LEARNER REPORT */}
          {/* ========================================================================= */}
          <div className="lg:col-span-6 p-5 space-y-4 bg-slate-50/30 dark:bg-slate-900/20 overflow-y-auto">
            {/* 1. Video Player Simulation */}
            <div className="relative rounded-2xl overflow-hidden bg-slate-950 aspect-video shadow-md border border-slate-200/60 dark:border-slate-800 flex flex-col justify-between p-3 group">
              <img
                src={report.videoThumbnail}
                alt={report.videoTitle}
                className="absolute inset-0 w-full h-full object-cover opacity-80 group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-black/60 pointer-events-none" />

              {/* Video Top Bar Overlay */}
              <div className="relative z-10 flex items-center justify-between text-white text-xs">
                <span className="px-2 py-0.5 rounded-md bg-black/60 backdrop-blur-xs font-mono font-bold text-[11px] text-[#E8A33D] flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  Mốc lỗi: {report.timestampFormatted} ({report.videoTimestamp}s)
                </span>
                <span className="text-[10px] text-slate-300">
                  Tổng thời lượng: {report.videoDurationFormatted}
                </span>
              </div>

              {/* Center Play Button Overlay */}
              <div className="relative z-10 flex items-center justify-center my-auto">
                <button
                  type="button"
                  onClick={handleTogglePlay}
                  className="w-13 h-13 rounded-full bg-[#5B8267] hover:bg-[#4a6b54] text-white flex items-center justify-center shadow-lg shadow-black/50 transition-all hover:scale-110 active:scale-95"
                >
                  <Play className={cn("w-6 h-6 ml-0.5", isPlaying && "opacity-60")} />
                </button>
              </div>

              {/* Video Bottom Subtitle Overlay */}
              <div className="relative z-10 text-center space-y-1">
                <div className="inline-block px-3 py-1 rounded-lg bg-black/75 backdrop-blur-xs text-white text-xs font-japanese font-medium max-w-[95%]">
                  {report.originalSubtitleJp}
                </div>
                <div className="block text-[11px] text-amber-200/90 font-medium">
                  VN: &ldquo;{report.originalSubtitleVn}&rdquo;
                </div>
              </div>
            </div>

            {/* Video & Audio Controls */}
            <div className="p-3 bg-white dark:bg-[#131c24] rounded-xl border border-slate-200/80 dark:border-slate-800/80 flex items-center justify-between gap-3 shadow-xs">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleReplaySegment}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-[#5B8267]" />
                  <span>Phát lại mốc lỗi</span>
                </button>

                <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs text-slate-500">
                  <Volume2 className="w-3.5 h-3.5 text-slate-400" />
                  <span className="font-mono text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                    Sync: {timeOffset >= 0 ? `+${timeOffset.toFixed(1)}s` : `${timeOffset.toFixed(1)}s`}
                  </span>
                  <div className="flex items-center gap-0.5 ml-1">
                    <button
                      type="button"
                      onClick={() => setTimeOffset((prev) => Math.round((prev - 0.2) * 10) / 10)}
                      className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 hover:text-rose-500"
                      title="Lùi thời gian phát âm -0.2s"
                    >
                      -0.2
                    </button>
                    <button
                      type="button"
                      onClick={() => setTimeOffset((prev) => Math.round((prev + 0.2) * 10) / 10)}
                      className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 hover:text-[#5B8267]"
                      title="Tiến thời gian phát âm +0.2s"
                    >
                      +0.2
                    </button>
                    {timeOffset !== 0 && (
                      <button
                        type="button"
                        onClick={() => setTimeOffset(0)}
                        className="text-[10px] text-slate-400 hover:text-slate-600 px-1"
                        title="Đặt lại độ lệch 0s"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Simulated Audio Waveform */}
              <div className="flex items-center gap-0.5 h-6">
                {[40, 75, 90, 60, 100, 45, 80, 70, 95, 50, 85, 30].map((h, i) => (
                  <div
                    key={i}
                    style={{ height: `${isPlaying ? Math.max(20, (h * playProgress) % 100) : h * 0.3}%` }}
                    className={cn(
                      "w-1 rounded-full transition-all duration-150",
                      isPlaying ? "bg-[#5B8267]" : "bg-slate-300 dark:bg-slate-700"
                    )}
                  />
                ))}
              </div>
            </div>

            {/* Deep-link Action to Subtitle Studio */}
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#2E90D9]/10 border border-[#2E90D9]/25 text-xs">
              <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                <Sparkles className="w-4 h-4 text-[#2E90D9] shrink-0" />
                <span className="text-[11px]">Cần căn chỉnh waveform hoặc biên tập kịch bản nâng cao?</span>
              </div>
              <Link
                href={`/curator/videos/${report.videoId}?t=${report.videoTimestamp}`}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#2E90D9] hover:bg-[#2577b3] text-white font-semibold text-[11px] shadow-xs transition-colors shrink-0"
              >
                <span>Mở trong Studio</span>
                <ExternalLink className="w-3 h-3" />
              </Link>
            </div>

            {/* 2. Subtitle Timeline Context (Ngữ cảnh câu trước - trong - sau) */}
            <div className="p-3.5 bg-white dark:bg-[#131c24] rounded-xl border border-slate-200/80 dark:border-slate-800/80 space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                Ngữ cảnh hội thoại xung quanh timestamp:
              </span>
              <div className="space-y-1.5 text-xs">
                {/* Câu trước */}
                <div className="text-slate-400 font-japanese text-[11px] pl-2 border-l-2 border-slate-200 dark:border-slate-800">
                  -03s: 「え、本当にそんなことがあったの？」
                </div>
                {/* Câu đang xét */}
                <div className="p-2 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200/60 dark:border-amber-800/40 text-slate-800 dark:text-slate-100 font-japanese font-semibold">
                  <span className="text-[10px] text-[#E8A33D] font-mono mr-1.5">[▶ {report.timestampFormatted}]</span>
                  {report.originalSubtitleJp}
                </div>
                {/* Câu kế tiếp */}
                <div className="text-slate-400 font-japanese text-[11px] pl-2 border-l-2 border-slate-200 dark:border-slate-800">
                  +04s: 「次は何を見る？おすすめ教えて！」
                </div>
              </div>
            </div>

            {/* 3. Learner Report Reason & Community Upvotes */}
            <div className="p-3.5 bg-white dark:bg-[#131c24] rounded-xl border border-slate-200/80 dark:border-slate-800/80 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden flex items-center justify-center text-slate-500 text-xs">
                    {report.reporterAvatar ? (
                      <img src={report.reporterAvatar} alt={report.reporterName} className="w-full h-full object-cover" />
                    ) : (
                      <User className="w-3.5 h-3.5" />
                    )}
                  </div>
                  <div>
                    <span className="font-bold text-xs text-slate-900 dark:text-slate-100">
                      {report.reporterName}
                    </span>
                    <span className="ml-1.5 text-[10px] font-semibold text-slate-400">
                      (Học viên)
                    </span>
                  </div>
                </div>

                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#E8A33D]/15 text-[#b8761a] dark:text-[#E8A33D] border border-[#E8A33D]/30">
                  <ThumbsUp className="w-3 h-3" /> +{report.upvotesCount} đồng tình
                </span>
              </div>

              <div className="text-xs text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-900/50 p-2.5 rounded-lg border border-slate-100 dark:border-slate-800/80 leading-relaxed italic">
                &ldquo;{report.reportedReason}&rdquo;
              </div>
            </div>

            {/* 4. Reject Sub-form Toggle */}
            <div className="pt-1">
              {!isRejecting ? (
                <button
                  type="button"
                  onClick={() => setIsRejecting(true)}
                  className="w-full py-2 px-3 rounded-xl border border-dashed border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 hover:bg-rose-50/50 dark:hover:bg-rose-950/20 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Ban className="w-3.5 h-3.5" />
                  <span>Từ chối báo cáo này (Báo cáo không đúng)</span>
                </button>
              ) : (
                <div className="p-3 bg-rose-50/50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/60 rounded-xl space-y-2 animate-in fade-in">
                  <div className="flex items-center justify-between text-xs font-bold text-rose-600 dark:text-rose-400">
                    <span>Xác nhận từ chối phản ánh:</span>
                    <button
                      type="button"
                      onClick={() => setIsRejecting(false)}
                      className="text-slate-400 hover:text-slate-600 text-xs font-normal"
                    >
                      Hủy từ chối
                    </button>
                  </div>
                  <input
                    type="text"
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="Lý do từ chối (vd: Phụ đề gốc đã chính xác theo ngữ cảnh Vlog)..."
                    className="w-full h-9 px-3 text-xs rounded-lg border border-rose-200 dark:border-rose-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-rose-500"
                  />
                  <button
                    type="button"
                    disabled={!rejectionReason.trim() || isSubmitting}
                    onClick={handleRejectConfirm}
                    className="w-full py-1.5 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-bold rounded-lg shadow-xs transition-colors"
                  >
                    {isSubmitting ? "Đang xử lý..." : "Xác nhận từ chối báo cáo"}
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* ========================================================================= */}
          {/* CỘT PHẢI (RIGHT COLUMN): LEXICAL NORMALIZATION & SUBTITLE APPROVAL FORM */}
          {/* ========================================================================= */}
          <div className="lg:col-span-6 p-5 space-y-4 overflow-y-auto">
            {/* Header: Target Token & Category Tag */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Từ khóa cần chuẩn hóa:
                </span>
                <div className="font-japanese text-xl font-black text-slate-900 dark:text-white mt-0.5">
                  「{report.targetToken}」
                </div>
              </div>

              {/* Category Dropdown */}
              <div className="text-right">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                  Phân loại lỗi:
                </label>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value as SubtitleReportCategory)}
                  aria-label="Phân loại lỗi phụ đề"
                  className="h-8 pl-2.5 pr-6 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-[#5B8267] appearance-none cursor-pointer"
                >
                  {CATEGORY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Field 1: Japanese Subtitle (Phụ đề tiếng Nhật) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Phụ đề tiếng Nhật (Japanese Subtitle)
                </label>
                {report.suggestedCorrectionJp && (
                  <span className="text-[10px] text-[#5B8267] font-semibold">
                    Học viên đề xuất sửa
                  </span>
                )}
              </div>
              <input
                type="text"
                value={editedSubtitleJp}
                onChange={(e) => setEditedSubtitleJp(e.target.value)}
                placeholder="Phụ đề tiếng Nhật..."
                className="w-full h-10 px-3 font-japanese text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40 focus:border-[#5B8267] transition-all"
              />
              <div className="text-[11px] text-slate-400 flex items-center justify-between">
                <span>Gốc: {report.originalSubtitleJp}</span>
                {editedSubtitleJp !== report.originalSubtitleJp && (
                  <button
                    type="button"
                    onClick={() => setEditedSubtitleJp(report.originalSubtitleJp)}
                    className="text-[#5B8267] hover:underline"
                  >
                    Khôi phục gốc
                  </button>
                )}
              </div>
            </div>

            {/* Field 2: Vietnamese Subtitle (Phụ đề tiếng Việt chuẩn hóa) - Core Focus */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                  <span>Phụ đề tiếng Việt chuẩn hóa</span>
                  <span className="text-rose-500 font-black">*</span>
                </label>
                <span className="text-[10px] text-slate-400">
                  Hiển thị trực tiếp cho học viên
                </span>
              </div>

              {/* Subtitle comparison display */}
              <div className="text-[11px] p-2 rounded-lg bg-rose-50/60 dark:bg-rose-950/20 border border-rose-200/50 dark:border-rose-900/30 text-slate-600 dark:text-slate-400">
                <span className="text-rose-600 dark:text-rose-400 font-bold mr-1.5">Cũ (Gốc):</span>
                <span className="line-through decoration-rose-500/60">{report.originalSubtitleVn}</span>
              </div>

              <textarea
                value={editedSubtitleVn}
                onChange={(e) => setEditedSubtitleVn(e.target.value)}
                rows={3}
                placeholder="Nhập bản dịch tiếng Việt chuẩn xác và tự nhiên..."
                className="w-full p-3 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40 focus:border-[#5B8267] transition-all resize-none shadow-xs"
              />

              {/* Student suggestion quick fill button */}
              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span>Học viên đề xuất: &ldquo;{report.suggestedCorrectionVn}&rdquo;</span>
                {editedSubtitleVn !== report.suggestedCorrectionVn && (
                  <button
                    type="button"
                    onClick={() => setEditedSubtitleVn(report.suggestedCorrectionVn)}
                    className="text-[#5B8267] font-semibold hover:underline"
                  >
                    Dùng gợi ý này
                  </button>
                )}
              </div>
            </div>

            {/* Field 3: Custom Dictionary Integration Checkbox */}
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/40 border border-slate-200/70 dark:border-slate-800 space-y-1">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={addToCustomDict}
                  onChange={(e) => setAddToCustomDict(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded text-[#5B8267] focus:ring-[#5B8267] border-slate-300 dark:border-slate-700 cursor-pointer"
                />
                <div className="space-y-0.5">
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-[#5B8267]" />
                    Đồng bộ vào Kho từ điển bổ sung (Flow 2 &amp; Flow 4)
                  </span>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Tự động đưa &ldquo;{report.targetToken}&rdquo; vào kho từ điển để học viên toàn hệ thống có thể nhấp tra cứu tức thì trên các video khác.
                  </p>
                </div>
              </label>
            </div>

            {/* Field 4: Curator Feedback Note */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center justify-between">
                <span>Phản hồi cho học viên đã báo cáo:</span>
                <span className="text-[10px] text-slate-400 font-normal">Gửi thông báo</span>
              </label>
              <textarea
                value={curatorNotes}
                onChange={(e) => setCuratorNotes(e.target.value)}
                rows={2}
                placeholder="Ghi chú cảm ơn hoặc giải thích ngắn gọn cho học viên..."
                className="w-full p-2.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-[#5B8267] transition-all resize-none"
              />
            </div>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* BOTTOM ACTION BAR: CONFIRM BUTTONS AT BOTTOM RIGHT */}
        {/* ========================================================================= */}
        <div className="px-5 py-3.5 border-t border-slate-200/80 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-900/40 flex items-center justify-between gap-3 shrink-0">
          {/* Bottom Left info */}
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Sparkles className="w-3.5 h-3.5 text-[#5B8267]" />
            <span className="hidden sm:inline">Phê duyệt sẽ đồng bộ lại phụ đề video ngay lập tức.</span>
          </div>

          {/* Bottom Right Actions */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              Hủy
            </button>

            <button
              type="button"
              onClick={handleAccept}
              disabled={!editedSubtitleVn.trim() || isSubmitting}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#5B8267] hover:bg-[#4a6b54] text-white text-xs font-bold shadow-md shadow-[#5B8267]/20 disabled:opacity-50 transition-all duration-150"
            >
              <Check className="w-4 h-4" />
              <span>{isSubmitting ? "Đang cập nhật..." : "Phê duyệt & Sửa phụ đề"}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
