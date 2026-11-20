"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Copy,
  Check,
  HelpCircle,
  Video,
  ExternalLink,
  MessageSquare,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Play,
  Layers,
  Sparkles,
  Info,
  Archive,
  History,
  GitCompare,
} from "lucide-react";
import toast, { Toaster } from "react-hot-toast";
import { curationApi } from "@/api/curation.api";
import {
  CuratorReportDetailDto,
  QuestionAnswerOption,
  TargetType,
} from "@/types/curation";
import { CuratorReportStatusBadge } from "@/components/curator/curator-report-status-badge";
import { getApiErrorMessage } from "@/lib/api-error";
import { stripHtmlToPlainText } from "@/lib/html-utils";
import { EmbeddedVideoClip } from "@/components/srs/quiz/embedded-video-clip";
import { VideoContextClip } from "@/types/srs";

function formatSecondsMmSs(secs?: number | null): string {
  const safe = Math.max(0, Number(secs ?? 0));
  const mins = Math.floor(safe / 60);
  const rem = Math.floor(safe % 60);
  return `${String(mins).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
}

function parseCuratorAnswerOptions(answers?: Array<string | QuestionAnswerOption>) {
  return (answers || []).map((ans, idx) => {
    const isAnsObj = typeof ans === "object" && ans !== null;
    const ansId =
      isAnsObj && "id" in ans && ans.id
        ? String(ans.id)
        : String.fromCharCode(65 + idx);
    const ansText =
      isAnsObj && "text" in ans && ans.text !== undefined
        ? String(ans.text)
        : typeof ans === "string"
        ? ans
        : String(ans ?? "");
    return { ansId, ansText };
  });
}

function renderHighlightedSentence(sentence: string, targetWord?: string | null) {
  if (!sentence) return null;
  if (!targetWord || !sentence.includes(targetWord)) {
    return <span>{sentence}</span>;
  }
  const parts = sentence.split(targetWord);
  return (
    <span>
      {parts.map((part, index) => (
        <React.Fragment key={index}>
          {part}
          {index < parts.length - 1 && (
            <mark className="bg-amber-300 dark:bg-amber-500/30 text-amber-950 dark:text-amber-200 font-bold px-1.5 py-0.5 rounded border border-amber-400 dark:border-amber-600">
              {targetWord}
            </mark>
          )}
        </React.Fragment>
      ))}
    </span>
  );
}

function formatTargetType(targetType: TargetType): { label: string; icon: React.ElementType } {
  switch (targetType) {
    case "BankQuestion":
      return { label: "Ngân hàng câu hỏi", icon: HelpCircle };
    case "TranscriptSegment":
      return { label: "Câu thoại & Phụ đề", icon: Video };
    case "LearningUnit":
      return { label: "Từ vựng trong video", icon: Video };
    default:
      return { label: targetType, icon: HelpCircle };
  }
}

function formatCategoryVietnamese(category: string): string {
  const map: Record<string, string> = {
    AudioVideoSync: "Lệch âm thanh & phụ đề",
    CutoffContext: "Lệch mốc thời gian / cắt cụt",
    GrammarOrTranscriptError: "Lỗi ngữ pháp / lời thoại gốc",
    IncorrectMatching: "Gán nhầm từ vựng / highlight",
    SubtitleTranslationError: "Bản dịch phụ đề sai nghĩa",
    GrammarError: "Lỗi ngữ pháp",
    WrongAnswerKey: "Đáp án sai",
    WrongExplanation: "Giải thích sai",
    DuplicateOptions: "Lựa chọn trùng lặp",
    TypingEvaluationError: "Lỗi chấm bài gõ",
    TypoOrFormatError: "Sai chính tả / định dạng",
  };
  return map[category] || category;
}

export default function ReportDetailPage() {
  const params = useParams();
  const router = useRouter();
  const reportId = params?.id as string;

  const [report, setReport] = useState<CuratorReportDetailDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Curator actions state
  const [curatorNotes, setCuratorNotes] = useState("");
  const [noteError, setNoteError] = useState<string | null>(null);
  const [isActionLoading, setIsActionLoading] = useState(false);
  const [isRejectConfirming, setIsRejectConfirming] = useState(false);
  const [questionViewMode, setQuestionViewMode] = useState<"current" | "snapshot" | "diff">("diff");
  const [videoViewMode, setVideoViewMode] = useState<"current" | "snapshot" | "diff">("diff");

  const fetchReportDetail = useCallback(async () => {
    if (!reportId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await curationApi.getReportDetail(reportId);
      setReport(data);
      if (data.curatorNotes) {
        setCuratorNotes(data.curatorNotes);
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

  const handleCopy = (text: string) => {
    navigator.clipboard?.writeText(text);
    setCopied(true);
    toast.success("Đã sao chép mã báo cáo!");
    setTimeout(() => setCopied(false), 2000);
  };

  // Nút 1: Tiếp nhận xử lý (Pending -> InReview)
  const handleClaimInReview = async () => {
    if (!report) return;
    const targetReportId = report.id || report.reportId || reportId;
    setIsActionLoading(true);
    try {
      await curationApi.markInReview(targetReportId);
      toast.success("Đã tiếp nhận báo cáo vào danh sách đang thẩm định!");
      setReport((prev) => (prev ? { ...prev, status: "InReview" } : prev));
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err) || "Không thể tiếp nhận báo cáo lúc này.");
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
      toast.success("✓ Đã tiếp thu & khắc phục thành công nội dung báo cáo!");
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
      toast.error(getApiErrorMessage(err) || "Không thể giải quyết báo cáo lúc này.");
    } finally {
      setIsActionLoading(false);
    }
  };

  // Nút 3: Bác bỏ báo cáo (InReview / Pending -> Dismissed)
  const handleConfirmReject = async () => {
    if (!report) return;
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
      toast("Đã bác bỏ báo cáo và đóng vé.", { icon: "ℹ️" });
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
      toast.error(getApiErrorMessage(err) || "Không thể bác bỏ báo cáo lúc này.");
    } finally {
      setIsActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="w-full py-24 flex flex-col items-center justify-center gap-3">
        <div className="w-8 h-8 border-3 border-[#5B8267] border-t-transparent rounded-full animate-spin" />
        <span className="text-xs text-slate-500">Đang tải thông tin thẩm định chi tiết...</span>
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="w-full py-16 text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <h2 className="text-base font-bold text-slate-800 dark:text-slate-200">
          {error || "Không tìm thấy vé báo cáo"}
        </h2>
        <Link
          href="/curator/reports"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5B8267] text-white text-xs font-bold hover:bg-[#4a6b54] transition-all"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Quay lại danh sách</span>
        </Link>
      </div>
    );
  }

  const rawReportId = report.id || report.reportId || reportId || "";
  const ticketCode = rawReportId ? `#REP-${rawReportId.substring(0, 8).toUpperCase()}` : "#REP-UNKNOWN";
  const targetInfo = formatTargetType(report.targetType);
  const TargetIcon = targetInfo.icon;
  const categoryLabel = formatCategoryVietnamese(report.category);
  const isReportClosed = report.status === "Resolved" || report.status === "Dismissed";

  return (
    <div className="w-full space-y-4 pb-12 max-w-6xl mx-auto px-2 sm:px-4">
      {/* ── HEADER & BREADCRUMB ── */}
      <div className="pb-3 border-b border-slate-200/80 dark:border-slate-800/80">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <Link
            href="/curator/reports"
            className="hover:text-[#5B8267] dark:hover:text-[#84b291] transition-colors font-semibold flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Báo cáo</span>
          </Link>

          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
              <TargetIcon className="w-3.5 h-3.5" />
              <span>{targetInfo.label}</span>
            </span>
            <CuratorReportStatusBadge status={report.status} size="sm" />
            <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900">
              {categoryLabel}
            </span>
          </div>
        </div>
      </div>

      {/* ── BỐ CỤC 2 CỘT: TRÁI (NGỮ CẢNH & FEEDBACK) - PHẢI (ACTION CONSOLE & INFO) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* CỘT TRÁI (8 / 12) */}
        <div className="lg:col-span-8 space-y-5">
          {/* ──────────────────────────────────────────────────────────
              LAYOUT 1: NGÂN HÀNG CÂU HỎI (BankQuestion)
          ────────────────────────────────────────────────────────── */}
          {report.targetType === "BankQuestion" && (report.questionContext || report.reportedSnapshot) && (() => {
            const liveQ = report.questionContext;
            const snapQ = report.reportedSnapshot;
            const isArchivedQuestion = liveQ?.isActive === false;

            const liveAnswers = parseCuratorAnswerOptions(liveQ?.answers);
            const snapAnswers = parseCuratorAnswerOptions(snapQ?.answers);
            const liveExplanation = stripHtmlToPlainText(liveQ?.explanation);
            const snapExplanation = stripHtmlToPlainText(snapQ?.explanation);

            const hasSnapshot = Boolean(
              snapQ &&
                (snapQ.questionTitle || snapAnswers.length > 0 || snapExplanation)
            );
            const hasLive = Boolean(liveQ);

            const questionChanged =
              hasLive &&
              hasSnapshot &&
              (liveQ?.question || "").trim() !== (snapQ?.questionTitle || "").trim();
            const answersChanged =
              hasLive &&
              hasSnapshot &&
              JSON.stringify(liveAnswers) !== JSON.stringify(snapAnswers);
            const correctChanged =
              hasLive &&
              hasSnapshot &&
              (liveQ?.correctAnswer || "").trim().toLowerCase() !==
                (snapQ?.correctAnswer || "").trim().toLowerCase();
            const explanationChanged =
              hasLive &&
              hasSnapshot &&
              liveExplanation.trim() !== snapExplanation.trim();

            const hasSnapshotDiff =
              questionChanged || answersChanged || correctChanged || explanationChanged;

            const effectiveMode: "current" | "snapshot" | "diff" =
              !hasLive && hasSnapshot
                ? "snapshot"
                : hasSnapshotDiff
                ? questionViewMode
                : "current";

            const activeQuestionText =
              effectiveMode === "snapshot"
                ? snapQ?.questionTitle || ""
                : liveQ?.question || snapQ?.questionTitle || "";
            const activeTypeCode =
              effectiveMode === "snapshot"
                ? snapQ?.questionTypeCode || "SINGLE_CHOICE"
                : liveQ?.questionTypeCode || snapQ?.questionTypeCode || "SINGLE_CHOICE";
            const parsedAnswers =
              effectiveMode === "snapshot" ? snapAnswers : liveAnswers;
            const activeCorrectAnswer =
              effectiveMode === "snapshot"
                ? snapQ?.correctAnswer || ""
                : liveQ?.correctAnswer || snapQ?.correctAnswer || "";
            const activeExplanation =
              effectiveMode === "snapshot" ? snapExplanation : liveExplanation;

            const textFrequency = new Map<string, number>();
            parsedAnswers.forEach((a) => {
              const norm = a.ansText.trim().toLowerCase();
              textFrequency.set(norm, (textFrequency.get(norm) || 0) + 1);
            });
            const hasDuplicateOptions = Array.from(textFrequency.values()).some((c) => c > 1);

            const questionBankHref = liveQ?.id
              ? `/curator/question-bank/${liveQ.id}?returnTo=${encodeURIComponent(`/curator/reports/${rawReportId}`)}`
              : null;

            return (
              <div className="bg-white dark:bg-[#151f28] border border-slate-200/90 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs space-y-4 p-5 sm:p-6">
                <div className="flex items-center justify-between gap-2 flex-wrap pb-3 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                      Câu hỏi kiểm tra SRS
                    </span>
                    {isArchivedQuestion && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
                        <Archive className="w-3 h-3" />
                        <span>Đã gỡ khỏi ngân hàng đề</span>
                      </span>
                    )}
                    {hasSnapshotDiff && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                        <GitCompare className="w-3 h-3" />
                        <span>Đã thay đổi so với lúc báo cáo</span>
                      </span>
                    )}
                  </div>
                  <span className="text-xs font-medium text-slate-500">
                    Loại: {activeTypeCode}
                  </span>
                </div>

                {/* Bộ chuyển đổi Trước ↔ Sau khi đã có snapshot và nội dung thay đổi */}
                {hasSnapshotDiff && (
                  <div className="flex items-center justify-between gap-2 flex-wrap px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/70">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                      <History className="w-3.5 h-3.5 text-[#5B8267]" />
                      <span>Chế độ đối chiếu lịch sử chỉnh sửa:</span>
                    </span>
                    <div className="inline-flex items-center rounded-lg bg-white dark:bg-slate-900 p-0.5 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold">
                      <button
                        type="button"
                        onClick={() => setQuestionViewMode("diff")}
                        className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                          effectiveMode === "diff"
                            ? "bg-indigo-600 text-white shadow-2xs"
                            : "text-slate-600 dark:text-slate-300 hover:text-slate-900"
                        }`}
                      >
                        So sánh Trước ↔ Sau
                      </button>
                      <button
                        type="button"
                        onClick={() => setQuestionViewMode("snapshot")}
                        className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                          effectiveMode === "snapshot"
                            ? "bg-amber-600 text-white shadow-2xs"
                            : "text-slate-600 dark:text-slate-300 hover:text-slate-900"
                        }`}
                      >
                        Lúc báo cáo
                      </button>
                      <button
                        type="button"
                        onClick={() => setQuestionViewMode("current")}
                        className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                          effectiveMode === "current"
                            ? "bg-[#5B8267] text-white shadow-2xs"
                            : "text-slate-600 dark:text-slate-300 hover:text-slate-900"
                        }`}
                      >
                        Hiện tại (Sau sửa)
                      </button>
                    </div>
                  </div>
                )}

                {isArchivedQuestion && (
                  <div className="p-3.5 rounded-xl bg-rose-50/80 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 flex items-start gap-2.5 text-xs text-rose-900 dark:text-rose-200">
                    <Archive className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                    <p className="leading-relaxed">
                      {isReportClosed ? (
                        <>
                          Câu hỏi này đã được <strong>gỡ khỏi Ngân hàng đề (xóa mềm)</strong> và không còn xuất hiện trong các đề thi mới của học viên.
                        </>
                      ) : (
                        <>
                          Câu hỏi này đã được <strong>gỡ khỏi Ngân hàng đề (xóa mềm)</strong> nên sẽ không còn xuất hiện trong các đề thi mới của học viên. Nếu việc gỡ bỏ đã giải quyết dứt điểm phản ánh, hãy ghi chú và bấm <strong>Đánh dấu đã khắc phục</strong> ở cột bên phải.
                        </>
                      )}
                    </p>
                  </div>
                )}

                {/* ── Khối Chẩn Đoán Nghi Vấn Lỗi: Sai là sai ở đâu? ── */}
                {report.category === "WrongAnswerKey" && (
                  <div className="p-4 rounded-xl bg-rose-50/90 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 space-y-1.5 text-xs">
                    <div className="flex items-center gap-2 text-rose-800 dark:text-rose-300 font-bold uppercase tracking-wider text-[11px]">
                      <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                      <span>Phân tích điểm sai: Chấm sai đáp án đúng (WrongAnswerKey)</span>
                    </div>
                    <p className="text-rose-900/90 dark:text-rose-200 leading-relaxed">
                      Hệ thống ghi nhận phương án <strong className="font-mono bg-white dark:bg-slate-900 px-1.5 py-0.5 rounded border border-rose-300 font-bold">"{activeCorrectAnswer}"</strong> là đáp án đúng. Các phản hồi của học viên cho rằng đáp án này bị gán sai hoặc có phương án khác chính xác hơn.
                    </p>
                  </div>
                )}

                {report.category === "DuplicateOptions" && (
                  <div className="p-4 rounded-xl bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 space-y-1.5 text-xs">
                    <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300 font-bold uppercase tracking-wider text-[11px]">
                      <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                      <span>Phân tích điểm sai: Phương án trùng lặp (DuplicateOptions)</span>
                    </div>
                    <p className="text-amber-900/90 dark:text-amber-200 leading-relaxed">
                      {hasDuplicateOptions
                        ? "Phát hiện có từ 2 phương án trở lên có nội dung tương tự hoặc trùng nhau hoàn toàn (được viền đỏ cảnh báo bên dưới)."
                        : "Học viên phản ánh các phương án trắc nghiệm bị lặp nội dung hoặc các đáp án gây nhầm lẫn không thể phân biệt."}
                    </p>
                  </div>
                )}

                {report.category === "WrongExplanation" && (
                  <div className="p-4 rounded-xl bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 space-y-1.5 text-xs">
                    <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300 font-bold uppercase tracking-wider text-[11px]">
                      <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                      <span>Phân tích điểm sai: Lời giải thích chưa chính xác (WrongExplanation)</span>
                    </div>
                    <p className="text-amber-900/90 dark:text-amber-200 leading-relaxed">
                      Học viên phản ánh phần giải nghĩa/ngữ pháp giải thích cho đáp án bên dưới bị sai lệch kiến thức hoặc không khớp với câu hỏi.
                    </p>
                  </div>
                )}

                {report.category === "TypingEvaluationError" && (
                  <div className="p-4 rounded-xl bg-indigo-50/90 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-900/60 space-y-1.5 text-xs">
                    <div className="flex items-center gap-2 text-indigo-800 dark:text-indigo-300 font-bold uppercase tracking-wider text-[11px]">
                      <AlertTriangle className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                      <span>Phân tích điểm sai: Lỗi chấm bài tự luận gõ phím (TypingEvaluationError)</span>
                    </div>
                    <p className="text-indigo-900/90 dark:text-indigo-200 leading-relaxed">
                      Học viên gõ đúng nhưng hệ thống từ chối chấm điểm. Đáp án chuẩn: <strong className="font-mono bg-white dark:bg-slate-900 px-1.5 py-0.5 rounded border border-indigo-300 font-bold">"{activeCorrectAnswer}"</strong>. Cần kiểm tra độ khắt khe bộ gõ (Kanji / Hiragana / Katakana / khoảng trắng).
                    </p>
                  </div>
                )}

                {report.category === "TypoOrFormatError" && (
                  <div className="p-4 rounded-xl bg-slate-100 dark:bg-slate-800/60 border border-slate-300 dark:border-slate-700 space-y-1.5 text-xs">
                    <div className="flex items-center gap-2 text-slate-800 dark:text-slate-200 font-bold uppercase tracking-wider text-[11px]">
                      <AlertTriangle className="w-4 h-4 text-slate-600 dark:text-slate-400 shrink-0" />
                      <span>Phân tích điểm sai: Lỗi chính tả &amp; định dạng (TypoOrFormatError)</span>
                    </div>
                    <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                      Học viên phản ánh có lỗi chính tả, sai ký tự hoặc lỗi cách dòng/định dạng trong câu hỏi hoặc các phương án lựa chọn.
                    </p>
                  </div>
                )}

                {/* CHẾ ĐỘ SO SÁNH TRƯỚC ↔ SAU (DIFF VIEW) */}
                {effectiveMode === "diff" && hasSnapshotDiff ? (
                  <div className="space-y-4">
                    {/* Diff Câu hỏi */}
                    <div className="space-y-1.5">
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                        Câu hỏi {questionChanged ? "(Đã chỉnh sửa)" : "(Không đổi)"}:
                      </span>
                      {questionChanged ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                          <div className="p-3.5 rounded-xl bg-rose-50/70 dark:bg-rose-950/25 border border-rose-200 dark:border-rose-900/60 space-y-1">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300 block">
                              Trước (Lúc báo cáo)
                            </span>
                            <div className="text-sm font-semibold text-rose-950 dark:text-rose-100 font-japanese leading-relaxed">
                              {snapQ?.questionTitle || "—"}
                            </div>
                          </div>
                          <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200 dark:border-emerald-900/60 space-y-1">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 block">
                              Sau (Hiện tại)
                            </span>
                            <div className="text-sm font-semibold text-emerald-950 dark:text-emerald-100 font-japanese leading-relaxed">
                              {liveQ?.question || "—"}
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="text-sm font-bold text-slate-900 dark:text-white p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 font-japanese">
                          {liveQ?.question}
                        </div>
                      )}
                    </div>

                    {/* Diff Đáp án & Phương án lựa chọn */}
                    <div className="space-y-1.5">
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                        Các phương án &amp; Đáp án đúng {answersChanged || correctChanged ? "(Đã chỉnh sửa)" : "(Không đổi)"}:
                      </span>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        <div className="p-3.5 rounded-xl bg-rose-50/50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/60 space-y-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300 block">
                            Trước (Lúc báo cáo) — Đáp án: {snapQ?.correctAnswer || "—"}
                          </span>
                          <div className="space-y-1.5">
                            {snapAnswers.map((a, i) => {
                              const isSnapCorrect =
                                (snapQ?.correctAnswer || "").trim().toLowerCase() === a.ansId.trim().toLowerCase() ||
                                (snapQ?.correctAnswer || "").trim().toLowerCase() === a.ansText.trim().toLowerCase();
                              return (
                                <div
                                  key={i}
                                  className={`px-2.5 py-1.5 rounded-lg border text-xs flex items-center gap-2 ${
                                    isSnapCorrect
                                      ? "bg-rose-100/80 dark:bg-rose-900/40 border-rose-300 dark:border-rose-700 font-bold text-rose-950 dark:text-rose-100"
                                      : "bg-white dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300"
                                  }`}
                                >
                                  <span className="font-mono font-bold">{a.ansId}.</span>
                                  <span className="font-japanese">{a.ansText}</span>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        <div className="p-3.5 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/60 space-y-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 block">
                            Sau (Hiện tại) — Đáp án: {liveQ?.correctAnswer || "—"}
                          </span>
                          <div className="space-y-1.5">
                            {liveAnswers.map((a, i) => {
                              const isLiveCorrect =
                                (liveQ?.correctAnswer || "").trim().toLowerCase() === a.ansId.trim().toLowerCase() ||
                                (liveQ?.correctAnswer || "").trim().toLowerCase() === a.ansText.trim().toLowerCase();
                              return (
                                <div
                                  key={i}
                                  className={`px-2.5 py-1.5 rounded-lg border text-xs flex items-center gap-2 ${
                                    isLiveCorrect
                                      ? "bg-emerald-100/80 dark:bg-emerald-900/40 border-emerald-300 dark:border-emerald-700 font-bold text-emerald-950 dark:text-emerald-100"
                                      : "bg-white dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300"
                                  }`}
                                >
                                  <span className="font-mono font-bold">{a.ansId}.</span>
                                  <span className="font-japanese">{a.ansText}</span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Diff Giải thích */}
                    {(snapExplanation || liveExplanation) && (
                      <div className="space-y-1.5">
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                          Giải thích câu hỏi {explanationChanged ? "(Đã chỉnh sửa)" : "(Không đổi)"}:
                        </span>
                        {explanationChanged ? (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
                            <div className="p-3 rounded-xl bg-rose-50/70 dark:bg-rose-950/25 border border-rose-200 dark:border-rose-900/60 space-y-1">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300 block">
                                Trước (Lúc báo cáo)
                              </span>
                              <p className="text-rose-950 dark:text-rose-100 whitespace-pre-line leading-relaxed">
                                {snapExplanation || "(Trống)"}
                              </p>
                            </div>
                            <div className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200 dark:border-emerald-900/60 space-y-1">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 block">
                                Sau (Hiện tại)
                              </span>
                              <p className="text-emerald-950 dark:text-emerald-100 whitespace-pre-line leading-relaxed">
                                {liveExplanation || "(Trống)"}
                              </p>
                            </div>
                          </div>
                        ) : (
                          <div className="p-3 rounded-xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-900/50 text-xs text-slate-800 dark:text-slate-200 whitespace-pre-line leading-relaxed">
                            {liveExplanation}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <>
                    <div className="space-y-1.5">
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                        Câu hỏi{effectiveMode === "snapshot" ? " (Bản gốc lúc báo cáo)" : ""}:
                      </span>
                      <div className="text-base font-bold text-slate-900 dark:text-white p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 leading-relaxed font-japanese">
                        {activeQuestionText}
                      </div>
                    </div>

                    {/* Danh sách phương án lựa chọn */}
                    <div className="space-y-2">
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                        Các phương án lựa chọn:
                      </span>
                      <div className="grid grid-cols-1 gap-2">
                        {parsedAnswers.map(({ ansId, ansText }, idx) => {
                          const isCorrect =
                            activeCorrectAnswer !== "" &&
                            (ansId.trim().toLowerCase() === activeCorrectAnswer.trim().toLowerCase() ||
                              ansText.trim().toLowerCase() === activeCorrectAnswer.trim().toLowerCase());
                          const isDuplicate = (textFrequency.get(ansText.trim().toLowerCase()) || 0) > 1;
                          const isWrongKeyReported =
                            report.category === "WrongAnswerKey" &&
                            isCorrect &&
                            (!isReportClosed || effectiveMode === "snapshot");

                          return (
                            <div
                              key={idx}
                              className={`p-3 rounded-xl border flex items-center justify-between text-xs font-medium transition-all ${
                                isDuplicate
                                  ? "bg-rose-50/70 dark:bg-rose-950/30 border-rose-400 dark:border-rose-700 text-rose-950 dark:text-rose-200"
                                  : isCorrect
                                  ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 font-semibold"
                                  : "bg-white dark:bg-[#151f28] border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200"
                              }`}
                            >
                              <div className="flex items-center gap-2.5">
                                <span
                                  className={`w-6 h-6 rounded-lg flex items-center justify-center font-bold text-xs ${
                                    isDuplicate
                                      ? "bg-rose-600 text-white"
                                      : isCorrect
                                      ? "bg-emerald-600 text-white"
                                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                                  }`}
                                >
                                  {ansId}
                                </span>
                                <span className="font-japanese text-sm">{ansText}</span>
                              </div>
                              <div className="flex items-center gap-1.5 flex-wrap">
                                {isDuplicate && (
                                  <span className="text-[11px] font-bold text-rose-700 dark:text-rose-300 bg-rose-100/80 dark:bg-rose-900/60 px-2 py-0.5 rounded-md border border-rose-300 dark:border-rose-800">
                                    ⚠️ Phương án trùng lặp
                                  </span>
                                )}
                                {isCorrect && (
                                  <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-100/70 dark:bg-emerald-900/60 px-2 py-0.5 rounded-md">
                                    Đáp án hệ thống
                                  </span>
                                )}
                                {isWrongKeyReported && (
                                  <span className="text-[11px] font-bold text-rose-700 dark:text-rose-300 bg-rose-100 dark:bg-rose-900/70 px-2 py-0.5 rounded-md border border-rose-300 dark:border-rose-800">
                                    ⚠️ Đang bị phản ánh sai
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Giải thích câu hỏi (đã lọc sạch thẻ HTML) */}
                    {activeExplanation && (
                      <div
                        className={`p-3.5 rounded-xl border space-y-1 text-xs ${
                          report.category === "WrongExplanation"
                            ? "bg-amber-100/70 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800"
                            : "bg-amber-50/60 dark:bg-amber-950/20 border-amber-200/80 dark:border-amber-900/50"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-amber-900 dark:text-amber-300 block">
                            {effectiveMode === "snapshot"
                              ? "Giải thích lúc báo cáo:"
                              : "Giải thích hiện tại:"}
                          </span>
                          {report.category === "WrongExplanation" &&
                            (!isReportClosed || effectiveMode === "snapshot") && (
                            <span className="text-[10.5px] font-bold text-amber-800 dark:text-amber-300 bg-amber-200/80 dark:bg-amber-900/60 px-2 py-0.5 rounded border border-amber-300 dark:border-amber-700">
                              ⚠️ Nội dung giải thích bị khiếu nại
                            </span>
                          )}
                        </div>
                        <p className="text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-line">
                          {activeExplanation}
                        </p>
                      </div>
                    )}
                  </>
                )}

                {/* Shortcut sang Question Bank Studio — ẩn khi báo cáo đã xử lý hoặc từ chối */}
                {!isReportClosed && questionBankHref && (
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                    <Link
                      href={questionBankHref}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-[#5B8267]" />
                      <span>
                        {isArchivedQuestion
                          ? "Xem bản lưu trữ (chỉ đọc)"
                          : "Mở chỉnh sửa trong Question Bank"}
                      </span>
                    </Link>
                  </div>
                )}
              </div>
            );
          })()}

          {/* ──────────────────────────────────────────────────────────
              LAYOUT 2: VIDEO & PHỤ ĐỀ (TranscriptSegment & LearningUnit)
          ────────────────────────────────────────────────────────── */}
          {(report.targetType === "LearningUnit" || report.targetType === "TranscriptSegment") &&
            (report.videoContext || report.reportedSnapshot) && (() => {
              const liveV = report.videoContext;
              const snapV = report.reportedSnapshot;
              const hasLiveV = Boolean(liveV);
              const hasSnapV = Boolean(
                snapV &&
                  (snapV.originalSentenceJp ||
                    snapV.subtitleVn ||
                    snapV.startTimeSeconds != null ||
                    snapV.expression ||
                    snapV.targetToken)
              );

              const liveStart = liveV?.startTimeSeconds ?? liveV?.videoTimestamp ?? 0;
              const liveEnd = liveV?.endTimeSeconds ?? liveStart + 5;
              const snapStart = snapV?.startTimeSeconds ?? liveStart;
              const snapEnd = snapV?.endTimeSeconds ?? liveEnd;

              const liveJp = liveV?.originalSubtitleJp || "";
              const snapJp = snapV?.originalSentenceJp || "";
              const liveVn = liveV?.originalSubtitleVn || "";
              const snapVn = snapV?.subtitleVn || "";

              const liveExpr = liveV?.expression || liveV?.targetToken || "";
              const snapExpr = snapV?.expression || snapV?.targetToken || "";
              const liveMeaning = liveV?.meaning || "";
              const snapMeaning = snapV?.meaning || "";
              const liveStartIdx = liveV?.startTokenIndex;
              const liveEndIdx = liveV?.endTokenIndex;
              const snapStartIdx = snapV?.startTokenIndex;
              const snapEndIdx = snapV?.endTokenIndex;

              const timingChanged =
                hasLiveV &&
                hasSnapV &&
                snapV?.startTimeSeconds != null &&
                snapV?.endTimeSeconds != null &&
                (Math.abs(liveStart - snapStart) > 0.05 ||
                  Math.abs(liveEnd - snapEnd) > 0.05);

              const jpChanged =
                hasLiveV && hasSnapV && liveJp.trim() !== snapJp.trim();

              const vnChanged =
                hasLiveV && hasSnapV && liveVn.trim() !== snapVn.trim();

              const tokenRangeChanged =
                hasLiveV &&
                hasSnapV &&
                report.targetType === "LearningUnit" &&
                snapStartIdx != null &&
                snapEndIdx != null &&
                (liveStartIdx !== snapStartIdx || liveEndIdx !== snapEndIdx);

              const unitMeaningChanged =
                hasLiveV &&
                hasSnapV &&
                report.targetType === "LearningUnit" &&
                (liveExpr.trim() !== snapExpr.trim() ||
                  liveMeaning.trim() !== snapMeaning.trim());

              const unitChanged = tokenRangeChanged || unitMeaningChanged;
              const hasVideoDiff = timingChanged || jpChanged || vnChanged || unitChanged;

              const effectiveVideoMode: "current" | "snapshot" | "diff" =
                !hasLiveV && hasSnapV
                  ? "snapshot"
                  : hasVideoDiff
                  ? videoViewMode
                  : "current";

              const activeStart = effectiveVideoMode === "snapshot" ? snapStart : liveStart;
              const activeEnd = effectiveVideoMode === "snapshot" ? snapEnd : liveEnd;
              const activeTsFormatted =
                effectiveVideoMode === "snapshot"
                  ? formatSecondsMmSs(snapStart)
                  : liveV?.videoTimestampFormatted || formatSecondsMmSs(liveStart);
              const activeJp = effectiveVideoMode === "snapshot" ? snapJp : liveJp || snapJp;
              const activeVn = effectiveVideoMode === "snapshot" ? snapVn : liveVn || snapVn;
              const activeExpr = effectiveVideoMode === "snapshot" ? snapExpr : liveExpr || snapExpr;
              const activeMeaning =
                effectiveVideoMode === "snapshot" ? snapMeaning : liveMeaning || snapMeaning;
              const activeStartIdx =
                effectiveVideoMode === "snapshot"
                  ? snapStartIdx ?? 0
                  : liveStartIdx ?? snapStartIdx ?? 0;
              const activeEndIdx =
                effectiveVideoMode === "snapshot"
                  ? snapEndIdx ?? 0
                  : liveEndIdx ?? snapEndIdx ?? 0;

              const activeVideoId = liveV?.videoId || snapV?.videoId || "";
              const activeVideoTitle = liveV?.videoTitle || snapV?.videoTitle || "Video bài học";
              const videoStudioHref = activeVideoId
                ? `/curator/videos/${activeVideoId}?t=${encodeURIComponent(
                    String(Math.max(0, Number(liveStart.toFixed(2))))
                  )}&returnTo=${encodeURIComponent(`/curator/reports/${rawReportId}`)}`
                : null;

              return (
                <div className="bg-white dark:bg-[#151f28] border border-slate-200/90 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs space-y-4 p-5 sm:p-6">
                  <div className="flex items-center justify-between gap-2 flex-wrap pb-3 border-b border-slate-100 dark:border-slate-800">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                          Ngữ cảnh Video bài học &amp; Phụ đề
                        </span>
                        {hasVideoDiff && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                            <GitCompare className="w-3 h-3" />
                            <span>Đã thay đổi so với lúc báo cáo</span>
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-semibold text-[#5B8267] dark:text-[#7ba989]">
                        {activeVideoTitle}
                      </p>
                    </div>
                    <div className="inline-flex items-center gap-1 font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      <span>{activeTsFormatted}</span>
                    </div>
                  </div>

                  {/* Bộ chuyển đổi Trước ↔ Sau khi phân đoạn / từ vựng Video đã được chỉnh sửa */}
                  {hasVideoDiff && (
                    <div className="flex items-center justify-between gap-2 flex-wrap px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/70">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                        <History className="w-3.5 h-3.5 text-[#5B8267]" />
                        <span>Chế độ đối chiếu lịch sử chỉnh sửa:</span>
                      </span>
                      <div className="inline-flex items-center rounded-lg bg-white dark:bg-slate-900 p-0.5 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold">
                        <button
                          type="button"
                          onClick={() => setVideoViewMode("diff")}
                          className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                            effectiveVideoMode === "diff"
                              ? "bg-indigo-600 text-white shadow-2xs"
                              : "text-slate-600 dark:text-slate-300 hover:text-slate-900"
                          }`}
                        >
                          So sánh Trước ↔ Sau
                        </button>
                        <button
                          type="button"
                          onClick={() => setVideoViewMode("snapshot")}
                          className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                            effectiveVideoMode === "snapshot"
                              ? "bg-amber-600 text-white shadow-2xs"
                              : "text-slate-600 dark:text-slate-300 hover:text-slate-900"
                          }`}
                        >
                          Lúc báo cáo
                        </button>
                        <button
                          type="button"
                          onClick={() => setVideoViewMode("current")}
                          className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                            effectiveVideoMode === "current"
                              ? "bg-[#5B8267] text-white shadow-2xs"
                              : "text-slate-600 dark:text-slate-300 hover:text-slate-900"
                          }`}
                        >
                          Hiện tại (Sau sửa)
                        </button>
                      </div>
                    </div>
                  )}

                  {/* ── Khối Chẩn Đoán Nghi Vấn Lỗi Video: Sai là sai ở đâu? ── */}
                  {report.category === "AudioVideoSync" && (
                    <div className="p-4 rounded-xl bg-rose-50/90 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 space-y-1.5 text-xs">
                      <div className="flex items-center gap-2 text-rose-800 dark:text-rose-300 font-bold uppercase tracking-wider text-[11px]">
                        <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                        <span>Phân tích điểm sai: Lệch âm thanh &amp; video (AudioVideoSync)</span>
                      </div>
                      <p className="text-rose-900/90 dark:text-rose-200 leading-relaxed">
                        Học viên phản ánh phụ đề xuất hiện sớm hoặc trễ so với khẩu hình/giọng đọc. Mốc cắt: <strong>{activeTsFormatted}</strong> (từ <strong>{activeStart.toFixed(1)}s</strong> đến <strong>{activeEnd.toFixed(1)}s</strong>). Hãy phát video bên dưới để kiểm tra đồng bộ.
                      </p>
                    </div>
                  )}

                  {report.category === "CutoffContext" && (
                    <div className="p-4 rounded-xl bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 space-y-1.5 text-xs">
                      <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300 font-bold uppercase tracking-wider text-[11px]">
                        <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                        <span>Phân tích điểm sai: Lệch mốc thời gian / cắt cụt câu (CutoffContext)</span>
                      </div>
                      <p className="text-amber-900/90 dark:text-amber-200 leading-relaxed">
                        Thời lượng phân đoạn này là <strong>{Math.max(0, activeEnd - activeStart).toFixed(1)} giây</strong> ({activeStart.toFixed(1)}s ➔ {activeEnd.toFixed(1)}s). Học viên phản ánh câu thoại bị ngắt giữa chừng, mất chữ đầu hoặc cụt chữ cuối câu.
                      </p>
                    </div>
                  )}

                  {report.category === "IncorrectMatching" && (
                    <div className="p-4 rounded-xl bg-purple-50/90 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-900/60 space-y-1.5 text-xs">
                      <div className="flex items-center gap-2 text-purple-800 dark:text-purple-300 font-bold uppercase tracking-wider text-[11px]">
                        <AlertTriangle className="w-4 h-4 text-purple-600 dark:text-purple-400 shrink-0" />
                        <span>Phân tích điểm sai: Gán nhầm từ vựng / Bôi lẹm highlight (IncorrectMatching)</span>
                      </div>
                      <p className="text-purple-900/90 dark:text-purple-200 leading-relaxed">
                        Từ vựng mục tiêu <strong>「{activeExpr}」</strong> được gán ở vị trí token [#{activeStartIdx}..#{activeEndIdx}]. Học viên phản ánh từ bôi bị lẹm phụ tố hoặc gán sai nghĩa trong ngữ cảnh này.
                      </p>
                    </div>
                  )}

                  {(report.category === "GrammarOrTranscriptError" || report.category === "GrammarError") && (
                    <div className="p-4 rounded-xl bg-sky-50/90 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-900/60 space-y-1.5 text-xs">
                      <div className="flex items-center gap-2 text-sky-800 dark:text-sky-300 font-bold uppercase tracking-wider text-[11px]">
                        <AlertTriangle className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                        <span>Phân tích điểm sai: Lỗi ngữ pháp / Lời thoại gốc (GrammarOrTranscriptError)</span>
                      </div>
                      <p className="text-sky-900/90 dark:text-sky-200 leading-relaxed">
                        Học viên phản ánh cấu trúc ngữ pháp câu thoại tiếng Nhật có lỗi cú pháp hoặc phần phiên âm nghe nhầm lời thoại gốc của nhân vật.
                      </p>
                    </div>
                  )}

                  {report.category === "SubtitleTranslationError" && (
                    <div className="p-4 rounded-xl bg-teal-50/90 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-900/60 space-y-1.5 text-xs">
                      <div className="flex items-center gap-2 text-teal-800 dark:text-teal-300 font-bold uppercase tracking-wider text-[11px]">
                        <AlertTriangle className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                        <span>Phân tích điểm sai: Bản dịch phụ đề tiếng Việt sai nghĩa (SubtitleTranslationError)</span>
                      </div>
                      <p className="text-teal-900/90 dark:text-teal-200 leading-relaxed">
                        Học viên phản ánh bản dịch phụ đề tiếng Việt (Subtitle) dịch sai lệch ngữ cảnh, dịch máy thô ráp hoặc không sát nghĩa câu thoại gốc.
                      </p>
                    </div>
                  )}

                  {report.category === "TypoOrFormatError" && (
                    <div className="p-4 rounded-xl bg-slate-100 dark:bg-slate-800/60 border border-slate-300 dark:border-slate-700 space-y-1.5 text-xs">
                      <div className="flex items-center gap-2 text-slate-800 dark:text-slate-200 font-bold uppercase tracking-wider text-[11px]">
                        <AlertTriangle className="w-4 h-4 text-slate-600 dark:text-slate-400 shrink-0" />
                        <span>Phân tích điểm sai: Sai chính tả lời thoại/phụ đề (TypoOrFormatError)</span>
                      </div>
                      <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                        Học viên phản ánh có lỗi chính tả, sai Kanji/Kana trong phụ đề tiếng Nhật hoặc lỗi định dạng hiển thị.
                      </p>
                    </div>
                  )}

                  {/* Mini Video Player duy nhất (không nhân đôi player khi diff) */}
                  {liveV?.videoUrl ? (
                    <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-xs bg-black">
                      <EmbeddedVideoClip
                        key={`${effectiveVideoMode}-${activeStart.toFixed(2)}-${activeEnd.toFixed(2)}`}
                        clip={{
                          id: liveV.learningUnitId || "curation-clip",
                          videoId: liveV.videoId,
                          videoTitle: activeVideoTitle,
                          videoThumbnail: liveV.videoThumbnail || "",
                          videoUrl: liveV.videoUrl,
                          startTimeSeconds: activeStart,
                          endTimeSeconds: activeEnd,
                          clipInterval: activeTsFormatted,
                          timestamp: activeTsFormatted,
                          loopStart: `${activeStart}`,
                          loopEnd: `${activeEnd}`,
                          subtitleJp: activeJp,
                          sentenceTokens: [],
                          sentenceRomaji: "",
                          sentenceVi: activeVn,
                          originalSentence: activeJp,
                          translatedSentence: activeVn || undefined,
                        }}
                        targetWord={activeExpr || undefined}
                        autoPlay={false}
                        minimalControls={false}
                      />
                    </div>
                  ) : (
                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-slate-500">
                          <Video className="w-4 h-4" />
                        </div>
                        <div>
                          <span className="font-bold text-slate-800 dark:text-slate-200 block">
                            Thời lượng phân đoạn: {Math.max(0, activeEnd - activeStart).toFixed(1)}s
                          </span>
                          <span className="text-[11px] text-slate-500">
                            Mốc {activeStart.toFixed(1)}s ➔ {activeEnd.toFixed(1)}s
                          </span>
                        </div>
                      </div>
                      <span className="font-mono text-xs font-bold px-2 py-1 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                        {activeTsFormatted}
                      </span>
                    </div>
                  )}

                  {/* CHẾ ĐỘ SO SÁNH TRƯỚC ↔ SAU CHO VIDEO & PHỤ ĐỀ */}
                  {effectiveVideoMode === "diff" && hasVideoDiff ? (
                    <div className="space-y-3.5">
                      {/* Diff Mốc thời gian */}
                      {timingChanged && (
                        <div className="space-y-1.5">
                          <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                            Mốc thời gian &amp; Thời lượng (Đã chỉnh sửa):
                          </span>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
                            <div className="p-3 rounded-xl bg-rose-50/70 dark:bg-rose-950/25 border border-rose-200 dark:border-rose-900/60 space-y-1">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300 block">
                                Trước (Lúc báo cáo)
                              </span>
                              <div className="font-mono font-bold text-rose-950 dark:text-rose-100">
                                {snapStart.toFixed(2)}s ➔ {snapEnd.toFixed(2)}s ({Math.max(0, snapEnd - snapStart).toFixed(1)}s)
                              </div>
                            </div>
                            <div className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200 dark:border-emerald-900/60 space-y-1">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 block">
                                Sau (Hiện tại)
                              </span>
                              <div className="font-mono font-bold text-emerald-950 dark:text-emerald-100">
                                {liveStart.toFixed(2)}s ➔ {liveEnd.toFixed(2)}s ({Math.max(0, liveEnd - liveStart).toFixed(1)}s)
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Diff Lời thoại tiếng Nhật */}
                      <div className="space-y-1.5">
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                          Lời thoại tiếng Nhật {jpChanged ? "(Đã chỉnh sửa)" : "(Không đổi)"}:
                        </span>
                        {jpChanged ? (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                            <div className="p-3.5 rounded-xl bg-rose-50/70 dark:bg-rose-950/25 border border-rose-200 dark:border-rose-900/60 space-y-1">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300 block">
                                Trước (Lúc báo cáo)
                              </span>
                              <p className="font-japanese text-sm font-bold text-rose-950 dark:text-rose-100 leading-relaxed">
                                {snapJp || "—"}
                              </p>
                            </div>
                            <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200 dark:border-emerald-900/60 space-y-1">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 block">
                                Sau (Hiện tại)
                              </span>
                              <p className="font-japanese text-sm font-bold text-emerald-950 dark:text-emerald-100 leading-relaxed">
                                {liveJp || "—"}
                              </p>
                            </div>
                          </div>
                        ) : (
                          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                            <p className="font-japanese text-sm font-bold text-slate-900 dark:text-white leading-relaxed">
                              {report.category === "IncorrectMatching" && liveExpr
                                ? renderHighlightedSentence(liveJp, liveExpr)
                                : liveJp}
                            </p>
                          </div>
                        )}
                      </div>

                      {/* Diff Phụ đề tiếng Việt */}
                      {(snapVn || liveVn) && (
                        <div className="space-y-1.5">
                          <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                            Bản dịch tiếng Việt {vnChanged ? "(Đã chỉnh sửa)" : "(Không đổi)"}:
                          </span>
                          {vnChanged ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
                              <div className="p-3 rounded-xl bg-rose-50/70 dark:bg-rose-950/25 border border-rose-200 dark:border-rose-900/60 space-y-1">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300 block">
                                  Trước (Lúc báo cáo)
                                </span>
                                <p className="text-rose-950 dark:text-rose-100 leading-relaxed font-medium">
                                  {snapVn || "(Trống)"}
                                </p>
                              </div>
                              <div className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200 dark:border-emerald-900/60 space-y-1">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 block">
                                  Sau (Hiện tại)
                                </span>
                                <p className="text-emerald-950 dark:text-emerald-100 leading-relaxed font-medium">
                                  {liveVn || "(Trống)"}
                                </p>
                              </div>
                            </div>
                          ) : (
                            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 text-xs text-slate-800 dark:text-slate-200 font-medium">
                              {liveVn}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Diff Từ vựng & Dải Token (LearningUnit) */}
                      {report.targetType === "LearningUnit" && (
                        <div className="space-y-1.5">
                          <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                            Từ vựng mục tiêu &amp; Dải token {unitChanged ? "(Đã chỉnh sửa)" : "(Không đổi)"}:
                          </span>
                          {unitChanged ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
                              <div className="p-3 rounded-xl bg-rose-50/70 dark:bg-rose-950/25 border border-rose-200 dark:border-rose-900/60 space-y-1">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300 block">
                                  Trước (Lúc báo cáo)
                                </span>
                                <div className="font-japanese font-bold text-rose-950 dark:text-rose-100">
                                  {snapV?.targetToken || snapExpr || "—"}
                                  {snapStartIdx != null && snapEndIdx != null && (
                                    <span className="ml-2 font-mono text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                                      [#{snapStartIdx}..#{snapEndIdx}]
                                    </span>
                                  )}
                                </div>
                                {snapMeaning && (
                                  <p className="text-rose-900/90 dark:text-rose-200 italic">
                                    Nghĩa: {snapMeaning}
                                  </p>
                                )}
                              </div>
                              <div className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200 dark:border-emerald-900/60 space-y-1">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 block">
                                  Sau (Hiện tại)
                                </span>
                                <div className="font-japanese font-bold text-emerald-950 dark:text-emerald-100">
                                  {liveExpr || "—"}
                                  {liveStartIdx != null && liveEndIdx != null && (
                                    <span className="ml-2 font-mono text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                                      [#{liveStartIdx}..#{liveEndIdx}]
                                    </span>
                                  )}
                                </div>
                                {liveMeaning && (
                                  <p className="text-emerald-900/90 dark:text-emerald-200 italic">
                                    Nghĩa: {liveMeaning}
                                  </p>
                                )}
                              </div>
                            </div>
                          ) : (
                            activeExpr && (
                              <div className="p-3 rounded-xl bg-purple-50 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-800 flex items-center justify-between text-xs">
                                <div className="flex items-center gap-2">
                                  <span className="font-bold text-purple-700 dark:text-purple-300">Từ vựng mục tiêu:</span>
                                  <span className="font-japanese font-bold text-slate-900 dark:text-white">{liveExpr}</span>
                                </div>
                                {liveMeaning && (
                                  <span className="text-slate-600 dark:text-slate-300 italic">{liveMeaning}</span>
                                )}
                              </div>
                            )
                          )}
                        </div>
                      )}
                    </div>
                  ) : (
                    /* Khối hiển thị đơn (Hiện tại hoặc Lúc báo cáo) */
                    <div className="space-y-3">
                      <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 space-y-1.5">
                        <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                          {report.category === "IncorrectMatching"
                            ? `Lời thoại tiếng Nhật${effectiveVideoMode === "snapshot" ? " (Lúc báo cáo)" : ""} (Highlight từ vựng mục tiêu):`
                            : `Lời thoại tiếng Nhật${effectiveVideoMode === "snapshot" ? " (Lúc báo cáo)" : ""}:`}
                        </span>
                        <p className="font-japanese text-base font-bold text-slate-900 dark:text-white leading-relaxed">
                          {report.category === "IncorrectMatching" && activeExpr
                            ? renderHighlightedSentence(
                                activeJp,
                                effectiveVideoMode === "snapshot"
                                  ? snapV?.targetToken || activeExpr
                                  : activeExpr
                              )
                            : activeJp}
                        </p>
                      </div>

                      {activeVn && (
                        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 space-y-1 text-xs">
                          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                            {effectiveVideoMode === "snapshot"
                              ? "Bản dịch tiếng Việt lúc báo cáo:"
                              : "Bản dịch tiếng Việt hiện tại:"}
                          </span>
                          <p className="text-slate-800 dark:text-slate-200 leading-relaxed font-medium">
                            {activeVn}
                          </p>
                        </div>
                      )}

                      {report.category === "IncorrectMatching" && activeExpr && (
                        <div className="p-3 rounded-xl bg-purple-50 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-800 flex items-center justify-between gap-2 flex-wrap text-xs">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-purple-700 dark:text-purple-300">
                              Từ vựng mục tiêu{effectiveVideoMode === "snapshot" ? " (Lúc báo cáo)" : ""}:
                            </span>
                            <span className="font-japanese font-bold text-slate-900 dark:text-white">
                              {effectiveVideoMode === "snapshot" ? snapV?.targetToken || activeExpr : activeExpr}
                            </span>
                            <span className="font-mono text-[11px] text-purple-700 dark:text-purple-300">
                              [#{activeStartIdx}..#{activeEndIdx}]
                            </span>
                          </div>
                          {activeMeaning && (
                            <span className="text-slate-600 dark:text-slate-300 italic">
                              {activeMeaning}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Shortcut sang Video Studio (gắn ?t=...&returnTo=...) — ẩn khi báo cáo đã xử lý hoặc từ chối */}
                  {!isReportClosed && videoStudioHref && (
                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                      <Link
                        href={videoStudioHref}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                      >
                        <ExternalLink className="w-3.5 h-3.5 text-[#5B8267]" />
                        <span>Mở căn chỉnh trong Video Studio</span>
                      </Link>
                    </div>
                  )}
                </div>
              );
            })()}

          {/* ──────────────────────────────────────────────────────────
              KHỐI FEEDBACK CHI TIẾT TỪ HỌC VIÊN
          ────────────────────────────────────────────────────────── */}
          <div className="bg-white dark:bg-[#151f28] border border-slate-200/90 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-3.5 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-[#5B8267]" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Phản hồi từ học viên ({(report.feedbacks || []).length} lượt)
                </h3>
              </div>
              <span className="text-xs font-bold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-2.5 py-0.5 rounded-full border border-amber-200 dark:border-amber-800">
                Đã đạt ngưỡng 3 báo cáo
              </span>
            </div>

            <div className="space-y-3">
              {(report.feedbacks || []).map((fb, idx) => (
                <div
                  key={fb.id || fb.userId || `fb-${idx}`}
                  className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 space-y-1.5 text-xs"
                >
                  <div className="flex items-center justify-between text-slate-500">
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      {fb.userName || `Học viên #${idx + 1}`}
                    </span>
                    <span className="text-[11px]">
                      {new Date(fb.createdAt).toLocaleDateString("vi-VN", {
                        hour: "2-digit",
                        minute: "2-digit",
                        day: "2-digit",
                        month: "2-digit",
                        year: "numeric",
                      })}
                    </span>
                  </div>
                  <p className="text-slate-700 dark:text-slate-300 leading-relaxed font-medium">
                    {fb.learnerFeedback || "Học viên không để lại lời bình bổ sung."}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ══════════════════════════════════════════════════════════════
            CỘT PHẢI (4 / 12): ACTION CONSOLE & THÔNG TIN BÁO CÁO
        ══════════════════════════════════════════════════════════════ */}
        <div className="lg:col-span-4 space-y-4">
          {/* HỘP ĐIỀU KHIỂN TÁC VỤ (ACTION CONSOLE) */}
          <div className="bg-white dark:bg-[#151f28] border border-slate-200/90 dark:border-slate-800 rounded-2xl p-5 space-y-4 shadow-xs">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Bảng Thẩm Định &amp; Xử Lý
            </h2>

            {/* 1. KHI VÉ LÀ PENDING: CHỈ SHOW DUY NHẤT 1 NÚT TIẾP NHẬN THẨM ĐỊNH */}
            {report.status === "Pending" && (
              <div className="space-y-3 pt-1">
                <button
                  type="button"
                  onClick={handleClaimInReview}
                  disabled={isActionLoading}
                  className="w-full py-2.5 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-all shadow-xs cursor-pointer disabled:opacity-60 text-center"
                >
                  {isActionLoading ? "Đang xử lý..." : "Tiếp nhận thẩm định"}
                </button>
              </div>
            )}

            {/* 2. KHI VÉ LÀ IN_REVIEW: MỚI SHOW CHI TIẾT GHI CHÚ VÀ CÁC THAO TÁC XỬ LÝ */}
            {report.status === "InReview" && (
              <div className="space-y-3.5 pt-1">
                {/* Ô nhập ghi chú gửi học viên / giải trình */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                      Ghi chú giải trình / phản hồi: <span className="text-rose-500">*</span>
                    </label>
                    {noteError && (
                      <span className="text-[11px] font-semibold text-rose-500">
                        Bắt buộc nhập
                      </span>
                    )}
                  </div>
                  <textarea
                    value={curatorNotes}
                    onChange={(e) => {
                      setCuratorNotes(e.target.value);
                      if (noteError && e.target.value.trim()) {
                        setNoteError(null);
                      }
                    }}
                    disabled={isActionLoading}
                    placeholder="Nhập phương án đã sửa đổi hoặc lý do bác bỏ..."
                    rows={3}
                    className={`w-full p-3 rounded-xl border text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none transition-all resize-none ${
                      noteError
                        ? "border-rose-500 ring-2 ring-rose-500/20 bg-rose-50/20 dark:bg-rose-950/20"
                        : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 focus:ring-2 focus:ring-[#5B8267]/30 focus:border-[#5B8267]"
                    }`}
                  />
                  {noteError ? (
                    <div className="flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400 font-semibold animate-in fade-in">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      <span>{noteError}</span>
                    </div>
                  ) : (
                    <p className="text-[11px] text-slate-400">
                      Ghi chú này là bắt buộc và sẽ được lưu vào lịch sử xử lý của hệ thống.
                    </p>
                  )}
                </div>

                <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={handleResolve}
                    disabled={isActionLoading}
                    className="w-full py-2.5 px-3 rounded-xl bg-[#5B8267] hover:bg-[#4a6b54] text-white text-xs font-bold transition-all shadow-xs cursor-pointer disabled:opacity-60 text-center"
                  >
                    {isActionLoading ? "Đang xử lý..." : "Tiếp thu & Đã sửa lỗi"}
                  </button>

                  {!isRejectConfirming ? (
                    <button
                      type="button"
                      onClick={() => {
                        if (!curatorNotes.trim()) {
                          setNoteError("Vui lòng nhập lý do bác bỏ trước khi đóng vé báo cáo.");
                          toast.error("Vui lòng nhập lý do bác bỏ báo cáo này.");
                          return;
                        }
                        setNoteError(null);
                        setIsRejectConfirming(true);
                      }}
                      disabled={isActionLoading}
                      className="w-full py-2 px-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/20 text-xs font-semibold text-slate-600 dark:text-slate-400 transition-all cursor-pointer"
                    >
                      Bác bỏ báo cáo
                    </button>
                  ) : (
                    <div className="p-3 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 space-y-2 animate-in fade-in">
                      <p className="text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                        Xác nhận bác bỏ báo cáo này? Thao tác này sẽ đóng vé vĩnh viễn và reset bộ đếm cộng dồn về 0.
                      </p>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setIsRejectConfirming(false)}
                          className="flex-1 py-1.5 px-2 rounded-lg text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium cursor-pointer"
                        >
                          Hủy
                        </button>
                        <button
                          type="button"
                          onClick={handleConfirmReject}
                          disabled={isActionLoading}
                          className="flex-1 py-1.5 px-2 rounded-lg text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white shadow-xs cursor-pointer"
                        >
                          Xác nhận
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 3. KHI VÉ ĐÃ ĐÓNG (RESOLVED / DISMISSED) */}
            {report.status === "Resolved" && (
              <div className="space-y-3">
                {curatorNotes && (
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 space-y-1 text-xs">
                    <span className="font-bold text-slate-600 dark:text-slate-300 block">
                      Ghi chú giải trình:
                    </span>
                    <p className="text-slate-800 dark:text-slate-200 leading-relaxed">
                      {curatorNotes}
                    </p>
                  </div>
                )}
                <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 text-xs text-emerald-800 dark:text-emerald-300 font-semibold text-center space-y-1">
                  <CheckCircle2 className="w-5 h-5 mx-auto text-emerald-600" />
                  <p>Báo cáo này đã được xử lý hoàn tất</p>
                </div>
              </div>
            )}

            {report.status === "Dismissed" && (
              <div className="space-y-3">
                {curatorNotes && (
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 space-y-1 text-xs">
                    <span className="font-bold text-slate-600 dark:text-slate-300 block">
                      Lý do bác bỏ:
                    </span>
                    <p className="text-slate-800 dark:text-slate-200 leading-relaxed">
                      {curatorNotes}
                    </p>
                  </div>
                )}
                <div className="p-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 font-semibold text-center space-y-1">
                  <XCircle className="w-5 h-5 mx-auto text-slate-400" />
                  <p>Báo cáo này đã bị bác bỏ và đóng vé vĩnh viễn</p>
                </div>
              </div>
            )}
          </div>

          {/* THÔNG TIN CHI TIẾT BÁO CÁO (META CARD) */}
          <div className="bg-white dark:bg-[#151f28] border border-slate-200/90 dark:border-slate-800 rounded-2xl p-5 space-y-3 shadow-xs text-xs">
            <h3 className="font-bold text-slate-900 dark:text-white text-xs uppercase tracking-wider">
              Thông tin báo cáo
            </h3>

            <div className="space-y-2">
              <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500">Mã vé:</span>
                <div className="flex items-center gap-1.5">
                  <span className="font-mono font-bold text-slate-800 dark:text-slate-200">{ticketCode}</span>
                  <button
                    type="button"
                    onClick={() => handleCopy(ticketCode)}
                    className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors cursor-pointer"
                    title="Sao chép mã vé"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500">Đối tượng:</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">{targetInfo.label}</span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500">Loại lỗi:</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">{categoryLabel}</span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500">Số lượt phản hồi:</span>
                <span className="font-bold text-[#5B8267] dark:text-[#84b291]">{report.reportCount} lượt</span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500">Ngày tạo:</span>
                <span className="text-slate-700 dark:text-slate-300">
                  {new Date(report.createdAt).toLocaleDateString("vi-VN", {
                    day: "2-digit",
                    month: "2-digit",
                    year: "numeric",
                  })}
                </span>
              </div>
              {report.resolvedAt && (
                <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-slate-500">Ngày giải quyết:</span>
                  <span className="text-slate-700 dark:text-slate-300">
                    {new Date(report.resolvedAt).toLocaleDateString("vi-VN", {
                      day: "2-digit",
                      month: "2-digit",
                      year: "numeric",
                    })}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      <Toaster position="top-right" />
    </div>
  );
}
