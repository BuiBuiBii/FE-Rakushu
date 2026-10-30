"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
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
  Plus,
  X,
  Loader2,
  Hash,
  Send,
  Info,
  Pencil,
  Trash2,
  Eye,
  BookOpen,
  ArrowRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  ContentKnowledgeCollectionDto,
  ContentKnowledgeCollectionDtoPaginatedList,
  CreateContentKnowledgeCollectionRequestDto,
  UpdateContentKnowledgeCollectionRequestDto,
} from "@/types/content-knowledge-collection";
import { contentKnowledgeCollectionApi } from "@/api/content-knowledge-collection.api";
import { contentCategoryApi } from "@/api/content-category.api";
import { ContentCategoryResponse } from "@/types/content-category";
import { knowledgeCollectionApi } from "@/api/knowledge-collection.api";
import { KnowledgeCollectionDto } from "@/types/knowledge-collection";
import {
  KnowledgeUnitView,
  KnowledgeUnitCollectionContext,
} from "./knowledge-unit-view";

function getCategoryVisual(code: string = ""): {
  icon: React.ReactNode;
  badgeColor: string;
} {
  const c = code.toUpperCase();
  if (c.includes("ANIME")) {
    return { icon: "🎬", badgeColor: "#f59e0b" };
  }
  if (c.includes("NEWS") || c.includes("TIN")) {
    return { icon: "📺", badgeColor: "#0284c7" };
  }
  if (c.includes("VLOG") || c.includes("VIDEO")) {
    return { icon: "📹", badgeColor: "#475569" };
  }
  if (c.includes("BUSINESS") || c.includes("KINH_DOANH") || c.includes("THUONG_MAI")) {
    return { icon: "💼", badgeColor: "#7c3aed" };
  }
  if (c.includes("CULTURE") || c.includes("VAN_HOA")) {
    return { icon: "⛩️", badgeColor: "#e11d48" };
  }
  if (c.includes("GAME") || c.includes("GAMING")) {
    return { icon: "🎮", badgeColor: "#0d9488" };
  }
  if (c.includes("MUSIC") || c.includes("AM_NHAC")) {
    return { icon: "🎵", badgeColor: "#ec4899" };
  }
  if (c.includes("DAILY") || c.includes("DOI_SONG")) {
    return { icon: "☕", badgeColor: "#84cc16" };
  }
  return { icon: <Layers className="w-6 h-6 text-[#5B8267]" />, badgeColor: "#5B8267" };
}

interface ContentKnowledgeCollectionViewProps {
  onTotalCountChange?: (count: number) => void;
  onViewingDetailChange?: (isViewing: boolean) => void;
}

