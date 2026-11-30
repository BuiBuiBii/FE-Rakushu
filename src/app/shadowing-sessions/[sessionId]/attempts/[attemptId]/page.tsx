"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Mic,
  ArrowLeft,
  Volume2,
  Play,
  Pause,
  Sparkles,
  CheckCircle2,
  Award,
  Headphones,
  UserCheck,
  Clock,
  AlertCircle,
  RefreshCw,
  Loader2,
  MessageSquareText,
  Flag,
  ExternalLink,
  Volume1,
  Layers,
  ChevronDown,
  ChevronUp,
  ChevronRight,
} from "lucide-react";
import { shadowingAttemptApi } from "@/api/shadowing-attempt.api";
import { LearnerReportModal } from "@/components/watch/learner-report-modal";
import {
  ShadowingAttemptAssessmentItemDto,
  ShadowingAttemptAssessmentsResponseDto,
  ShadowingAttemptLineAssessmentDto,
} from "@/types/shadowing-attempt";
import { PitchContourWaveform } from "@/components/shadowing/pitch-contour-waveform";
import { cn } from "@/lib/utils";

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  if (m === 0) return `${s}s`;
  return `${m}p ${s.toString().padStart(2, "0")}s`;
}

function formatTimeSpan(ts: string): string {
  const clean = (ts || "").split(".")[0];
  const parts = clean.split(":");
  if (parts.length === 3) {
    const [hh, mm, ss] = parts;
    return hh === "00" ? `${mm}:${ss}` : `${hh}:${mm}:${ss}`;
  }
  return clean;
}

