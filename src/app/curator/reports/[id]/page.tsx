"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  Archive,
  ArrowLeft,
  AlertTriangle,
  ChevronRight,
  ExternalLink,
  GitCompare,
  Home,
  Lock,
  MessageSquare,
  Users,
} from "lucide-react";
import toast from "react-hot-toast";
import { curationApi } from "@/api/curation.api";
import { CuratorReportDetailDto } from "@/types/curation";
import { CuratorReportStatusBadge } from "@/components/curator/curator-report-status-badge";
import { getApiErrorMessage } from "@/lib/api-error";
import {
  hasAnySpeakerMetadata,
  haveSpeakersChanged,
} from "@/lib/curation-helpers";
import { stripHtmlToPlainText } from "@/lib/html-utils";
import {
  DetailViewMode,
  formatCategoryVietnamese,
  formatDateTimeVi,
  formatTargetType,
  formatVideoSourceBadge,
  parseCuratorAnswerOptions,
} from "@/components/curator/report-detail/report-detail-helpers";
import { ReportQuestionContext } from "@/components/curator/report-detail/report-question-context";
import { ReportVideoContext } from "@/components/curator/report-detail/report-video-context";
import { ReportShadowingContext } from "@/components/curator/report-detail/report-shadowing-context";
import { ReportActionSidebar } from "@/components/curator/report-detail/report-action-sidebar";

