"use client";

import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  ChevronRight,
  Copy,
  Check,
  ExternalLink,
  HelpCircle,
  Video,
  BookOpen,
  Layers,
  AlertTriangle,
  ShieldCheck,
  Info,
  Calendar,
  Users,
  MessageSquareText,
  Ban,
  Clock,
  Sparkles,
  Tag,
  RefreshCw,
} from "lucide-react";
import {
  getReportById,
  updateReportInStorage,
} from "@/services/curator-reports-mock-data";
import type { SubtitleReport, SubtitleReportStatus } from "@/types/curator";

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

function getSurfaceConfig(surface?: string) {
  // Đồng bộ toàn bộ thanh viền trang trí theo tông màu xanh lá đặc trưng của dự án (#5B8267)
  const defaultGreenBar = "from-[#5B8267] via-emerald-600 to-[#4a6b54]";

  switch (surface) {
    case "BankQuestion":
      return {
        label: "Ngân hàng câu hỏi",
        badgeClass:
          "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800",
        barClass: defaultGreenBar,
        iconColor: "text-indigo-600 dark:text-indigo-400",
        btnClass:
          "bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800",
        Icon: HelpCircle,
      };
    case "LearningUnit":
      return {
        label: "Đơn vị học",
        badgeClass:
          "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800",
        barClass: defaultGreenBar,
        iconColor: "text-emerald-600 dark:text-emerald-400",
        btnClass:
          "bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800",
        Icon: Layers,
      };
    case "Meaning":
      return {
        label: "Từ vựng & Ý nghĩa",
        badgeClass:
          "bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-950/50 dark:text-cyan-300 dark:border-cyan-800",
        barClass: defaultGreenBar,
        iconColor: "text-cyan-600 dark:text-cyan-400",
        btnClass:
          "bg-cyan-50 hover:bg-cyan-100 text-cyan-700 border-cyan-200 dark:bg-cyan-950/40 dark:text-cyan-300 dark:border-cyan-800",
        Icon: BookOpen,
      };
    case "Video":
      return {
        label: "Video bài học",
        badgeClass:
          "bg-teal-50 text-teal-800 border-teal-200 dark:bg-teal-950/50 dark:text-teal-300 dark:border-teal-800",
        barClass: defaultGreenBar,
        iconColor: "text-[#5B8267] dark:text-[#84b291]",
        btnClass:
          "bg-[#5B8267]/10 hover:bg-[#5B8267]/20 text-[#5B8267] border-[#5B8267]/30 dark:bg-[#5B8267]/20 dark:text-[#84b291]",
        Icon: Video,
      };
    default:
      return {
        label: "Nội dung bài học",
        badgeClass:
          "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300",
        barClass: defaultGreenBar,
        iconColor: "text-slate-500",
        btnClass:
          "bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200",
        Icon: HelpCircle,
      };
  }
}

function getCategoryBadgeConfig(report: SubtitleReport) {
  const code = report.errorCategoryCode || report.reportCategory;
  switch (code) {
    case "WrongAnswerKey":
      return {
        label: "Đáp án sai",
        badgeClass:
          "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800",
        dotColor: "bg-rose-500",
      };
    case "IncorrectMatching":
      return {
        label: "Gán nhầm từ",
        badgeClass:
          "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800",
        dotColor: "bg-amber-500",
      };
    case "UnclearMeaning":
    case "mistranslation":
      return {
        label: "Nghĩa chưa rõ",
        badgeClass:
          "bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/40 dark:text-orange-300 dark:border-orange-800",
        dotColor: "bg-orange-500",
      };
    case "CutoffContext":
    case "timing_mismatch":
      return {
        label: "Lệch mốc thời gian",
        badgeClass:
          "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800",
        dotColor: "bg-blue-500",
      };
    case "TypoOrFormatError":
    case "wrong_spelling":
      return {
        label: "Lỗi chính tả",
        badgeClass:
          "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800",
        dotColor: "bg-purple-500",
      };
    case "GrammarError":
    case "grammar_error":
      return {
        label: "Lỗi ngữ pháp",
        badgeClass:
          "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-800",
        dotColor: "bg-red-500",
      };
    default:
      return {
        label: "Góp ý nội dung",
        badgeClass:
          "bg-slate-50 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300",
        dotColor: "bg-slate-400",
      };
  }
}

