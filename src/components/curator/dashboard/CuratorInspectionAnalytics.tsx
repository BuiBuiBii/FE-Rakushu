"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  BarChart3,
  FileText,
  Film,
  HelpCircle,
  BookOpen,
  Search,
  ArrowUpRight,
  CheckCircle2,
  Inbox,
  Clock,
  Layers,
  MousePointerClick,
  ChevronRight,
} from "lucide-react";
import {
  CuratorDashboardData,
  CuratorEvidenceData,
} from "@/types/curator-dashboard";
import { cn } from "@/lib/utils";

type DomainKey = "reports" | "videos" | "questions" | "knowledge";

interface CuratorInspectionAnalyticsProps {
  data: CuratorDashboardData;
}

const CATEGORY_LABELS: Record<string, string> = {
  Mistranslation: "Sai nghĩa từ vựng",
  SubtitleTranslationError: "Lệch phụ đề / câu thoại",
  WrongAnswerKey: "Lỗi câu hỏi Quiz",
  AudioVideoSync: "Lệch âm thanh",
  IncorrectMatching: "Gán sai ngữ cảnh",
  GrammarError: "Lỗi ngữ pháp",
  Typo: "Lỗi chính tả",
  Other: "Lỗi khác",
};

export function CuratorInspectionAnalytics({ data }: CuratorInspectionAnalyticsProps) {
  const {
    reportsAnalytics,
    videosAnalytics,
    questionsQualityAnalytics,
    evidence,
  } = data;

  // State chọn hạng mục kiểm định (Mặc định chọn Báo cáo lỗi)
  const [selectedDomain, setSelectedDomain] = useState<DomainKey>("reports");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [page, setPage] = useState<number>(1);
  const pageSize = 7;

  // Cấu hình 4 dòng của BẢNG 1 (BẢNG THỐNG KÊ TỔNG HỢP)
  const domainsSummary = useMemo(() => {
    // 1. Báo cáo lỗi
    const repPending = reportsAnalytics.pendingCount + reportsAnalytics.inReviewCount;
    const repBadge =
      repPending === 0
        ? { emoji: "🟢", text: "Đã xử lý hết", cls: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-200" }
        : repPending > 5
        ? { emoji: "🔴", text: "Ưu tiên gấp", cls: "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 border-rose-200" }
        : { emoji: "🟡", text: "Đang xử lý", cls: "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 border-amber-200" };

    // 2. Video bài học
    const vidPending = videosAnalytics.pendingCount + videosAnalytics.reviewingCount;
    const vidBadge =
      vidPending === 0
        ? { emoji: "🟢", text: "Đã sẵn sàng", cls: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-200" }
        : { emoji: "🟡", text: "Chờ kiểm định", cls: "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 border-amber-200" };

    // 3. Câu hỏi Quiz SRS
    const qDraft = questionsQualityAnalytics.draftCount;
    const qBadge =
      qDraft === 0
        ? { emoji: "🟢", text: "100% Khả dụng", cls: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-200" }
        : { emoji: "🟡", text: "Nháp chờ duyệt", cls: "bg-yellow-50 text-yellow-800 dark:bg-yellow-950/40 dark:text-yellow-300 border-yellow-200" };

    // 4. Kho Tri thức & Từ điển
    const knPending = questionsQualityAnalytics.pendingKnowledgeUnitsCount;
    const knTotal = questionsQualityAnalytics.activeKnowledgeUnitsCount + knPending;
    const knRate = knTotal > 0 ? Math.round((questionsQualityAnalytics.activeKnowledgeUnitsCount / knTotal) * 100) : 0;
    const knBadge =
      knPending === 0
        ? { emoji: "🟢", text: "Đã kích hoạt", cls: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-200" }
        : { emoji: "🟡", text: "Chờ nạp từ", cls: "bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300 border-sky-200" };

    return [
      {
        id: "reports" as DomainKey,
        name: "Báo cáo lỗi học viên",
        dbTable: "curation.reports",
        icon: FileText,
        total: reportsAnalytics.totalReports,
        pending: repPending,
        completed: reportsAnalytics.resolvedCount,
        rate: reportsAnalytics.resolutionRatePercent,
        rateLabel: "Tỷ lệ xử lý",
        badge: repBadge,
        href: "/curator/reports",
        btnLabel: "Xử lý báo cáo",
      },
      {
        id: "videos" as DomainKey,
        name: "Kho Video bài học",
        dbTable: "material.videos",
        icon: Film,
        total: videosAnalytics.totalVideos,
        pending: vidPending,
        completed: videosAnalytics.readyCount,
        rate: videosAnalytics.readyPercentage,
        rateLabel: "Tỷ lệ sẵn sàng",
        badge: vidBadge,
        href: "/curator/videos",
        btnLabel: "Duyệt video",
      },
      {
        id: "questions" as DomainKey,
        name: "Ngân hàng Câu hỏi SRS",
        dbTable: "srs.questions",
        icon: HelpCircle,
        total: questionsQualityAnalytics.totalQuestions,
        pending: qDraft,
        completed: questionsQualityAnalytics.publishedCount,
        rate: questionsQualityAnalytics.publishedPercentage,
        rateLabel: "Tỷ lệ phát hành",
        badge: qBadge,
        href: "/curator/question-bank",
        btnLabel: "Duyệt câu hỏi",
      },
      {
        id: "knowledge" as DomainKey,
        name: "Kho Tri thức & Từ điển",
        dbTable: "knowledge.knowledge_units",
        icon: BookOpen,
        total: knTotal,
        pending: knPending,
        completed: questionsQualityAnalytics.activeKnowledgeUnitsCount,
        rate: knRate,
        rateLabel: "Tỷ lệ kích hoạt",
        badge: knBadge,
        href: "/curator/knowledge",
        btnLabel: "Mở Kho tri thức",
      },
    ];
  }, [reportsAnalytics, videosAnalytics, questionsQualityAnalytics]);

  // Hạng mục hiện đang được chọn
  const activeDomainConfig = domainsSummary.find((d) => d.id === selectedDomain)!;

  // Lọc dữ liệu chứng minh cho BẢNG 2 theo hạng mục được chọn
  const filteredEvidence = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();

    if (selectedDomain === "reports") {
      const list = evidence.reports || [];
      if (!q) return list;
      return list.filter(
        (r) =>
          r.id?.toLowerCase().includes(q) ||
          r.category?.toLowerCase().includes(q) ||
          r.targetTitle?.toLowerCase().includes(q) ||
          r.targetType?.toLowerCase().includes(q) ||
          r.status?.toLowerCase().includes(q)
      );
    }

    if (selectedDomain === "videos") {
      const list = evidence.videos || [];
      if (!q) return list;
      return list.filter(
        (v) =>
          v.title?.toLowerCase().includes(q) ||
          v.status?.toLowerCase().includes(q) ||
          ((v as any).level || (v as any).proficiencyLevel?.code || "")?.toLowerCase().includes(q)
      );
    }

    if (selectedDomain === "questions") {
      const list = evidence.draftQuestions || [];
      if (!q) return list;
      return list.filter(
        (question) =>
          (question.question || question.expression || (question as any).title)?.toLowerCase().includes(q) ||
          (question.questionTypeCode || (question as any).questionType || "")?.toLowerCase().includes(q)
      );
    }

    if (selectedDomain === "knowledge") {
      const list = evidence.pendingKnowledgeUnits || [];
      if (!q) return list;
      return list.filter(
        (k) =>
          k.expression?.toLowerCase().includes(q) ||
          k.reading?.toLowerCase().includes(q) ||
          k.knowledgeType?.toLowerCase().includes(q) ||
          k.sourceType?.toLowerCase().includes(q)
      );
    }

    return [];
  }, [selectedDomain, searchQuery, evidence]);

  // Phân trang cho BẢNG 2
  const totalPages = Math.ceil(filteredEvidence.length / pageSize) || 1;
  const paginatedEvidence = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredEvidence.slice(start, start + pageSize);
  }, [filteredEvidence, page, pageSize]);

  const handleSelectDomain = (domain: DomainKey) => {
    setSelectedDomain(domain);
    setSearchQuery("");
    setPage(1);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch w-full">
      {/* =========================================================================
          KHỐI 1: BẢNG THỐNG KÊ TỔNG HỢP (TỶ LỆ 5/12)
          Mô hình chuẩn: Bảng ma trận các hạng mục kiểm định, click dòng để chọn
         ========================================================================= */}
      <section className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-2xs flex flex-col justify-between space-y-4">
        <div>
          {/* Header Bảng 1 */}
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800/80">
            <div>
              <div className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-[#5B8267] dark:text-emerald-400 shrink-0" />
                <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white tracking-tight">
                  BẢNG THỐNG KÊ TỔNG HỢP KIỂM ĐỊNH
                </h2>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Tổng hợp 4 hạng mục kiểm định cốt lõi. Bấm vào dòng để xem dữ liệu chứng minh.
              </p>
            </div>
          </div>

          {/* Bảng ma trận 4 hạng mục */}
          <div className="overflow-x-auto mt-2">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200/80 dark:border-slate-800 text-[11px] font-bold text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-900/60 uppercase">
                  <th className="py-2.5 px-3 font-semibold">Hạng mục kiểm định</th>
                  <th className="py-2.5 px-2 font-semibold text-center">Tổng</th>
                  <th className="py-2.5 px-2 font-semibold text-center text-amber-600 dark:text-amber-400">Tồn đọng</th>
                  <th className="py-2.5 px-2 font-semibold text-center text-emerald-600 dark:text-emerald-400">Đã duyệt</th>
                  <th className="py-2.5 px-2 font-semibold text-center">Tỷ lệ</th>
                  <th className="py-2.5 px-3 font-semibold text-center">Đánh giá</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {domainsSummary.map((item) => {
                  const isSelected = item.id === selectedDomain;
                  const Icon = item.icon;

                  return (
                    <tr
                      key={item.id}
                      onClick={() => handleSelectDomain(item.id)}
                      className={cn(
                        "group cursor-pointer transition-all select-none",
                        isSelected
                          ? "bg-[#5B8267]/10 dark:bg-[#5B8267]/20 ring-2 ring-inset ring-[#5B8267] font-semibold"
                          : "hover:bg-slate-50/90 dark:hover:bg-slate-900/50"
                      )}
                    >
                      {/* Cột 1: Hạng mục & Tên bảng DB */}
                      <td className="py-3 px-3 align-middle">
                        <div className="flex items-center gap-2">
                          <div
                            className={cn(
                              "w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors text-xs font-bold",
                              isSelected
                                ? "bg-[#5B8267] text-white"
                                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                            )}
                          >
                            <Icon className="w-3.5 h-3.5" />
                          </div>
                          <div>
                            <span className="font-bold text-slate-900 dark:text-white block text-xs">
                              {item.name}
                            </span>
                            <span className="text-[10px] text-slate-400 font-mono block">
                              {item.dbTable}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Cột 2: Tổng số */}
                      <td className="py-3 px-2 text-center font-mono font-bold text-slate-800 dark:text-slate-200">
                        {item.total}
                      </td>

                      {/* Cột 3: Tồn đọng (Cần xử lý) */}
                      <td className="py-3 px-2 text-center font-mono font-bold text-amber-600 dark:text-amber-400">
                        {item.pending}
                      </td>

                      {/* Cột 4: Đã xong (Khả dụng) */}
                      <td className="py-3 px-2 text-center font-mono font-bold text-emerald-600 dark:text-emerald-400">
                        {item.completed}
                      </td>

                      {/* Cột 5: Tỷ lệ % */}
                      <td className="py-3 px-2 text-center font-mono font-bold text-slate-700 dark:text-slate-300">
                        {item.rate}%
                      </td>

                      {/* Cột 6: Đánh giá trạng thái */}
                      <td className="py-3 px-3 text-center whitespace-nowrap">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border",
                            item.badge.cls
                          )}
                        >
                          <span>{item.badge.emoji}</span>
                          <span>{item.badge.text}</span>
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Thông tin SLA và chỉ số phụ bên dưới Bảng 1 */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-sky-500" />
              <span>Thời gian xử lý báo cáo trung bình (SLA):</span>
            </span>
            <span className="font-mono font-bold text-[#2E90D9] dark:text-sky-400">
              {reportsAnalytics.avgResolutionHours !== null
                ? `${reportsAnalytics.avgResolutionHours} giờ / báo cáo`
                : "0.0 giờ"}
            </span>
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span>Phân bổ khiếu nại học viên:</span>
            <span>
              LearningUnit ({reportsAnalytics.targetTypeDistribution.learningUnitPercent}%) · Quiz ({reportsAnalytics.targetTypeDistribution.bankQuestionPercent}%) · Nghĩa ({reportsAnalytics.targetTypeDistribution.knowledgeMeaningPercent}%)
            </span>
          </div>
        </div>
      </section>

      {/* =========================================================================
          KHỐI 2: BẢNG DỮ LIỆU THỰC TẾ CHỨNG MINH (TỶ LỆ 7/12)
          Mô hình chuẩn: Liệt kê chi tiết từng dòng bản ghi của hạng mục đang chọn
         ========================================================================= */}
      <section className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-2xs flex flex-col justify-between space-y-4">
        <div>
          {/* Header Bảng 2 */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800/80">
            <div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-[#5B8267] dark:text-emerald-400 shrink-0" />
                <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white tracking-tight">
                  BẢNG DỮ LIỆU CHỨNG MINH: {activeDomainConfig.name.toUpperCase()}
                </h2>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Các bản ghi thực tế đối chiếu 1:1 từ bảng <code className="font-mono text-[#5B8267]">{activeDomainConfig.dbTable}</code>
              </p>
            </div>

            <Link
              href={activeDomainConfig.href}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#5B8267] hover:bg-[#476852] text-white text-xs font-bold transition-all shadow-2xs self-start sm:self-auto cursor-pointer"
            >
              <span>{activeDomainConfig.btnLabel}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Thanh tìm kiếm & thống kê số bản ghi */}
          <div className="flex items-center gap-2 my-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder={`Tìm kiếm trong ${activeDomainConfig.name.toLowerCase()}...`}
                className="w-full pl-9 pr-3 py-1.5 rounded-xl text-xs bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#5B8267]"
              />
            </div>
            <span className="text-xs text-slate-400 ml-auto hidden sm:inline">
              Hiển thị {filteredEvidence.length > 0 ? (page - 1) * pageSize + 1 : 0} -{" "}
              {Math.min(page * pageSize, filteredEvidence.length)} / {filteredEvidence.length} bản ghi
            </span>
          </div>

          {/* Bảng dữ liệu chứng minh chi tiết */}
          <div className="overflow-x-auto rounded-xl border border-slate-200/60 dark:border-slate-800/60">
            {filteredEvidence.length === 0 ? (
              <div className="py-12 flex flex-col items-center justify-center text-center p-4">
                <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mb-2">
                  <Inbox className="w-5 h-5" />
                </div>
                <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Không có bản ghi nào trong cơ sở dữ liệu
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  {searchQuery
                    ? `Không tìm thấy kết quả khớp với "${searchQuery}".`
                    : `Bảng ${activeDomainConfig.dbTable} hiện chưa có dữ liệu tồn đọng.`}
                </p>
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-900/80 text-slate-500 dark:text-slate-400 border-b border-slate-200/60 dark:border-slate-800/60">
                  {selectedDomain === "reports" && (
                    <tr>
                      <th className="py-2.5 px-3 font-semibold">Mã vé</th>
                      <th className="py-2.5 px-3 font-semibold">Loại lỗi</th>
                      <th className="py-2.5 px-3 font-semibold">Đối tượng</th>
                      <th className="py-2.5 px-3 font-semibold">Chi tiết mục tiêu</th>
                      <th className="py-2.5 px-3 font-semibold">Trạng thái</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Thao tác</th>
                    </tr>
                  )}
                  {selectedDomain === "videos" && (
                    <tr>
                      <th className="py-2.5 px-3 font-semibold">Tiêu đề video bài học</th>
                      <th className="py-2.5 px-3 font-semibold">Trình độ</th>
                      <th className="py-2.5 px-3 font-semibold">Trạng thái</th>
                      <th className="py-2.5 px-3 font-semibold">Thời lượng</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Thao tác</th>
                    </tr>
                  )}
                  {selectedDomain === "questions" && (
                    <tr>
                      <th className="py-2.5 px-3 font-semibold">Nội dung câu hỏi Quiz</th>
                      <th className="py-2.5 px-3 font-semibold">Dạng câu hỏi</th>
                      <th className="py-2.5 px-3 font-semibold">Trạng thái</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Thao tác</th>
                    </tr>
                  )}
                  {selectedDomain === "knowledge" && (
                    <tr>
                      <th className="py-2.5 px-3 font-semibold">Từ vựng / Kanji</th>
                      <th className="py-2.5 px-3 font-semibold">Cách đọc (Kana)</th>
                      <th className="py-2.5 px-3 font-semibold">Dạng từ</th>
                      <th className="py-2.5 px-3 font-semibold">Nguồn gốc</th>
                      <th className="py-2.5 px-3 font-semibold">Trạng thái</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Thao tác</th>
                    </tr>
                  )}
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {/* TAB 1: BÁO CÁO LỖI */}
                  {selectedDomain === "reports" &&
                    paginatedEvidence.map((report: any) => {
                      const label = CATEGORY_LABELS[report.category] || report.category;
                      const isPending = report.status === "Pending";
                      const isInReview = report.status === "InReview";
                      const isResolved = report.status === "Resolved";

                      return (
                        <tr
                          key={report.id || report.reportId}
                          className="hover:bg-slate-50/60 dark:hover:bg-slate-900/40 transition-colors"
                        >
                          <td className="py-2.5 px-3 font-mono text-[11px] text-slate-500">
                            {report.id ? report.id.substring(0, 8) : "N/A"}
                          </td>
                          <td className="py-2.5 px-3 font-medium text-slate-800 dark:text-slate-200">
                            {label}
                          </td>
                          <td className="py-2.5 px-3">
                            <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                              {report.targetType}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-slate-600 dark:text-slate-400 max-w-xs truncate">
                            {report.targetTitle || "Không có tiêu đề mục tiêu"}
                          </td>
                          <td className="py-2.5 px-3">
                            <span
                              className={cn(
                                "px-2 py-0.5 rounded-full text-[10px] font-bold inline-flex items-center gap-1",
                                isPending && "bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400 border border-rose-200 dark:border-rose-900/60",
                                isInReview && "bg-sky-50 text-sky-600 dark:bg-sky-950/40 dark:text-sky-400 border border-sky-200 dark:border-sky-900/60",
                                isResolved && "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900/60",
                                !isPending && !isInReview && !isResolved && "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                              )}
                            >
                              {report.status}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <Link
                              href={`/curator/reports?id=${report.id}`}
                              className="text-[#5B8267] dark:text-[#7da78c] hover:underline font-bold text-[11px]"
                            >
                              Xử lý ➔
                            </Link>
                          </td>
                        </tr>
                      );
                    })}

                  {/* TAB 2: VIDEO */}
                  {selectedDomain === "videos" &&
                    paginatedEvidence.map((video: any) => {
                      const isReady = video.status === "Ready" || video.status === "Approved";
                      const isReviewing = video.status === "Reviewing";
                      const isPending = video.status === "Pending";

                      return (
                        <tr
                          key={video.id}
                          className="hover:bg-slate-50/60 dark:hover:bg-slate-900/40 transition-colors"
                        >
                          <td className="py-2.5 px-3 font-medium text-slate-800 dark:text-slate-200 max-w-sm truncate">
                            {video.title}
                          </td>
                          <td className="py-2.5 px-3">
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                              {(video as any).level || (video as any).proficiencyLevel?.code || "N/A"}
                            </span>
                          </td>
                          <td className="py-2.5 px-3">
                            <span
                              className={cn(
                                "px-2 py-0.5 rounded-full text-[10px] font-bold inline-flex items-center gap-1",
                                isReady && "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-200",
                                isReviewing && "bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400 border border-amber-200",
                                isPending && "bg-sky-50 text-sky-600 dark:bg-sky-950/40 dark:text-sky-400 border border-sky-200",
                                !isReady && !isReviewing && !isPending && "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                              )}
                            >
                              {video.status}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-slate-500 font-mono text-[11px]">
                            {video.duration ? `${Math.floor(video.duration / 60)}p ${video.duration % 60}s` : "—"}
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <Link
                              href={`/curator/videos`}
                              className="text-[#5B8267] dark:text-[#7da78c] hover:underline font-bold text-[11px]"
                            >
                              Kiểm định ➔
                            </Link>
                          </td>
                        </tr>
                      );
                    })}

                  {/* TAB 3: CÂU HỎI QUIZ DRAFT */}
                  {selectedDomain === "questions" &&
                    paginatedEvidence.map((question: any) => (
                      <tr
                        key={question.id}
                        className="hover:bg-slate-50/60 dark:hover:bg-slate-900/40 transition-colors"
                      >
                        <td className="py-2.5 px-3 font-medium text-slate-800 dark:text-slate-200 max-w-md truncate">
                          {question.question || question.expression || "Câu hỏi không có tiêu đề"}
                        </td>
                        <td className="py-2.5 px-3">
                          <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                            {question.questionTypeCode || "Trắc nghiệm"}
                          </span>
                        </td>
                        <td className="py-2.5 px-3">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-yellow-50 text-yellow-700 dark:bg-yellow-950/40 dark:text-yellow-400 border border-yellow-200 dark:border-yellow-900/60">
                            Nháp (Status = 1)
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <Link
                            href={`/curator/question-bank`}
                            className="text-[#5B8267] dark:text-[#7da78c] hover:underline font-bold text-[11px]"
                          >
                            Thẩm định ➔
                          </Link>
                        </td>
                      </tr>
                    ))}

                  {/* TAB 4: KHO TRI THỨC / TỪ OOV */}
                  {selectedDomain === "knowledge" &&
                    paginatedEvidence.map((unit: any) => (
                      <tr
                        key={unit.id}
                        className="hover:bg-slate-50/60 dark:hover:bg-slate-900/40 transition-colors"
                      >
                        <td className="py-2.5 px-3 font-bold text-slate-900 dark:text-slate-100 font-japanese text-sm">
                          {unit.expression || "—"}
                        </td>
                        <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300 font-japanese text-xs">
                          {unit.reading || "—"}
                        </td>
                        <td className="py-2.5 px-3">
                          <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                            {unit.knowledgeType || "Word"}
                          </span>
                        </td>
                        <td className="py-2.5 px-3">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400 border border-sky-200 dark:border-sky-900/60">
                            {unit.sourceType || "OovDetected"}
                          </span>
                        </td>
                        <td className="py-2.5 px-3">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400 border border-amber-200 dark:border-amber-900/60">
                            {unit.isActive ? "Đã kích hoạt" : "Chờ kích hoạt"}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <Link
                            href={`/curator/knowledge`}
                            className="text-[#5B8267] dark:text-[#7da78c] hover:underline font-bold text-[11px]"
                          >
                            Duyệt vào từ điển ➔
                          </Link>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Phân trang Bảng 2 */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800/80">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Trang {page} / {totalPages}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 disabled:opacity-40 cursor-pointer"
              >
                Trước
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 disabled:opacity-40 cursor-pointer"
              >
                Sau
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
