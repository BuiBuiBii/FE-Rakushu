"use client";

import React, { useState, useEffect, useCallback, useMemo, Suspense } from "react";
import Link from "next/link";
import {
  Search,
  Plus,
  ChevronRight,
  ChevronLeft,
  Home,
  Film,
  Volume2,
  Image as ImageIcon,
  AlertCircle,
  RotateCcw,
  CheckCircle2,
  Clock,
  HelpCircle,
  Sparkles,
  X,
} from "lucide-react";
import { BankQuestionDto, GetBankQuestionsParams, BankQuestionStatus, BankQuestionStatsDto } from "@/types/srs-api";
import { SRS_QUESTION_TYPES, resolveQuestionType } from "@/types/question-bank";
import { srsApi } from "@/api/srs.api";

// ─── KPI Card Component ────────────────────────────────────────────────────────
const KpiCard: React.FC<{
  title: string;
  value: string | number;
  subtitle: string;
  accent?: boolean;
}> = ({ title, value, subtitle, accent }) => (
  <div
    className={`rounded-xl bg-white dark:bg-[#151f28] p-4 border shadow-xs flex flex-col items-start transition-all hover:border-[#5B8267]/50 ${
      accent
        ? "border-[#5B8267]/40 ring-1 ring-[#5B8267]/20"
        : "border-slate-200 dark:border-slate-800"
    }`}
  >
    <span className="text-xs text-slate-500 dark:text-slate-400 mb-1">{title}</span>
    <span className="text-2xl font-bold font-mono text-[#5B8267] dark:text-[#7ba989]">{value}</span>
    <span className="text-[11px] text-slate-400 mt-1">{subtitle}</span>
  </div>
);

// ─── Skeleton Loading Component (Table style) ──────────────────────────────────
const TableSkeleton: React.FC = () => (
  <div className="bg-white dark:bg-[#151f28] rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs animate-pulse">
    <div className="h-11 bg-slate-100 dark:bg-[#0e161e] border-b border-slate-200 dark:border-slate-800" />
    <div className="divide-y divide-slate-200 dark:divide-slate-800">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="p-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1">
            <div className="space-y-2 flex-1">
              <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-1/4" />
              <div className="h-3 bg-slate-100 dark:bg-slate-800 rounded w-1/2" />
            </div>
          </div>
          <div className="h-6 bg-slate-200 dark:bg-slate-700 rounded-full w-24 shrink-0" />
          <div className="h-7 bg-slate-200 dark:bg-slate-700 rounded-lg w-16 shrink-0" />
        </div>
      ))}
    </div>
  </div>
);

