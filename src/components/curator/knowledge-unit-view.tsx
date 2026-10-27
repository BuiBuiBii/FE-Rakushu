"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  BookOpen,
  Search,
  RefreshCw,
  Plus,
  Pencil,
  Trash2,
  X,
  Loader2,
  CheckCircle2,
  XCircle,
  Copy,
  Check,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  LayoutGrid,
  Table as TableIcon,
  Info,
  Volume2,
  ArrowLeft,
  Sparkles,
  Layers,
  Calendar,
  Languages,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  KnowledgeUnitDto,
  KnowledgeUnitDtoPaginatedList,
  KnowledgeUnitType,
  KnowledgeUnitSourceType,
  CreateKnowledgeUnitRequestDto,
  UpdateKnowledgeUnitRequestDto,
} from "@/types/knowledge-unit";
import { knowledgeUnitApi } from "@/api/knowledge-unit.api";
import { proficiencyLevelApi } from "@/api/proficiency-levels.api";
import { ProficiencyLevelResponse } from "@/types/proficiency-level";
import { KnowledgeMeaningDto } from "@/types/knowledge-meaning";
import { knowledgeMeaningApi } from "@/api/knowledge-meaning.api";
import { KnowledgeMeaningView } from "./knowledge-meaning-view";

export interface KnowledgeUnitCollectionContext {
  id: string; // knowledgeCollectionId (UUID)
  name: string;
  code?: string | null;
  categoryName?: string;
  type?: string;
  priority?: number;
  isActive?: boolean;
}

interface KnowledgeUnitViewProps {
  collection: KnowledgeUnitCollectionContext;
  onBack: () => void;
}

const TYPE_FILTER_OPTIONS: { value: string; label: string }[] = [
  { value: "all", label: "Tất cả loại (Types)" },
  { value: "Word", label: "Từ vựng (Word)" },
  { value: "Collocation", label: "Cụm từ (Collocation)" },
  { value: "Grammar", label: "Ngữ pháp (Grammar)" },
  { value: "Terminology", label: "Thuật ngữ (Terminology)" },
  { value: "ProperNoun", label: "Danh từ riêng (ProperNoun)" },
];

