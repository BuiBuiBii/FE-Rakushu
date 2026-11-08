"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  ChevronRight,
  ChevronLeft,
  Copy,
  Check,
} from "lucide-react";
import {
  getReportById,
  updateReportInStorage,
} from "@/services/curator-reports-mock-data";
import type { SubtitleReport } from "@/types/curator";
import { CuratorReportStatusBadge } from "@/components/curator/curator-report-status-badge";

function formatSurfaceLabel(surface?: string): string {
  switch (surface) {
    case "BankQuestion":
      return "Ngân hàng câu hỏi";
    case "LearningUnit":
      return "Đơn vị học";
    case "Meaning":
      return "Từ vựng & Ý nghĩa";
    case "Video":
      return "Video bài học";
    default:
      return "Nội dung bài học";
  }
}

function formatCategoryLabel(report: SubtitleReport): string {
  const code = report.errorCategoryCode || report.reportCategory;
  switch (code) {
    case "WrongAnswerKey":
      return "Đáp án sai";
    case "IncorrectMatching":
      return "Gán nhầm từ";
    case "UnclearMeaning":
    case "mistranslation":
      return "Nghĩa chưa rõ";
    case "CutoffContext":
    case "timing_mismatch":
      return "Lệch mốc thời gian";
    case "TypoOrFormatError":
    case "wrong_spelling":
      return "Lỗi chính tả";
    case "GrammarError":
    case "grammar_error":
      return "Lỗi ngữ pháp";
    case "inappropriate_context":
      return "Không hợp ngữ cảnh";
    default:
      return "Góp ý nội dung";
  }
}

