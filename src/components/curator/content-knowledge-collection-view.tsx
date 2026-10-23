"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  FolderTree,
  Search,
  RefreshCw,
  Layers,
  CheckCircle2,
  XCircle,
  Copy,
  Check,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  LayoutGrid,
  Table as TableIcon,
  Filter,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  ContentKnowledgeCollectionDto,
  ContentKnowledgeCollectionDtoPaginatedList,
} from "@/types/content-knowledge-collection";
import { contentKnowledgeCollectionApi } from "@/api/content-knowledge-collection.api";
import { contentCategoryApi } from "@/api/content-category.api";
import { ContentCategoryResponse } from "@/types/content-category";

interface ContentKnowledgeCollectionViewProps {
  onTotalCountChange?: (count: number) => void;
}

export function ContentKnowledgeCollectionView({
  onTotalCountChange,
}: ContentKnowledgeCollectionViewProps) {
  // Data state from API (NO MOCK DATA)
  const [data, setData] = useState<ContentKnowledgeCollectionDtoPaginatedList | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Available categories for dropdown filter
  const [availableCategories, setAvailableCategories] = useState<ContentCategoryResponse[]>([]);

  // Query parameters according to Swagger specification
  const [pageNumber, setPageNumber] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState<string>("");
  const [contentCategoryId, setContentCategoryId] = useState<string>("");
  const [active, setActive] = useState<string>(""); // "" = all, "true", "false"
  const [type, setType] = useState<string>("");

  // UI state
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Debounce search input
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
      setPageNumber(1);
    }, 400);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  // Load Content Categories for filter dropdown
  useEffect(() => {
    let isMounted = true;
    contentCategoryApi
      .getAll()
      .then((cats) => {
        if (isMounted && Array.isArray(cats)) {
          setAvailableCategories(cats);
        }
      })
      .catch((err) => {
        console.warn("[ContentKnowledgeCollectionView] Không thể tải danh mục nội dung:", err);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  // Fetch data from GET /api/content-knowledge-collections (NO MOCK DATA)
  const fetchCollections = useCallback(async () => {
    try {
      setIsLoading(true);
      setErrorMessage(null);

      const result = await contentKnowledgeCollectionApi.getContentKnowledgeCollections({
        pageNumber,
        pageSize,
        searchTerm: debouncedSearchTerm.trim() || undefined,
        contentCategoryId: contentCategoryId || undefined,
        active: active !== "" ? active : undefined,
        type: type.trim() || undefined,
      });

      setData(result);
      if (typeof result?.totalCount === "number") {
        onTotalCountChange?.(result.totalCount);
      }
    } catch (err: any) {
      console.error("[ContentKnowledgeCollectionView] Lỗi tải dữ liệu:", err);
      const msg =
        err?.response?.data?.detail ||
        err?.response?.data?.message ||
        err?.message ||
        "Không thể tải dữ liệu từ máy chủ API. Vui lòng kiểm tra kết nối mạng!";
      setErrorMessage(msg);
      setData(null);
    } finally {
      setIsLoading(false);
    }
  }, [pageNumber, pageSize, debouncedSearchTerm, contentCategoryId, active, type, onTotalCountChange]);

  useEffect(() => {
    fetchCollections();
  }, [fetchCollections]);

  // Copy ID helper
  const handleCopyId = (id: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(id);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  const items = data?.items || [];
  const totalCount = data?.totalCount ?? 0;
  const totalPages = data?.totalPages ?? 1;
  const hasPreviousPage = data?.hasPreviousPage ?? pageNumber > 1;
  const hasNextPage = data?.hasNextPage ?? pageNumber < totalPages;

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      {/* ── 1. Header & Controls Card ── */}
      <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#151f28] shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <FolderTree className="w-5 h-5 text-[#5B8267]" />
              <span>Bộ sưu tập Tri thức theo Danh mục (Content Knowledge Collections)</span>
              <span className="text-[11px] px-2.5 py-0.5 rounded-full font-mono font-medium bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] border border-[#5B8267]/30">
                GET /api/content-knowledge-collections
              </span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Dữ liệu trực tiếp từ backend • Tổng số: <strong className="text-slate-700 dark:text-slate-200">{totalCount}</strong> bộ sưu tập
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={fetchCollections}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131c24] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors disabled:opacity-60 cursor-pointer h-9"
              title="Tải lại từ API"
            >
              <RefreshCw className={cn("w-3.5 h-3.5", isLoading && "animate-spin text-[#5B8267]")} />
              <span className="hidden sm:inline">Làm mới</span>
            </button>

            {/* View Mode Toggle */}
            <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-xl border border-slate-200/70 dark:border-slate-700/70 h-9">
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={cn(
                  "p-1.5 rounded-lg text-xs transition-colors cursor-pointer",
                  viewMode === "grid"
                    ? "bg-white dark:bg-[#151f28] text-slate-900 dark:text-white shadow-xs"
                    : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                )}
                title="Xem dạng Lưới (Grid)"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className={cn(
                  "p-1.5 rounded-lg text-xs transition-colors cursor-pointer",
                  viewMode === "table"
                    ? "bg-white dark:bg-[#151f28] text-slate-900 dark:text-white shadow-xs"
                    : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                )}
                title="Xem dạng Bảng (Table)"
              >
                <TableIcon className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Filters Toolbar (Matches Exact Swagger Parameters) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800/80">
          {/* 1. searchTerm */}
          <div className="relative sm:col-span-2 lg:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm theo từ khóa (searchTerm)..."
              className="w-full pl-9 pr-3 py-1.5 bg-slate-50 dark:bg-[#0e161e] border border-slate-200 dark:border-slate-700/80 rounded-xl text-xs focus:outline-none focus:border-[#5B8267] text-slate-800 dark:text-slate-100 placeholder:text-slate-400 h-9"
            />
          </div>

          {/* 2. contentCategoryId */}
          <div>
            <select
              value={contentCategoryId}
              onChange={(e) => {
                setContentCategoryId(e.target.value);
                setPageNumber(1);
              }}
              className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-[#0e161e] border border-slate-200 dark:border-slate-700/80 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#5B8267] h-9 cursor-pointer"
            >
              <option value="">Tất cả danh mục ({availableCategories.length})</option>
              {availableCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* 3. type */}
          <div>
            <select
              value={type}
              onChange={(e) => {
                setType(e.target.value);
                setPageNumber(1);
              }}
              className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-[#0e161e] border border-slate-200 dark:border-slate-700/80 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#5B8267] h-9 cursor-pointer"
            >
              <option value="">Tất cả phân loại (type)</option>
              <option value="Mixed">Mixed</option>
              <option value="Vocabulary">Vocabulary</option>
              <option value="Grammar">Grammar</option>
              <option value="Kanji">Kanji</option>
              <option value="Slang">Slang</option>
            </select>
          </div>

          {/* 4. active */}
          <div>
            <select
              value={active}
              onChange={(e) => {
                setActive(e.target.value);
                setPageNumber(1);
              }}
              className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-[#0e161e] border border-slate-200 dark:border-slate-700/80 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#5B8267] h-9 cursor-pointer"
            >
              <option value="">Tất cả trạng thái (active)</option>
              <option value="true">Đang kích hoạt (Active)</option>
              <option value="false">Tạm ngưng (Inactive)</option>
            </select>
          </div>
        </div>
      </div>

      {/* ── 2. Error State (Direct API Feedback) ── */}
      {errorMessage && (
        <div className="p-4 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-red-700 dark:text-red-300 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 shrink-0 text-red-500 mt-0.5" />
          <div className="flex-1 text-xs space-y-1">
            <h4 className="font-bold">Lỗi gọi API /api/content-knowledge-collections</h4>
            <p>{errorMessage}</p>
            <button
              type="button"
              onClick={fetchCollections}
              className="underline font-semibold hover:text-red-800 dark:hover:text-red-200 cursor-pointer pt-1"
            >
              Thử lại ngay
            </button>
          </div>
        </div>
      )}

      {/* ── 3. Loading State ── */}
      {isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 animate-pulse">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-44 bg-slate-200 dark:bg-slate-800 rounded-2xl" />
          ))}
        </div>
      )}

      {/* ── 4. Empty State (No Mock Data) ── */}
      {!isLoading && !errorMessage && items.length === 0 && (
        <div className="p-12 text-center rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-[#151f28] space-y-3">
          <FolderTree className="w-10 h-10 text-slate-400 mx-auto" />
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
            Không có bản ghi ContentKnowledgeCollection nào từ API
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Hệ thống không tìm thấy bộ sưu tập nào khớp với các tham số tìm kiếm hiện tại.
          </p>
          {(searchTerm || contentCategoryId || active || type) && (
            <button
              type="button"
              onClick={() => {
                setSearchTerm("");
                setContentCategoryId("");
                setActive("");
                setType("");
                setPageNumber(1);
              }}
              className="text-xs text-[#5B8267] hover:underline font-semibold cursor-pointer"
            >
              Xóa toàn bộ tham số lọc
            </button>
          )}
        </div>
      )}

      {/* ── 5. Data Display: Grid View ── */}
      {!isLoading && viewMode === "grid" && items.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((item) => {
            const isCopied = copiedId === item.id;
            return (
              <div
                key={item.id}
                className="group rounded-2xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#151f28] p-5 shadow-xs hover:shadow-md hover:border-[#5B8267]/60 hover:-translate-y-0.5 transition-all flex flex-col justify-between space-y-4"
              >
                {/* Header */}
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-[#5B8267]/15 text-[#5B8267] dark:text-[#88be96] flex items-center justify-center shrink-0 border border-[#5B8267]/25 shadow-2xs">
                        <FolderTree className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-bold text-sm text-slate-900 dark:text-white truncate group-hover:text-[#5B8267] dark:group-hover:text-[#88be96] transition-colors">
                          {item.knowledgeCollectionName}
                        </h3>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                            {item.knowledgeCollectionCode}
                          </span>
                        </div>
                      </div>
                    </div>

                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 shrink-0">
                      Priority #{item.priority}
                    </span>
                  </div>

                  {/* Attributes */}
                  <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-400">Danh mục:</span>
                      <span className="font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1 truncate max-w-[200px]">
                        <Layers className="w-3 h-3 text-[#5B8267] shrink-0" />
                        <span className="truncate">{item.contentCategoryName}</span>
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-400">Phân loại:</span>
                      <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded-md bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border border-purple-500/20">
                        {item.knowledgeCollectionType}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-400">Trạng thái:</span>
                      {item.isActive ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Đang hoạt động</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-300 dark:border-slate-700">
                          <XCircle className="w-3 h-3" />
                          <span>Tạm ngưng</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Footer: ID & UUID copy */}
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs">
                  <button
                    type="button"
                    onClick={() => handleCopyId(item.id)}
                    className="inline-flex items-center gap-1 text-[11px] font-mono text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer"
                    title="Sao chép ID"
                  >
                    {isCopied ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-500" />
                        <span className="text-emerald-600">Đã chép ID</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>ID: {item.id.slice(0, 8)}...</span>
                      </>
                    )}
                  </button>

                  <span className="text-[10px] font-mono text-slate-400">
                    CID: {item.contentCategoryId.slice(0, 6)}...
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── 6. Data Display: Table View ── */}
      {!isLoading && viewMode === "table" && items.length > 0 && (
        <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#151f28] overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-[#0e161e] border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="py-3 px-4 w-16 text-center">Ưu tiên</th>
                  <th className="py-3 px-4 min-w-[200px]">Bộ sưu tập tri thức</th>
                  <th className="py-3 px-4 w-36">Mã Code</th>
                  <th className="py-3 px-4 min-w-[180px]">Danh mục nội dung</th>
                  <th className="py-3 px-4 w-32">Phân loại</th>
                  <th className="py-3 px-4 w-36 text-center">Trạng thái</th>
                  <th className="py-3 px-4 w-32 text-center">Sao chép ID</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-sans">
                {items.map((item) => {
                  const isCopied = copiedId === item.id;
                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-[#1c2630]/60 transition-colors"
                    >
                      <td className="py-3 px-4 text-center">
                        <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                          #{item.priority}
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900 dark:text-white">
                          {item.knowledgeCollectionName}
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono">
                          KID: {item.knowledgeCollectionId.slice(0, 18)}...
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                          {item.knowledgeCollectionCode}
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1.5 font-medium text-slate-800 dark:text-slate-200">
                          <Layers className="w-3.5 h-3.5 text-[#5B8267]" />
                          <span>{item.contentCategoryName}</span>
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded-md bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border border-purple-500/20">
                          {item.knowledgeCollectionType}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-center">
                        {item.isActive ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Hoạt động</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-300 dark:border-slate-700">
                            <XCircle className="w-3 h-3" />
                            <span>Tạm ngưng</span>
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-center">
                        <button
                          type="button"
                          onClick={() => handleCopyId(item.id)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-mono text-[10px] text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
                        >
                          {isCopied ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-500" />
                              <span className="text-emerald-600">Đã chép</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>{item.id.slice(0, 6)}...</span>
                            </>
                          )}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── 7. Server-Side Pagination Controls ── */}
      {!isLoading && totalPages > 1 && (
        <div className="p-3.5 rounded-2xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#151f28] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="text-slate-500 dark:text-slate-400 flex items-center gap-2">
            <span>
              Trang <strong className="text-slate-800 dark:text-slate-200">{pageNumber}</strong> /{" "}
              {totalPages} ({totalCount} bản ghi)
            </span>

            <span className="text-slate-300 dark:text-slate-700">|</span>

            <div className="flex items-center gap-1.5">
              <span>Hiển thị:</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPageNumber(1);
                }}
                className="px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold focus:outline-none focus:border-[#5B8267] cursor-pointer"
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
              disabled={!hasPreviousPage || isLoading}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131c24] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Trang trước</span>
            </button>

            <button
              type="button"
              onClick={() => setPageNumber((p) => p + 1)}
              disabled={!hasNextPage || isLoading}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131c24] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors disabled:opacity-40 cursor-pointer"
            >
              <span>Trang sau</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
