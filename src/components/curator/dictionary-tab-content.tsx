"use client";

/**
 * DictionaryTabContent – reusable custom dictionary & knowledge base component.
 * Used by:
 *  - /curator/knowledge (embedded in Tab 2: "Kho từ điển")
 *
 * Props:
 *  - onTotalEntriesChange?: (count: number) => void – parent KPI sync callback
 */

import React, { useState } from "react";
import {
  Layers,
  FolderTree,
  CheckCircle2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ContentKnowledgeCollectionView } from "@/components/curator/content-knowledge-collection-view";
import { KnowledgeCollectionView } from "@/components/curator/knowledge-collection-view";
import {
  INITIAL_DICTIONARY_METRICS,
  INITIAL_DICTIONARY_ENTRIES,
} from "@/services/curator-dictionary-mock-data";

interface DictionaryTabContentProps {
  /** Called whenever the total entries count changes so parent can update KPI cards. */
  onTotalEntriesChange?: (count: number) => void;
}

export const DictionaryTabContent: React.FC<DictionaryTabContentProps> = ({
  onTotalEntriesChange,
}) => {
  const [feedbackToast] = useState<string | null>(null);

  // Sub-navigation:
  // "knowledge-collections": Bộ sưu tập Tri thức (Master - GET /api/knowledge-collections)
  // "content-collections": Liên kết theo Thể loại (Content Links - GET /api/content-knowledge-collections)
  const [subTab, setSubTab] = useState<"knowledge-collections" | "content-collections">("knowledge-collections");
  const [masterCollectionsTotal, setMasterCollectionsTotal] = useState<number | null>(null);
  const [contentCollectionsTotal, setContentCollectionsTotal] = useState<number | null>(null);
  const [isViewingCollectionDetail, setIsViewingCollectionDetail] = useState<boolean>(false);

  return (
    <div className="space-y-6">
      {/* ── Toast Notification ── */}
      {feedbackToast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-xl border border-white/10 dark:border-slate-800 animate-in fade-in slide-in-from-bottom-2">
          <div className="w-5 h-5 rounded-full bg-[#5B8267] flex items-center justify-center text-white shrink-0">
            <CheckCircle2 className="w-3.5 h-3.5" />
          </div>
          <span className="text-xs font-semibold">{feedbackToast}</span>
        </div>
      )}

      {/* ── Sub-navigation: Bộ sưu tập Tri thức (Master) vs Liên kết theo Thể loại (Ẩn khi đang xem sâu vào Knowledge Collection bên trong) ── */}
      {!isViewingCollectionDetail && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-1.5 rounded-2xl bg-slate-100 dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-white dark:bg-[#0e161e] border border-slate-200/60 dark:border-slate-800/60 shadow-2xs">
            {/* Tab 1: GET /api/knowledge-collections */}
            <button
              type="button"
              onClick={() => setSubTab("knowledge-collections")}
              className={cn(
                "flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer",
                subTab === "knowledge-collections"
                  ? "bg-[#5B8267] text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              )}
            >
              <FolderTree className="w-3.5 h-3.5" />
              <span>Bộ sưu tập Tri thức (Master)</span>
              <span
                className={cn(
                  "px-1.5 py-0.2 rounded-full text-[10px] font-mono",
                  subTab === "knowledge-collections"
                    ? "bg-white/20 text-white"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-500"
                )}
              >
                {masterCollectionsTotal ?? "API"}
              </span>
            </button>

            {/* Tab 2: GET /api/content-knowledge-collections */}
            <button
              type="button"
              onClick={() => setSubTab("content-collections")}
              className={cn(
                "flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer",
                subTab === "content-collections"
                  ? "bg-[#5B8267] text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              )}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Liên kết theo Thể loại (Content Links)</span>
              <span
                className={cn(
                  "px-1.5 py-0.2 rounded-full text-[10px] font-mono",
                  subTab === "content-collections"
                    ? "bg-white/20 text-white"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-500"
                )}
              >
                {contentCollectionsTotal ?? "API"}
              </span>
            </button>
          </div>

          <div className="text-[11px] text-slate-400 px-2 hidden md:flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-[#5B8267]" />
            <span>
              {subTab === "knowledge-collections" && "GET /api/knowledge-collections • Dữ liệu trực tiếp từ API"}
              {subTab === "content-collections" && "GET /api/content-knowledge-collections • Dữ liệu trực tiếp từ API"}
            </span>
          </div>
        </div>
      )}

      {/* ── SubTab 1: Kho Bộ sưu tập Tri thức Master (GET /api/knowledge-collections có phân trang) ── */}
      {subTab === "knowledge-collections" && (
        <KnowledgeCollectionView
          onTotalCountChange={(count: number) => {
            setMasterCollectionsTotal(count);
            onTotalEntriesChange?.(count);
          }}
        />
      )}

      {/* ── SubTab 2: Liên kết theo Thể loại (GET /api/content-knowledge-collections) ── */}
      {subTab === "content-collections" && (
        <ContentKnowledgeCollectionView
          onTotalCountChange={(count: number) => setContentCollectionsTotal(count)}
          onViewingDetailChange={setIsViewingCollectionDetail}
        />
      )}
    </div>
  );
};

export { INITIAL_DICTIONARY_METRICS, INITIAL_DICTIONARY_ENTRIES };
