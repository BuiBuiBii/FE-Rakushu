"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  FolderTree,
  Search,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Copy,
  Check,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  LayoutGrid,
  Table as TableIcon,
  X,
  Eye,
  Calendar,
  Globe,
  Info,
  Plus,
  Pencil,
  Trash2,
  BookOpen,
  Loader2,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  KnowledgeCollectionDto,
  KnowledgeCollectionDtoPaginatedList,
  KnowledgeCollectionType,
  KnowledgeCollectionScope,
  CreateKnowledgeCollectionRequestDto,
  UpdateKnowledgeCollectionRequestDto,
} from "@/types/knowledge-collection";
import { knowledgeCollectionApi } from "@/api/knowledge-collection.api";
import {
  KnowledgeUnitView,
  KnowledgeUnitCollectionContext,
} from "./knowledge-unit-view";

interface KnowledgeCollectionViewProps {
  onTotalCountChange?: (count: number) => void;
}

const TYPE_OPTIONS: { value: string; label: string }[] = [
  { value: "all", label: "Tất cả loại (Types)" },
  { value: "Word", label: "Từ vựng (Word)" },
  { value: "Collocation", label: "Cụm từ (Collocation)" },
  { value: "Grammar", label: "Ngữ pháp (Grammar)" },
  { value: "Terminology", label: "Thuật ngữ (Terminology)" },
  { value: "ProperNoun", label: "Danh từ riêng (ProperNoun)" },
  { value: "Mixed", label: "Hỗn hợp (Mixed)" },
];

const SCOPE_OPTIONS: { value: string; label: string }[] = [
  { value: "all", label: "Tất cả phạm vi (Scopes)" },
  { value: "General", label: "Chung (General)" },
  { value: "Domain", label: "Lĩnh vực (Domain)" },
  { value: "Franchise", label: "Thương hiệu/Tác phẩm (Franchise)" },
  { value: "Custom", label: "Tùy chỉnh (Custom)" },
];