export default function ReportDetailPage() {
  const params = useParams();
  const router = useRouter();
  const reportId = params?.id as string;

  const [report, setReport] = useState<CuratorReportDetailDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Curator actions state
  const [curatorNotes, setCuratorNotes] = useState("");
  const [noteError, setNoteError] = useState<string | null>(null);
  const [isActionLoading, setIsActionLoading] = useState(false);
  const [isRejectConfirming, setIsRejectConfirming] = useState(false);
  const [questionViewMode, setQuestionViewMode] =
    useState<DetailViewMode>("diff");
  const [videoViewMode, setVideoViewMode] = useState<DetailViewMode>("diff");

  const fetchReportDetail = useCallback(async () => {
    if (!reportId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await curationApi.getReportDetail(reportId);
      setReport(data);
      const curatorReevalNote =
        data.targetType === "ShadowingAttempt"
          ? data.shadowingContext?.curatorAssessment?.overallFeedback ||
            data.context?.shadowingContext?.curatorAssessment?.overallFeedback ||
            ""
          : "";
      if (data.curatorNotes) {
        setCuratorNotes(data.curatorNotes);
      } else if (curatorReevalNote) {
        setCuratorNotes(curatorReevalNote);
      }
    } catch (err: unknown) {
      const msg = getApiErrorMessage(err) || "Không thể tải chi tiết báo cáo.";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [reportId]);

  useEffect(() => {
    fetchReportDetail();
  }, [fetchReportDetail]);

  const derivedMeta = useMemo(() => {
    if (!report) return null;

    const rawReportId = report.id || report.reportId || reportId || "";
    const isPendingReport = report.status === "Pending";
    const snap = report.reportedSnapshot;
    const liveQ = report.questionContext;
    const liveV = report.videoContext;

    const liveAnswers = parseCuratorAnswerOptions(liveQ?.answers);
    const snapAnswers = parseCuratorAnswerOptions(snap?.answers);
    const liveExp = stripHtmlToPlainText(liveQ?.explanation);
    const snapExp = stripHtmlToPlainText(snap?.explanation);

    const hasQuestionSnap = Boolean(
      snap &&
        (snap.questionTitle || snapAnswers.length > 0 || snapExp)
    );
    const hasQuestionMediaSnap = Boolean(snap?.mediaType?.trim());
    const hasQuestionContentDiff =
      report.targetType === "BankQuestion" &&
      Boolean(liveQ) &&
      hasQuestionSnap &&
      ((liveQ?.question || "").trim() !== (snap?.questionTitle || "").trim() ||
        JSON.stringify(liveAnswers) !== JSON.stringify(snapAnswers) ||
        (liveQ?.correctAnswer || "").trim().toLowerCase() !==
          (snap?.correctAnswer || "").trim().toLowerCase() ||
        liveExp.trim() !== snapExp.trim());

    const extractSegIdFromRaw = (raw: unknown): string => {
      if (!raw) return "";
      try {
        const obj =
          typeof raw === "string"
            ? JSON.parse(raw)
            : (raw as Record<string, unknown>);
        if (!obj || typeof obj !== "object") return "";
        const val =
          (obj as Record<string, unknown>).segmentId ??
          (obj as Record<string, unknown>).segment_id ??
          (obj as Record<string, unknown>).transcriptSegmentId ??
          "";
        return String(val).trim().toLowerCase();
      } catch {
        return "";
      }
    };

    const questionMediaChanged =
      report.targetType === "BankQuestion" &&
      Boolean(liveQ) &&
      hasQuestionMediaSnap &&
      ((liveQ?.mediaType || "NONE").trim().toLowerCase() !==
        (snap?.mediaType || "NONE").trim().toLowerCase() ||
        extractSegIdFromRaw(liveQ?.mediaMetadata) !==
          extractSegIdFromRaw(snap?.mediaMetadata));

    const liveQUpdatedMs = liveQ?.updatedAt
      ? new Date(liveQ.updatedAt).getTime()
      : NaN;
    const reportCreatedMs = report.createdAt
      ? new Date(report.createdAt).getTime()
      : NaN;
    const questionUpdatedAfterReport =
      report.targetType === "BankQuestion" &&
      Boolean(liveQ) &&
      !isNaN(liveQUpdatedMs) &&
      !isNaN(reportCreatedMs) &&
      liveQUpdatedMs > reportCreatedMs;

    const hasQuestionDiff =
      !isPendingReport &&
      report.targetType === "BankQuestion" &&
      Boolean(liveQ) &&
      (hasQuestionContentDiff ||
        questionMediaChanged ||
        (!(hasQuestionSnap && hasQuestionMediaSnap) &&
          questionUpdatedAfterReport));

    const liveStart = liveV?.startTimeSeconds ?? liveV?.videoTimestamp ?? 0;
    const liveEnd = liveV?.endTimeSeconds ?? liveStart + 5;
    const snapStart = snap?.startTimeSeconds ?? liveStart;
    const snapEnd = snap?.endTimeSeconds ?? liveEnd;

    const hasVideoSnap = Boolean(
      snap &&
        (snap.originalSentenceJp ||
          snap.subtitleVn ||
          snap.startTimeSeconds != null ||
          snap.expression ||
          snap.targetToken ||
          hasAnySpeakerMetadata(snap))
    );
    const hasFullVideoSnap = snap?.startTimeSeconds != null;

    const timingChanged =
      Boolean(liveV) &&
      hasVideoSnap &&
      snap?.startTimeSeconds != null &&
      snap?.endTimeSeconds != null &&
      (Math.abs(liveStart - snapStart) > 0.05 ||
        Math.abs(liveEnd - snapEnd) > 0.05);
    const jpChanged =
      Boolean(liveV) &&
      hasVideoSnap &&
      (hasFullVideoSnap || snap?.originalSentenceJp != null) &&
      (liveV?.originalSubtitleJp || "").trim() !==
        (snap?.originalSentenceJp || "").trim();
    const vnChanged =
      Boolean(liveV) &&
      hasVideoSnap &&
      (hasFullVideoSnap || snap?.subtitleVn != null) &&
      (liveV?.originalSubtitleVn || "").trim() !==
        (snap?.subtitleVn || "").trim();
    const tokenRangeChanged =
      Boolean(liveV) &&
      hasVideoSnap &&
      report.targetType === "LearningUnit" &&
      snap?.startTokenIndex != null &&
      snap?.endTokenIndex != null &&
      (liveV?.startTokenIndex !== snap.startTokenIndex ||
        liveV?.endTokenIndex !== snap.endTokenIndex);
    const unitMeaningChanged =
      Boolean(liveV) &&
      hasVideoSnap &&
      report.targetType === "LearningUnit" &&
      (((hasFullVideoSnap || snap?.expression != null || snap?.targetToken != null) &&
        (liveV?.expression || liveV?.targetToken || "").trim() !==
          (snap?.expression || snap?.targetToken || "").trim()) ||
        ((hasFullVideoSnap || snap?.reading != null) &&
          (liveV?.reading || "").trim() !== (snap?.reading || "").trim()) ||
        ((hasFullVideoSnap || snap?.meaning != null) &&
          (liveV?.meaning || "").trim() !== (snap?.meaning || "").trim()));

    const oovVocabChanged =
      Boolean(liveV) &&
      hasVideoSnap &&
      report.category === "Oov" &&
      ((liveV?.expression || "").trim() !== (snap?.expression || "").trim() ||
        (liveV?.reading || "").trim() !== (snap?.reading || "").trim() ||
        (liveV?.meaning || "").trim() !== (snap?.meaning || "").trim());

    const speakerChanged =
      Boolean(liveV) &&
      hasVideoSnap &&
      report.targetType === "TranscriptSegment" &&
      haveSpeakersChanged(snap, liveV, report.category === "WrongSpeaker");

    const hasVideoDiff =
      !isPendingReport &&
      (report.targetType === "LearningUnit" ||
        report.targetType === "TranscriptSegment") &&
      (timingChanged ||
        jpChanged ||
        vnChanged ||
        tokenRangeChanged ||
        unitMeaningChanged ||
        oovVocabChanged ||
        speakerChanged);

    const isVideoTargetRemoved =
      (report.targetType === "TranscriptSegment" ||
        report.targetType === "LearningUnit") &&
      !liveV &&
      hasVideoSnap;

    let studioHref: string | null = null;
    let studioLabel = "Mở trình chỉnh sửa";

    if (report.targetType === "BankQuestion" && liveQ?.id) {
      studioHref = `/curator/question-bank/${
        liveQ.id
      }?returnTo=${encodeURIComponent(`/curator/reports/${rawReportId}`)}`;
      studioLabel =
        liveQ.isActive === false
          ? "Xem bản lưu trữ (chỉ đọc)"
          : "Mở trong Question Bank";
    } else if (
      report.targetType === "LearningUnit" ||
      report.targetType === "TranscriptSegment"
    ) {
      const videoId = liveV?.videoId || snap?.videoId;
      if (videoId) {
        const segParam =
          report.targetType === "TranscriptSegment" && report.targetId
            ? `&segmentId=${encodeURIComponent(report.targetId)}`
            : "";
        const stepParam =
          report.category === "WrongSpeaker" ? "&step=speaker" : "";
        studioHref = `/curator/videos/${videoId}?t=${encodeURIComponent(
          String(Math.max(0, Number(liveStart.toFixed(2))))
        )}${segParam}${stepParam}&returnTo=${encodeURIComponent(
          `/curator/reports/${rawReportId}`
        )}`;
        studioLabel =
          report.category === "WrongSpeaker"
            ? "Mở Video Studio (Đổi nhân vật)"
            : "Mở trong Video Studio";
      }
    } else if (report.targetType === "ShadowingAttempt") {
      const liveS =
        report.shadowingContext ?? report.context?.shadowingContext ?? null;
      const shadowingSessionId = liveS?.sessionId || snap?.shadowingSessionId;
      const shadowingAttemptId = liveS?.attemptId || report.targetId;
      if (shadowingSessionId && shadowingAttemptId) {
        studioHref = `/curator/shadowing/${shadowingSessionId}?attemptId=${encodeURIComponent(
          shadowingAttemptId
        )}&returnTo=${encodeURIComponent(`/curator/reports/${rawReportId}`)}`;
        studioLabel = liveS?.hasCuratorReevaluation
          ? "Xem kết quả chấm lại Shadowing"
          : "Mở trang chấm lại Shadowing";
      }
    }

    const hasShadowingReevaluation = Boolean(
      report.shadowingContext?.hasCuratorReevaluation ||
        report.context?.shadowingContext?.hasCuratorReevaluation ||
        report.shadowingContext?.curatorAssessment ||
        report.context?.shadowingContext?.curatorAssessment
    );

    const isQuestionArchived =
      report.targetType === "BankQuestion" &&
      (liveQ?.isActive === false || (!liveQ && Boolean(snap)));

    let dismissBlockedReason: string | null = null;
    if (report.targetType === "ShadowingAttempt" && hasShadowingReevaluation) {
      dismissBlockedReason =
        "Lượt đọc này đã có kết quả thẩm định lại (CuratorReevaluation) nên không thể bác bỏ báo cáo. Vui lòng chọn Xác nhận đã đánh giá lại & Hoàn tất.";
    } else if (report.targetType === "BankQuestion" && isQuestionArchived) {
      dismissBlockedReason =
        "Câu hỏi này đã bị gỡ / lưu trữ khỏi ngân hàng đề nên không thể bác bỏ báo cáo. Vui lòng chọn Tiếp thu & Đã sửa lỗi.";
    } else if (report.targetType === "BankQuestion" && hasQuestionDiff) {
      dismissBlockedReason =
        "Nội dung câu hỏi đã được chỉnh sửa so với lúc báo cáo nên không thể bác bỏ. Vui lòng chọn Tiếp thu & Đã sửa lỗi.";
    } else if (
      report.targetType === "TranscriptSegment" &&
      report.category === "WrongSpeaker" &&
      speakerChanged
    ) {
      dismissBlockedReason =
        "Nhân vật của câu thoại này đã được chỉnh sửa so với lúc báo cáo nên không thể bác bỏ. Vui lòng chọn Tiếp thu & Đã sửa lỗi.";
    } else if (report.targetType === "TranscriptSegment" && isVideoTargetRemoved) {
      dismissBlockedReason =
        "Câu thoại này đã bị xóa khỏi video so với lúc báo cáo nên không thể bác bỏ. Vui lòng chọn Tiếp thu & Đã sửa lỗi.";
    } else if (
      report.targetType === "TranscriptSegment" &&
      report.category === "Oov" &&
      oovVocabChanged
    ) {
      dismissBlockedReason =
        "Từ vựng OOV cho câu thoại này đã được bổ sung nên không thể bác bỏ báo cáo. Vui lòng chọn Tiếp thu & Đã sửa lỗi.";
    } else if (report.targetType === "TranscriptSegment" && hasVideoDiff) {
      dismissBlockedReason =
        "Nội dung câu thoại / phụ đề đã được chỉnh sửa so với lúc báo cáo nên không thể bác bỏ. Vui lòng chọn Tiếp thu & Đã sửa lỗi.";
    } else if (report.targetType === "LearningUnit" && isVideoTargetRemoved) {
      dismissBlockedReason =
        "Đơn vị từ vựng này đã bị gỡ khỏi câu thoại so với lúc báo cáo nên không thể bác bỏ. Vui lòng chọn Tiếp thu & Đã sửa lỗi.";
    } else if (report.targetType === "LearningUnit" && hasVideoDiff) {
      dismissBlockedReason =
        "Đơn vị từ vựng / câu thoại đã được chỉnh sửa so với lúc báo cáo nên không thể bác bỏ. Vui lòng chọn Tiếp thu & Đã sửa lỗi.";
    }

    return {
      rawReportId,
      hasQuestionDiff,
      hasQuestionContentDiff,
      hasVideoDiff,
      isVideoTargetRemoved,
      hasShadowingReevaluation,
      isQuestionArchived,
      dismissBlockedReason,
      studioHref,
      studioLabel,
    };
  }, [report, reportId]);

  // Nút 1: Tiếp nhận xử lý (Pending -> InReview)
  const handleClaimInReview = async () => {
    if (!report) return;
    const targetReportId = report.id || report.reportId || reportId;
    setIsActionLoading(true);
    try {
      await curationApi.markInReview(targetReportId);
      toast.success("Đã tiếp nhận báo cáo vào danh sách đang thẩm định!");
      await fetchReportDetail();
      window.dispatchEvent(new Event("rakushu:curator-reports-updated"));
    } catch (err: unknown) {
      toast.error(
        getApiErrorMessage(err) || "Không thể tiếp nhận báo cáo lúc này."
      );
    } finally {
      setIsActionLoading(false);
    }
  };

  // Nút 2: Tiếp thu & Đã khắc phục (InReview -> Resolved)
  const handleResolve = async () => {
    if (!report) return;
    if (!curatorNotes.trim()) {
      setNoteError("Vui lòng nhập ghi chú giải trình trước khi tiếp thu báo cáo.");
      toast.error("Vui lòng nhập ghi chú giải trình gửi học viên trước khi hoàn tất.");
      return;
    }
    setNoteError(null);
    const targetReportId = report.id || report.reportId || reportId;
    setIsActionLoading(true);
    try {
      await curationApi.resolveReport(targetReportId, curatorNotes.trim());
      toast.success("Đã tiếp thu và khắc phục thành công nội dung báo cáo!");
      window.dispatchEvent(new Event("rakushu:curator-reports-updated"));
      setReport((prev) =>
        prev
          ? {
              ...prev,
              status: "Resolved",
              curatorNotes: curatorNotes.trim(),
              resolvedAt: new Date().toISOString(),
            }
          : prev
      );
      setTimeout(() => {
        router.push("/curator/reports?accepted=true");
      }, 800);
    } catch (err: unknown) {
      toast.error(
        getApiErrorMessage(err) || "Không thể giải quyết báo cáo lúc này."
      );
    } finally {
      setIsActionLoading(false);
    }
  };

  // Nút 3: Bác bỏ báo cáo (InReview -> Dismissed)
  const handleConfirmReject = async () => {
    if (!report) return;
    if (derivedMeta?.dismissBlockedReason) {
      toast.error(derivedMeta.dismissBlockedReason);
      setIsRejectConfirming(false);
      return;
    }
    if (!curatorNotes.trim()) {
      setNoteError("Vui lòng nhập lý do bác bỏ trước khi đóng vé báo cáo.");
      toast.error("Vui lòng nhập lý do bác bỏ báo cáo này.");
      setIsRejectConfirming(false);
      return;
    }
    setNoteError(null);
    const targetReportId = report.id || report.reportId || reportId;
    setIsActionLoading(true);
    try {
      await curationApi.dismissReport(targetReportId, curatorNotes.trim());
      toast.success("Đã bác bỏ báo cáo và đóng vé.");
      window.dispatchEvent(new Event("rakushu:curator-reports-updated"));
      setReport((prev) =>
        prev
          ? {
              ...prev,
              status: "Dismissed",
              curatorNotes: curatorNotes.trim(),
              resolvedAt: new Date().toISOString(),
            }
          : prev
      );
      setIsRejectConfirming(false);
      setTimeout(() => {
        router.push("/curator/reports?rejected=true");
      }, 800);
    } catch (err: unknown) {
      toast.error(
        getApiErrorMessage(err) || "Không thể bác bỏ báo cáo lúc này."
      );
      const status = (err as { response?: { status?: number } })?.response
        ?.status;
      if (status === 409) {
        setIsRejectConfirming(false);
        void fetchReportDetail();
      }
    } finally {
      setIsActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="w-full space-y-4 pb-12 animate-pulse">
        <div className="h-4 w-56 rounded bg-slate-200 dark:bg-slate-800" />
        <div className="h-24 w-full rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 space-y-5">
            <div className="h-80 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800" />
            <div className="h-48 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800" />
          </div>
          <div className="lg:col-span-4 space-y-4">
            <div className="h-56 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800" />
            <div className="h-52 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !report || !derivedMeta) {
    return (
      <div className="w-full py-16 text-center space-y-4 bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200 dark:border-slate-800">
        <div className="w-12 h-12 rounded-full bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <h2 className="text-base font-bold text-slate-800 dark:text-slate-200">
          {error || "Không tìm thấy vé báo cáo"}
        </h2>
        <Link
          href="/curator/reports"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5B8267] text-white text-xs font-bold hover:bg-[#4a6b54] transition-all cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Quay lại danh sách</span>
        </Link>
      </div>
    );
  }

  const {
    rawReportId,
    hasQuestionDiff,
    hasQuestionContentDiff,
    hasVideoDiff,
    isVideoTargetRemoved,
    hasShadowingReevaluation,
    isQuestionArchived,
    dismissBlockedReason,
    studioHref,
    studioLabel,
  } = derivedMeta;

  const ticketCode = rawReportId
    ? `#REP-${rawReportId.substring(0, 8).toUpperCase()}`
    : "#REP-UNKNOWN";
  const targetInfo = formatTargetType(report.targetType);
  const TargetIcon = targetInfo.icon;
  const categoryLabel = formatCategoryVietnamese(report.category);
  const isReportClosed =
    report.status === "Resolved" || report.status === "Dismissed";
  const feedbacks = report.feedbacks || [];

  return (
    <div className="w-full space-y-5 pb-12">
      {/* ── BREADCRUMB + EDITORIAL COMMAND MASTHEAD ── */}
      <header className="pb-4 border-b border-slate-200/90 dark:border-slate-800 space-y-3">
        <div className="flex items-center gap-3 flex-wrap">
          <Link
            href="/curator/reports"
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white dark:bg-[#151f28] border border-slate-200/90 dark:border-slate-800 hover:border-[#5B8267]/50 text-xs font-bold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#5B8267] dark:text-[#b5dec0]" />
            <span>Quay lại</span>
          </Link>

          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 overflow-x-auto whitespace-nowrap"
          >
            <Link
              href="/curator"
              className="flex items-center gap-1 hover:text-[#5B8267] dark:hover:text-[#b5dec0] transition-colors"
            >
              <Home className="w-3.5 h-3.5 shrink-0" />
              <span>Curator</span>
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <Link
              href="/curator/reports"
              className="hover:text-[#5B8267] dark:hover:text-[#b5dec0] transition-colors"
            >
              Báo cáo
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="font-mono font-semibold text-[#5B8267] dark:text-[#b5dec0]">
              {ticketCode}
            </span>
          </nav>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#5B8267]/12 dark:bg-[#5B8267]/25 text-[#3d654a] dark:text-[#b5dec0] border border-[#5B8267]/25 dark:border-[#7da78c]/45 font-mono text-xs font-bold">
              {ticketCode}
            </span>

            <CuratorReportStatusBadge status={report.status} size="md" />

            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white dark:bg-[#151f28] text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 text-xs font-semibold">
              <TargetIcon className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
              <span>{targetInfo.label}</span>
            </span>

            <span className="px-2.5 py-1 rounded-md bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200/80 dark:border-rose-900 text-xs font-semibold">
              {categoryLabel}
            </span>

            {(() => {
              const sourceBadge = formatVideoSourceBadge(
                report.videoSourceType ||
                  report.videoContext?.videoSourceType ||
                  report.reportedSnapshot?.videoSourceType
              );
              if (!sourceBadge) return null;
              return (
                <span
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold ${sourceBadge.className}`}
                >
                  {sourceBadge.label}
                </span>
              );
            })()}

            {(hasQuestionDiff || hasVideoDiff) && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-200/80 dark:border-amber-800 text-xs font-semibold">
                <GitCompare className="w-3.5 h-3.5" />
                <span>Đã có chỉnh sửa</span>
              </span>
            )}

            {isQuestionArchived && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 border border-rose-200/80 dark:border-rose-800 text-xs font-semibold">
                <Archive className="w-3.5 h-3.5" />
                <span>Đã gỡ khỏi ngân hàng đề</span>
              </span>
            )}

            {isVideoTargetRemoved && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 border border-rose-200/80 dark:border-rose-800 text-xs font-semibold">
                <Archive className="w-3.5 h-3.5" />
                <span>
                  {report.targetType === "LearningUnit"
                    ? "Đã gỡ khỏi câu thoại"
                    : "Đã xóa khỏi video"}
                </span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5 flex-wrap shrink-0">
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-[#151f28] border border-slate-200/90 dark:border-slate-800 text-xs font-semibold text-[#2D3436] dark:text-slate-200">
              <Users className="w-3.5 h-3.5 text-[#5B8267] dark:text-[#b5dec0]" />
              <span>{feedbacks.length || report.reportCount} lượt phản hồi</span>
            </div>

            {!isReportClosed && studioHref && (
              report.status === "InReview" ? (
                <Link
                  href={studioHref}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-[#5B8267] hover:bg-[#4a6b54] text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>{studioLabel}</span>
                </Link>
              ) : (
                <button
                  type="button"
                  disabled
                  title="Vui lòng Tiếp nhận thẩm định trước khi mở chỉnh sửa"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-[#18232e] text-slate-400 dark:text-slate-500 border border-slate-200 dark:border-slate-700/80 text-xs font-semibold opacity-65 cursor-not-allowed"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>{studioLabel}</span>
                </button>
              )
            )}
          </div>
        </div>
      </header>

      {/* ── BỐ CỤC 2 CỘT FULL-WIDTH: TRÁI (8/12) - PHẢI (4/12) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-8 space-y-5">
          {report.targetType === "BankQuestion" &&
            (report.questionContext || report.reportedSnapshot) && (
              <ReportQuestionContext
                report={report}
                isReportClosed={isReportClosed}
                questionViewMode={questionViewMode}
                onViewModeChange={setQuestionViewMode}
                hasSnapshotDiff={hasQuestionContentDiff}
              />
            )}

          {(report.targetType === "LearningUnit" ||
            report.targetType === "TranscriptSegment") &&
            (report.videoContext || report.reportedSnapshot) && (
              <ReportVideoContext
                report={report}
                videoViewMode={videoViewMode}
                onViewModeChange={setVideoViewMode}
                hasVideoDiff={hasVideoDiff}
              />
            )}

          {report.targetType === "ShadowingAttempt" &&
            (report.shadowingContext ||
              report.context?.shadowingContext ||
              report.reportedSnapshot) && (
              <ReportShadowingContext report={report} />
            )}

          {!report.questionContext &&
            !report.videoContext &&
            !report.shadowingContext &&
            !report.context?.shadowingContext &&
            !report.reportedSnapshot && (
              <div className="bg-white dark:bg-[#151f28] border border-slate-200/90 dark:border-slate-800 rounded-2xl p-6 text-center space-y-2 text-xs text-slate-500 dark:text-slate-400">
                <AlertTriangle className="w-6 h-6 text-amber-500 mx-auto" />
                <p className="font-semibold text-[#2D3436] dark:text-slate-200">
                  Không tìm thấy dữ liệu ngữ cảnh trực tiếp cho mục tiêu này.
                </p>
                <p>Vui lòng kiểm tra lại dữ liệu liên kết của báo cáo.</p>
              </div>
            )}

          {/* ── KHỐI FEEDBACK CHI TIẾT TỪ HỌC VIÊN ── */}
          <div className="bg-white dark:bg-[#151f28] border border-slate-200/90 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-3.5 shadow-xs">
            <div className="flex items-center justify-between gap-2 flex-wrap pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-[#5B8267] dark:text-[#b5dec0]" />
                <h2 className="text-sm font-bold text-[#2D3436] dark:text-slate-100">
                  Phản hồi từ học viên ({feedbacks.length} lượt)
                </h2>
              </div>
            </div>

            {feedbacks.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 italic py-2">
                Chưa có phản hồi chi tiết kèm theo.
              </p>
            ) : (
              <div
                className={`grid gap-3 ${
                  feedbacks.length > 1
                    ? "grid-cols-1 md:grid-cols-2"
                    : "grid-cols-1"
                }`}
              >
                {feedbacks.map((fb, idx) => (
                  <div
                    key={fb.id || fb.userId || `fb-${idx}`}
                    className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#18232e] border border-slate-200/80 dark:border-slate-700/80 border-l-2 border-l-[#5B8267]/65 space-y-2 text-xs flex flex-col justify-between"
                  >
                    <div className="flex items-center justify-between gap-2 text-slate-500 dark:text-slate-400">
                      <span className="font-bold text-[#2D3436] dark:text-slate-200 truncate">
                        {fb.userName || `Học viên #${idx + 1}`}
                      </span>
                      <span className="font-mono text-[11px] whitespace-nowrap shrink-0">
                        {formatDateTimeVi(fb.createdAt)}
                      </span>
                    </div>
                    <p className="text-slate-700 dark:text-slate-300 leading-relaxed font-medium">
                      {fb.learnerFeedback ||
                        "Học viên không để lại lời bình bổ sung."}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <ReportActionSidebar
          report={report}
          ticketCode={ticketCode}
          targetLabel={targetInfo.label}
          categoryLabel={categoryLabel}
          curatorNotes={curatorNotes}
          onCuratorNotesChange={setCuratorNotes}
          noteError={noteError}
          onClearNoteError={() => setNoteError(null)}
          isActionLoading={isActionLoading}
          isRejectConfirming={isRejectConfirming}
          onSetRejectConfirming={setIsRejectConfirming}
          onClaimInReview={handleClaimInReview}
          onResolve={handleResolve}
          onConfirmReject={handleConfirmReject}
          resolveBlockedReason={
            report.targetType === "ShadowingAttempt" && !hasShadowingReevaluation
              ? "Cần gửi đánh giá lại (CuratorReevaluation) trên Trang chấm lại Shadowing trước khi hoàn tất vé này. Nếu từ chối yêu cầu, hãy chọn Bác bỏ báo cáo."
              : null
          }
          dismissBlockedReason={dismissBlockedReason}
          onRejectInitialClick={() => {
            if (dismissBlockedReason) {
              toast.error(dismissBlockedReason);
              return;
            }
            if (!curatorNotes.trim()) {
              setNoteError(
                "Vui lòng nhập lý do bác bỏ trước khi đóng vé báo cáo."
              );
              toast.error("Vui lòng nhập lý do bác bỏ báo cáo này.");
              return;
            }
            setNoteError(null);
            setIsRejectConfirming(true);
          }}
        />
      </div>
    </div>
  );
}