export function KnowledgeUnitView({ collection, onBack }: KnowledgeUnitViewProps) {
  // Data state from API (NO MOCK DATA)
  const [data, setData] = useState<KnowledgeUnitDtoPaginatedList | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Proficiency levels mapping
  const [proficiencyLevels, setProficiencyLevels] = useState<ProficiencyLevelResponse[]>([]);

  // Modals & Notifications
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [selectedUnit, setSelectedUnit] = useState<KnowledgeUnitDto | null>(null);
  const [editingUnit, setEditingUnit] = useState<KnowledgeUnitDto | null>(null);
  const [deletingUnit, setDeletingUnit] = useState<KnowledgeUnitDto | null>(null);
  const [activeUnitForMeanings, setActiveUnitForMeanings] = useState<KnowledgeUnitDto | null>(null);
  const [toastMessage, setToastMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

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

  // UI state
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");

  // Debounce search input
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
      setPageNumber(1);
    }, 400);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  // Fetch Proficiency Levels for badges & modal
  useEffect(() => {
    let isMounted = true;
    proficiencyLevelApi
      .getAll()
      .then((levels) => {
        if (isMounted && Array.isArray(levels)) {
          setProficiencyLevels(levels);
        }
      })
      .catch((err) => {
        console.warn("[KnowledgeUnitView] Không thể tải danh sách cấp độ năng lực:", err);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  // Fetch data from GET /api/knowledge-units (NO MOCK DATA)
  const fetchUnits = useCallback(async () => {
    if (!collection.id) return;
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const response = await knowledgeUnitApi.getKnowledgeUnits({
        knowledgeCollectionId: collection.id,
        pageNumber,
        pageSize,
        searchTerm: debouncedSearchTerm.trim() || undefined,
        active: active !== "" ? active : undefined,
        type: type !== "all" ? type : undefined,
      });

      setData(response);
    } catch (err: any) {
      console.error("[KnowledgeUnitView] Lỗi tải danh sách knowledge units:", err);
      const res = err?.response;
      const status = res?.status;
      const resData = res?.data;

      if (status === 400) {
        setErrorMessage(
          resData?.detail ||
          "Yêu cầu không hợp lệ. Vui lòng kiểm tra lại tham số tìm kiếm!"
        );
      } else if (status === 500) {
        setErrorMessage(
          "Máy chủ gặp sự cố khi xử lý dữ liệu (500 Internal Server Error). Vui lòng thử lại sau!"
        );
      } else {
        setErrorMessage(
          resData?.detail ||
          err?.message ||
          "Không thể kết nối đến máy chủ. Vui lòng thử lại sau."
        );
      }
    } finally {
      setIsLoading(false);
    }
  }, [collection.id, pageNumber, pageSize, debouncedSearchTerm, active, type]);

  useEffect(() => {
    fetchUnits();
  }, [fetchUnits]);

  // Copy to clipboard helper
  const handleCopyId = (id: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(id);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  // Helper to map proficiencyLevelId or direct proficiencyLevel object to code / name
  const getProficiencyLabel = (
    profId?: string | null,
    profDto?: ProficiencyLevelResponse | null
  ) => {
    if (profDto) {
      return profDto.name || profDto.code || null;
    }
    if (!profId) return null;
    const found = proficiencyLevels.find((p) => p.id === profId);
    if (!found) return null;
    return found.code || found.name || profId.slice(0, 4);
  };

  // Render badge helper for Type
  const renderTypeBadge = (t: KnowledgeUnitType) => {
    switch (t) {
      case "Word":
        return (
          <span className="font-mono text-[10px] font-semibold px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-500/20">
            Word
          </span>
        );
      case "Collocation":
        return (
          <span className="font-mono text-[10px] font-semibold px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border border-indigo-500/20">
            Collocation
          </span>
        );
      case "Grammar":
        return (
          <span className="font-mono text-[10px] font-semibold px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20">
            Grammar
          </span>
        );
      case "Terminology":
        return (
          <span className="font-mono text-[10px] font-semibold px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-500/20">
            Terminology
          </span>
        );
      case "ProperNoun":
        return (
          <span className="font-mono text-[10px] font-semibold px-2 py-0.5 rounded-md bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border border-purple-500/20">
            ProperNoun
          </span>
        );
      default:
        return (
          <span className="font-mono text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
            {t}
          </span>
        );
    }
  };

  const items = data?.items || [];
  const totalCount = data?.totalCount || 0;
  const totalPages = data?.totalPages || 1;
  const hasPreviousPage = data?.hasPreviousPage ?? false;
  const hasNextPage = data?.hasNextPage ?? false;

  // Drill-down into KnowledgeMeanings (1 KnowledgeUnit -> Many KnowledgeMeanings)
  if (activeUnitForMeanings) {
    return (
      <KnowledgeMeaningView
        unit={activeUnitForMeanings}
        collection={collection}
        onBack={() => setActiveUnitForMeanings(null)}
      />
    );
  }

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      {/* ── 1. Top Breadcrumb & Navigation Bar ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#151f28] shadow-xs">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131c24] text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
            title="Quay lại danh sách bộ sưu tập"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                Bộ sưu tập:
              </span>
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>{collection.name}</span>
                {collection.code && (
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                    {collection.code}
                  </span>
                )}
              </h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-2">
              <span>Tổng số: <strong className="text-slate-700 dark:text-slate-200">{totalCount}</strong> mục từ vựng & ngữ pháp</span>
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsCreateModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#5B8267] hover:bg-[#4d6f57] text-white text-xs font-semibold shadow-xs hover:shadow transition-all cursor-pointer h-9"
            title="Thêm từ vựng mới"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm từ vựng</span>
          </button>

          <button
            type="button"
            onClick={fetchUnits}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131c24] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors disabled:opacity-60 cursor-pointer h-9"
            title="Tải lại dữ liệu"
          >
            <RefreshCw className={cn("w-3.5 h-3.5", isLoading && "animate-spin text-[#5B8267]")} />
            <span className="hidden sm:inline">Làm mới</span>
          </button>

          {/* View mode toggle */}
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

      {/* ── 2. Filters Bar ── */}
      <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#151f28] shadow-xs">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          {/* Search expression or reading */}
          <div className="sm:col-span-6 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm theo từ vựng tiếng Nhật, cách đọc (Furigana)..."
              className="w-full pl-9 pr-8 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-xs font-medium text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#5B8267]"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Type Filter */}
          <div className="sm:col-span-3">
            <select
              value={type}
              onChange={(e) => {
                setType(e.target.value);
                setPageNumber(1);
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267] cursor-pointer"
            >
              {TYPE_FILTER_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Active Filter */}
          <div className="sm:col-span-3">
            <select
              value={active}
              onChange={(e) => {
                setActive(e.target.value);
                setPageNumber(1);
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267] cursor-pointer"
            >
              <option value="">Tất cả trạng thái (Active)</option>
              <option value="true">Chỉ đang hoạt động (Active)</option>
              <option value="false">Tạm ngưng (Inactive)</option>
            </select>
          </div>
        </div>
      </div>

      {/* ── 3. Error Banner ── */}
      {errorMessage && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-300 flex items-start justify-between gap-3 animate-in fade-in">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
            <div className="space-y-0.5 text-xs">
              <span className="font-bold">Lỗi truy vấn dữ liệu từ API</span>
              <p className="leading-relaxed">{errorMessage}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={fetchUnits}
            className="px-3 py-1 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs transition-colors shrink-0 cursor-pointer"
          >
            Thử lại
          </button>
        </div>
      )}

      {/* ── 4. Loading State ── */}
      {isLoading && (
        <div className="py-20 flex flex-col items-center justify-center gap-3 text-slate-500 dark:text-slate-400">
          <Loader2 className="w-8 h-8 text-[#5B8267] animate-spin" />
          <span className="text-xs font-semibold">
            Đang tải danh sách Knowledge Units từ API...
          </span>
        </div>
      )}

      {/* ── 5. Empty State ── */}
      {!isLoading && !errorMessage && items.length === 0 && (
        <div className="py-16 text-center rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 bg-white/50 dark:bg-[#151f28]/40 p-8 space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#5B8267]/10 text-[#5B8267] flex items-center justify-center mx-auto">
            <BookOpen className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Chưa có đơn vị tri thức nào
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Bộ sưu tập này hiện chưa có từ vựng hoặc mục tri thức nào được định nghĩa.
            Bạn có thể bắt đầu thêm từ vựng mới đầu tiên bằng nút bên dưới.
          </p>
          <button
            type="button"
            onClick={() => setIsCreateModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5B8267] hover:bg-[#4d6f57] text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm từ vựng đầu tiên</span>
          </button>
        </div>
      )}

      {/* ── 6. Data Display: Grid View ── */}
      {!isLoading && viewMode === "grid" && items.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {items.map((item) => {
            const isCopied = copiedId === item.id;
            const profLabel = getProficiencyLabel(
              item.proficiencyLevelId,
              item.proficiencyLevel
            );

            return (
              <div
                key={item.id}
                className="group p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#151f28] hover:border-[#5B8267]/50 dark:hover:border-[#5B8267]/50 shadow-xs hover:shadow-md transition-all flex flex-col justify-between gap-3.5"
              >
                <div className="space-y-3">
                  {/* Top Bar: Badges & Status */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {renderTypeBadge(item.knowledgeType)}

                      {profLabel && (
                        <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                          {profLabel}
                        </span>
                      )}

                      <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                        {item.sourceType}
                      </span>
                    </div>

                    {/* Active Status Badge */}
                    {item.isActive ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 shrink-0">
                        <CheckCircle2 className="w-2.5 h-2.5" />
                        <span>Active</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-300 dark:border-slate-700 shrink-0">
                        <XCircle className="w-2.5 h-2.5" />
                        <span>Inactive</span>
                      </span>
                    )}
                  </div>

                  {/* Japanese Expression & Reading */}
                  <div className="space-y-1">
                    <div className="text-xs font-mono text-[#5B8267] dark:text-[#88be96] min-h-[16px]">
                      {item.reading || "—"}
                    </div>
                    <div className="text-xl font-bold text-slate-900 dark:text-white tracking-wide">
                      {item.expression || "(Không có biểu thức)"}
                    </div>
                  </div>
                </div>

                {/* Footer Bar */}
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
                  <button
                    type="button"
                    onClick={() => handleCopyId(item.id)}
                    className="inline-flex items-center gap-1 font-mono hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer"
                    title="Sao chép mã"
                  >
                    {isCopied ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-500" />
                        <span className="text-emerald-600 font-semibold">Đã chép mã</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Mã: {item.id.slice(0, 8)}...</span>
                      </>
                    )}
                  </button>

                  <div className="flex items-center gap-1.5">
                    {item.audioKey && (
                      <span className="p-1 rounded bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400" title={`Audio Key: ${item.audioKey}`}>
                        <Volume2 className="w-3.5 h-3.5" />
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => setActiveUnitForMeanings(item)}
                      className="p-1.5 rounded-lg border border-[#5B8267]/30 bg-[#5B8267]/10 hover:bg-[#5B8267]/20 text-[#5B8267] dark:text-[#88be96] transition-colors cursor-pointer"
                      title="Quản lý tầng ý nghĩa"
                    >
                      <Languages className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setSelectedUnit(item)}
                      className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] font-semibold text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
                    >
                      Chi tiết
                    </button>

                    <button
                      type="button"
                      onClick={() => setEditingUnit(item)}
                      className="p-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-blue-50 dark:hover:bg-blue-950/40 text-slate-600 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400 transition-colors cursor-pointer"
                      title="Chỉnh sửa từ vựng"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setDeletingUnit(item)}
                      className="p-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
                      title="Xóa từ vựng"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── 7. Data Display: Table View ── */}
      {!isLoading && viewMode === "table" && items.length > 0 && (
        <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#151f28] overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-[#0e161e] border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="py-3 px-4 min-w-[180px]">Biểu thức tiếng Nhật (Expression)</th>
                  <th className="py-3 px-4 min-w-[140px]">Cách đọc (Reading)</th>
                  <th className="py-3 px-4 w-32">Phân loại</th>
                  <th className="py-3 px-4 w-28 text-center">Trình độ</th>
                  <th className="py-3 px-4 w-28 text-center">Nguồn</th>
                  <th className="py-3 px-4 w-28 text-center">Trạng thái</th>
                  <th className="py-3 px-4 w-36 text-center">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-sans">
                {items.map((item) => {
                  const isCopied = copiedId === item.id;
                  const profLabel = getProficiencyLabel(
                    item.proficiencyLevelId,
                    item.proficiencyLevel
                  );

                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-[#1c2630]/60 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <div className="font-bold text-sm text-slate-900 dark:text-white">
                          {item.expression || "(Không có biểu thức)"}
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono">
                          Mã: {item.id.slice(0, 14)}...
                        </div>
                      </td>

                      <td className="py-3 px-4 font-mono text-slate-600 dark:text-slate-300 text-xs">
                        {item.reading || "—"}
                      </td>

                      <td className="py-3 px-4">
                        {renderTypeBadge(item.knowledgeType)}
                      </td>

                      <td className="py-3 px-4 text-center">
                        {profLabel ? (
                          <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                            {profLabel}
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-400 font-mono">—</span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-center">
                        <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                          {item.sourceType}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-center">
                        {item.isActive ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Active</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-300 dark:border-slate-700">
                            <XCircle className="w-3 h-3" />
                            <span>Inactive</span>
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setActiveUnitForMeanings(item)}
                            className="p-1 rounded-lg border border-[#5B8267]/30 bg-[#5B8267]/10 hover:bg-[#5B8267]/20 text-[#5B8267] dark:text-[#88be96] transition-colors cursor-pointer"
                            title="Quản lý tầng ý nghĩa"
                          >
                            <Languages className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => setSelectedUnit(item)}
                            className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
                          >
                            Chi tiết
                          </button>

                          <button
                            type="button"
                            onClick={() => setEditingUnit(item)}
                            className="p-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-blue-50 dark:hover:bg-blue-950/40 text-slate-600 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400 transition-colors cursor-pointer"
                            title="Chỉnh sửa từ vựng"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => setDeletingUnit(item)}
                            className="p-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
                            title="Xóa từ vựng"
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

      {/* ── 8. Server-Side Pagination Controls ── */}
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

            {/* Page number buttons */}
            <div className="flex items-center gap-1">
              {Array.from({ length: Math.min(5, totalPages) }, (_, idx) => {
                let pageNum = idx + 1;
                if (totalPages > 5 && pageNumber > 3) {
                  pageNum = Math.min(pageNumber - 2 + idx, totalPages - 4 + idx);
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

      {/* ── 9. Toast Floating Notification ── */}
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

      {/* ── 10. Modal Create Knowledge Unit ── */}
      {isCreateModalOpen && (
        <CreateKnowledgeUnitModal
          collection={collection}
          proficiencyLevels={proficiencyLevels}
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          onSuccess={(msg) => {
            setIsCreateModalOpen(false);
            setToastMessage({ type: "success", text: msg || "Tạo từ vựng thành công!" });
            fetchUnits();
          }}
        />
      )}

      {/* ── 11. Modal Detail Knowledge Unit ── */}
      {selectedUnit && (
        <KnowledgeUnitDetailModal
          unit={selectedUnit}
          proficiencyLevels={proficiencyLevels}
          isOpen={!!selectedUnit}
          onClose={() => setSelectedUnit(null)}
          onOpenMeanings={(unit) => {
            setSelectedUnit(null);
            setActiveUnitForMeanings(unit);
          }}
          onEdit={(unit) => {
            setSelectedUnit(null);
            setEditingUnit(unit);
          }}
          onDelete={(unit) => {
            setSelectedUnit(null);
            setDeletingUnit(unit);
          }}
        />
      )}

      {/* ── 12. Modal Edit Knowledge Unit (PUT /api/knowledge-units/{id}) ── */}
      {editingUnit && (
        <EditKnowledgeUnitModal
          unit={editingUnit}
          collection={collection}
          proficiencyLevels={proficiencyLevels}
          isOpen={!!editingUnit}
          onClose={() => setEditingUnit(null)}
          onSuccess={(msg) => {
            setEditingUnit(null);
            setToastMessage({ type: "success", text: msg || "Cập nhật từ vựng thành công!" });
            fetchUnits();
          }}
        />
      )}

      {/* ── 13. Modal Delete Knowledge Unit (DELETE /api/knowledge-units/{id}) ── */}
      {deletingUnit && (
        <DeleteKnowledgeUnitModal
          unit={deletingUnit}
          isOpen={!!deletingUnit}
          onClose={() => setDeletingUnit(null)}
          onSuccess={(msg) => {
            setDeletingUnit(null);
            setToastMessage({ type: "success", text: msg || "Xóa từ vựng thành công!" });
            fetchUnits();
          }}
        />
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Subcomponent: Create Knowledge Unit Modal (POST /api/knowledge-units)
// ─────────────────────────────────────────────────────────────

interface CreateUnitModalProps {
  collection: KnowledgeUnitCollectionContext;
  proficiencyLevels: ProficiencyLevelResponse[];
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (message?: string) => void;
}

function CreateKnowledgeUnitModal({
  collection,
  proficiencyLevels,
  isOpen,
  onClose,
  onSuccess,
}: CreateUnitModalProps) {
  const [expression, setExpression] = useState<string>("");
  const [reading, setReading] = useState<string>("");
  const [proficiencyLevelId, setProficiencyLevelId] = useState<string>(
    proficiencyLevels[0]?.id || ""
  );
  const [knowledgeType, setKnowledgeType] = useState<KnowledgeUnitType>("Word");
  const [audioKey, setAudioKey] = useState<string>("");
  const [isActive, setIsActive] = useState<boolean>(true);

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  // Update default proficiency level when list loads
  useEffect(() => {
    if (!proficiencyLevelId && proficiencyLevels.length > 0) {
      setProficiencyLevelId(proficiencyLevels[0].id);
    }
  }, [proficiencyLevels, proficiencyLevelId]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!expression.trim()) {
      setErrorText("Vui lòng nhập biểu thức tiếng Nhật (Expression).");
      return;
    }
    if (!proficiencyLevelId) {
      setErrorText("Vui lòng chọn cấp độ năng lực ngôn ngữ (Proficiency Level).");
      return;
    }

    setIsSubmitting(true);
    setErrorText(null);

    const payload: CreateKnowledgeUnitRequestDto = {
      knowledgeCollectionId: collection.id,
      proficiencyLevelId,
      knowledgeType,
      expression: expression.trim(),
      reading: reading.trim() ? reading.trim() : null,
      audioKey: audioKey.trim() ? audioKey.trim() : null,
      isActive,
    };

    try {
      await knowledgeUnitApi.createKnowledgeUnit(payload);
      onSuccess(`Đã thêm từ vựng "${expression.trim()}" vào bộ sưu tập thành công!`);
    } catch (err: any) {
      console.error("[CreateKnowledgeUnitModal] Lỗi tạo knowledge unit:", err);
      const resData = err?.response?.data;
      if (resData?.errors && typeof resData.errors === "object") {
        const firstErrKey = Object.keys(resData.errors)[0];
        const firstErrMsg =
          resData.errors[firstErrKey]?.[0] || resData.title || "Dữ liệu không hợp lệ.";
        setErrorText(firstErrMsg);
      } else if (resData?.detail) {
        setErrorText(resData.detail);
      } else if (resData?.title) {
        setErrorText(resData.title);
      } else if (err?.message) {
        setErrorText(err.message);
      } else {
        setErrorText("Thêm từ vựng thất bại. Vui lòng kiểm tra lại thông tin.");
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
                Thêm Đơn vị Tri thức (Từ vựng) mới
              </h3>
              <p className="text-[11px] text-[#5B8267]">
                Bộ sưu tập: {collection.name}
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

          {/* Target Collection Info Card */}
          <div className="p-3 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0e161e] flex items-center justify-between text-xs">
            <div>
              <span className="text-slate-400 block text-[10px]">Bộ sưu tập đích:</span>
              <span className="font-bold text-slate-800 dark:text-white">{collection.name}</span>
            </div>
            {collection.code && (
              <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                {collection.code}
              </span>
            )}
          </div>

          {/* Expression */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Biểu thức tiếng Nhật (Expression) <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="VD: 開発, 仕様書, アルゴリズム, オブジェクト..."
              value={expression}
              onChange={(e) => setExpression(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-sm font-medium text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#5B8267] focus:ring-1 focus:ring-[#5B8267]"
            />
          </div>

          {/* Reading */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Cách đọc (Reading - Hiragana / Katakana)
            </label>
            <input
              type="text"
              placeholder="VD: かいはつ, しようしょ..."
              value={reading}
              onChange={(e) => setReading(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e161e] font-mono text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#5B8267] focus:ring-1 focus:ring-[#5B8267]"
            />
          </div>

          {/* Knowledge Type & Proficiency Level in Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Knowledge Type */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Loại tri thức (Type)
              </label>
              <select
                value={knowledgeType}
                onChange={(e) => setKnowledgeType(e.target.value as KnowledgeUnitType)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267] cursor-pointer"
              >
                <option value="Word">Word (Từ vựng)</option>
                <option value="Collocation">Collocation (Cụm từ)</option>
                <option value="Grammar">Grammar (Ngữ pháp)</option>
                <option value="Terminology">Terminology (Thuật ngữ)</option>
                <option value="ProperNoun">ProperNoun (Danh từ riêng)</option>
              </select>
            </div>

            {/* Proficiency Level */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Cấp độ năng lực (Proficiency) <span className="text-rose-500">*</span>
              </label>
              <select
                value={proficiencyLevelId}
                onChange={(e) => setProficiencyLevelId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267] cursor-pointer"
              >
                {proficiencyLevels.map((lvl) => (
                  <option key={lvl.id} value={lvl.id}>
                    {lvl.code || lvl.name || lvl.id.slice(0, 8)} {lvl.name ? `(${lvl.name})` : ""}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Audio Key */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Audio Key (Âm thanh phát âm - tùy chọn)
            </label>
            <input
              type="text"
              placeholder="VD: audio/vocab/kaihatsu.mp3 (tùy chọn)"
              value={audioKey}
              onChange={(e) => setAudioKey(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e161e] font-mono text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#5B8267] focus:ring-1 focus:ring-[#5B8267]"
            />
          </div>

          {/* Active Switch */}
          <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-[#0e161e]">
            <div>
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 block">
                Kích hoạt ngay (isActive)
              </span>
              <span className="text-[11px] text-slate-400">
                Cho phép hiển thị và học từ vựng này ngay lập tức.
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
              disabled={isSubmitting || !expression.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5B8267] hover:bg-[#4d6f57] text-white text-xs font-semibold shadow-xs transition-colors disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Đang thêm...</span>
                </>
              ) : (
                <>
                  <Plus className="w-3.5 h-3.5" />
                  <span>Thêm từ vựng</span>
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
// Subcomponent: Detail Inspector for KnowledgeUnitDto
// ─────────────────────────────────────────────────────────────

interface UnitDetailModalProps {
  unit: KnowledgeUnitDto;
  proficiencyLevels: ProficiencyLevelResponse[];
  isOpen: boolean;
  onClose: () => void;
  onOpenMeanings?: (unit: KnowledgeUnitDto) => void;
  onEdit?: (unit: KnowledgeUnitDto) => void;
  onDelete?: (unit: KnowledgeUnitDto) => void;
}

function KnowledgeUnitDetailModal({
  unit,
  proficiencyLevels,
  isOpen,
  onClose,
  onOpenMeanings,
  onEdit,
  onDelete,
}: UnitDetailModalProps) {
  const [showRawJson, setShowRawJson] = useState<boolean>(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Meanings preview state
  const [meanings, setMeanings] = useState<KnowledgeMeaningDto[]>([]);
  const [isLoadingMeanings, setIsLoadingMeanings] = useState<boolean>(true);

  useEffect(() => {
    let isMounted = true;
    setIsLoadingMeanings(true);
    knowledgeMeaningApi
      .getKnowledgeMeanings({ knowledgeUnitId: unit.id })
      .then((data) => {
        if (isMounted) {
          setMeanings(Array.isArray(data) ? [...data].sort((a, b) => a.sortOrder - b.sortOrder) : []);
        }
      })
      .catch((err) => {
        console.error("Lỗi khi tải meanings trong detail modal:", err);
      })
      .finally(() => {
        if (isMounted) setIsLoadingMeanings(false);
      });

    return () => {
      isMounted = false;
    };
  }, [unit.id]);

  if (!isOpen) return null;

  const copyText = (text: string, key: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    }
  };

  const prof =
    unit.proficiencyLevel ||
    proficiencyLevels.find((p) => p.id === unit.proficiencyLevelId);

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
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Chi tiết Đơn vị Tri thức
              </h3>
              <p className="text-[11px] font-mono text-[#5B8267]">
                Mã: {unit.id.slice(0, 16)}...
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
        <div className="p-5 space-y-4 overflow-y-auto text-xs">
          {/* Main Expression Box */}
          <div className="p-4 rounded-xl bg-gradient-to-br from-slate-50 to-slate-100/70 dark:from-[#0e161e] dark:to-[#131c24] border border-slate-200/80 dark:border-slate-800 space-y-2">
            <div className="text-xs font-mono text-[#5B8267] dark:text-[#88be96]">
              {unit.reading || "—"}
            </div>
            <div className="text-2xl font-bold text-slate-900 dark:text-white tracking-wide">
              {unit.expression || "(Không có biểu thức)"}
            </div>
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="font-mono text-[10px] font-semibold px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-500/20">
                {unit.knowledgeType}
              </span>
              {prof && (
                <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                  {prof.code || prof.name}
                </span>
              )}
              <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                Nguồn: {unit.sourceType}
              </span>
              {unit.isActive ? (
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
          </div>

          {/* Meanings Preview Box (GET /api/knowledge-meanings) */}
          <div className="p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0e161e] space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200">
                <Languages className="w-4 h-4 text-[#5B8267]" />
                <span>Các tầng ý nghĩa (Meanings)</span>
                <span className="font-mono text-[10px] px-1.5 py-0.2 rounded-full bg-[#5B8267]/15 text-[#5B8267] font-bold">
                  {meanings.length}
                </span>
              </div>

              {onOpenMeanings && (
                <button
                  type="button"
                  onClick={() => onOpenMeanings(unit)}
                  className="text-[11px] font-semibold text-[#5B8267] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>Mở trang quản lý</span>
                  <ArrowLeft className="w-3 h-3 rotate-180" />
                </button>
              )}
            </div>

            {isLoadingMeanings ? (
              <div className="py-4 flex items-center justify-center gap-2 text-slate-400 text-xs">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#5B8267]" />
                <span>Đang tải ý nghĩa ...</span>
              </div>
            ) : meanings.length === 0 ? (
              <div className="py-3 text-center text-slate-400 text-[11px]">
                Chưa có tầng ý nghĩa nào được định nghĩa cho từ vựng này.
              </div>
            ) : (
              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                {meanings.map((m) => (
                  <div
                    key={m.id}
                    className="p-2.5 rounded-lg border border-slate-200/70 dark:border-slate-800 bg-white dark:bg-[#151f28] space-y-1"
                  >
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-mono font-bold text-[#5B8267]">
                        #{m.sortOrder}
                      </span>
                      {m.japaneseMeaning && (
                        <span className="text-amber-700 dark:text-amber-300 font-sans truncate max-w-[200px]" title={m.japaneseMeaning}>
                          {m.japaneseMeaning}
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                      {m.meaning || "(Không có nội dung ý nghĩa)"}
                    </div>
                    {m.description && (
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {m.description}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Metadata Grid */}
          <div className="p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0e161e] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-slate-400 font-medium">Mã từ vựng:</span>
              <button
                type="button"
                onClick={() => copyText(unit.id, "unitId")}
                className="font-mono text-[10px] text-slate-600 dark:text-slate-300 hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <span>{unit.id}</span>
                {copiedKey === "unitId" ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
              </button>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400 font-medium">Mã bộ sưu tập:</span>
              <span className="font-mono text-[10px] text-slate-500 select-all">{unit.knowledgeCollectionId}</span>
            </div>
            {unit.audioKey && (
              <div className="flex items-center justify-between">
                <span className="text-slate-400 font-medium">Khóa âm thanh:</span>
                <span className="font-mono text-[11px] text-blue-600 dark:text-blue-400">{unit.audioKey}</span>
              </div>
            )}
            <div className="flex items-center justify-between">
              <span className="text-slate-400 font-medium">Ngày tạo:</span>
              <span className="text-slate-600 dark:text-slate-300">{new Date(unit.createdAt).toLocaleString("vi-VN")}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400 font-medium">Cập nhật lần cuối:</span>
              <span className="text-slate-600 dark:text-slate-300">{new Date(unit.updatedAt).toLocaleString("vi-VN")}</span>
            </div>
          </div>

          {/* Raw JSON Toggle */}
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setShowRawJson(!showRawJson)}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
            >
              <Info className="w-3.5 h-3.5 text-blue-500" />
              <span>{showRawJson ? "Ẩn dữ liệu JSON" : "Xem dữ liệu chi tiết dạng JSON"}</span>
            </button>

            {showRawJson && (
              <div className="relative p-3 rounded-xl bg-slate-900 text-slate-100 font-mono text-[11px] overflow-x-auto border border-slate-800">
                <button
                  type="button"
                  onClick={() => copyText(JSON.stringify(unit, null, 2), "json")}
                  className="absolute top-2 right-2 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] inline-flex items-center gap-1 cursor-pointer"
                >
                  {copiedKey === "json" ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedKey === "json" ? "Đã chép" : "Sao chép JSON"}</span>
                </button>
                <pre className="pr-16 leading-relaxed">{JSON.stringify(unit, null, 2)}</pre>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-[#111922] flex items-center justify-between">
          <div>
            {onDelete && (
              <button
                type="button"
                onClick={() => onDelete(unit)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-rose-200 dark:border-rose-900/50 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 dark:text-rose-400 text-xs font-semibold transition-colors cursor-pointer"
                title="Xóa đơn vị tri thức"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Xóa</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
            >
              Đóng
            </button>
            {onEdit && (
              <button
                type="button"
                onClick={() => onEdit(unit)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5B8267] hover:bg-[#4d6f57] text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Chỉnh sửa</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Subcomponent: Edit Knowledge Unit Modal (PUT /api/knowledge-units/{id})
// ─────────────────────────────────────────────────────────────

interface EditUnitModalProps {
  unit: KnowledgeUnitDto;
  collection: KnowledgeUnitCollectionContext;
  proficiencyLevels: ProficiencyLevelResponse[];
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (message?: string) => void;
}

function EditKnowledgeUnitModal({
  unit,
  collection,
  proficiencyLevels,
  isOpen,
  onClose,
  onSuccess,
}: EditUnitModalProps) {
  const [expression, setExpression] = useState<string>(unit.expression || "");
  const [reading, setReading] = useState<string>(unit.reading || "");
  const [knowledgeType, setKnowledgeType] = useState<KnowledgeUnitType>(unit.knowledgeType || "Word");
  const [proficiencyLevelId, setProficiencyLevelId] = useState<string>(
    unit.proficiencyLevelId || (proficiencyLevels[0]?.id ?? "")
  );
  const [audioKey, setAudioKey] = useState<string>(unit.audioKey || "");
  const [isActive, setIsActive] = useState<boolean>(unit.isActive);

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!expression.trim()) {
      setErrorBanner("Biểu thức (Expression) là bắt buộc.");
      return;
    }
    if (!proficiencyLevelId) {
      setErrorBanner("Vui lòng chọn trình độ (Proficiency Level).");
      return;
    }

    try {
      setIsSubmitting(true);
      setErrorBanner(null);

      const payload: UpdateKnowledgeUnitRequestDto = {
        knowledgeCollectionId: collection.id,
        proficiencyLevelId,
        knowledgeType,
        expression: expression.trim() || null,
        reading: reading.trim() || null,
        isActive,
        audioKey: audioKey.trim() || null,
      };

      await knowledgeUnitApi.updateKnowledgeUnit(unit.id, payload);
      onSuccess(`Đã cập nhật từ vựng "${expression.trim()}" thành công!`);
    } catch (err: any) {
      console.error("Lỗi khi cập nhật Knowledge Unit (PUT):", err);
      const res = err.response?.data;
      let msg = "Không thể cập nhật từ vựng. Vui lòng kiểm tra lại.";
      if (res?.title) msg = res.title;
      if (res?.detail) msg += ` - ${res.detail}`;
      if (res?.errors) {
        const errorDetails = Object.entries(res.errors)
          .map(([k, v]: [string, any]) => `${k}: ${Array.isArray(v) ? v.join(", ") : v}`)
          .join(" | ");
        msg += ` (${errorDetails})`;
      }
      setErrorBanner(msg);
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
            <div className="w-8 h-8 rounded-xl bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Pencil className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Chỉnh sửa Đơn vị Tri thức (Knowledge Unit)
              </h3>
              <p className="text-[11px] text-blue-600 dark:text-blue-400">
                Cập nhật thông tin từ vựng và ngữ pháp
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
        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto text-xs">
          {errorBanner && (
            <div className="p-3 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/90 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200 flex items-start gap-2 animate-in fade-in">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div className="text-xs leading-relaxed">{errorBanner}</div>
            </div>
          )}

          {/* Collection context (readonly) */}
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0e161e] border border-slate-200/80 dark:border-slate-800 space-y-1">
            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-[#5B8267]" />
              <span>Bộ sưu tập chứa:</span>
            </div>
            <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
              {collection.name}
            </div>
            <div className="font-mono text-[10px] text-slate-400">
              Mã: {collection.id}
            </div>
          </div>

          {/* Expression */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-700 dark:text-slate-300 block">
              Biểu thức từ vựng / ngữ pháp (Expression) <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="VD: 開発, 食べる, ~に対して..."
              value={expression}
              onChange={(e) => setExpression(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#5B8267] focus:ring-1 focus:ring-[#5B8267]"
            />
          </div>

          {/* Reading */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-700 dark:text-slate-300 block">
              Cách đọc Hiragana / Katakana (Reading)
            </label>
            <input
              type="text"
              placeholder="VD: かいはつ, たべる..."
              value={reading}
              onChange={(e) => setReading(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-xs font-mono text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#5B8267] focus:ring-1 focus:ring-[#5B8267]"
            />
          </div>

          {/* Grid row: Type & Proficiency Level */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="font-semibold text-slate-700 dark:text-slate-300 block">
                Phân loại (Knowledge Type) <span className="text-rose-500">*</span>
              </label>
              <select
                value={knowledgeType}
                onChange={(e) => setKnowledgeType(e.target.value as KnowledgeUnitType)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267] focus:ring-1 focus:ring-[#5B8267] cursor-pointer"
              >
                <option value="Word">Từ vựng (Word)</option>
                <option value="Collocation">Cụm từ (Collocation)</option>
                <option value="Grammar">Ngữ pháp (Grammar)</option>
                <option value="Terminology">Thuật ngữ (Terminology)</option>
                <option value="ProperNoun">Danh từ riêng (ProperNoun)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-slate-700 dark:text-slate-300 block">
                Trình độ (Proficiency Level) <span className="text-rose-500">*</span>
              </label>
              <select
                value={proficiencyLevelId}
                onChange={(e) => setProficiencyLevelId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267] focus:ring-1 focus:ring-[#5B8267] cursor-pointer"
              >
                {proficiencyLevels.map((lvl) => (
                  <option key={lvl.id} value={lvl.id}>
                    {lvl.code || lvl.name} {lvl.name && lvl.code ? `(${lvl.name})` : ""}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Audio Key */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-700 dark:text-slate-300 block">
              Audio Key (Khóa file phát âm)
            </label>
            <input
              type="text"
              placeholder="VD: audio/vocab/kaihatsu.mp3 (tùy chọn)"
              value={audioKey}
              onChange={(e) => setAudioKey(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e161e] font-mono text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#5B8267] focus:ring-1 focus:ring-[#5B8267]"
            />
          </div>

          {/* Active Switch */}
          <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-[#0e161e]">
            <div>
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 block">
                Trạng thái hoạt động (isActive)
              </span>
              <span className="text-[11px] text-slate-400">
                Cho phép hiển thị và học từ vựng này.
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
              disabled={isSubmitting || !expression.trim()}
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
// Subcomponent: Delete Knowledge Unit Modal (DELETE /api/knowledge-units/{id})
// ─────────────────────────────────────────────────────────────

interface DeleteUnitModalProps {
  unit: KnowledgeUnitDto;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (message?: string) => void;
}

function DeleteKnowledgeUnitModal({
  unit,
  isOpen,
  onClose,
  onSuccess,
}: DeleteUnitModalProps) {
  const [isDeleting, setIsDeleting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleDelete = async () => {
    try {
      setIsDeleting(true);
      setErrorMessage(null);
      await knowledgeUnitApi.deleteKnowledgeUnit(unit.id);
      onSuccess(`Đã xóa đơn vị tri thức "${unit.expression || unit.id}" thành công!`);
    } catch (err: any) {
      console.error("Lỗi khi xóa Knowledge Unit:", err);
      const res = err.response?.data;
      let msg = "Không thể xóa đơn vị tri thức này. Vui lòng thử lại.";
      if (res?.title) msg = res.title;
      if (res?.detail) msg += ` - ${res.detail}`;
      setErrorMessage(msg);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        className="w-full max-w-md rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-white dark:bg-[#151f28] shadow-2xl overflow-hidden p-5 space-y-4 animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0 border border-rose-200/50 dark:border-rose-800/40">
            <Trash2 className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Xác nhận xóa đơn vị tri thức
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Hành động này sẽ xóa vĩnh viễn đơn vị tri thức sau khỏi bộ sưu tập:
            </p>
          </div>
        </div>

        {/* Target item preview */}
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0e161e] border border-slate-200/80 dark:border-slate-800 space-y-1 text-xs">
          <div className="font-mono text-[11px] text-[#5B8267]">
            {unit.reading || "—"}
          </div>
          <div className="font-bold text-base text-slate-900 dark:text-white">
            {unit.expression || "(Không có biểu thức)"}
          </div>
          <div className="font-mono text-[10px] text-slate-400">
            Mã: {unit.id}
          </div>
        </div>

        {errorMessage && (
          <div className="p-3 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/90 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div>{errorMessage}</div>
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-1">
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