export function KnowledgeCollectionView({
  onTotalCountChange,
}: KnowledgeCollectionViewProps) {
  // Data state from API (NO MOCK DATA)
  const [data, setData] = useState<KnowledgeCollectionDtoPaginatedList | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Selected item for detail inspector
  const [selectedItem, setSelectedItem] = useState<KnowledgeCollectionDto | null>(null);
  const [editingItem, setEditingItem] = useState<KnowledgeCollectionDto | null>(null);
  const [deletingItem, setDeletingItem] = useState<KnowledgeCollectionDto | null>(null);
  const [activeCollectionForUnits, setActiveCollectionForUnits] = useState<KnowledgeUnitCollectionContext | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 4000);
    return () => clearTimeout(t);
  }, [toastMessage]);

  // Query parameters according to Swagger specification
  const [pageNumber, setPageNumber] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState<string>("");
  const [active, setActive] = useState<string>(""); // "" = all, "true", "false"
  const [type, setType] = useState<string>("all");
  const [scope, setScope] = useState<string>("all");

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

  // Fetch data from GET /api/knowledge-collections (NO MOCK DATA)
  const fetchCollections = useCallback(async () => {
    try {
      setIsLoading(true);
      setErrorMessage(null);

      const result = await knowledgeCollectionApi.getKnowledgeCollections({
        pageNumber,
        pageSize,
        searchTerm: debouncedSearchTerm.trim() || undefined,
        active: active !== "" ? active : undefined,
        type: type !== "all" ? type : undefined,
        scope: scope !== "all" ? scope : undefined,
      });

      setData(result);
      if (typeof result?.totalCount === "number") {
        onTotalCountChange?.(result.totalCount);
      }
    } catch (err: any) {
      console.error("[KnowledgeCollectionView] Lỗi tải dữ liệu:", err);
      const msg =
        err?.response?.data?.detail ||
        err?.response?.data?.message ||
        err?.message ||
        "Không thể tải dữ liệu bộ sưu tập tri thức từ máy chủ API. Vui lòng thử lại!";
      setErrorMessage(msg);
      setData(null);
    } finally {
      setIsLoading(false);
    }
  }, [pageNumber, pageSize, debouncedSearchTerm, active, type, scope, onTotalCountChange]);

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

  const items: KnowledgeCollectionDto[] = data?.items || [];
  const totalCount = data?.totalCount ?? 0;
  const totalPages = data?.totalPages ?? 1;
  const hasPreviousPage = data?.hasPreviousPage ?? pageNumber > 1;
  const hasNextPage = data?.hasNextPage ?? pageNumber < totalPages;

  // Render badge helper for Collection Type
  const renderTypeBadge = (collectionType: KnowledgeCollectionType) => {
    switch (collectionType) {
      case "Word":
        return (
          <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-500/25">
            Word
          </span>
        );
      case "Collocation":
        return (
          <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-cyan-50 dark:bg-cyan-950/40 text-cyan-700 dark:text-cyan-300 border border-cyan-500/25">
            Collocation
          </span>
        );
      case "Grammar":
        return (
          <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25">
            Grammar
          </span>
        );
      case "Terminology":
        return (
          <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-500/25">
            Terminology
          </span>
        );
      case "ProperNoun":
        return (
          <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-pink-50 dark:bg-pink-950/40 text-pink-700 dark:text-pink-300 border border-pink-500/25">
            ProperNoun
          </span>
        );
      case "Mixed":
      default:
        return (
          <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border border-purple-500/25">
            Mixed
          </span>
        );
    }
  };

  // Render badge helper for Scope
  const renderScopeBadge = (scopeVal: KnowledgeCollectionScope) => {
    return (
      <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
        <Globe className="w-2.5 h-2.5 text-slate-400" />
        <span>{scopeVal}</span>
      </span>
    );
  };

  // When a collection is selected to view its Knowledge Units
  if (activeCollectionForUnits) {
    return (
      <KnowledgeUnitView
        collection={activeCollectionForUnits}
        onBack={() => setActiveCollectionForUnits(null)}
      />
    );
  }

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      {/* ── 1. Header & Controls Card ── */}
      <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#151f28] shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <FolderTree className="w-5 h-5 text-[#5B8267]" />
              <span>Bộ sưu tập Tri thức (Knowledge Collections)</span>
              <span className="text-[11px] px-2.5 py-0.5 rounded-full font-mono font-medium bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] border border-[#5B8267]/30">
                GET /api/knowledge-collections
              </span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Danh sách các bộ sưu tập tri thức tổng quan trong hệ thống • Tổng cộng: <strong className="text-slate-700 dark:text-slate-200">{totalCount}</strong> bộ sưu tập
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsCreateModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#5B8267] hover:bg-[#4d6f57] text-white text-xs font-semibold shadow-xs hover:shadow transition-all cursor-pointer h-9"
              title="Tạo bộ sưu tập tri thức mới (POST /api/knowledge-collections)"
            >
              <Plus className="w-4 h-4" />
              <span>Tạo bộ sưu tập</span>
            </button>

            <button
              type="button"
              onClick={fetchCollections}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131c24] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors disabled:opacity-60 cursor-pointer h-9"
              title="Tải lại dữ liệu từ API"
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

        {/* Filters Toolbar (Matches exact Swagger parameters) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800/80">
          {/* 1. searchTerm */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm kiếm theo từ khóa (searchTerm)..."
              className="w-full pl-9 pr-3 py-1.5 bg-slate-50 dark:bg-[#0e161e] border border-slate-200 dark:border-slate-700/80 rounded-xl text-xs focus:outline-none focus:border-[#5B8267] text-slate-800 dark:text-slate-100 placeholder:text-slate-400 h-9"
            />
          </div>

          {/* 2. type (Word, Collocation, Grammar, Terminology, ProperNoun, Mixed) */}
          <div>
            <select
              value={type}
              onChange={(e) => {
                setType(e.target.value);
                setPageNumber(1);
              }}
              className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-[#0e161e] border border-slate-200 dark:border-slate-700/80 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#5B8267] h-9 cursor-pointer"
            >
              {TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* 3. scope (General, Domain, Franchise, Custom) */}
          <div>
            <select
              value={scope}
              onChange={(e) => {
                setScope(e.target.value);
                setPageNumber(1);
              }}
              className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-[#0e161e] border border-slate-200 dark:border-slate-700/80 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#5B8267] h-9 cursor-pointer"
            >
              {SCOPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* 4. active (true/false) */}
          <div>
            <select
              value={active}
              onChange={(e) => {
                setActive(e.target.value);
                setPageNumber(1);
              }}
              className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-[#0e161e] border border-slate-200 dark:border-slate-700/80 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#5B8267] h-9 cursor-pointer"
            >
              <option value="">Tất cả trạng thái (Active/Inactive)</option>
              <option value="true">Đang hoạt động (Active)</option>
              <option value="false">Tạm ngưng (Inactive)</option>
            </select>
          </div>
        </div>

        {/* Active Filter Chips */}
        {(searchTerm || type !== "all" || scope !== "all" || active !== "") && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1 text-xs">
            <span className="text-slate-400 text-[11px]">Đang lọc theo:</span>
            {searchTerm && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[11px]">
                Từ khóa: <strong>"{searchTerm}"</strong>
                <button
                  type="button"
                  onClick={() => setSearchTerm("")}
                  className="hover:text-red-500 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {type !== "all" && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 text-[11px]">
                Loại: <strong>{type}</strong>
                <button
                  type="button"
                  onClick={() => setType("all")}
                  className="hover:text-red-500 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {scope !== "all" && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 text-[11px]">
                Phạm vi: <strong>{scope}</strong>
                <button
                  type="button"
                  onClick={() => setScope("all")}
                  className="hover:text-red-500 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {active !== "" && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-[11px]">
                Trạng thái: <strong>{active === "true" ? "Đang hoạt động" : "Tạm ngưng"}</strong>
                <button
                  type="button"
                  onClick={() => setActive("")}
                  className="hover:text-red-500 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            <button
              type="button"
              onClick={() => {
                setSearchTerm("");
                setType("all");
                setScope("all");
                setActive("");
                setPageNumber(1);
              }}
              className="text-[11px] text-[#5B8267] hover:underline font-semibold ml-1 cursor-pointer"
            >
              Xóa tất cả bộ lọc
            </button>
          </div>
        )}
      </div>

      {/* ── 2. Loading State (Skeletons) ── */}
      {isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#151f28] p-5 space-y-4 animate-pulse"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-slate-200 dark:bg-slate-700" />
                  <div className="space-y-1.5">
                    <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-28" />
                    <div className="h-3 bg-slate-200 dark:bg-slate-700 rounded w-16" />
                  </div>
                </div>
                <div className="w-14 h-5 bg-slate-200 dark:bg-slate-700 rounded-full" />
              </div>
              <div className="h-10 bg-slate-100 dark:bg-slate-800 rounded-lg" />
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-between">
                <div className="h-3 bg-slate-200 dark:bg-slate-700 rounded w-20" />
                <div className="h-3 bg-slate-200 dark:bg-slate-700 rounded w-24" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── 3. Error State (No Mock Fallback) ── */}
      {!isLoading && errorMessage && (
        <div className="p-6 rounded-2xl border border-red-200 dark:border-red-900/50 bg-red-50/70 dark:bg-red-950/20 text-red-800 dark:text-red-300 space-y-3">
          <div className="flex items-center gap-2 font-bold text-sm">
            <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400" />
            <span>Lỗi tải dữ liệu từ máy chủ API</span>
          </div>
          <p className="text-xs leading-relaxed">{errorMessage}</p>
          <button
            type="button"
            onClick={fetchCollections}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Thử lại</span>
          </button>
        </div>
      )}

      {/* ── 4. Empty State ── */}
      {!isLoading && !errorMessage && items.length === 0 && (
        <div className="p-12 text-center rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-[#151f28] space-y-3">
          <FolderTree className="w-10 h-10 text-slate-400 mx-auto" />
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
            Không tìm thấy bộ sưu tập tri thức nào từ API
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Hệ thống không có bản ghi KnowledgeCollection nào khớp với các tiêu chí tìm kiếm hiện tại.
          </p>
          {(searchTerm || type !== "all" || scope !== "all" || active !== "") && (
            <button
              type="button"
              onClick={() => {
                setSearchTerm("");
                setType("all");
                setScope("all");
                setActive("");
                setPageNumber(1);
              }}
              className="text-xs text-[#5B8267] hover:underline font-semibold cursor-pointer"
            >
              Xóa toàn bộ tham số lọc
            </button>
          )}
        </div>
      )}

      {/* ── 5. Grid View ── */}
      {!isLoading && viewMode === "grid" && items.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((item: KnowledgeCollectionDto) => {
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
                        <h3
                          onClick={() => setSelectedItem(item)}
                          className="font-bold text-sm text-slate-900 dark:text-white truncate group-hover:text-[#5B8267] dark:group-hover:text-[#88be96] transition-colors cursor-pointer"
                          title="Xem chi tiết"
                        >
                          {item.name || "(Chưa đặt tên)"}
                        </h3>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                            {item.code || "NO_CODE"}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => setActiveCollectionForUnits({
                          id: item.id,
                          name: item.name || "(Chưa đặt tên)",
                          code: item.code,
                          type: item.collectionType,
                        })}
                        className="p-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-[#5B8267]/15 hover:border-[#5B8267]/40 text-slate-500 hover:text-[#5B8267] dark:hover:text-[#88be96] transition-colors cursor-pointer"
                        title="Xem danh sách từ vựng (Knowledge Units)"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedItem(item)}
                        className="p-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-blue-50 hover:border-blue-300 text-slate-500 hover:text-blue-600 dark:hover:bg-blue-950/40 dark:hover:text-blue-400 transition-colors cursor-pointer"
                        title="Xem chi tiết"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingItem(item)}
                        className="p-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-amber-50 hover:border-amber-300 text-slate-500 hover:text-amber-600 dark:hover:bg-amber-950/40 dark:hover:text-amber-400 transition-colors cursor-pointer"
                        title="Chỉnh sửa bộ sưu tập (PUT /api/knowledge-collections/{id})"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingItem(item)}
                        className="p-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-rose-50 hover:border-rose-300 text-slate-500 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 transition-colors cursor-pointer"
                        title="Xóa bộ sưu tập (DELETE /api/knowledge-collections/{id})"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Badges: Type & Scope */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {renderTypeBadge(item.collectionType)}
                    {renderScopeBadge(item.scope)}
                    {item.isActive ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                        <CheckCircle2 className="w-2.5 h-2.5" />
                        <span>Hoạt động</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-300 dark:border-slate-700">
                        <XCircle className="w-2.5 h-2.5" />
                        <span>Tạm ngưng</span>
                      </span>
                    )}
                  </div>

                  {/* Description */}
                  <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 min-h-[32px]">
                    {item.description || "Không có mô tả chi tiết."}
                  </p>
                </div>

                {/* Footer */}
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
                  <button
                    type="button"
                    onClick={() => handleCopyId(item.id)}
                    className="inline-flex items-center gap-1 font-mono text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer"
                    title="Sao chép ID"
                  >
                    {isCopied ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-500" />
                        <span className="text-emerald-600 font-semibold">Đã chép ID</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>ID: {item.id.slice(0, 8)}...</span>
                      </>
                    )}
                  </button>

                  <div className="flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    <span>{new Date(item.updatedAt || item.createdAt).toLocaleDateString("vi-VN")}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── 6. Table View ── */}
      {!isLoading && viewMode === "table" && items.length > 0 && (
        <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#151f28] overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-[#0e161e] border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="py-3 px-4 min-w-[200px]">Bộ sưu tập</th>
                  <th className="py-3 px-4 w-36">Mã Code</th>
                  <th className="py-3 px-4 w-32">Loại hình</th>
                  <th className="py-3 px-4 w-32">Phạm vi</th>
                  <th className="py-3 px-4 w-32 text-center">Trạng thái</th>
                  <th className="py-3 px-4 w-36">Cập nhật</th>
                  <th className="py-3 px-4 w-28 text-center">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-sans">
                {items.map((item: KnowledgeCollectionDto) => {
                  const isCopied = copiedId === item.id;
                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-[#1c2630]/60 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => setSelectedItem(item)}
                          className="font-bold text-slate-900 dark:text-white hover:text-[#5B8267] dark:hover:text-[#88be96] transition-colors text-left cursor-pointer"
                          title="Xem chi tiết"
                        >
                          {item.name || "(Chưa đặt tên)"}
                        </button>
                        {item.description && (
                          <div className="text-[11px] text-slate-400 line-clamp-1 max-w-sm mt-0.5">
                            {item.description}
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                          {item.code || "NO_CODE"}
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        {renderTypeBadge(item.collectionType)}
                      </td>

                      <td className="py-3 px-4">
                        {renderScopeBadge(item.scope)}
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

                      <td className="py-3 px-4 text-slate-500 text-[11px]">
                        {new Date(item.updatedAt || item.createdAt).toLocaleDateString("vi-VN")}
                      </td>

                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setActiveCollectionForUnits({
                              id: item.id,
                              name: item.name || "(Chưa đặt tên)",
                              code: item.code,
                              type: item.collectionType,
                            })}
                            className="p-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-[#5B8267]/15 hover:border-[#5B8267]/40 text-slate-500 hover:text-[#5B8267] dark:hover:text-[#88be96] transition-colors cursor-pointer"
                            title="Xem danh sách từ vựng (Knowledge Units)"
                          >
                            <BookOpen className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => setSelectedItem(item)}
                            className="p-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-blue-50 hover:border-blue-300 text-slate-500 hover:text-blue-600 dark:hover:bg-blue-950/40 dark:hover:text-blue-400 transition-colors cursor-pointer"
                            title="Xem chi tiết"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => setEditingItem(item)}
                            className="p-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-amber-50 hover:border-amber-300 text-slate-500 hover:text-amber-600 dark:hover:bg-amber-950/40 dark:hover:text-amber-400 transition-colors cursor-pointer"
                            title="Chỉnh sửa bộ sưu tập (PUT /api/knowledge-collections/{id})"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => setDeletingItem(item)}
                            className="p-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-rose-50 hover:border-rose-300 text-slate-500 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 transition-colors cursor-pointer"
                            title="Xóa bộ sưu tập (DELETE /api/knowledge-collections/{id})"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleCopyId(item.id)}
                            className="p-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-mono text-[10px] text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 transition-colors cursor-pointer"
                            title="Sao chép ID"
                          >
                            {isCopied ? (
                              <Check className="w-3 h-3 text-emerald-500" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                        </div>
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
              onClick={() => setPageNumber(1)}
              disabled={pageNumber === 1}
              className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed font-medium text-[11px] cursor-pointer"
            >
              Đầu
            </button>
            <button
              type="button"
              onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
              disabled={!hasPreviousPage}
              className="p-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            {/* Page number indicators */}
            <div className="flex items-center gap-1">
              {Array.from({ length: Math.min(5, totalPages) }).map((_, idx) => {
                let pageNum = pageNumber;
                if (totalPages <= 5) {
                  pageNum = idx + 1;
                } else if (pageNumber <= 3) {
                  pageNum = idx + 1;
                } else if (pageNumber >= totalPages - 2) {
                  pageNum = totalPages - 4 + idx;
                } else {
                  pageNum = pageNumber - 2 + idx;
                }

                const isActivePage = pageNum === pageNumber;
                return (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => setPageNumber(pageNum)}
                    className={cn(
                      "w-7 h-7 rounded-lg text-xs font-semibold transition-colors cursor-pointer",
                      isActivePage
                        ? "bg-[#5B8267] text-white"
                        : "border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300"
                    )}
                  >
                    {pageNum}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setPageNumber((p) => Math.min(totalPages, p + 1))}
              disabled={!hasNextPage}
              className="p-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setPageNumber(totalPages)}
              disabled={pageNumber === totalPages}
              className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed font-medium text-[11px] cursor-pointer"
            >
              Cuối
            </button>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 animate-in fade-in slide-in-from-bottom-2 duration-200">
          <div
            className={cn(
              "px-4 py-3 rounded-xl border shadow-lg flex items-center gap-2.5 text-xs font-semibold backdrop-blur-md",
              toastMessage.type === "success"
                ? "bg-emerald-50/95 text-emerald-800 border-emerald-200 dark:bg-emerald-950/90 dark:text-emerald-200 dark:border-emerald-800"
                : "bg-rose-50/95 text-rose-800 border-rose-200 dark:bg-rose-950/90 dark:text-rose-200 dark:border-rose-800"
            )}
          >
            {toastMessage.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
            )}
            <span>{toastMessage.text}</span>
          </div>
        </div>
      )}

      {/* ── 8. Detailed Item Modal Inspector ── */}
      {selectedItem && (
        <KnowledgeCollectionDetailModal
          item={selectedItem}
          isOpen={!!selectedItem}
          onClose={() => setSelectedItem(null)}
          onEdit={(item) => setEditingItem(item)}
          onDelete={(item) => setDeletingItem(item)}
          onOpenUnits={(ctx) => {
            setSelectedItem(null);
            setActiveCollectionForUnits(ctx);
          }}
        />
      )}

      {/* ── 9. Create Knowledge Collection Modal (POST) ── */}
      {isCreateModalOpen && (
        <CreateKnowledgeCollectionModal
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          onSuccess={(msg) => {
            setIsCreateModalOpen(false);
            setToastMessage({ type: "success", text: msg || "Tạo bộ sưu tập thành công!" });
            fetchCollections();
          }}
        />
      )}

      {/* ── 10. Edit Knowledge Collection Modal (PUT) ── */}
      {editingItem && (
        <EditKnowledgeCollectionModal
          item={editingItem}
          isOpen={!!editingItem}
          onClose={() => setEditingItem(null)}
          onSuccess={(msg) => {
            setEditingItem(null);
            setToastMessage({ type: "success", text: msg || "Cập nhật bộ sưu tập thành công!" });
            fetchCollections();
          }}
        />
      )}

      {/* ── 11. Delete Knowledge Collection Modal (DELETE) ── */}
      {deletingItem && (
        <DeleteKnowledgeCollectionModal
          item={deletingItem}
          isOpen={!!deletingItem}
          onClose={() => setDeletingItem(null)}
          onSuccess={(msg) => {
            setDeletingItem(null);
            if (selectedItem?.id === deletingItem.id) {
              setSelectedItem(null);
            }
            setToastMessage({ type: "success", text: msg || "Đã xóa bộ sưu tập thành công!" });
            fetchCollections();
          }}
        />
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Modal: Detail Inspector for KnowledgeCollectionDto
// ─────────────────────────────────────────────────────────────

interface DetailModalProps {
  item: KnowledgeCollectionDto;
  isOpen: boolean;
  onClose: () => void;
  onEdit?: (item: KnowledgeCollectionDto) => void;
  onDelete?: (item: KnowledgeCollectionDto) => void;
  onOpenUnits?: (context: KnowledgeUnitCollectionContext) => void;
}

function KnowledgeCollectionDetailModal({ item, isOpen, onClose, onEdit, onDelete, onOpenUnits }: DetailModalProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [showRawJson, setShowRawJson] = useState<boolean>(false);

  const copyText = (text: string, key: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative w-full max-w-xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151f28] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#5B8267]/15 text-[#5B8267] dark:text-[#88be96] flex items-center justify-center shrink-0 border border-[#5B8267]/25">
              <FolderTree className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                Chi tiết Bộ sưu tập Tri thức
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                KnowledgeCollectionDto • Dữ liệu từ API
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4 text-xs">
          {/* Main Card */}
          <div className="p-4 rounded-xl bg-gradient-to-br from-slate-50 to-slate-100/70 dark:from-[#0e161e] dark:to-[#131c24] border border-slate-200/80 dark:border-slate-800 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h4 className="font-bold text-base text-slate-900 dark:text-white">
                  {item.name || "(Chưa đặt tên)"}
                </h4>
                <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                  <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700">
                    Code: {item.code || "NO_CODE"}
                  </span>
                  <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded-md bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border border-purple-500/20">
                    Type: {item.collectionType}
                  </span>
                  <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-500/20">
                    Scope: {item.scope}
                  </span>
                </div>
              </div>

              {item.isActive ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 shrink-0">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>Hoạt động</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-300 dark:border-slate-700 shrink-0">
                  <XCircle className="w-3 h-3" />
                  <span>Tạm ngưng</span>
                </span>
              )}
            </div>

            {/* Description */}
            <div className="pt-2 border-t border-slate-200/80 dark:border-slate-800">
              <span className="text-[11px] text-slate-400 font-medium">Mô tả:</span>
              <p className="mt-1 text-slate-700 dark:text-slate-300 leading-relaxed text-xs">
                {item.description || "Chưa có mô tả cho bộ sưu tập này."}
              </p>
            </div>
          </div>

          {/* Properties Grid */}
          <div className="p-4 rounded-xl bg-white dark:bg-[#131c24] border border-slate-200/90 dark:border-slate-800 space-y-3">
            <div className="font-semibold text-slate-700 dark:text-slate-300 text-xs border-b border-slate-100 dark:border-slate-800/80 pb-2">
              Thuộc tính &amp; Định danh
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {/* ID */}
              <div className="sm:col-span-2 space-y-1">
                <span className="text-[11px] text-slate-400 font-medium">ID (UUID):</span>
                <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50 dark:bg-[#0e161e] border border-slate-200/80 dark:border-slate-800">
                  <span className="font-mono text-[11px] text-slate-700 dark:text-slate-300 select-all break-all">
                    {item.id}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText(item.id, "id")}
                    className="ml-2 inline-flex items-center gap-1 text-[11px] font-semibold text-[#5B8267] hover:underline cursor-pointer shrink-0"
                  >
                    {copiedKey === "id" ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedKey === "id" ? "Đã chép" : "Chép"}</span>
                  </button>
                </div>
              </div>

              {/* CreatedAt */}
              <div className="space-y-1">
                <span className="text-[11px] text-slate-400 font-medium">Ngày tạo (createdAt):</span>
                <div className="p-2 rounded-lg bg-slate-50 dark:bg-[#0e161e] border border-slate-200/80 dark:border-slate-800 font-mono text-[11px]">
                  {item.createdAt ? new Date(item.createdAt).toLocaleString("vi-VN") : "N/A"}
                </div>
              </div>

              {/* UpdatedAt */}
              <div className="space-y-1">
                <span className="text-[11px] text-slate-400 font-medium">Cập nhật lần cuối (updatedAt):</span>
                <div className="p-2 rounded-lg bg-slate-50 dark:bg-[#0e161e] border border-slate-200/80 dark:border-slate-800 font-mono text-[11px]">
                  {item.updatedAt ? new Date(item.updatedAt).toLocaleString("vi-VN") : "N/A"}
                </div>
              </div>
            </div>
          </div>

          {/* Raw JSON Inspector */}
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setShowRawJson(!showRawJson)}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
            >
              <Info className="w-3.5 h-3.5 text-blue-500" />
              <span>{showRawJson ? "Ẩn JSON phản hồi từ API" : "Xem JSON phản hồi từ API (GET /api/knowledge-collections)"}</span>
            </button>

            {showRawJson && (
              <div className="relative p-3 rounded-xl bg-slate-900 text-slate-100 font-mono text-[11px] overflow-x-auto border border-slate-800">
                <button
                  type="button"
                  onClick={() => copyText(JSON.stringify(item, null, 2), "json")}
                  className="absolute top-2 right-2 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] inline-flex items-center gap-1 cursor-pointer"
                >
                  {copiedKey === "json" ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedKey === "json" ? "Đã chép" : "Sao chép JSON"}</span>
                </button>
                <pre className="pr-16 leading-relaxed">{JSON.stringify(item, null, 2)}</pre>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-[#111922] flex items-center justify-between">
          <div className="text-[11px] text-slate-400">
            Learner (active only) • Curator
          </div>

          <div className="flex items-center gap-2">
            {onOpenUnits && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenUnits({
                    id: item.id,
                    name: item.name || "(Chưa đặt tên)",
                    code: item.code,
                    type: item.collectionType,
                  });
                }}
                className="px-3.5 py-1.5 rounded-xl bg-[#5B8267] hover:bg-[#4d6f57] text-white font-semibold text-xs shadow-xs transition-colors cursor-pointer inline-flex items-center gap-1.5"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Xem từ vựng (Units)</span>
              </button>
            )}

            {onDelete && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onDelete(item);
                }}
                className="px-3.5 py-1.5 rounded-xl border border-rose-300 dark:border-rose-700/80 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200 hover:bg-rose-100 dark:hover:bg-rose-900/50 font-semibold text-xs transition-colors cursor-pointer inline-flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Xóa</span>
              </button>
            )}

            {onEdit && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEdit(item);
                }}
                className="px-3.5 py-1.5 rounded-xl border border-amber-300 dark:border-amber-700/80 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/50 font-semibold text-xs transition-colors cursor-pointer inline-flex items-center gap-1.5"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Chỉnh sửa</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold text-xs text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
            >
              Đóng
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Modal: Create Knowledge Collection (POST /api/knowledge-collections)
// ─────────────────────────────────────────────────────────────

interface CreateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (message?: string) => void;
}

function CreateKnowledgeCollectionModal({ isOpen, onClose, onSuccess }: CreateModalProps) {
  const [name, setName] = useState<string>("");
  const [code, setCode] = useState<string>("");
  const [collectionType, setCollectionType] = useState<KnowledgeCollectionType>("Mixed");
  const [scope, setScope] = useState<KnowledgeCollectionScope>("General");
  const [isActive, setIsActive] = useState<boolean>(true);
  const [description, setDescription] = useState<string>("");

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  if (!isOpen) return null;

  // Auto-generate code slug from name
  const handleAutoSlug = () => {
    if (!name.trim()) return;
    const slug = name
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9\s_-]/g, "")
      .trim()
      .replace(/\s+/g, "_")
      .toUpperCase();
    setCode(slug);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorText("Vui lòng nhập tên bộ sưu tập (Name).");
      return;
    }

    setIsSubmitting(true);
    setErrorText(null);

    const payload: CreateKnowledgeCollectionRequestDto = {
      name: name.trim(),
      code: code.trim() ? code.trim() : null,
      collectionType,
      scope,
      isActive,
      description: description.trim() ? description.trim() : null,
    };

    try {
      await knowledgeCollectionApi.createKnowledgeCollection(payload);
      onSuccess(`Đã tạo bộ sưu tập "${name.trim()}" thành công!`);
    } catch (err: any) {
      console.error("Create KnowledgeCollection failed:", err);
      const resData = err?.response?.data;
      if (resData?.errors && typeof resData.errors === "object") {
        const firstErrKey = Object.keys(resData.errors)[0];
        const firstErrMsg = resData.errors[firstErrKey]?.[0] || resData.title || "Dữ liệu không hợp lệ.";
        setErrorText(firstErrMsg);
      } else if (resData?.detail) {
        setErrorText(resData.detail);
      } else if (resData?.title) {
        setErrorText(resData.title);
      } else if (err?.message) {
        setErrorText(err.message);
      } else {
        setErrorText("Tạo bộ sưu tập thất bại. Vui lòng kiểm tra lại thông tin.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        className="w-full max-w-lg rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#151f28] shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-[#111922]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#5B8267]/15 text-[#5B8267] flex items-center justify-center">
              <Plus className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Tạo bộ sưu tập tri thức mới
              </h3>
              <p className="text-[11px] font-mono text-[#5B8267]">
                POST /api/knowledge-collections
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
          {errorText && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900/60 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorText}</span>
            </div>
          )}

          {/* Name */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Tên bộ sưu tập (Name) <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="VD: IT Kaihatsu, Business Nihongo, N3 Grammar..."
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#5B8267] focus:ring-1 focus:ring-[#5B8267]"
            />
          </div>

          {/* Code */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Mã định danh (Code)
              </label>
              <button
                type="button"
                onClick={handleAutoSlug}
                disabled={!name.trim()}
                className="text-[11px] text-[#5B8267] hover:underline inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
              >
                <Sparkles className="w-3 h-3" />
                <span>Tạo mã tự động</span>
              </button>
            </div>
            <input
              type="text"
              placeholder="VD: IT_DOMAIN, BIZ_JAP (tùy chọn)"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e161e] font-mono text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#5B8267] focus:ring-1 focus:ring-[#5B8267]"
            />
            <p className="text-[10px] text-slate-400">
              Mã duy nhất viết hoa để liên kết hệ thống, có thể để trống để backend tự sinh.
            </p>
          </div>

          {/* Type & Scope in Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Type */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Loại bộ sưu tập (Type)
              </label>
              <select
                value={collectionType}
                onChange={(e) => setCollectionType(e.target.value as KnowledgeCollectionType)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267] cursor-pointer"
              >
                <option value="Word">Word (Từ vựng)</option>
                <option value="Collocation">Collocation (Cụm từ)</option>
                <option value="Grammar">Grammar (Ngữ pháp)</option>
                <option value="Terminology">Terminology (Thuật ngữ chuyên ngành)</option>
                <option value="ProperNoun">ProperNoun (Danh từ riêng)</option>
                <option value="Mixed">Mixed (Hỗn hợp)</option>
              </select>
            </div>

            {/* Scope */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Phạm vi (Scope)
              </label>
              <select
                value={scope}
                onChange={(e) => setScope(e.target.value as KnowledgeCollectionScope)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267] cursor-pointer"
              >
                <option value="General">General (Tổng quan phổ quát)</option>
                <option value="Domain">Domain (Lĩnh vực chuyên môn)</option>
                <option value="Franchise">Franchise (Thương hiệu/Tác phẩm)</option>
                <option value="Custom">Custom (Tùy chỉnh riêng)</option>
              </select>
            </div>
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Mô tả chi tiết (Description)
            </label>
            <textarea
              rows={3}
              placeholder="Ghi chú phạm vi hoặc nội dung của bộ sưu tập này..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#5B8267] focus:ring-1 focus:ring-[#5B8267] resize-none"
            />
          </div>

          {/* Active Switch */}
          <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-[#0e161e]">
            <div>
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 block">
                Kích hoạt ngay (isActive)
              </span>
              <span className="text-[11px] text-slate-400">
                Khi bật, Learner và Curator có thể truy cập bộ sưu tập này ngay lập tức.
              </span>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-10 h-5.5 bg-slate-300 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4.5 after:w-4.5 after:transition-all dark:border-slate-600 peer-checked:bg-[#5B8267]"></div>
            </label>
          </div>

          {/* Footer actions */}
          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 transition-colors disabled:opacity-50 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !name.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5B8267] hover:bg-[#4d6f57] text-white text-xs font-semibold shadow-xs transition-colors disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Đang tạo...</span>
                </>
              ) : (
                <>
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tạo bộ sưu tập</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Modal: Edit Knowledge Collection (PUT /api/knowledge-collections/{id})
// ─────────────────────────────────────────────────────────────

interface EditModalProps {
  item: KnowledgeCollectionDto;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (message?: string) => void;
}

function EditKnowledgeCollectionModal({ item, isOpen, onClose, onSuccess }: EditModalProps) {
  const [name, setName] = useState<string>(item.name || "");
  const [collectionType, setCollectionType] = useState<KnowledgeCollectionType>(item.collectionType);
  const [scope, setScope] = useState<KnowledgeCollectionScope>(item.scope);
  const [isActive, setIsActive] = useState<boolean>(item.isActive);
  const [description, setDescription] = useState<string>(item.description || "");

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  // Sync state if item changes
  useEffect(() => {
    setName(item.name || "");
    setCollectionType(item.collectionType);
    setScope(item.scope);
    setIsActive(item.isActive);
    setDescription(item.description || "");
    setErrorText(null);
  }, [item]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorText("Vui lòng nhập tên bộ sưu tập (Name).");
      return;
    }

    setIsSubmitting(true);
    setErrorText(null);

    const payload: UpdateKnowledgeCollectionRequestDto = {
      name: name.trim(),
      collectionType,
      scope,
      isActive,
      description: description.trim() ? description.trim() : null,
    };

    try {
      await knowledgeCollectionApi.updateKnowledgeCollection(item.id, payload);
      onSuccess(`Đã cập nhật bộ sưu tập "${name.trim()}" thành công!`);
    } catch (err: any) {
      console.error("Update KnowledgeCollection failed:", err);
      const resData = err?.response?.data;
      if (resData?.errors && typeof resData.errors === "object") {
        const firstErrKey = Object.keys(resData.errors)[0];
        const firstErrMsg = resData.errors[firstErrKey]?.[0] || resData.title || "Dữ liệu không hợp lệ.";
        setErrorText(firstErrMsg);
      } else if (resData?.detail) {
        setErrorText(resData.detail);
      } else if (resData?.title) {
        setErrorText(resData.title);
      } else if (err?.message) {
        setErrorText(err.message);
      } else {
        setErrorText("Cập nhật bộ sưu tập thất bại. Vui lòng thử lại.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        className="w-full max-w-lg rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#151f28] shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-[#111922]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Pencil className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Chỉnh sửa bộ sưu tập tri thức
              </h3>
              <p className="text-[11px] font-mono text-amber-600 dark:text-amber-400">
                PUT /api/knowledge-collections/{item.id.slice(0, 8)}...
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
          {errorText && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900/60 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorText}</span>
            </div>
          )}

          {/* Name */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Tên bộ sưu tập (Name) <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="VD: IT Kaihatsu, Business Nihongo, N3 Grammar..."
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#5B8267] focus:ring-1 focus:ring-[#5B8267]"
            />
          </div>

          {/* Code (Read-only on update) */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Mã định danh (Code - Cố định)
            </label>
            <div className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-[#0e161e] font-mono text-xs text-slate-600 dark:text-slate-400 flex items-center justify-between">
              <span>{item.code || "Không có code"}</span>
              <span className="text-[10px] uppercase font-semibold text-slate-400 bg-slate-200 dark:bg-slate-800 px-1.5 py-0.5 rounded">
                Read-only
              </span>
            </div>
            <p className="text-[10px] text-slate-400">
              Mã hệ thống (Code) là khóa định danh duy nhất và không thể thay đổi sau khi tạo.
            </p>
          </div>

          {/* Type & Scope in Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Type */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Loại bộ sưu tập (Type)
              </label>
              <select
                value={collectionType}
                onChange={(e) => setCollectionType(e.target.value as KnowledgeCollectionType)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267] cursor-pointer"
              >
                <option value="Word">Word (Từ vựng)</option>
                <option value="Collocation">Collocation (Cụm từ)</option>
                <option value="Grammar">Grammar (Ngữ pháp)</option>
                <option value="Terminology">Terminology (Thuật ngữ chuyên ngành)</option>
                <option value="ProperNoun">ProperNoun (Danh từ riêng)</option>
                <option value="Mixed">Mixed (Hỗn hợp)</option>
              </select>
            </div>

            {/* Scope */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Phạm vi (Scope)
              </label>
              <select
                value={scope}
                onChange={(e) => setScope(e.target.value as KnowledgeCollectionScope)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267] cursor-pointer"
              >
                <option value="General">General (Tổng quan phổ quát)</option>
                <option value="Domain">Domain (Lĩnh vực chuyên môn)</option>
                <option value="Franchise">Franchise (Thương hiệu/Tác phẩm)</option>
                <option value="Custom">Custom (Tùy chỉnh riêng)</option>
              </select>
            </div>
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Mô tả chi tiết (Description)
            </label>
            <textarea
              rows={3}
              placeholder="Ghi chú phạm vi hoặc nội dung của bộ sưu tập này..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#5B8267] focus:ring-1 focus:ring-[#5B8267] resize-none"
            />
          </div>

          {/* Active Switch */}
          <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-[#0e161e]">
            <div>
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 block">
                Trạng thái kích hoạt (isActive)
              </span>
              <span className="text-[11px] text-slate-400">
                Khi bật, Learner và Curator có thể truy cập bộ sưu tập này.
              </span>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-10 h-5.5 bg-slate-300 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4.5 after:w-4.5 after:transition-all dark:border-slate-600 peer-checked:bg-[#5B8267]"></div>
            </label>
          </div>

          {/* Footer actions */}
          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 transition-colors disabled:opacity-50 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !name.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5B8267] hover:bg-[#4d6f57] text-white text-xs font-semibold shadow-xs transition-colors disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Đang lưu...</span>
                </>
              ) : (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Lưu thay đổi</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Modal: Delete Knowledge Collection (DELETE /api/knowledge-collections/{id})
// ─────────────────────────────────────────────────────────────

interface DeleteModalProps {
  item: KnowledgeCollectionDto;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (message?: string) => void;
}

function DeleteKnowledgeCollectionModal({ item, isOpen, onClose, onSuccess }: DeleteModalProps) {
  const [isDeleting, setIsDeleting] = useState<boolean>(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleDelete = async () => {
    setIsDeleting(true);
    setErrorText(null);

    try {
      await knowledgeCollectionApi.deleteKnowledgeCollection(item.id);
      onSuccess(`Đã xóa bộ sưu tập "${item.name || item.code || item.id}" thành công!`);
    } catch (err: any) {
      console.error("Delete KnowledgeCollection failed:", err);
      const resData = err?.response?.data;
      if (resData?.errors && typeof resData.errors === "object") {
        const firstErrKey = Object.keys(resData.errors)[0];
        const firstErrMsg = resData.errors[firstErrKey]?.[0] || resData.title || "Không thể xóa bộ sưu tập.";
        setErrorText(firstErrMsg);
      } else if (resData?.detail) {
        setErrorText(resData.detail);
      } else if (resData?.title) {
        setErrorText(resData.title);
      } else if (err?.message) {
        setErrorText(err.message);
      } else {
        setErrorText("Xóa bộ sưu tập thất bại. Vui lòng kiểm tra lại liên kết dữ liệu.");
      }
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        className="w-full max-w-md rounded-2xl border border-rose-200 dark:border-rose-900/50 bg-white dark:bg-[#151f28] shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-rose-100 dark:border-rose-950/60 flex items-center justify-between bg-rose-50/50 dark:bg-rose-950/20">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
              <Trash2 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Xóa bộ sưu tập tri thức
              </h3>
              <p className="text-[11px] font-mono text-rose-600 dark:text-rose-400">
                DELETE /api/knowledge-collections/{item.id.slice(0, 8)}...
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-40 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          {errorText && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900/60 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorText}</span>
            </div>
          )}

          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Bạn có chắc chắn muốn xóa bộ sưu tập tri thức này không? Thao tác này là vĩnh viễn và không thể hoàn tác.
          </p>

          {/* Collection Info Card */}
          <div className="p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0e161e] space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-400 font-medium">Tên bộ sưu tập:</span>
              <strong className="text-slate-800 dark:text-white">{item.name || "N/A"}</strong>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400 font-medium">Mã (Code):</span>
              <span className="font-mono text-slate-700 dark:text-slate-300">{item.code || "N/A"}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400 font-medium">Phân loại / Phạm vi:</span>
              <span className="text-slate-700 dark:text-slate-300">{item.collectionType} • {item.scope}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400 font-medium">ID:</span>
              <span className="font-mono text-[10px] text-slate-500 select-all">{item.id}</span>
            </div>
          </div>
        </div>

        {/* Footer actions */}
        <div className="px-5 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-[#111922] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 transition-colors disabled:opacity-50 cursor-pointer"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={isDeleting}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shadow-xs transition-colors disabled:opacity-50 cursor-pointer"
          >
            {isDeleting ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Đang xóa...</span>
              </>
            ) : (
              <>
                <Trash2 className="w-3.5 h-3.5" />
                <span>Xác nhận xóa</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}