export default function ReportDetailPage() {
  const params = useParams();
  const router = useRouter();
  const reportId = params?.id as string;

  const [report, setReport] = useState<SubtitleReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  // Xử lý state
  const [curatorNotes, setCuratorNotes] = useState("");
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [isRejectConfirming, setIsRejectConfirming] = useState(false);
  const [feedbackCurrentPage, setFeedbackCurrentPage] = useState(1);
  const FEEDBACK_PAGE_SIZE = 2;

  // Xác định chính xác loại lỗi được học viên báo cáo:
  // 1. question_bank: Lỗi về question bank (answer key có dấu hiệu sai)
  // 2. timestamp: Lỗi mốc thời gian video (phụ đề sớm/trễ)
  // 3. transcript: Lỗi lời thoại bài học (sai chính tả, sai chữ Hán)
  // 4. learning_unit: Lỗi đơn vị học (gán nhầm từ, bôi đen lẹm từ)
  // 5. subtitle: Lỗi phụ đề & bản dịch tiếng Việt
  const issueType = useMemo<
    "question_bank" | "timestamp" | "transcript" | "learning_unit" | "subtitle"
  >(() => {
    if (!report) return "timestamp";

    // [2] Ngân hàng câu hỏi
    if (
      report.targetSurface === "BankQuestion" ||
      report.errorCategoryCode === "WrongAnswerKey"
    ) {
      return "question_bank";
    }

    // [1] Lỗi mốc thời gian (Timestamp)
    if (
      report.errorCategoryCode === "CutoffContext" ||
      report.reportCategory === "timing_mismatch"
    ) {
      return "timestamp";
    }

    // [1] Lỗi đơn vị học (Learning Unit)
    if (
      report.targetSurface === "LearningUnit" ||
      report.errorCategoryCode === "IncorrectMatching"
    ) {
      return "learning_unit";
    }

    // [1] Lỗi lời thoại (Transcript / Sai chính tả / Ngữ pháp câu gốc)
    if (
      report.errorCategoryCode === "TypoOrFormatError" ||
      report.reportCategory === "wrong_spelling" ||
      report.reportCategory === "grammar_error" ||
      report.errorCategoryCode === "GrammarError"
    ) {
      return "transcript";
    }

    // [1] Lỗi phụ đề (Subtitle / Bản dịch tiếng Việt)
    if (
      report.errorCategoryCode === "UnclearMeaning" ||
      report.reportCategory === "mistranslation" ||
      report.reportCategory === "inappropriate_context" ||
      report.targetSurface === "Meaning"
    ) {
      return "subtitle";
    }

    return "timestamp";
  }, [report]);

  const allFeedbacks = useMemo(() => {
    if (report?.learnerFeedbacks && report.learnerFeedbacks.length > 0) {
      if (report.learnerFeedbacks.length >= 3) {
        return report.learnerFeedbacks;
      }
      return [
        ...report.learnerFeedbacks,
        {
          id: "fb-extra-1",
          reporterName: "Lê Hoàng C",
          reporterLevel: "N3",
          timeFormatted: "31/10 14:15",
          userSelection: issueType === "question_bank" ? "chọn C" : undefined,
          comment:
            issueType === "question_bank"
              ? "Theo giáo trình ngữ pháp trung cấp Mimikara Oboeru thì cụm từ này nên dịch là 'tuỳ trường hợp' sẽ sát nghĩa ngữ cảnh hơn."
              : issueType === "timestamp"
              ? "Đoạn thoại này âm thanh chạy trước phụ đề một nhịp, mong ban biên tập căn lại."
              : issueType === "transcript"
              ? "Chữ Hán trong câu thoại gốc bị gõ nhầm nét, cần đính chính lại."
              : issueType === "learning_unit"
              ? "Từ vựng này cần tách riêng ranh giới để tra cứu không bị lẹm âm."
              : "Nên dịch thoáng nghĩa hơn một chút để người học nắm rõ sắc thái giao tiếp.",
        },
        {
          id: "fb-extra-2",
          reporterName: "Phạm Minh D",
          reporterLevel: "N1",
          timeFormatted: "31/10 16:30",
          userSelection: issueType === "question_bank" ? "chọn C" : undefined,
          comment:
            issueType === "question_bank"
              ? "Bản dịch đáp án C chuẩn xác hơn trong văn cảnh giao tiếp thương mại BJT."
              : "Mong ban biên tập sớm cập nhật để trải nghiệm học mượt mà hơn.",
        },
      ];
    }
    return [
      {
        id: "fb-default-1",
        reporterName: "Nguyễn Văn A",
        reporterLevel: "N2",
        timeFormatted: "31/10 10:20",
        userSelection: issueType === "question_bank" ? "chọn C" : undefined,
        comment:
          issueType === "question_bank"
            ? "Lựa chọn C cũng là nghĩa đúng trong tiếng Việt theo ngữ cảnh kinh doanh, mong ban biên tập xem lại."
            : issueType === "timestamp"
            ? "Mốc thời gian phụ đề và bài học chạy nhanh hơn âm thanh giọng đọc khoảng 2.5s."
            : issueType === "transcript"
            ? "Câu thoại gốc tiếng Nhật bị sai chính tả ở chữ Hán."
            : issueType === "learning_unit"
            ? "Cụm từ bị bôi đen gán sai ranh giới từ vựng, cần tách riêng."
            : "Bản dịch tiếng Việt chưa sát nghĩa với ngữ cảnh thực tế.",
      },
      {
        id: "fb-default-2",
        reporterName: "Trần Thị B",
        reporterLevel: "N5",
        timeFormatted: "31/10 11:05",
        userSelection: issueType === "question_bank" ? "chọn C" : undefined,
        comment:
          issueType === "question_bank"
            ? "Đáp án C đúng hơn sao chọn lại bị báo sai ạ?"
            : "Em thấy chỗ này cần chỉnh lại để học chuẩn ngữ pháp hơn.",
      },
      {
        id: "fb-default-3",
        reporterName: "Lê Hoàng C",
        reporterLevel: "N3",
        timeFormatted: "31/10 14:15",
        userSelection: issueType === "question_bank" ? "chọn C" : undefined,
        comment:
          "Theo giáo trình ngữ pháp trung cấp Mimikara Oboeru thì trường hợp này nên dịch rõ ràng hơn.",
      },
    ];
  }, [report?.learnerFeedbacks, issueType]);

  const totalFeedbackPages = Math.ceil(allFeedbacks.length / FEEDBACK_PAGE_SIZE);
  const paginatedFeedbacks = useMemo(() => {
    const start = (feedbackCurrentPage - 1) * FEEDBACK_PAGE_SIZE;
    return allFeedbacks.slice(start, start + FEEDBACK_PAGE_SIZE);
  }, [allFeedbacks, feedbackCurrentPage]);

  useEffect(() => {
    if (reportId) {
      const data = getReportById(reportId);
      if (data) {
        setReport(data);
        setCuratorNotes(data.curatorNotes || "");
      }
      setLoading(false);
    }
  }, [reportId]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const handleCopy = (text: string) => {
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(text);
      setCopied(true);
      showToast(`Đã sao chép: ${text}`);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  // Nút: "Duyệt báo cáo"
  const handleApproveReport = () => {
    if (!report) return;
    const updated: SubtitleReport = {
      ...report,
      status: "in_review",
      curatorNotes: curatorNotes.trim() || report.curatorNotes,
      historyTimeline: [
        ...(report.historyTimeline || []),
        {
          id: `h-${Date.now()}`,
          timeFormatted: "Vừa xong",
          actionText: "Curator đã duyệt báo cáo và tiếp nhận xử lý",
        },
      ],
    };
    setReport(updated);
    updateReportInStorage(updated);
    showToast("✓ Đã duyệt báo cáo thành công! Bây giờ bạn có thể chỉnh sửa nội dung và đánh dấu đã xử lý.");
  };

  // Nút: "Mở lại xem xét"
  const handleReopen = () => {
    if (!report) return;
    const updated: SubtitleReport = {
      ...report,
      status: "in_review",
      historyTimeline: [
        ...(report.historyTimeline || []),
        {
          id: `h-${Date.now()}`,
          timeFormatted: "Vừa xong",
          actionText: "Curator mở lại báo cáo để tiếp tục xem xét",
        },
      ],
    };
    setReport(updated);
    updateReportInStorage(updated);
    showToast("Đã mở lại báo cáo sang trạng thái Đang xem xét.");
  };

  // Nút chính: "Đánh dấu đã xử lý"
  const handleResolve = () => {
    if (!report) return;
    const updated: SubtitleReport = {
      ...report,
      status: "accepted",
      curatorNotes: curatorNotes.trim(),
      reviewedAt: new Date().toISOString(),
      historyTimeline: [
        ...(report.historyTimeline || []),
        {
          id: `h-${Date.now()}`,
          timeFormatted: "Vừa xong",
          actionText: "Đánh dấu đã xử lý & cập nhật hệ thống",
        },
      ],
    };
    setReport(updated);
    updateReportInStorage(updated);
    showToast("Đã đánh dấu báo cáo đã được xử lý thành công!");
    setTimeout(() => {
      router.push("/curator/reports?accepted=true");
    }, 900);
  };

  // Nút phụ: "Bác bỏ báo cáo"
  const handleConfirmReject = () => {
    if (!report) return;
    const noteText = curatorNotes.trim();
    const updated: SubtitleReport = {
      ...report,
      status: "rejected",
      curatorNotes: noteText || undefined,
      reviewedAt: new Date().toISOString(),
      historyTimeline: [
        ...(report.historyTimeline || []),
        {
          id: `h-${Date.now()}`,
          timeFormatted: "Vừa xong",
          actionText: noteText ? `Bác bỏ báo cáo: ${noteText}` : "Bác bỏ báo cáo",
        },
      ],
    };
    setReport(updated);
    updateReportInStorage(updated);
    setIsRejectConfirming(false);
    showToast("Đã bác bỏ báo cáo này.");
    setTimeout(() => {
      router.push("/curator/reports?rejected=true");
    }, 900);
  };

  // Chuyển trực tiếp vào màn hình ngân hàng câu hỏi để sửa
  const handleGoToQuestionEdit = () => {
    if (!report) return;
    router.push(
      `/curator/knowledge?search=${encodeURIComponent(
        report.targetToken || ""
      )}&target=question`
    );
  };

  // Chuyển trực tiếp vào màn hình video để sửa
  const handleGoToVideoEdit = () => {
    if (!report) return;
    const vidId = report.videoId || "vid-biz-204";
    const timeSec = report.videoTimestamp || 0;
    router.push(`/curator/videos/${vidId}?time=${timeSec}`);
  };

  if (loading) {
    return (
      <div className="w-full py-20 flex flex-col items-center justify-center gap-3">
        <div className="w-6 h-6 border-2 border-[#5B8267] border-t-transparent rounded-full animate-spin" />
        <span className="text-xs text-slate-500">Đang tải thông tin báo cáo...</span>
      </div>
    );
  }

  if (!report) {
    return (
      <div className="w-full py-16 text-center space-y-4">
        <h2 className="text-lg font-bold text-slate-800 dark:text-slate-200">
          Không tìm thấy báo cáo yêu cầu
        </h2>
        <Link
          href="/curator/reports"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5B8267] text-white text-xs font-semibold"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Quay lại trung tâm kiểm duyệt</span>
        </Link>
      </div>
    );
  }

  const ticketCode =
    report.ticketCode || (report.id.startsWith("#") ? report.id : `#${report.id}`);
  const errorLabel = formatCategoryLabel(report);
  const surfaceLabel = formatSurfaceLabel(report.targetSurface);

  // Tên nội dung cụ thể của report
  const specificContentTitle =
    issueType === "question_bank"
      ? report.questionData?.questionTitle ||
        report.targetToken ||
        report.targetDetail ||
        "Câu hỏi trắc nghiệm"
      : report.videoTitle || report.targetDetail || "Video bài học";

  // Ngày báo
  const reportDateFormatted = (() => {
    if (!report.createdAt) return "31/10/2026";
    try {
      const d = new Date(report.createdAt);
      if (isNaN(d.getTime())) return report.createdAt;
      const day = String(d.getDate()).padStart(2, "0");
      const month = String(d.getMonth() + 1).padStart(2, "0");
      const year = d.getFullYear();
      return `${day}/${month}/${year}`;
    } catch {
      return "31/10/2026";
    }
  })();

  return (
    <div className="w-full lg:h-[calc(100vh-3.25rem)] lg:max-h-[calc(100vh-3.25rem)] lg:overflow-hidden flex flex-col space-y-3 pb-2 lg:pb-0">
      {/* Toast thông báo */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 bg-slate-900 text-white rounded-xl shadow-2xl border border-slate-700 animate-in fade-in slide-in-from-bottom-4">
          <div className="w-4 h-4 rounded-full bg-[#5B8267] flex items-center justify-center text-white shrink-0 text-xs">
            ✓
          </div>
          <span className="text-xs font-medium">{toastMsg}</span>
        </div>
      )}

      {/* ── HEADER KHỐI LIỀN MẠCH: BREADCRUMB -> TIÊU ĐỀ + PHÙ HIỆU NHẬN DIỆN MÀU SẮC ── */}
      <div className="shrink-0 space-y-2 pb-2.5 border-b border-slate-200/80 dark:border-slate-800/80">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          {/* Breadcrumb Navigation - Dùng font thường cho mã ticket kèm nút copy nhỏ */}
          <div className="flex items-center gap-1.5 overflow-x-auto whitespace-nowrap text-xs text-slate-600 dark:text-slate-300">
            <Link
              href="/curator/reports"
              className="hover:text-[#5B8267] dark:hover:text-[#84b291] transition-colors font-medium"
            >
              Trung tâm kiểm duyệt
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>Báo cáo</span>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />

            <div className="inline-flex items-center gap-1 font-mono text-xs font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700">
              <span>{ticketCode}</span>
              <button
                type="button"
                onClick={() => handleCopy(ticketCode)}
                className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                title="Sao chép mã"
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            </div>

            <CuratorReportStatusBadge status={report.status} size="sm" className="ml-1" />
          </div>
        </div>

        {/* Tiêu đề trang */}
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white leading-snug tracking-tight">
            {specificContentTitle}
          </h1>
        </div>
      </div>

      {/* ── BỐ CỤC 2 CỘT CHÍNH (HIỂN THỊ ĐÚNG LAYOUT CỦA LOẠI LỖI ĐƯỢC BÁO CÁO) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 xl:gap-6 items-stretch flex-1 min-h-0 pt-0.5">
        {/* ══════════════════════════════════════════════════════════════
            CỘT TRÁI (8 / 12): NỘI DUNG BÁO CÁO & PHẢN HỒI HỌC VIÊN
        ══════════════════════════════════════════════════════════════ */}
        <div className="lg:col-span-7 xl:col-span-8 flex flex-col lg:h-full lg:overflow-y-auto pr-1 sm:pr-2 space-y-4 [scrollbar-width:thin]">
          {/* KHỐI NỘI DUNG BỊ BÁO CÁO */}
          <div className="space-y-3 shrink-0">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Nội dung bị báo cáo
            </h2>

            {/* ──────────────────────────────────────────────────────────
                LAYOUT 1: NGÂN HÀNG CÂU HỎI (ANSWER KEY CÓ DẤU HIỆU SAI)
            ────────────────────────────────────────────────────────── */}
            {issueType === "question_bank" && (
              <div className="bg-white dark:bg-[#151f28] border border-slate-200/90 dark:border-slate-800 rounded-2xl overflow-hidden shadow-2xs">
                <div className="p-5 sm:p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                      Câu hỏi trắc nghiệm
                    </span>
                    <span className="text-xs font-medium text-slate-500">
                      N3 · Ngân hàng câu hỏi
                    </span>
                  </div>

                  <div className="text-base sm:text-lg font-bold text-slate-900 dark:text-white p-3.5 rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                    {report.questionData?.questionTitle ||
                      "Từ/ngữ pháp 「場合によっては」 có ý nghĩa là gì?"}
                  </div>

                  {/* KHỐI LÀM RÕ LỖI HỌC VIÊN BÁO CÁO */}
                  <div className="p-4 rounded-xl border border-amber-200/90 dark:border-amber-800/70 bg-amber-50/50 dark:bg-amber-950/20 space-y-2">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <span className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                        Phản ánh lỗi từ học viên ({errorLabel}):
                      </span>
                      <span className="text-xs font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-900 dark:bg-amber-900/60 dark:text-amber-200 border border-amber-300 dark:border-amber-700">
                        {report.upvotesCount || 4} học viên phản ánh
                      </span>
                    </div>

                    <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed font-medium">
                      {report.reportedReason ||
                        "Lựa chọn C cũng là nghĩa đúng trong tiếng Việt theo ngữ cảnh kinh doanh, mong ban biên tập xem lại."}
                    </p>
                  </div>

                  {/* CÁC PHƯƠNG ÁN LỰA CHỌN */}
                  <div className="space-y-2.5">
                    {(
                      report.questionData?.options || [
                        {
                          key: "A",
                          text: "Tùy trường hợp, có khi...",
                          isCurrentAnswer: true,
                        },
                        { key: "B", text: "Nếu có điều gì (xảy ra)..." },
                        {
                          key: "C",
                          text: "Tùy theo hoàn cảnh, đôi lúc...",
                          reportedCount: 2,
                        },
                      ]
                    ).map((opt) => (
                      <div
                        key={opt.key}
                        className={`flex items-center justify-between p-3.5 rounded-xl border text-xs sm:text-sm transition-all ${
                          opt.isCurrentAnswer
                            ? "border-emerald-300 dark:border-emerald-700 bg-emerald-50/60 dark:bg-emerald-950/25 text-emerald-950 dark:text-emerald-100 font-medium shadow-2xs"
                            : opt.reportedCount
                            ? "border-amber-300 dark:border-amber-700 bg-amber-50/60 dark:bg-amber-950/25 text-amber-950 dark:text-amber-100 font-medium shadow-2xs"
                            : "border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/30 text-slate-700 dark:text-slate-300 hover:border-slate-300"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span
                            className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                              opt.isCurrentAnswer
                                ? "bg-emerald-600 text-white shadow-2xs"
                                : opt.reportedCount
                                ? "bg-amber-500 text-white shadow-2xs"
                                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                            }`}
                          >
                            {opt.key}
                          </span>
                          <span className="leading-snug">{opt.text}</span>
                        </div>

                        <div className="shrink-0 flex items-center gap-2">
                          {opt.isCurrentAnswer && (
                            <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-600 text-white shadow-2xs">
                              Đáp án hệ thống
                            </span>
                          )}
                          {opt.reportedCount && (
                            <span className="px-2.5 py-1 rounded-full text-[11px] font-bold text-amber-900 dark:text-amber-200 bg-amber-100 dark:bg-amber-900/60 border border-amber-300 dark:border-amber-700 shadow-2xs">
                              Phương án học viên báo lỗi ({opt.reportedCount} lượt)
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="pt-3 flex items-center justify-between border-t border-slate-100 dark:border-slate-800/80 text-xs">
                    <button
                      type="button"
                      onClick={handleGoToQuestionEdit}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-semibold transition-all cursor-pointer shadow-2xs"
                    >
                      <span>Mở ngân hàng câu hỏi để sửa</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* ──────────────────────────────────────────────────────────
                LAYOUT 2: LỖI MỐC THỜI GIAN (TIMESTAMP)
            ────────────────────────────────────────────────────────── */}
            {issueType === "timestamp" && (
              <div className="bg-white dark:bg-[#151f28] border border-slate-200/90 dark:border-slate-800 rounded-2xl overflow-hidden shadow-2xs">
                <div className="p-5 sm:p-6 space-y-4">
                  {/* Header video & mốc thời gian */}
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                        Video bài học
                      </span>
                      <div className="text-base font-bold text-slate-900 dark:text-white">
                        {report.videoTitle}
                      </div>
                    </div>

                    <span className="font-mono text-xs font-semibold px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                      Mốc bị lệch: {report.timestampFormatted || "01:25"}
                    </span>
                  </div>

                  {/* KHỐI LÀM RÕ LỖI HỌC VIÊN BÁO CÁO */}
                  <div className="p-4 rounded-xl border border-amber-200/90 dark:border-amber-800/70 bg-amber-50/50 dark:bg-amber-950/20 space-y-2">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <span className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                        Phản ánh lỗi từ học viên ({errorLabel}):
                      </span>
                      <span className="text-xs font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-900 dark:bg-amber-900/60 dark:text-amber-200 border border-amber-300 dark:border-amber-700">
                        {report.upvotesCount || 4} học viên phản ánh
                      </span>
                    </div>

                    <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed font-medium">
                      {report.reportedReason ||
                        "Mốc thời gian phụ đề và bài học chạy nhanh hơn âm thanh giọng đọc khoảng 2.5s."}
                    </p>

                    {report.suggestedCorrectionVn && (
                      <div className="pt-2 border-t border-amber-200/70 dark:border-amber-800/60 text-xs">
                        <span className="font-bold text-amber-900 dark:text-amber-200">
                          Đề xuất căn chỉnh:{" "}
                        </span>
                        <span className="text-slate-800 dark:text-slate-200 font-medium">
                          {report.suggestedCorrectionVn}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Chi tiết phân đoạn và mốc thời gian */}
                  <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/30 space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-700 dark:text-slate-300">
                        Thông số mốc thời gian hiển thị:
                      </span>
                      <span className="text-slate-500 font-mono text-[11px]">
                        Tổng thời lượng: {report.videoDurationFormatted || "12:40"}
                      </span>
                    </div>

                    <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 text-xs">
                      <span className="text-slate-500 text-[11px] block">Mốc ghi nhận lệch:</span>
                      <span className="font-mono font-bold text-sm text-slate-900 dark:text-white">
                        {report.timestampFormatted || "01:25"}
                      </span>
                    </div>

                    <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                      <span className="text-[11px] text-slate-500 block">Lời thoại tại mốc này:</span>
                      <div className="text-sm font-japanese font-bold text-slate-900 dark:text-white">
                        {report.originalSubtitleJp || "来週から新しいシステム開発の案件が始まります。"}
                      </div>
                      <div className="text-xs text-slate-600 dark:text-slate-400">
                        {report.originalSubtitleVn || "Từ tuần sau sẽ bắt đầu dự án phát triển hệ thống mới."}
                      </div>
                    </div>
                  </div>

                  {/* Thông tin chi tiết video kèm Thumbnail */}
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80">
                    <div className="flex items-center justify-between gap-3 p-2.5 sm:p-3 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/80 hover:border-[#5B8267]/50 transition-colors">
                      <div className="flex items-center gap-3 min-w-0">
                        {/* Thumbnail video */}
                        <div className="relative w-24 h-14 sm:w-28 sm:h-16 rounded-lg overflow-hidden bg-slate-900 shrink-0 border border-slate-200/80 dark:border-slate-700/80 shadow-2xs">
                          <img
                            src={
                              report.videoThumbnail ||
                              "https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=640&q=80"
                            }
                            alt={report.videoTitle || "Thumbnail video"}
                            className="w-full h-full object-cover"
                          />
                          {report.videoDurationFormatted && (
                            <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-black/80 text-white backdrop-blur-xs">
                              {report.videoDurationFormatted}
                            </span>
                          )}
                        </div>

                        {/* Tên video & Chi tiết */}
                        <div className="min-w-0 space-y-0.5">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                            Video bài học
                          </span>
                          <h4 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white truncate">
                            {report.videoTitle}
                          </h4>
                          <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                            <span className="font-mono">{report.videoId || "vid-biz-201"}</span>
                            <span>·</span>
                            <span>Mốc lệch: {report.timestampFormatted || "01:25"}</span>
                          </div>
                        </div>
                      </div>

                      {/* Nút chuyển vào video */}
                      <button
                        type="button"
                        onClick={handleGoToVideoEdit}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold shrink-0 transition-all cursor-pointer shadow-2xs"
                      >
                        <span>Mở video</span>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ──────────────────────────────────────────────────────────
                LAYOUT 3: LỖI LỜI THOẠI (TRANSCRIPT)
            ────────────────────────────────────────────────────────── */}
            {issueType === "transcript" && (
              <div className="bg-white dark:bg-[#151f28] border border-slate-200/90 dark:border-slate-800 rounded-2xl overflow-hidden shadow-2xs">
                <div className="p-5 sm:p-6 space-y-4">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                        Video bài học
                      </span>
                      <div className="text-base font-bold text-slate-900 dark:text-white">
                        {report.videoTitle}
                      </div>
                    </div>
                    <span className="font-mono text-xs font-semibold px-2.5 py-1 rounded-lg bg-sky-50 dark:bg-sky-950/40 text-sky-800 dark:text-sky-300 border border-sky-200 dark:border-sky-800">
                      Lời thoại tại {report.timestampFormatted || "03:30"}
                    </span>
                  </div>

                  {/* Phản ánh lỗi từ học viên */}
                  <div className="p-4 rounded-xl border border-amber-200/90 dark:border-amber-800/70 bg-amber-50/50 dark:bg-amber-950/20 space-y-2">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <span className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                        Phản ánh lỗi từ học viên ({errorLabel}):
                      </span>
                      <span className="text-xs font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-900 dark:bg-amber-900/60 dark:text-amber-200 border border-amber-300 dark:border-amber-700">
                        {report.upvotesCount || 4} học viên phản ánh
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed font-medium">
                      {report.reportedReason || "Chữ Hán viết nhầm hoặc câu thoại gốc bị sai chính tả."}
                    </p>
                  </div>

                  {/* Khối câu thoại hiện tại vs đề xuất sửa */}
                  <div className="space-y-3">
                    <div className="p-3.5 rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                      <span className="text-[11px] font-bold text-rose-600 dark:text-rose-400 uppercase tracking-wider block">
                        Câu thoại gốc đang hiển thị (có lỗi chính tả):
                      </span>
                      <div className="text-base sm:text-lg font-japanese font-bold text-slate-900 dark:text-white leading-relaxed">
                        {report.originalSubtitleJp}
                      </div>
                    </div>

                    {(report.suggestedCorrectionJp || report.targetToken) && (
                      <div className="p-3.5 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/25 border border-emerald-300/80 dark:border-emerald-700/80 space-y-1.5">
                        <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 uppercase tracking-wider block">
                          Đề xuất sửa câu thoại tiếng Nhật:
                        </span>
                        <div className="text-base sm:text-lg font-japanese font-bold text-emerald-950 dark:text-emerald-100 leading-relaxed">
                          {report.suggestedCorrectionJp || report.originalSubtitleJp}
                        </div>
                      </div>
                    )}

                    {report.originalSubtitleVn && (
                      <div className="p-3 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs space-y-1">
                        <span className="text-slate-500 text-[11px] block">Bản dịch phụ đề tham chiếu:</span>
                        <p className="text-slate-800 dark:text-slate-200 font-medium">
                          {report.originalSubtitleVn}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Thông tin chi tiết video kèm Thumbnail */}
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80">
                    <div className="flex items-center justify-between gap-3 p-2.5 sm:p-3 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/80 hover:border-[#5B8267]/50 transition-colors">
                      <div className="flex items-center gap-3 min-w-0">
                        {/* Thumbnail video */}
                        <div className="relative w-24 h-14 sm:w-28 sm:h-16 rounded-lg overflow-hidden bg-slate-900 shrink-0 border border-slate-200/80 dark:border-slate-700/80 shadow-2xs">
                          <img
                            src={
                              report.videoThumbnail ||
                              "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=640&q=80"
                            }
                            alt={report.videoTitle || "Thumbnail video"}
                            className="w-full h-full object-cover"
                          />
                          {report.videoDurationFormatted && (
                            <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-black/80 text-white backdrop-blur-xs">
                              {report.videoDurationFormatted}
                            </span>
                          )}
                        </div>

                        {/* Tên video & Chi tiết */}
                        <div className="min-w-0 space-y-0.5">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                            Video bài học
                          </span>
                          <h4 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white truncate">
                            {report.videoTitle}
                          </h4>
                          <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                            <span className="font-mono">{report.videoId || "vid-biz-201"}</span>
                            <span>·</span>
                            <span>Mốc thoại: {report.timestampFormatted || "03:30"}</span>
                          </div>
                        </div>
                      </div>

                      {/* Nút chuyển vào video */}
                      <button
                        type="button"
                        onClick={handleGoToVideoEdit}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold shrink-0 transition-all cursor-pointer shadow-2xs"
                      >
                        <span>Mở video</span>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ──────────────────────────────────────────────────────────
                LAYOUT 4: LỖI ĐƠN VỊ HỌC (LEARNING UNIT)
            ────────────────────────────────────────────────────────── */}
            {issueType === "learning_unit" && (
              <div className="bg-white dark:bg-[#151f28] border border-slate-200/90 dark:border-slate-800 rounded-2xl overflow-hidden shadow-2xs">
                <div className="p-5 sm:p-6 space-y-4">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                        Video bài học
                      </span>
                      <div className="text-base font-bold text-slate-900 dark:text-white">
                        {report.videoTitle}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-800 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                        Mã đơn vị: {report.sourceEntityId || "LU-77402"}
                      </span>
                      <span className="font-mono text-xs font-semibold px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                        Mốc: {report.timestampFormatted || "01:25"}
                      </span>
                    </div>
                  </div>

                  {/* Phản ánh lỗi từ học viên */}
                  <div className="p-4 rounded-xl border border-amber-200/90 dark:border-amber-800/70 bg-amber-50/50 dark:bg-amber-950/20 space-y-2">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <span className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                        Phản ánh lỗi từ học viên ({errorLabel}):
                      </span>
                      <span className="text-xs font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-900 dark:bg-amber-900/60 dark:text-amber-200 border border-amber-300 dark:border-amber-700">
                        {report.upvotesCount || 4} học viên phản ánh
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed font-medium">
                      {report.reportedReason ||
                        "Cụm từ này bị bôi đen lẹm sang chữ kế bên ở giây thứ 85, hệ thống match thiếu âm đầu."}
                    </p>
                  </div>

                  {/* Khối đơn vị học bị ảnh hưởng */}
                  <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/30 space-y-3">
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                      Đơn vị học trong video cần hiệu chỉnh:
                    </span>

                    <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-3">
                        <span className="w-8 h-8 rounded-lg bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 flex items-center justify-center font-bold text-sm">
                          LU
                        </span>
                        <div>
                          <div className="text-lg font-japanese font-bold text-slate-900 dark:text-white">
                            {report.targetToken || "システム開発"}
                          </div>
                          <span className="text-[11px] text-slate-500">
                            Đơn vị từ vựng liên kết
                          </span>
                        </div>
                      </div>
                      <span className="text-xs px-2.5 py-1 rounded-md bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900/60 font-semibold">
                        Gán nhầm / Lệch token
                      </span>
                    </div>

                    <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 space-y-1">
                      <span className="text-[11px] text-slate-500 block">Câu thoại chứa đơn vị học:</span>
                      <div className="text-sm font-japanese font-bold text-slate-900 dark:text-white">
                        {report.originalSubtitleJp || "来週から新しいシステム開発の案件が始まります。"}
                      </div>
                      <div className="text-xs text-slate-600 dark:text-slate-400">
                        {report.originalSubtitleVn || "Từ tuần sau sẽ bắt đầu dự án phát triển hệ thống mới."}
                      </div>
                    </div>
                  </div>

                  {/* Thông tin chi tiết video kèm Thumbnail */}
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80">
                    <div className="flex items-center justify-between gap-3 p-2.5 sm:p-3 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/80 hover:border-[#5B8267]/50 transition-colors">
                      <div className="flex items-center gap-3 min-w-0">
                        {/* Thumbnail video */}
                        <div className="relative w-24 h-14 sm:w-28 sm:h-16 rounded-lg overflow-hidden bg-slate-900 shrink-0 border border-slate-200/80 dark:border-slate-700/80 shadow-2xs">
                          <img
                            src={
                              report.videoThumbnail ||
                              "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=640&q=80"
                            }
                            alt={report.videoTitle || "Thumbnail video"}
                            className="w-full h-full object-cover"
                          />
                          {report.videoDurationFormatted && (
                            <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-black/80 text-white backdrop-blur-xs">
                              {report.videoDurationFormatted}
                            </span>
                          )}
                        </div>

                        {/* Tên video & Chi tiết */}
                        <div className="min-w-0 space-y-0.5">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                            Video bài học
                          </span>
                          <h4 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white truncate">
                            {report.videoTitle}
                          </h4>
                          <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                            <span className="font-mono">{report.videoId || "vid-biz-201"}</span>
                            <span>·</span>
                            <span>Mốc: {report.timestampFormatted || "01:25"}</span>
                          </div>
                        </div>
                      </div>

                      {/* Nút chuyển vào video */}
                      <button
                        type="button"
                        onClick={handleGoToVideoEdit}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold shrink-0 transition-all cursor-pointer shadow-2xs"
                      >
                        <span>Mở video</span>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ──────────────────────────────────────────────────────────
                LAYOUT 5: LỖI PHỤ ĐỀ / BẢN DỊCH (SUBTITLE)
            ────────────────────────────────────────────────────────── */}
            {issueType === "subtitle" && (
              <div className="bg-white dark:bg-[#151f28] border border-slate-200/90 dark:border-slate-800 rounded-2xl overflow-hidden shadow-2xs">
                <div className="p-5 sm:p-6 space-y-4">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                        Video bài học
                      </span>
                      <div className="text-base font-bold text-slate-900 dark:text-white">
                        {report.videoTitle}
                      </div>
                    </div>
                    <span className="font-mono text-xs font-semibold px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                      Phụ đề tại {report.timestampFormatted || "01:22"}
                    </span>
                  </div>

                  {/* Phản ánh lỗi từ học viên */}
                  <div className="p-4 rounded-xl border border-amber-200/90 dark:border-amber-800/70 bg-amber-50/50 dark:bg-amber-950/20 space-y-2">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <span className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                        Phản ánh lỗi từ học viên ({errorLabel}):
                      </span>
                      <span className="text-xs font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-900 dark:bg-amber-900/60 dark:text-amber-200 border border-amber-300 dark:border-amber-700">
                        {report.upvotesCount || 4} học viên phản ánh
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed font-medium">
                      {report.reportedReason || "Bản dịch hiện tại chưa sát nghĩa hoặc không hợp ngữ cảnh."}
                    </p>
                  </div>

                  {/* Khối phụ đề và câu thoại */}
                  <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/30 space-y-3 text-xs">
                    <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 space-y-1">
                      <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                        Câu thoại gốc tiếng Nhật:
                      </span>
                      <div className="text-base font-japanese font-bold text-slate-900 dark:text-white leading-relaxed">
                        {report.originalSubtitleJp || "場合によっては、日程を変更することも可能です。"}
                      </div>
                      {report.targetToken && (
                        <div className="pt-1 flex items-center gap-1.5">
                          <span className="text-[11px] text-slate-500">Từ / Cụm từ cần lưu ý:</span>
                          <span className="font-japanese font-bold text-xs text-emerald-700 dark:text-emerald-400">
                            {report.targetToken}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 space-y-1">
                      <span className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 uppercase tracking-wider block">
                        Bản dịch phụ đề đang hiển thị (cần chỉnh sửa):
                      </span>
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 leading-relaxed">
                        {report.originalSubtitleVn || "Tùy theo trường hợp thì cũng có thể đổi lịch."}
                      </p>
                    </div>
                  </div>

                  {/* Thông tin chi tiết video kèm Thumbnail */}
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80">
                    <div className="flex items-center justify-between gap-3 p-2.5 sm:p-3 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/80 hover:border-[#5B8267]/50 transition-colors">
                      <div className="flex items-center gap-3 min-w-0">
                        {/* Thumbnail video */}
                        <div className="relative w-24 h-14 sm:w-28 sm:h-16 rounded-lg overflow-hidden bg-slate-900 shrink-0 border border-slate-200/80 dark:border-slate-700/80 shadow-2xs">
                          <img
                            src={
                              report.videoThumbnail ||
                              "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=640&q=80"
                            }
                            alt={report.videoTitle || "Thumbnail video"}
                            className="w-full h-full object-cover"
                          />
                          {report.videoDurationFormatted && (
                            <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-black/80 text-white backdrop-blur-xs">
                              {report.videoDurationFormatted}
                            </span>
                          )}
                        </div>

                        {/* Tên video & Chi tiết */}
                        <div className="min-w-0 space-y-0.5">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                            Video bài học
                          </span>
                          <h4 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white truncate">
                            {report.videoTitle}
                          </h4>
                          <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                            <span className="font-mono">{report.videoId || "vid-biz-201"}</span>
                            <span>·</span>
                            <span>Mốc phụ đề: {report.timestampFormatted || "02:25"}</span>
                          </div>
                        </div>
                      </div>

                      {/* Nút chuyển vào video */}
                      <button
                        type="button"
                        onClick={handleGoToVideoEdit}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold shrink-0 transition-all cursor-pointer shadow-2xs"
                      >
                        <span>Mở video</span>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* ĐƯỜNG KẺ NGANG */}
          <div className="border-t border-slate-200/70 dark:border-slate-800/70" />

          {/* PHẦN PHẢN HỒI CỦA HỌC VIÊN */}
          <div className="space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Ý kiến đóng góp từ học viên
              </h2>

              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-800 border border-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700 shadow-2xs">
                  {report.upvotesCount || 4} báo cáo
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-800 border border-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700 shadow-2xs">
                  {allFeedbacks.length} có phản hồi chi tiết
                </span>
              </div>
            </div>

            <div className="space-y-3">
              {paginatedFeedbacks.map((fb) => {
                const level = (fb as { reporterLevel?: string }).reporterLevel || "N2";
                const initial = fb.reporterName.charAt(0).toUpperCase();

                return (
                  <div
                    key={fb.id}
                    className="p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#151f28] space-y-3 shadow-2xs hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
                  >
                    {/* Dòng trên: Avatar + Tên người + Trình độ học viên */}
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs flex items-center justify-center shadow-2xs">
                          {initial}
                        </div>
                        <span className="font-bold text-slate-900 dark:text-slate-100">
                          {fb.reporterName}
                        </span>
                        <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 shadow-2xs">
                          {level}
                        </span>
                      </div>
                      <span className="text-slate-500 text-[11px]">
                        Học viên Rakushu
                      </span>
                    </div>

                    {/* Dòng giữa: Nội dung phản hồi */}
                    <div className="p-3 rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                      {fb.comment}
                    </div>

                    {/* Dòng dưới: Thời gian & lựa chọn */}
                    <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2 pt-1 border-t border-slate-100 dark:border-slate-800/80">
                      <span>{fb.timeFormatted}</span>
                      {fb.userSelection && (
                        <>
                          <span>·</span>
                          <span className="text-slate-800 dark:text-slate-200 font-semibold bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-2 py-0.5 rounded text-[11px] shadow-2xs">
                            Học viên {fb.userSelection}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Phân trang danh sách ý kiến đóng góp */}
            {totalFeedbackPages > 1 && (
              <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                <span className="text-slate-500 dark:text-slate-400">
                  Hiển thị {(feedbackCurrentPage - 1) * FEEDBACK_PAGE_SIZE + 1}-
                  {Math.min(feedbackCurrentPage * FEEDBACK_PAGE_SIZE, allFeedbacks.length)} trên {allFeedbacks.length} phản hồi
                </span>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={feedbackCurrentPage <= 1}
                    onClick={() => setFeedbackCurrentPage((p) => Math.max(1, p - 1))}
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    title="Trang trước"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>

                  {Array.from({ length: totalFeedbackPages }).map((_, pIdx) => {
                    const pNum = pIdx + 1;
                    const isActive = pNum === feedbackCurrentPage;
                    return (
                      <button
                        key={pNum}
                        type="button"
                        onClick={() => setFeedbackCurrentPage(pNum)}
                        className={`w-7 h-7 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                          isActive
                            ? "bg-[#5B8267] text-white shadow-2xs"
                            : "border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
                        }`}
                      >
                        {pNum}
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    disabled={feedbackCurrentPage >= totalFeedbackPages}
                    onClick={() => setFeedbackCurrentPage((p) => Math.min(totalFeedbackPages, p + 1))}
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    title="Trang tiếp"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ══════════════════════════════════════════════════════════════
            CỘT PHẢI (4 / 12): QUY TRÌNH XỬ LÝ & QUYẾT ĐỊNH
        ══════════════════════════════════════════════════════════════ */}
        <div className="lg:col-span-5 xl:col-span-4 flex flex-col lg:h-full min-h-0 justify-between gap-3.5">
          {/* CARD QUYẾT ĐỊNH XỬ LÝ */}
          <div className="bg-white dark:bg-[#151f28] border border-slate-200/90 dark:border-slate-800 rounded-2xl overflow-hidden shadow-2xs flex-1 flex flex-col min-h-0">
            <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between space-y-3 min-h-0">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Quyết định xử lý
                </h2>
                <CuratorReportStatusBadge status={report.status} size="sm" />
              </div>

              {/* Ô GHI CHÚ CHO HỌC VIÊN */}
              <div className="space-y-1.5 flex-1 flex flex-col min-h-0">
                <label className="text-xs font-semibold text-slate-800 dark:text-slate-200 block">
                  Ghi chú gửi học viên
                </label>

                <textarea
                  value={curatorNotes}
                  onChange={(e) => setCuratorNotes(e.target.value)}
                  placeholder="Nhập nội dung phản hồi hoặc giải thích gửi đến học viên..."
                  className="w-full flex-1 min-h-[75px] p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 focus:border-[#5B8267] transition-all resize-none"
                />

                <p className="text-[11px] text-slate-500 dark:text-slate-400 pt-0.5 shrink-0">
                  Nội dung ghi chú này sẽ được gửi tới học viên đã gửi báo cáo.
                </p>
              </div>

              {/* QUY TRÌNH XỬ LÝ: DUYỆT BÁO CÁO -> ĐÁNH DẤU ĐÃ XỬ LÝ */}
              <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800/80 shrink-0">
                {/* 1. Khi báo cáo mới (Chờ duyệt): Hiển thị nút Duyệt báo cáo trước */}
                {report.status === "pending" && (
                  <button
                    type="button"
                    onClick={handleApproveReport}
                    className="w-full py-2.5 px-3 rounded-xl bg-[#5B8267] hover:bg-[#4a6b54] text-white text-xs font-bold transition-all cursor-pointer shadow-sm hover:shadow text-center"
                  >
                    Duyệt báo cáo
                  </button>
                )}

                {/* 2. Khi báo cáo đã duyệt (Đang xử lý): Hiển thị nút Đánh dấu đã xử lý */}
                {report.status === "in_review" && (
                  <button
                    type="button"
                    onClick={handleResolve}
                    className="w-full py-2.5 px-3 rounded-xl bg-[#5B8267] hover:bg-[#4a6b54] text-white text-xs font-bold transition-all cursor-pointer shadow-sm hover:shadow text-center"
                  >
                    Đánh dấu đã xử lý
                  </button>
                )}

                {/* 3. Khi báo cáo đã hoàn tất hoặc đã bác bỏ */}
                {report.status === "accepted" && (
                  <div className="space-y-2">
                    <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 text-xs text-emerald-800 dark:text-emerald-300 font-semibold text-center">
                      <span>Báo cáo này đã được xử lý hoàn tất</span>
                    </div>

                    <button
                      type="button"
                      onClick={handleReopen}
                      className="w-full py-2 px-3 text-center rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 transition-all cursor-pointer"
                    >
                      Mở lại để xem xét
                    </button>
                  </div>
                )}

                {report.status === "rejected" && (
                  <div className="space-y-2">
                    <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 text-xs text-rose-700 dark:text-rose-300 font-semibold text-center">
                      <span>Báo cáo này đã bị bác bỏ</span>
                    </div>

                    <button
                      type="button"
                      onClick={handleReopen}
                      className="w-full py-2 px-3 text-center rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 transition-all cursor-pointer"
                    >
                      Mở lại để xem xét
                    </button>
                  </div>
                )}

                {/* Nút phụ */}
                {(report.status === "pending" || report.status === "in_review") && !isRejectConfirming && (
                  <button
                    type="button"
                    onClick={() => setIsRejectConfirming(true)}
                    className="w-full py-2 px-3 text-center rounded-xl border border-slate-200 dark:border-slate-700 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/20 bg-white dark:bg-[#151f28] text-xs font-semibold text-slate-600 dark:text-slate-400 transition-all cursor-pointer"
                  >
                    Bác bỏ báo cáo
                  </button>
                )}

                {(report.status === "pending" || report.status === "in_review") && isRejectConfirming && (
                  <div className="p-3 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/60 dark:bg-rose-950/30 space-y-2.5 animate-in fade-in">
                    <p className="text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                      Xác nhận bác bỏ báo cáo này? (Khó hoàn tác)
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setIsRejectConfirming(false)}
                        className="flex-1 py-1.5 px-2 rounded-lg text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium"
                      >
                        Hủy
                      </button>
                      <button
                        type="button"
                        onClick={handleConfirmReject}
                        className="flex-1 py-1.5 px-2 rounded-lg text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white shadow-xs"
                      >
                        Xác nhận
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* HỘP THÔNG TIN TỔNG QUAN BÁO CÁO (GÓC DƯỚI CÙNG BÊN PHẢI) */}
          <div className="bg-white dark:bg-[#151f28] border border-slate-200/90 dark:border-slate-800 rounded-2xl overflow-hidden shadow-2xs shrink-0">
            <div className="p-4 sm:p-5 space-y-2.5">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Thông tin báo cáo
              </h2>

              <div className="space-y-2 text-xs">
                {/* Trạng thái */}
                <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-slate-800/70">
                  <span className="text-slate-500 dark:text-slate-400">Trạng thái:</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {report.status === "accepted"
                      ? "Đã xử lý"
                      : report.status === "in_review"
                      ? "Đã duyệt (Đang xử lý)"
                      : report.status === "rejected"
                      ? "Đã bác bỏ"
                      : "Chờ duyệt"}
                  </span>
                </div>

                {/* Nơi báo cáo */}
                <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-slate-800/70">
                  <span className="text-slate-500 dark:text-slate-400">Nơi báo cáo:</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {surfaceLabel}
                  </span>
                </div>

                {/* Lý do */}
                <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-slate-800/70">
                  <span className="text-slate-500 dark:text-slate-400">Lý do:</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {errorLabel}
                  </span>
                </div>

                {/* Số lượng học viên */}
                <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-slate-800/70">
                  <span className="text-slate-500 dark:text-slate-400">Số lượng học viên:</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {report.upvotesCount || 4} học viên báo cáo
                  </span>
                </div>

                {/* Ngày báo */}
                <div className="flex items-center justify-between py-1">
                  <span className="text-slate-500 dark:text-slate-400">Ngày báo:</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200 text-right">
                    {reportDateFormatted}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
