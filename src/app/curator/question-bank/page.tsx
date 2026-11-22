"use client";

import React, { useState, useEffect, useCallback, Suspense } from "react";
import Link from "next/link";
import {
  Home,
  ChevronRight,
  Layers,
  BookOpen,
} from "lucide-react";
import { BankQuestionStatsDto } from "@/types/srs-api";
import { KnowledgeCollectionDto } from "@/types/knowledge-collection";
import { KnowledgeUnitDto } from "@/types/knowledge-unit";
import { curatorAnalyticsApi } from "@/api/curator-analytics.api";

// Sub-components
import { QuestionBankKpiCards } from "@/components/curator/question-bank/question-bank-kpi-cards";
import { QuestionBankCollectionSelector } from "@/components/curator/question-bank/question-bank-collection-selector";
import { QuestionBankUnitList } from "@/components/curator/question-bank/question-bank-unit-list";
import { QuestionBankMeaningAccordion } from "@/components/curator/question-bank/question-bank-meaning-accordion";

function QuestionBankContent() {
  // Selection states for hierarchy explorer: Collection -> Unit -> Meaning
  const [selectedCollection, setSelectedCollection] = useState<KnowledgeCollectionDto | null>(null);
  const [selectedUnit, setSelectedUnit] = useState<KnowledgeUnitDto | null>(null);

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
      {/* ── 1. Breadcrumbs & Header ────────────────────────────────────────── */}
      <div>
        {/* Breadcrumbs */}
        <nav className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mb-1.5 flex-wrap">
          <Link
            href="/curator"
            className="hover:text-[#5B8267] transition-colors flex items-center gap-1"
          >
            <Home className="w-3.5 h-3.5" />
            <span>Giám tuyển</span>
          </Link>
          <span>/</span>
          <span className="text-slate-700 dark:text-slate-300 font-medium">
            Ngân hàng Câu hỏi SRS
          </span>
          {selectedCollection && (
            <>
              <span>/</span>
              <span className="text-[#5B8267] dark:text-[#7ba989] font-medium truncate max-w-[180px]">
                {selectedCollection.name || selectedCollection.code}
              </span>
            </>
          )}
          {selectedUnit && (
            <>
              <span>/</span>
              <span className="font-japanese text-[#5B8267] dark:text-[#7ba989] font-bold">
                {selectedUnit.expression}
              </span>
            </>
          )}
        </nav>

        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-50 tracking-tight flex items-center gap-2.5">
          <span>Ngân hàng Câu hỏi SRS</span>
          <span className="text-xs px-2.5 py-0.5 rounded-full font-mono font-medium bg-[#5B8267]/10 text-[#5B8267] dark:bg-[#5B8267]/20 dark:text-[#8cb898] border border-[#5B8267]/20">
            Linguistic Curator Hub
          </span>
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-2xl">
          Quản lý, phân loại và biên tập câu hỏi trắc nghiệm đa phương thức theo cấu trúc phân cấp Bộ sưu tập → Từ vựng → Tầng ý nghĩa.
        </p>
      </div>

      {/* ── 2. Top 4 Thẻ Chỉ Số Toàn Ngân Hàng (Database-wide) ────────────── */}
      <QuestionBankKpiCards stats={bankStats} isLoading={isStatsLoading} />

      {/* ── 3. Main Hierarchical Workspace (Collection -> Unit -> Meaning) ── */}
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
            />
          </div>

          {/* Right Column (lg:col-span-7 xl:col-span-8): Meaning Accordion & Question List */}
          <div className="lg:col-span-7 xl:col-span-8">
            <QuestionBankMeaningAccordion
              unit={selectedUnit}
              onQuestionUpdated={() => loadStats(true)}
            />
          </div>
        </div>
      </div>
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
