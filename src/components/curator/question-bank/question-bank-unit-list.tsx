"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import {
  Search,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Filter,
  X,
  RotateCcw,
  Languages,
  CheckCircle2,
} from "lucide-react";
import { KnowledgeUnitDto, KnowledgeUnitDtoPaginatedList } from "@/types/knowledge-unit";
import { knowledgeUnitApi } from "@/api/knowledge-unit.api";

interface QuestionBankUnitListProps {
  collectionId: string | null;
  selectedUnit: KnowledgeUnitDto | null;
  onSelectUnit: (unit: KnowledgeUnitDto) => void;
  refreshKey?: number;
  onUnitSynced?: (unit: KnowledgeUnitDto) => void;
}

const TYPE_OPTIONS = [
  { value: "all", label: "Tất cả dạng" },
  { value: "Word", label: "Từ vựng" },
  { value: "Collocation", label: "Cụm từ" },
  { value: "Grammar", label: "Mẫu ngữ pháp" },
];

export const QuestionBankUnitList: React.FC<QuestionBankUnitListProps> = ({
  collectionId,
  selectedUnit,
  onSelectUnit,
  refreshKey = 0,
  onUnitSynced,
}) => {
  const [data, setData] = useState<KnowledgeUnitDtoPaginatedList | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const selectedUnitRef = useRef(selectedUnit);
  const onSelectUnitRef = useRef(onSelectUnit);
  const onUnitSyncedRef = useRef(onUnitSynced);
  selectedUnitRef.current = selectedUnit;
  onSelectUnitRef.current = onSelectUnit;
  onUnitSyncedRef.current = onUnitSynced;

  // Filters & Pagination
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [debouncedSearch, setDebouncedSearch] = useState<string>("");
  const [selectedType, setSelectedType] = useState<string>("all");
  const [pageNumber, setPageNumber] = useState<number>(1);
  const pageSize = 12;

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm);
      setPageNumber(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const loadUnits = useCallback(async () => {
    if (!collectionId) {
      setData(null);
      return;
    }
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const res = await knowledgeUnitApi.getKnowledgeUnits({
        knowledgeCollectionId: collectionId,
        pageNumber,
        pageSize,
        searchTerm: debouncedSearch.trim() || undefined,
        type: selectedType !== "all" ? selectedType : undefined,
      });
      setData(res);

      // Auto-select first unit if none selected or previous selection no longer in list
      if (res.items && res.items.length > 0) {
        const currentSelected = selectedUnitRef.current;
        const matched = currentSelected
          ? res.items.find((u) => u.id === currentSelected.id)
          : undefined;
        if (!matched) {
          onSelectUnitRef.current(res.items[0]);
        } else if (matched.isActive !== currentSelected?.isActive) {
          onUnitSyncedRef.current?.(matched);
        }
      }
    } catch (err: any) {
      console.error("Lỗi khi tải danh sách Đơn vị Tri thức:", err);
      setErrorMsg("Không thể tải danh sách từ vựng của bộ sưu tập này.");
    } finally {
      setIsLoading(false);
    }
  }, [collectionId, pageNumber, pageSize, debouncedSearch, selectedType, refreshKey]);

  useEffect(() => {
    loadUnits();
  }, [loadUnits]);

  const units = data?.items || [];
  const totalCount = data?.totalCount || 0;
  const totalPages = data?.totalPages || 1;

  return (
    <div className="rounded-xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 p-4 shadow-xs flex flex-col h-[680px]">
      {/* 1. Header: Step 2 & Search */}
      <div className="space-y-3 pb-3 border-b border-slate-100 dark:border-slate-800/80">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md bg-[#5B8267]/12 dark:bg-[#5B8267]/25 text-[#3d654a] dark:text-[#b5dec0] flex items-center justify-center shrink-0">
              <Languages className="w-3.5 h-3.5" />
            </div>
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
              Bước 2: Chọn Từ vựng / Ngữ pháp
            </span>
          </div>
          <span className="text-[11px] font-mono font-medium px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
            {totalCount} mục
          </span>
        </div>

        {/* Search & Filter inputs */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400 pointer-events-none" />
            <input
              type="text"
              placeholder="Tìm theo Kanji, cách đọc..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-8 pr-7 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-[#5B8267]"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm("")}
                className="absolute right-2 top-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          <select
            value={selectedType}
            onChange={(e) => {
              setSelectedType(e.target.value);
              setPageNumber(1);
            }}
            className="text-xs px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#5B8267] cursor-pointer"
          >
            {TYPE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 2. Unit List Body */}
      <div className="flex-1 overflow-y-auto py-2 space-y-1.5 divide-y divide-slate-100 dark:divide-slate-800/40 pr-1">
        {isLoading ? (
          <div className="space-y-2 py-2 animate-pulse">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="p-3 rounded-lg bg-slate-100 dark:bg-slate-800/60 space-y-2">
                <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-1/3" />
                <div className="h-3 bg-slate-200 dark:bg-slate-700 rounded w-1/2" />
              </div>
            ))}
          </div>
        ) : errorMsg ? (
          <div className="p-4 text-center text-xs text-rose-500 space-y-2">
            <p>{errorMsg}</p>
            <button
              type="button"
              onClick={loadUnits}
              className="text-[#5B8267] hover:underline font-semibold cursor-pointer"
            >
              Thử lại
            </button>
          </div>
        ) : units.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400 dark:text-slate-500 space-y-2">
            <BookOpen className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
            <p>Không tìm thấy từ vựng nào trong bộ sưu tập này.</p>
          </div>
        ) : (
          units.map((unit) => {
            const isSelected = selectedUnit?.id === unit.id;
            return (
              <div
                key={unit.id}
                onClick={() => onSelectUnit(unit)}
                className={`pt-2.5 pb-2.5 px-3 rounded-xl transition-all cursor-pointer flex items-center justify-between gap-3 ${
                  isSelected
                    ? "bg-[#5B8267]/10 border border-[#5B8267]/40 ring-1 ring-[#5B8267]/20 shadow-xs"
                    : "hover:bg-slate-50 dark:hover:bg-[#1c2936] border border-transparent"
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="font-japanese font-bold text-sm sm:text-base text-slate-900 dark:text-slate-100 tracking-wide flex items-baseline gap-1.5 flex-wrap">
                    <span>{unit.expression || "(Chưa có từ)"}</span>
                    {unit.reading && (
                      <span className="text-xs font-normal text-slate-500 dark:text-slate-400 font-sans">
                        ({unit.reading})
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                      {unit.knowledgeType || "Word"}
                    </span>
                    <span
                      className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${
                        unit.isActive
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/50"
                          : "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700"
                      }`}
                    >
                      {unit.isActive ? "Hoạt động" : "Chưa kích hoạt"}
                    </span>
                    {unit.sourceType === "OovDetected" && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-900/40">
                        Từ mới OOV
                      </span>
                    )}
                  </div>
                </div>

                <div className="shrink-0">
                  {isSelected ? (
                    <div className="w-5 h-5 rounded-full bg-[#5B8267] text-white flex items-center justify-center shadow-xs">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    </div>
                  ) : (
                    <div className="w-2 h-2 rounded-full bg-slate-300 dark:bg-slate-700" />
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* 3. Pagination Footer */}
      {totalPages > 1 && (
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
          <span>
            Trang {pageNumber} / {totalPages}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={pageNumber <= 1 || isLoading}
              onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors cursor-pointer"
              title="Trang trước"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={pageNumber >= totalPages || isLoading}
              onClick={() => setPageNumber((p) => Math.min(totalPages, p + 1))}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors cursor-pointer"
              title="Trang sau"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
