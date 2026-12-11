"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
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
import { showTopToast } from "@/lib/toast-helper";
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
  { value: "all", label: "Tất cả phân loại" },
  { value: "Word", label: "Từ vựng" },
  { value: "Collocation", label: "Cụm từ" },
  { value: "Grammar", label: "Mẫu ngữ pháp" },
  { value: "Terminology", label: "Thuật ngữ" },
  { value: "ProperNoun", label: "Danh từ riêng" },
];

/**
 * Chuyển đổi tên trình độ / mã cấp độ thành chuẩn JLPT Level: N5, N4, N3, N2, N1
 */
export function formatToJlptLevel(
  raw?: string | ProficiencyLevelResponse | null,
  levels?: ProficiencyLevelResponse[]
): string | null {
  if (!raw) return null;

  let text = "";
  if (typeof raw === "object") {
    // Ưu tiên kiểm tra code trước (thường lưu "N5", "N4", "N3", "N2", "N1")
    if (raw.code && /^n[1-5]$/i.test(raw.code.trim())) {
      return raw.code.trim().toUpperCase();
    }
    text = raw.code || raw.name || raw.japaneseName || "";
  } else if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (/^n[1-5]$/i.test(trimmed)) {
      return trimmed.toUpperCase();
    }
    // Nếu là UUID, tìm trong danh sách levels lấy từ API
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(trimmed);
    if (isUuid && levels && levels.length > 0) {
      const found = levels.find((l) => l.id?.toLowerCase() === trimmed.toLowerCase());
      if (found) {
        if (found.code && /^n[1-5]$/i.test(found.code.trim())) {
          return found.code.trim().toUpperCase();
        }
        text = found.code || found.name || "";
      } else {
        return null;
      }
    } else {
      text = trimmed;
    }
  }

  if (!text) return null;

  const normalized = text.trim().toLowerCase();

  // 1. Kiểm tra chính xác hoặc chứa n1..n5
  const match = normalized.match(/\b(n[1-5])\b/) || normalized.match(/^(n[1-5])$/);
  if (match) {
    return match[1].toUpperCase();
  }
  if (normalized.includes("n1")) return "N1";
  if (normalized.includes("n2")) return "N2";
  if (normalized.includes("n3")) return "N3";
  if (normalized.includes("n4")) return "N4";
  if (normalized.includes("n5")) return "N5";

  // 2. Ánh xạ các thuật ngữ tiếng Việt sang chuẩn JLPT
  // Sơ trung cấp / Tiền trung cấp -> N4
  if (
    normalized.includes("sơ trung") ||
    normalized.includes("so trung") ||
    normalized.includes("tiền trung") ||
    normalized.includes("tien trung") ||
    normalized === "a2"
  ) {
    return "N4";
  }

  // Trung cao cấp -> N2
  if (
    normalized.includes("trung cao") ||
    normalized.includes("trung-cao") ||
    normalized === "b2"
  ) {
    return "N2";
  }

  // Sơ cấp / Cơ bản -> N5
  if (
    normalized.includes("sơ cấp") ||
    normalized.includes("so cap") ||
    normalized.includes("cơ bản") ||
    normalized === "a1"
  ) {
    return "N5";
  }

  // Trung cấp -> N3
  if (
    normalized.includes("trung cấp") ||
    normalized.includes("trung cap") ||
    normalized === "b1"
  ) {
    return "N3";
  }

  // Cao cấp / Thượng cấp -> N1
  if (
    normalized.includes("cao cấp") ||
    normalized.includes("cao cap") ||
    normalized.includes("thượng cấp") ||
    normalized === "c1" ||
    normalized === "c2"
  ) {
    return "N1";
  }

  return text.length <= 4 ? text.toUpperCase() : text;
}

export function getJlptBadgeClass(level: string | null): string {
  switch (level?.toUpperCase()) {
    case "N5":
      return "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-500/30";
    case "N4":
      return "bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 border-teal-500/30";
    case "N3":
      return "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-500/30";
    case "N2":
      return "bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border-indigo-500/30";
    case "N1":
      return "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-500/30";
    default:
      return "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-500/30";
  }
}

