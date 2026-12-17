"use client";

import React from "react";
import { FolderKanban, Layers, Award, RotateCcw, Filter } from "lucide-react";
import { cn } from "@/lib/utils";
import { FacetOption } from "@/lib/srs-vocabulary-filter";

interface SrsVocabularyFilterBarProps {
  collectionFacets: FacetOption[];
  knowledgeTypeFacets: FacetOption[];
  jlptFacets: FacetOption[];
  selectedCollectionId: string;
  selectedKnowledgeType: string;
  selectedJlptLevel: string;
  onChangeCollectionId: (value: string) => void;
  onChangeKnowledgeType: (value: string) => void;
  onChangeJlptLevel: (value: string) => void;
  onResetFilters: () => void;
  totalCount: number;
  filteredCount: number;
}

export function SrsVocabularyFilterBar({
  collectionFacets,
  knowledgeTypeFacets,
  jlptFacets,
  selectedCollectionId,
  selectedKnowledgeType,
  selectedJlptLevel,
  onChangeCollectionId,
  onChangeKnowledgeType,
  onChangeJlptLevel,
  onResetFilters,
  totalCount,
  filteredCount,
}: SrsVocabularyFilterBarProps) {
  const activeFilterCount =
    (selectedCollectionId !== "ALL" ? 1 : 0) +
    (selectedKnowledgeType !== "ALL" ? 1 : 0) +
    (selectedJlptLevel !== "ALL" ? 1 : 0);

  return (
    <div className="rounded-2xl border border-slate-200/80 dark:border-slate-700/70 bg-white/80 dark:bg-[#121922]/90 backdrop-blur-sm p-3.5 sm:p-4 space-y-3 shadow-xs">
      {/* Row 1: Collection select + active summary / reset */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-0">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-300 shrink-0">
            <FolderKanban className="w-3.5 h-3.5 text-[#5B8267]" />
            <span>Collection:</span>
          </div>
          <select
            aria-label="Lọc theo collection"
            value={selectedCollectionId}
            onChange={(e) => onChangeCollectionId(e.target.value)}
            className="min-w-[210px] max-w-full sm:max-w-xs px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-[#151f28] text-xs font-semibold leading-normal text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 focus:border-[#5B8267] transition-all cursor-pointer"
          >
            <option value="ALL">Tất cả collection ({totalCount})</option>
            {collectionFacets.map((facet) => (
              <option key={facet.value} value={facet.value}>
                {facet.code ? `[${facet.code}] ` : ""}
                {facet.label} ({facet.count})
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
            <Filter className="w-3 h-3 text-[#5B8267]" />
            Khớp {filteredCount}/{totalCount} mục
          </span>
          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#5B8267]/12 text-[#3d654a] dark:bg-[#5B8267]/25 dark:text-[#b5dec0] hover:bg-[#5B8267]/20 transition-colors"
            >
              <RotateCcw className="w-3 h-3" />
              Đặt lại ({activeFilterCount})
            </button>
          )}
        </div>
      </div>

      {/* Row 2: Knowledge Unit Type + JLPT pills */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800/80">
        {knowledgeTypeFacets.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500 dark:text-slate-400 mr-1">
              <Layers className="w-3 h-3 text-[#5B8267]" />
              Loại:
            </span>
            <button
              type="button"
              onClick={() => onChangeKnowledgeType("ALL")}
              className={cn(
                "px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all border",
                selectedKnowledgeType === "ALL"
                  ? "bg-[#5B8267] text-white border-[#5B8267] shadow-xs"
                  : "bg-slate-50 dark:bg-[#151f28] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-[#5B8267]/40"
              )}
            >
              Tất cả
            </button>
            {knowledgeTypeFacets.map((facet) => {
              const active = selectedKnowledgeType === facet.value;
              return (
                <button
                  key={facet.value}
                  type="button"
                  onClick={() =>
                    onChangeKnowledgeType(active ? "ALL" : facet.value)
                  }
                  className={cn(
                    "px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all border",
                    active
                      ? "bg-[#5B8267] text-white border-[#5B8267] shadow-xs"
                      : "bg-slate-50 dark:bg-[#151f28] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-[#5B8267]/40"
                  )}
                >
                  {facet.label}{" "}
                  <span className={cn("opacity-75", active && "opacity-90")}>
                    ({facet.count})
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {jlptFacets.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500 dark:text-slate-400 mr-1">
              <Award className="w-3 h-3 text-amber-500" />
              JLPT:
            </span>
            <button
              type="button"
              onClick={() => onChangeJlptLevel("ALL")}
              className={cn(
                "px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all border",
                selectedJlptLevel === "ALL"
                  ? "bg-slate-800 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-800 dark:border-slate-100"
                  : "bg-slate-50 dark:bg-[#151f28] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-400"
              )}
            >
              Tất cả
            </button>
            {jlptFacets.map((facet) => {
              const active = selectedJlptLevel === facet.value;
              return (
                <button
                  key={facet.value}
                  type="button"
                  onClick={() => onChangeJlptLevel(active ? "ALL" : facet.value)}
                  className={cn(
                    "px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all border",
                    active
                      ? "bg-amber-500 text-white border-amber-500 shadow-xs"
                      : "bg-slate-50 dark:bg-[#151f28] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-amber-400/60"
                  )}
                >
                  {facet.label} ({facet.count})
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
