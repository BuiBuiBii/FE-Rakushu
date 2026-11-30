"use client";

import React from "react";
import Link from "next/link";
import {
  Archive,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  ExternalLink,
  GitCompare,
  Inbox,
  Lock,
  MessageSquare,
  Mic,
  ShieldCheck,
  User,
  UserCheck,
  Video,
  XCircle,
} from "lucide-react";
import { CuratorReportDetailDto } from "@/types/curation";
import { CuratorReportStatusBadge } from "@/components/curator/curator-report-status-badge";
import { stripHtmlToPlainText } from "@/lib/html-utils";
import {
  formatCategoryVietnamese,
  formatDateTimeVi,
  formatSecondsPrecise,
  formatSpeakerDisplay,
  formatTargetType,
  formatVideoSourceBadge,
  hasAnySpeakerMetadata,
  haveSpeakersChanged,
  parseCuratorAnswerOptions,
  renderHighlightedSentence,
} from "@/lib/curation-helpers";

interface CuratorReportPreviewPaneProps {
  detail: CuratorReportDetailDto | null;
  selectedId: string | null;
  isLoading: boolean;
  error: string | null;
  isClaiming: boolean;
  onClaimInReview: (reportId: string) => void;
  onRetryDetail: () => void;
}

export function CuratorReportPreviewPane({
  detail,
  selectedId,
  isLoading,
  error,
  isClaiming,
  onClaimInReview,
  onRetryDetail,
}: CuratorReportPreviewPaneProps) {
  if (!selectedId) {
    return (
      <div className="bg-white dark:bg-[#151f28] border border-slate-200/90 dark:border-slate-800 rounded-2xl p-10 text-center space-y-3 shadow-xs">
        <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-[#18232e] text-slate-400 flex items-center justify-center mx-auto">
          <Inbox className="w-6 h-6" />
        </div>
        <div className="space-y-1">
          <h3 className="text-sm font-bold text-[#2D3436] dark:text-slate-200">
            Chọn một báo cáo ở hàng đợi để xem nhanh
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto leading-relaxed">
            Ngữ cảnh câu hỏi hoặc lời thoại video, góp ý từ học viên và tác vụ thẩm định sẽ hiển thị tại đây.
          </p>
        </div>
      </div>
    );
  }

  if (isLoading && !detail) {
    return (
      <div className="bg-white dark:bg-[#151f28] border border-slate-200/90 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4 animate-pulse">
        <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <div className="h-6 w-28 rounded-full bg-slate-200 dark:bg-slate-700" />
            <div className="h-6 w-24 rounded-full bg-slate-200 dark:bg-slate-700" />
          </div>
          <div className="h-8 w-40 rounded-xl bg-slate-200 dark:bg-slate-700" />
        </div>
        <div className="h-40 rounded-xl bg-slate-100 dark:bg-[#18232e]" />
        <div className="h-28 rounded-xl bg-slate-100 dark:bg-[#18232e]" />
      </div>
    );
  }

  if (error && !detail) {
    return (
      <div className="bg-white dark:bg-[#151f28] border border-rose-200 dark:border-rose-900/60 rounded-2xl p-8 text-center space-y-3 shadow-xs">
        <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">
          {error}
        </p>
        <div className="flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={onRetryDetail}
            className="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#18232e] text-xs font-semibold text-[#5B8267] dark:text-[#b5dec0] cursor-pointer"
          >
            Tải lại
          </button>
          <Link
            href={`/curator/reports/${selectedId}`}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#5B8267] hover:bg-[#4a6b54] text-white text-xs font-bold"
          >
            <span>Mở trang thẩm định</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    );
  }

  if (!detail) return null;

  const reportId = detail.id || detail.reportId || selectedId;
  const ticketCode = `#REP-${reportId.substring(0, 8).toUpperCase()}`;
  const targetInfo = formatTargetType(detail.targetType);
  const TargetIcon = targetInfo.icon;
  const categoryLabel = formatCategoryVietnamese(detail.category);
  const isClosed = detail.status === "Resolved" || detail.status === "Dismissed";
  const feedbacks = detail.feedbacks || [];

  const liveQ = detail.questionContext;
  const liveV = detail.videoContext;
  const snap = detail.reportedSnapshot;

  const liveAnswers = parseCuratorAnswerOptions(liveQ?.answers);
  const snapAnswers = parseCuratorAnswerOptions(snap?.answers);
  const liveExp = stripHtmlToPlainText(liveQ?.explanation);
  const snapExp = stripHtmlToPlainText(snap?.explanation);

  const hasQuestionSnap = Boolean(
    snap && (snap.questionTitle || snapAnswers.length > 0 || snapExp)
  );
  const hasQuestionDiff =
    detail.status !== "Pending" &&
    detail.targetType === "BankQuestion" &&
    Boolean(liveQ) &&
    hasQuestionSnap &&
    ((liveQ?.question || "").trim() !== (snap?.questionTitle || "").trim() ||
      JSON.stringify(liveAnswers) !== JSON.stringify(snapAnswers) ||
      (liveQ?.correctAnswer || "").trim().toLowerCase() !==
        (snap?.correctAnswer || "").trim().toLowerCase() ||
      liveExp.trim() !== snapExp.trim());

  const isQuestionArchived =
    detail.targetType === "BankQuestion" &&
    (liveQ?.isActive === false || (!liveQ && hasQuestionSnap));

  const returnToListUrl = encodeURIComponent(`/curator/reports?reportId=${reportId}`);
  const liveStart = liveV?.startTimeSeconds ?? liveV?.videoTimestamp ?? 0;

  let studioHref: string | null = null;
  let studioLabel = "Mở trình chỉnh sửa";

  if (detail.targetType === "BankQuestion" && liveQ?.id) {
    studioHref = `/curator/question-bank/${liveQ.id}?returnTo=${returnToListUrl}`;
    studioLabel =
      liveQ.isActive === false
        ? "Xem bản lưu trữ (chỉ đọc)"
        : "Mở trong Question Bank";
  } else if (
    detail.targetType === "LearningUnit" ||
    detail.targetType === "TranscriptSegment"
  ) {
    const videoId = liveV?.videoId || snap?.videoId;
    if (videoId) {
      const segParam =
        detail.targetType === "TranscriptSegment" && detail.targetId
          ? `&segmentId=${encodeURIComponent(detail.targetId)}`
          : "";
      const stepParam =
        detail.category === "WrongSpeaker" ? "&step=speaker" : "";
      studioHref = `/curator/videos/${videoId}?t=${encodeURIComponent(
        String(Math.max(0, Number(liveStart.toFixed(2))))
      )}${segParam}${stepParam}&returnTo=${returnToListUrl}`;
      studioLabel =
        detail.category === "WrongSpeaker"
          ? "Mở Video Studio (Đổi nhân vật)"
          : "Mở trong Video Studio";
    }
  } else if (detail.targetType === "ShadowingAttempt") {
    const liveS =
      detail.shadowingContext ?? detail.context?.shadowingContext ?? null;
    const shadowingSessionId = liveS?.sessionId || snap?.shadowingSessionId;
    const shadowingAttemptId = liveS?.attemptId || detail.targetId;
    if (shadowingSessionId && shadowingAttemptId) {
      studioHref = `/curator/shadowing/${shadowingSessionId}?attemptId=${encodeURIComponent(
        shadowingAttemptId
      )}&returnTo=${returnToListUrl}`;
      studioLabel = liveS?.hasCuratorReevaluation
        ? "Xem kết quả chấm lại Shadowing"
        : "Mở trang chấm lại Shadowing";
    }
  }

  return (
    <div
      className={`bg-white dark:bg-[#151f28] border border-slate-200/90 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xs space-y-5 transition-opacity ${
        isLoading ? "opacity-75" : "opacity-100"
      }`}
    >
      {/* Header Preview + CTA điều hướng nhanh (xếp 2 tầng gọn để không ép badge) */}
      <div className="space-y-3 pb-4 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-start justify-between gap-2.5 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap min-w-0">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#5B8267]/12 dark:bg-[#5B8267]/25 text-[#3d654a] dark:text-[#b5dec0] border border-[#5B8267]/25 dark:border-[#7da78c]/45 font-mono text-xs font-bold whitespace-nowrap shrink-0">
              {ticketCode}
            </span>

            <CuratorReportStatusBadge status={detail.status} size="md" />

            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 text-xs font-semibold whitespace-nowrap shrink-0">
              <TargetIcon className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
              <span>{targetInfo.label}</span>
            </span>

            <span className="px-2.5 py-1 rounded-md bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200/80 dark:border-rose-900 text-xs font-semibold whitespace-nowrap shrink-0">
              {categoryLabel}
            </span>

            {(() => {
              const sourceBadge = formatVideoSourceBadge(
                detail.videoSourceType ||
                  detail.videoContext?.videoSourceType ||
                  detail.reportedSnapshot?.videoSourceType
              );
              if (!sourceBadge) return null;
              return (
                <span
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 ${sourceBadge.className}`}
                >
                  {sourceBadge.label}
                </span>
              );
            })()}

            {hasQuestionDiff && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-200/80 dark:border-amber-800 text-xs font-semibold whitespace-nowrap shrink-0">
                <GitCompare className="w-3.5 h-3.5 shrink-0" />
                <span>Đã có chỉnh sửa</span>
              </span>
            )}

            {isQuestionArchived && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 border border-rose-200/80 dark:border-rose-800 text-xs font-semibold whitespace-nowrap shrink-0">
                <Archive className="w-3.5 h-3.5 shrink-0" />
                <span>Đã gỡ khỏi ngân hàng đề</span>
              </span>
            )}
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400 font-mono whitespace-nowrap pt-0.5">
            Kích hoạt: {formatDateTimeVi(detail.createdAt)}
            {detail.resolvedAt ? ` • Hoàn tất: ${formatDateTimeVi(detail.resolvedAt)}` : ""}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap pt-1">
          {detail.status === "Pending" && (
            <button
              type="button"
              onClick={() => onClaimInReview(reportId)}
              disabled={isClaiming}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#5B8267] hover:bg-[#4a6b54] text-white text-xs font-bold shadow-xs transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>{isClaiming ? "Đang tiếp nhận..." : "Tiếp nhận thẩm định"}</span>
            </button>
          )}

          {!isClosed && studioHref && (
            detail.status === "InReview" ? (
              <Link
                href={studioHref}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#5B8267]/35 dark:border-[#7da78c]/45 bg-[#5B8267]/10 dark:bg-[#5B8267]/25 hover:bg-[#5B8267]/15 dark:hover:bg-[#5B8267]/35 text-[#3d654a] dark:text-[#b5dec0] text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
              >
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                <span>{studioLabel}</span>
              </Link>
            ) : (
              <button
                type="button"
                disabled
                title="Vui lòng Tiếp nhận thẩm định trước khi mở chỉnh sửa"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-[#18232e] text-slate-400 dark:text-slate-500 border border-slate-200 dark:border-slate-700/80 text-xs font-semibold opacity-65 cursor-not-allowed whitespace-nowrap"
              >
                <Lock className="w-3.5 h-3.5 shrink-0" />
                <span>{studioLabel}</span>
              </button>
            )
          )}

          <Link
            href={`/curator/reports/${reportId}`}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ml-auto ${
              detail.status === "InReview"
                ? "bg-[#5B8267] hover:bg-[#4a6b54] text-white shadow-xs"
                : "border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#18232e] text-[#2D3436] dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            <span>{isClosed ? "Xem chi tiết" : "Mở trang thẩm định"}</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" />
          </Link>
        </div>
      </div>

      {/* Ngữ cảnh học liệu xem nhanh */}
      {detail.targetType === "BankQuestion" ? (
        <PreviewQuestionBlock detail={detail} />
      ) : detail.targetType === "ShadowingAttempt" ? (
        <PreviewShadowingBlock detail={detail} />
      ) : (
        <PreviewVideoBlock detail={detail} />
      )}

      {/* Danh sách góp ý học viên */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
            <MessageSquare className="w-3.5 h-3.5 text-[#5B8267] dark:text-[#b5dec0]" />
            <span>Phản hồi từ học viên ({feedbacks.length} lượt)</span>
          </h3>
        </div>

        {feedbacks.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400 italic">
            Chưa có phản hồi chi tiết kèm theo.
          </p>
        ) : (
          <div
            className={`grid gap-2.5 ${
              feedbacks.length > 1 ? "grid-cols-1 md:grid-cols-2" : "grid-cols-1"
            }`}
          >
            {feedbacks.map((fb, idx) => (
              <div
                key={fb.id || fb.userId || `preview-fb-${idx}`}
                className="p-3 rounded-xl bg-slate-50 dark:bg-[#18232e] border border-slate-200/80 dark:border-slate-700/80 space-y-1.5 text-xs flex flex-col justify-between"
              >
                <div className="flex items-center justify-between gap-2 text-slate-500 dark:text-slate-400">
                  <span className="font-bold text-[#2D3436] dark:text-slate-200 truncate">
                    {fb.userName || `Học viên #${idx + 1}`}
                  </span>
                  <span className="font-mono text-[11px] shrink-0">
                    {formatDateTimeVi(fb.createdAt)}
                  </span>
                </div>
                <p className="text-slate-700 dark:text-slate-300 leading-relaxed font-medium">
                  {fb.learnerFeedback || "Học viên không để lại lời bình bổ sung."}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Ghi chú giải trình Curator (nếu có) */}
      {detail.curatorNotes && (
        <div
          className={`p-3.5 rounded-xl border text-xs space-y-1 ${
            detail.status === "Resolved"
              ? "bg-[#5B8267]/8 dark:bg-[#5B8267]/15 border-[#5B8267]/25 dark:border-[#5B8267]/40 text-[#2D3436] dark:text-slate-100"
              : detail.status === "Dismissed"
              ? "bg-rose-50/70 dark:bg-rose-950/25 border-rose-200 dark:border-rose-900/60 text-rose-950 dark:text-rose-100"
              : "bg-slate-50 dark:bg-[#18232e] border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
          }`}
        >
          <div className="flex items-center gap-1.5 font-bold">
            {detail.status === "Resolved" ? (
              <CheckCircle2 className="w-4 h-4 text-[#5B8267] dark:text-[#b5dec0]" />
            ) : detail.status === "Dismissed" ? (
              <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
            ) : (
              <Clock className="w-4 h-4 text-[#5B8267] dark:text-[#b5dec0]" />
            )}
            <span>
              {detail.status === "Dismissed"
                ? "Lý do bác bỏ:"
                : "Ghi chú giải trình của Giám tuyển:"}
            </span>
          </div>
          <p className="whitespace-pre-line leading-relaxed pl-5.5">
            {detail.curatorNotes}
          </p>
        </div>
      )}
    </div>
  );
}

function PreviewQuestionBlock({ detail }: { detail: CuratorReportDetailDto }) {
  const liveQ = detail.questionContext;
  const snap = detail.reportedSnapshot;

  const question = liveQ?.question || snap?.questionTitle || "";
  const typeCode = liveQ?.questionTypeCode || snap?.questionTypeCode || "SINGLE_CHOICE";
  const answers = parseCuratorAnswerOptions(
    liveQ?.answers?.length ? liveQ.answers : snap?.answers
  );
  const correctAnswer = liveQ?.correctAnswer || snap?.correctAnswer || "";
  const explanation = stripHtmlToPlainText(liveQ?.explanation || snap?.explanation);
  const expr = liveQ?.expression || snap?.expression || "";
  const reading = liveQ?.reading || snap?.reading || "";
  const meaning = liveQ?.meaning || snap?.meaning || "";

  if (!question && answers.length === 0) return null;

  return (
    <div className="space-y-3">
      {(expr || meaning) && (
        <div className="p-3 rounded-xl bg-[#5B8267]/8 dark:bg-[#5B8267]/15 border border-[#5B8267]/25 dark:border-[#5B8267]/35 flex items-center justify-between gap-2 flex-wrap text-xs">
          <div className="flex items-center gap-2 flex-wrap">
            <BookOpen className="w-4 h-4 text-[#5B8267] dark:text-[#b5dec0] shrink-0" />
            <span className="font-bold text-[#5B8267] dark:text-[#b5dec0]">
              Từ vựng mục tiêu:
            </span>
            {expr && (
              <span className="font-japanese font-bold text-[#2D3436] dark:text-white px-2 py-0.5 rounded-lg bg-white dark:bg-[#151f28] border border-[#5B8267]/25">
                {expr}
              </span>
            )}
            {reading && (
              <span className="font-japanese text-slate-600 dark:text-slate-300">
                ({reading})
              </span>
            )}
          </div>
          {meaning && (
            <span className="text-slate-700 dark:text-slate-200 font-medium">
              {meaning}
            </span>
          )}
        </div>
      )}

      <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#18232e] border border-slate-200/80 dark:border-slate-700/80 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Câu hỏi kiểm tra
          </span>
          <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-[#5B8267]/12 dark:bg-[#5B8267]/25 text-[#3d654a] dark:text-[#b5dec0] border border-[#5B8267]/20 dark:border-[#7da78c]/45">
            {typeCode}
          </span>
        </div>

        {question && (
          <p className="font-japanese text-sm sm:text-base font-bold text-[#2D3436] dark:text-slate-100 leading-relaxed">
            {question}
          </p>
        )}

        {answers.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {answers.map(({ ansId, ansText }, idx) => {
              const isCorrect =
                correctAnswer !== "" &&
                (ansId.trim().toLowerCase() === correctAnswer.trim().toLowerCase() ||
                  ansText.trim().toLowerCase() === correctAnswer.trim().toLowerCase());
              return (
                <div
                  key={idx}
                  className={`p-2.5 rounded-lg border text-xs flex items-center justify-between gap-2 ${
                    isCorrect
                      ? "bg-[#5B8267]/10 dark:bg-[#5B8267]/20 border-[#5B8267] text-[#2c4734] dark:text-[#a3c4ad] font-bold"
                      : "bg-white dark:bg-[#151f28] border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-200"
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`w-5 h-5 rounded flex items-center justify-center font-mono font-bold text-[10px] shrink-0 ${
                        isCorrect
                          ? "bg-[#5B8267] text-white"
                          : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                      }`}
                    >
                      {ansId}
                    </span>
                    <span className="font-japanese break-words">{ansText}</span>
                  </div>
                  {isCorrect && (
                    <span className="text-[10px] font-bold text-[#5B8267] dark:text-[#b5dec0] shrink-0">
                      Đáp án
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {explanation && (
          <div className="pt-2 border-t border-slate-200/80 dark:border-slate-700/70 text-xs space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
              Giải thích
            </span>
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
              {explanation}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function PreviewVideoBlock({ detail }: { detail: CuratorReportDetailDto }) {
  const liveV = detail.videoContext;
  const snap = detail.reportedSnapshot;

  const videoTitle = liveV?.videoTitle || snap?.videoTitle || "Video bài học";
  const start = liveV?.startTimeSeconds ?? liveV?.videoTimestamp ?? snap?.startTimeSeconds ?? 0;
  const end = liveV?.endTimeSeconds ?? snap?.endTimeSeconds ?? start + 5;
  const jp = liveV?.originalSubtitleJp || snap?.originalSentenceJp || "";
  const vn = liveV?.originalSubtitleVn || snap?.subtitleVn || "";
  const expr = liveV?.expression || liveV?.targetToken || snap?.expression || snap?.targetToken || "";
  const targetToken = liveV?.targetToken || snap?.targetToken || expr;
  const reading = liveV?.reading || snap?.reading || "";
  const meaning = liveV?.meaning || snap?.meaning || "";
  const startIdx = liveV ? liveV.startTokenIndex : snap?.startTokenIndex;
  const endIdx = liveV ? liveV.endTokenIndex : snap?.endTokenIndex;

  const isOov = detail.category === "Oov";
  const oovStartIdx = detail.startCharIndex ?? snap?.startCharIndex ?? startIdx;
  const oovEndIdx = detail.endCharIndex ?? snap?.endCharIndex ?? endIdx;
  const oovText =
    detail.selectedOovText ||
    snap?.selectedOovText ||
    (jp &&
    typeof oovStartIdx === "number" &&
    typeof oovEndIdx === "number" &&
    oovStartIdx >= 0 &&
    oovEndIdx > oovStartIdx &&
    oovEndIdx <= jp.length
      ? jp.slice(oovStartIdx, oovEndIdx)
      : targetToken);

  const showHighlight =
    detail.targetType === "LearningUnit" ||
    detail.category === "IncorrectMatching" ||
    isOov;

  const effectiveToken = isOov ? oovText : targetToken;
  const effectiveStartIdx = isOov ? oovStartIdx : startIdx;
  const effectiveEndIdx = isOov ? oovEndIdx : endIdx;

  return (
    <div className="space-y-3">
      <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#18232e] border border-slate-200/80 dark:border-slate-700/80 space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap pb-2.5 border-b border-slate-200/80 dark:border-slate-700/70">
          <div className="flex items-center gap-2 text-xs font-bold text-[#2D3436] dark:text-slate-100 min-w-0">
            <Video className="w-4 h-4 text-[#5B8267] dark:text-[#b5dec0] shrink-0" />
            <span className="truncate">{videoTitle}</span>
          </div>
          <div className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold px-2.5 py-0.5 rounded-lg bg-[#5B8267]/12 dark:bg-[#5B8267]/25 text-[#3d654a] dark:text-[#b5dec0] border border-[#5B8267]/20 dark:border-[#7da78c]/45 shrink-0">
            <Clock className="w-3 h-3" />
            <span>
              {formatSecondsPrecise(start)} → {formatSecondsPrecise(end)}
            </span>
          </div>
        </div>

        {jp && (
          <div className="space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
              Lời thoại tiếng Nhật
            </span>
            <p className="font-japanese text-sm sm:text-base font-bold text-[#2D3436] dark:text-slate-100 leading-relaxed">
              {showHighlight
                ? renderHighlightedSentence(
                    jp,
                    effectiveToken,
                    effectiveStartIdx,
                    effectiveEndIdx
                  )
                : jp}
            </p>
          </div>
        )}

        {(detail.category === "WrongSpeaker" ||
          hasAnySpeakerMetadata(liveV) ||
          hasAnySpeakerMetadata(snap)) &&
          (() => {
            const isWrongSpeaker = detail.category === "WrongSpeaker";
            const changed =
              detail.status !== "Pending" &&
              haveSpeakersChanged(snap, liveV, isWrongSpeaker);
            const snapUi = formatSpeakerDisplay(snap);
            const liveUi = formatSpeakerDisplay(liveV ?? snap);
            return (
              <div className="pt-2.5 border-t border-slate-200/80 dark:border-slate-700/70 flex items-center justify-between gap-2 flex-wrap text-xs">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Nhân vật được gán
                </span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {changed && (
                    <>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium line-through opacity-75 bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 border border-rose-200/80 dark:border-rose-800/60">
                        {snapUi.label}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#5B8267] dark:text-[#b5dec0] shrink-0" />
                    </>
                  )}
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11.5px] font-bold border ${
                      liveUi.isUnassigned
                        ? "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700"
                        : ""
                    }`}
                    style={
                      liveUi.isUnassigned
                        ? undefined
                        : {
                            backgroundColor: `${liveUi.themeColor}15`,
                            color: liveUi.themeColor,
                            borderColor: `${liveUi.themeColor}40`,
                          }
                    }
                  >
                    {liveUi.avatarUrl && !liveUi.isUnassigned ? (
                      <img
                        src={liveUi.avatarUrl}
                        alt={liveUi.label}
                        className="w-3.5 h-3.5 rounded-full object-cover shrink-0"
                      />
                    ) : (
                      <User className="w-3 h-3 shrink-0" />
                    )}
                    <span>{liveUi.label}</span>
                  </span>
                </div>
              </div>
            );
          })()}

        {vn && (
          <div className="pt-2.5 border-t border-slate-200/80 dark:border-slate-700/70 space-y-1 text-xs">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
              Bản dịch tiếng Việt
            </span>
            <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed font-medium">
              {vn}
            </p>
          </div>
        )}
      </div>

      {isOov && (oovText || (oovStartIdx != null && oovEndIdx != null)) && (
        <div className="p-3.5 rounded-xl bg-[#5B8267]/8 dark:bg-[#5B8267]/15 border border-[#5B8267]/25 dark:border-[#5B8267]/35 space-y-2 text-xs">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 flex-wrap">
              <BookOpen className="w-4 h-4 text-[#5B8267] dark:text-[#b5dec0] shrink-0" />
              <span className="font-bold text-[#5B8267] dark:text-[#b5dec0]">
                {liveV?.meaning || liveV?.expression
                  ? "Từ mới (OOV) đã bổ sung:"
                  : "Từ mới (OOV) khoanh vùng:"}
              </span>
              {(liveV?.expression || oovText) && (
                <span className="font-japanese text-sm font-bold text-[#2D3436] dark:text-white px-2.5 py-0.5 rounded-lg bg-white dark:bg-[#151f28] border border-[#5B8267]/25">
                  「{liveV?.expression || oovText}」
                </span>
              )}
              {liveV?.reading && (
                <span className="font-japanese text-slate-600 dark:text-slate-300">
                  ({liveV.reading})
                </span>
              )}
            </div>
            {oovStartIdx != null && oovEndIdx != null && (
              <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-md bg-white dark:bg-[#151f28] text-[#3d654a] dark:text-[#b5dec0] border border-[#5B8267]/25 dark:border-[#7da78c]/45">
                Index {oovStartIdx}–{oovEndIdx} ({Math.max(0, oovEndIdx - oovStartIdx)} ký tự)
              </span>
            )}
          </div>
          {liveV?.meaning && (
            <p className="text-slate-700 dark:text-slate-200 font-medium pl-6">
              Nghĩa: <strong className="text-[#2D3436] dark:text-white">{liveV.meaning}</strong>
            </p>
          )}
        </div>
      )}

      {!isOov && showHighlight && (expr || meaning) && (
        <div className="p-3.5 rounded-xl bg-[#5B8267]/8 dark:bg-[#5B8267]/15 border border-[#5B8267]/25 dark:border-[#5B8267]/35 flex items-center justify-between gap-2 flex-wrap text-xs">
          <div className="flex items-center gap-2 flex-wrap">
            <BookOpen className="w-4 h-4 text-[#5B8267] dark:text-[#b5dec0] shrink-0" />
            <span className="font-bold text-[#5B8267] dark:text-[#b5dec0]">
              Từ vựng mục tiêu:
            </span>
            {expr && (
              <span className="font-japanese text-sm font-bold text-[#2D3436] dark:text-white px-2.5 py-0.5 rounded-lg bg-white dark:bg-[#151f28] border border-[#5B8267]/25">
                {expr}
              </span>
            )}
            {reading && (
              <span className="font-japanese text-slate-600 dark:text-slate-300">
                ({reading})
              </span>
            )}
          </div>
          {meaning && (
            <span className="text-slate-700 dark:text-slate-200 font-medium">
              Nghĩa: <strong className="text-[#2D3436] dark:text-white">{meaning}</strong>
            </span>
          )}
        </div>
      )}
    </div>
  );
}

function PreviewShadowingBlock({
  detail,
}: {
  detail: CuratorReportDetailDto;
}) {
  const ctx =
    detail.shadowingContext ?? detail.context?.shadowingContext ?? null;
  const snap = detail.reportedSnapshot ?? null;

  const materialName =
    ctx?.materialName ||
    snap?.shadowingMaterialName ||
    snap?.videoTitle ||
    "Bài luyện Shadowing";
  const materialJapaneseName =
    ctx?.materialJapaneseName || snap?.shadowingMaterialJapaneseName || null;
  const roleName = ctx?.roleName || snap?.shadowingRoleName || null;
  const learnerName =
    ctx?.learnerName ||
    snap?.shadowingLearnerName ||
    detail.feedbacks?.[0]?.userName ||
    null;

  const hasCurator = Boolean(
    ctx?.hasCuratorReevaluation || ctx?.curatorAssessment
  );
  const aiScore =
    ctx?.automatedAssessment?.overallScore ?? snap?.shadowingOverallScore ?? null;
  const curatorScore = ctx?.curatorAssessment?.overallScore ?? null;

  return (
    <div className="rounded-xl bg-slate-50/80 dark:bg-[#18232e] border border-slate-200/80 dark:border-slate-700/80 p-4 space-y-3 text-xs">
      <div className="flex items-start justify-between gap-2 flex-wrap">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#5B8267]/12 dark:bg-[#5B8267]/25 text-[#395342] dark:text-[#b5dec0] font-bold">
              <Mic className="w-3 h-3" />
              <span>Shadowing Attempt</span>
            </span>
            {roleName && (
              <span className="text-slate-600 dark:text-slate-300 font-semibold">
                Vai: {roleName}
              </span>
            )}
            {learnerName && (
              <span className="text-slate-500 dark:text-slate-400">
                • {learnerName}
              </span>
            )}
          </div>
          <p className="text-sm font-bold text-[#2D3436] dark:text-slate-100">
            {materialName}
          </p>
          {materialJapaneseName && (
            <p className="font-japanese text-xs text-slate-500 dark:text-slate-400">
              {materialJapaneseName}
            </p>
          )}
        </div>

        <span
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border whitespace-nowrap ${
            hasCurator
              ? "bg-[#5B8267]/12 dark:bg-[#5B8267]/25 text-[#395342] dark:text-[#b5dec0] border-[#5B8267]/30 dark:border-[#7da78c]/45"
              : "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800"
          }`}
        >
          <UserCheck className="w-3.5 h-3.5" />
          <span>{hasCurator ? "Đã đánh giá lại" : "Chờ đánh giá lại"}</span>
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2.5 tabular-nums">
        <div className="p-2.5 rounded-lg bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-700/80">
          <span className="text-[10.5px] text-slate-500 dark:text-slate-400 block">
            Điểm AI ban đầu
          </span>
          <span className="text-sm font-extrabold text-slate-800 dark:text-slate-100">
            {typeof aiScore === "number" ? `${aiScore.toFixed(1)}đ` : "—"}
          </span>
        </div>
        <div className="p-2.5 rounded-lg bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-700/80">
          <span className="text-[10.5px] text-slate-500 dark:text-slate-400 block">
            Điểm Curator
          </span>
          <span className="text-sm font-extrabold text-[#395342] dark:text-[#b5dec0]">
            {typeof curatorScore === "number" ? `${curatorScore.toFixed(1)}đ` : "Chưa chấm"}
          </span>
        </div>
      </div>
    </div>
  );
}
