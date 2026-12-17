"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import {
  Search,
  Filter,
  X,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Flame,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import { SrsItemDto } from "@/types/srs-api";

interface CoverageVocabularyTableProps {
  items: SrsItemDto[];
  isLoading: boolean;
  onRetry?: () => void;
  selectedLevel: string;
  selectedType: string;
  selectedStatus: string;
  searchTerm: string;
  page: number;
  pageSize: number;
  totalCount?: number;
  totalPages?: number;
  serverPaginated?: boolean;
  onPageChange: (newPage: number) => void;
  onLevelChange: (level: string) => void;
  onTypeChange: (type: string) => void;
  onStatusChange: (status: string) => void;
  onSearchChange: (search: string) => void;
  onResetFilters: () => void;
}

const TYPE_NAMES: Record<string, string> = {
  Word: "Từ vựng",
  Collocation: "Cụm từ cố định",
  Grammar: "Ngữ pháp",
  Terminology: "Thuật ngữ",
  ProperNoun: "Danh từ riêng",
};

export function CoverageVocabularyTable({
  items,
  isLoading,
  onRetry,
  selectedLevel,
  selectedType,
  selectedStatus,
  searchTerm,
  page,
  pageSize,
  totalCount: serverTotalCount,
  totalPages: serverTotalPages,
  serverPaginated = false,
  onPageChange,
  onLevelChange,
  onTypeChange,
  onStatusChange,
  onSearchChange,
  onResetFilters,
}: CoverageVocabularyTableProps) {
  // Khi serverPaginated = true, Backend đã thực hiện WHERE & SKIP/TAKE;
  // chỉ fallback lọc client-side khi caller truyền mảng đầy đủ cũ.
  const filteredItems = useMemo(() => {
    if (serverPaginated) {
      return items;
    }
    return items.filter((item) => {
      if (selectedLevel !== "ALL" && item.jlptLevel !== selectedLevel) {
        return false;
      }
      if (selectedType !== "ALL" && item.knowledgeType !== selectedType) {
        return false;
      }
      if (selectedStatus !== "ALL") {
        const isMastered =
          typeof item.isMastered === "boolean"
            ? item.isMastered
            : (item.status || "").toLowerCase() === "mastered" ||
              (typeof item.intervalDays === "number" && item.intervalDays >= 21);
        if (selectedStatus.toLowerCase() === "mastered" && !isMastered) {
          return false;
        }
        if (selectedStatus.toLowerCase() === "saved" && isMastered) {
          return false;
        }
      }
      if (searchTerm.trim() !== "") {
        const q = searchTerm.trim().toLowerCase();
        const expr = (item.expression || "").toLowerCase();
        const read = (item.reading || "").toLowerCase();
        const mean = (item.meaning || "").toLowerCase();
        if (!expr.includes(q) && !read.includes(q) && !mean.includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [serverPaginated, items, selectedLevel, selectedType, selectedStatus, searchTerm]);

  // Phân trang
  const totalCount =
    serverPaginated && typeof serverTotalCount === "number"
      ? serverTotalCount
      : filteredItems.length;
  const totalPages = Math.max(
    1,
    serverPaginated && typeof serverTotalPages === "number"
      ? serverTotalPages
      : Math.ceil(totalCount / pageSize)
  );
  const currentPage = Math.min(page, totalPages);
  const paginatedItems = useMemo(() => {
    if (serverPaginated) {
      return items;
    }
    const start = (currentPage - 1) * pageSize;
    return filteredItems.slice(start, start + pageSize);
  }, [serverPaginated, items, filteredItems, currentPage, pageSize]);

  const hasFilter =
    selectedLevel !== "ALL" ||
    selectedType !== "ALL" ||
    selectedStatus !== "ALL" ||
    searchTerm.trim() !== "";

  // Render badge trạng thái chuẩn DB & Biểu đồ thống kê: ưu tiên cờ isMastered từ Backend
  const renderStatusBadge = (item: SrsItemDto) => {
    const isMastered =
      typeof item.isMastered === "boolean"
        ? item.isMastered
        : (item.status || "").toLowerCase() === "mastered" ||
          (typeof item.intervalDays === "number" && item.intervalDays >= 21);

    if (isMastered) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#5B8267]/15 text-[#476852] dark:text-emerald-400 border border-[#5B8267]/30">
          <CheckCircle2 className="w-3 h-3" />
          <span>Thành thạo</span>
        </span>
      );
    }

    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#2E90D9]/15 text-[#2070aa] dark:text-sky-300 border border-[#2E90D9]/30">
        <BookOpen className="w-3 h-3" />
        <span>Đã lưu</span>
      </span>
    );
  };

  return (
    <section className="rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs space-y-4">
      {/* Header & Bộ lọc */}
      <div className="flex flex-col gap-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800/80">
          <div>
            <h3 className="text-base font-bold text-[#2D3436] dark:text-slate-100 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#5B8267] dark:text-emerald-400" />
              <span>Danh sách từ vựng chi tiết</span>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 tabular-nums">
                {isLoading || onRetry ? "—" : totalCount} mục
              </span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Nhấp vào bất kỳ từ nào để xem chi tiết ngữ cảnh video, câu ví dụ và lịch sử ôn tập
            </p>
          </div>

          {hasFilter && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#5B8267] dark:text-emerald-400 hover:underline px-2.5 py-1 rounded-lg bg-[#5B8267]/10 transition-colors self-start sm:self-auto cursor-pointer"
            >
              <X className="w-3 h-3" />
              <span>Xóa bộ lọc</span>
            </button>
          )}
        </div>

        {/* Thanh công cụ lọc */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {/* Ô tìm kiếm */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => {
                onSearchChange(e.target.value);
                onPageChange(1);
              }}
              placeholder="Tìm Kanji, Kana hoặc tiếng Việt..."
              className="w-full pl-9 pr-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-[#0e161e] border border-slate-200 dark:border-slate-700/80 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-hidden focus:border-[#5B8267] transition-all"
            />
          </div>

          {/* Chọn Cấp độ JLPT */}
          <select
            value={selectedLevel}
            onChange={(e) => {
              onLevelChange(e.target.value);
              onPageChange(1);
            }}
            aria-label="Chọn cấp độ JLPT"
            className="px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-[#0e161e] border border-slate-200 dark:border-slate-700/80 text-slate-800 dark:text-slate-100 focus:outline-hidden focus:border-[#5B8267] transition-all cursor-pointer font-medium"
          >
            <option value="ALL">Tất cả cấp độ (N5 → N1)</option>
            <option value="N5">Cấp độ N5</option>
            <option value="N4">Cấp độ N4</option>
            <option value="N3">Cấp độ N3</option>
            <option value="N2">Cấp độ N2</option>
            <option value="N1">Cấp độ N1</option>
          </select>

          {/* Chọn Loại kiến thức */}
          <select
            value={selectedType}
            onChange={(e) => {
              onTypeChange(e.target.value);
              onPageChange(1);
            }}
            aria-label="Chọn loại kiến thức"
            className="px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-[#0e161e] border border-slate-200 dark:border-slate-700/80 text-slate-800 dark:text-slate-100 focus:outline-hidden focus:border-[#5B8267] transition-all cursor-pointer font-medium"
          >
            <option value="ALL">Tất cả loại kiến thức</option>
            <option value="Word">Từ vựng</option>
            <option value="Collocation">Cụm từ</option>
            <option value="Grammar">Ngữ pháp</option>
            <option value="Terminology">Thuật ngữ</option>
            <option value="ProperNoun">Danh từ riêng</option>
          </select>

          {/* Chọn Trạng thái (Đồng bộ chuẩn DB & Thống kê: Chỉ có Đã lưu hoặc Thành thạo) */}
          <select
            value={selectedStatus}
            onChange={(e) => {
              onStatusChange(e.target.value);
              onPageChange(1);
            }}
            aria-label="Chọn trạng thái"
            className="px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-[#0e161e] border border-slate-200 dark:border-slate-700/80 text-slate-800 dark:text-slate-100 focus:outline-hidden focus:border-[#5B8267] transition-all cursor-pointer font-medium"
          >
            <option value="ALL">Tất cả đơn vị đã lưu</option>
            <option value="Mastered">Thành thạo (≥ 21 ngày)</option>
            <option value="Saved">Đã lưu (Chưa đạt thành thạo)</option>
          </select>
        </div>
      </div>

      {/* Bảng dữ liệu Data Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-200/80 dark:border-slate-800">
        <table className="w-full border-collapse text-left table-fixed min-w-[800px]">
          <thead>
            <tr className="bg-slate-50/80 dark:bg-[#0e161e]/60 border-b border-slate-200/80 dark:border-slate-800 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              <th className="p-3 w-[5%] min-w-[44px] text-center">#</th>
              <th className="p-3 w-[22%] min-w-[160px]">Từ vựng / Cách đọc</th>
              <th className="p-3 w-[25%] min-w-[180px]">Nghĩa tiếng Việt</th>
              <th className="p-3 w-[16%] min-w-[130px] text-center">Phân loại</th>
              <th className="p-3 w-[13%] min-w-[110px] text-center">Chu kỳ ôn tập</th>
              <th className="p-3 w-[11%] min-w-[100px] text-center">Trạng thái</th>
              <th className="p-3 w-[8%] min-w-[80px] text-center">Chi tiết</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-xs">
            {isLoading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <tr key={`skel-${i}`} className="animate-pulse">
                  <td className="p-3 text-center">
                    <div className="h-4 w-4 mx-auto rounded bg-slate-200/80 dark:bg-slate-800" />
                  </td>
                  <td className="p-3">
                    <div className="space-y-1.5">
                      <div className="h-5 w-24 rounded bg-slate-200/80 dark:bg-slate-800" />
                      <div className="h-3 w-16 rounded bg-slate-200/60 dark:bg-slate-800/60" />
                    </div>
                  </td>
                  <td className="p-3">
                    <div className="h-4 w-48 rounded bg-slate-200/80 dark:bg-slate-800" />
                  </td>
                  <td className="p-3 text-center">
                    <div className="flex items-center justify-center gap-1.5">
                      <div className="h-5 w-10 rounded bg-slate-200/80 dark:bg-slate-800" />
                      <div className="h-5 w-16 rounded bg-slate-200/80 dark:bg-slate-800" />
                    </div>
                  </td>
                  <td className="p-3 text-center">
                    <div className="h-4 w-14 mx-auto rounded bg-slate-200/80 dark:bg-slate-800" />
                  </td>
                  <td className="p-3 text-center">
                    <div className="h-5 w-20 mx-auto rounded-full bg-slate-200/80 dark:bg-slate-800" />
                  </td>
                  <td className="p-3 text-center">
                    <div className="h-7 w-16 mx-auto rounded-xl bg-slate-200/80 dark:bg-slate-800" />
                  </td>
                </tr>
              ))
            ) : onRetry ? (
              <tr>
                <td colSpan={7} className="p-8 text-center">
                  <span role="alert">Không tải được danh sách từ vựng.</span>{" "}
                  <button className="underline" onClick={onRetry} type="button">Thử lại</button>
                </td>
              </tr>
            ) : paginatedItems.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-8 text-center">
                  <div className="flex flex-col items-center justify-center space-y-2 text-slate-400">
                    <BookOpen className="w-8 h-8 text-slate-300 dark:text-slate-600" />
                    <p className="font-semibold text-slate-600 dark:text-slate-300">
                      Không tìm thấy đơn vị kiến thức nào phù hợp với bộ lọc
                    </p>
                    {hasFilter && (
                      <button
                        type="button"
                        onClick={onResetFilters}
                        className="text-xs font-bold text-[#5B8267] dark:text-emerald-400 hover:underline cursor-pointer"
                      >
                        Đặt lại toàn bộ bộ lọc
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ) : (
              paginatedItems.map((item, idx) => {
                const globalIndex = (currentPage - 1) * pageSize + idx + 1;
                return (
                  <tr
                    key={item.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-900/40 transition-colors group"
                  >
                    {/* STT */}
                    <td className="p-3 text-center text-slate-400 font-mono text-[11px]">
                      {globalIndex}
                    </td>

                    {/* Từ & Cách đọc */}
                    <td className="p-3 font-japanese">
                      <div className="flex flex-col items-start gap-1">
                        <span className="font-extrabold text-sm sm:text-base text-[#2D3436] dark:text-slate-100 group-hover:text-[#5B8267] dark:group-hover:text-emerald-400 transition-colors leading-tight">
                          {item.expression}
                        </span>
                        {item.reading && item.reading !== item.expression && (
                          <span className="text-xs text-slate-400 dark:text-slate-500 font-sans leading-tight">
                            「{item.reading}」
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Nghĩa tiếng Việt */}
                    <td className="p-3">
                      <p className="text-slate-700 dark:text-slate-200 line-clamp-2 leading-relaxed">
                        {item.meaning}
                      </p>
                    </td>

                    {/* Badges Phân loại */}
                    <td className="p-3 text-center">
                      <div className="flex items-center justify-center gap-1.5 flex-wrap">
                        {item.jlptLevel && (
                          <span className="px-2 py-0.5 rounded-md text-[10.5px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/60 dark:border-slate-700">
                            {item.jlptLevel}
                          </span>
                        )}
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-slate-50 dark:bg-[#0e161e] text-slate-500 dark:text-slate-400 border border-slate-200/50 dark:border-slate-800">
                          {TYPE_NAMES[item.knowledgeType || ""] || item.knowledgeType || "Kiến thức"}
                        </span>
                      </div>
                    </td>

                    {/* Chu kỳ ôn tập */}
                    <td className="p-3 text-center tabular-nums">
                      <div className="flex flex-col items-center justify-center">
                        <div className="font-bold text-slate-800 dark:text-slate-200 text-xs">
                          {item.intervalDays ?? 0} ngày
                        </div>
                        <div className="text-[10.5px] text-slate-400">
                          {item.repetitions ?? 0} lần ôn
                        </div>
                      </div>
                    </td>

                    {/* Trạng thái */}
                    <td className="p-3 text-center">
                      <div className="flex items-center justify-center">
                        {renderStatusBadge(item)}
                      </div>
                    </td>

                    {/* Hành động -> Link tới /srs/detail/[id] */}
                    <td className="p-3 text-center">
                      <div className="flex items-center justify-center">
                        <Link
                          href={`/srs/detail/${item.id}`}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl font-bold text-[11px] bg-slate-100 hover:bg-[#5B8267] text-slate-700 hover:text-white dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-[#5B8267] dark:hover:text-white transition-all shadow-2xs group/btn"
                          title={`Xem chi tiết từ vựng ${item.expression}`}
                        >
                          <span>Chi tiết</span>
                          <ArrowRight className="w-3 h-3 group-hover/btn:translate-x-0.5 transition-transform" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      {!isLoading && !onRetry && totalPages > 1 && (
        <div className="flex items-center justify-between gap-2 pt-2 text-xs text-slate-500">
          <div>
            Hiển thị{" "}
            <strong className="text-slate-800 dark:text-slate-200 tabular-nums">
              {(currentPage - 1) * pageSize + 1}
            </strong>{" "}
            -{" "}
            <strong className="text-slate-800 dark:text-slate-200 tabular-nums">
              {Math.min(currentPage * pageSize, totalCount)}
            </strong>{" "}
            trên tổng số{" "}
            <strong className="text-slate-800 dark:text-slate-200 tabular-nums">
              {totalCount}
            </strong>{" "}
            mục
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onPageChange(currentPage - 1)}
              disabled={currentPage <= 1}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 disabled:pointer-events-none transition-colors"
              title="Trang trước"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <span className="px-2 font-bold text-slate-700 dark:text-slate-200 tabular-nums">
              {currentPage} / {totalPages}
            </span>

            <button
              type="button"
              onClick={() => onPageChange(currentPage + 1)}
              disabled={currentPage >= totalPages}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 disabled:pointer-events-none transition-colors"
              title="Trang sau"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
