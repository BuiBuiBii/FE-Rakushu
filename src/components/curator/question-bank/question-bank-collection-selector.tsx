"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  FolderTree,
  Search,
  ChevronDown,
  Layers,
  Sparkles,
  Check,
  RotateCcw,
  BookOpen,
  Filter,
} from "lucide-react";
import { KnowledgeCollectionDto } from "@/types/knowledge-collection";
import { knowledgeCollectionApi } from "@/api/knowledge-collection.api";

interface QuestionBankCollectionSelectorProps {
  selectedCollection: KnowledgeCollectionDto | null;
  onSelectCollection: (col: KnowledgeCollectionDto) => void;
}

export const QuestionBankCollectionSelector: React.FC<QuestionBankCollectionSelectorProps> = ({
  selectedCollection,
  onSelectCollection,
}) => {
  const [collections, setCollections] = useState<KnowledgeCollectionDto[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>("");

  const loadCollections = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await knowledgeCollectionApi.getKnowledgeCollections({
        pageSize: 100,
        active: "true",
      });
      const items = res.items || [];
      setCollections(items);
      // Auto-select first collection if none selected and items exist
      if (!selectedCollection && items.length > 0) {
        onSelectCollection(items[0]);
      }
    } catch (err) {
      console.error("Lỗi khi tải danh sách Bộ sưu tập Tri thức:", err);
    } finally {
      setIsLoading(false);
    }
  }, [selectedCollection, onSelectCollection]);

  useEffect(() => {
    loadCollections();
  }, [loadCollections]);

  // Filter collections by search query
  const filteredCollections = useMemo(() => {
    if (!searchQuery.trim()) return collections;
    const q = searchQuery.toLowerCase().trim();
    return collections.filter(
      (c) =>
        (c.name && c.name.toLowerCase().includes(q)) ||
        (c.code && c.code.toLowerCase().includes(q)) ||
        (c.description && c.description.toLowerCase().includes(q))
    );
  }, [collections, searchQuery]);

  return (
    <div className="rounded-xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 p-4 shadow-xs space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#5B8267]/10 dark:bg-[#5B8267]/20 text-[#5B8267] dark:text-[#8cb898] flex items-center justify-center shrink-0">
            <FolderTree className="w-4 h-4" />
          </div>
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Bước 1: Chọn Bộ sưu tập Tri thức
            </div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <span>{selectedCollection ? selectedCollection.name || selectedCollection.code : "Chọn bộ sưu tập"}</span>
              {selectedCollection?.collectionType && (
                <span className="text-[11px] font-mono font-medium px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                  {selectedCollection.collectionType}
                </span>
              )}
            </h2>
          </div>
        </div>

        {/* Collection Dropdown Trigger & Reload */}
        <div className="relative flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsOpen(!isOpen)}
            className="flex-1 sm:flex-initial inline-flex items-center justify-between gap-3 px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-800 dark:text-slate-200 hover:border-[#5B8267] dark:hover:border-[#5B8267] transition-all cursor-pointer min-w-[220px]"
          >
            <span className="truncate max-w-[200px]">
              {selectedCollection ? selectedCollection.name : "Đang tải danh sách..."}
            </span>
            <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${isOpen ? "rotate-180" : ""}`} />
          </button>

          <button
            type="button"
            onClick={loadCollections}
            disabled={isLoading}
            className="p-2 text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-50 cursor-pointer"
            title="Tải lại danh sách bộ sưu tập"
          >
            <RotateCcw className={`w-4 h-4 ${isLoading ? "animate-spin text-[#5B8267]" : ""}`} />
          </button>

          {/* Dropdown Menu */}
          {isOpen && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setIsOpen(false)}
              />
              <div className="absolute right-0 top-full mt-1.5 w-80 sm:w-96 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 shadow-xl z-50 p-3 space-y-2.5 animate-in fade-in slide-in-from-top-2 duration-150">
                {/* Search in Dropdown */}
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Tìm bộ sưu tập..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-[#5B8267]"
                    autoFocus
                  />
                </div>

                {/* Collection Items List */}
                <div className="max-h-64 overflow-y-auto space-y-1 divide-y divide-slate-100 dark:divide-slate-800/60 pr-1">
                  {filteredCollections.length === 0 ? (
                    <div className="text-center py-6 text-xs text-slate-400">
                      Không tìm thấy bộ sưu tập nào
                    </div>
                  ) : (
                    filteredCollections.map((col) => {
                      const isSelected = selectedCollection?.id === col.id;
                      return (
                        <div
                          key={col.id}
                          onClick={() => {
                            onSelectCollection(col);
                            setIsOpen(false);
                            setSearchQuery("");
                          }}
                          className={`pt-1.5 pb-1.5 px-2.5 rounded-lg flex items-center justify-between gap-2 text-xs transition-colors cursor-pointer ${
                            isSelected
                              ? "bg-[#5B8267]/10 text-[#5B8267] dark:bg-[#5B8267]/20 dark:text-[#8cb898] font-semibold"
                              : "text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#1c2936]"
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="truncate font-medium">{col.name || col.code}</div>
                            {col.description && (
                              <div className="text-[11px] text-slate-400 dark:text-slate-500 truncate mt-0.5">
                                {col.description}
                              </div>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {col.scope && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 font-mono">
                                {col.scope}
                              </span>
                            )}
                            {isSelected && <Check className="w-3.5 h-3.5 text-[#5B8267]" />}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Collection Description if exists */}
      {selectedCollection?.description && (
        <p className="text-xs text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800 pt-2.5">
          {selectedCollection.description}
        </p>
      )}
    </div>
  );
};