export default function ShadowingAttemptDetailPage() {
  const params = useParams();
  const sessionId = params.sessionId as string;
  const attemptId = params.attemptId as string;

  const [data, setData] = useState<ShadowingAttemptAssessmentsResponseDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedAssessmentId, setSelectedAssessmentId] = useState<string | null>(null);
  const [isReevalModalOpen, setIsReevalModalOpen] = useState(false);
  const [submittedReevalInSession, setSubmittedReevalInSession] = useState(false);

  type SentenceFilter = "all" | "weak" | "good" | "skipped";
  const [filter, setFilter] = useState<SentenceFilter>("all");
  const [expandedDetailIds, setExpandedDetailIds] = useState<Record<string, boolean>>({});

  const [playingAudio, setPlayingAudio] = useState<{
    lineId: string;
    type: "native" | "user";
  } | null>(null);
  const [audioError, setAudioError] = useState<{
    lineId: string;
    message: string;
  } | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const stopAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = "";
      audioRef.current = null;
    }
    setPlayingAudio(null);
  }, []);

  const loadDetail = useCallback(async () => {
    if (!sessionId || !attemptId) return;
    setIsLoading(true);
    setError(null);
    stopAudio();

    try {
      const res = await shadowingAttemptApi.getAttemptAnalyticsDetail(sessionId, attemptId);
      setData(res);
      setSelectedAssessmentId(res.primaryAssessment?.assessmentId ?? null);
    } catch (err) {
      console.error("Failed to load shadowing attempt analytics detail:", err);
      setError("Không thể tải chi tiết kết quả Shadowing. Vui lòng kiểm tra kết nối và thử lại.");
    } finally {
      setIsLoading(false);
    }
  }, [sessionId, attemptId, stopAudio]);

  useEffect(() => {
    loadDetail();
    return () => {
      stopAudio();
    };
  }, [loadDetail, stopAudio]);

  const activeAssessment: ShadowingAttemptAssessmentItemDto | null = useMemo(() => {
    if (!data) return null;
    if (selectedAssessmentId) {
      const found = data.assessments.find((a) => a.assessmentId === selectedAssessmentId);
      if (found) return found;
    }
    return data.primaryAssessment ?? data.assessments[0] ?? null;
  }, [data, selectedAssessmentId]);

  const displayedLines: ShadowingAttemptLineAssessmentDto[] = useMemo(() => {
    if (!data) return [];
    return activeAssessment?.lines ?? data.lines;
  }, [data, activeAssessment]);

  // Default expand all if <= 3 lines, otherwise collapse by default for 10-100 lines
  useEffect(() => {
    if (displayedLines.length > 0 && displayedLines.length <= 3) {
      const initial: Record<string, boolean> = {};
      displayedLines.forEach((l) => {
        initial[l.attemptDetailId] = true;
      });
      setExpandedDetailIds(initial);
    }
  }, [displayedLines]);

  const filterCounts = useMemo(() => {
    const weak = displayedLines.filter((l) => !l.isSkipped && (l.accuracyScore ?? 100) < 75).length;
    const good = displayedLines.filter((l) => !l.isSkipped && (l.accuracyScore ?? 0) >= 75).length;
    const skipped = displayedLines.filter((l) => l.isSkipped).length;
    return { all: displayedLines.length, weak, good, skipped };
  }, [displayedLines]);

  const filteredLines = useMemo(() => {
    if (filter === "weak") return displayedLines.filter((l) => !l.isSkipped && (l.accuracyScore ?? 100) < 75);
    if (filter === "good") return displayedLines.filter((l) => !l.isSkipped && (l.accuracyScore ?? 0) >= 75);
    if (filter === "skipped") return displayedLines.filter((l) => l.isSkipped);
    return displayedLines;
  }, [displayedLines, filter]);

  const toggleExpand = useCallback((detailId: string) => {
    setExpandedDetailIds((prev) => ({ ...prev, [detailId]: !prev[detailId] }));
  }, []);

  const isAllExpanded = useMemo(() => {
    if (filteredLines.length === 0) return false;
    return filteredLines.every((l) => expandedDetailIds[l.attemptDetailId]);
  }, [filteredLines, expandedDetailIds]);

  const toggleExpandAll = useCallback(() => {
    if (isAllExpanded) {
      setExpandedDetailIds({});
    } else {
      const next: Record<string, boolean> = {};
      filteredLines.forEach((l) => {
        next[l.attemptDetailId] = true;
      });
      setExpandedDetailIds(next);
    }
  }, [isAllExpanded, filteredLines]);

  const handleTogglePlay = (
    lineId: string,
    type: "native" | "user",
    url?: string | null
  ) => {
    setAudioError(null);

    if (playingAudio?.lineId === lineId && playingAudio.type === type) {
      stopAudio();
      return;
    }

    if (!url) {
      setAudioError({
        lineId,
        message:
          type === "native"
            ? "Tệp âm thanh mẫu bản xứ chưa được cập nhật."
            : "Chưa có bản ghi âm cho câu này.",
      });
      return;
    }

    stopAudio();

    try {
      const audio = new Audio(url);
      audioRef.current = audio;
      setPlayingAudio({ lineId, type });

      audio.onended = () => {
        setPlayingAudio(null);
        audioRef.current = null;
      };
      audio.onerror = () => {
        setPlayingAudio(null);
        audioRef.current = null;
        setAudioError({
          lineId,
          message:
            type === "native"
              ? "Tệp âm thanh mẫu bản xứ chưa được tải lên hệ thống S3 (404 Not Found)."
              : "Không thể phát tệp âm thanh bản ghi từ máy chủ lưu trữ.",
        });
      };
      void audio.play().catch(() => {
        setPlayingAudio(null);
        audioRef.current = null;
        setAudioError({
          lineId,
          message:
            type === "native"
              ? "Tệp âm thanh mẫu bản xứ không tồn tại trên máy chủ hoặc bị chặn phát."
              : "Bản ghi âm không thể phát (file rỗng hoặc thời lượng quá ngắn).",
        });
      });
    } catch {
      setPlayingAudio(null);
      setAudioError({
        lineId,
        message: "Không thể khởi tạo trình phát âm thanh trong trình duyệt.",
      });
    }
  };

  if (isLoading) {
    return (
      <div className="w-full py-20 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-slate-500 dark:text-slate-400">
          <Loader2 className="w-8 h-8 animate-spin text-[#5B8267]" />
          <p className="text-sm font-medium">Đang tải chi tiết bài thu âm Shadowing...</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="w-full py-16 flex items-center justify-center">
        <div className="max-w-md w-full rounded-2xl bg-white dark:bg-[#111923] border border-slate-200 dark:border-slate-800 p-6 text-center space-y-4 shadow-sm">
          <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
          <div className="space-y-1">
            <h1 className="text-lg font-bold text-slate-900 dark:text-white">
              Không thể tải chi tiết bài Shadowing
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              {error || "Dữ liệu không tồn tại."}
            </p>
          </div>
          <div className="flex items-center justify-center gap-3">
            <Link
              href="/statistics/shadowing"
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
            >
              Về phân tích Shadowing
            </Link>
            <button
              type="button"
              onClick={loadDetail}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#5B8267] hover:bg-[#4d6f57] text-white inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Thử lại</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isCurator = activeAssessment?.assessmentType === "CuratorReevaluation";
  const hasCuratorReevaluation = data.assessments.some(
    (a) => a.assessmentType === "CuratorReevaluation"
  );
  const hasAssessedLines = data.lines.some((l) => !l.isSkipped);
  const reevalStatus = submittedReevalInSession
    ? "Pending"
    : data.reevaluationRequestStatus ?? null;
  const canRequestReevaluation =
    data.attemptStatus === "Assessed" &&
    data.assessments.length > 0 &&
    !hasCuratorReevaluation &&
    !reevalStatus &&
    hasAssessedLines;

  const reevalStatusLabelMap: Record<string, { label: string; className: string }> = {
    Pending: {
      label: "Đã gửi yêu cầu chấm lại · Chờ tiếp nhận",
      className:
        "bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/25",
    },
    Investigating: {
      label: "Curator đang thẩm định lại",
      className:
        "bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/25",
    },
    Resolved: {
      label: "Đã hoàn tất chấm lại",
      className:
        "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25",
    },
    Dismissed: {
      label: "Yêu cầu chấm lại đã bị từ chối",
      className:
        "bg-slate-500/12 text-slate-600 dark:text-slate-300 border-slate-500/25",
    },
  };
  const reevalStatusInfo = reevalStatus
    ? reevalStatusLabelMap[reevalStatus] ?? {
        label: `Yêu cầu chấm lại: ${reevalStatus}`,
        className:
          "bg-slate-500/12 text-slate-600 dark:text-slate-300 border-slate-500/25",
      }
    : null;

  const overallScore = activeAssessment?.overallScore ?? null;
  const accuracyScore = activeAssessment?.averageAccuracyScore ?? null;
  const pitchScore = activeAssessment?.averagePitchSimilarityScore ?? null;
  const completedDate = new Date(data.completedAt ?? data.startedAt);
  const completedDateText = Number.isNaN(completedDate.getTime())
    ? ""
    : completedDate.toLocaleDateString("vi-VN");

  return (
    <div className="w-full space-y-5 pb-12 pt-1 text-slate-900 dark:text-slate-100">
        
        {/* TOP NAV: BREADCRUMB & ACTION (Đồng bộ chuẩn hệ thống Thống kê) */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-1">
          <div className="flex items-center gap-2 min-w-0">
            <Link
              href="/statistics/shadowing"
              className="p-1 -ml-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
              title="Quay lại Lịch sử Shadowing"
            >
              <ArrowLeft className="w-4 h-4 text-[#5B8267]" />
            </Link>

            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 truncate"
            >
              <Link
                href="/statistics"
                className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors shrink-0"
              >
                Thống kê
              </Link>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <Link
                href="/statistics/shadowing"
                className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors shrink-0"
              >
                Lịch sử Shadowing
              </Link>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="font-semibold text-[#5B8267] dark:text-[#88be96] truncate max-w-[180px] sm:max-w-xs md:max-w-md">
                {data.materialName || "Chi tiết bài thu âm"}
              </span>
            </nav>
          </div>

          {/* Quick Reevaluation Actions */}
          <div className="flex items-center gap-2">
            {canRequestReevaluation && (
              <button
                type="button"
                onClick={() => setIsReevalModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-[#E8A33D]/14 hover:bg-[#E8A33D]/22 text-amber-800 dark:text-amber-300 border border-[#E8A33D]/35 transition-colors cursor-pointer"
              >
                <Flag className="w-3.5 h-3.5" />
                <span>Yêu cầu Curator đánh giá lại</span>
              </button>
            )}

            {reevalStatusInfo && !hasCuratorReevaluation && (
              <Link
                href="/issues"
                className={cn(
                  "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors hover:opacity-90",
                  reevalStatusInfo.className
                )}
              >
                <Flag className="w-3.5 h-3.5" />
                <span>{reevalStatusInfo.label}</span>
                <ExternalLink className="w-3 h-3 opacity-75" />
              </Link>
            )}
          </div>
        </div>

        {/* HERO CARD: INTEGRATED HEADER & 3 KPI SCORES */}
        <div className="rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
            {/* Left Title & Meta */}
            <div className="space-y-2 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold bg-[#5B8267]/12 text-[#5B8267] dark:text-emerald-400 border border-[#5B8267]/25">
                  <Mic className="w-3.5 h-3.5" />
                  <span>Vai: {data.roleName}</span>
                </span>

                {activeAssessment && (
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold border",
                      isCurator
                        ? "bg-sky-500/12 text-sky-600 dark:text-sky-400 border-sky-500/25"
                        : "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border-emerald-500/25"
                    )}
                  >
                    {isCurator ? (
                      <>
                        <UserCheck className="w-3.5 h-3.5" />
                        <span>Curator thẩm định</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>AI chấm tự động</span>
                      </>
                    )}
                  </span>
                )}

                {completedDateText && (
                  <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{completedDateText} · {formatDuration(data.totalRecordedSeconds)}</span>
                  </span>
                )}
              </div>

              <div>
                <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 dark:text-white truncate">
                  {data.materialName}
                </h1>
                {data.materialJapaneseName && (
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-japanese mt-0.5">
                    {data.materialJapaneseName}
                  </p>
                )}
              </div>
            </div>

            {/* Right: 3 KPI Tiles */}
            <div className="grid grid-cols-3 gap-2.5 sm:gap-3 shrink-0 tabular-nums">
              <div className="px-3.5 py-2.5 sm:px-4 sm:py-3 rounded-xl bg-slate-50 dark:bg-[#0b1017] border border-slate-200/80 dark:border-slate-800 text-center min-w-[90px] sm:min-w-[105px]">
                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  Tổng điểm
                </p>
                <p className="text-xl sm:text-2xl font-black text-[#5B8267] dark:text-[#7ca889] mt-0.5">
                  {overallScore !== null ? `${overallScore.toFixed(1)}` : "—"}
                </p>
              </div>

              <div className="px-3.5 py-2.5 sm:px-4 sm:py-3 rounded-xl bg-slate-50 dark:bg-[#0b1017] border border-slate-200/80 dark:border-slate-800 text-center min-w-[90px] sm:min-w-[105px]">
                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  Phát âm (Acc)
                </p>
                <p className="text-xl sm:text-2xl font-black text-[#2E90D9] dark:text-sky-400 mt-0.5">
                  {accuracyScore !== null ? `${accuracyScore.toFixed(1)}` : "—"}
                </p>
              </div>

              <div className="px-3.5 py-2.5 sm:px-4 sm:py-3 rounded-xl bg-slate-50 dark:bg-[#0b1017] border border-slate-200/80 dark:border-slate-800 text-center min-w-[90px] sm:min-w-[105px]">
                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  Ngữ điệu (Pitch)
                </p>
                <p className="text-xl sm:text-2xl font-black text-[#E8A33D] dark:text-amber-400 mt-0.5">
                  {pitchScore !== null ? `${pitchScore.toFixed(1)}` : "—"}
                </p>
              </div>
            </div>
          </div>

          {/* Assessment Switcher Tabs (If multiple exist) */}
          {data.assessments.length > 1 && (
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Chế độ xem bản đánh giá:
              </span>
              <div className="inline-flex items-center p-0.5 rounded-xl bg-slate-100 dark:bg-[#0b1017] border border-slate-200 dark:border-slate-800">
                {data.assessments.map((item) => {
                  const selected = activeAssessment?.assessmentId === item.assessmentId;
                  return (
                    <button
                      key={item.assessmentId}
                      type="button"
                      onClick={() => {
                        stopAudio();
                        setSelectedAssessmentId(item.assessmentId);
                      }}
                      className={cn(
                        "px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5",
                        selected
                          ? "bg-white dark:bg-[#111923] text-[#5B8267] dark:text-emerald-400 shadow-xs"
                          : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                      )}
                    >
                      {item.assessmentType === "CuratorReevaluation" ? (
                        <>
                          <UserCheck className="w-3.5 h-3.5" />
                          <span>Curator thẩm định</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>AI chấm tự động</span>
                        </>
                      )}
                      <span className="tabular-nums font-extrabold">
                        ({item.overallScore !== null && item.overallScore !== undefined ? `${item.overallScore.toFixed(1)}đ` : "—"})
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Overall Curator / AI Feedback */}
          {activeAssessment?.overallFeedback && (
            <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-900/50 p-3.5 sm:p-4 flex items-start gap-3">
              <div className="w-7 h-7 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-[#5B8267] dark:text-emerald-400 shrink-0 mt-0.5">
                <MessageSquareText className="w-4 h-4" />
              </div>
              <div className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 min-w-0">
                <strong className="font-bold text-slate-900 dark:text-white block mb-0.5">
                  Nhận xét tổng thể {isCurator ? "từ Curator" : "từ AI"}:
                </strong>
                <p className="leading-relaxed">{activeAssessment.overallFeedback}</p>
              </div>
            </div>
          )}
        </div>

        {/* MAIN ACCORDION VIEW WITH SMART FILTER */}
        {displayedLines.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-10 text-center space-y-2 shadow-xs">
            <Award className="w-8 h-8 text-slate-400 mx-auto" />
            <h2 className="text-base font-bold text-slate-800 dark:text-slate-100">
              Chưa có câu thoại nào được ghi nhận
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Lượt luyện tập này chưa có bản thu chi tiết.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {/* Thanh điều khiển: Tiêu đề + Bộ lọc thông minh + Nút Mở/Thu gọn */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-1">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-[#5B8267]/15 border border-[#5B8267]/30 text-[#5B8267] dark:text-[#7ca889] flex items-center justify-center shrink-0">
                  <Headphones className="w-3.5 h-3.5" />
                </div>
                <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                  Danh sách câu thoại ({displayedLines.length})
                </h2>
              </div>

              {/* Bộ lọc 4 tab: Tất cả / Cần sửa / Tốt / Bỏ qua */}
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <div className="inline-flex items-center p-0.5 rounded-xl bg-slate-100 dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => setFilter("all")}
                    className={cn(
                      "px-2.5 py-1 rounded-lg transition-all cursor-pointer",
                      filter === "all"
                        ? "bg-white dark:bg-[#192432] text-slate-900 dark:text-white shadow-2xs font-bold"
                        : "text-slate-500 hover:text-slate-900 dark:hover:text-slate-200"
                    )}
                  >
                    Tất cả ({filterCounts.all})
                  </button>

                  {filterCounts.weak > 0 && (
                    <button
                      type="button"
                      onClick={() => setFilter("weak")}
                      className={cn(
                        "px-2.5 py-1 rounded-lg transition-all cursor-pointer flex items-center gap-1",
                        filter === "weak"
                          ? "bg-amber-500 text-white shadow-2xs font-bold"
                          : "text-amber-700 dark:text-amber-400 hover:opacity-90"
                      )}
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400 dark:bg-amber-300" />
                      <span>Cần sửa ({filterCounts.weak})</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setFilter("good")}
                    className={cn(
                      "px-2.5 py-1 rounded-lg transition-all cursor-pointer flex items-center gap-1",
                      filter === "good"
                        ? "bg-[#5B8267] text-white shadow-2xs font-bold"
                        : "text-[#5B8267] dark:text-[#7ca889] hover:opacity-90"
                    )}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    <span>Tốt ({filterCounts.good})</span>
                  </button>

                  {filterCounts.skipped > 0 && (
                    <button
                      type="button"
                      onClick={() => setFilter("skipped")}
                      className={cn(
                        "px-2.5 py-1 rounded-lg transition-all cursor-pointer",
                        filter === "skipped"
                          ? "bg-slate-400 text-white shadow-2xs font-bold"
                          : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                      )}
                    >
                      Bỏ qua ({filterCounts.skipped})
                    </button>
                  )}
                </div>

                {/* Nút Mở rộng / Thu gọn tất cả */}
                <button
                  type="button"
                  onClick={toggleExpandAll}
                  className="px-2.5 py-1 rounded-xl text-xs font-semibold bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-[#5B8267] hover:text-[#5B8267] dark:hover:text-emerald-400 transition-colors cursor-pointer shrink-0"
                >
                  {isAllExpanded ? "Thu gọn tất cả" : "Mở rộng tất cả"}
                </button>
              </div>
            </div>

            {/* Danh sách các hàng Accordion thu gọn */}
            <div className="space-y-2.5">
              {filteredLines.length === 0 ? (
                <div className="p-8 rounded-xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 text-center text-xs text-slate-500 dark:text-slate-400">
                  Không có câu thoại nào phù hợp với bộ lọc đã chọn.
                </div>
              ) : (
                filteredLines.map((line) => {
                  const originalIndex = displayedLines.findIndex(
                    (l) => l.attemptDetailId === line.attemptDetailId
                  );
                  const isExpanded = !!expandedDetailIds[line.attemptDetailId];
                  const isPlayingNative =
                    playingAudio?.lineId === line.attemptDetailId &&
                    playingAudio.type === "native";
                  const isPlayingUser =
                    playingAudio?.lineId === line.attemptDetailId &&
                    playingAudio.type === "user";
                  const thisLineAudioError =
                    audioError?.lineId === line.attemptDetailId ? audioError.message : null;

                  return (
                    <div
                      key={line.attemptDetailId}
                      className={cn(
                        "rounded-xl border transition-all overflow-hidden",
                        isExpanded
                          ? "bg-white dark:bg-[#111923] border-[#5B8267]/40 shadow-xs ring-1 ring-[#5B8267]/20"
                          : "bg-white dark:bg-[#111923] border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
                      )}
                    >
                      {/* DÒNG THU GỌN (COMPACT ROW - CLICK ĐỂ MỞ RỘNG) */}
                      <div
                        onClick={() => toggleExpand(line.attemptDetailId)}
                        className="flex items-center justify-between p-3 sm:p-3.5 cursor-pointer select-none gap-3 hover:bg-slate-50/50 dark:hover:bg-[#141d2a]/50 transition-colors"
                      >
                        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                          {/* Số thứ tự câu */}
                          <span
                            className={cn(
                              "px-2 py-0.5 rounded-md text-xs font-bold shrink-0 tabular-nums",
                              isExpanded
                                ? "bg-[#5B8267] text-white"
                                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                            )}
                          >
                            #{originalIndex + 1}
                          </span>

                          {/* Câu tiếng Nhật ngắn gọn */}
                          <p className="text-sm font-bold font-japanese text-slate-900 dark:text-white truncate">
                            {line.lineText}
                          </p>

                          {/* Thời gian */}
                          <span className="hidden md:inline-block text-[11px] text-slate-400 shrink-0 tabular-nums">
                            {formatTimeSpan(line.startTime)} – {formatTimeSpan(line.endTime)}
                          </span>
                        </div>

                        {/* Điểm số & Nút play nhanh & Mũi tên */}
                        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
                          {line.isSkipped ? (
                            <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-500 border border-slate-200 dark:border-slate-700">
                              Bỏ qua
                            </span>
                          ) : (
                            <div className="flex items-center gap-1.5 text-xs font-bold tabular-nums">
                              <span
                                className={cn(
                                  "px-2 py-0.5 rounded-md border text-[11px]",
                                  (line.accuracyScore ?? 0) >= 80
                                    ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25"
                                    : (line.accuracyScore ?? 0) >= 60
                                    ? "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25"
                                    : "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/25"
                                )}
                              >
                                Acc{" "}
                                {line.accuracyScore !== null && line.accuracyScore !== undefined
                                  ? `${line.accuracyScore.toFixed(0)}`
                                  : "—"}
                              </span>
                              <span className="hidden sm:inline-flex px-2 py-0.5 rounded-md border text-[11px] bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700">
                                Pitch{" "}
                                {line.pitchSimilarityScore !== null && line.pitchSimilarityScore !== undefined
                                  ? `${line.pitchSimilarityScore.toFixed(0)}`
                                  : "—"}
                              </span>
                            </div>
                          )}

                          {/* Nút nghe nhanh giọng mẫu trên hàng */}
                          <button
                            type="button"
                            title="Nghe nhanh giọng bản xứ"
                            disabled={!line.referenceAudioUrl}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleTogglePlay(line.attemptDetailId, "native", line.referenceAudioUrl);
                            }}
                            className={cn(
                              "w-7 h-7 rounded-lg flex items-center justify-center transition-colors shrink-0 disabled:opacity-30 cursor-pointer",
                              isPlayingNative
                                ? "bg-[#5B8267] text-white"
                                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-[#5B8267] dark:hover:text-emerald-400"
                            )}
                          >
                            {isPlayingNative ? (
                              <Pause className="w-3.5 h-3.5" />
                            ) : (
                              <Play className="w-3.5 h-3.5 fill-current" />
                            )}
                          </button>

                          {/* Icon Mũi tên mở rộng */}
                          <span className="text-slate-400 transition-transform">
                            {isExpanded ? (
                              <ChevronUp className="w-4 h-4 text-[#5B8267]" />
                            ) : (
                              <ChevronDown className="w-4 h-4" />
                            )}
                          </span>
                        </div>
                      </div>

                      {/* PHẦN CHI TIẾT MỞ RỘNG (KHI EXPANDED) */}
                      {isExpanded && (
                        <div className="px-4 pb-4 pt-2 sm:px-5 sm:pb-5 space-y-4 border-t border-slate-100 dark:border-slate-800/80 bg-slate-50/40 dark:bg-[#0c1219]/40">
                          {/* Câu tiếng Nhật to + Dịch nghĩa */}
                          <div className="space-y-1">
                            <h3 className="text-base sm:text-lg font-bold font-japanese leading-loose text-slate-900 dark:text-white">
                              {line.lineText}
                            </h3>
                            {line.vietnameseMeaning && (
                              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                                {line.vietnameseMeaning}
                              </p>
                            )}
                          </div>

                          {/* Bộ nghe đối chiếu 2 bên */}
                          <div className="p-3 sm:p-3.5 rounded-xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 space-y-2.5">
                            <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300">
                              <span className="flex items-center gap-1.5">
                                <Volume2 className="w-3.5 h-3.5 text-[#5B8267]" />
                                <span>Đối chiếu âm thanh phát âm</span>
                              </span>
                              <span className="text-[11px] font-normal text-slate-400">
                                So khớp trực tiếp giọng bạn vs người bản xứ
                              </span>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {/* Giọng bản xứ */}
                              <button
                                type="button"
                                disabled={!line.referenceAudioUrl}
                                onClick={() =>
                                  handleTogglePlay(
                                    line.attemptDetailId,
                                    "native",
                                    line.referenceAudioUrl
                                  )
                                }
                                className={cn(
                                  "w-full flex items-center justify-between p-2.5 rounded-lg border text-xs font-bold transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed",
                                  isPlayingNative
                                    ? "bg-[#5B8267] text-white border-[#5B8267] shadow-xs"
                                    : "bg-slate-50 dark:bg-[#0b1017] text-slate-800 dark:text-slate-100 border-slate-200/80 dark:border-slate-800 hover:border-[#5B8267]/50"
                                )}
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <span
                                    className={cn(
                                      "w-6 h-6 rounded-md flex items-center justify-center shrink-0",
                                      isPlayingNative
                                        ? "bg-white/20 text-white"
                                        : "bg-[#5B8267]/12 text-[#5B8267] dark:text-[#7ca889]"
                                    )}
                                  >
                                    {isPlayingNative ? (
                                      <Pause className="w-3 h-3" />
                                    ) : (
                                      <Play className="w-3 h-3 fill-current" />
                                    )}
                                  </span>
                                  <span className="truncate">Giọng bản xứ (Mẫu)</span>
                                </div>
                                <span
                                  className={cn(
                                    "text-[10px] px-1.5 py-0.5 rounded",
                                    isPlayingNative
                                      ? "bg-white/20 text-white"
                                      : "bg-slate-200/70 dark:bg-slate-800 text-slate-500"
                                  )}
                                >
                                  {isPlayingNative ? "Đang phát..." : "Chuẩn"}
                                </span>
                              </button>

                              {/* Giọng của bạn */}
                              <button
                                type="button"
                                disabled={!line.userAudioUrl || line.isSkipped}
                                onClick={() =>
                                  handleTogglePlay(
                                    line.attemptDetailId,
                                    "user",
                                    line.userAudioUrl
                                  )
                                }
                                className={cn(
                                  "w-full flex items-center justify-between p-2.5 rounded-lg border text-xs font-bold transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed",
                                  isPlayingUser
                                    ? "bg-[#2E90D9] text-white border-[#2E90D9] shadow-xs"
                                    : "bg-slate-50 dark:bg-[#0b1017] text-slate-800 dark:text-slate-100 border-slate-200/80 dark:border-slate-800 hover:border-[#2E90D9]/50"
                                )}
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <span
                                    className={cn(
                                      "w-6 h-6 rounded-md flex items-center justify-center shrink-0",
                                      isPlayingUser
                                        ? "bg-white/20 text-white"
                                        : "bg-sky-500/12 text-[#2E90D9] dark:text-sky-400"
                                    )}
                                  >
                                    {isPlayingUser ? (
                                      <Pause className="w-3 h-3" />
                                    ) : (
                                      <Play className="w-3 h-3 fill-current" />
                                    )}
                                  </span>
                                  <span className="truncate">Giọng của bạn</span>
                                </div>
                                <span
                                  className={cn(
                                    "text-[10px] px-1.5 py-0.5 rounded",
                                    isPlayingUser
                                      ? "bg-white/20 text-white"
                                      : "bg-slate-200/70 dark:bg-slate-800 text-slate-500"
                                  )}
                                >
                                  {isPlayingUser
                                    ? "Đang phát..."
                                    : line.durationMs
                                    ? `${(line.durationMs / 1000).toFixed(1)}s`
                                    : "Bản ghi"}
                                </span>
                              </button>
                            </div>

                            {thisLineAudioError && (
                              <div className="flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 p-2 rounded-lg border border-rose-200 dark:border-rose-900/50">
                                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                                <span>{thisLineAudioError}</span>
                              </div>
                            )}
                          </div>

                          {/* Đối chiếu Ngữ điệu Pitch & Sóng âm Waveform */}
                          <PitchContourWaveform
                            lineId={line.attemptDetailId}
                            lineText={line.lineText}
                            durationMs={line.durationMs}
                            pitchScore={line.pitchSimilarityScore}
                            accuracyScore={line.accuracyScore}
                            isPlayingNative={isPlayingNative}
                            isPlayingUser={isPlayingUser}
                            referenceAudioUrl={line.referenceAudioUrl}
                            userAudioUrl={line.userAudioUrl}
                            onPlayNative={() =>
                              handleTogglePlay(
                                line.attemptDetailId,
                                "native",
                                line.referenceAudioUrl
                              )
                            }
                            onPlayUser={() =>
                              handleTogglePlay(
                                line.attemptDetailId,
                                "user",
                                line.userAudioUrl
                              )
                            }
                          />

                          {/* Bóc tách độ chính xác từng từ (Azure Speech AI) */}
                          {line.words && line.words.length > 0 && (
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-300">
                                <span className="flex items-center gap-1.5">
                                  <CheckCircle2 className="w-3.5 h-3.5 text-[#5B8267]" />
                                  <span>Độ chính xác từng từ:</span>
                                </span>
                                <span className="text-[10px] text-slate-400">
                                  Xanh: Chuẩn · Cam: Cần sửa
                                </span>
                              </div>

                              <div className="flex flex-wrap gap-1.5">
                                {line.words.map((w, idx) => (
                                  <div
                                    key={`${line.attemptDetailId}-w-${idx}`}
                                    className={cn(
                                      "px-2.5 py-1 rounded-lg border flex items-center gap-1.5",
                                      w.status === "good"
                                        ? "bg-emerald-500/10 dark:bg-emerald-950/25 border-emerald-500/25 text-emerald-800 dark:text-emerald-300"
                                        : w.status === "warning"
                                        ? "bg-amber-500/10 dark:bg-amber-950/25 border-amber-500/25 text-amber-800 dark:text-amber-300"
                                        : "bg-rose-500/10 dark:bg-rose-950/25 border-rose-500/25 text-rose-800 dark:text-rose-300"
                                    )}
                                  >
                                    <span className="text-xs sm:text-sm font-bold font-japanese">
                                      {w.text}
                                    </span>
                                    <span className="text-[10px] font-extrabold tabular-nums opacity-90">
                                      {w.score.toFixed(0)}
                                    </span>
                                    {w.tag && (
                                      <span className="text-[9px] px-1 py-0.2 rounded bg-white/60 dark:bg-black/20 font-medium">
                                        {w.tag}
                                      </span>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Nhận xét riêng cho câu */}
                          {line.feedback && (
                            <div className="p-3 rounded-xl bg-sky-50/60 dark:bg-sky-950/20 border border-sky-200/70 dark:border-sky-900/50 space-y-0.5">
                              <span className="text-[11px] font-bold text-sky-700 dark:text-sky-300 block">
                                Nhận xét chi tiết cho câu này:
                              </span>
                              <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                                {line.feedback}
                              </p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

      {/* RE-EVALUATION MODAL */}
      <LearnerReportModal
        isOpen={isReevalModalOpen}
        onClose={() => setIsReevalModalOpen(false)}
        targetType="shadowing_attempt"
        shadowingAttempt={{
          attemptId: data.attemptId,
          sessionId: data.sessionId,
          materialName: data.materialName,
          roleName: data.roleName,
          overallScore,
          accuracyScore,
          pitchScore,
        }}
        onSubmitSuccess={() => {
          setSubmittedReevalInSession(true);
        }}
      />
    </div>
  );
}
