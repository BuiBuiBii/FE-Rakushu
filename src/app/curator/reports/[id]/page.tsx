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
        ? "Đang xem xét"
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
    if (!curatorNotes.trim()) {
      showToast("Ghi chú là bắt buộc khi bác bỏ báo cáo.");
      setIsRejectConfirming(false);
      return;
    }
    const updated: SubtitleReport = {
      ...report,
      status: "rejected",
      curatorNotes: curatorNotes.trim(),
      reviewedAt: new Date().toISOString(),
      historyTimeline: [
        ...(report.historyTimeline || []),
        {
          id: `h-${Date.now()}`,
          timeFormatted: "Vừa xong",
          actionText: `Bác bỏ báo cáo: ${curatorNotes.trim()}`,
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

      {/* ── HEADER KHỐI LIỀN MẠCH: BREADCRUMB -> TIÊU ĐỀ + TRẠNG THÁI -> TÓM TẮT SỐ LIỆU ── */}
      <div className="space-y-3 pb-3 border-b border-slate-200/60 dark:border-slate-800/60">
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
          <div className="inline-flex items-center gap-1 font-medium text-slate-800 dark:text-slate-200">
            <span>{ticketCode}</span>
            <button
              type="button"
              onClick={() => handleCopy(ticketCode)}
              className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              title="Sao chép mã"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-[#5B8267]" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>

        {/* Tiêu đề & Segmented Control trạng thái cạnh nhau */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white leading-tight">
              {errorLabel} · {surfaceLabel}
            </h1>

            {/* SEGMENTED CONTROL: MỚI / ĐANG XEM XÉT / ĐÃ XỬ LÝ */}
            <div className="inline-flex items-center p-0.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100/90 dark:bg-slate-800/80 text-xs shrink-0">
              {[
                { value: "pending", label: "Mới" },
                { value: "in_review", label: "Đang xem xét" },
                { value: "accepted", label: "Đã xử lý" },
              ].map((st) => (
                <button
                  key={st.value}
                  type="button"
                  onClick={() =>
                    handleUpdateStatus(st.value as SubtitleReportStatus)
                  }
                  className={`px-3 py-1 rounded-md text-xs font-medium transition-all cursor-pointer ${
                    report.status === st.value
                      ? "bg-white dark:bg-[#151f28] text-slate-900 dark:text-white shadow-2xs font-semibold"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          {/* 2. TÓM TẮT BÁO CÁO THÀNH MỘT DÒNG CÓ SỐ LIỆU NGAY DƯỚI TIÊU ĐỀ */}
          <p className="text-xs text-slate-600 dark:text-slate-300 flex items-center gap-2 flex-wrap font-medium">
            <span>{report.upvotesCount || 4} học viên báo cáo</span>
            <span>·</span>
            <span>Báo lần đầu 31/10 · 1 ngày trước</span>
            <span>·</span>
            <span>Lần gần nhất hôm nay 11:05</span>
            <span>·</span>
            <span className="text-slate-700 dark:text-slate-200 font-semibold">
              Lý do: {errorLabel}
            </span>
          </p>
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
              <div className="bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-4 shadow-2xs">
                <div>
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                    Câu hỏi trắc nghiệm:
                  </span>
                  <div className="text-base font-bold text-slate-900 dark:text-white mt-1">
                    {report.questionData?.questionTitle ||
                      "Từ/ngữ pháp 「場合によっては」 có ý nghĩa là gì?"}
                  </div>
                </div>

                <div className="space-y-2">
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
                      className={`flex items-center justify-between p-3 rounded-lg border text-xs sm:text-sm transition-colors ${
                        opt.isCurrentAnswer
                          ? "border-[#5B8267] bg-[#5B8267]/5 dark:bg-[#5B8267]/10 text-slate-900 dark:text-white font-medium"
                          : opt.reportedCount
                          ? "border-amber-300 dark:border-amber-800/80 bg-amber-50/40 dark:bg-amber-950/20 text-slate-800 dark:text-slate-200"
                          : "border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-500 w-5">
                          {opt.isCurrentAnswer ? "✓ " + opt.key : opt.key}
                        </span>
                        <span>{opt.text}</span>
                      </div>

                      <div className="shrink-0 flex items-center gap-2">
                        {opt.isCurrentAnswer && (
                          <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-[#5B8267] text-white">
                            Đáp án
                          </span>
                        )}
                        {opt.reportedCount && (
                          <span className="px-2 py-0.5 rounded text-[11px] font-semibold text-amber-700 dark:text-amber-400 bg-amber-100 dark:bg-amber-900/40 border border-amber-200 dark:border-amber-800/60">
                            {opt.reportedCount} báo cáo
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="pt-2 flex items-center justify-between border-t border-slate-100 dark:border-slate-800/80 text-xs">
                  <button
                    type="button"
                    onClick={handleGoToQuestionEdit}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200 transition-colors cursor-pointer"
                  >
                    <span>Mở ngân hàng câu hỏi để sửa</span>
                    <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
                  </button>
                </div>
              </div>
            )}

            {/* DẠNG 2: ĐƠN VỊ HỌC / GÁN NHẦM TỪ */}
            {report.targetSurface === "LearningUnit" && (
              <div className="bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-4 shadow-2xs">
                <div>
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider block mb-1">
                    Câu thoại trong bài học:
                  </span>
                  <div className="text-base sm:text-lg font-japanese font-bold text-slate-900 dark:text-white leading-relaxed">
                    {report.originalSubtitleJp ||
                      "来週から新しいシステム開発の案件が始まります。"}
                  </div>
                </div>

                <div className="border-t border-slate-100 dark:border-slate-800/80 pt-3">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400 block mb-1">
                    Từ vựng đang gán (Báo sai):
                  </span>
                  <span className="text-2xl font-japanese font-bold text-slate-900 dark:text-white">
                    {report.targetToken}
                  </span>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                    {report.reportedReason}
                  </p>
                </div>

                <div className="pt-2 flex items-center justify-between border-t border-slate-100 dark:border-slate-800/80 text-xs">
                  <button
                    type="button"
                    onClick={handleGoToVideoEdit}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200 transition-colors cursor-pointer"
                  >
                    <span>Mở video để sửa đơn vị học</span>
                    <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
                  </button>
                </div>
              </div>
            )}

            {/* DẠNG 3: TỪ VỰNG & Ý NGHĨA (CARD DUY NHẤT, FONT 28-32PX, BADGE CẠNH NHÃN, BẢN DỊCH VÀ CÂU VÍ DỤ CÓ ĐƯỜNG KẺ DỌC) */}
            {report.targetSurface === "Meaning" && (
              <div className="bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-4 shadow-2xs">
                {/* 1. Badge Business Domain đặt cạnh nhãn Thuật ngữ / Cụm từ */}
                <div>
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                      Thuật ngữ / Cụm từ
                    </span>
                    <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                      Business Domain
                    </span>
                  </div>

                  {/* Thuật ngữ tiếng Nhật cỡ chữ lớn 28–32px */}
                  <div className="text-[28px] sm:text-[32px] font-japanese font-bold text-slate-900 dark:text-white leading-tight">
                    {report.targetToken}
                  </div>
                  {/* Furigana / Romaji hiển thị nhỏ ngay bên dưới */}
                  <div className="text-sm text-slate-600 dark:text-slate-300 font-japanese mt-1">
                    {kanaReading}
                  </div>
                </div>

                {/* Đường kẻ mảnh ngăn vùng */}
                <div className="border-t border-slate-100 dark:border-slate-800/80 pt-4 space-y-3">
                  {/* Bản dịch hiện tại có nhãn rõ: Bản dịch đang hiển thị cho học viên */}
                  <div className="space-y-1">
                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 block">
                      Bản dịch đang hiển thị cho học viên:
                    </span>
                    <p className="text-base text-slate-900 dark:text-slate-100 font-medium leading-relaxed">
                      {report.originalSubtitleVn}
                    </p>
                  </div>

                  {/* Ví dụ câu được trích dẫn bằng một đường kẻ dọc bên trái, không cần nền xám */}
                  <div className="border-l-2 border-slate-300 dark:border-slate-600 pl-3.5 space-y-1 mt-2">
                    <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider block">
                      Ví dụ ngữ cảnh bài học
                    </span>
                    <div className="text-sm font-japanese font-medium text-slate-900 dark:text-white">
                      {report.originalSubtitleJp ||
                        "来週から新しいシステム開発の案件が始まります。"}
                    </div>
                    <div className="text-xs text-slate-600 dark:text-slate-300">
                      Từ tuần sau dự án phát triển hệ thống mới sẽ bắt đầu.
                    </div>
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-end border-t border-slate-100 dark:border-slate-800/80 text-xs">
                  <button
                    type="button"
                    onClick={handleGoToKnowledgeEdit}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200 transition-colors cursor-pointer"
                  >
                    <span>Mở kho từ vựng để sửa</span>
                    <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
                  </button>
                </div>
              </div>
            )}

            {/* DẠNG 4: VIDEO BÀI HỌC (LỆCH MỐC THỜI GIAN) */}
            {report.targetSurface === "Video" && (
              <div className="bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-4 shadow-2xs">
                <div>
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider block mb-1">
                    Video bài học:
                  </span>
                  <div className="text-base font-bold text-slate-900 dark:text-white">
                    {report.videoTitle}
                  </div>
                  <span className="text-xs text-slate-500 font-mono mt-0.5 inline-block">
                    Mốc phụ đề hiện tại: {report.timestampFormatted} ({report.videoTimestamp}s)
                  </span>
                </div>

                <div className="border-t border-slate-100 dark:border-slate-800/80 pt-3 space-y-1">
                  <div className="text-sm font-japanese font-bold text-slate-900 dark:text-white">
                    {report.originalSubtitleJp}
                  </div>
                  <div className="text-sm text-slate-700 dark:text-slate-300">
                    {report.originalSubtitleVn}
                  </div>
                </div>

                <div className="border-t border-slate-100 dark:border-slate-800/80 pt-3 text-xs">
                  <span className="font-bold text-amber-700 dark:text-amber-400 block mb-0.5">
                    Phản ánh lệch mốc:
                  </span>
                  <p className="text-slate-700 dark:text-slate-300">
                    {report.reportedReason}
                  </p>
                </div>

                <div className="pt-2 flex items-center justify-end border-t border-slate-100 dark:border-slate-800/80 text-xs">
                  <button
                    type="button"
                    onClick={handleGoToVideoEdit}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200 transition-colors cursor-pointer"
                  >
                    <span>Mở video để sửa mốc phụ đề</span>
                    <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* ĐƯỜNG KẺ NGANG */}
          <div className="border-t border-slate-200/60 dark:border-slate-800/60" />

          {/* 6. PHẦN PHẢN HỒI CỦA HỌC VIÊN: GOM SỐ LIỆU, BỎ NGOẶC KÉP, TÊN TRÊN - NỘI DUNG GIỮA - THỜI GIAN DƯỚI, PHÂN BIỆT TRÌNH ĐỘ */}
          <div className="space-y-3.5">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              {report.upvotesCount || 4} báo cáo · 2 có phản hồi chi tiết
            </h2>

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
                return (
                  <div
                    key={fb.id}
                    className="p-3.5 sm:p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151f28] space-y-2 shadow-2xs hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
                  >
                    {/* Dòng trên: Tên người + Trình độ học viên */}
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                          {fb.reporterName}
                        </span>
                        <span className="px-1.5 py-0.2 rounded text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                          {level}
                        </span>
                      </div>
                      <span className="text-slate-600 dark:text-slate-300 text-[11px]">
                        Học viên Rakushu
                      </span>
                    </div>

                    {/* Dòng giữa: Nội dung phản hồi (bỏ dấu ngoặc kép trang trí) */}
                    <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed font-normal">
                      {fb.comment}
                    </p>

                    {/* Dòng dưới: Thời gian & lựa chọn */}
                    <div className="text-xs text-slate-600 dark:text-slate-300 flex items-center gap-2 pt-1 border-t border-slate-100 dark:border-slate-800/80">
                      <span>{fb.timeFormatted}</span>
                      {fb.userSelection && (
                        <>
                          <span>·</span>
                          <span className="text-[#5B8267] dark:text-[#84b291] font-semibold bg-[#5B8267]/10 px-1.5 py-0.5 rounded text-[11px]">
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
        <div className="lg:col-span-5 xl:col-span-4 space-y-4">
          <div className="bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4 shadow-2xs">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Quyết định xử lý
            </h2>

            {/* Ô GHI CHÚ */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label className="font-semibold text-slate-800 dark:text-slate-200">
                  Ghi chú
                </label>
                <span className="text-[11px] text-slate-600 dark:text-slate-300">
                  bắt buộc khi bác bỏ, tùy chọn khi hoàn tất
                </span>
              </div>

              {/* Textarea cao 3-4 dòng */}
              <textarea
                value={curatorNotes}
                onChange={(e) => setCuratorNotes(e.target.value)}
                placeholder="Nhập ghi chú xử lý hoặc lý do quyết định..."
                rows={4}
                className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-1.5 focus:ring-[#5B8267]/50 resize-y"
              />

              {/* Dòng nói rõ ngay dưới ô textarea */}
              <p className="text-[11px] text-slate-600 dark:text-slate-300 pt-0.5">
                Ghi chú nội bộ dành cho đội ngũ kiểm duyệt, không gửi cho học viên.
              </p>
            </div>

            {/* 3. TÁCH TRẠNG THÁI KHỎI QUYẾT ĐỊNH: 2 NÚT [ ĐÁNH DẤU ĐÃ XỬ LÝ ] VÀ [ BÁC BỎ BÁO CÁO ] */}
            <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800/80">
              {/* Nút chính: màu đặc, duy nhất */}
              <button
                type="button"
                onClick={handleResolve}
                className="w-full py-2.5 px-3 rounded-lg bg-[#5B8267] hover:bg-[#4a6b54] text-white text-xs font-bold transition-colors cursor-pointer shadow-2xs"
              >
                Đánh dấu đã xử lý
              </button>

              {/* Nút phụ: viền hoặc chữ, có xác nhận ngắn vì khó hoàn tác */}
              {!isRejectConfirming ? (
                <button
                  type="button"
                  onClick={() => setIsRejectConfirming(true)}
                  className="w-full py-2 px-3 text-center rounded-lg border border-slate-200 dark:border-slate-700 hover:border-rose-300 hover:text-rose-600 bg-white dark:bg-[#151f28] text-xs font-semibold text-slate-600 dark:text-slate-400 transition-colors cursor-pointer"
                >
                  Bác bỏ báo cáo
                </button>
              ) : (
                <div className="p-2.5 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50/50 dark:bg-rose-950/20 space-y-2 animate-in fade-in">
                  <p className="text-[11px] font-semibold text-rose-700 dark:text-rose-400">
                    Xác nhận bác bỏ báo cáo này? (Khó hoàn tác)
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsRejectConfirming(false)}
                      className="flex-1 py-1 px-2 rounded text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                    >
                      Hủy
                    </button>
                    <button
                      type="button"
                      onClick={handleConfirmReject}
                      className="flex-1 py-1 px-2 rounded text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white"
                    >
                      Xác nhận
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>


    </div>
  );
}
