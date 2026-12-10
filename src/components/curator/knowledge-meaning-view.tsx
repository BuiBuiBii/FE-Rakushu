"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Languages,
  Search,
  RefreshCw,
  Plus,
  Pencil,
  Trash2,
  X,
  Loader2,
  Copy,
  Check,
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Sparkles,
  BookOpen,
  Hash,
  AlignLeft,
  Info,
  CheckCircle2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { KnowledgeUnitDto } from "@/types/knowledge-unit";
import {
  KnowledgeMeaningDto,
  CreateKnowledgeMeaningRequestDto,
  UpdateKnowledgeMeaningRequestDto,
} from "@/types/knowledge-meaning";
import { knowledgeMeaningApi } from "@/api/knowledge-meaning.api";
import { showTopToast } from "@/lib/toast-helper";
import { KnowledgeUnitCollectionContext } from "./knowledge-unit-view";

interface KnowledgeMeaningViewProps {
  unit: KnowledgeUnitDto;
  collection: KnowledgeUnitCollectionContext;
  onBack: () => void;
}

export function KnowledgeMeaningView({
  unit,
  collection,
  onBack,
}: KnowledgeMeaningViewProps) {
  const [meanings, setMeanings] = useState<KnowledgeMeaningDto[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Search filter
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState<string>("");

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [selectedMeaning, setSelectedMeaning] = useState<KnowledgeMeaningDto | null>(null);
  const [editingMeaning, setEditingMeaning] = useState<KnowledgeMeaningDto | null>(null);
  const [deletingMeaning, setDeletingMeaning] = useState<KnowledgeMeaningDto | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [isParentUnitActive, setIsParentUnitActive] = useState<boolean>(unit.isActive);
  const [unfilteredMeaningCount, setUnfilteredMeaningCount] = useState<number | null>(null);

  useEffect(() => {
    setIsParentUnitActive(unit.isActive);
    setUnfilteredMeaningCount(null);
  }, [unit.id, unit.isActive]);

  // Debounce search input
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 400);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  // Fetch meanings
  const fetchMeanings = useCallback(async () => {
    try {
      setIsLoading(true);
      setErrorMessage(null);

      const data = await knowledgeMeaningApi.getKnowledgeMeanings({
        knowledgeUnitId: unit.id,
        searchTerm: debouncedSearchTerm || undefined,
      });

      // Sort by sortOrder ascending
      const sorted = Array.isArray(data)
        ? [...data].sort((a, b) => a.sortOrder - b.sortOrder)
        : [];
      setMeanings(sorted);
      if (!debouncedSearchTerm.trim()) {
        setUnfilteredMeaningCount(sorted.length);
      }
    } catch (err: any) {
      console.error("Lỗi khi tải danh sách tầng ý nghĩa:", err);
      const res = err.response?.data;
      let msg =
        res?.detail ||
        res?.title ||
        "Không thể tải danh sách ý nghĩa của đơn vị tri thức. Vui lòng thử lại.";
      setErrorMessage(msg);
      setMeanings([]);
    } finally {
      setIsLoading(false);
    }
  }, [unit.id, debouncedSearchTerm]);

  useEffect(() => {
    fetchMeanings();
  }, [fetchMeanings]);

  const handleCopyId = (id: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(id);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  // Compute next sort order for new meaning
  const nextSortOrder =
    meanings.length > 0 ? Math.max(...meanings.map((m) => m.sortOrder || 0)) + 1 : 1;

  return (
    <div className="w-full space-y-5 animate-in fade-in duration-200">
      {/* ── 1. Top Breadcrumb & Navigation Bar ── */}
      <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#151f28] shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer shrink-0"
            title="Quay lại danh sách từ vựng"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          <div>
            <div className="flex items-center gap-2 text-[11px] font-medium text-slate-500 dark:text-slate-400">
              <span className="truncate max-w-[140px]">{collection.name}</span>
              <span>/</span>
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                {unit.expression || unit.reading || "Đơn vị tri thức"}
              </span>
              <span>/</span>
              <span className="text-[#5B8267] font-semibold">Tầng ý nghĩa</span>
            </div>

            <h1 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2 mt-0.5">
              <span>{unit.expression || "(Không có biểu thức)"}</span>
              {unit.reading && (
                <span className="text-xs font-mono font-normal text-[#5B8267] dark:text-[#88be96] bg-[#5B8267]/10 px-2 py-0.5 rounded-md">
                  {unit.reading}
                </span>
              )}
            </h1>
          </div>
        </div>

        {/* Right Info Badges & Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0e161e] text-xs flex items-center gap-2">
            <span className="font-mono text-[10px] uppercase font-bold text-blue-600 dark:text-blue-400">
              {unit.knowledgeType}
            </span>
            <span className="text-slate-300 dark:text-slate-700">|</span>
            <span className="text-slate-500 dark:text-slate-400 font-mono text-[11px]">
              {meanings.length} tầng ý nghĩa
            </span>
          </div>

          <button
            type="button"
            onClick={() => fetchMeanings()}
            disabled={isLoading}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors disabled:opacity-50 cursor-pointer"
            title="Làm mới dữ liệu"
          >
            <RefreshCw className={cn("w-4 h-4", isLoading && "animate-spin text-[#5B8267]")} />
          </button>

          <button
            type="button"
            onClick={() => setIsCreateModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#5B8267] hover:bg-[#4d6f57] text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
            title="Thêm ý nghĩa mới cho từ vựng"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Thêm ý nghĩa</span>
          </button>
        </div>
      </div>

      {/* ── 2. Filters & Search Bar ── */}
      <div className="p-3.5 rounded-2xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#151f28] shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Tìm theo ý nghĩa hoặc giải nghĩa tiếng Nhật..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-8 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#5B8267] focus:ring-1 focus:ring-[#5B8267] transition-all"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="text-[11px] text-slate-400 self-end sm:self-center font-medium">
          Quản lý các định nghĩa, tầng ngữ nghĩa và ngữ cảnh sử dụng
        </div>
      </div>

      {/* ── 3. Error Banner ── */}
      {errorMessage && (
        <div className="p-4 rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/90 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200 text-xs flex items-center justify-between gap-3 animate-in fade-in">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => fetchMeanings()}
            className="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold text-[11px] cursor-pointer"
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
            Đang tải danh sách ý nghĩa...
          </span>
        </div>
      )}

      {/* ── 5. Empty State ── */}
      {!isLoading && !errorMessage && meanings.length === 0 && (
        <div className="py-16 text-center rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 bg-white/50 dark:bg-[#151f28]/40 p-8 space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#5B8267]/10 text-[#5B8267] flex items-center justify-center mx-auto">
            <Languages className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Chưa có tầng ý nghĩa nào
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            {debouncedSearchTerm
              ? `Không tìm thấy ý nghĩa nào phù hợp với từ khóa "${debouncedSearchTerm}".`
              : "Từ vựng này hiện chưa có định nghĩa hoặc tầng ý nghĩa nào. Bạn có thể thêm tầng ý nghĩa đầu tiên bằng nút bên dưới."}
          </p>
          <button
            type="button"
            onClick={() => setIsCreateModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5B8267] hover:bg-[#4d6f57] text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm ý nghĩa đầu tiên</span>
          </button>
        </div>
      )}

      {/* ── 6. Meaning Cards Grid ── */}
      {!isLoading && meanings.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {meanings.map((item, index) => {
            const isCopied = copiedId === item.id;

            return (
              <div
                key={item.id}
                className="group p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#151f28] hover:border-[#5B8267]/50 dark:hover:border-[#5B8267]/50 shadow-xs hover:shadow-md transition-all flex flex-col justify-between gap-4"
              >
                <div className="space-y-3.5">
                  {/* Top Bar: Sort Order & Badges */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-xs font-bold bg-[#5B8267]/15 text-[#5B8267] border border-[#5B8267]/30">
                        <Hash className="w-3 h-3" />
                        <span>Thứ tự #{item.sortOrder}</span>
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">
                        Mục #{index + 1}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setSelectedMeaning(item)}
                        className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] font-semibold text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
                      >
                        Chi tiết
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingMeaning(item)}
                        className="p-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-blue-50 dark:hover:bg-blue-950/40 text-slate-600 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400 transition-colors cursor-pointer"
                        title="Chỉnh sửa tầng ý nghĩa"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingMeaning(item)}
                        className="p-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
                        title="Xóa tầng ý nghĩa"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Primary Meaning */}
                  <div className="space-y-1">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Ý nghĩa chính
                    </span>
                    <div className="text-base font-bold text-slate-900 dark:text-white leading-snug">
                      {item.meaning || "(Chưa có ý nghĩa)"}
                    </div>
                  </div>

                  {/* Japanese Meaning (日本語の語義) */}
                  {item.japaneseMeaning && (
                    <div className="p-3 rounded-xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-800/40 space-y-1">
                      <div className="text-[10px] font-semibold text-amber-700 dark:text-amber-300 flex items-center gap-1">
                        <Sparkles className="w-3 h-3" />
                        <span>Giải nghĩa bằng tiếng Nhật (日本語の語義):</span>
                      </div>
                      <div className="text-xs text-amber-900 dark:text-amber-100 font-sans leading-relaxed">
                        {item.japaneseMeaning}
                      </div>
                    </div>
                  )}

                  {/* Description / Context Note */}
                  {item.description && (
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0e161e] border border-slate-200/80 dark:border-slate-800 space-y-1">
                      <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                        <AlignLeft className="w-3 h-3 text-[#5B8267]" />
                        <span>Ghi chú ngữ cảnh / Mô tả:</span>
                      </div>
                      <div className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                        {item.description}
                      </div>
                    </div>
                  )}
                </div>

                {/* Footer Bar */}
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
                  <button
                    type="button"
                    onClick={() => handleCopyId(item.id)}
                    className="inline-flex items-center gap-1 hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer"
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

                  <span className="text-[11px] font-medium text-slate-500">
                    Thứ tự hiển thị: <strong>{item.sortOrder}</strong>
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── 8. Modal Thêm Tầng Ý Nghĩa Mới ── */}
      {isCreateModalOpen && (
        <CreateKnowledgeMeaningModal
          parentUnit={{ ...unit, isActive: isParentUnitActive }}
          defaultSortOrder={nextSortOrder}
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          onSuccess={(msg) => {
            setIsCreateModalOpen(false);
            setIsParentUnitActive(false);
            setUnfilteredMeaningCount((c) => (c !== null ? c + 1 : c));
            showTopToast(msg || "Thêm tầng ý nghĩa thành công!", "success");
            fetchMeanings();
          }}
        />
      )}

      {/* ── 9. Detail Inspector Modal for KnowledgeMeaningDto ── */}
      {selectedMeaning && (
        <KnowledgeMeaningDetailModal
          meaning={selectedMeaning}
          parentUnit={unit}
          isOpen={!!selectedMeaning}
          onClose={() => setSelectedMeaning(null)}
          onEdit={(m) => {
            setSelectedMeaning(null);
            setEditingMeaning(m);
          }}
          onDelete={(m) => {
            setSelectedMeaning(null);
            setDeletingMeaning(m);
          }}
        />
      )}

      {/* ── 10. Modal Chỉnh Sửa Tầng Ý Nghĩa ── */}
      {editingMeaning && (
        <EditKnowledgeMeaningModal
          meaning={editingMeaning}
          parentUnit={unit}
          isOpen={!!editingMeaning}
          onClose={() => setEditingMeaning(null)}
          onSuccess={(msg) => {
            setEditingMeaning(null);
            showTopToast(msg || "Cập nhật tầng ý nghĩa thành công!", "success");
            fetchMeanings();
          }}
        />
      )}

      {/* ── 11. Modal Xóa Tầng Ý Nghĩa ── */}
      {deletingMeaning && (() => {
        const isLastActiveMeaning = debouncedSearchTerm.trim()
          ? unfilteredMeaningCount === 1
          : meanings.length === 1;
        return (
          <DeleteKnowledgeMeaningModal
            meaning={deletingMeaning}
            isLastMeaning={isLastActiveMeaning}
            parentUnitActive={isParentUnitActive}
            isOpen={!!deletingMeaning}
            onClose={() => setDeletingMeaning(null)}
            onSuccess={(msg) => {
              setDeletingMeaning(null);
              setUnfilteredMeaningCount((c) => (c !== null ? Math.max(0, c - 1) : c));
              if (isLastActiveMeaning) {
                setIsParentUnitActive(false);
              }
              showTopToast(msg || "Xóa tầng ý nghĩa thành công!", "success");
              fetchMeanings();
            }}
          />
        );
      })()}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Subcomponent: Modal Thêm Tầng Ý Nghĩa Mới
// ─────────────────────────────────────────────────────────────

interface CreateMeaningModalProps {
  parentUnit: KnowledgeUnitDto;
  defaultSortOrder: number;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (message?: string) => void;
}

function CreateKnowledgeMeaningModal({
  parentUnit,
  defaultSortOrder,
  isOpen,
  onClose,
  onSuccess,
}: CreateMeaningModalProps) {
  const [sortOrder, setSortOrder] = useState<number>(defaultSortOrder);
  const [meaning, setMeaning] = useState<string>("");
  const [japaneseMeaning, setJapaneseMeaning] = useState<string>("");
  const [description, setDescription] = useState<string>("");

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!meaning.trim()) {
      setErrorBanner("Vui lòng nhập nội dung ý nghĩa chính.");
      return;
    }
    if (!japaneseMeaning.trim()) {
      setErrorBanner("Vui lòng nhập giải nghĩa bằng tiếng Nhật.");
      return;
    }
    if (isNaN(sortOrder) || sortOrder < 1) {
      setErrorBanner("Thứ tự hiển thị phải là số nguyên dương lớn hơn 0.");
      return;
    }

    try {
      setIsSubmitting(true);
      setErrorBanner(null);

      const payload: CreateKnowledgeMeaningRequestDto = {
        knowledgeUnitId: parentUnit.id,
        sortOrder: Number(sortOrder),
        meaning: meaning.trim() || null,
        japaneseMeaning: japaneseMeaning.trim(),
        description: description.trim() || null,
      };

      await knowledgeMeaningApi.createKnowledgeMeaning(payload);
      onSuccess(`Đã thêm tầng ý nghĩa "${meaning.trim()}" thành công!`);
    } catch (err: any) {
      console.error("Lỗi khi thêm tầng ý nghĩa:", err);
      const res = err.response?.data;
      let msg = "Không thể thêm tầng ý nghĩa. Vui lòng kiểm tra lại.";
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
            <div className="w-8 h-8 rounded-xl bg-[#5B8267]/15 text-[#5B8267] flex items-center justify-center">
              <Plus className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Thêm tầng ý nghĩa mới
              </h3>
              <p className="text-[11px] text-slate-400">
                Định nghĩa ngữ nghĩa và ngữ cảnh giải thích cho từ vựng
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

          {/* Parent Unit Context (Readonly) */}
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0e161e] border border-slate-200/80 dark:border-slate-800 space-y-1">
            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-[#5B8267]" />
              <span>Gán cho từ vựng:</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-slate-900 dark:text-white">
                {parentUnit.expression || "(Không có biểu thức)"}
              </span>
              {parentUnit.reading && (
                <span className="text-xs font-mono text-[#5B8267] dark:text-[#88be96]">
                  ({parentUnit.reading})
                </span>
              )}
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300">
                {parentUnit.knowledgeType}
              </span>
            </div>
          </div>

          {parentUnit.isActive && (
            <div className="p-3 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/90 dark:bg-amber-950/35 text-amber-800 dark:text-amber-200 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div className="text-[11px] leading-relaxed">
                Từ vựng này đang <span className="font-semibold">Hoạt động</span>. Việc thêm tầng ý nghĩa mới sẽ tự động chuyển từ vựng sang trạng thái <span className="font-semibold">Chưa kích hoạt</span> cho đến khi tầng ý nghĩa mới có ít nhất 1 câu hỏi Published & Active.
              </div>
            </div>
          )}

          {/* Sort Order */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-700 dark:text-slate-300 block">
              Thứ tự hiển thị <span className="text-rose-500">*</span>
            </label>
            <input
              type="number"
              min={1}
              required
              value={sortOrder}
              onChange={(e) => setSortOrder(parseInt(e.target.value) || 1)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267] focus:ring-1 focus:ring-[#5B8267]"
            />
            <p className="text-[11px] text-slate-400">
              Số thứ tự ưu tiên hiển thị (1, 2, 3...) khi từ vựng có nhiều nghĩa khác nhau.
            </p>
          </div>

          {/* Primary Meaning */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-700 dark:text-slate-300 block">
              Ý nghĩa chính (Định nghĩa tiếng Việt/tiếng Anh) <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={2}
              required
              placeholder="VD: Phát triển, mở rộng (phần mềm, công nghệ...)"
              value={meaning}
              onChange={(e) => setMeaning(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#5B8267] focus:ring-1 focus:ring-[#5B8267] resize-none"
            />
          </div>

          {/* Japanese Meaning (日本語の語義) */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-700 dark:text-slate-300 block">
              Giải nghĩa bằng tiếng Nhật <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={2}
              required
              placeholder="VD: 新しいものや技術を作り出すこと。実用化すること。"
              value={japaneseMeaning}
              onChange={(e) => setJapaneseMeaning(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#5B8267] focus:ring-1 focus:ring-[#5B8267] resize-none font-sans"
            />
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-700 dark:text-slate-300 block">
              Mô tả chi tiết / Ghi chú ngữ cảnh (Tùy chọn)
            </label>
            <textarea
              rows={2}
              placeholder="VD: Thường dùng trong ngành công nghệ thông tin hoặc kinh tế..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#5B8267] focus:ring-1 focus:ring-[#5B8267] resize-none"
            />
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
              disabled={isSubmitting || !meaning.trim() || !japaneseMeaning.trim()}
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
                  <span>Thêm ý nghĩa</span>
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
// Subcomponent: Detail Inspector for KnowledgeMeaningDto
// ─────────────────────────────────────────────────────────────

interface MeaningDetailModalProps {
  meaning: KnowledgeMeaningDto;
  parentUnit: KnowledgeUnitDto;
  isOpen: boolean;
  onClose: () => void;
  onEdit?: (meaning: KnowledgeMeaningDto) => void;
  onDelete?: (meaning: KnowledgeMeaningDto) => void;
}

function KnowledgeMeaningDetailModal({
  meaning,
  parentUnit,
  isOpen,
  onClose,
  onEdit,
  onDelete,
}: MeaningDetailModalProps) {
  const [showRawJson, setShowRawJson] = useState<boolean>(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  if (!isOpen) return null;

  const copyText = (text: string, key: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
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
              <Languages className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Chi tiết tầng ý nghĩa
              </h3>
              <p className="text-[11px] text-[#5B8267]">
                Thứ tự #{meaning.sortOrder}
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
          {/* Parent Unit Header */}
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0e161e] border border-slate-200/80 dark:border-slate-800 space-y-1">
            <span className="text-[10px] font-semibold text-slate-400 block">
              Thuộc về từ vựng:
            </span>
            <div className="flex items-center gap-2">
              <span className="text-base font-bold text-slate-900 dark:text-white">
                {parentUnit.expression || "(Không có biểu thức)"}
              </span>
              {parentUnit.reading && (
                <span className="text-xs font-mono text-[#5B8267]">
                  ({parentUnit.reading})
                </span>
              )}
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300">
                {parentUnit.knowledgeType}
              </span>
            </div>
          </div>

          {/* Meaning Content */}
          <div className="p-4 rounded-xl bg-gradient-to-br from-slate-50 to-slate-100/70 dark:from-[#0e161e] dark:to-[#131c24] border border-slate-200/80 dark:border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Ý nghĩa định nghĩa
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-[#5B8267]/15 text-[#5B8267]">
                <Hash className="w-3 h-3" />
                <span>Thứ tự #{meaning.sortOrder}</span>
              </span>
            </div>
            <div className="text-lg font-bold text-slate-900 dark:text-white leading-relaxed">
              {meaning.meaning || "(Chưa có ý nghĩa)"}
            </div>
          </div>

          {/* Japanese Meaning */}
          {meaning.japaneseMeaning && (
            <div className="p-3.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-800/50 space-y-1.5">
              <span className="text-[10px] font-bold text-amber-800 dark:text-amber-300 uppercase tracking-wider block">
                Giải nghĩa bằng tiếng Nhật (日本語の語義)
              </span>
              <p className="text-xs text-amber-950 dark:text-amber-100 leading-relaxed font-sans">
                {meaning.japaneseMeaning}
              </p>
            </div>
          )}

          {/* Description */}
          {meaning.description && (
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0e161e] border border-slate-200/80 dark:border-slate-800 space-y-1.5">
              <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
                Mô tả chi tiết / Ngữ cảnh sử dụng
              </span>
              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                {meaning.description}
              </p>
            </div>
          )}

          {/* Metadata */}
          <div className="p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0e161e] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-slate-400 font-medium">Mã tầng ý nghĩa:</span>
              <button
                type="button"
                onClick={() => copyText(meaning.id, "meaningId")}
                className="font-mono text-[10px] text-slate-600 dark:text-slate-300 hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <span>{meaning.id}</span>
                {copiedKey === "meaningId" ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
              </button>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400 font-medium">Mã từ vựng:</span>
              <span className="font-mono text-[10px] text-slate-500 select-all">{meaning.knowledgeUnitId}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400 font-medium">Thứ tự hiển thị:</span>
              <span className="font-mono text-xs font-bold text-[#5B8267]">{meaning.sortOrder}</span>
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
                  onClick={() => copyText(JSON.stringify(meaning, null, 2), "json")}
                  className="absolute top-2 right-2 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] inline-flex items-center gap-1 cursor-pointer"
                >
                  {copiedKey === "json" ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedKey === "json" ? "Đã chép" : "Sao chép JSON"}</span>
                </button>
                <pre className="pr-16 leading-relaxed">{JSON.stringify(meaning, null, 2)}</pre>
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
                onClick={() => onDelete(meaning)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-rose-200 dark:border-rose-900/50 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 dark:text-rose-400 text-xs font-semibold transition-colors cursor-pointer"
                title="Xóa tầng ý nghĩa"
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
                onClick={() => onEdit(meaning)}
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
// Subcomponent: Modal Chỉnh Sửa Tầng Ý Nghĩa (PUT)
// ─────────────────────────────────────────────────────────────

interface EditMeaningModalProps {
  meaning: KnowledgeMeaningDto;
  parentUnit: KnowledgeUnitDto;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (message?: string) => void;
}

function EditKnowledgeMeaningModal({
  meaning,
  parentUnit,
  isOpen,
  onClose,
  onSuccess,
}: EditMeaningModalProps) {
  const [sortOrder, setSortOrder] = useState<number>(meaning.sortOrder || 1);
  const [meaningText, setMeaningText] = useState<string>(meaning.meaning || "");
  const [japaneseMeaning, setJapaneseMeaning] = useState<string>(meaning.japaneseMeaning || "");
  const [description, setDescription] = useState<string>(meaning.description || "");

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!meaningText.trim()) {
      setErrorBanner("Vui lòng nhập nội dung ý nghĩa chính.");
      return;
    }
    if (!japaneseMeaning.trim()) {
      setErrorBanner("Vui lòng nhập giải nghĩa bằng tiếng Nhật.");
      return;
    }
    if (isNaN(sortOrder) || sortOrder < 1) {
      setErrorBanner("Thứ tự hiển thị phải là số nguyên dương lớn hơn 0.");
      return;
    }

    try {
      setIsSubmitting(true);
      setErrorBanner(null);

      const payload: UpdateKnowledgeMeaningRequestDto = {
        sortOrder: Number(sortOrder),
        meaning: meaningText.trim() || null,
        japaneseMeaning: japaneseMeaning.trim(),
        description: description.trim() || null,
      };

      await knowledgeMeaningApi.updateKnowledgeMeaning(meaning.id, payload);
      onSuccess(`Đã cập nhật tầng ý nghĩa thành công!`);
    } catch (err: any) {
      console.error("Lỗi khi cập nhật tầng ý nghĩa:", err);
      const res = err.response?.data;
      let msg = "Không thể cập nhật tầng ý nghĩa. Vui lòng kiểm tra lại.";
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
                Chỉnh sửa tầng ý nghĩa
              </h3>
              <p className="text-[11px] text-blue-600 dark:text-blue-400">
                Thứ tự #{meaning.sortOrder}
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

          {/* Parent Unit Context (Readonly) */}
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0e161e] border border-slate-200/80 dark:border-slate-800 space-y-1">
            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-[#5B8267]" />
              <span>Gán cho từ vựng:</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-slate-900 dark:text-white">
                {parentUnit.expression || "(Không có biểu thức)"}
              </span>
              {parentUnit.reading && (
                <span className="text-xs font-mono text-[#5B8267] dark:text-[#88be96]">
                  ({parentUnit.reading})
                </span>
              )}
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300">
                {parentUnit.knowledgeType}
              </span>
            </div>
          </div>

          {/* Sort Order */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-700 dark:text-slate-300 block">
              Thứ tự hiển thị <span className="text-rose-500">*</span>
            </label>
            <input
              type="number"
              min={1}
              required
              value={sortOrder}
              onChange={(e) => setSortOrder(parseInt(e.target.value) || 1)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267] focus:ring-1 focus:ring-[#5B8267]"
            />
            <p className="text-[11px] text-slate-400">
              Số thứ tự ưu tiên hiển thị (1, 2, 3...) khi từ vựng có nhiều nghĩa khác nhau.
            </p>
          </div>

          {/* Primary Meaning */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-700 dark:text-slate-300 block">
              Ý nghĩa chính (Định nghĩa tiếng Việt/tiếng Anh) <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={2}
              required
              placeholder="VD: Phát triển, mở rộng (phần mềm, công nghệ...)"
              value={meaningText}
              onChange={(e) => setMeaningText(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#5B8267] focus:ring-1 focus:ring-[#5B8267] resize-none"
            />
          </div>

          {/* Japanese Meaning (日本語の語義) */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-700 dark:text-slate-300 block">
              Giải nghĩa bằng tiếng Nhật <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={2}
              required
              placeholder="VD: 新しいものや技術を作り出すこと。実用化すること。"
              value={japaneseMeaning}
              onChange={(e) => setJapaneseMeaning(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#5B8267] focus:ring-1 focus:ring-[#5B8267] resize-none font-sans"
            />
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-700 dark:text-slate-300 block">
              Mô tả chi tiết / Ghi chú ngữ cảnh (Tùy chọn)
            </label>
            <textarea
              rows={2}
              placeholder="VD: Thường dùng trong ngành công nghệ thông tin hoặc kinh tế..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#5B8267] focus:ring-1 focus:ring-[#5B8267] resize-none"
            />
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
              disabled={isSubmitting || !meaningText.trim() || !japaneseMeaning.trim()}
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
// Subcomponent: Modal Xóa Tầng Ý Nghĩa (DELETE)
// ─────────────────────────────────────────────────────────────

interface DeleteMeaningModalProps {
  meaning: KnowledgeMeaningDto;
  isLastMeaning?: boolean;
  parentUnitActive?: boolean;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (message?: string) => void;
}

function DeleteKnowledgeMeaningModal({
  meaning,
  isLastMeaning = false,
  parentUnitActive = false,
  isOpen,
  onClose,
  onSuccess,
}: DeleteMeaningModalProps) {
  const [isDeleting, setIsDeleting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleDelete = async () => {
    try {
      setIsDeleting(true);
      setErrorMessage(null);
      await knowledgeMeaningApi.deleteKnowledgeMeaning(meaning.id);
      onSuccess(`Đã xóa tầng ý nghĩa thành công!`);
    } catch (err: any) {
      console.error("Lỗi khi xóa tầng ý nghĩa:", err);
      const res = err.response?.data;
      let msg = "Không thể xóa tầng ý nghĩa này. Vui lòng thử lại.";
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
              Xác nhận xóa tầng ý nghĩa
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Bạn có chắc chắn muốn xóa tầng ý nghĩa sau khỏi từ vựng? Hành động này không thể hoàn tác.
            </p>
          </div>
        </div>

        {/* Target preview */}
        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0e161e] border border-slate-200/80 dark:border-slate-800 space-y-1.5 text-xs">
          <div className="flex items-center gap-1.5 font-bold text-[#5B8267]">
            <Hash className="w-3 h-3" />
            <span>Thứ tự #{meaning.sortOrder}</span>
          </div>
          <div className="font-semibold text-slate-800 dark:text-slate-200 text-sm">
            {meaning.meaning || "(Không có nội dung ý nghĩa)"}
          </div>
          {meaning.japaneseMeaning && (
            <div className="text-[11px] text-amber-700 dark:text-amber-300 font-sans">
              {meaning.japaneseMeaning}
            </div>
          )}
        </div>

        {isLastMeaning && parentUnitActive && (
          <div className="p-3 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/90 dark:bg-amber-950/35 text-amber-800 dark:text-amber-200 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="text-[11px] leading-relaxed">
              Đây là tầng ý nghĩa cuối cùng. Khi xóa, từ vựng sẽ tự động chuyển sang trạng thái <span className="font-semibold">Chưa kích hoạt</span>.
            </div>
          </div>
        )}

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

