"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  FileText,
  Film,
  HelpCircle,
  BookOpen,
  Search,
  ExternalLink,
  CheckCircle2,
  Clock,
  AlertCircle,
  Inbox,
  ArrowUpRight,
} from "lucide-react";
import { CuratorEvidenceData } from "@/types/curator-dashboard";
import { cn } from "@/lib/utils";

type EvidenceTabKey = "reports" | "videos" | "questions" | "knowledge";

interface CuratorEvidenceTableProps {
  evidence: CuratorEvidenceData;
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

export function CuratorEvidenceTable({ evidence }: CuratorEvidenceTableProps) {
  const [activeTab, setActiveTab] = useState<EvidenceTabKey>("reports");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [page, setPage] = useState<number>(1);
  const pageSize = 8;

  // Lọc dữ liệu theo tab và từ khóa tìm kiếm
  const filteredData = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();

    if (activeTab === "reports") {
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

    if (activeTab === "videos") {
      const list = evidence.videos || [];
      if (!q) return list;
      return list.filter(
        (v) =>
          v.title?.toLowerCase().includes(q) ||
          v.status?.toLowerCase().includes(q) ||
          ((v as any).level || (v as any).proficiencyLevel?.code || "")?.toLowerCase().includes(q)
      );
    }

    if (activeTab === "questions") {
      const list = evidence.draftQuestions || [];
      if (!q) return list;
      return list.filter(
        (question) =>
          (question.question || question.expression || (question as any).title)?.toLowerCase().includes(q) ||
          (question.questionTypeCode || (question as any).questionType || "")?.toLowerCase().includes(q)
      );
    }

    if (activeTab === "knowledge") {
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
  }, [activeTab, searchQuery, evidence]);

  // Phân trang
  const totalPages = Math.ceil(filteredData.length / pageSize) || 1;
  const paginatedData = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredData.slice(start, start + pageSize);
  }, [filteredData, page, pageSize]);

  // Đổi tab: reset search và page
  const handleTabChange = (tab: EvidenceTabKey) => {
    setActiveTab(tab);
    setSearchQuery("");
    setPage(1);
  };

  const tabsConfig = [
    {
      key: "reports" as EvidenceTabKey,
      label: "Báo cáo lỗi từ học viên",
      subLabel: "curation.reports",
      count: evidence.reports?.length || 0,
      icon: FileText,
      href: "/curator/reports",
      btnLabel: "Mở trang Xử lý báo cáo",
    },
    {
      key: "videos" as EvidenceTabKey,
      label: "Video bài học hệ thống",
      subLabel: "material.videos",
      count: evidence.videos?.length || 0,
      icon: Film,
      href: "/curator/videos",
      btnLabel: "Mở trang Duyệt video",
    },
    {
      key: "questions" as EvidenceTabKey,
      label: "Câu hỏi Quiz chờ duyệt",
      subLabel: "srs.questions",
      count: evidence.draftQuestions?.length || 0,
      icon: HelpCircle,
      href: "/curator/question-bank",
      btnLabel: "Mở Ngân hàng câu hỏi",
    },
    {
      key: "knowledge" as EvidenceTabKey,
      label: "Kho Tri thức & Từ vựng mới",
      subLabel: "knowledge.knowledge_units",
      count: evidence.pendingKnowledgeUnits?.length || 0,
      icon: BookOpen,
      href: "/curator/knowledge",
      btnLabel: "Mở Kho Tri thức & Từ điển",
    },
  ];

  const currentTabConfig = tabsConfig.find((t) => t.key === activeTab)!;

  return (
    <section className="rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-2xs space-y-4">
      {/* Header khối chứng minh */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800/80">
        <div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-[#5B8267] dark:text-emerald-400" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Bảng dữ liệu chứng minh thực tế (Evidence & Audit Log)
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Mọi số liệu thống kê ở trên đều được truy xuất 1:1 từ Database, có danh sách từng bản ghi đối chiếu bên dưới
          </p>
        </div>

        <Link
          href={currentTabConfig.href}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#5B8267] hover:bg-[#476852] text-white text-xs font-bold transition-all shadow-2xs self-start sm:self-auto cursor-pointer"
        >
          <span>{currentTabConfig.btnLabel}</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Tabs chuyển đổi các bảng dữ liệu */}
      <div className="flex flex-wrap gap-2 border-b border-slate-100 dark:border-slate-800/80 pb-2">
        {tabsConfig.map((t) => {
          const Icon = t.icon;
          const isActive = activeTab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => handleTabChange(t.key)}
              className={cn(
                "inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer border",
                isActive
                  ? "bg-[#5B8267]/10 dark:bg-[#5B8267]/20 border-[#5B8267]/40 text-[#5B8267] dark:text-emerald-400 font-bold shadow-2xs"
                  : "bg-slate-50 dark:bg-slate-900/60 border-slate-200/60 dark:border-slate-800/60 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              )}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{t.label}</span>
              <span
                className={cn(
                  "px-1.5 py-0.2 rounded-full text-[10px] font-mono font-bold",
                  isActive
                    ? "bg-[#5B8267] text-white"
                    : "bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                )}
              >
                {t.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Thanh tìm kiếm bảng chứng minh */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            placeholder={`Tìm kiếm trong ${currentTabConfig.label.toLowerCase()}...`}
            className="w-full pl-9 pr-3 py-1.5 rounded-xl text-xs bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#5B8267]"
          />
        </div>
        <span className="text-xs text-slate-400 ml-auto hidden sm:inline">
          Hiển thị {filteredData.length > 0 ? (page - 1) * pageSize + 1 : 0} -{" "}
          {Math.min(page * pageSize, filteredData.length)} / {filteredData.length} bản ghi
        </span>
      </div>

      {/* Nội dung bảng tương ứng từng tab */}
      <div className="overflow-x-auto rounded-xl border border-slate-200/60 dark:border-slate-800/60">
        {filteredData.length === 0 ? (
          <div className="py-12 flex flex-col items-center justify-center text-center p-4">
            <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mb-2">
              <Inbox className="w-5 h-5" />
            </div>
            <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Chưa có bản ghi nào trong cơ sở dữ liệu
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {searchQuery
                ? `Không tìm thấy kết quả nào khớp với "${searchQuery}". Hãy thử từ khóa khác.`
                : `Hệ thống chưa ghi nhận bản ghi nào trong bảng ${currentTabConfig.subLabel}.`}
            </p>
          </div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-900/80 text-slate-500 dark:text-slate-400 border-b border-slate-200/60 dark:border-slate-800/60">
              {activeTab === "reports" && (
                <tr>
                  <th className="py-2.5 px-3 font-semibold">Mã báo cáo</th>
                  <th className="py-2.5 px-3 font-semibold">Loại lỗi</th>
                  <th className="py-2.5 px-3 font-semibold">Đối tượng</th>
                  <th className="py-2.5 px-3 font-semibold">Nội dung chi tiết</th>
                  <th className="py-2.5 px-3 font-semibold">Trạng thái</th>
                  <th className="py-2.5 px-3 font-semibold">Thời gian</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Thao tác</th>
                </tr>
              )}
              {activeTab === "videos" && (
                <tr>
                  <th className="py-2.5 px-3 font-semibold">Tiêu đề video</th>
                  <th className="py-2.5 px-3 font-semibold">Trình độ</th>
                  <th className="py-2.5 px-3 font-semibold">Trạng thái</th>
                  <th className="py-2.5 px-3 font-semibold">Thời lượng</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Thao tác</th>
                </tr>
              )}
              {activeTab === "questions" && (
                <tr>
                  <th className="py-2.5 px-3 font-semibold">Nội dung câu hỏi Quiz</th>
                  <th className="py-2.5 px-3 font-semibold">Dạng câu hỏi</th>
                  <th className="py-2.5 px-3 font-semibold">Trạng thái</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Thao tác</th>
                </tr>
              )}
              {activeTab === "knowledge" && (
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
              {activeTab === "reports" &&
                paginatedData.map((report: any) => {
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
                      <td className="py-2.5 px-3 text-slate-400 text-[11px] whitespace-nowrap">
                        {report.createdAt
                          ? new Date(report.createdAt).toLocaleDateString("vi-VN", {
                              day: "2-digit",
                              month: "2-digit",
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : "—"}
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

              {activeTab === "videos" &&
                paginatedData.map((video: any) => {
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
                          {video.level || "N/A"}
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

              {activeTab === "questions" &&
                paginatedData.map((question: any) => (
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

              {activeTab === "knowledge" &&
                paginatedData.map((unit: any) => (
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

      {/* Phân trang */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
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
  );
}