export function KnowledgeUnitView({ collection, onBack }: KnowledgeUnitViewProps) {
  // Data state from API (NO MOCK DATA)
  const [data, setData] = useState<KnowledgeUnitDtoPaginatedList | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Meanings state mapping for dedicated column & search
  const [meaningsMap, setMeaningsMap] = useState<Record<string, KnowledgeMeaningDto[]>>({});
  const [loadingMeanings, setLoadingMeanings] = useState<boolean>(false);

  // Proficiency levels mapping
  const [proficiencyLevels, setProficiencyLevels] = useState<ProficiencyLevelResponse[]>([]);

  // Modals & Notifications
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [selectedUnit, setSelectedUnit] = useState<KnowledgeUnitDto | null>(null);
  const [editingUnit, setEditingUnit] = useState<KnowledgeUnitDto | null>(null);
  const [deletingUnit, setDeletingUnit] = useState<KnowledgeUnitDto | null>(null);
  const [activeUnitForMeanings, setActiveUnitForMeanings] = useState<KnowledgeUnitDto | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Query parameters according to Swagger specification
  const [pageNumber, setPageNumber] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState<string>("");
  const [active, setActive] = useState<string>(""); // "" = all, "true", "false"
  const [type, setType] = useState<string>("all");

  // UI state: mặc định dạng Bảng để làm nổi dữ liệu
  const [viewMode, setViewMode] = useState<"grid" | "table">("table");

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

  // Helper to map proficiencyLevelId or direct proficiencyLevel object to JLPT Level (N5, N4, N3, N2, N1)
  const getProficiencyLabel = (
    profId?: string | null,
    profDto?: ProficiencyLevelResponse | null
  ): string | null => {
    return (
      formatToJlptLevel(profDto, proficiencyLevels) ||
      (profId ? formatToJlptLevel(profId, proficiencyLevels) : null) ||
      (profDto?.code || profDto?.name || null)
    );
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

  // Tải tầng ý nghĩa (meanings) cho các từ trong trang hiện tại để hiển thị cột riêng và hỗ trợ tìm kiếm
  useEffect(() => {
    if (!items || items.length === 0) return;
    let isMounted = true;
    setLoadingMeanings(true);

    Promise.allSettled(
      items.map((item) =>
        knowledgeMeaningApi.getKnowledgeMeanings({ knowledgeUnitId: item.id })
      )
    )
      .then((results) => {
        if (!isMounted) return;
        const newMap: Record<string, KnowledgeMeaningDto[]> = {};
        results.forEach((res, idx) => {
          if (res.status === "fulfilled" && Array.isArray(res.value)) {
            newMap[items[idx].id] = res.value;
          }
        });
        setMeaningsMap((prev) => ({ ...prev, ...newMap }));
      })
      .catch((err) => {
        console.warn("[KnowledgeUnitView] Lỗi tải ý nghĩa cho units:", err);
      })
      .finally(() => {
        if (isMounted) setLoadingMeanings(false);
      });

    return () => {
      isMounted = false;
    };
  }, [items]);

  // Bộ lọc ô tìm kiếm: tìm cả từ vựng, cách đọc và ý nghĩa
  const filteredItems = useMemo(() => {
    if (!searchTerm.trim()) return items;
    const term = searchTerm.trim().toLowerCase();
    return items.filter((item) => {
      const matchExpr = item.expression?.toLowerCase().includes(term);
      const matchReading = item.reading?.toLowerCase().includes(term);
      const meanings = meaningsMap[item.id] || [];
      const matchMeaning = meanings.some((m) =>
        m.meaning?.toLowerCase().includes(term) ||
        m.japaneseMeaning?.toLowerCase().includes(term) ||
        m.description?.toLowerCase().includes(term)
      );
      return matchExpr || matchReading || matchMeaning;
    });
  }, [items, searchTerm, meaningsMap]);

  // Drill-down into KnowledgeMeanings (1 KnowledgeUnit -> Many KnowledgeMeanings)
  if (activeUnitForMeanings) {
    return (
      <KnowledgeMeaningView
        unit={activeUnitForMeanings}
        collection={collection}
        onBack={() => {
          setActiveUnitForMeanings(null);
          fetchUnits();
        }}
      />
    );
  }

  return (
    <div className="space-y-4 animate-in fade-in duration-200">
      {/* ── 1. Gộp ba header thành một: Breadcrumb, tiêu đề và một dòng meta ── */}
      <div className="space-y-2.5 pb-3 border-b border-slate-200/80 dark:border-slate-800">
        {/* Breadcrumb: Chỉ còn breadcrumb, không còn nút mũi tên quay lại và không có mô tả hướng dẫn */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
          <Link
            href="/curator/videos"
            className="hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-colors"
          >
            Curator
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <button
            type="button"
            onClick={onBack}
            className="hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-colors cursor-pointer font-medium"
          >
            Kho tri thức
          </button>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="font-semibold text-slate-900 dark:text-slate-200 truncate max-w-[240px] sm:max-w-md">
            {collection.name}
          </span>
        </nav>

        {/* Tiêu đề & Hành động */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                {collection.name}
              </h1>
              {collection.code && (
                <span className="text-xs font-mono font-medium px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                  {collection.code}
                </span>
              )}
            </div>
            {/* Một dòng meta */}
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-2 flex-wrap">
              <span>{totalCount} mục từ</span>
              <span>•</span>
              <span>
                {collection.type === "Terminology"
                  ? "Thuật ngữ"
                  : collection.type === "Word"
                  ? "Từ vựng"
                  : collection.type === "Grammar"
                  ? "Ngữ pháp"
                  : collection.type === "Collocation"
                  ? "Cụm từ"
                  : collection.type || "Tri thức"}
              </span>
              {collection.categoryName && (
                <>
                  <span>•</span>
                  <span>{collection.categoryName}</span>
                </>
              )}
              <span>•</span>
              <span>Cập nhật gần đây</span>
            </p>
          </div>

          {/* Action buttons */}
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
            </div>
          </div>
        </div>
      </div>

      {/* ── 2. Bộ lọc gọn: Một hàng duy nhất, tìm cả từ, cách đọc và nghĩa; Tiếng Việt nhất quán ── */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
        {/* Tìm kiếm */}
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Tìm theo từ vựng, cách đọc hoặc ý nghĩa..."
            className="w-full pl-9 pr-8 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] text-xs font-medium text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#5B8267] shadow-2xs h-9"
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

        {/* Phân loại: Bỏ chữ (Types), tiếng Việt chuẩn */}
        <div className="w-full sm:w-44 shrink-0">
          <select
            value={type}
            onChange={(e) => {
              setType(e.target.value);
              setPageNumber(1);
            }}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267] cursor-pointer shadow-2xs h-9"
          >
            {TYPE_FILTER_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* Trạng thái: Bỏ chữ (Active), tiếng Việt chuẩn */}
        <div className="w-full sm:w-36 shrink-0">
          <select
            value={active}
            onChange={(e) => {
              setActive(e.target.value);
              setPageNumber(1);
            }}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267] cursor-pointer shadow-2xs h-9"
          >
            <option value="">Tất cả trạng thái</option>
            <option value="true">Đang hoạt động</option>
            <option value="false">Tạm ẩn</option>
          </select>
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
            Đang tải danh sách đơn vị tri thức...
          </span>
        </div>
      )}

      {/* ── 5. Empty State ── */}
      {!isLoading && !errorMessage && filteredItems.length === 0 && (
        <div className="py-16 text-center rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 bg-white/50 dark:bg-[#151f28]/40 p-8 space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#5B8267]/10 text-[#5B8267] flex items-center justify-center mx-auto">
            <BookOpen className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            {searchTerm ? "Không tìm thấy kết quả phù hợp" : "Chưa có đơn vị tri thức nào"}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            {searchTerm
              ? `Không có mục nào khớp với từ khóa "${searchTerm}". Bạn hãy thử tìm với từ khóa khác.`
              : "Bộ sưu tập này hiện chưa có mục từ nào. Bạn có thể bắt đầu thêm từ vựng mới đầu tiên bằng nút bên dưới."}
          </p>
          {!searchTerm && (
            <button
              type="button"
              onClick={() => setIsCreateModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5B8267] hover:bg-[#4d6f57] text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Thêm từ vựng đầu tiên</span>
            </button>
          )}
        </div>
      )}

      {/* ── 6. Data Display: Grid View ── */}
      {!isLoading && viewMode === "grid" && filteredItems.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filteredItems.map((item) => {
            const isCopied = copiedId === item.id;
            const profLabel = getProficiencyLabel(
              item.proficiencyLevelId,
              item.proficiencyLevel
            );
            const itemMeanings = meaningsMap[item.id] || [];
            const primaryMeaning = itemMeanings[0]?.meaning;

            return (
              <div
                key={item.id}
                onClick={() => setSelectedUnit(item)}
                className="group p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#151f28] hover:border-[#5B8267]/50 dark:hover:border-[#5B8267]/50 shadow-xs hover:shadow-md transition-all flex flex-col justify-between gap-3 cursor-pointer"
              >
                <div className="space-y-2.5">
                  {/* Top Bar: Chỉ hiển thị khi khác thường hoặc có Trình độ */}
                  <div className="flex items-center justify-between gap-2 min-h-[22px]">
                    <div className="flex items-center gap-1.5">
                      {profLabel && (
                        <span className={cn("font-mono text-[10px] font-bold px-2 py-0.5 rounded border", getJlptBadgeClass(profLabel))}>
                          {profLabel}
                        </span>
                      )}
                      {item.sourceType === "OovDetected" && (
                        <span className="font-mono text-[10px] font-semibold px-2 py-0.5 rounded bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                          Chưa xác nhận
                        </span>
                      )}
                    </div>

                    {!item.isActive && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700 shrink-0">
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                        Tạm ẩn
                      </span>
                    )}
                  </div>

                  {/* Japanese Expression, Reading & Meaning */}
                  <div className="space-y-1">
                    <div className="text-[13px] font-mono text-slate-500 dark:text-slate-400 min-h-[16px]">
                      {item.reading || "—"}
                    </div>
                    <div className="text-[16px] font-bold text-slate-900 dark:text-white tracking-wide">
                      {item.expression || "(Không có biểu thức)"}
                    </div>
                    {/* Cột ý nghĩa */}
                    <div className="text-xs text-slate-600 dark:text-slate-300 pt-1 line-clamp-2 min-h-[32px]">
                      {primaryMeaning || (loadingMeanings ? "Đang tải ý nghĩa..." : "—")}
                    </div>
                  </div>
                </div>

                {/* Footer Bar: Actions only show on hover */}
                <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
                  <span className="font-mono text-[10px]">
                    ID: {item.id.slice(0, 8)}...
                  </span>

                  <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveUnitForMeanings(item);
                      }}
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-[#5B8267]/50 hover:bg-[#5B8267]/10 text-slate-600 dark:text-slate-300 hover:text-[#5B8267] dark:hover:text-[#88be96] transition-colors"
                      title="Quản lý tầng ý nghĩa & dịch"
                    >
                      <Languages className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingUnit(item);
                      }}
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                      title="Chỉnh sửa từ vựng"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeletingUnit(item);
                      }}
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors"
                      title="Xóa từ vựng"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCopyId(item.id);
                      }}
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 transition-colors"
                      title="Sao chép ID"
                    >
                      {isCopied ? (
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── 7. Data Display: Table View (Nổi bật dữ liệu chính, gom hành động, cột ý nghĩa riêng) ── */}
      {!isLoading && viewMode === "table" && filteredItems.length > 0 && (
        <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#151f28] overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-[#0e161e] border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="py-3 px-4 w-[24%] min-w-[180px]">Từ vựng</th>
                  <th className="py-3 px-4 w-[18%] min-w-[130px]">Cách đọc</th>
                  <th className="py-3 px-4 min-w-[240px]">Ý nghĩa</th>
                  <th className="py-3 px-4 w-28 text-center">Trình độ</th>
                  <th className="py-3 px-4 w-28 text-right pr-4">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-sans">
                {filteredItems.map((item) => {
                  const isCopied = copiedId === item.id;
                  const profLabel = getProficiencyLabel(
                    item.proficiencyLevelId,
                    item.proficiencyLevel
                  );
                  const itemMeanings = meaningsMap[item.id] || [];
                  const primaryMeaning =
                    itemMeanings[0]?.meaning ||
                    itemMeanings[0]?.japaneseMeaning ||
                    itemMeanings[0]?.description;

                  return (
                    <tr
                      key={item.id}
                      onClick={() => setSelectedUnit(item)}
                      className="group hover:bg-slate-50/80 dark:hover:bg-[#1a2530] transition-colors cursor-pointer border-b border-slate-100 dark:border-slate-800/60"
                    >
                      {/* Cột 1: Từ vựng (đậm 15-16px, chỉ hiện dấu hiệu khi khác thường) */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-[15px] sm:text-base text-slate-900 dark:text-white">
                            {item.expression || "(Không có biểu thức)"}
                          </span>

                          {/* Dấu hiệu khác thường: Tạm ẩn */}
                          {!item.isActive && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                              <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                              Tạm ẩn
                            </span>
                          )}

                          {/* Dấu hiệu khác thường: Chưa xác nhận / OOV */}
                          {item.sourceType === "OovDetected" && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border border-amber-500/30">
                              Chưa xác nhận
                            </span>
                          )}

                          {item.audioKey && (
                            <span className="p-1 rounded bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400" title={`Audio: ${item.audioKey}`}>
                              <Volume2 className="w-3 h-3" />
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Cột 2: Cách đọc (xám 13px font-mono) */}
                      <td className="py-3.5 px-4 font-mono text-[13px] text-slate-500 dark:text-slate-400">
                        {item.reading || "—"}
                      </td>

                      {/* Cột 3: Ý nghĩa (cột riêng) */}
                      <td className="py-3.5 px-4 text-xs text-slate-700 dark:text-slate-300">
                        {primaryMeaning ? (
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="line-clamp-1">{primaryMeaning}</span>
                            {itemMeanings.length > 1 && (
                              <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-slate-500">
                                +{itemMeanings.length - 1}
                              </span>
                            )}
                          </div>
                        ) : loadingMeanings ? (
                          <span className="text-slate-400 animate-pulse text-[11px]">Đang tải...</span>
                        ) : (
                          <span className="text-slate-400 italic text-[11px]">Chưa có ý nghĩa</span>
                        )}
                      </td>

                      {/* Cột 4: Trình độ */}
                      <td className="py-3.5 px-4 text-center">
                        {profLabel ? (
                          <span className={cn("font-mono text-[10px] font-bold px-2 py-0.5 rounded border", getJlptBadgeClass(profLabel))}>
                            {profLabel}
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-400 font-mono">—</span>
                        )}
                      </td>

                      {/* Cột 5: Gom hành động (chỉ hiện khi hover hoặc focus) */}
                      <td className="py-3.5 px-4 text-right pr-4">
                        <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveUnitForMeanings(item);
                            }}
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-[#5B8267]/50 hover:bg-[#5B8267]/10 text-slate-600 dark:text-slate-300 hover:text-[#5B8267] dark:hover:text-[#88be96] transition-colors cursor-pointer"
                            title="Quản lý tầng ý nghĩa & dịch"
                          >
                            <Languages className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingUnit(item);
                            }}
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
                            title="Chỉnh sửa từ vựng"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeletingUnit(item);
                            }}
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
                            title="Xóa từ vựng"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCopyId(item.id);
                            }}
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-mono text-[10px] text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 transition-colors cursor-pointer"
                            title="Sao chép ID"
                          >
                            {isCopied ? (
                              <Check className="w-3.5 h-3.5 text-emerald-500" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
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

      {/* ── 10. Modal Create Knowledge Unit ── */}
      {isCreateModalOpen && (
        <CreateKnowledgeUnitModal
          collection={collection}
          proficiencyLevels={proficiencyLevels}
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          onSuccess={(msg) => {
            setIsCreateModalOpen(false);
            showTopToast(msg || "Tạo từ vựng thành công!", "success");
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
            showTopToast(msg || "Cập nhật từ vựng thành công!", "success");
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
            showTopToast(msg || "Xóa từ vựng thành công!", "success");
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
  const [isActive, setIsActive] = useState<boolean>(false);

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
      if (resData?.errorCode === "KNOWLEDGE_UNIT.CANNOT_ACTIVATE_WITHOUT_QUESTIONS") {
        setErrorText(
          "Từ vựng mới tạo chưa có tầng ý nghĩa và câu hỏi nên không thể kích hoạt ngay. Hệ thống sẽ tạo ở trạng thái Chưa kích hoạt."
        );
      } else if (resData?.errors && typeof resData.errors === "object") {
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
    <div className="fixed inset-0 !m-0 z-[70] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-200">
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
                Thêm Đơn vị Tri thức mới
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
              Biểu thức tiếng Nhật <span className="text-rose-500">*</span>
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
              Cách đọc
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
                Loại tri thức
              </label>
              <select
                value={knowledgeType}
                onChange={(e) => setKnowledgeType(e.target.value as KnowledgeUnitType)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267] cursor-pointer"
              >
                <option value="Word">Từ vựng</option>
                <option value="Collocation">Cụm từ</option>
                <option value="Grammar">Ngữ pháp</option>
                <option value="Terminology">Thuật ngữ</option>
                <option value="ProperNoun">Danh từ riêng</option>
              </select>
            </div>

            {/* Proficiency Level */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Cấp độ năng lực <span className="text-rose-500">*</span>
              </label>
              <select
                value={proficiencyLevelId}
                onChange={(e) => setProficiencyLevelId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267] cursor-pointer"
              >
                {proficiencyLevels.map((lvl) => {
                  const jlpt = formatToJlptLevel(lvl, proficiencyLevels);
                  const display = jlpt || lvl.code || lvl.name || lvl.id.slice(0, 8);
                  return (
                    <option key={lvl.id} value={lvl.id}>
                      {display}
                    </option>
                  );
                })}
              </select>
            </div>
          </div>

          {/* Audio Key */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Audio Key
            </label>
            <input
              type="text"
              placeholder="VD: audio/vocab/kaihatsu.mp3"
              value={audioKey}
              onChange={(e) => setAudioKey(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e161e] font-mono text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#5B8267] focus:ring-1 focus:ring-[#5B8267]"
            />
          </div>

          {/* Active Switch (always starts Inactive until question-backed) */}
          <div className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-[#0e161e] opacity-80">
            <div>
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 block">
                Trạng thái khởi tạo (Mặc định chưa kích hoạt)
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Từ vựng mới tạo luôn ở trạng thái Tạm ẩn và sẽ tự động kích hoạt khi tất cả tầng ý nghĩa đều có ít nhất 1 câu hỏi Published & Active.
              </span>
            </div>
            <label
              className="relative inline-flex items-center cursor-not-allowed shrink-0"
              title="Từ vựng mới phải có câu hỏi trước khi được kích hoạt"
            >
              <input
                type="checkbox"
                checked={false}
                disabled
                onChange={() => setIsActive(false)}
                className="sr-only peer"
              />
              <div className="relative w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-slate-600 peer-checked:bg-[#5B8267]"></div>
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
          setMeanings(
            Array.isArray(data)
              ? [...data].sort((a, b) => a.sortOrder - b.sortOrder)
              : []
          );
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

  const prof =
    unit.proficiencyLevel ||
    proficiencyLevels.find((p) => p.id === unit.proficiencyLevelId);

  const typeLabel =
    unit.knowledgeType === "Terminology"
      ? "Thuật ngữ"
      : unit.knowledgeType === "Word"
      ? "Từ vựng"
      : unit.knowledgeType === "Grammar"
      ? "Ngữ pháp"
      : unit.knowledgeType === "Collocation"
      ? "Cụm từ"
      : unit.knowledgeType === "ProperNoun"
      ? "Danh từ riêng"
      : unit.knowledgeType;

  return (
    <div className="fixed inset-0 !m-0 z-[70] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div
        className="w-full max-w-md sm:max-w-lg rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#151f28] shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/60 dark:bg-[#111922]">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-[#5B8267]/15 text-[#5B8267] flex items-center justify-center">
              <BookOpen className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Chi tiết Đơn vị Tri thức
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body: Tinh gọn, loại bỏ các khối nền lồng nhau thừa khoảng trắng */}
        <div className="p-5 space-y-4 overflow-y-auto text-xs">
          {/* Main Expression Box */}
          <div className="p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-[#0e161e] space-y-2">
            {unit.reading && (
              <div className="text-xs font-mono font-medium text-[#5B8267] dark:text-[#88be96]">
                {unit.reading}
              </div>
            )}
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="text-2xl font-bold text-slate-900 dark:text-white tracking-wide">
                {unit.expression || "(Không có biểu thức)"}
              </div>
              {unit.audioKey && (
                <span
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 text-xs font-mono border border-blue-500/20"
                  title={`Audio Key: ${unit.audioKey}`}
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span className="truncate max-w-[120px]">{unit.audioKey}</span>
                </span>
              )}
            </div>

            {/* Badges: Gọn gàng, phân loại chuẩn tiếng Việt */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-500/20">
                {typeLabel}
              </span>
              {prof && (
                <span
                  className={cn(
                    "text-[11px] font-bold px-2 py-0.5 rounded-md border",
                    getJlptBadgeClass(formatToJlptLevel(prof, proficiencyLevels))
                  )}
                >
                  {formatToJlptLevel(prof, proficiencyLevels) || prof.code || prof.name}
                </span>
              )}
              <span className="text-[11px] px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                Nguồn: {unit.sourceType === "Defined" ? "Tự định nghĩa" : unit.sourceType === "OovDetected" ? "Phát hiện OOV" : unit.sourceType}
              </span>
              {!unit.isActive && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                  Tạm ngưng
                </span>
              )}
            </div>
          </div>

          {/* Meanings Section */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200 text-xs">
                <Languages className="w-3.5 h-3.5 text-[#5B8267]" />
                <span>Các tầng ý nghĩa</span>
                <span className="font-mono text-[10px] px-1.5 py-0.2 rounded-full bg-[#5B8267]/15 text-[#5B8267] font-bold">
                  {meanings.length}
                </span>
              </div>

              {onOpenMeanings && (
                <button
                  type="button"
                  onClick={() => onOpenMeanings(unit)}
                  className="text-xs font-semibold text-[#5B8267] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>Mở trang quản lý</span>
                  <ArrowLeft className="w-3 h-3 rotate-180" />
                </button>
              )}
            </div>

            {isLoadingMeanings ? (
              <div className="py-4 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 flex items-center justify-center gap-2 text-slate-400 text-xs">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#5B8267]" />
                <span>Đang tải ý nghĩa...</span>
              </div>
            ) : meanings.length === 0 ? (
              <div className="py-3 px-4 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-center text-slate-400 text-xs">
                Chưa có tầng ý nghĩa nào được định nghĩa cho từ này.
              </div>
            ) : (
              <div className="space-y-2 max-h-56 overflow-y-auto pr-0.5">
                {meanings.map((m) => (
                  <div
                    key={m.id}
                    className="p-3 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111922] shadow-2xs space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded bg-[#5B8267]/10 text-[#5B8267]">
                          #{m.sortOrder}
                        </span>
                        <span className="font-bold text-xs text-slate-900 dark:text-white">
                          {m.meaning || "(Chưa có nội dung ý nghĩa)"}
                        </span>
                      </div>
                      {m.japaneseMeaning && (
                        <span
                          className="text-[11px] text-amber-700 dark:text-amber-300 font-sans font-medium shrink-0"
                          title={m.japaneseMeaning}
                        >
                          {m.japaneseMeaning}
                        </span>
                      )}
                    </div>
                    {m.description && (
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 pl-6">
                        {m.description}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Dòng metadata súc tích, không tốn 1 box riêng to đùng */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400 flex-wrap gap-1">
            <span>
              Tạo: {new Date(unit.createdAt).toLocaleDateString("vi-VN")}{" "}
              {new Date(unit.createdAt).toLocaleTimeString("vi-VN", {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </span>
            <span>
              Cập nhật: {new Date(unit.updatedAt).toLocaleDateString("vi-VN")}{" "}
              {new Date(unit.updatedAt).toLocaleTimeString("vi-VN", {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </span>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-[#111922] flex items-center justify-between">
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
      if (res?.errorCode === "KNOWLEDGE_UNIT.CANNOT_ACTIVATE_WITHOUT_QUESTIONS") {
        setErrorBanner(
          "Không thể kích hoạt từ vựng vì còn tầng ý nghĩa đang hoạt động chưa có câu hỏi (Published & Active) trong Ngân hàng câu hỏi. Hãy thêm hoặc duyệt câu hỏi trước."
        );
        return;
      }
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
    <div className="fixed inset-0 !m-0 z-[70] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-200">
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
                Chỉnh sửa Đơn vị Tri thức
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
              Biểu thức từ vựng / ngữ pháp <span className="text-rose-500">*</span>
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
              Cách đọc Hiragana / Katakana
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
                Phân loại <span className="text-rose-500">*</span>
              </label>
              <select
                value={knowledgeType}
                onChange={(e) => setKnowledgeType(e.target.value as KnowledgeUnitType)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267] focus:ring-1 focus:ring-[#5B8267] cursor-pointer"
              >
                <option value="Word">Từ vựng</option>
                <option value="Collocation">Cụm từ</option>
                <option value="Grammar">Ngữ pháp</option>
                <option value="Terminology">Thuật ngữ</option>
                <option value="ProperNoun">Danh từ riêng</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-slate-700 dark:text-slate-300 block">
                Trình độ <span className="text-rose-500">*</span>
              </label>
              <select
                value={proficiencyLevelId}
                onChange={(e) => setProficiencyLevelId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267] focus:ring-1 focus:ring-[#5B8267] cursor-pointer"
              >
                {proficiencyLevels.map((lvl) => {
                  const jlpt = formatToJlptLevel(lvl, proficiencyLevels);
                  const display = jlpt || lvl.code || lvl.name || lvl.id.slice(0, 8);
                  return (
                    <option key={lvl.id} value={lvl.id}>
                      {display}
                    </option>
                  );
                })}
              </select>
            </div>
          </div>

          {/* Audio Key */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-700 dark:text-slate-300 block">
              Audio Key
            </label>
            <input
              type="text"
              placeholder="VD: audio/vocab/kaihatsu.mp3"
              value={audioKey}
              onChange={(e) => setAudioKey(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e161e] font-mono text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#5B8267] focus:ring-1 focus:ring-[#5B8267]"
            />
          </div>

          {/* Active Switch */}
          <div className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-[#0e161e]">
            <div>
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 block">
                Trạng thái hoạt động
              </span>
              <span className="text-[11px] text-slate-400">
                Cho phép hiển thị và học từ vựng này.
              </span>
            </div>
            <label className="relative inline-flex items-center cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="sr-only peer"
              />
              <div className="relative w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-slate-600 peer-checked:bg-[#5B8267]"></div>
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
  const [isDeactivating, setIsDeactivating] = useState<boolean>(false);
  const [isInUseConflict, setIsInUseConflict] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const isBusy = isDeleting || isDeactivating;

  const handleDelete = async () => {
    try {
      setIsDeleting(true);
      setErrorMessage(null);
      setIsInUseConflict(false);
      await knowledgeUnitApi.deleteKnowledgeUnit(unit.id);
      onSuccess(`Đã xóa đơn vị tri thức "${unit.expression || unit.id}" thành công!`);
    } catch (err: any) {
      console.error("Lỗi khi xóa Knowledge Unit:", err);
      const status = err?.response?.status;
      const res = err?.response?.data;
      if (status === 409 || res?.errorCode === "KNOWLEDGE_UNIT.IN_USE") {
        setIsInUseConflict(true);
        setErrorMessage(
          "Đơn vị tri thức này đang được sử dụng trong video hoặc Sổ tay SRS của học viên nên không thể xóa vĩnh viễn. Vui lòng chuyển sang trạng thái Tạm ẩn."
        );
        return;
      }
      let msg = "Không thể xóa đơn vị tri thức này. Vui lòng thử lại.";
      if (res?.title) msg = res.title;
      if (res?.detail) msg += ` - ${res.detail}`;
      setErrorMessage(msg);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDeactivateInstead = async () => {
    try {
      setIsDeactivating(true);
      setErrorMessage(null);
      await knowledgeUnitApi.updateKnowledgeUnit(unit.id, {
        knowledgeCollectionId: unit.knowledgeCollectionId,
        proficiencyLevelId: unit.proficiencyLevelId,
        knowledgeType: unit.knowledgeType,
        expression: unit.expression,
        reading: unit.reading,
        isActive: false,
        audioKey: unit.audioKey ?? null,
      });
      onSuccess(`Đã chuyển đơn vị tri thức "${unit.expression || unit.id}" sang trạng thái Tạm ẩn.`);
    } catch (err: any) {
      console.error("Lỗi khi tạm ẩn Knowledge Unit:", err);
      const res = err?.response?.data;
      let msg = "Không thể chuyển sang trạng thái Tạm ẩn. Vui lòng thử lại.";
      if (res?.title) msg = res.title;
      if (res?.detail) msg += ` - ${res.detail}`;
      setErrorMessage(msg);
    } finally {
      setIsDeactivating(false);
    }
  };

  return (
    <div className="fixed inset-0 !m-0 z-[70] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-200">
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
          <div
            className={`p-3 rounded-xl border text-xs flex items-start gap-2 ${
              isInUseConflict
                ? "border-amber-200 dark:border-amber-900/60 bg-amber-50/90 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200"
                : "border-rose-200 dark:border-rose-900/60 bg-rose-50/90 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200"
            }`}
          >
            <AlertCircle
              className={`w-4 h-4 shrink-0 mt-0.5 ${
                isInUseConflict ? "text-amber-600" : "text-rose-600"
              }`}
            />
            <div>{errorMessage}</div>
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            disabled={isBusy}
            className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 transition-colors disabled:opacity-50 cursor-pointer"
          >
            {isInUseConflict ? "Đóng" : "Hủy"}
          </button>

          {isInUseConflict && unit.isActive ? (
            <button
              type="button"
              onClick={handleDeactivateInstead}
              disabled={isBusy}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold shadow-xs transition-colors disabled:opacity-50 cursor-pointer"
            >
              {isDeactivating ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Đang tạm ẩn...</span>
                </>
              ) : (
                <span>Chuyển sang Tạm ẩn</span>
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleDelete}
              disabled={isBusy || isInUseConflict}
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
          )}
        </div>
      </div>
    </div>
  );
}
