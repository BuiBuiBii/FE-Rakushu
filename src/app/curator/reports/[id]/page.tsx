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
  BookOpen,
  ExternalLink,
  MessageSquare,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
} from "lucide-react";
import toast, { Toaster } from "react-hot-toast";
import { curationApi } from "@/api/curation.api";
import { CuratorReportDetailDto, TargetType } from "@/types/curation";
import { CuratorReportStatusBadge } from "@/components/curator/curator-report-status-badge";
import { getApiErrorMessage } from "@/lib/api-error";

function formatTargetType(targetType: TargetType): { label: string; icon: React.ElementType } {
  switch (targetType) {
    case "BankQuestion":
      return { label: "Ngân hàng câu hỏi", icon: HelpCircle };
    case "LearningUnit":
      return { label: "Đơn vị học / Video", icon: Video };
    case "KnowledgeMeaning":
      return { label: "Từ vựng & Ý nghĩa", icon: BookOpen };
    default:
      return { label: targetType, icon: HelpCircle };
  }
}

function formatCategoryVietnamese(category: string): string {
  const map: Record<string, string> = {
    WrongAnswerKey: "Đáp án sai",
    WrongExplanation: "Giải thích sai",
    DuplicateOptions: "Lựa chọn trùng lặp",
    TypoOrFormatError: "Sai chính tả / định dạng",
    TypingEvaluationError: "Lỗi chấm bài gõ",
    AudioVideoSync: "Lệch âm thanh & video",
    CutoffContext: "Lệch mốc thời gian / cắt cụt",
    IncorrectMatching: "Gán nhầm từ vựng",
    GrammarError: "Lỗi ngữ pháp",
    UnclearMeaning: "Nghĩa tiếng Việt chưa chuẩn",
    inappropriate_context: "Không hợp ngữ cảnh",
    Typo: "Lỗi chính tả",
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
          {report.targetType === "BankQuestion" && report.questionContext && (
            <div className="bg-white dark:bg-[#151f28] border border-slate-200/90 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs space-y-4 p-5 sm:p-6">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                  Câu hỏi kiểm tra SRS
                </span>
                <span className="text-xs font-medium text-slate-500">
                  Loại: {report.questionContext.questionTypeCode}
                </span>
              </div>

              <div className="text-base font-bold text-slate-900 dark:text-white p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 leading-relaxed font-japanese">
                {report.questionContext.question}
              </div>

              {/* Danh sách phương án lựa chọn */}
              <div className="space-y-2">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                  Các phương án lựa chọn:
                </span>
                <div className="grid grid-cols-1 gap-2">
                  {(report.questionContext.answers || []).map((ans, idx) => {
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

                    const correctAnswer = report.questionContext?.correctAnswer || "";
                    const isCorrect =
                      correctAnswer !== "" &&
                      (ansId.trim().toLowerCase() === correctAnswer.trim().toLowerCase() ||
                        ansText.trim().toLowerCase() === correctAnswer.trim().toLowerCase());

                    return (
                      <div
                        key={idx}
                        className={`p-3 rounded-xl border flex items-center justify-between text-xs font-medium transition-all ${
                          isCorrect
                            ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 font-semibold"
                            : "bg-white dark:bg-[#151f28] border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200"
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`w-6 h-6 rounded-lg flex items-center justify-center font-bold text-xs ${
                              isCorrect
                                ? "bg-emerald-600 text-white"
                                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                            }`}
                          >
                            {ansId}
                          </span>
                          <span className="font-japanese text-sm">{ansText}</span>
                        </div>
                        {isCorrect && (
                          <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-100/70 dark:bg-emerald-900/60 px-2 py-0.5 rounded-md">
                            Đáp án hệ thống
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Giải thích câu hỏi */}
              {report.questionContext.explanation && (
                <div className="p-3.5 rounded-xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-900/50 space-y-1 text-xs">
                  <span className="font-bold text-amber-900 dark:text-amber-300 block">
                    Giải thích hiện tại:
                  </span>
                  <p className="text-slate-800 dark:text-slate-200 leading-relaxed">
                    {report.questionContext.explanation}
                  </p>
                </div>
              )}

              {/* Shortcut sang Question Bank Studio */}
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                <Link
                  href={`/curator/question-bank/${report.questionContext.id}`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-[#5B8267]" />
                  <span>Mở chỉnh sửa trong Question Bank</span>
                </Link>
              </div>
            </div>
          )}

          {/* ──────────────────────────────────────────────────────────
              LAYOUT 2: VIDEO & PHỤ ĐỀ (LearningUnit)
          ────────────────────────────────────────────────────────── */}
          {report.targetType === "LearningUnit" && report.videoContext && (
            <div className="bg-white dark:bg-[#151f28] border border-slate-200/90 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs space-y-4 p-5 sm:p-6">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="space-y-0.5">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200 block">
                    Ngữ cảnh Video bài học
                  </span>
                  <p className="text-xs font-semibold text-[#5B8267] dark:text-[#7ba989]">
                    {report.videoContext.videoTitle}
                  </p>
                </div>
                <div className="inline-flex items-center gap-1 font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  <span>{report.videoContext.videoTimestampFormatted}</span>
                </div>
              </div>

              {/* Khối lời thoại tiếng Nhật & phụ đề tiếng Việt */}
              <div className="space-y-3">
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 space-y-1.5">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                    Lời thoại tiếng Nhật gốc:
                  </span>
                  <p className="font-japanese text-base font-bold text-slate-900 dark:text-white leading-relaxed">
                    {report.videoContext.originalSubtitleJp}
                  </p>
                </div>

                {report.videoContext.originalSubtitleVn && (
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 space-y-1 text-xs">
                    <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                      Bản dịch tiếng Việt hiện tại:
                    </span>
                    <p className="text-slate-800 dark:text-slate-200 leading-relaxed font-medium">
                      {report.videoContext.originalSubtitleVn}
                    </p>
                  </div>
                )}

                {report.videoContext.expression && (
                  <div className="p-3 rounded-xl bg-[#5B8267]/10 dark:bg-[#5B8267]/20 border border-[#5B8267]/30 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[#5B8267] dark:text-emerald-400">Từ vựng mục tiêu:</span>
                      <span className="font-japanese font-bold text-slate-900 dark:text-white">
                        {report.videoContext.expression}
                      </span>
                    </div>
                    {report.videoContext.meaning && (
                      <span className="text-slate-600 dark:text-slate-300 italic">
                        {report.videoContext.meaning}
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Shortcut sang Video Studio */}
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                <Link
                  href={`/curator/videos/${report.videoContext.videoId}`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-[#5B8267]" />
                  <span>Mở căn chỉnh trong Video Studio</span>
                </Link>
              </div>
            </div>
          )}

          {/* ──────────────────────────────────────────────────────────
              LAYOUT 3: TỪ VỰNG & Ý NGHĨA (KnowledgeMeaning)
          ────────────────────────────────────────────────────────── */}
          {report.targetType === "KnowledgeMeaning" && report.meaningContext && (
            <div className="bg-white dark:bg-[#151f28] border border-slate-200/90 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs space-y-4 p-5 sm:p-6">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                  Từ vựng &amp; Thuật ngữ
                </span>
                <span className="text-xs font-medium text-slate-500">Từ điển hệ thống</span>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 space-y-2">
                <div className="flex items-baseline gap-3">
                  <span className="font-japanese text-2xl font-bold text-slate-900 dark:text-white">
                    {report.meaningContext.expression}
                  </span>
                  {report.meaningContext.reading && (
                    <span className="text-sm font-japanese text-[#5B8267] font-semibold">
                      ({report.meaningContext.reading})
                    </span>
                  )}
                </div>
                <div className="text-sm text-slate-800 dark:text-slate-200 font-medium pt-1">
                  <span className="font-bold text-slate-500 mr-2">Nghĩa hiện tại:</span>
                  {report.meaningContext.meaning}
                </div>
              </div>

              {/* Shortcut sang Dictionary Studio */}
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                <Link
                  href="/curator/dictionary"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-[#5B8267]" />
                  <span>Mở Quản lý Từ điển</span>
                </Link>
              </div>
            </div>
          )}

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