// ─── Main Question Bank Content Component ──────────────────────────────────────
function QuestionBankContent() {
  const [questions, setQuestions] = useState<BankQuestionDto[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Thống kê toàn bộ Ngân hàng Câu hỏi trong Database (Không giới hạn bởi bảng hiện tại)
  const [bankStats, setBankStats] = useState<BankQuestionStatsDto>({
    total: 0,
    draft: 0,
    published: 0,
    media: 0,
  });
  const [isStatsLoading, setIsStatsLoading] = useState<boolean>(true);

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedTypeId, setSelectedTypeId] = useState<string>("ALL");
  const [selectedReviewStatus, setSelectedReviewStatus] = useState<"ALL" | BankQuestionStatus>("ALL");
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(20);

  // Lấy toàn bộ ngân hàng câu hỏi & số liệu thống kê toàn hệ thống
  const loadData = useCallback(async (forceRefresh = false) => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const res = await srsApi.getAllQuestions(forceRefresh);
      setQuestions(res.questions);
      setBankStats(res.stats);
    } catch (err: any) {
      console.error("Lỗi khi tải ngân hàng câu hỏi:", err);
      const msg =
        err?.response?.data?.detail ||
        err?.response?.data?.title ||
        "Không thể tải danh sách câu hỏi từ API. Vui lòng kiểm tra kết nối Backend.";
      setErrorMsg(msg);
    } finally {
      setIsLoading(false);
      setIsStatsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Tìm kiếm & lọc trực tiếp trên TOÀN BỘ 700+ câu hỏi trong ngân hàng
  const filteredQuestions = useMemo(() => {
    let list = questions;

    // Lọc theo loại câu hỏi
    if (selectedTypeId !== "ALL") {
      list = list.filter((item) => item.questionTypeId === selectedTypeId);
    }

    // Lọc theo trạng thái duyệt (Draft | Published)
    if (selectedReviewStatus !== "ALL") {
      list = list.filter((item) => item.status === selectedReviewStatus);
    }

    // Lọc theo từ khóa tìm kiếm (từ vựng, nghĩa tiếng Việt, cách đọc, nội dung câu hỏi, đáp án, hoặc ID câu hỏi)
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(
        (item) =>
          item.id?.toLowerCase().includes(q) ||
          item.expression?.toLowerCase().includes(q) ||
          item.meaning?.toLowerCase().includes(q) ||
          item.reading?.toLowerCase().includes(q) ||
          (item.mediaMetadata?.reading &&
            String(item.mediaMetadata.reading).toLowerCase().includes(q)) ||
          item.question?.toLowerCase().includes(q) ||
          item.correctAnswer?.toLowerCase().includes(q)
      );
    }

    return list;
  }, [questions, searchQuery, selectedTypeId, selectedReviewStatus]);

  // Phân trang trên tập kết quả đã lọc
  const totalPages = Math.max(1, Math.ceil(filteredQuestions.length / pageSize));

  // Tự động điều chỉnh trang nếu trang hiện tại vượt quá tổng số trang sau khi lọc
  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(1);
    }
  }, [currentPage, totalPages]);

  const paginatedQuestions = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredQuestions.slice(start, start + pageSize);
  }, [filteredQuestions, currentPage, pageSize]);

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    selectedTypeId !== "ALL" ||
    selectedReviewStatus !== "ALL";

  const handleResetFilters = () => {
    setSearchQuery("");
    setSelectedTypeId("ALL");
    setSelectedReviewStatus("ALL");
    setCurrentPage(1);
  };

  return (
    <div className="space-y-6 pb-12">
      {/* ── 1. Breadcrumbs & Header ────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          {/* Breadcrumbs */}
          <nav className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mb-1.5">
            <Link
              href="/curator"
              className="hover:text-[#5B8267] transition-colors flex items-center gap-1"
            >
              <Home className="w-3.5 h-3.5" />
              <span>Giám tuyển</span>
            </Link>
            <span>/</span>
            <span className="text-[#5B8267] dark:text-[#7ba989] font-medium">
              Ngân hàng Câu hỏi SRS
            </span>
          </nav>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-50 tracking-tight flex items-center gap-2.5">
            <span>Ngân hàng Câu hỏi SRS</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full font-mono font-medium bg-[#5B8267]/10 text-[#5B8267] dark:bg-[#5B8267]/20 dark:text-[#8cb898] border border-[#5B8267]/20">
              Linguistic Curator Hub
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-2xl">
            Quản lý, phân loại và biên tập câu hỏi trắc nghiệm đa phương thức.
          </p>
        </div>

        {/* Header Action Button */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => loadData(true)}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-white dark:bg-[#151f28] hover:bg-slate-50 dark:hover:bg-[#1c2936] border border-slate-200 dark:border-slate-700 rounded-xl transition-colors disabled:opacity-50 cursor-pointer shadow-xs"
            title="Tải lại toàn bộ ngân hàng câu hỏi"
          >
            <RotateCcw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
            <span>Làm mới</span>
          </button>
          <Link
            href="/curator/question-bank/create"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#5B8267] hover:bg-[#4a6b54] rounded-xl shadow-xs transition-all hover:shadow-md cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Tạo câu hỏi mới</span>
          </Link>
        </div>
      </div>

      {/* ── 2. Top 4 Thẻ Chỉ Số Toàn Ngân Hàng (Database-wide) ────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Thẻ 1: Tổng câu hỏi */}
        <KpiCard
          title="Tổng số câu hỏi"
          value={isStatsLoading && bankStats.total === 0 ? "--" : bankStats.total}
          subtitle="Toàn bộ trong ngân hàng"
          accent
        />
        {/* Thẻ 2: Câu hỏi chờ duyệt (Draft) */}
        <KpiCard
          title="Chờ kiểm duyệt"
          value={isStatsLoading && bankStats.total === 0 ? "--" : bankStats.draft}
          subtitle="Câu hỏi nháp AI sinh cần duyệt"
        />
        {/* Thẻ 3: Đã phê duyệt (Published) */}
        <KpiCard
          title="Đã phê duyệt"
          value={isStatsLoading && bankStats.total === 0 ? "--" : bankStats.published}
          subtitle="Sẵn sàng cho phiên ôn tập"
        />
        {/* Thẻ 4: Đa phương thức (Video / Audio) */}
        <KpiCard
          title="Đa phương thức"
          value={isStatsLoading && bankStats.total === 0 ? "--" : bankStats.media}
          subtitle="Gắn Video, Audio hoặc Ảnh"
        />
      </div>

      {/* ── 3. Filters Toolbar ────────────────────────────────────────────── */}
      <div className="p-4 rounded-xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          {/* Search Input & Selectors */}
          <div className="flex flex-1 items-center gap-2.5 flex-wrap">
            {/* Search Input */}
            <div className="relative flex-1 min-w-[240px] max-w-md">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400 pointer-events-none" />
              <input
                type="text"
                placeholder="Tìm theo từ vựng (ví dụ: PM), ngữ nghĩa, câu hỏi, ID..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full pl-9 pr-8 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-[#5B8267]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setCurrentPage(1);
                  }}
                  className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                  title="Xóa tìm kiếm"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Status Filter (Review Status: Draft | Published) */}
            <select
              value={selectedReviewStatus}
              onChange={(e) => {
                setSelectedReviewStatus(e.target.value as "ALL" | BankQuestionStatus);
                setCurrentPage(1);
              }}
              className="text-xs px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#5B8267] cursor-pointer"
            >
              <option value="ALL">Tất cả trạng thái</option>
              <option value="Draft">Chờ duyệt (Bản nháp)</option>
              <option value="Published">Đã duyệt (Chính thức)</option>
            </select>

            {/* Question Type Filter */}
            <select
              value={selectedTypeId}
              onChange={(e) => {
                setSelectedTypeId(e.target.value);
                setCurrentPage(1);
              }}
              className="text-xs px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#5B8267] cursor-pointer"
            >
              <option value="ALL">Tất cả loại câu hỏi</option>
              {SRS_QUESTION_TYPES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>

            {/* Reset Filters */}
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-white transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Đặt lại</span>
              </button>
            )}
          </div>

          {/* Page Size Selector */}
          <div className="flex items-center gap-2 self-end lg:self-auto shrink-0">
            <span className="text-xs text-slate-400">Hiển thị:</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="text-xs px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#5B8267] font-mono cursor-pointer"
            >
              <option value={10}>10 / trang</option>
              <option value={20}>20 / trang</option>
              <option value={50}>50 / trang</option>
              <option value={100}>100 / trang</option>
            </select>
          </div>
        </div>
      </div>

      {/* ── 4. Bảng danh sách câu hỏi (Table View) ─────────────────────────── */}
      {isLoading ? (
        <TableSkeleton />
      ) : errorMsg ? (
        <div className="rounded-xl bg-white dark:bg-[#151f28] p-8 border border-rose-200 dark:border-rose-900/50 text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
            <AlertCircle className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Không thể tải danh sách câu hỏi
            </h3>
            <p className="text-xs text-rose-600 dark:text-rose-400 mt-1 max-w-md mx-auto">
              {errorMsg}
            </p>
          </div>
          <button
            type="button"
            onClick={() => loadData(true)}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#5B8267] hover:bg-[#4a6b54] rounded-xl transition-colors cursor-pointer"
          >
            Thử lại
          </button>
        </div>
      ) : filteredQuestions.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-12 text-center bg-white dark:bg-[#151f28]/60 space-y-3">
          <HelpCircle className="w-10 h-10 text-slate-400 mx-auto" />
          <h3 className="text-base font-semibold text-slate-800 dark:text-slate-200">
            Không tìm thấy câu hỏi nào phù hợp
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
            {searchQuery.trim()
              ? `Không có câu hỏi nào khớp với từ khóa "${searchQuery.trim()}".`
              : "Không có câu hỏi nào khớp với các tiêu chí lọc hiện tại."}
          </p>
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={handleResetFilters}
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#5B8267] text-white hover:bg-[#4a6b54] transition-colors cursor-pointer"
            >
              Đặt lại bộ lọc
            </button>
          ) : (
            <Link
              href="/curator/question-bank/create"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#5B8267] text-white hover:bg-[#4a6b54] transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Tạo câu hỏi mới</span>
            </Link>
          )}
        </div>
      ) : (
        /* ── Dạng Bảng (Table View) ── */
        <div className="bg-white dark:bg-[#151f28] rounded-xl border border-slate-200 dark:border-slate-800 overflow-x-auto shadow-xs">
          <table className="w-full min-w-[860px] table-fixed text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0e161e] text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap">
                <th className="py-3.5 pl-5 pr-4 w-[28%]">Từ vựng mục tiêu</th>
                <th className="py-3.5 px-4 w-[40%]">Nội dung câu hỏi kiểm tra</th>
                <th className="py-3.5 px-3 w-[18%]">Dạng câu hỏi</th>
                <th className="py-3.5 px-3 w-[14%] text-center">Trạng thái</th>
                <th className="py-3.5 pl-2 pr-5 w-[10%] text-center">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {paginatedQuestions.map((q) => {
                const typeInfo = resolveQuestionType(q.questionTypeId, q.questionTypeCode);
                const mediaType = (q.mediaType || "NONE").toUpperCase();

                return (
                  <tr
                    key={q.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-[#1c2936]/50 transition-colors group"
                  >
                    {/* Cột 1: Từ vựng mục tiêu (Hiển thị rõ từ vựng & ý nghĩa tiếng Việt) */}
                    <td className="py-3.5 pl-5 pr-4 align-top">
                      <div className="space-y-1">
                        <div className="font-japanese font-bold text-base text-slate-900 dark:text-slate-100 tracking-wide flex items-baseline gap-1.5 flex-wrap">
                          <span>{q.expression || "(Chưa gán từ vựng)"}</span>
                          {(q.reading || q.mediaMetadata?.reading) && (
                            <span className="text-xs font-normal text-slate-500 dark:text-slate-400 font-sans">
                              ({q.reading || q.mediaMetadata?.reading})
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 leading-snug line-clamp-2">
                          {q.meaning || "—"}
                        </div>
                      </div>
                    </td>

                    {/* Cột 2: Nội dung câu hỏi kiểm tra */}
                    <td className="py-3.5 px-4 align-top">
                      <p className="font-japanese text-xs text-slate-700 dark:text-slate-200 line-clamp-2 leading-relaxed">
                        {q.question}
                      </p>
                    </td>

                    {/* Cột 3: Dạng câu hỏi & Phương tiện */}
                    <td className="py-3.5 px-3 align-top space-y-1">
                      <div>
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700">
                          {typeInfo.name}
                        </span>
                      </div>

                      {mediaType !== "NONE" && (
                        <div>
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-purple-50 text-purple-700 border border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800">
                            {mediaType === "VIDEO" && <Film className="w-3 h-3" />}
                            {mediaType === "AUDIO" && <Volume2 className="w-3 h-3" />}
                            {mediaType === "IMAGE" && <ImageIcon className="w-3 h-3" />}
                            {mediaType}
                          </span>
                        </div>
                      )}
                    </td>

                    {/* Cột 4: Trạng thái (Draft vs Published) */}
                    <td className="py-3.5 px-3 align-middle text-center">
                      {q.status === "Draft" ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800">
                          <Clock className="w-3 h-3 shrink-0" />
                          <span>Chờ duyệt</span>
                        </span>
                      ) : q.status === "Published" ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800">
                          <CheckCircle2 className="w-3 h-3 shrink-0" />
                          <span>Đã duyệt</span>
                        </span>
                      ) : (
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                            q.isActive
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800"
                              : "bg-slate-100 text-slate-500 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700"
                          }`}
                        >
                          {q.isActive ? "● Hoạt động" : "○ Tạm ẩn"}
                        </span>
                      )}
                    </td>

                    {/* Cột 5: Thao tác (Chỉ giữ Chi tiết) */}
                    <td className="py-3.5 pl-2 pr-5 align-middle text-center">
                      <Link
                        href={`/curator/question-bank/${q.id}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#5B8267] text-white hover:bg-[#4a6b54] shadow-xs transition-colors cursor-pointer"
                      >
                        <span>Chi tiết</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* ── 5. Thanh phân trang ─────────────────────────────────────────────── */}
      {!isLoading && filteredQuestions.length > 0 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 rounded-xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
            Trang {currentPage} / {totalPages}
            {hasActiveFilters
              ? ` • Đang hiển thị ${paginatedQuestions.length} / ${filteredQuestions.length} câu hỏi khớp (Tổng ${bankStats.total || questions.length})`
              : ` • Đang hiển thị ${paginatedQuestions.length} / ${filteredQuestions.length} câu hỏi (Tổng ${bankStats.total || questions.length})`}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={currentPage <= 1 || isLoading}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-[#18232e] hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-lg transition-colors disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Trang trước</span>
            </button>
            <span className="text-xs font-mono font-bold text-[#5B8267] px-2">
              {currentPage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={currentPage >= totalPages || isLoading}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-[#18232e] hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-lg transition-colors disabled:opacity-40 cursor-pointer"
            >
              <span>Trang tiếp</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function QuestionBankPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 space-y-4">
          <div className="h-8 bg-slate-200 dark:bg-slate-800 rounded-xl w-64 animate-pulse" />
          <TableSkeleton />
        </div>
      }
    >
      <QuestionBankContent />
    </Suspense>
  );
}
