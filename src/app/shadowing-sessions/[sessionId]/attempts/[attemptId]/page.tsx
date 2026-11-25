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
} from "lucide-react";
import { shadowingAttemptApi } from "@/api/shadowing-attempt.api";
import { LearnerReportModal } from "@/components/watch/learner-report-modal";
import {
  ShadowingAttemptAssessmentItemDto,
  ShadowingAttemptAssessmentsResponseDto,
  ShadowingAttemptLineAssessmentDto,
} from "@/types/shadowing-attempt";
import { cn } from "@/lib/utils";

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  if (m === 0) return `${s}s`;
  return `${m}p ${s.toString().padStart(2, "0")}s`;
}

function formatTimeSpan(ts: string): string {
  // Handle TimeSpan strings like "00:01:23.4500000" or "00:01:23"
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
  const [activeDetailId, setActiveDetailId] = useState<string | null>(null);
  const [isReevalModalOpen, setIsReevalModalOpen] = useState(false);
  const [submittedReevalInSession, setSubmittedReevalInSession] = useState(false);

  const [playingAudio, setPlayingAudio] = useState<{
    lineId: string;
    type: "native" | "user";
  } | null>(null);
  const [audioError, setAudioError] = useState<string | null>(null);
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
      const firstLine = res.lines[0]?.attemptDetailId ?? null;
      setActiveDetailId(firstLine);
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

  const activeSentence = useMemo(() => {
    if (displayedLines.length === 0) return null;
    return (
      displayedLines.find((l) => l.attemptDetailId === activeDetailId) ||
      displayedLines[0]
    );
  }, [displayedLines, activeDetailId]);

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
      setAudioError("File âm thanh cho đoạn thoại này chưa sẵn sàng.");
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
        setAudioError("Không thể phát tệp âm thanh từ bộ nhớ lưu trữ.");
      };
      void audio.play().catch(() => {
        setPlayingAudio(null);
        audioRef.current = null;
        setAudioError("Trình duyệt chặn tự động phát hoặc URL âm thanh không hợp lệ.");
      });
    } catch {
      setPlayingAudio(null);
      setAudioError("Không thể khởi tạo trình phát âm thanh.");
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#F5F7F9] dark:bg-[#0B0F15] py-8 px-4 sm:px-6 lg:px-8 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-slate-500 dark:text-slate-400">
          <Loader2 className="w-8 h-8 animate-spin text-[#5B8267]" />
          <p className="text-sm font-medium">Đang tải chi tiết bài thu âm Shadowing...</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-[#F5F7F9] dark:bg-[#0B0F15] py-8 px-4 sm:px-6 lg:px-8 flex items-center justify-center">
        <div className="max-w-md w-full rounded-2xl bg-white dark:bg-[#111923] border border-slate-200 dark:border-slate-800 p-6 text-center space-y-4">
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
              href="/analytics/shadowing"
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
            >
              Về phân tích Shadowing
            </Link>
            <button
              type="button"
              onClick={loadDetail}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#5B8267] hover:bg-[#4d6f57] text-white inline-flex items-center gap-1.5 cursor-pointer"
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
        "bg-[#5B8267]/12 dark:bg-[#5B8267]/25 text-[#395342] dark:text-[#b5dec0] border-[#5B8267]/25 dark:border-[#7da78c]/50",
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
    <div className="min-h-screen bg-[#F5F7F9] dark:bg-[#0B0F15] text-slate-900 dark:text-slate-100 py-6 sm:py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-5">
        {/* BREADCRUMB & HEADER */}
        <div className="space-y-3">
          <Link
            href="/analytics/shadowing"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-slate-500 hover:text-[#5B8267] dark:hover:text-[#a3c4ad] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Quay lại Phân tích & Lịch sử Shadowing</span>
          </Link>

          <div className="rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
            <div className="space-y-2 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold bg-[#5B8267]/12 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#b5dec0] border border-[#5B8267]/25 dark:border-[#7da78c]/50">
                  <Mic className="w-3.5 h-3.5" />
                  <span>Vai: {data.roleName}</span>
                </span>

                {activeAssessment && (
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold border",
                      isCurator
                        ? "bg-sky-500/12 text-sky-600 dark:text-sky-400 border-sky-500/25"
                        : "bg-[#5B8267]/12 dark:bg-[#5B8267]/25 text-[#395342] dark:text-[#b5dec0] border-[#5B8267]/25 dark:border-[#7da78c]/50"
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

              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white truncate">
                {data.materialName}
              </h1>
              {data.materialJapaneseName && (
                <p className="text-sm text-slate-500 dark:text-slate-400 font-japanese">
                  {data.materialJapaneseName}
                </p>
              )}

              {/* Learner Re-evaluation Request CTA / Status */}
              <div className="pt-1 flex flex-wrap items-center gap-2">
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

            {/* KPI SUMMARY */}
            <div className="grid grid-cols-3 gap-3 shrink-0 tabular-nums">
              <div className="px-4 py-3 rounded-xl bg-slate-50 dark:bg-[#0b1017] border border-slate-200/80 dark:border-slate-800 text-center">
                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  Tổng điểm
                </p>
                <p className="text-xl font-extrabold text-[#5B8267] dark:text-[#a3c4ad] mt-0.5">
                  {overallScore !== null ? `${overallScore.toFixed(1)}đ` : "—"}
                </p>
              </div>

              <div className="px-4 py-3 rounded-xl bg-slate-50 dark:bg-[#0b1017] border border-slate-200/80 dark:border-slate-800 text-center">
                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  Phát âm (Acc)
                </p>
                <p className="text-xl font-extrabold text-sky-600 dark:text-sky-400 mt-0.5">
                  {accuracyScore !== null ? `${accuracyScore.toFixed(1)}đ` : "—"}
                </p>
              </div>

              <div className="px-4 py-3 rounded-xl bg-slate-50 dark:bg-[#0b1017] border border-slate-200/80 dark:border-slate-800 text-center">
                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  Ngữ điệu (Pitch)
                </p>
                <p className="text-xl font-extrabold text-amber-600 dark:text-amber-400 mt-0.5">
                  {pitchScore !== null ? `${pitchScore.toFixed(1)}đ` : "—"}
                </p>
              </div>
            </div>
          </div>

          {/* Assessment Switcher if both AI & Curator exist */}
          {data.assessments.length > 1 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Chọn kết quả đánh giá:
              </span>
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
                      "px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer",
                      selected
                        ? "bg-[#5B8267] text-white border-[#5B8267]"
                        : "bg-white dark:bg-[#111923] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800"
                    )}
                  >
                    {item.assessmentType === "CuratorReevaluation"
                      ? "Curator thẩm định"
                      : "AI chấm tự động"}{" "}
                    ({item.overallScore !== null && item.overallScore !== undefined ? `${item.overallScore.toFixed(1)}đ` : "—"})
                  </button>
                );
              })}
            </div>
          )}

          {activeAssessment?.overallFeedback && (
            <div className="rounded-xl bg-[#f3f7f4] dark:bg-[#5B8267]/20 border border-[#c7dccd] dark:border-[#7da78c]/45 p-4 flex items-start gap-2.5">
              <MessageSquareText className="w-4 h-4 text-[#5B8267] dark:text-[#a3c4ad] shrink-0 mt-0.5" />
              <div className="text-xs sm:text-sm text-slate-700 dark:text-slate-200">
                <strong className="font-bold block mb-0.5">Nhận xét tổng thể:</strong>
                <p>{activeAssessment.overallFeedback}</p>
              </div>
            </div>
          )}
        </div>

        {/* MAIN SPLIT VIEW */}
        {displayedLines.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-10 text-center space-y-2">
            <Award className="w-8 h-8 text-slate-400 mx-auto" />
            <h2 className="text-base font-bold text-slate-800 dark:text-slate-100">
              Chưa có câu thoại nào được ghi nhận
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Lượt luyện tập này chưa có bản thu chi tiết.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* LEFT: DIALOGUE LINES LIST */}
            <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-4 shadow-xs space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Headphones className="w-4 h-4 text-[#5B8267]" />
                  <span>Danh sách câu thoại ({displayedLines.length})</span>
                </h2>
                <span className="text-[11px] text-slate-400 tabular-nums">
                  {data.completedLinesCount} thu · {data.skippedLinesCount} bỏ qua
                </span>
              </div>

              <div className="space-y-2 max-h-[560px] overflow-y-auto pr-1">
                {displayedLines.map((line, index) => {
                  const isSelected = activeSentence?.attemptDetailId === line.attemptDetailId;
                  const lineOverall =
                    line.accuracyScore !== null &&
                    line.accuracyScore !== undefined &&
                    line.pitchSimilarityScore !== null &&
                    line.pitchSimilarityScore !== undefined
                      ? (line.accuracyScore + line.pitchSimilarityScore) / 2
                      : line.accuracyScore ?? line.pitchSimilarityScore ?? null;

                  return (
                    <button
                      key={line.attemptDetailId}
                      type="button"
                      onClick={() => {
                        stopAudio();
                        setActiveDetailId(line.attemptDetailId);
                      }}
                      className={cn(
                        "w-full text-left p-3 rounded-xl border transition-all cursor-pointer space-y-1.5",
                        isSelected
                          ? "bg-[#5B8267]/8 dark:bg-[#5B8267]/25 border-[#5B8267] dark:border-[#7da78c] shadow-2xs"
                          : "bg-slate-50/70 dark:bg-slate-900/50 border-slate-200/70 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
                      )}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                          Câu #{index + 1} · {formatTimeSpan(line.startTime)} - {formatTimeSpan(line.endTime)}
                        </span>
                        {line.isSkipped ? (
                          <span className="px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-semibold">
                            Đã bỏ qua
                          </span>
                        ) : lineOverall !== null ? (
                          <span
                            className={cn(
                              "px-2 py-0.5 rounded font-bold tabular-nums",
                              lineOverall >= 80
                                ? "bg-[#5B8267]/15 dark:bg-[#5B8267]/30 text-[#395342] dark:text-[#b5dec0]"
                                : lineOverall >= 60
                                ? "bg-amber-500/15 text-amber-700 dark:text-amber-400"
                                : "bg-rose-500/15 text-rose-700 dark:text-rose-400"
                            )}
                          >
                            {lineOverall.toFixed(1)}đ
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 font-semibold">
                            Chờ chấm
                          </span>
                        )}
                      </div>

                      <p className="text-sm font-bold text-slate-900 dark:text-white font-japanese">
                        {line.lineText}
                      </p>
                      {line.vietnameseMeaning && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                          {line.vietnameseMeaning}
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* RIGHT: ACTIVE LINE BREAKDOWN & AUDIO COMPARISON */}
            {activeSentence && (
              <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs space-y-5">
                <div className="space-y-2 pb-4 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#5B8267] dark:text-[#a3c4ad]">
                      Phân tích chi tiết từng câu
                    </span>
                    <div className="flex items-center gap-3 text-xs tabular-nums">
                      <span>
                        Phát âm:{" "}
                        <strong className="text-sky-600 dark:text-sky-400">
                          {activeSentence.accuracyScore !== null && activeSentence.accuracyScore !== undefined
                            ? `${activeSentence.accuracyScore.toFixed(1)}đ`
                            : "—"}
                        </strong>
                      </span>
                      <span>
                        Pitch:{" "}
                        <strong className="text-amber-600 dark:text-amber-400">
                          {activeSentence.pitchSimilarityScore !== null && activeSentence.pitchSimilarityScore !== undefined
                            ? `${activeSentence.pitchSimilarityScore.toFixed(1)}đ`
                            : "—"}
                        </strong>
                      </span>
                    </div>
                  </div>

                  <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white font-japanese leading-snug">
                    {activeSentence.lineText}
                  </h3>
                  {activeSentence.vietnameseMeaning && (
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                      {activeSentence.vietnameseMeaning}
                    </p>
                  )}
                </div>

                {/* AUDIO COMPARISON PLAYER */}
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0b1017] border border-slate-200/80 dark:border-slate-800 space-y-2.5">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Volume2 className="w-4 h-4 text-[#5B8267]" />
                    <span>Đối chiếu phát âm trực tiếp</span>
                  </span>

                  {/* Native Reference Audio */}
                  <div className="p-2.5 rounded-xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                        Giọng bản xứ (Mẫu chuẩn)
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {activeSentence.referenceAudioUrl ? "Audio tham chiếu gốc" : "Chưa có URL audio"}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={!activeSentence.referenceAudioUrl}
                      onClick={() =>
                        handleTogglePlay(
                          activeSentence.attemptDetailId,
                          "native",
                          activeSentence.referenceAudioUrl
                        )
                      }
                      className={cn(
                        "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all min-h-[36px] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer",
                        playingAudio?.lineId === activeSentence.attemptDetailId &&
                          playingAudio.type === "native"
                          ? "bg-[#5B8267] text-white shadow-xs"
                          : "bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
                      )}
                    >
                      {playingAudio?.lineId === activeSentence.attemptDetailId &&
                      playingAudio.type === "native" ? (
                        <>
                          <Pause className="w-3.5 h-3.5" />
                          <span>Dừng</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>Nghe mẫu chuẩn</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* User Audio */}
                  <div className="p-2.5 rounded-xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                        Giọng của bạn (Thu âm)
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {activeSentence.isSkipped
                          ? "Câu này đã bỏ qua"
                          : activeSentence.userAudioUrl
                          ? activeSentence.durationMs
                            ? `Thời lượng ${(activeSentence.durationMs / 1000).toFixed(1)}s`
                            : "Bản thu học viên"
                          : "Chưa có URL audio"}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={!activeSentence.userAudioUrl || activeSentence.isSkipped}
                      onClick={() =>
                        handleTogglePlay(
                          activeSentence.attemptDetailId,
                          "user",
                          activeSentence.userAudioUrl
                        )
                      }
                      className={cn(
                        "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all min-h-[36px] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer",
                        playingAudio?.lineId === activeSentence.attemptDetailId &&
                          playingAudio.type === "user"
                          ? "bg-[#2E90D9] text-white shadow-xs"
                          : "bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
                      )}
                    >
                      {playingAudio?.lineId === activeSentence.attemptDetailId &&
                      playingAudio.type === "user" ? (
                        <>
                          <Pause className="w-3.5 h-3.5" />
                          <span>Dừng</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>Nghe giọng bạn</span>
                        </>
                      )}
                    </button>
                  </div>

                  {audioError && (
                    <p className="text-[11px] font-medium text-rose-600 dark:text-rose-400 pt-1">
                      {audioError}
                    </p>
                  )}
                </div>

                {/* WORD-LEVEL AZURE SPEECH BREAKDOWN */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-[#5B8267]" />
                      <span>Độ chính xác từng từ (Azure Speech Breakdown)</span>
                    </span>
                  </div>

                  {activeSentence.words.length === 0 ? (
                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-dashed border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 text-center">
                      {activeSentence.isSkipped
                        ? "Câu thoại này đã được bỏ qua nên không có phân tích từ."
                        : "Chưa có dữ liệu phân tích cấp độ từ cho câu thoại này."}
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {activeSentence.words.map((w, idx) => (
                        <div
                          key={`${activeSentence.attemptDetailId}-w-${idx}`}
                          className={cn(
                            "px-3 py-1.5 rounded-xl border flex flex-col items-center gap-0.5",
                            w.status === "good"
                              ? "bg-[#f3f7f4] dark:bg-[#5B8267]/25 border-[#c7dccd] dark:border-[#7da78c]/55 text-[#395342] dark:text-[#b5dec0]"
                              : w.status === "warning"
                              ? "bg-amber-50/80 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/70 text-amber-700 dark:text-amber-300"
                              : "bg-rose-50/80 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800/70 text-rose-700 dark:text-rose-300"
                          )}
                        >
                          <span className="text-sm font-bold font-japanese">{w.text}</span>
                          <span className="text-[10px] font-semibold tabular-nums">
                            {w.score.toFixed(0)}đ{w.tag ? ` · ${w.tag}` : ""}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* LINE FEEDBACK */}
                {activeSentence.feedback && (
                  <div className="p-3.5 rounded-xl bg-sky-50/60 dark:bg-sky-950/20 border border-sky-200/80 dark:border-sky-900/60 space-y-1">
                    <span className="text-xs font-bold text-sky-700 dark:text-sky-300">
                      Nhận xét câu thoại
                    </span>
                    <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                      {activeSentence.feedback}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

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
