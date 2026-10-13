"use client";

import React, { useState, useEffect, Suspense, useCallback } from "react";
import Link from "next/link";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import {
  Home,
  ChevronRight,
  Layers,
  BookOpen,
  MessageSquareQuote,
} from "lucide-react";
import { OovTabContent } from "@/components/curator/oov-tab-content";
import { DictionaryTabContent } from "@/components/curator/dictionary-tab-content";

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
    className={`rounded-lg bg-white dark:bg-[#151f28] p-4 border shadow-sm flex flex-col items-start transition-all hover:border-[#5B8267]/50 ${
      accent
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
}[] = [
  { id: "oov",        label: "Duyệt từ mới & Slang (OOV)", icon: Layers },
  { id: "dictionary", label: "Kho từ điển bổ sung",       icon: BookOpen },
];

// ─── Main content (needs useSearchParams → must be inside Suspense) ───────────

function KnowledgeContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();

  // ── Tab state synced to URL ───────────────────────────────────────
  const tabParam = searchParams?.get("tab") as KnowledgeTab | null;
  const [activeTab, setActiveTab] = useState<KnowledgeTab>(
    tabParam === "dictionary" ? "dictionary" : "oov"
  );

  // Redirect legacy ?tab=reports to dedicated standalone reports page
  useEffect(() => {
    if (searchParams?.get("tab") === "reports") {
      router.replace("/curator/reports");
    }
  }, [searchParams, router]);

  // Deep-link: candidateId in URL auto-opens the corresponding drawer
  const candidateId = searchParams?.get("candidateId") ?? undefined;

  // Live OOV pending count (updated by OovTabContent via callback)
  const [liveOovPending, setLiveOovPending] = useState<number | null>(null);
  const handleOovPendingChange = useCallback((n: number) => setLiveOovPending(n), []);

  // Track whether OOV curation studio is active (to hide outer breadcrumbs, header, tabs and KPI cards)
  const [isOovStudioActive, setIsOovStudioActive] = useState(false);

  // Live Dictionary total count (updated by DictionaryTabContent via callback)
  const [liveDictionaryTotal, setLiveDictionaryTotal] = useState<number | null>(null);
  const handleDictionaryTotalChange = useCallback((n: number) => setLiveDictionaryTotal(n), []);

  // ── KPI state & loading simulation ───────────────────────────────
  const [loading, setLoading] = useState(true);
  const [kpis, setKpis] = useState<KnowledgeKpis | null>(null);
  const [tabLoading, setTabLoading] = useState(false);

  // Cross-tab sync: promote OOV candidate to Dictionary
  const handlePromoteToDictionary = useCallback((count = 1) => {
    setLiveDictionaryTotal((prev) => (prev ?? (kpis?.dictionaryTotal ?? 15240)) + count);
  }, [kpis?.dictionaryTotal]);

  useEffect(() => {
    const params = new URLSearchParams(searchParams ? searchParams.toString() : "");
    params.set("tab", activeTab);
    router.replace(`${pathname}?${params.toString()}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  useEffect(() => {
    const t = setTimeout(() => {
      setKpis({
        oovPending: 28,
        oovUrgent: 5,
        dictionaryTotal: 15240,
        reportsPending: 14,
        ftsLatencyMs: 145,
        ftsSynced: true,
      });
      setLoading(false);
    }, 600);
    return () => clearTimeout(t);
  }, []);

  // Simulate tab content loading on tab switch
  useEffect(() => {
    setTabLoading(true);
    const t = setTimeout(() => setTabLoading(false), 350);
    return () => clearTimeout(t);
  }, [activeTab]);

  return (
    <div className="w-full space-y-6 text-slate-800 dark:text-slate-100">

      {/* ── Outer Navigation, Header, Tabs & KPIs (Tự động ẩn hoàn toàn khi Curator vào Studio duyệt từ) ── */}
      {(!isOovStudioActive || activeTab !== "oov") && (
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
              Trung tâm Tri thức &amp; Phản hồi
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {TAB_CONFIG.find((t) => t.id === activeTab)?.label}
            </span>
          </nav>

          {/* ── Header ── */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2 flex-wrap">
                Kho Tri thức &amp; Chuẩn hóa Từ lóng
                <span className="text-xs px-2.5 py-0.5 rounded-full font-mono font-medium bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] border border-[#5B8267]/30">
                  Knowledge Base
                </span>
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                Duyệt từ mới OOV, bóc tách tiếng lóng và quản lý cơ sở từ điển bổ sung cho hệ thống AI &amp; NLP
              </p>
            </div>
          </div>

          {/* ── Tab switcher ── */}
          <div className="flex items-center border-b border-slate-200 dark:border-slate-800 gap-4 sm:gap-6 overflow-x-auto">
            {TAB_CONFIG.map((tab) => {
              const Icon = tab.icon;
              const badgeCount =
                tab.id === "oov"
                  ? (liveOovPending ?? kpis?.oovPending ?? 28)
                  : (liveDictionaryTotal ?? kpis?.dictionaryTotal ?? 15240);

              return (
                <button
                  key={tab.id}
                  className={`pb-3 text-sm font-medium transition-colors relative whitespace-nowrap flex-shrink-0 flex items-center gap-2 ${
                    activeTab === tab.id
                      ? "text-[#5B8267] font-semibold"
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
                  {tab.id === "dictionary" && (
                    <span className="px-1.5 py-0.5 text-[11px] font-mono font-medium rounded-full bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] border border-[#5B8267]/30">
                      {(badgeCount / 1000).toFixed(1)}k
                    </span>
                  )}
                  {activeTab === tab.id && (
                    <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#5B8267]" />
                  )}
                </button>
              );
            })}

            {/* Link chuyển sang trang Báo cáo phụ đề tách riêng */}
            <Link
              href="/curator/reports"
              className="pb-3 text-xs sm:text-sm font-medium text-slate-500 hover:text-[#5B8267] dark:text-slate-400 dark:hover:text-[#7ba989] transition-colors relative whitespace-nowrap flex-shrink-0 flex items-center gap-1.5 ml-auto group"
              title="Mở Trung tâm Báo cáo Phụ đề tách riêng"
            >
              <MessageSquareQuote className="w-4 h-4 shrink-0 text-amber-500" />
              <span>Báo cáo phụ đề học viên</span>
              <span className="px-1.5 py-0.5 text-[10px] font-mono font-semibold rounded-full bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30">
                8
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
            </Link>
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
                onTotalEntriesChange={handleDictionaryTotalChange}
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
