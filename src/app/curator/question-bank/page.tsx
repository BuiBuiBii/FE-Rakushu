"use client";

import React, { useState, useEffect, useCallback, Suspense } from "react";
import Link from "next/link";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import {
  Home,
  Layers,
  Clock,
  SlidersHorizontal,
} from "lucide-react";
import { BankQuestionStatsDto } from "@/types/srs-api";
import { KnowledgeCollectionDto } from "@/types/knowledge-collection";
import { KnowledgeUnitDto } from "@/types/knowledge-unit";
import { curatorAnalyticsApi } from "@/api/curator-analytics.api";
import { cn } from "@/lib/utils";

// Sub-components
import { QuestionBankKpiCards } from "@/components/curator/question-bank/question-bank-kpi-cards";
import { QuestionBankCollectionSelector } from "@/components/curator/question-bank/question-bank-collection-selector";
import { QuestionBankUnitList } from "@/components/curator/question-bank/question-bank-unit-list";
import { QuestionBankMeaningAccordion } from "@/components/curator/question-bank/question-bank-meaning-accordion";
import { QuestionBankReviewQueue } from "@/components/curator/question-bank/question-bank-review-queue";
import { QuestionTypeManager } from "@/components/curator/question-bank/question-type-manager";

type QuestionBankTab = "explorer" | "draft" | "types";

function QuestionBankContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const tabParam = searchParams.get("tab");
  const activeTab: QuestionBankTab =
    tabParam === "draft" ? "draft" : tabParam === "types" ? "types" : "explorer";

  // Selection states for hierarchy explorer: Collection -> Unit -> Meaning
  const [selectedCollection, setSelectedCollection] = useState<KnowledgeCollectionDto | null>(null);
  const [selectedUnit, setSelectedUnit] = useState<KnowledgeUnitDto | null>(null);
  const [unitRefreshKey, setUnitRefreshKey] = useState<number>(0);

  const handleSelectTab = useCallback(
    (tab: QuestionBankTab) => {
      if (tab === activeTab) return;
      if (tab === "draft" || tab === "types") {
        const next = new URLSearchParams();
        next.set("tab", tab);
        router.replace(`${pathname}?${next.toString()}`, { scroll: false });
      } else {
        router.replace(pathname, { scroll: false });
      }
    },
    [activeTab, pathname, router]
  );

  // Stats cache
  const [bankStats, setBankStats] = useState<BankQuestionStatsDto>({
    total: 0,
    draft: 0,
    published: 0,
    media: 0,
  });
  const [isStatsLoading, setIsStatsLoading] = useState<boolean>(true);

  // Load database-wide stats via single lightweight summary API
  const loadStats = useCallback(async (_forceRefresh = false) => {
    setIsStatsLoading(true);
    try {
      const summary = await curatorAnalyticsApi.getSummary();
      setBankStats({
        total: summary.questionBank.totalQuestions,
        draft: summary.questionBank.draftCount,
        published: summary.questionBank.publishedCount,
        media: summary.questionBank.mediaCount,
      });
    } catch (err: any) {
      console.error("Lỗi khi tải số liệu thống kê ngân hàng câu hỏi:", err);
    } finally {
      setIsStatsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  // Handle Collection Change -> Reset selected unit
  const handleSelectCollection = (col: KnowledgeCollectionDto) => {
    setSelectedCollection(col);
    setSelectedUnit(null);
  };

  return (
    <div className="space-y-6 pb-16">
      {/* ── 1. Breadcrumbs ───────────────────────────────────────────────── */}
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 flex-wrap"
      >
        <Link
          href="/curator"
          className="hover:text-slate-800 dark:hover:text-slate-200 transition-colors flex items-center gap-1"
        >
          <Home className="w-3.5 h-3.5" />
          <span>Giám tuyển</span>
        </Link>
        <span>/</span>
        <span className="text-slate-700 dark:text-slate-300 font-medium">
          Ngân hàng Câu hỏi SRS
        </span>
        {activeTab === "draft" ? (
          <>
            <span>/</span>
            <span className="text-slate-800 dark:text-slate-200 font-semibold">
              Chờ kiểm duyệt
            </span>
          </>
        ) : activeTab === "types" ? (
          <>
            <span>/</span>
            <span className="text-slate-800 dark:text-slate-200 font-semibold">
              Quản lý Dạng câu hỏi
            </span>
          </>
        ) : (
          <>
            {selectedCollection && (
              <>
                <span>/</span>
                <span
                  className={cn(
                    "truncate max-w-[180px]",
                    selectedUnit
                      ? "text-slate-600 dark:text-slate-300 font-medium"
                      : "text-slate-800 dark:text-slate-200 font-semibold"
                  )}
                >
                  {selectedCollection.name || selectedCollection.code}
                </span>
              </>
            )}
            {selectedUnit && (
              <>
                <span>/</span>
                <span className="font-japanese text-slate-800 dark:text-slate-200 font-semibold">
                  {selectedUnit.expression}
                </span>
              </>
            )}
          </>
        )}
      </nav>

      {/* ── 2. Top 4 Thẻ Chỉ Số Toàn Ngân Hàng (Database-wide) ────────────── */}
      <QuestionBankKpiCards
        stats={bankStats}
        isLoading={isStatsLoading}
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
      />

      {/* ── 2.5. Thanh chuyển chế độ xem: Bộ sưu tập vs Hàng đợi chờ duyệt ── */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="inline-flex items-center p-1 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 shadow-2xs">
          <button
            type="button"
            onClick={() => handleSelectTab("explorer")}
            className={cn(
              "inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer",
              activeTab === "explorer"
                ? "bg-[#5B8267] text-white shadow-2xs"
                : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
            )}
          >
            <Layers className="w-3.5 h-3.5 shrink-0" />
            <span>Duyệt theo Bộ sưu tập</span>
          </button>

          <button
            type="button"
            onClick={() => handleSelectTab("draft")}
            className={cn(
              "inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer",
              activeTab === "draft"
                ? "bg-[#5B8267] text-white shadow-2xs"
                : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
            )}
          >
            <Clock className="w-3.5 h-3.5 shrink-0" />
            <span>Chờ kiểm duyệt</span>
            <span
              className={cn(
                "px-1.5 py-0.5 rounded-md text-[11px] font-mono tabular-nums",
                activeTab === "draft"
                  ? "bg-white/20 text-white"
                  : bankStats.draft > 0
                  ? "bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/70"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-500"
              )}
            >
              {isStatsLoading && bankStats.total === 0 ? "--" : bankStats.draft}
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleSelectTab("types")}
            className={cn(
              "inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer",
              activeTab === "types"
                ? "bg-[#5B8267] text-white shadow-2xs"
                : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
            )}
          >
            <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
            <span>Dạng câu hỏi</span>
          </button>
        </div>
      </div>

      {/* ── 3. Workspace theo Tab đang chọn ── */}
      {activeTab === "draft" ? (
        <QuestionBankReviewQueue onStatsRefresh={() => loadStats(true)} />
      ) : activeTab === "types" ? (
        <QuestionTypeManager />
      ) : (
        <div className="space-y-4">
          {/* Step 1: Collection Selector Bar */}
          <QuestionBankCollectionSelector
            selectedCollection={selectedCollection}
            onSelectCollection={handleSelectCollection}
          />

          {/* Step 2 & Step 3: Two-Column Cascading Workspace */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left Column (lg:col-span-5 xl:col-span-4): Unit List */}
            <div className="lg:col-span-5 xl:col-span-4">
              <QuestionBankUnitList
                collectionId={selectedCollection?.id || null}
                selectedUnit={selectedUnit}
                onSelectUnit={(unit) => setSelectedUnit(unit)}
                refreshKey={unitRefreshKey}
                onUnitSynced={(synced) =>
                  setSelectedUnit((prev) => (prev && prev.id === synced.id ? synced : prev))
                }
              />
            </div>

            {/* Right Column (lg:col-span-7 xl:col-span-8): Meaning Accordion & Question List */}
            <div className="lg:col-span-7 xl:col-span-8">
              <QuestionBankMeaningAccordion
                unit={selectedUnit}
                onQuestionUpdated={() => {
                  loadStats(true);
                  setUnitRefreshKey((k) => k + 1);
                }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function CuratorQuestionBankPage() {
  return (
    <Suspense
      fallback={
        <div className="py-24 text-center text-xs text-slate-400 animate-pulse">
          Đang tải Ngân hàng Câu hỏi SRS...
        </div>
      }
    >
      <QuestionBankContent />
    </Suspense>
  );
}