export function ContentKnowledgeCollectionView({
  onTotalCountChange,
  onViewingDetailChange,
}: ContentKnowledgeCollectionViewProps) {
  // Data state from API (NO MOCK DATA)
  const [data, setData] = useState<ContentKnowledgeCollectionDtoPaginatedList | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Available categories for dropdown filter & creation
  const [availableCategories, setAvailableCategories] = useState<ContentCategoryResponse[]>([]);

  // Modal & notification state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [editingItem, setEditingItem] = useState<ContentKnowledgeCollectionDto | null>(null);
  const [deletingItem, setDeletingItem] = useState<ContentKnowledgeCollectionDto | null>(null);
  const [detailItemId, setDetailItemId] = useState<string | null>(null);
  const [activeCollectionForUnits, setActiveCollectionForUnits] = useState<KnowledgeUnitCollectionContext | null>(null);
  const [selectedCategoryForCollections, setSelectedCategoryForCollections] = useState<ContentCategoryResponse | null>(null);
  const [toastMessage, setToastMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Sync viewing detail state with parent (e.g. DictionaryTabContent)
  useEffect(() => {
    onViewingDetailChange?.(!!activeCollectionForUnits || !!selectedCategoryForCollections);
  }, [activeCollectionForUnits, selectedCategoryForCollections, onViewingDetailChange]);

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
        pageSize: selectedCategoryForCollections ? Math.min(pageSize, 100) : 100,
        searchTerm: debouncedSearchTerm.trim() || undefined,
        contentCategoryId: selectedCategoryForCollections ? selectedCategoryForCollections.id : (contentCategoryId || undefined),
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
  }, [pageNumber, pageSize, debouncedSearchTerm, contentCategoryId, selectedCategoryForCollections, active, type, onTotalCountChange]);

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

  // Currently selected category
  const activeCategory = useMemo(() => {
    if (!contentCategoryId) return null;
    return availableCategories.find((c) => c.id === contentCategoryId) || null;
  }, [availableCategories, contentCategoryId]);

  // Group all collections by Content Category (for Level 1: Content-Knowledge-Collection cards)
  const categoryGroups = useMemo(() => {
    const map = new Map<string, { category: ContentCategoryResponse; items: ContentKnowledgeCollectionDto[] }>();

    // Seed with all available categories
    availableCategories.forEach((cat) => {
      map.set(cat.id, { category: cat, items: [] });
    });

    // Populate from API items
    items.forEach((item) => {
      const existing = map.get(item.contentCategoryId);
      if (existing) {
        existing.items.push(item);
      } else {
        const fallbackCat: ContentCategoryResponse = {
          id: item.contentCategoryId,
          code: item.contentCategoryName.toUpperCase().replace(/\s+/g, "_"),
          name: item.contentCategoryName,
          japaneseName: "",
          slug: item.contentCategoryName.toLowerCase().replace(/\s+/g, "-"),
          description: "",
          displayOrder: 0,
          isActive: true,
          createdAt: "",
          updatedAt: "",
        };
        map.set(item.contentCategoryId, { category: fallbackCat, items: [item] });
      }
    });

    let list = Array.from(map.values());

    // Filter by selected category dropdown if any
    if (contentCategoryId) {
      list = list.filter((g) => g.category.id === contentCategoryId);
    }

    // Search filter across category name, code, or its collections
    if (debouncedSearchTerm.trim()) {
      const q = debouncedSearchTerm.toLowerCase().trim();
      list = list.filter((g) => {
        const matchCat =
          g.category.name.toLowerCase().includes(q) ||
          g.category.code.toLowerCase().includes(q) ||
          (g.category.japaneseName && g.category.japaneseName.toLowerCase().includes(q)) ||
          (g.category.description && g.category.description.toLowerCase().includes(q));
        const matchChild = g.items.some(
          (c) =>
            c.knowledgeCollectionName.toLowerCase().includes(q) ||
            c.knowledgeCollectionCode.toLowerCase().includes(q) ||
            c.knowledgeCollectionType.toLowerCase().includes(q)
        );
        return matchCat || matchChild;
      });
    }

    return list;
  }, [availableCategories, items, contentCategoryId, debouncedSearchTerm]);

  // Computed metrics for Level 1 overview (matches layout of Master Dictionary)
  const totalActiveLinks = useMemo(() => {
    return items.filter((it) => it.isActive).length;
  }, [items]);

  const categoriesPreviewString = useMemo(() => {
    if (availableCategories.length === 0) return "Anime, Vlog, News, Business...";
    return availableCategories.slice(0, 4).map((c) => c.name).join(", ") + "...";
  }, [availableCategories]);

  // Level 3: When a collection is selected to view its Knowledge Units & Meanings
  if (activeCollectionForUnits) {
    return (
      <div className="space-y-4 animate-in fade-in duration-200">
        {/* Navigation Breadcrumb with Back button */}
        <div className="p-3.5 sm:p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#151f28] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setActiveCollectionForUnits(null)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131c24] text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 hover:border-[#5B8267]/50 transition-colors cursor-pointer shrink-0 shadow-2xs"
              title="Quay lại danh sách Knowledge Collection"
            >
              <ChevronLeft className="w-4 h-4 text-[#5B8267]" />
              <span>← Quay lại danh sách Knowledge Collection</span>
            </button>
            <div className="h-4 w-px bg-slate-200 dark:bg-slate-700 hidden sm:block" />
            <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 flex-wrap">
              <span>Kho tri thức</span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              <span>Thể loại: <strong className="text-slate-700 dark:text-slate-200">{activeCollectionForUnits.categoryName || selectedCategoryForCollections?.name || "Hệ thống"}</strong></span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              <span className="font-bold text-[#5B8267] dark:text-[#88be96]">{activeCollectionForUnits.name}</span>
            </div>
          </div>
        </div>

        {/* Knowledge Collection Overview Banner */}
        <div className="p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800/80 bg-gradient-to-r from-white via-white to-[#5B8267]/5 dark:from-[#151f28] dark:via-[#151f28] dark:to-[#5B8267]/10 shadow-xs space-y-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-[#5B8267]/15 text-[#5B8267] dark:text-[#88be96] flex items-center justify-center shrink-0 border border-[#5B8267]/25 shadow-xs">
                <FolderTree className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-[#5B8267]/15 text-[#5B8267] dark:text-[#88be96] border border-[#5B8267]/25">
                    Knowledge Collection (Bộ sưu tập Tri thức bên trong)
                  </span>
                  {activeCollectionForUnits.code && (
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                      {activeCollectionForUnits.code}
                    </span>
                  )}
                  {activeCollectionForUnits.type && (
                    <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded-md bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border border-purple-500/20">
                      {activeCollectionForUnits.type}
                    </span>
                  )}
                  {activeCollectionForUnits.priority !== undefined && (
                    <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                      Ưu tiên #{activeCollectionForUnits.priority}
                    </span>
                  )}
                  {activeCollectionForUnits.isActive !== undefined && (
                    activeCollectionForUnits.isActive ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Đang hoạt động</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-300 dark:border-slate-700">
                        <XCircle className="w-3 h-3" />
                        <span>Tạm ngưng</span>
                      </span>
                    )
                  )}
                </div>
                <h1 className="text-xl font-bold text-slate-900 dark:text-white">
                  {activeCollectionForUnits.name}
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Bộ sưu tập tri thức thuộc thể loại <strong className="text-slate-700 dark:text-slate-200">{activeCollectionForUnits.categoryName || selectedCategoryForCollections?.name || "Hệ thống"}</strong>. Bạn đang xem trực tiếp nội dung các đơn vị tri thức (từ vựng, kanji, ngữ pháp) và ý nghĩa bên trong bộ sưu tập này.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Integrated Knowledge Units View */}
        <KnowledgeUnitView
          collection={activeCollectionForUnits}
          onBack={() => setActiveCollectionForUnits(null)}
        />
      </div>
    );
  }

  // Level 2: When a Content Category is selected, display the Knowledge Collections belonging to it
  if (selectedCategoryForCollections) {
    const categoryItems = items
      .filter((item) => item.contentCategoryId === selectedCategoryForCollections.id)
      .sort((a, b) => a.priority - b.priority);

    return (
      <div className="space-y-5 animate-in fade-in duration-200">
        {/* Navigation Breadcrumb with Back button */}
        <div className="p-3.5 sm:p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#151f28] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setSelectedCategoryForCollections(null);
                setContentCategoryId("");
                setPageNumber(1);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131c24] text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 hover:border-[#5B8267]/50 transition-colors cursor-pointer shrink-0 shadow-2xs"
              title="Quay lại danh sách Content-Knowledge-Collections"
            >
              <ChevronLeft className="w-4 h-4 text-[#5B8267]" />
              <span>← Quay lại danh sách Content-Knowledge-Collections</span>
            </button>
            <div className="h-4 w-px bg-slate-200 dark:bg-slate-700 hidden sm:block" />
            <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 flex-wrap">
              <span>Kho tri thức</span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              <span>Content-Knowledge-Collections</span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              <span className="font-bold text-[#5B8267] dark:text-[#88be96]">{selectedCategoryForCollections.name}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsCreateModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#5B8267] hover:bg-[#4b6f56] text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer h-9 shrink-0"
              title="Gắn bộ sưu tập mới vào thể loại này"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Gắn bộ sưu tập mới</span>
            </button>

            <button
              type="button"
              onClick={fetchCollections}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131c24] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors disabled:opacity-60 cursor-pointer h-9"
              title="Làm mới dữ liệu"
            >
              <RefreshCw className={cn("w-3.5 h-3.5", isLoading && "animate-spin text-[#5B8267]")} />
              <span className="hidden sm:inline">Làm mới</span>
            </button>
          </div>
        </div>

        {/* Content Category Banner */}
        <div className="p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800/80 bg-gradient-to-r from-white via-white to-[#5B8267]/5 dark:from-[#151f28] dark:via-[#151f28] dark:to-[#5B8267]/10 shadow-xs space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-[#5B8267]/15 text-[#5B8267] dark:text-[#88be96] flex items-center justify-center shrink-0 border border-[#5B8267]/25 shadow-xs">
                <Layers className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2.5 py-0.5 rounded-lg text-xs font-mono font-bold uppercase tracking-wider bg-[#5B8267]/15 text-[#5B8267] dark:text-[#88be96] border border-[#5B8267]/25 shadow-2xs">
                    #{selectedCategoryForCollections.code}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                    <FolderTree className="w-3.5 h-3.5 text-amber-500" />
                    <span>{categoryItems.length} bộ sưu tập Knowledge-Collection</span>
                  </span>
                </div>
                {selectedCategoryForCollections.japaneseName && (
                  <p className="font-japanese text-xs font-semibold text-slate-400 dark:text-slate-500">
                    {selectedCategoryForCollections.japaneseName}
                  </p>
                )}
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                  {selectedCategoryForCollections.name}
                </h2>
                {selectedCategoryForCollections.description && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 max-w-2xl leading-relaxed">
                    {selectedCategoryForCollections.description}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Danh sách các Knowledge Collection của thể loại này */}
        {categoryItems.length === 0 ? (
          <div className="p-12 text-center rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-[#151f28] space-y-3">
            <FolderTree className="w-10 h-10 text-slate-400 mx-auto" />
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
              Chưa có Knowledge Collection nào được gắn vào thể loại này
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Hãy bấm nút "Gắn bộ sưu tập mới" để liên kết các bộ sưu tập tri thức vào thể loại này.
            </p>
            <button
              type="button"
              onClick={() => setIsCreateModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#5B8267] text-white text-xs font-semibold shadow-xs hover:bg-[#4b6f56] transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Gắn bộ sưu tập ngay</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {categoryItems.map((item) => {
              const isCopied = copiedId === item.id;
              const openCollectionUnits = () =>
                setActiveCollectionForUnits({
                  id: item.knowledgeCollectionId,
                  name: item.knowledgeCollectionName,
                  code: item.knowledgeCollectionCode,
                  categoryName: selectedCategoryForCollections.name,
                  type: item.knowledgeCollectionType,
                  priority: item.priority,
                  isActive: item.isActive,
                });

              return (
                <div
                  key={item.id}
                  onClick={openCollectionUnits}
                  className="group rounded-2xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#151f28] p-5 shadow-xs hover:shadow-md hover:border-[#5B8267] transition-all flex flex-col justify-between space-y-4 cursor-pointer relative"
                  title="Nhấp vào để xem các đơn vị tri thức (từ vựng, ngữ pháp) bên trong"
                >
                  <div className="space-y-3">
                    {/* Header: Priority & Status & Actions (KHÔNG HIỂN THỊ THỂ LOẠI NỮA) */}
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                          Ưu tiên #{item.priority}
                        </span>
                        {item.isActive ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Hoạt động</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-300 dark:border-slate-700">
                            <XCircle className="w-3 h-3" />
                            <span>Tạm ngưng</span>
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingItem(item);
                          }}
                          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-[#5B8267]/10 hover:border-[#5B8267]/40 text-slate-500 hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-colors cursor-pointer"
                          title="Chỉnh sửa ưu tiên & trạng thái"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeletingItem(item);
                          }}
                          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-red-50 hover:border-red-300 text-slate-400 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400 transition-colors cursor-pointer"
                          title="Gỡ bộ sưu tập khỏi thể loại"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Knowledge Collection Details */}
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#5B8267]/15 text-[#5B8267] dark:text-[#88be96] flex items-center justify-center shrink-0 border border-[#5B8267]/25 shadow-2xs">
                        <FolderTree className="w-5 h-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h4 className="font-bold text-sm text-slate-900 dark:text-white truncate group-hover:text-[#5B8267] dark:group-hover:text-[#88be96] transition-colors">
                          {item.knowledgeCollectionName}
                        </h4>
                        <div className="flex items-center gap-1.5 mt-1">
                          <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                            {item.knowledgeCollectionCode}
                          </span>
                          <span className="font-mono text-[10px] font-semibold px-2 py-0.5 rounded-md bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border border-purple-500/20">
                            {item.knowledgeCollectionType}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Card Footer: Action to enter Knowledge Units */}
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCopyId(item.id);
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-mono text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer"
                      title="Sao chép ID liên kết"
                    >
                      {isCopied ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-500" />
                          <span className="text-emerald-600">Đã chép ID</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Mã: {item.id.slice(0, 8)}...</span>
                        </>
                      )}
                    </button>

                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#5B8267] dark:text-[#88be96] group-hover:underline">
                      <span>Vào xem từ vựng & ngữ pháp</span>
                      <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Server-Side Pagination Controls when in Category */}
        {!isLoading && totalPages > 1 && (
          <div className="p-3.5 rounded-2xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#151f28] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <div className="text-slate-500 dark:text-slate-400 flex items-center gap-2">
              <span>
                Trang <strong className="text-slate-800 dark:text-slate-200">{pageNumber}</strong> / {totalPages} ({totalCount} bản ghi)
              </span>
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

        {/* Modals */}
        {isCreateModalOpen && (
          <CreateContentKnowledgeCollectionModal
            isOpen={isCreateModalOpen}
            onClose={() => setIsCreateModalOpen(false)}
            onSuccess={(msg) => {
              setIsCreateModalOpen(false);
              setToastMessage({ type: "success", text: msg });
              fetchCollections();
            }}
            availableCategories={availableCategories}
            existingItems={items}
            preselectedCategoryId={selectedCategoryForCollections.id}
          />
        )}
        {editingItem && (
          <UpdateContentKnowledgeCollectionModal
            item={editingItem}
            isOpen={!!editingItem}
            onClose={() => setEditingItem(null)}
            onSuccess={(msg) => {
              setEditingItem(null);
              setToastMessage({ type: "success", text: msg });
              fetchCollections();
            }}
          />
        )}
        {deletingItem && (
          <DeleteContentKnowledgeCollectionModal
            item={deletingItem}
            isOpen={!!deletingItem}
            onClose={() => setDeletingItem(null)}
            onSuccess={(msg) => {
              setDeletingItem(null);
              setToastMessage({ type: "success", text: msg });
              fetchCollections();
            }}
          />
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      {/* ── 1. KHỐI THỐNG KÊ TỔNG QUAN LIÊN KẾT THEO THỂ LOẠI (Overview & Metrics) ── */}
      <div className="space-y-3.5">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Layers className="w-5 h-5 text-[#5B8267]" />
            <span>Thống kê Liên kết Thể loại (Content Links)</span>
            <span className="text-xs px-2 py-0.5 rounded-full font-mono bg-[#5B8267]/10 text-[#5B8267] dark:text-[#7ba989] border border-[#5B8267]/20">
              REST API
            </span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Tổng quan các liên kết bộ sưu tập tri thức phân bổ theo từng thể loại nội dung học tập và phân cấp bài học
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Tổng liên kết khả dụng */}
          <div className="rounded-2xl bg-white dark:bg-[#151f28] p-4 border border-[#5B8267]/40 dark:border-[#5B8267]/40 shadow-xs flex flex-col justify-between space-y-3 transition-all hover:border-[#5B8267]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Tổng liên kết khả dụng
              </span>
              <div className="w-7 h-7 rounded-lg bg-[#5B8267]/15 text-[#5B8267] dark:text-[#a3c4ad] flex items-center justify-center">
                <FolderTree className="w-4 h-4" />
              </div>
            </div>
            <div>
              <div className="text-2xl font-bold font-mono text-[#5B8267] dark:text-[#7ba989]">
                {totalCount.toLocaleString()}
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Liên kết bộ sưu tập vào thể loại
              </p>
            </div>
          </div>

          {/* Card 2: Liên kết đang hoạt động */}
          <div className="rounded-2xl bg-white dark:bg-[#151f28] p-4 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between space-y-3 transition-all hover:border-amber-400">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Liên kết đang kích hoạt
              </span>
              <div className="w-7 h-7 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                <Sparkles className="w-4 h-4" />
              </div>
            </div>
            <div>
              <div className="text-2xl font-bold font-mono text-amber-600 dark:text-amber-400">
                {totalActiveLinks.toLocaleString()}
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Sẵn sàng hiển thị trong bài học
              </p>
            </div>
          </div>

          {/* Card 3: Thể loại nội dung */}
          <div className="rounded-2xl bg-white dark:bg-[#151f28] p-4 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between space-y-3 transition-all hover:border-[#5B8267]/50">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Thể loại nội dung
              </span>
              <div className="w-7 h-7 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                <Layers className="w-4 h-4" />
              </div>
            </div>
            <div>
              <div className="text-2xl font-bold font-mono text-blue-600 dark:text-blue-400">
                {categoryGroups.length} Thể loại
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                {categoriesPreviewString}
              </p>
            </div>
          </div>

          {/* Card 4: Trạng thái API */}
          <div className="rounded-2xl bg-white dark:bg-[#151f28] p-4 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between space-y-3 transition-all hover:border-emerald-400">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Trạng thái Dữ liệu API
              </span>
              <div className="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <RefreshCw className="w-4 h-4" />
              </div>
            </div>
            <div>
              <div className="text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
                Synced ✓
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Trực tiếp từ backend hệ thống
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ── 2. KHÔNG GIAN THỂ LOẠI (Toolbar: Search, Count & Actions) ── */}
      <div className="pt-2 border-t border-slate-200/90 dark:border-slate-800 space-y-4">
        {/* Top Bar: Search, Category Count & Quick Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-2xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#151f28] shadow-sm">
          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm theo thể loại hoặc bộ sưu tập (Anime, #anime, Tin tức)..."
              className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-[#0e161e] border border-slate-200 dark:border-slate-700/80 rounded-xl text-xs focus:outline-none focus:border-[#5B8267] text-slate-800 dark:text-slate-100 placeholder:text-slate-400 transition-colors"
            />
          </div>

          {/* View Info & Action Buttons */}
          <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
            <div className="flex items-center gap-1.5 shrink-0 bg-slate-100 dark:bg-[#0e161e] py-1.5 px-3 rounded-xl border border-slate-200/70 dark:border-slate-800/70 text-xs font-semibold text-slate-600 dark:text-slate-300">
              <Layers className="w-3.5 h-3.5 text-[#5B8267]" />
              <span>{categoryGroups.length} Thể loại nội dung</span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={fetchCollections}
                disabled={isLoading}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131c24] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors disabled:opacity-60 cursor-pointer min-h-[36px]"
                title="Làm mới dữ liệu từ API"
              >
                <RefreshCw className={cn("w-3.5 h-3.5", isLoading && "animate-spin text-[#5B8267]")} />
                <span className="hidden md:inline">Làm mới</span>
              </button>

              <button
                type="button"
                onClick={() => setIsCreateModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#5B8267] hover:bg-[#476852] text-white text-xs font-bold shadow-xs transition-colors cursor-pointer min-h-[36px]"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Gắn bộ sưu tập mới</span>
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
        </div>

        {/* Filters Row (Preserves swagger query parameters) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
          {/* contentCategoryId */}
          <div>
            <select
              value={contentCategoryId}
              onChange={(e) => {
                setContentCategoryId(e.target.value);
                setPageNumber(1);
              }}
              className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-[#0e161e] border border-slate-200 dark:border-slate-700/80 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#5B8267] h-9 cursor-pointer"
            >
              <option value="">Tất cả thể loại ({availableCategories.length})</option>
              {availableCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* type */}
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

          {/* active */}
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

      {/* Toast Notification */}
      {toastMessage && (
        <div
          className={cn(
            "p-3.5 rounded-2xl border text-xs flex items-center justify-between gap-3 animate-in fade-in duration-200",
            toastMessage.type === "success"
              ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200"
              : "bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800 text-red-800 dark:text-red-200"
          )}
        >
          <div className="flex items-center gap-2">
            {toastMessage.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
            )}
            <span className="font-semibold">{toastMessage.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 text-slate-500 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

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
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 animate-pulse">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-48 bg-slate-200 dark:bg-slate-800 rounded-2xl" />
          ))}
        </div>
      )}

      {/* ── 4. Empty State ── */}
      {!isLoading && !errorMessage && categoryGroups.length === 0 && (
        <div className="p-12 text-center rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-[#151f28] space-y-3">
          <FolderTree className="w-10 h-10 text-slate-400 mx-auto" />
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
            Không tìm thấy Thể loại nào
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Hệ thống không tìm thấy thể loại nào khớp với các tham số tìm kiếm hiện tại.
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

      {/* ── 5. Data Display: Grid View (Gộp theo Thể loại - Chuẩn UI/UX Thống kê) ── */}
      {!isLoading && viewMode === "grid" && categoryGroups.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {categoryGroups.map((group) => {
            const openCategory = () => {
              setSelectedCategoryForCollections(group.category);
              setPageNumber(1);
            };
            const visual = getCategoryVisual(group.category.code);
            const activeCountInGroup = group.items.filter((it) => it.isActive).length;

            return (
              <div
                key={group.category.id}
                onClick={openCategory}
                className="group rounded-2xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#151f28] p-5 shadow-xs hover:shadow-md hover:border-[#5B8267]/60 hover:-translate-y-0.5 transition-all cursor-pointer flex flex-col justify-between space-y-4"
              >
                {/* Category Header & Info */}
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shrink-0 border shadow-2xs transition-transform group-hover:scale-105"
                        style={{
                          backgroundColor: `${visual.badgeColor}18`,
                          borderColor: `${visual.badgeColor}35`,
                        }}
                      >
                        {visual.icon}
                      </div>
                      <div className="min-w-0">
                        {group.category.japaneseName ? (
                          <>
                            <h3 className="font-japanese font-bold text-base text-slate-900 dark:text-white group-hover:text-[#5B8267] dark:group-hover:text-[#7ba989] transition-colors flex items-center gap-1.5 truncate">
                              <span>{group.category.japaneseName}</span>
                            </h3>
                            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                              {group.category.name}
                            </p>
                          </>
                        ) : (
                          <h3 className="font-bold text-base text-slate-900 dark:text-white group-hover:text-[#5B8267] dark:group-hover:text-[#7ba989] transition-colors truncate">
                            {group.category.name}
                          </h3>
                        )}
                      </div>
                    </div>

                    <span
                      className="inline-flex items-center gap-0.5 px-2.5 py-0.5 rounded-md text-[10px] font-mono font-bold text-white shadow-xs shrink-0"
                      style={{ backgroundColor: visual.badgeColor }}
                    >
                      <Hash className="w-2.5 h-2.5" />
                      {group.category.code.toLowerCase()}
                    </span>
                  </div>

                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed min-h-[32px]">
                    {group.category.description || "Danh mục tổng hợp các bộ sưu tập tri thức bài học và từ vựng chuyên đề."}
                  </p>

                  {/* Counters Row */}
                  <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/80 text-[11px]">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#5B8267]/10 text-[#5B8267] dark:text-[#7ba989] font-bold">
                      <FolderTree className="w-3.5 h-3.5" />
                      <span>{group.items.length} bộ sưu tập</span>
                    </span>

                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-mono">
                      <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                      <span>{activeCountInGroup} hoạt động</span>
                    </span>
                  </div>
                </div>

                {/* Card CTA Footer */}
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs font-bold text-[#5B8267] dark:text-[#7ba989] group-hover:translate-x-0.5 transition-transform">
                  <span>Mở danh sách</span>
                  <div className="w-7 h-7 rounded-lg bg-[#5B8267]/10 dark:bg-[#5B8267]/20 flex items-center justify-center text-[#5B8267] dark:text-[#7ba989] group-hover:bg-[#5B8267] group-hover:text-white transition-colors">
                    <ArrowRight className="w-4 h-4" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── 6. Data Display: Table View (Gộp theo Thể loại) ── */}
      {!isLoading && viewMode === "table" && categoryGroups.length > 0 && (
        <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#151f28] overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-[#0e161e] border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="py-3 px-4 w-32">Mã Thể loại</th>
                  <th className="py-3 px-4 min-w-[200px]">Tên Thể loại</th>
                  <th className="py-3 px-4 w-40">Tên tiếng Nhật</th>
                  <th className="py-3 px-4 w-36 text-center">Số bộ sưu tập</th>
                  <th className="py-3 px-4 min-w-[280px]">Preview Knowledge-Collections</th>
                  <th className="py-3 px-4 w-40 text-center">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-sans">
                {categoryGroups.map((group) => {
                  const openCategory = () => {
                    setSelectedCategoryForCollections(group.category);
                    setPageNumber(1);
                  };

                  return (
                    <tr
                      key={group.category.id}
                      onClick={openCategory}
                      className="hover:bg-slate-50/70 dark:hover:bg-[#1c2630]/60 transition-colors cursor-pointer group"
                      title={`Nhấp để mở ${group.items.length} bộ sưu tập Knowledge Collection`}
                    >
                      <td className="py-3 px-4">
                        <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                          #{group.category.code}
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900 dark:text-white group-hover:text-[#5B8267] dark:group-hover:text-[#88be96] flex items-center gap-2">
                          <Layers className="w-4 h-4 text-[#5B8267] shrink-0" />
                          <span>{group.category.name}</span>
                        </div>
                        {group.category.description && (
                          <p className="text-[11px] text-slate-400 line-clamp-1 mt-0.5 max-w-xs">
                            {group.category.description}
                          </p>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        <span className="font-japanese text-xs text-slate-500 dark:text-slate-400">
                          {group.category.japaneseName || "—"}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-center">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                          <FolderTree className="w-3 h-3 text-amber-500" />
                          <span>{group.items.length} bộ sưu tập</span>
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        {group.items.length === 0 ? (
                          <span className="text-slate-400 italic">Chưa gắn bộ sưu tập nào</span>
                        ) : (
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {group.items.slice(0, 2).map((subItem) => (
                              <span
                                key={subItem.id}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[11px] font-medium text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
                              >
                                <FolderTree className="w-3 h-3 text-[#5B8267]" />
                                <span className="truncate max-w-[140px]">{subItem.knowledgeCollectionName}</span>
                              </span>
                            ))}
                            {group.items.length > 2 && (
                              <span className="text-[11px] font-semibold text-[#5B8267] dark:text-[#88be96]">
                                +{group.items.length - 2} khác
                              </span>
                            )}
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-4 text-center">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openCategory();
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#5B8267]/10 hover:bg-[#5B8267] text-[#5B8267] hover:text-white text-xs font-semibold transition-colors cursor-pointer"
                        >
                          <span>Mở danh sách</span>
                          <ChevronRight className="w-3.5 h-3.5" />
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

      {/* ── 7. Category Groups Summary Info ── */}
      {!isLoading && categoryGroups.length > 0 && (
        <div className="p-3.5 rounded-2xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#151f28] flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <div>
            Hiển thị <strong className="text-slate-800 dark:text-slate-200">{categoryGroups.length}</strong> Thể loại ({totalCount} liên kết bộ sưu tập)
          </div>
          <div className="text-[11px] text-slate-400">
            Nhấp vào từng thẻ thể loại để xem và quản lý các Knowledge-Collection chi tiết
          </div>
        </div>
      )}

      {/* ── 8. Create Content Knowledge Collection Modal ── */}
      {isCreateModalOpen && (
        <CreateContentKnowledgeCollectionModal
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          onSuccess={(msg) => {
            setIsCreateModalOpen(false);
            setToastMessage({ type: "success", text: msg });
            fetchCollections();
          }}
          availableCategories={availableCategories}
          existingItems={items}
          preselectedCategoryId={contentCategoryId}
        />
      )}

      {/* ── 9. Update Content Knowledge Collection Modal (PUT /api/content-knowledge-collections/{id}) ── */}
      {editingItem && (
        <UpdateContentKnowledgeCollectionModal
          item={editingItem}
          isOpen={!!editingItem}
          onClose={() => setEditingItem(null)}
          onSuccess={(msg) => {
            setEditingItem(null);
            setToastMessage({ type: "success", text: msg });
            fetchCollections();
          }}
        />
      )}

      {/* ── 10. Delete Content Knowledge Collection Modal (DELETE /api/content-knowledge-collections/{id}) ── */}
      {deletingItem && (
        <DeleteContentKnowledgeCollectionModal
          item={deletingItem}
          isOpen={!!deletingItem}
          onClose={() => setDeletingItem(null)}
          onSuccess={(msg) => {
            setDeletingItem(null);
            setToastMessage({ type: "success", text: msg });
            fetchCollections();
          }}
        />
      )}

      {/* ── 11. Detail Content Knowledge Collection Modal (GET /api/content-knowledge-collections/{id}) ── */}
      {detailItemId && (
        <ContentKnowledgeCollectionDetailModal
          id={detailItemId}
          isOpen={!!detailItemId}
          onClose={() => setDetailItemId(null)}
          onEdit={(item) => {
            setDetailItemId(null);
            setEditingItem(item);
          }}
          onDelete={(item) => {
            setDetailItemId(null);
            setDeletingItem(item);
          }}
          onOpenUnits={(ctx) => {
            setDetailItemId(null);
            setActiveCollectionForUnits(ctx);
          }}
        />
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Subcomponent: Create Content Knowledge Collection Modal
// Operation: POST /api/content-knowledge-collections
// Description: Attach a knowledge collection to a content category (inactive by default). Priority must continue the existing sequence.
// ─────────────────────────────────────────────────────────────

interface CreateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (message: string) => void;
  availableCategories: ContentCategoryResponse[];
  existingItems: ContentKnowledgeCollectionDto[];
  preselectedCategoryId?: string;
}

function CreateContentKnowledgeCollectionModal({
  isOpen,
  onClose,
  onSuccess,
  availableCategories,
  existingItems,
  preselectedCategoryId,
}: CreateModalProps) {
  // 1. Content Categories / Interests created by curator (GET /api/content-categories)
  const [categories, setCategories] = useState<ContentCategoryResponse[]>(availableCategories || []);
  const [isLoadingCategories, setIsLoadingCategories] = useState<boolean>(true);

  // 2. Knowledge Collections from API (GET /api/knowledge-collections)
  const [apiCollections, setApiCollections] = useState<KnowledgeCollectionDto[]>([]);
  const [isLoadingCollections, setIsLoadingCollections] = useState<boolean>(true);
  const [collectionSearchFilter, setCollectionSearchFilter] = useState<string>("");

  // Helper: Translate collection types into natural Vietnamese
  const translateCollectionType = (type?: string) => {
    switch (type) {
      case "Word":
        return "Từ vựng";
      case "Collocation":
        return "Cụm từ";
      case "Grammar":
        return "Ngữ pháp";
      case "Terminology":
        return "Thuật ngữ";
      case "ProperNoun":
        return "Danh từ riêng";
      case "Mixed":
        return "Hỗn hợp";
      default:
        return type || "Chung";
    }
  };

  // Form fields matching CreateContentKnowledgeCollectionRequestDto
  const [contentCategoryId, setContentCategoryId] = useState<string>(
    preselectedCategoryId || (availableCategories[0]?.id ?? "")
  );
  const [knowledgeCollectionId, setKnowledgeCollectionId] = useState<string>("");
  const [isManualInput, setIsManualInput] = useState<boolean>(false);
  const [priority, setPriority] = useState<number>(1);

  // Status & error handling
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Fetch real content categories from API
  useEffect(() => {
    let isMounted = true;
    setIsLoadingCategories(true);
    contentCategoryApi
      .getAll()
      .then((cats) => {
        if (isMounted && Array.isArray(cats)) {
          setCategories(cats);
          setContentCategoryId((prev) => {
            if (prev && cats.some((c) => c.id === prev)) return prev;
            if (preselectedCategoryId && cats.some((c) => c.id === preselectedCategoryId)) {
              return preselectedCategoryId;
            }
            return cats[0]?.id ?? "";
          });
        }
      })
      .catch((err) => {
        console.warn("[CreateModal] Không thể tải danh mục nội dung từ API:", err);
      })
      .finally(() => {
        if (isMounted) setIsLoadingCategories(false);
      });

    return () => {
      isMounted = false;
    };
  }, [preselectedCategoryId]);

  // Fetch real knowledge collections from API
  useEffect(() => {
    let isMounted = true;
    setIsLoadingCollections(true);
    knowledgeCollectionApi
      .getKnowledgeCollections({ pageSize: 100 })
      .then((res) => {
        if (isMounted && res?.items && Array.isArray(res.items)) {
          setApiCollections(res.items);
        }
      })
      .catch((err) => {
        console.warn("[CreateModal] Không thể tải bộ sưu tập tri thức từ API:", err);
      })
      .finally(() => {
        if (isMounted) setIsLoadingCollections(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // Combine real collections from API with any from current page for maximum resilience
  const combinedCollections = useMemo(() => {
    const map = new Map<string, { id: string; name: string; code: string; type?: string }>();

    // 1. From real API
    apiCollections.forEach((col) => {
      map.set(col.id, {
        id: col.id,
        name: col.name || "Bộ sưu tập không tên",
        code: col.code || "",
        type: col.collectionType,
      });
    });

    // 2. From existing items on page (fallback)
    existingItems.forEach((item) => {
      if (item.knowledgeCollectionId && !map.has(item.knowledgeCollectionId)) {
        map.set(item.knowledgeCollectionId, {
          id: item.knowledgeCollectionId,
          name: item.knowledgeCollectionName || "Bộ sưu tập",
          code: item.knowledgeCollectionCode || "",
          type: item.knowledgeCollectionType,
        });
      }
    });

    return Array.from(map.values());
  }, [apiCollections, existingItems]);

  // Filter collections by search query
  const filteredCollections = useMemo(() => {
    if (!collectionSearchFilter.trim()) return combinedCollections;
    const q = collectionSearchFilter.toLowerCase().trim();
    return combinedCollections.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.code && c.code.toLowerCase().includes(q)) ||
        (c.type && c.type.toLowerCase().includes(q))
    );
  }, [combinedCollections, collectionSearchFilter]);

  // Auto-select first collection once available
  useEffect(() => {
    if (!knowledgeCollectionId && combinedCollections.length > 0) {
      setKnowledgeCollectionId(combinedCollections[0].id);
    }
  }, [knowledgeCollectionId, combinedCollections]);

  // Compute highest existing priority for the selected category to suggest next sequence
  const nextSuggestedPriority = useMemo(() => {
    if (!contentCategoryId) return 1;
    const sameCategoryItems = existingItems.filter(
      (item) => item.contentCategoryId.toLowerCase() === contentCategoryId.toLowerCase()
    );
    if (sameCategoryItems.length === 0) return 1;
    const maxPriority = Math.max(...sameCategoryItems.map((item) => item.priority || 0));
    return maxPriority + 1;
  }, [contentCategoryId, existingItems]);

  // Auto-set priority when selected category changes
  useEffect(() => {
    setPriority(nextSuggestedPriority);
  }, [nextSuggestedPriority]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const catId = contentCategoryId.trim();
    const collId = knowledgeCollectionId.trim();
    const prio = Number(priority);

    if (!catId) {
      setFormError("Vui lòng chọn danh mục nội dung.");
      return;
    }

    if (!collId) {
      setFormError("Vui lòng chọn bộ sưu tập tri thức.");
      return;
    }

    // UUID format verification
    const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
    if (!uuidRegex.test(collId)) {
      setFormError("Mã bộ sưu tập không đúng định dạng. Vui lòng chọn từ danh sách bộ sưu tập.");
      return;
    }

    if (isNaN(prio) || prio < 1 || !Number.isInteger(prio)) {
      setFormError("Thứ tự ưu tiên phải là một số nguyên dương >= 1.");
      return;
    }

    try {
      setIsSubmitting(true);

      const payload: CreateContentKnowledgeCollectionRequestDto = {
        contentCategoryId: catId,
        knowledgeCollectionId: collId,
        priority: prio,
      };

      // Direct POST API call (NO MOCK DATA)
      await contentKnowledgeCollectionApi.createContentKnowledgeCollection(payload);

      const chosenCollection = combinedCollections.find((c) => c.id === collId);
      const collectionName = chosenCollection?.name ? `"${chosenCollection.name}"` : "Bộ sưu tập";

      onSuccess(
        `Đã gắn ${collectionName} vào danh mục thành công với thứ tự ưu tiên #${prio}!`
      );
    } catch (err: any) {
      console.error("[CreateContentKnowledgeCollectionModal] Lỗi tạo bản ghi:", err);
      const res = err?.response;
      const status = res?.status;
      const resData = res?.data;

      if (status === 400) {
        if (resData?.errors && typeof resData.errors === "object") {
          const detailedErrors = Object.entries(resData.errors)
            .map(([field, msgs]) => `${field}: ${(msgs as string[]).join("; ")}`)
            .join(" | ");
          setFormError(`Dữ liệu không hợp lệ: ${detailedErrors}`);
        } else {
          setFormError(
            resData?.detail ||
            resData?.message ||
            resData?.title ||
            "Yêu cầu không hợp lệ. Vui lòng kiểm tra lại thứ tự ưu tiên!"
          );
        }
      } else if (status === 404) {
        setFormError(
          resData?.detail ||
          "Không tìm thấy Danh mục nội dung hoặc Bộ sưu tập tri thức tương ứng trong hệ thống."
        );
      } else if (status === 409) {
        setFormError(
          resData?.detail ||
          "Xung đột: Bộ sưu tập này đã được gắn vào danh mục hoặc thứ tự ưu tiên đã bị trùng!"
        );
      } else if (status === 500) {
        setFormError("Máy chủ gặp sự cố khi xử lý. Vui lòng thử lại sau.");
      } else {
        setFormError(
          resData?.detail ||
          err?.message ||
          "Không thể gắn bộ sưu tập. Vui lòng thử lại!"
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div
        className="w-full max-w-lg bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 bg-slate-50/60 dark:bg-[#10171f]/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] flex items-center justify-center border border-[#5B8267]/30 shrink-0">
              <FolderTree className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white">
                Gắn Bộ Sưu Tập Tri Thức Mới
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Liên kết bộ sưu tập tri thức vào danh mục nội dung tương ứng
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-4 text-xs">
          {/* Card Quy tắc hệ thống (Clean & Friendly) */}
          <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200/70 dark:border-emerald-800/40 text-emerald-900 dark:text-emerald-200 space-y-1.5">
            <div className="flex items-center gap-2 font-semibold text-xs text-emerald-800 dark:text-emerald-300">
              <Sparkles className="w-4 h-4 text-[#5B8267] shrink-0" />
              <span>Quy tắc gắn bộ sưu tập</span>
            </div>
            <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300 pl-5 list-disc">
              <li>
                Bộ sưu tập sau khi gắn sẽ ở trạng thái <strong>Tạm ngưng</strong> (bạn có thể kích hoạt sau khi cấu hình hoàn tất).
              </li>
              <li>
                Thứ tự hiển thị được tự động tiếp nối theo thứ tự hiện có của danh mục để đảm bảo tính liên tục.
              </li>
            </ul>
          </div>

          {/* Error Banner */}
          {formError && (
            <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-red-700 dark:text-red-300 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
              <div className="flex-1 text-xs">
                <span className="font-semibold">Lỗi gửi yêu cầu:</span>
                <p className="mt-0.5 whitespace-pre-wrap">{formError}</p>
              </div>
            </div>
          )}

          {/* 1. Danh mục nội dung / sở thích từ API */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="block font-semibold text-slate-700 dark:text-slate-200">
                Danh mục nội dung (Sở thích) <span className="text-red-500">*</span>
              </label>
              <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                {isLoadingCategories ? (
                  <>
                    <Loader2 className="w-3 h-3 animate-spin text-[#5B8267]" />
                    <span>Đang tải danh mục...</span>
                  </>
                ) : (
                  <span className="font-medium text-[#5B8267]">
                    {categories.length} danh mục khả dụng
                  </span>
                )}
              </div>
            </div>

            <select
              value={contentCategoryId}
              onChange={(e) => setContentCategoryId(e.target.value)}
              disabled={isSubmitting || isLoadingCategories}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-[#0e161e] border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#5B8267] h-10 cursor-pointer disabled:opacity-60"
            >
              <option value="">-- Chọn danh mục nội dung / sở thích --</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} {c.japaneseName ? `(${c.japaneseName})` : ""}
                </option>
              ))}
            </select>
          </div>

          {/* 2. Bộ sưu tập tri thức từ API */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <label className="block font-semibold text-slate-700 dark:text-slate-200">
                  Bộ sưu tập tri thức <span className="text-red-500">*</span>
                </label>
                {isLoadingCollections ? (
                  <div className="flex items-center gap-1 text-[11px] text-slate-500">
                    <Loader2 className="w-3 h-3 animate-spin text-[#5B8267]" />
                    <span>Đang tải...</span>
                  </div>
                ) : (
                  <span className="text-[11px] font-medium text-[#5B8267]">
                    {combinedCollections.length} bộ sưu tập
                  </span>
                )}
              </div>

              {combinedCollections.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    if (!isManualInput) {
                      setIsManualInput(true);
                      setKnowledgeCollectionId("");
                    } else {
                      setIsManualInput(false);
                      setKnowledgeCollectionId(combinedCollections[0]?.id ?? "");
                    }
                  }}
                  className="text-[11px] text-[#5B8267] hover:underline font-medium cursor-pointer"
                >
                  {isManualInput ? "← Chọn từ danh sách có sẵn" : "+ Nhập mã bộ sưu tập thủ công"}
                </button>
              )}
            </div>

            {!isManualInput && combinedCollections.length > 0 ? (
              <div className="space-y-2.5">
                {/* Search box if there are more than 4 collections */}
                {combinedCollections.length > 4 && (
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={collectionSearchFilter}
                      onChange={(e) => setCollectionSearchFilter(e.target.value)}
                      placeholder="Tìm nhanh bộ sưu tập theo tên hoặc mã..."
                      className="w-full pl-8 pr-7 py-1.5 bg-slate-50 dark:bg-[#0e161e] border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#5B8267] h-8"
                    />
                    {collectionSearchFilter && (
                      <button
                        type="button"
                        onClick={() => setCollectionSearchFilter("")}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                )}

                {/* Dropdown with all collections */}
                <select
                  value={knowledgeCollectionId}
                  onChange={(e) => setKnowledgeCollectionId(e.target.value)}
                  disabled={isSubmitting || isLoadingCollections}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-[#0e161e] border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#5B8267] h-10 cursor-pointer disabled:opacity-60"
                >
                  <option value="">-- Chọn bộ sưu tập tri thức --</option>
                  {filteredCollections.map((col) => (
                    <option key={col.id} value={col.id}>
                      {col.name} {col.code ? `(${col.code})` : ""} • [
                      {translateCollectionType(col.type)}]
                    </option>
                  ))}
                </select>

                {/* Quick selectable chips showing top collections */}
                <div className="space-y-1">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Chọn nhanh:
                  </span>
                  <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto pr-1">
                    {filteredCollections.slice(0, 10).map((col) => {
                      const isSelected = knowledgeCollectionId === col.id;
                      return (
                        <button
                          key={col.id}
                          type="button"
                          onClick={() => setKnowledgeCollectionId(col.id)}
                          className={cn(
                            "px-2.5 py-1 rounded-lg text-xs font-medium border transition-all cursor-pointer flex items-center gap-1.5",
                            isSelected
                              ? "bg-[#5B8267] text-white border-[#5B8267] shadow-xs"
                              : "bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-[#5B8267]/60"
                          )}
                        >
                          <BookOpen className="w-3 h-3 shrink-0" />
                          <span className="truncate max-w-[180px]">{col.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-1.5">
                <div className="relative">
                  <input
                    type="text"
                    value={knowledgeCollectionId}
                    onChange={(e) => setKnowledgeCollectionId(e.target.value)}
                    placeholder="Dán hoặc nhập mã bộ sưu tập..."
                    disabled={isSubmitting}
                    className="w-full pl-3 pr-24 py-2 bg-slate-50 dark:bg-[#0e161e] border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#5B8267] h-10"
                  />
                  <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                    {knowledgeCollectionId && (
                      <button
                        type="button"
                        onClick={() => setKnowledgeCollectionId("")}
                        className="p-1 rounded-md text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        title="Xóa trắng mã"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          const text = await navigator.clipboard.readText();
                          if (text) setKnowledgeCollectionId(text.trim());
                        } catch {
                          // ignore clipboard permission error
                        }
                      }}
                      className="px-2 py-1 rounded-md bg-slate-200 dark:bg-slate-800 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                    >
                      Dán
                    </button>
                  </div>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Dán hoặc nhập mã bộ sưu tập tương ứng.
                </p>
              </div>
            )}
          </div>

          {/* 3. Thứ tự ưu tiên */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="block font-semibold text-slate-700 dark:text-slate-200">
                Thứ tự ưu tiên <span className="text-red-500">*</span>
              </label>
              <button
                type="button"
                onClick={() => setPriority(nextSuggestedPriority)}
                className="text-[11px] text-[#5B8267] hover:underline font-semibold cursor-pointer"
              >
                Gợi ý tiếp theo: #{nextSuggestedPriority}
              </button>
            </div>
            <div className="relative">
              <Hash className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="number"
                min={1}
                step={1}
                value={priority}
                onChange={(e) => setPriority(parseInt(e.target.value) || 1)}
                disabled={isSubmitting}
                className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-[#0e161e] border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#5B8267] h-10"
              />
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Thứ tự hiển thị của bộ sưu tập trong danh mục đã chọn.
            </p>
          </div>

          {/* Footer Actions */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5B8267] hover:bg-[#4a6d55] text-white font-semibold shadow-xs transition-colors disabled:opacity-60 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Đang gắn...</span>
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" />
                  <span>Gắn bộ sưu tập</span>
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
// Subcomponent: Update Content Knowledge Collection Modal
// Operation: PUT /api/content-knowledge-collections/{id}
// Description: Update priority and active state of a content knowledge collection.
// ─────────────────────────────────────────────────────────────

interface UpdateModalProps {
  item: ContentKnowledgeCollectionDto;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (message: string) => void;
}

function UpdateContentKnowledgeCollectionModal({
  item,
  isOpen,
  onClose,
  onSuccess,
}: UpdateModalProps) {
  const [priority, setPriority] = useState<number>(item.priority);
  const [isActive, setIsActive] = useState<boolean>(item.isActive);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const prio = Number(priority);
    if (isNaN(prio) || prio < 1 || !Number.isInteger(prio)) {
      setFormError("Thứ tự ưu tiên phải là một số nguyên dương >= 1.");
      return;
    }

    try {
      setIsSubmitting(true);

      const payload: UpdateContentKnowledgeCollectionRequestDto = {
        priority: prio,
        isActive,
      };

      // Direct PUT API call (NO MOCK DATA)
      await contentKnowledgeCollectionApi.updateContentKnowledgeCollection(
        item.id,
        payload
      );

      onSuccess(
        `Đã cập nhật bộ sưu tập "${item.knowledgeCollectionName}" thành công!`
      );
    } catch (err: any) {
      console.error("[UpdateContentKnowledgeCollectionModal] Lỗi cập nhật:", err);
      const res = err?.response;
      const status = res?.status;
      const resData = res?.data;

      if (status === 400) {
        if (resData?.errors && typeof resData.errors === "object") {
          const detailedErrors = Object.entries(resData.errors)
            .map(([field, msgs]) => `${field}: ${(msgs as string[]).join("; ")}`)
            .join(" | ");
          setFormError(`Dữ liệu không hợp lệ: ${detailedErrors}`);
        } else {
          setFormError(
            resData?.detail ||
            resData?.message ||
            resData?.title ||
            "Yêu cầu không hợp lệ. Vui lòng kiểm tra lại thứ tự ưu tiên!"
          );
        }
      } else if (status === 404) {
        setFormError(
          resData?.detail ||
          "Không tìm thấy bản ghi bộ sưu tập tri thức cần cập nhật."
        );
      } else if (status === 500) {
        setFormError(
          "Máy chủ gặp sự cố khi xử lý cập nhật. Vui lòng thử lại sau."
        );
      } else {
        setFormError(
          resData?.detail ||
          err?.message ||
          "Không thể cập nhật bộ sưu tập. Vui lòng thử lại!"
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div
        className="w-full max-w-lg bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 bg-slate-50/60 dark:bg-[#10171f]/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] flex items-center justify-center border border-[#5B8267]/30 shrink-0">
              <Pencil className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white">
                Cập Nhật Bộ Sưu Tập Tri Thức
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Điều chỉnh thứ tự ưu tiên và trạng thái hoạt động
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-4 text-xs">
          {/* Read-only Information Card */}
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0e161e] border border-slate-200 dark:border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Bộ sưu tập:</span>
              <span className="font-bold text-slate-900 dark:text-white text-xs">
                {item.knowledgeCollectionName}{" "}
                <span className="font-mono text-[10px] text-slate-500 font-normal">
                  ({item.knowledgeCollectionCode})
                </span>
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Danh mục:</span>
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                {item.contentCategoryName}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Phân loại:</span>
              <span className="font-mono text-[10px] font-semibold px-2 py-0.5 rounded bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border border-purple-500/20">
                {item.knowledgeCollectionType}
              </span>
            </div>
          </div>

          {/* Error Banner */}
          {formError && (
            <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-red-700 dark:text-red-300 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
              <div className="flex-1 text-xs">
                <span className="font-semibold">Lỗi cập nhật:</span>
                <p className="mt-0.5 whitespace-pre-wrap">{formError}</p>
              </div>
            </div>
          )}

          {/* 1. Thứ tự ưu tiên (priority) */}
          <div className="space-y-1.5">
            <label className="block font-semibold text-slate-700 dark:text-slate-200">
              Thứ tự ưu tiên <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Hash className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="number"
                min={1}
                step={1}
                value={priority}
                onChange={(e) => setPriority(parseInt(e.target.value) || 1)}
                disabled={isSubmitting}
                className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-[#0e161e] border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#5B8267] h-10"
              />
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Số nguyên dương tăng dần (int32).
            </p>
          </div>

          {/* 2. Trạng thái hoạt động (isActive) */}
          <div className="space-y-1.5">
            <label className="block font-semibold text-slate-700 dark:text-slate-200">
              Trạng thái hoạt động <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setIsActive(true)}
                disabled={isSubmitting}
                className={cn(
                  "p-3 rounded-xl border flex items-center justify-center gap-2 text-xs font-semibold transition-all cursor-pointer",
                  isActive
                    ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 text-emerald-700 dark:text-emerald-300 ring-1 ring-emerald-500 shadow-xs"
                    : "bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-slate-300"
                )}
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                <span>Hoạt động (Active)</span>
              </button>

              <button
                type="button"
                onClick={() => setIsActive(false)}
                disabled={isSubmitting}
                className={cn(
                  "p-3 rounded-xl border flex items-center justify-center gap-2 text-xs font-semibold transition-all cursor-pointer",
                  !isActive
                    ? "bg-slate-200/80 dark:bg-slate-800 border-slate-400 dark:border-slate-600 text-slate-800 dark:text-slate-200 ring-1 ring-slate-400 shadow-xs"
                    : "bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-slate-300"
                )}
              >
                <XCircle className="w-4 h-4 text-slate-400" />
                <span>Tạm ngưng (Inactive)</span>
              </button>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Người học (Learner) chỉ có thể xem các bộ sưu tập đang ở trạng thái Hoạt động.
            </p>
          </div>

          {/* Footer Actions */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5B8267] hover:bg-[#4a6d55] text-white font-semibold shadow-xs transition-colors disabled:opacity-60 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Đang lưu...</span>
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" />
                  <span>Lưu cập nhật</span>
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
// Subcomponent: Delete Content Knowledge Collection Modal
// Operation: DELETE /api/content-knowledge-collections/{id}
// Description: Detach a knowledge collection from a content category and recalculate priorities.
// ─────────────────────────────────────────────────────────────

interface DeleteModalProps {
  item: ContentKnowledgeCollectionDto;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (message: string) => void;
}

function DeleteContentKnowledgeCollectionModal({
  item,
  isOpen,
  onClose,
  onSuccess,
}: DeleteModalProps) {
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleDelete = async () => {
    try {
      setIsSubmitting(true);
      setErrorMessage(null);

      // Direct DELETE API call (NO MOCK DATA)
      await contentKnowledgeCollectionApi.deleteContentKnowledgeCollection(item.id);

      onSuccess(
        `Đã gỡ bộ sưu tập "${item.knowledgeCollectionName}" khỏi danh mục và tự động cập nhật lại thứ tự ưu tiên thành công!`
      );
    } catch (err: any) {
      console.error("[DeleteContentKnowledgeCollectionModal] Lỗi gỡ bỏ:", err);
      const res = err?.response;
      const status = res?.status;
      const resData = res?.data;

      if (status === 404) {
        setErrorMessage(
          resData?.detail ||
          "Không tìm thấy bản ghi bộ sưu tập tri thức cần gỡ bỏ."
        );
      } else if (status === 500) {
        setErrorMessage(
          "Máy chủ gặp sự cố khi xử lý gỡ bộ sưu tập. Vui lòng thử lại sau."
        );
      } else {
        setErrorMessage(
          resData?.detail ||
          err?.message ||
          "Không thể gỡ bộ sưu tập khỏi danh mục. Vui lòng thử lại!"
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div
        className="w-full max-w-md bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 bg-red-50/40 dark:bg-red-950/20">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-500/15 text-red-600 dark:text-red-400 flex items-center justify-center border border-red-500/30 shrink-0">
              <Trash2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white">
                Gỡ Bộ Sưu Tập Tri Thức
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Xác nhận gỡ liên kết khỏi danh mục
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 space-y-4 text-xs">
          {errorMessage && (
            <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-red-700 dark:text-red-300 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
              <div className="flex-1 text-xs">
                <span className="font-semibold">Lỗi gỡ bỏ:</span>
                <p className="mt-0.5 whitespace-pre-wrap">{errorMessage}</p>
              </div>
            </div>
          )}

          <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
            Bạn có chắc chắn muốn gỡ bộ sưu tập tri thức này khỏi danh mục không?
          </p>

          {/* Details Card */}
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0e161e] border border-slate-200 dark:border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Bộ sưu tập:</span>
              <span className="font-bold text-slate-900 dark:text-white">
                {item.knowledgeCollectionName}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Danh mục nội dung:</span>
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                {item.contentCategoryName}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Thứ tự ưu tiên hiện tại:</span>
              <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                #{item.priority}
              </span>
            </div>
          </div>

          {/* System recalculate rule notice */}
          <div className="p-3 rounded-xl bg-blue-50/70 dark:bg-blue-950/20 border border-blue-200/70 dark:border-blue-900/40 text-blue-800 dark:text-blue-300 flex items-start gap-2">
            <Info className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
            <span className="text-[11px] leading-relaxed">
              Theo quy định hệ thống: Sau khi gỡ, các bộ sưu tập còn lại trong danh mục này sẽ được tự động tính toán và sắp xếp lại thứ tự ưu tiên (recalculate priorities).
            </span>
          </div>

          {/* Footer Actions */}
          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={handleDelete}
              disabled={isSubmitting}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-semibold shadow-xs transition-colors disabled:opacity-60 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Đang gỡ...</span>
                </>
              ) : (
                <>
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Gỡ bộ sưu tập</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Subcomponent: Detail Content Knowledge Collection Modal
// Operation: GET /api/content-knowledge-collections/{id}
// Description: Retrieves a single content knowledge collection by ID.
// ─────────────────────────────────────────────────────────────

interface DetailModalProps {
  id: string;
  isOpen: boolean;
  onClose: () => void;
  onEdit: (item: ContentKnowledgeCollectionDto) => void;
  onDelete: (item: ContentKnowledgeCollectionDto) => void;
  onOpenUnits?: (context: KnowledgeUnitCollectionContext) => void;
}

function ContentKnowledgeCollectionDetailModal({
  id,
  isOpen,
  onClose,
  onEdit,
  onDelete,
  onOpenUnits,
}: DetailModalProps) {
  const [detailData, setDetailData] = useState<ContentKnowledgeCollectionDto | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [showRawJson, setShowRawJson] = useState<boolean>(false);

  const fetchDetail = useCallback(async () => {
    if (!id) return;
    try {
      setIsLoading(true);
      setError(null);
      const res = await contentKnowledgeCollectionApi.getContentKnowledgeCollectionById(id);
      setDetailData(res);
    } catch (err: any) {
      console.error("[ContentKnowledgeCollectionDetailModal] Lỗi lấy chi tiết:", err);
      const msg =
        err?.response?.data?.detail ||
        err?.response?.data?.message ||
        err?.message ||
        "Không thể tải thông tin chi tiết từ máy chủ API. Vui lòng thử lại!";
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (isOpen && id) {
      fetchDetail();
    }
  }, [isOpen, id, fetchDetail]);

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
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 border border-blue-500/25">
              <Eye className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                Chi tiết Liên kết Tri thức
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Thông tin liên kết bộ sưu tập với danh mục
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

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto space-y-4 text-xs">
          {/* Loading state */}
          {isLoading && (
            <div className="py-12 flex flex-col items-center justify-center gap-3 text-slate-500 dark:text-slate-400">
              <Loader2 className="w-7 h-7 text-[#5B8267] animate-spin" />
              <span className="text-xs font-medium">Đang tải chi tiết từ API...</span>
            </div>
          )}

          {/* Error state */}
          {!isLoading && error && (
            <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/40 space-y-3">
              <div className="flex items-start gap-2.5 text-red-700 dark:text-red-300">
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-red-600 dark:text-red-400" />
                <div className="space-y-1">
                  <div className="font-bold text-xs">Không thể tải dữ liệu</div>
                  <div className="text-[11px] leading-relaxed">{error}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={fetchDetail}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-semibold text-[11px] transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Thử lại</span>
              </button>
            </div>
          )}

          {/* Data Loaded */}
          {!isLoading && !error && detailData && (
            <div className="space-y-4">
              {/* Main Highlight Card */}
              <div className="p-4 rounded-xl bg-gradient-to-br from-slate-50 to-slate-100/70 dark:from-[#0e161e] dark:to-[#131c24] border border-slate-200/80 dark:border-slate-800 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-[#5B8267]/15 text-[#5B8267] dark:text-[#88be96] flex items-center justify-center shrink-0 border border-[#5B8267]/30 shadow-xs">
                      <FolderTree className="w-6 h-6" />
                    </div>
                    <div>
                      <h4 className="font-bold text-base text-slate-900 dark:text-white">
                        {detailData.knowledgeCollectionName}
                      </h4>
                      <div className="flex flex-wrap items-center gap-1.5 mt-1">
                        <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700">
                          {detailData.knowledgeCollectionCode}
                        </span>
                        <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded-md bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border border-purple-500/20">
                          {detailData.knowledgeCollectionType}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-1.5">
                    <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                      Priority #{detailData.priority}
                    </span>
                    {detailData.isActive ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Đang hoạt động</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-300 dark:border-slate-700">
                        <XCircle className="w-3 h-3" />
                        <span>Tạm ngưng</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Detail Key-Value Grid */}
              <div className="p-4 rounded-xl bg-white dark:bg-[#131c24] border border-slate-200/90 dark:border-slate-800 space-y-3">
                <div className="font-semibold text-slate-700 dark:text-slate-300 text-xs border-b border-slate-100 dark:border-slate-800/80 pb-2">
                  Thuộc tính & Định danh hệ thống
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  {/* Category Name */}
                  <div className="space-y-1">
                    <span className="text-[11px] text-slate-400 font-medium">Danh mục nội dung:</span>
                    <div className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-100">
                      <Layers className="w-3.5 h-3.5 text-[#5B8267]" />
                      <span>{detailData.contentCategoryName}</span>
                    </div>
                  </div>

                  {/* Priority Order */}
                  <div className="space-y-1">
                    <span className="text-[11px] text-slate-400 font-medium">Thứ tự ưu tiên (Priority):</span>
                    <div className="font-mono font-bold text-amber-600 dark:text-amber-400">
                      Số {detailData.priority} (Tiếp nối chuỗi thứ tự)
                    </div>
                  </div>

                  {/* Association ID */}
                  <div className="sm:col-span-2 space-y-1 pt-1 border-t border-slate-100 dark:border-slate-800/60">
                    <span className="text-[11px] text-slate-400 font-medium">Mã liên kết:</span>
                    <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50 dark:bg-[#0e161e] border border-slate-200/80 dark:border-slate-800">
                      <span className="font-mono text-[11px] text-slate-700 dark:text-slate-300 select-all break-all">
                        {detailData.id}
                      </span>
                      <button
                        type="button"
                        onClick={() => copyText(detailData.id, "id")}
                        className="ml-2 inline-flex items-center gap-1 text-[11px] font-semibold text-[#5B8267] hover:underline cursor-pointer shrink-0"
                      >
                        {copiedKey === "id" ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedKey === "id" ? "Đã chép" : "Chép"}</span>
                      </button>
                    </div>
                  </div>

                  {/* Content Category ID */}
                  <div className="space-y-1">
                    <span className="text-[11px] text-slate-400 font-medium">Mã danh mục:</span>
                    <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50 dark:bg-[#0e161e] border border-slate-200/80 dark:border-slate-800">
                      <span className="font-mono text-[11px] text-slate-700 dark:text-slate-300 truncate" title={detailData.contentCategoryId}>
                        {detailData.contentCategoryId.slice(0, 16)}...
                      </span>
                      <button
                        type="button"
                        onClick={() => copyText(detailData.contentCategoryId, "catId")}
                        className="ml-2 inline-flex items-center gap-1 text-[11px] font-semibold text-[#5B8267] hover:underline cursor-pointer shrink-0"
                      >
                        {copiedKey === "catId" ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedKey === "catId" ? "Đã chép" : "Chép"}</span>
                      </button>
                    </div>
                  </div>

                  {/* Knowledge Collection ID */}
                  <div className="space-y-1">
                    <span className="text-[11px] text-slate-400 font-medium">Mã bộ sưu tập:</span>
                    <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50 dark:bg-[#0e161e] border border-slate-200/80 dark:border-slate-800">
                      <span className="font-mono text-[11px] text-slate-700 dark:text-slate-300 truncate" title={detailData.knowledgeCollectionId}>
                        {detailData.knowledgeCollectionId.slice(0, 16)}...
                      </span>
                      <button
                        type="button"
                        onClick={() => copyText(detailData.knowledgeCollectionId, "colId")}
                        className="ml-2 inline-flex items-center gap-1 text-[11px] font-semibold text-[#5B8267] hover:underline cursor-pointer shrink-0"
                      >
                        {copiedKey === "colId" ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedKey === "colId" ? "Đã chép" : "Chép"}</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Raw JSON Inspector Toggle */}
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
                      onClick={() => copyText(JSON.stringify(detailData, null, 2), "json")}
                      className="absolute top-2 right-2 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] inline-flex items-center gap-1 cursor-pointer"
                    >
                      {copiedKey === "json" ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedKey === "json" ? "Đã chép" : "Sao chép JSON"}</span>
                    </button>
                    <pre className="pr-16 leading-relaxed">{JSON.stringify(detailData, null, 2)}</pre>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-5 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-[#111922] flex items-center justify-between">
          <div className="text-[11px] text-slate-400">
            Learner (active only) • Curator
          </div>

          <div className="flex items-center gap-2">
            {detailData && (
              <>
                {onOpenUnits && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenUnits({
                        id: detailData.knowledgeCollectionId,
                        name: detailData.knowledgeCollectionName,
                        code: detailData.knowledgeCollectionCode,
                        categoryName: detailData.contentCategoryName,
                        type: detailData.knowledgeCollectionType,
                      });
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#5B8267] hover:bg-[#4b6f56] text-white font-semibold text-xs shadow-xs transition-colors cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Xem từ vựng (Units)</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onDelete(detailData)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-red-200 dark:border-red-900/50 hover:bg-red-50 dark:hover:bg-red-950/40 text-red-600 dark:text-red-400 font-semibold text-xs transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Gỡ</span>
                </button>
                <button
                  type="button"
                  onClick={() => onEdit(detailData)}
                  className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-xs transition-colors cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Chỉnh sửa</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold text-xs text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
            >
              Đóng
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}



