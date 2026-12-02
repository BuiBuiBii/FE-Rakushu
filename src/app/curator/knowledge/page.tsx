"use client";

import React, { useState, useEffect, Suspense, useCallback, useMemo } from "react";
import Link from "next/link";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import {
  Home,
  ChevronRight,
  Layers,
  BookOpen,
} from "lucide-react";
import { OovTabContent } from "@/components/curator/oov-tab-content";
import { DictionaryTabContent } from "@/components/curator/dictionary-tab-content";
import type { KnowledgeUnitCollectionContext } from "@/components/curator/knowledge-unit-view";
import { curatorAnalyticsApi } from "@/api/curator-analytics.api";

// ─── KPI types ────────────────────────────────────────────────────────────────
interface KnowledgeKpis {
  oovPending: number;
  oovUrgent: number;
  dictionaryTotal: number;
  reportsPending: number;
  ftsLatencyMs: number;
  ftsSynced: boolean;
}

// ─── Shared UI primitives ─────────────────────────────────────────────────────

const KpiCard: React.FC<{
  title: string;
  value: string | number;
  subtitle?: string;
  accent?: boolean;
}> = ({ title, value, subtitle, accent }) => (
  <div
    className={`rounded-lg bg-white dark:bg-[#151f28] p-4 border shadow-sm flex flex-col items-start transition-all hover:border-[#5B8267]/50 ${accent
        ? "border-[#5B8267]/40"
        : "border-slate-200 dark:border-slate-800"
      }`}
  >
    <span className="text-xs text-slate-500 dark:text-slate-400 mb-1">{title}</span>
    <span className="text-2xl font-bold font-mono text-[#5B8267] dark:text-[#7ba989]">{value}</span>
    {subtitle && <span className="text-[11px] text-slate-400 mt-1">{subtitle}</span>}
  </div>
);

const SkeletonKpi: React.FC = () => (
  <div className="rounded-lg bg-white dark:bg-[#151f28] p-4 border border-slate-200 dark:border-slate-800 animate-pulse space-y-2">
    <div className="h-3 bg-slate-200 dark:bg-slate-700 rounded w-1/2" />
    <div className="h-7 bg-slate-200 dark:bg-slate-700 rounded w-3/4" />
    <div className="h-3 bg-slate-200 dark:bg-slate-700 rounded w-2/5" />
  </div>
);

const SkeletonBlock: React.FC<{ rows?: number }> = ({ rows = 5 }) => (
  <div className="space-y-3 animate-pulse">
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="h-10 bg-slate-200 dark:bg-slate-700 rounded-md" />
    ))}
  </div>
);

// ─── Tab type ─────────────────────────────────────────────────────────────────
type KnowledgeTab = "oov" | "dictionary";

const TAB_CONFIG: {
  id: KnowledgeTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  hidden?: boolean;
}[] = [
  { id: "oov", label: "Duyệt từ mới & Slang (OOV)", icon: Layers, hidden: true },
  { id: "dictionary", label: "Kho từ điển", icon: BookOpen },
];

// ─── Main content (needs useSearchParams → must be inside Suspense) ───────────

function KnowledgeContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();

  // ── Tab state synced to URL ───────────────────────────────────────
  const tabParam = searchParams?.get("tab") as string | null;

  // Deep-link: candidateId in URL auto-opens the corresponding drawer
  const candidateId = searchParams?.get("candidateId") ?? undefined;

  // Deep-link: collectionId in URL opens the corresponding Knowledge Collection directly
  const collectionIdParam = searchParams?.get("collectionId");
  const collectionNameParam = searchParams?.get("collectionName");
  const collectionCodeParam = searchParams?.get("collectionCode");
  const collectionTypeParam = searchParams?.get("collectionType");

  const initialCollection = useMemo<KnowledgeUnitCollectionContext | null>(() => {
    if (!collectionIdParam) return null;
    return {
      id: collectionIdParam,
      name: collectionNameParam || collectionIdParam,
      code: collectionCodeParam || "",
      type: collectionTypeParam || undefined,
    };
  }, [
    collectionIdParam,
    collectionNameParam,
    collectionCodeParam,
    collectionTypeParam,
  ]);

  const handleClearInitialCollection = useCallback(() => {
    if (!searchParams?.get("collectionId")) return;
    const params = new URLSearchParams(searchParams.toString());
    params.delete("collectionId");
    params.delete("collectionName");
    params.delete("collectionCode");
    params.delete("collectionType");
    router.replace(`${pathname}?${params.toString()}`);
  }, [searchParams, pathname, router]);

  // Automatically redirect old /curator/knowledge?tab=reports to standalone /curator/reports page
  useEffect(() => {
    if (tabParam === "reports") {
      router.replace("/curator/reports");
    }
  }, [tabParam, router]);

  const [activeTab, setActiveTab] = useState<KnowledgeTab>(
    tabParam && ["oov", "dictionary"].includes(tabParam)
      ? (tabParam as KnowledgeTab)
      : "dictionary"
  );

  // Live OOV pending count (updated by OovTabContent via callback)
  const [liveOovPending, setLiveOovPending] = useState<number | null>(null);
  const handleOovPendingChange = useCallback((n: number) => setLiveOovPending(n), []);

  // Track whether OOV curation studio is active (to hide outer breadcrumbs, header, tabs and KPI cards)
  const [isOovStudioActive, setIsOovStudioActive] = useState(false);

  // Track whether a Knowledge Collection detail/units view is active (to collapse headers into one)
  const [isViewingCollectionDetail, setIsViewingCollectionDetail] = useState(false);

  // Live Dictionary total count (updated by DictionaryTabContent via callback)
  const [liveDictionaryTotal, setLiveDictionaryTotal] = useState<number | null>(null);
  const handleDictionaryTotalChange = useCallback((n: number) => setLiveDictionaryTotal(n), []);

  // ── KPI state & loading simulation ───────────────────────────────
  const [loading, setLoading] = useState(true);
  const [kpis, setKpis] = useState<KnowledgeKpis | null>(null);
  const [tabLoading, setTabLoading] = useState(false);

  // Cross-tab sync: promote OOV candidate to Dictionary
  const handlePromoteToDictionary = useCallback((count = 1) => {
    setLiveDictionaryTotal((prev) => (prev ?? (kpis?.dictionaryTotal ?? 0)) + count);
  }, [kpis?.dictionaryTotal]);

  // Fallback if invalid tabParam
  useEffect(() => {
    if (tabParam && !["oov", "dictionary", "reports"].includes(tabParam)) {
      setActiveTab("dictionary");
      const params = new URLSearchParams(searchParams ? searchParams.toString() : "");
      params.set("tab", "dictionary");
      router.replace(`${pathname}?${params.toString()}`);
    }
  }, [tabParam, searchParams, pathname, router]);

  useEffect(() => {
    const params = new URLSearchParams(searchParams ? searchParams.toString() : "");
    params.set("tab", activeTab);
    router.replace(`${pathname}?${params.toString()}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  useEffect(() => {
    let mounted = true;
    curatorAnalyticsApi
      .getSummary()
      .then((summary) => {
        if (!mounted) return;
        setKpis({
          oovPending: summary.knowledge.pendingOovUnitsCount,
          oovUrgent: summary.knowledge.pendingUnitsCount,
          dictionaryTotal: summary.knowledge.activeUnitsCount,
          reportsPending:
            summary.knowledge.unresolvedReportsCount ??
            summary.reports.unresolvedReportsCount ??
            summary.reports.pendingCount + summary.reports.inReviewCount,
          ftsLatencyMs: 0,
          ftsSynced: true,
        });
      })
      .catch((err) => {
        console.error("Lỗi khi tải thống kê kho tri thức:", err);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  // Simulate tab content loading on tab switch
  useEffect(() => {
    setTabLoading(true);
    const t = setTimeout(() => setTabLoading(false), 350);
    return () => clearTimeout(t);
  }, [activeTab]);

  return (
    <div className="w-full space-y-6 text-slate-800 dark:text-slate-100 pb-12">

      {/* ── Outer Navigation, Header, Tabs & KPIs (Tự động ẩn hoàn toàn khi Curator vào Studio duyệt từ hoặc xem chi tiết bộ sưu tập) ── */}
      {(!isOovStudioActive || activeTab !== "oov") && !isViewingCollectionDetail && (
        <>
          {/* ── Breadcrumb Navigation ── */}
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 overflow-x-auto whitespace-nowrap pb-1">
            <Link
              href="/curator/videos"
              className="flex items-center gap-1 hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-colors"
            >
              <Home className="w-3.5 h-3.5 shrink-0" />
              <span>Curator</span>
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <Link
              href="/curator/knowledge"
              className="hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-colors"
            >
              Trung tâm Tri thức &amp; Từ điển
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {TAB_CONFIG.find((t) => t.id === activeTab)?.label}
            </span>
          </nav>

          {/* ── Tab switcher ── */}
          <div className="flex border-b border-slate-200 dark:border-slate-800 gap-4 sm:gap-6 overflow-x-auto">
            {TAB_CONFIG.filter((tab) => !tab.hidden).map((tab) => {
              const Icon = tab.icon;
              const badgeCount =
                tab.id === "oov"
                  ? (liveOovPending ?? kpis?.oovPending ?? 0)
                  : (liveDictionaryTotal ?? kpis?.dictionaryTotal ?? 0);

              return (
                <button
                  key={tab.id}
                  className={`pb-3 text-sm font-medium transition-colors relative whitespace-nowrap flex-shrink-0 flex items-center gap-2 ${activeTab === tab.id
                      ? "text-[#5B8267] dark:text-[#b5dec0] font-semibold"
                      : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                    }`}
                  onClick={() => setActiveTab(tab.id)}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{tab.label}</span>
                  {tab.id === "oov" && badgeCount > 0 && (
                    <span className="px-1.5 py-0.5 text-[11px] font-mono font-semibold rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30">
                      {badgeCount}
                    </span>
                  )}
                  {activeTab === tab.id && (
                    <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#5B8267] dark:bg-[#7da78c]" />
                  )}
                </button>
              );
            })}
          </div>
        </>
      )}

      {/* ── Tab content ── */}
      <div>
        {tabLoading ? (
          <SkeletonBlock rows={4} />
        ) : (
          <>
            {activeTab === "oov" && (
              <OovTabContent
                initialCandidateId={candidateId}
                onPendingCountChange={handleOovPendingChange}
                onPromoteToDictionary={handlePromoteToDictionary}
                onStudioActiveChange={setIsOovStudioActive}
              />
            )}
            {activeTab === "dictionary" && (
              <DictionaryTabContent
                realDictionaryTotal={kpis?.dictionaryTotal ?? null}
                initialCollection={initialCollection}
                onClearInitialCollection={handleClearInitialCollection}
                onTotalEntriesChange={handleDictionaryTotalChange}
                onViewingCollectionDetailChange={setIsViewingCollectionDetail}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
}

// ─── Page export (Suspense boundary required for useSearchParams) ─────────────

export default function KnowledgePage() {
  return (
    <Suspense
      fallback={
        <div className="w-full space-y-4 animate-pulse">
          <div className="h-6 bg-slate-200 dark:bg-slate-800 rounded w-1/3" />
          <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-1/2" />
          <div className="flex gap-6 border-b border-slate-200 dark:border-slate-800 pb-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-32" />
            ))}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-20 bg-slate-200 dark:bg-slate-800 rounded-lg" />
            ))}
          </div>
          <div className="h-40 bg-slate-200 dark:bg-slate-800 rounded-lg" />
        </div>
      }
    >
      <KnowledgeContent />
    </Suspense>
  );
}