function getJlptBadgeClass(level?: string) {
  switch (level?.toUpperCase()) {
    case "N1":
      return "bg-rose-100 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800";
    case "N2":
      return "bg-purple-100 text-purple-700 border-purple-200 dark:bg-purple-950/50 dark:text-purple-300 dark:border-purple-800";
    case "N3":
      return "bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800";
    case "N4":
      return "bg-teal-100 text-teal-700 border-teal-200 dark:bg-teal-950/50 dark:text-teal-300 dark:border-teal-800";
    case "N5":
      return "bg-sky-100 text-sky-700 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800";
    default:
      return "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300";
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

  // Đổi trạng thái từ segmented control ở tiêu đề
  const handleUpdateStatus = (newStatus: SubtitleReportStatus) => {
    if (!report || report.status === newStatus) return;
    const statusLabel =
      newStatus === "pending"
        ? "Mới"
        : newStatus === "in_review"
        ? "Đã duyệt (Đang xử lý)"
        : newStatus === "accepted"
        ? "Đã xử lý"
        : "Bác bỏ";

    const updated: SubtitleReport = {
      ...report,
      status: newStatus,
      historyTimeline: [
        ...(report.historyTimeline || []),
        {
          id: `h-${Date.now()}`,
          timeFormatted: "Vừa xong",
          actionText: `Chuyển trạng thái sang: ${statusLabel}`,
        },
      ],
    };
    setReport(updated);
    updateReportInStorage(updated);
    showToast(`Đã chuyển trạng thái ticket sang: ${statusLabel}`);
  };

  // Nút: "Duyệt báo cáo" (chuyển sang Đã duyệt / in_review trước khi mở nút Đánh dấu đã xử lý)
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

  // Nút phụ: "Bác bỏ báo cáo" (có xác nhận ngắn)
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
        report.targetToken
      )}&target=question`
    );
  };

  // Chuyển trực tiếp vào màn hình video để sửa mốc phụ đề / đơn vị học
  const handleGoToVideoEdit = () => {
    if (!report) return;
    const vidId = report.videoId || "vid-biz-204";
    const timeSec = report.videoTimestamp || 0;
    router.push(`/curator/videos/${vidId}?time=${timeSec}`);
  };

  // Chuyển trực tiếp vào kho tri thức / từ điển để sửa nghĩa
  const handleGoToKnowledgeEdit = () => {
    if (!report) return;
    router.push(
      `/curator/knowledge?search=${encodeURIComponent(report.targetToken)}`
    );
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
  const surfaceConfig = getSurfaceConfig(report.targetSurface);
  const catConfig = getCategoryBadgeConfig(report);

  // Tên nội dung cụ thể của report (câu hỏi trắc nghiệm, tên video, cụm từ vựng/đơn vị học)
  const specificContentTitle =
    report.targetSurface === "BankQuestion"
      ? report.questionData?.questionTitle || report.targetToken || report.targetDetail || "Câu hỏi trắc nghiệm"
      : report.targetSurface === "Video"
      ? report.videoTitle || report.targetDetail || "Video bài học"
      : report.targetToken || report.videoTitle || report.targetDetail || surfaceLabel;

  // Ngày báo gộp (ngày báo đầu tiên & thời gian gần nhất)
  const createdDateStr = report.createdAt
    ? new Date(report.createdAt).toLocaleDateString("vi-VN", {
        day: "2-digit",
        month: "2-digit",
      })
    : "31/10";
  const reportDateCombined = `${createdDateStr} · Gần nhất hôm nay 11:05`;

  // Furigana / Romaji hiển thị phụ bên dưới chữ Kanji
  const kanaReading =
    report.targetToken === "場合によっては"
      ? "ばあいによっては"
      : report.targetToken === "案件"
      ? "あんけん"
      : "ことば";

  return (
    <div className="w-full space-y-4 pb-14">
      {/* Toast thông báo */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 bg-slate-900 text-white rounded-xl shadow-2xl border border-slate-700 animate-in fade-in slide-in-from-bottom-4">
          <div className="w-4 h-4 rounded-full bg-[#5B8267] flex items-center justify-center text-white shrink-0 text-xs">
            ✓
          </div>
          <span className="text-xs font-medium">{toastMsg}</span>
        </div>
      )}

      {/* ── HEADER KHỐI LIỀN MẠCH: BREADCRUMB -> TIÊU ĐỀ + TAGS NHẬN DIỆN MÀU SẮC ── */}
      <div className="space-y-3 pb-3.5 border-b border-slate-200/80 dark:border-slate-800/80">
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

          {/* Mã ticket dùng font thường + nút copy nhỏ */}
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
        </div>

        {/* Tiêu đề trang */}
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white leading-snug tracking-tight">
            {specificContentTitle}
          </h1>
        </div>
      </div>

      {/* ── BỐ CỤC 2 CỘT CHÍNH ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 xl:gap-8 items-start pt-1">
        {/* ══════════════════════════════════════════════════════════════
            CỘT TRÁI (8 / 12): NỘI DUNG BÁO CÁO & PHẢN HỒI HỌC VIÊN
        ══════════════════════════════════════════════════════════════ */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-6">
          {/* KHỐI 1: NỘI DUNG BÁO CÁO (DÙNG MỘT CARD DUY NHẤT, KHÔNG CARD LỒNG CARD) */}
          <div className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Nội dung bị báo cáo
            </h2>

            {/* DẠNG 1: NGÂN HÀNG CÂU HỎI */}
            {report.targetSurface === "BankQuestion" && (
              <div className="bg-white dark:bg-[#151f28] border border-slate-200/90 dark:border-slate-800 rounded-2xl overflow-hidden shadow-2xs">
                {/* Viền màu trang trí trên đầu card */}
                <div className={`h-1.5 bg-gradient-to-r ${surfaceConfig.barClass}`} />

                <div className="p-5 sm:p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold uppercase tracking-wider bg-indigo-50 text-indigo-700 border border-indigo-200/80 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800">
                      <HelpCircle className="w-3.5 h-3.5" />
                      <span>Câu hỏi trắc nghiệm</span>
                    </span>
                    <span className="text-xs font-medium text-slate-500">
                      N3 · Ngân hàng câu hỏi
                    </span>
                  </div>

                  <div className="text-base sm:text-lg font-bold text-slate-900 dark:text-white p-3.5 rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                    {report.questionData?.questionTitle ||
                      "Từ/ngữ pháp 「場合によっては」 có ý nghĩa là gì?"}
                  </div>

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
                            <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-600 text-white shadow-2xs flex items-center gap-1">
                              <Check className="w-3 h-3 stroke-[3]" />
                              <span>Đáp án hệ thống</span>
                            </span>
                          )}
                          {opt.reportedCount && (
                            <span className="px-2.5 py-1 rounded-full text-[11px] font-bold text-amber-900 dark:text-amber-200 bg-amber-100 dark:bg-amber-900/60 border border-amber-300 dark:border-amber-700 flex items-center gap-1 shadow-2xs">
                              <AlertTriangle className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                              <span>{opt.reportedCount} học viên báo cáo</span>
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
                      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/80 hover:bg-indigo-100 dark:bg-indigo-950/40 dark:hover:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 text-xs font-bold transition-all cursor-pointer shadow-2xs hover:shadow-xs group"
                    >
                      <span>Mở ngân hàng câu hỏi để sửa</span>
                      <ExternalLink className="w-3.5 h-3.5 text-indigo-500 group-hover:translate-x-0.5 transition-transform" />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* DẠNG 2: ĐƠN VỊ HỌC / GÁN NHẦM TỪ */}
            {report.targetSurface === "LearningUnit" && (
              <div className="bg-white dark:bg-[#151f28] border border-slate-200/90 dark:border-slate-800 rounded-2xl overflow-hidden shadow-2xs">
                <div className={`h-1.5 bg-gradient-to-r ${surfaceConfig.barClass}`} />

                <div className="p-5 sm:p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800">
                      <Layers className="w-3.5 h-3.5" />
                      <span>Đơn vị học trong video</span>
                    </span>
                    <span className="text-xs font-medium text-slate-500">
                      Mã: LU-77402
                    </span>
                  </div>

                  <div>
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-1">
                      Câu thoại trong bài học:
                    </span>
                    <div className="text-base sm:text-lg font-japanese font-bold text-slate-900 dark:text-white p-3.5 rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 leading-relaxed">
                      {report.originalSubtitleJp ||
                        "来週から新しいシステム開発の案件が始まります。"}
                    </div>
                  </div>

                  <div className="p-4 rounded-xl border border-rose-200/80 dark:border-rose-900/60 bg-rose-50/50 dark:bg-rose-950/20 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-rose-700 dark:text-rose-400 text-xs font-bold uppercase tracking-wider">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>Từ vựng đang gán (Học viên báo sai):</span>
                    </div>
                    <div className="text-2xl font-japanese font-bold text-slate-900 dark:text-white">
                      {report.targetToken}
                    </div>
                    <p className="text-xs text-rose-900/80 dark:text-rose-300 leading-relaxed">
                      {report.reportedReason}
                    </p>
                  </div>

                  <div className="pt-3 flex items-center justify-between border-t border-slate-100 dark:border-slate-800/80 text-xs">
                    <button
                      type="button"
                      onClick={handleGoToVideoEdit}
                      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/80 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:hover:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300 text-xs font-bold transition-all cursor-pointer shadow-2xs hover:shadow-xs group"
                    >
                      <span>Mở video để sửa đơn vị học</span>
                      <ExternalLink className="w-3.5 h-3.5 text-emerald-600 group-hover:translate-x-0.5 transition-transform" />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* DẠNG 3: TỪ VỰNG & Ý NGHĨA */}
            {report.targetSurface === "Meaning" && (
              <div className="bg-white dark:bg-[#151f28] border border-slate-200/90 dark:border-slate-800 rounded-2xl overflow-hidden shadow-2xs">
                <div className={`h-1.5 bg-gradient-to-r ${surfaceConfig.barClass}`} />

                <div className="p-5 sm:p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold uppercase tracking-wider bg-cyan-50 text-cyan-800 border border-cyan-200/80 dark:bg-cyan-950/50 dark:text-cyan-300 dark:border-cyan-800">
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>Thuật ngữ / Cụm từ</span>
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800">
                      Business Domain
                    </span>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                    <div className="text-[28px] sm:text-[32px] font-japanese font-bold text-slate-900 dark:text-white leading-tight">
                      {report.targetToken}
                    </div>
                    <div className="text-xs text-slate-500 font-japanese mt-1">
                      {kanaReading}
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="p-3.5 rounded-xl border border-sky-100 dark:border-sky-900/50 bg-sky-50/40 dark:bg-sky-950/20 space-y-1">
                      <span className="text-xs font-bold text-sky-800 dark:text-sky-300 block">
                        Bản dịch đang hiển thị cho học viên:
                      </span>
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 leading-relaxed">
                        {report.originalSubtitleVn}
                      </p>
                    </div>

                    <div className="border-l-3 border-indigo-400 dark:border-indigo-600 pl-3.5 space-y-1 py-1">
                      <span className="text-[11px] font-bold text-indigo-700 dark:text-indigo-400 uppercase tracking-wider block">
                        Ví dụ ngữ cảnh bài học
                      </span>
                      <div className="text-sm font-japanese font-medium text-slate-900 dark:text-white">
                        {report.originalSubtitleJp ||
                          "来週から新しいシステム開発の案件が始まります。"}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        Từ tuần sau dự án phát triển hệ thống mới sẽ bắt đầu.
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 flex items-center justify-between border-t border-slate-100 dark:border-slate-800/80 text-xs">
                    <button
                      type="button"
                      onClick={handleGoToKnowledgeEdit}
                      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-cyan-200 dark:border-cyan-800 bg-cyan-50/80 hover:bg-cyan-100 dark:bg-cyan-950/40 dark:hover:bg-cyan-900/50 text-cyan-800 dark:text-cyan-300 text-xs font-bold transition-all cursor-pointer shadow-2xs hover:shadow-xs group"
                    >
                      <span>Mở kho từ vựng để sửa</span>
                      <ExternalLink className="w-3.5 h-3.5 text-cyan-600 group-hover:translate-x-0.5 transition-transform" />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* DẠNG 4: VIDEO BÀI HỌC (LỆCH MỐC THỜI GIAN) */}
            {report.targetSurface === "Video" && (
              <div className="bg-white dark:bg-[#151f28] border border-slate-200/90 dark:border-slate-800 rounded-2xl overflow-hidden shadow-2xs">
                <div className={`h-1.5 bg-gradient-to-r ${surfaceConfig.barClass}`} />

                <div className="p-5 sm:p-6 space-y-4">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg bg-teal-50 dark:bg-teal-950/40 border border-teal-200/80 dark:border-teal-800 flex items-center justify-center text-[#5B8267] dark:text-[#84b291]">
                        <Video className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                          Video bài học
                        </span>
                        <div className="text-base font-bold text-slate-900 dark:text-white">
                          {report.videoTitle}
                        </div>
                      </div>
                    </div>

                    <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold px-2.5 py-1 rounded-md bg-teal-50 dark:bg-teal-950/40 text-teal-800 dark:text-teal-300 border border-teal-200/80 dark:border-teal-800">
                      <Clock className="w-3.5 h-3.5" />
                      <span>{report.timestampFormatted} ({report.videoTimestamp}s)</span>
                    </span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 space-y-1.5">
                    <div className="text-sm font-japanese font-bold text-slate-900 dark:text-white">
                      {report.originalSubtitleJp}
                    </div>
                    <div className="text-sm text-slate-700 dark:text-slate-300">
                      {report.originalSubtitleVn}
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl border border-amber-200/80 dark:border-amber-800/60 bg-amber-50/50 dark:bg-amber-950/20 text-xs space-y-1">
                    <span className="font-bold text-amber-800 dark:text-amber-400 flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>Phản ánh lệch mốc từ học viên:</span>
                    </span>
                    <p className="text-amber-900/90 dark:text-amber-200 leading-relaxed">
                      {report.reportedReason}
                    </p>
                  </div>

                  <div className="pt-3 flex items-center justify-between border-t border-slate-100 dark:border-slate-800/80 text-xs">
                    <button
                      type="button"
                      onClick={handleGoToVideoEdit}
                      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/80 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:hover:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300 text-xs font-bold transition-all cursor-pointer shadow-2xs hover:shadow-xs group"
                    >
                      <span>Mở video để sửa mốc phụ đề</span>
                      <ExternalLink className="w-3.5 h-3.5 text-emerald-600 group-hover:translate-x-0.5 transition-transform" />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* ĐƯỜNG KẺ NGANG */}
          <div className="border-t border-slate-200/70 dark:border-slate-800/70" />

          {/* 6. PHẦN PHẢN HỒI CỦA HỌC VIÊN */}
          <div className="space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-[#5B8267]/15 dark:bg-[#5B8267]/30 flex items-center justify-center text-[#5B8267] dark:text-[#84b291]">
                  <MessageSquareText className="w-4 h-4" />
                </div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Ý kiến đóng góp từ học viên
                </h2>
              </div>

              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200/80 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800 shadow-2xs">
                  {report.upvotesCount || 4} báo cáo
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200/80 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800 shadow-2xs">
                  2 có phản hồi chi tiết
                </span>
              </div>
            </div>

            <div className="space-y-3">
              {(
                report.learnerFeedbacks || [
                  {
                    id: "fb-default-1",
                    reporterName: "Nguyễn Văn A",
                    reporterLevel: "N2",
                    timeFormatted: "31/10 10:20",
                    userSelection: "chọn C",
                    comment:
                      "Lựa chọn C cũng là nghĩa đúng trong tiếng Việt theo ngữ cảnh kinh doanh, mong ban biên tập xem lại.",
                  },
                  {
                    id: "fb-default-2",
                    reporterName: "Trần Thị B",
                    reporterLevel: "N5",
                    timeFormatted: "31/10 11:05",
                    userSelection: "chọn C",
                    comment: "Đáp án C đúng hơn sao chọn lại bị báo sai ạ?",
                  },
                ]
              ).map((fb, idx) => {
                const level = (fb as { reporterLevel?: string }).reporterLevel || (idx === 0 ? "N2" : "N5");
                const avatarGradients = [
                  "from-indigo-500 to-purple-600",
                  "from-teal-500 to-emerald-600",
                  "from-amber-500 to-orange-600",
                  "from-pink-500 to-rose-600",
                ];
                const initial = fb.reporterName.charAt(0).toUpperCase();

                return (
                  <div
                    key={fb.id}
                    className="p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#151f28] space-y-3 shadow-2xs hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
                  >
                    {/* Dòng trên: Avatar + Tên người + Trình độ học viên */}
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`w-7 h-7 rounded-full bg-gradient-to-br ${
                            avatarGradients[idx % avatarGradients.length]
                          } text-white font-bold text-xs flex items-center justify-center shadow-2xs`}
                        >
                          {initial}
                        </div>
                        <span className="font-bold text-slate-900 dark:text-slate-100">
                          {fb.reporterName}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[11px] font-bold border shadow-2xs ${getJlptBadgeClass(
                            level
                          )}`}
                        >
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
                          <span className="text-amber-900 dark:text-amber-200 font-bold bg-amber-100 dark:bg-amber-900/60 border border-amber-300 dark:border-amber-700 px-2 py-0.5 rounded text-[11px] shadow-2xs">
                            {fb.userSelection}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* ══════════════════════════════════════════════════════════════
            CỘT PHẢI (4 / 12): QUY TRÌNH XỬ LÝ & QUYẾT ĐỊNH
        ══════════════════════════════════════════════════════════════ */}
        <div className="lg:col-span-5 xl:col-span-4 space-y-5">
          {/* CARD QUYẾT ĐỊNH XỬ LÝ */}
          <div className="bg-white dark:bg-[#151f28] border border-slate-200/90 dark:border-slate-800 rounded-2xl overflow-hidden shadow-2xs">
            {/* Thanh màu trang trí xanh lá thương hiệu */}
            <div className="h-1.5 bg-gradient-to-r from-[#5B8267] via-emerald-600 to-[#4a6b54]" />

            <div className="p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-[#5B8267]/15 dark:bg-[#5B8267]/30 flex items-center justify-center text-[#5B8267] dark:text-[#84b291]">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                    Quyết định xử lý
                  </h2>
                </div>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#5B8267]/10 text-[#5B8267] dark:text-[#84b291] border border-[#5B8267]/20 uppercase tracking-wider">
                  Curator Action
                </span>
              </div>

              {/* Ô GHI CHÚ CHO HỌC VIÊN */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-800 dark:text-slate-200 block">
                  Ghi chú gửi học viên
                </label>

                <textarea
                  value={curatorNotes}
                  onChange={(e) => setCuratorNotes(e.target.value)}
                  placeholder="Nhập nội dung phản hồi hoặc giải thích gửi đến học viên..."
                  rows={4}
                  className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 focus:border-[#5B8267] transition-all resize-y"
                />

                <p className="text-[11px] text-slate-500 dark:text-slate-400 pt-0.5">
                  Nội dung ghi chú này sẽ được gửi tới học viên đã gửi báo cáo.
                </p>
              </div>

              {/* QUY TRÌNH XỬ LÝ: DUYỆT BÁO CÁO -> ĐÁNH DẤU ĐÃ XỬ LÝ */}
              <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                {/* 1. Khi báo cáo mới (Chờ duyệt): Hiển thị nút Duyệt báo cáo trước */}
                {report.status === "pending" && (
                  <div className="space-y-2">
                    <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/60 text-[11px] text-amber-800 dark:text-amber-300 flex items-start gap-2">
                      <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                      <span>Báo cáo mới từ học viên. Vui lòng bấm <strong>Duyệt báo cáo</strong> để tiếp nhận và mở quyền đánh dấu đã xử lý.</span>
                    </div>

                    <button
                      type="button"
                      onClick={handleApproveReport}
                      className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#5B8267] via-[#4e7258] to-[#3f5d47] hover:from-[#4e7258] hover:to-[#354f3c] text-white text-xs font-bold transition-all cursor-pointer shadow-sm hover:shadow flex items-center justify-center gap-2"
                    >
                      <ShieldCheck className="w-4 h-4 stroke-[2.2]" />
                      <span>Duyệt báo cáo</span>
                    </button>
                  </div>
                )}

                {/* 2. Khi báo cáo đã duyệt (Đang xử lý): Hiển thị thông báo & nút Đánh dấu đã xử lý */}
                {report.status === "in_review" && (
                  <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-800/60 text-[11px] text-blue-800 dark:text-blue-300 flex items-start gap-2 mb-1">
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0 mt-0.5 text-blue-600 dark:text-blue-400" />
                    <span>Đã duyệt báo cáo. Bạn hãy chỉnh sửa nội dung bài học rồi bấm <strong>Đánh dấu đã xử lý</strong>.</span>
                  </div>
                )}

                {/* 3. Khi báo cáo đã hoàn tất hoặc đã bác bỏ */}
                {report.status === "accepted" && (
                  <div className="space-y-2">
                    <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2 font-semibold">
                      <Check className="w-4 h-4 text-emerald-600" />
                      <span>Báo cáo này đã được xử lý hoàn tất</span>
                    </div>
                    <button
                      type="button"
                      onClick={handleReopen}
                      className="w-full py-2 px-3 text-center rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 transition-all cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Mở lại để xem xét</span>
                    </button>
                  </div>
                )}

                {report.status === "rejected" && (
                  <div className="space-y-2">
                    <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2 font-semibold">
                      <Ban className="w-4 h-4 text-rose-600" />
                      <span>Báo cáo này đã bị bác bỏ</span>
                    </div>
                    <button
                      type="button"
                      onClick={handleReopen}
                      className="w-full py-2 px-3 text-center rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 transition-all cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Mở lại để xem xét</span>
                    </button>
                  </div>
                )}

                {report.status === "in_review" && (
                <button
                  type="button"
                  onClick={handleResolve}
                  className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#5B8267] via-[#4e7258] to-[#3f5d47] hover:from-[#4e7258] hover:to-[#354f3c] text-white text-xs font-bold transition-all cursor-pointer shadow-sm hover:shadow flex items-center justify-center gap-2"
                >
                  <Check className="w-4 h-4 stroke-[2.5]" />
                  <span>Đánh dấu đã xử lý</span>
                </button>

                )}

                {/* Nút phụ */}
                {(report.status === "pending" || report.status === "in_review") && !isRejectConfirming && (
                  <button
                    type="button"
                    onClick={() => setIsRejectConfirming(true)}
                    className="w-full py-2 px-3 text-center rounded-xl border border-slate-200 dark:border-slate-700 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/20 bg-white dark:bg-[#151f28] text-xs font-semibold text-slate-600 dark:text-slate-400 transition-all cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <Ban className="w-3.5 h-3.5" />
                    <span>Bác bỏ báo cáo</span>
                  </button>
                )}

                {(report.status === "pending" || report.status === "in_review") && isRejectConfirming && (
                  <div className="p-3 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/60 dark:bg-rose-950/30 space-y-2.5 animate-in fade-in">
                    <p className="text-[11px] font-semibold text-rose-700 dark:text-rose-300 flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      <span>Xác nhận bác bỏ báo cáo này? (Khó hoàn tác)</span>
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
          <div className="bg-white dark:bg-[#151f28] border border-slate-200/90 dark:border-slate-800 rounded-2xl overflow-hidden shadow-2xs">
            {/* Thanh màu trang trí xanh lá thương hiệu */}
            <div className="h-1.5 bg-gradient-to-r from-[#5B8267] via-emerald-600 to-[#4a6b54]" />

            <div className="p-5 space-y-3.5">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-[#5B8267]/15 dark:bg-[#5B8267]/30 flex items-center justify-center text-[#5B8267] dark:text-[#84b291]">
                  <Info className="w-4 h-4" />
                </div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Thông tin báo cáo
                </h2>
              </div>

              <div className="space-y-2.5 text-xs">
                {/* Trạng thái */}
                <div className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800/70">
                  <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5" />
                    <span>Trạng thái:</span>
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 font-bold px-2.5 py-0.5 rounded-full text-[11px] border shadow-2xs ${
                      report.status === "accepted"
                        ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800"
                        : report.status === "in_review"
                        ? "bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800"
                        : report.status === "rejected"
                        ? "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800"
                        : "bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800"
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        report.status === "accepted"
                          ? "bg-emerald-500"
                          : report.status === "in_review"
                          ? "bg-blue-500"
                          : report.status === "rejected"
                          ? "bg-rose-500"
                          : "bg-sky-500 animate-pulse"
                      }`}
                    />
                    <span>
                      {report.status === "accepted"
                        ? "Đã xử lý"
                        : report.status === "in_review"
                        ? "Đã duyệt (Đang xử lý)"
                        : report.status === "rejected"
                        ? "Đã bác bỏ"
                        : "Mới (Chờ duyệt)"}
                    </span>
                  </span>
                </div>

                {/* Nơi báo cáo */}
                <div className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800/70">
                  <span className="text-slate-500 dark:text-slate-400">Nơi báo cáo:</span>
                  <span
                    className={`inline-flex items-center gap-1 font-bold px-2.5 py-0.5 rounded-full text-[11px] border shadow-2xs ${surfaceConfig.badgeClass}`}
                  >
                    <surfaceConfig.Icon className="w-3 h-3" />
                    <span>{surfaceLabel}</span>
                  </span>
                </div>

                {/* Lý do */}
                <div className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800/70">
                  <span className="text-slate-500 dark:text-slate-400">Lý do:</span>
                  <span
                    className={`inline-flex items-center gap-1 font-bold px-2.5 py-0.5 rounded-full text-[11px] border shadow-2xs ${catConfig.badgeClass}`}
                  >
                    <AlertTriangle className="w-3 h-3" />
                    <span>{errorLabel}</span>
                  </span>
                </div>

                {/* Số lượng học viên */}
                <div className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800/70">
                  <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-indigo-500" />
                    <span>Số lượng học viên:</span>
                  </span>
                  <span className="font-bold text-slate-900 dark:text-white px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800">
                    {report.upvotesCount || 4} học viên báo cáo
                  </span>
                </div>

                {/* Ngày báo */}
                <div className="flex items-center justify-between py-1.5">
                  <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    <span>Ngày báo:</span>
                  </span>
                  <span className="text-slate-700 dark:text-slate-300 font-medium text-right">
                    {reportDateCombined}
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
