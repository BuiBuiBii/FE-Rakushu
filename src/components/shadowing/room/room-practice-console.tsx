"use client";

import React, { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { createPortal } from "react-dom";
import {
  Mic,
  Square,
  RotateCcw,
  Send,
  SkipForward,
  Volume2,
  Play,
  AlertCircle,
  CheckCircle2,
  Radio,
  Clock,
  Ban,
} from "lucide-react";
import toast from "react-hot-toast";
import { ShadowingRoleLineDto } from "@/types/shadowing";
import {
  ShadowingSessionMemberDto,
  SessionRoleDto,
  SessionProgressLineDto,
  ShadowingAttemptDetailDto,
} from "@/types/shadowing-session";
import { storageApi } from "@/api/storage.api";
import { shadowingAttemptApi } from "@/api/shadowing-attempt.api";
import { getApiErrorMessage } from "@/lib/api-error";
import {
  AttemptSummaryDto,
} from "@/types/shadowing-attempt";
import {
  MemberSkipTrackingInfo,
  TimelineItem,
  computeMemberSkipTracking,
  computeTurnTimeoutInfo,
  getLeadInItems,
  getItemStepInfo,
  formatDuration,
  isSameId,
  parseSeconds,
} from "./room-utils";
import { HostCancelAttemptModal } from "./host-cancel-attempt-modal";

interface RoomPracticeConsoleProps {
  sessionId: string;
  attemptId?: string | null;
  attemptStatus?: string | null;
  sessionStatus: string;
  currentLine: ShadowingRoleLineDto | null;
  currentIndex: number;
  totalLines: number;
  currentOwnerMember?: ShadowingSessionMemberDto | null;
  isMyTurn: boolean;
  isHost?: boolean;
  isLineVideoReached?: boolean;
  turnStartedAtMs?: number | null;
  roleLines?: ShadowingRoleLineDto[];
  allAttempts?: AttemptSummaryDto[];
  myMember?: ShadowingSessionMemberDto;
  timelineItems: TimelineItem[];
  members: ShadowingSessionMemberDto[];
  roles: SessionRoleDto[];
  progressMap: Map<string, SessionProgressLineDto>;
  currentUserId?: string | null;
  autoPlayLeadIn: boolean;
  onAutoPlayLeadInChange: (val: boolean) => void;
  onPlayLeadIn: (steps: any[]) => void;
  onStopPlayback: () => void;
  onStartRecordingVideo?: (start: number, end: number) => void;
  onStopRecordingVideo?: () => void;
  onPlayReferenceAudio: (line: ShadowingRoleLineDto) => void;
  onLineCompleted: (roleLineId: string, isSkipped: boolean) => void;
  onHostForceSkipLine?: (
    line: ShadowingRoleLineDto,
    owner?: ShadowingSessionMemberDto | null
  ) => Promise<void>;
  onHostCancelMemberAttempt?: (member: ShadowingSessionMemberDto) => Promise<void>;
  onCancelAttempt: () => Promise<void>;
  playbackText?: string;
}

type RecordState = "idle" | "recording" | "review";

export function RoomPracticeConsole({
  sessionId,
  attemptId,
  attemptStatus,
  sessionStatus,
  currentLine,
  currentIndex,
  totalLines,
  currentOwnerMember,
  isMyTurn,
  isHost = false,
  isLineVideoReached = true,
  turnStartedAtMs = null,
  roleLines = [],
  allAttempts = [],
  myMember,
  timelineItems,
  members,
  roles,
  progressMap,
  currentUserId,
  autoPlayLeadIn,
  onAutoPlayLeadInChange,
  onPlayLeadIn,
  onStopPlayback,
  onStartRecordingVideo,
  onStopRecordingVideo,
  onPlayReferenceAudio,
  onLineCompleted,
  onHostForceSkipLine,
  onHostCancelMemberAttempt,
  onCancelAttempt,
  playbackText,
}: RoomPracticeConsoleProps) {
  const [recState, setRecState] = useState<RecordState>("idle");
  const [recordDuration, setRecordDuration] = useState(0);
  const [maxDurationMs, setMaxDurationMs] = useState(0);
  const [wasAutoStopped, setWasAutoStopped] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStepText, setSubmitStepText] = useState("");
  const [confirmAction, setConfirmAction] = useState<"skip" | "hostSkip" | "cancelAttempt" | null>(null);
  const [isCancellingAttempt, setIsCancellingAttempt] = useState(false);
  const [isHostSkipping, setIsHostSkipping] = useState(false);
  const [cancelTargetMember, setCancelTargetMember] = useState<{
    member: ShadowingSessionMemberDto;
    skipStats: MemberSkipTrackingInfo;
  } | null>(null);
  const [isCancellingMemberAttempt, setIsCancellingMemberAttempt] = useState(false);
  const [trackingNowMs, setTrackingNowMs] = useState<number>(() => Date.now());

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const autoStopRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const recordedBlobRef = useRef<Blob | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const startTimeRef = useRef<number>(0);
  const maxDurationMsRef = useRef<number>(0);
  const lastLineIdRef = useRef<string | null>(null);
  const isRecordingVideoActiveRef = useRef<boolean>(false);

  const { lineOrigDurationMs, lineMaxDurationMs } = useMemo(() => {
    if (!currentLine) return { lineOrigDurationMs: 0, lineMaxDurationMs: 0 };
    const startSec = parseSeconds(currentLine.startTime);
    const endSec = parseSeconds(currentLine.endTime);
    const diffMs = Math.max(0, endSec - startSec) * 1000;
    // Allow 50% extra recording buffer over the original line duration (e.g. 10s -> 15s)
    return {
      lineOrigDurationMs: Math.round(diffMs),
      lineMaxDurationMs: Math.round(diffMs * 1.5),
    };
  }, [currentLine]);

  const stopRecordingVideo = useCallback(() => {
    if (isRecordingVideoActiveRef.current) {
      isRecordingVideoActiveRef.current = false;
      onStopRecordingVideo?.();
    }
  }, [onStopRecordingVideo]);

  const resetRecording = useCallback(() => {
    stopRecordingVideo();
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (autoStopRef.current) {
      clearTimeout(autoStopRef.current);
      autoStopRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      try {
        mediaRecorderRef.current.onstop = null;
        mediaRecorderRef.current.stop();
      } catch { }
    }
    mediaRecorderRef.current = null;
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
    setAudioUrl(null);
    recordedBlobRef.current = null;
    audioChunksRef.current = [];
    maxDurationMsRef.current = 0;
    setRecordDuration(0);
    setMaxDurationMs(0);
    setWasAutoStopped(false);
    setRecState("idle");
    setSubmitStepText("");
  }, [stopRecordingVideo]);

  // Reset recording state if current line changes
  useEffect(() => {
    const nextId = currentLine?.id || null;
    if (lastLineIdRef.current !== nextId) {
      lastLineIdRef.current = nextId;
      resetRecording();
    }
  }, [currentLine?.id, resetRecording]);

  // Cleanup recorder, stream & timers on unmount
  useEffect(() => {
    return () => {
      resetRecording();
    };
  }, [resetRecording]);

  const handleStartRecord = async () => {
    if (!isMyTurn || !currentLine || !isLineVideoReached) return;
    if (lineMaxDurationMs <= 0) {
      toast.error("Câu thoại này không có khoảng thời gian hợp lệ để ghi âm.");
      return;
    }

    onStopPlayback();
    resetRecording();

    const capturedMaxMs = lineMaxDurationMs;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const supportedMime = [
        "audio/webm;codecs=opus",
        "audio/webm",
        "audio/mp4",
        "audio/ogg",
      ].find((m) => window.MediaRecorder && MediaRecorder.isTypeSupported(m));

      const recorder = new MediaRecorder(
        stream,
        supportedMime ? { mimeType: supportedMime } : {}
      );
      mediaRecorderRef.current = recorder;
      mediaStreamRef.current = stream;
      audioChunksRef.current = [];
      maxDurationMsRef.current = capturedMaxMs;
      setMaxDurationMs(capturedMaxMs);
      setWasAutoStopped(false);

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      recorder.onstop = () => {
        stopRecordingVideo();
        if (timerRef.current) {
          clearInterval(timerRef.current);
          timerRef.current = null;
        }
        if (autoStopRef.current) {
          clearTimeout(autoStopRef.current);
          autoStopRef.current = null;
        }
        stream.getTracks().forEach((t) => t.stop());
        if (mediaStreamRef.current === stream) {
          mediaStreamRef.current = null;
        }

        const finalDurationMs = Math.min(
          Math.max(0, Date.now() - startTimeRef.current),
          capturedMaxMs
        );
        setRecordDuration(finalDurationMs / 1000);

        const blob = new Blob(audioChunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });
        recordedBlobRef.current = blob;
        const url = URL.createObjectURL(blob);
        audioUrlRef.current = url;
        setAudioUrl(url);
        setRecState("review");
      };

      const lineStartSec = parseSeconds(currentLine.startTime);
      const lineEndSec = parseSeconds(currentLine.endTime);

      startTimeRef.current = Date.now();
      recorder.start(100);
      setRecState("recording");

      if (lineEndSec > lineStartSec) {
        isRecordingVideoActiveRef.current = true;
        onStartRecordingVideo?.(lineStartSec, lineEndSec);
      }

      autoStopRef.current = setTimeout(() => {
        if (recorder.state === "recording") {
          setWasAutoStopped(true);
          toast("Đã hết thời lượng cho phép của câu thoại – tự động dừng ghi âm.", {
            icon: "⏱️",
          });
          recorder.stop();
        }
      }, capturedMaxMs);

      timerRef.current = setInterval(() => {
        const elapsedMs = Math.min(
          Math.max(0, Date.now() - startTimeRef.current),
          capturedMaxMs
        );
        setRecordDuration(elapsedMs / 1000);
      }, 50);
    } catch (err: any) {
      const name = err?.name || "";
      if (name === "NotAllowedError" || name === "PermissionDeniedError") {
        toast.error("Bạn chưa cấp quyền sử dụng micro. Vui lòng bật quyền micro trên trình duyệt và thử lại.");
      } else if (name === "NotFoundError" || name === "DevicesNotFoundError") {
        toast.error("Không tìm thấy thiết bị micro nào trên máy của bạn.");
      } else {
        toast.error("Không thể khởi động micro. Vui lòng kiểm tra thiết bị âm thanh và thử lại.");
      }
    }
  };

  const handleStopRecord = () => {
    if (autoStopRef.current) {
      clearTimeout(autoStopRef.current);
      autoStopRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
      mediaRecorderRef.current.stop();
    }
  };

  const handleSubmitAudio = async () => {
    if (!currentLine || !recordedBlobRef.current) {
      toast.error("Thiếu thông tin câu thoại hoặc bản thu");
      return;
    }

    let targetAttemptId = attemptId;
    if (!targetAttemptId) {
      try {
        const attemptRes = await shadowingAttemptApi.getShadowingAttempts(sessionId);
        const all = attemptRes.attempts || [];
        const found =
          all.find((a) => a.status === "InProgress") ||
          (all.length ? all[all.length - 1] : null);
        if (found) targetAttemptId = found.id;
      } catch { }
    }

    if (!targetAttemptId) {
      toast.error("Chưa tìm thấy lượt luyện tập đang diễn ra");
      return;
    }

    try {
      setIsSubmitting(true);
      const blob = recordedBlobRef.current;
      const contentType = (blob.type || "audio/webm").split(";")[0];
      const extension = contentType.includes("mp4") ? "m4a" : "webm";
      const fileName = `attempt_${sessionId}_${currentLine.id}.${extension}`;

      setSubmitStepText("1/3: Đang lấy đường dẫn tải lên...");
      const { presignUrl, key } = await storageApi.getAudioPresignedUrl({
        fileName,
        contentType,
      });

      setSubmitStepText("2/3: Đang tải âm thanh lên kho lưu trữ...");
      const uploadRes = await fetch(presignUrl, {
        method: "PUT",
        headers: { "Content-Type": contentType },
        body: blob,
      });

      if (!uploadRes.ok) {
        throw new Error("Tải tệp âm thanh lên hệ thống thất bại. Vui lòng thử lại.");
      }

      setSubmitStepText("3/3: Đang ghi nhận kết quả...");
      const rawDurationMs = Math.round(recordDuration * 1000);
      const durationMs =
        maxDurationMsRef.current > 0
          ? Math.min(rawDurationMs, maxDurationMsRef.current)
          : rawDurationMs;
      await shadowingAttemptApi.createShadowingAttemptDetail(sessionId, targetAttemptId, {
        roleLineId: currentLine.id,
        audioKey: key,
        durationMs,
        isSkipped: false,
      });

      toast.success("Đã nộp bài thu thành công!");
      resetRecording();
      onLineCompleted(currentLine.id, false);
    } catch (err: unknown) {
      toast.error(
        getApiErrorMessage(err, "Gặp sự cố khi nộp bài thu âm. Vui lòng thử lại.")
      );
    } finally {
      setIsSubmitting(false);
      setSubmitStepText("");
    }
  };

  const handleSkipLine = async () => {
    if (!currentLine) return;

    let targetAttemptId = attemptId;
    if (!targetAttemptId) {
      try {
        const attemptRes = await shadowingAttemptApi.getShadowingAttempts(sessionId);
        const all = attemptRes.attempts || [];
        const found =
          all.find((a) => a.status === "InProgress") ||
          (all.length ? all[all.length - 1] : null);
        if (found) targetAttemptId = found.id;
      } catch { }
    }

    if (!targetAttemptId) {
      toast.error("Chưa tìm thấy lượt luyện tập đang diễn ra");
      return;
    }

    try {
      setIsSubmitting(true);
      await shadowingAttemptApi.createShadowingAttemptDetail(sessionId, targetAttemptId, {
        roleLineId: currentLine.id,
        isSkipped: true,
      });
      toast.success("Đã bỏ qua câu thoại");
      resetRecording();
      onLineCompleted(currentLine.id, true);
    } catch (err: unknown) {
      toast.error(
        getApiErrorMessage(err, "Không thể bỏ qua câu thoại lúc này. Vui lòng thử lại.")
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // Lead-in items (with recorded audio from previous member via progressMap)
  const leadInItems = currentLine
    ? getLeadInItems(currentLine, timelineItems, members, currentUserId)
    : [];

  const isPlayingAudio = Boolean(playbackText);
  const isPlayingMemberRecording = Boolean(
    playbackText && playbackText.toLowerCase().includes("bản thu của")
  );
  const isPlaybackBlocked = isPlayingAudio || recState === "recording";

  const prevMemberAudioStep = useMemo(() => {
    const prevRoleItem = [...leadInItems]
      .reverse()
      .find((item) => item.kind === "role" && item.line);
    if (!prevRoleItem?.line) return null;
    const prog = progressMap.get(prevRoleItem.line.id);
    const hasMemberAudio = Boolean(
      prog?.state === "Completed" &&
      prog.detail &&
      !prog.detail.isSkipped &&
      prog.detail.audioUrl
    );
    if (!hasMemberAudio) return null;
    return getItemStepInfo(prevRoleItem, members, progressMap);
  }, [leadInItems, members, progressMap]);

  const handlePlayLeadInSteps = () => {
    if (!leadInItems.length || isPlaybackBlocked) return;
    const steps = leadInItems.map((item) =>
      getItemStepInfo(item, members, progressMap)
    );
    onPlayLeadIn(steps);
  };

  const handlePlayPrevMemberAudio = () => {
    if (!prevMemberAudioStep || isPlaybackBlocked) return;
    onPlayLeadIn([prevMemberAudioStep]);
  };

  // Turn banner status rendering
  const isInProgress = sessionStatus === "InProgress";
  const isScheduled = sessionStatus === "Scheduled";
  const isCancelled = sessionStatus === "Cancelled";
  const isCompleted = sessionStatus === "Completed" || (!currentLine && isInProgress);

  const shouldTrackMemberTurn =
    isHost &&
    isInProgress &&
    Boolean(currentLine) &&
    !isMyTurn &&
    isLineVideoReached &&
    Boolean(turnStartedAtMs);

  useEffect(() => {
    if (!shouldTrackMemberTurn) return;
    setTrackingNowMs(Date.now());
    const id = setInterval(() => {
      setTrackingNowMs(Date.now());
    }, 250);
    return () => clearInterval(id);
  }, [shouldTrackMemberTurn, currentLine?.id, turnStartedAtMs]);

  const turnTimeoutInfo = useMemo(
    () =>
      computeTurnTimeoutInfo({
        currentLine,
        roleLines,
        progressMap,
      }),
    [currentLine, roleLines, progressMap]
  );

  const ownerSkipStats = useMemo(() => {
    if (!currentOwnerMember) return null;
    return computeMemberSkipTracking({
      member: currentOwnerMember,
      roleLines,
      progressMap,
      attempts: allAttempts,
      isHost,
      isCurrentUser: isMyTurn,
      sessionStatus,
    });
  }, [currentOwnerMember, roleLines, progressMap, allAttempts, isHost, isMyTurn, sessionStatus]);

  const turnElapsedMs =
    shouldTrackMemberTurn && turnStartedAtMs
      ? Math.max(0, trackingNowMs - turnStartedAtMs)
      : 0;
  const isHostTurnTimedOut =
    shouldTrackMemberTurn &&
    turnTimeoutInfo.totalAllowedMs > 0 &&
    turnElapsedMs >= turnTimeoutInfo.totalAllowedMs;
  const turnRemainingMs = Math.max(0, turnTimeoutInfo.totalAllowedMs - turnElapsedMs);
  const turnOvertimeMs = Math.max(0, turnElapsedMs - turnTimeoutInfo.totalAllowedMs);
  const turnProgressPct =
    turnTimeoutInfo.totalAllowedMs > 0
      ? Math.min(100, (turnElapsedMs / turnTimeoutInfo.totalAllowedMs) * 100)
      : 0;

  const executeHostForceSkip = async () => {
    if (!currentLine || !onHostForceSkipLine || !isHostTurnTimedOut) return;
    try {
      setIsHostSkipping(true);
      await onHostForceSkipLine(currentLine, currentOwnerMember);
      setConfirmAction(null);
    } catch (err: unknown) {
      toast.error(
        getApiErrorMessage(err, "Không thể bỏ qua câu thoại của thành viên lúc này.")
      );
    } finally {
      setIsHostSkipping(false);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm space-y-3">
      {/* Dynamic Turn Banner */}
      <div
        className={`rounded-xl p-3.5 border transition-all ${isScheduled
          ? "bg-amber-500/10 border-amber-500/20 text-amber-800 dark:text-amber-300"
          : isCancelled
            ? "bg-rose-500/10 border-rose-500/20 text-rose-800 dark:text-rose-300"
            : isCompleted
              ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-800 dark:text-emerald-300"
              : isMyTurn
                ? "bg-[#5B8267]/15 border-[#5B8267]/30 text-[#476952] dark:text-[#78A885] ring-2 ring-[#5B8267]/20 shadow-sm"
                : "bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
          }`}
      >
        <div className="flex items-center gap-2 font-bold text-sm">
          {isScheduled ? (
            <>
              <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <span>
                {isHost
                  ? "Chờ tất cả các thành viên tham gia và chọn nhân vật"
                  : "Chờ chủ phòng bắt đầu buổi luyện tập"}
              </span>
            </>
          ) : isCancelled ? (
            <>
              <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
              <span>Buổi luyện tập đã bị huỷ</span>
            </>
          ) : isCompleted ? (
            <>
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Tất cả các câu thoại trong bài đã hoàn thành</span>
            </>
          ) : isMyTurn ? (
            <div className="flex items-center gap-2">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#5B8267] opacity-75" />
                <span className="relative inline-flex rounded-full h-3 w-3 bg-[#5B8267]" />
              </span>
              <span className="text-[#5B8267] dark:text-[#78A885]">
                ĐẾN LƯỢT BẠN – Câu #{currentIndex}/{totalLines}
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
              <Clock className="w-4 h-4" />
              <span>
                Đang chờ {currentOwnerMember?.user?.fullName || "thành viên"} (
                {currentOwnerMember?.role?.speakerName || "vai"}) – Câu #{currentIndex}/
                {totalLines}
              </span>
            </div>
          )}
        </div>

        {isInProgress && currentLine && (
          <p className="text-sm font-semibold mt-2 pl-2.5 border-l-2 border-current leading-relaxed">
            "{currentLine.text}"
          </p>
        )}
      </div>

      {/* Host Turn Timeout Tracking & Force-Skip Panel */}
      {isHost && isInProgress && currentLine && !isMyTurn && !isLineVideoReached && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/45 px-3 py-2 text-xs text-slate-600 dark:text-slate-300 flex items-center gap-2">
          <Clock className="w-3.5 h-3.5 text-[#5B8267] animate-pulse shrink-0" />
          <span>Video đang phát tới mốc câu thoại, bộ đếm theo dõi lượt sẽ bắt đầu khi chạm đúng câu thoại.</span>
        </div>
      )}
      {shouldTrackMemberTurn && currentLine && onHostForceSkipLine && (
        <div
          className={`rounded-xl border p-3 space-y-2 transition-colors ${isHostTurnTimedOut
            ? "bg-rose-500/10 border-rose-500/35"
            : "bg-slate-50 dark:bg-slate-800/45 border-slate-200 dark:border-slate-700"
            }`}
        >
          <div className="flex items-center justify-between gap-2 flex-wrap text-xs">
            <div className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200">
              <Clock
                className={`w-3.5 h-3.5 shrink-0 ${isHostTurnTimedOut ? "text-rose-500 animate-pulse" : "text-[#5B8267]"
                  }`}
              />
              <span>Theo dõi lượt (Chủ phòng):</span>
              <span className="font-mono tabular-nums text-slate-900 dark:text-white">
                {(turnElapsedMs / 1000).toFixed(1)}s / {(turnTimeoutInfo.totalAllowedMs / 1000).toFixed(1)}s
              </span>
            </div>

            {isHostTurnTimedOut ? (
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-600 dark:text-rose-300 border border-rose-500/30 tabular-nums">
                Đã quá hạn +{(turnOvertimeMs / 1000).toFixed(1)}s
              </span>
            ) : (
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                Còn {Math.ceil(turnRemainingMs / 1000)}s
              </span>
            )}
          </div>

          {ownerSkipStats && ownerSkipStats.totalLines > 0 && ownerSkipStats.skippedLines > 0 && (
            <div className="flex items-center justify-between gap-2 flex-wrap text-[11px] pt-0.5">
              <span
                className={`font-semibold ${ownerSkipStats.isOverSkipLimit
                  ? "text-rose-600 dark:text-rose-400"
                  : "text-amber-700 dark:text-amber-300"
                  }`}
              >
                Đã bỏ qua: {ownerSkipStats.skippedLines}/{ownerSkipStats.totalLines} câu ({ownerSkipStats.skipPercent}%
                {ownerSkipStats.isOverSkipLimit ? " · đạt ngưỡng ≥ 50%" : ""})
              </span>
              {ownerSkipStats.canHostCancelAttempt && onHostCancelMemberAttempt && currentOwnerMember && (
                <button
                  type="button"
                  onClick={() =>
                    setCancelTargetMember({
                      member: currentOwnerMember,
                      skipStats: ownerSkipStats,
                    })
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-rose-600 hover:bg-rose-700 text-white shadow-2xs transition-colors cursor-pointer"
                >
                  <Ban className="w-3 h-3" />
                  <span>Huỷ lượt thành viên</span>
                </button>
              )}
            </div>
          )}

          <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
            <div
              className={`h-full transition-[width] duration-200 ${isHostTurnTimedOut ? "bg-rose-500" : "bg-[#5B8267]"
                }`}
              style={{ width: `${turnProgressPct}%` }}
            />
          </div>

          <div className="flex items-center justify-end gap-2 flex-wrap">
            <button
              type="button"
              disabled={!isHostTurnTimedOut || isHostSkipping}
              onClick={() => setConfirmAction("hostSkip")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${isHostTurnTimedOut
                  ? "bg-rose-600 hover:bg-rose-700 text-white shadow-xs cursor-pointer"
                  : "bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-500 border border-slate-300/60 dark:border-slate-700 cursor-not-allowed"
                }`}
              title={
                isHostTurnTimedOut
                  ? "Thành viên đã quá thời hạn hoàn thành câu thoại. Bấm để đánh dấu Bỏ qua (isSkipped)."
                  : "Chỉ được phép bỏ qua câu thoại của thành viên sau khi hết thời hạn tối đa"
              }
            >
              <SkipForward className="w-3.5 h-3.5" />
              <span>
                {isHostSkipping
                  ? "Đang bỏ qua..."
                  : isHostTurnTimedOut
                    ? "Bỏ qua câu này (Quá hạn)"
                    : `Bỏ qua sau ${Math.ceil(turnRemainingMs / 1000)}s`}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Lead-in Context Section */}
      {isInProgress && isMyTurn && currentLine && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 bg-slate-50 dark:bg-slate-800/40 space-y-2">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Đoạn dẫn trước câu thoại của bạn
            </span>

            <label className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoPlayLeadIn}
                onChange={(e) => onAutoPlayLeadInChange(e.target.checked)}
                className="w-3.5 h-3.5 rounded text-[#5B8267] focus:ring-[#5B8267]"
              />
              <span>Tự động phát khi tới lượt</span>
            </label>
          </div>

          {leadInItems.length > 0 ? (
            <div className="space-y-1.5 text-xs">
              <div className="max-h-[84px] overflow-y-auto space-y-1 pr-1">
                {leadInItems.map((item) => {
                  const info = getItemStepInfo(item, members, progressMap);
                  return (
                    <div
                      key={item.id}
                      className="flex items-start gap-1.5 text-slate-500 dark:text-slate-400"
                    >
                      <span className="font-semibold text-slate-800 dark:text-slate-200 flex-none">
                        {info.who}:
                      </span>
                      <span className="truncate italic">"{info.text}"</span>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 pt-1 flex-wrap">
                {prevMemberAudioStep && (
                  <button
                    type="button"
                    disabled={isPlaybackBlocked}
                    onClick={handlePlayPrevMemberAudio}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-lg text-white bg-[#5B8267] hover:bg-[#476952] disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    <Mic className="w-3 h-3" />
                    <span>Phát lại bản thu của {prevMemberAudioStep.who}</span>
                  </button>
                )}
                {(!prevMemberAudioStep || leadInItems.length > 1) && (
                  <button
                    type="button"
                    disabled={isPlaybackBlocked}
                    onClick={handlePlayLeadInSteps}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    <Play className="w-3 h-3 text-[#5B8267]" />
                    <span>Phát lại đoạn dẫn</span>
                  </button>
                )}
                <button
                  type="button"
                  disabled={!isPlayingAudio}
                  onClick={onStopPlayback}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-lg border transition-colors ${isPlayingAudio
                    ? "border-rose-300 dark:border-rose-700 bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/50 cursor-pointer"
                    : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-400 dark:text-slate-500 opacity-50 cursor-not-allowed"
                    }`}
                >
                  <Square className="w-3 h-3" />
                  <span>Dừng phát</span>
                </button>
                {playbackText && (
                  <span className="text-xs text-[#5B8267] font-medium animate-pulse">
                    Đang phát: {playbackText}
                  </span>
                )}
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Đây là câu đầu tiên trong bài thoại, không có đoạn dẫn trước.
            </p>
          )}
        </div>
      )}

      {/* Recording & Action Console */}
      <div className="space-y-2.5">
        {/* Duration hint before recording */}
        {recState === "idle" && isMyTurn && isInProgress && lineMaxDurationMs > 0 && (
          <div className="flex items-center justify-between gap-2 flex-wrap px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#5B8267]" />
              <span>Thời lượng câu gốc:</span>
              <span className="font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {(lineOrigDurationMs / 1000).toFixed(2)}s
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span>Tối đa cho phép:</span>
              <span className="font-semibold tabular-nums text-[#5B8267] dark:text-[#78A885]">
                {(lineMaxDurationMs / 1000).toFixed(2)}s
              </span>
            </span>
          </div>
        )}

        {/* Status text, live timer & duration cap bar */}
        {recState === "recording" && (() => {
          const capMs = maxDurationMs > 0 ? maxDurationMs : lineMaxDurationMs;
          const capSec = capMs / 1000;
          const origSec = lineOrigDurationMs / 1000;
          const pct = capMs > 0 ? Math.min(100, (recordDuration * 1000 / capMs) * 100) : 0;
          const origMarkerPct =
            capMs > 0 && lineOrigDurationMs > 0
              ? Math.min(100, (lineOrigDurationMs / capMs) * 100)
              : 0;
          return (
            <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl space-y-2">
              <div className="flex items-center justify-between gap-2 flex-wrap text-rose-600 dark:text-rose-400 font-medium text-xs sm:text-sm">
                <div className="flex items-center gap-2">
                  <Radio className="w-4 h-4 text-rose-600 animate-spin shrink-0" />
                  <span>Đang ghi âm…</span>
                </div>
                <span className="font-bold tabular-nums">
                  {recordDuration.toFixed(2)}s
                  {capMs > 0 ? ` / ${capSec.toFixed(2)}s` : ""}
                  {origSec > 0 && (
                    <span className="ml-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      (Gốc {origSec.toFixed(2)}s)
                    </span>
                  )}
                </span>
              </div>
              {capMs > 0 && (
                <div className="relative w-full h-1.5 rounded-full bg-rose-500/20 overflow-hidden">
                  <div
                    className="h-full bg-rose-600 transition-[width] duration-75"
                    style={{ width: `${pct}%` }}
                  />
                  {origMarkerPct > 0 && origMarkerPct < 100 && (
                    <div
                      className="absolute top-0 bottom-0 w-0.5 bg-slate-900/50 dark:bg-white/70"
                      style={{ left: `${origMarkerPct}%` }}
                      title={`Mốc thời lượng gốc: ${origSec.toFixed(2)}s`}
                    />
                  )}
                </div>
              )}
            </div>
          );
        })()}

        {/* Audio review player */}
        {recState === "review" && audioUrl && (
          <div className="space-y-2 p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-xs text-slate-600 dark:text-slate-300 font-medium">
                Bản thu của bạn ({recordDuration.toFixed(2)}s
                {(maxDurationMs || lineMaxDurationMs) > 0
                  ? ` / ${((maxDurationMs || lineMaxDurationMs) / 1000).toFixed(2)}s`
                  : ""}
                {lineOrigDurationMs > 0
                  ? ` · Gốc ${(lineOrigDurationMs / 1000).toFixed(2)}s`
                  : ""}
                ):
              </span>
              {wasAutoStopped && (
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/25">
                  Đã tự động dừng khi hết thời lượng câu thoại
                </span>
              )}
            </div>
            <audio src={audioUrl} controls className="w-full h-8" />
          </div>
        )}

        {/* Submit Progress step note */}
        {submitStepText && (
          <div className="text-xs text-[#5B8267] text-center font-medium animate-pulse">
            {submitStepText}
          </div>
        )}

        {/* Control Buttons */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          {/* Left: Reference Audio & Stop Playback */}
          <div className="flex items-center gap-2 flex-wrap">
            {currentLine && (
              <button
                type="button"
                disabled={isPlaybackBlocked || (isInProgress && !isLineVideoReached)}
                onClick={() => onPlayReferenceAudio(currentLine)}
                title={
                  isInProgress && !isLineVideoReached
                    ? "Vui lòng đợi video chạy tới câu thoại"
                    : undefined
                }
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5 text-[#5B8267]" />
                <span>Nghe câu mẫu</span>
              </button>
            )}
            {isPlayingAudio && !isPlayingMemberRecording && recState !== "recording" && (
              <button
                type="button"
                onClick={onStopPlayback}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border border-rose-300 dark:border-rose-700 bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 dark:hover:bg-rose-900/50 text-rose-600 dark:text-rose-300 transition-colors cursor-pointer"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>Dừng phát</span>
              </button>
            )}
          </div>

          {/* Right: Record / Stop / Retry / Submit / Skip */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* IDLE: Record button */}
            {recState === "idle" && (
              <button
                type="button"
                onClick={handleStartRecord}
                disabled={
                  !isMyTurn ||
                  !isInProgress ||
                  !isLineVideoReached ||
                  isSubmitting ||
                  lineMaxDurationMs <= 0
                }
                title={
                  isMyTurn && isInProgress && !isLineVideoReached
                    ? "Vui lòng đợi video chạy tới câu thoại để bắt đầu ghi âm"
                    : undefined
                }
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl text-white bg-[#5B8267] hover:bg-[#476952] disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
              >
                <Mic className="w-4 h-4" />
                <span>
                  {isMyTurn && isInProgress && !isLineVideoReached
                    ? "Đang phát tới câu thoại..."
                    : "Bắt đầu ghi âm"}
                </span>
              </button>
            )}

            {/* RECORDING: Stop button */}
            {recState === "recording" && (
              <button
                type="button"
                onClick={handleStopRecord}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl text-white bg-rose-600 hover:bg-rose-700 transition-colors shadow-sm animate-bounce"
              >
                <Square className="w-4 h-4 fill-current" />
                <span>Dừng ghi âm</span>
              </button>
            )}

            {/* REVIEW: Retry & Submit buttons */}
            {recState === "review" && (
              <>
                <button
                  type="button"
                  onClick={resetRecording}
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Ghi lại</span>
                </button>

                <button
                  type="button"
                  onClick={handleSubmitAudio}
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl text-white bg-[#5B8267] hover:bg-[#476952] disabled:opacity-50 transition-colors shadow-sm"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{isSubmitting ? "Đang gửi..." : "Nộp bài"}</span>
                </button>
              </>
            )}

            {/* Skip line button */}
            {isMyTurn && isInProgress && recState !== "recording" && (
              <button
                type="button"
                onClick={() => setConfirmAction("skip")}
                disabled={isSubmitting || isCancellingAttempt || !isLineVideoReached}
                className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-white dark:disabled:hover:bg-slate-800"
                title={
                  !isLineVideoReached
                    ? "Vui lòng đợi video chạy tới câu thoại"
                    : "Bỏ qua câu thoại này"
                }
              >
                <SkipForward className="w-3.5 h-3.5" />
                <span>Bỏ qua</span>
              </button>
            )}

            {/* Cancel Attempt button */}
            {isMyTurn && isInProgress && attemptId && (
              <button
                type="button"
                onClick={() => setConfirmAction("cancelAttempt")}
                disabled={isSubmitting || isCancellingAttempt || !isLineVideoReached}
                className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium rounded-xl text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:text-slate-500 dark:disabled:hover:text-slate-400 disabled:hover:bg-transparent"
                title={
                  !isLineVideoReached
                    ? "Vui lòng đợi video chạy tới câu thoại"
                    : "Huỷ lượt luyện tập của riêng bạn"
                }
              >
                <span>Huỷ lượt cá nhân</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Confirmation Card Modal */}
      {confirmAction &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            onClick={() => {
              if (!isSubmitting && !isCancellingAttempt) setConfirmAction(null);
            }}
            className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px] animate-in fade-in duration-150"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-6 text-center space-y-5 animate-in zoom-in-95 duration-150"
            >
              <div className="w-12 h-12 rounded-full bg-rose-50 dark:bg-rose-500/15 text-rose-500 dark:text-rose-400 mx-auto flex items-center justify-center">
                {confirmAction === "skip" || confirmAction === "hostSkip" ? (
                  <SkipForward className="w-5 h-5" />
                ) : (
                  <Ban className="w-5 h-5" />
                )}
              </div>

              <div className="space-y-1.5">
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  {confirmAction === "skip"
                    ? "Xác nhận bỏ qua câu thoại?"
                    : confirmAction === "hostSkip"
                      ? "Bỏ qua lượt của thành viên?"
                      : "Xác nhận huỷ lượt cá nhân?"}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  {confirmAction === "skip"
                    ? "Bạn có chắc chắn muốn bỏ qua câu thoại này không? Câu thoại bỏ qua sẽ được chuyển sang phát âm thanh mẫu."
                    : confirmAction === "hostSkip"
                      ? `${currentOwnerMember?.user?.fullName || "Thành viên"} đã vượt quá tổng thời hạn ${(turnTimeoutInfo.totalAllowedMs / 1000).toFixed(1)}s cho câu thoại này. Xác nhận đánh dấu Bỏ qua (isSkipped) để chuyển sang lượt tiếp theo?`
                      : "Bạn có chắc chắn muốn huỷ lượt luyện tập cá nhân không? Các câu thoại còn lại của bạn sẽ được chuyển sang âm thanh mẫu."}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  disabled={isSubmitting || isCancellingAttempt || isHostSkipping}
                  onClick={() => setConfirmAction(null)}
                  className="w-full px-4 py-2.5 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {confirmAction === "skip" || confirmAction === "hostSkip"
                    ? "Chờ thêm"
                    : "Giữ lại lượt"}
                </button>
                <button
                  type="button"
                  disabled={isSubmitting || isCancellingAttempt || isHostSkipping}
                  onClick={async () => {
                    if (confirmAction === "skip") {
                      await handleSkipLine();
                      setConfirmAction(null);
                    } else if (confirmAction === "hostSkip") {
                      await executeHostForceSkip();
                    } else {
                      try {
                        setIsCancellingAttempt(true);
                        await onCancelAttempt();
                        setConfirmAction(null);
                      } finally {
                        setIsCancellingAttempt(false);
                      }
                    }
                  }}
                  className="w-full px-4 py-2.5 rounded-xl text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50 transition-colors shadow-sm cursor-pointer"
                >
                  {isSubmitting || isCancellingAttempt || isHostSkipping
                    ? "Đang xử lý..."
                    : confirmAction === "skip" || confirmAction === "hostSkip"
                      ? "Xác nhận bỏ qua"
                      : "Xác nhận huỷ lượt"}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      <HostCancelAttemptModal
        member={cancelTargetMember?.member || null}
        skipStats={cancelTargetMember?.skipStats || null}
        isLoading={isCancellingMemberAttempt}
        onClose={() => {
          if (!isCancellingMemberAttempt) setCancelTargetMember(null);
        }}
        onConfirm={async () => {
          if (!cancelTargetMember || !onHostCancelMemberAttempt) return;
          try {
            setIsCancellingMemberAttempt(true);
            await onHostCancelMemberAttempt(cancelTargetMember.member);
            setCancelTargetMember(null);
          } finally {
            setIsCancellingMemberAttempt(false);
          }
        }}
      />
    </div>
  );
}
