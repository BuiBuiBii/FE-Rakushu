"use client";

import React, { useState, useEffect, Suspense, useCallback } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { OovTabContent } from "@/components/curator/oov-tab-content";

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
type KnowledgeTab = "oov" | "dictionary" | "reports";

const TAB_CONFIG: { id: KnowledgeTab; label: string }[] = [
  { id: "oov",        label: "Duyệt từ mới & Slang (OOV)" },
  { id: "dictionary", label: "Kho từ điển bổ sung" },
  { id: "reports",    label: "Báo cáo phụ đề học viên" },
];

// ─── Placeholder content for each tab ────────────────────────────────────────

const DictionaryTabPlaceholder: React.FC = () => (
  <div className="rounded-lg border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-[#151f28] p-8 flex flex-col items-center gap-3 text-center">
    <span className="text-3xl">📖</span>
    <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
      Kho từ điển tuỳ chỉnh — sắp ra mắt (Commit 17)
    </p>
    <p className="text-xs text-slate-400">
      Tra cứu, thêm, sửa, xóa mục từ vựng & slang với Furigana và JLPT tag sẽ được tích hợp ở bước tiếp theo.
    </p>
  </div>
);

const ReportsTabPlaceholder: React.FC = () => (
  <div className="rounded-lg border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-[#151f28] p-8 flex flex-col items-center gap-3 text-center">
    <span className="text-3xl">🗂️</span>
    <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
      Báo cáo phụ đề học viên — sắp ra mắt (Commit 18)
    </p>
    <p className="text-xs text-slate-400">
      Danh sách báo cáo lỗi phụ đề từ học viên, phân loại theo mức độ và video sẽ được tích hợp ở bước tiếp theo.
    </p>
  </div>
);

// ─── Main content (needs useSearchParams → must be inside Suspense) ───────────

function KnowledgeContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();

  // ── Tab state synced to URL ───────────────────────────────────────
  const tabParam = searchParams?.get("tab") as KnowledgeTab | null;
  const [activeTab, setActiveTab] = useState<KnowledgeTab>(
    tabParam && ["oov", "dictionary", "reports"].includes(tabParam)
      ? tabParam
      : "oov"
  );

  // Deep-link: candidateId in URL auto-opens the drawer inside OovTabContent
  const candidateId = searchParams?.get("candidateId") ?? undefined;

  // Live OOV pending count (updated by OovTabContent via callback)
  const [liveOovPending, setLiveOovPending] = useState<number | null>(null);
  const handleOovPendingChange = useCallback((n: number) => setLiveOovPending(n), []);

  useEffect(() => {
    const params = new URLSearchParams(searchParams ? searchParams.toString() : "");
    params.set("tab", activeTab);
    router.replace(`${pathname}?${params.toString()}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  // ── KPI loading simulation ────────────────────────────────────────
  const [loading, setLoading] = useState(true);
  const [kpis, setKpis] = useState<KnowledgeKpis | null>(null);
  const [tabLoading, setTabLoading] = useState(false);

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
    <div className="p-6 space-y-6 bg-slate-50 dark:bg-[#0e161e] min-h-screen text-slate-800 dark:text-slate-100">

      {/* ── Header ── */}
      <div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2 flex-wrap">
          Trung tâm Tri thức &amp; Phản hồi Phụ đề
          <span className="text-xs px-2 py-0.5 rounded font-mono font-medium bg-[#5B8267]/15 text-[#5B8267] border border-[#5B8267]/30">
            Master Knowledge
          </span>
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Duyệt từ mới OOV, quản lý từ điển bổ sung và xử lý báo cáo phụ đề học viên trong một trung tâm duy nhất
        </p>
      </div>

      {/* ── Tab switcher ── */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 gap-6 overflow-x-auto">
        {TAB_CONFIG.map((tab) => (
          <button
            key={tab.id}
            className={`pb-3 text-sm font-medium transition-colors relative whitespace-nowrap flex-shrink-0 ${
              activeTab === tab.id
                ? "text-[#5B8267] font-semibold"
                : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
            }`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
            {activeTab === tab.id && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#5B8267]" />
            )}
          </button>
        ))}
      </div>

      {/* ── KPI cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {loading || !kpis ? (
          Array.from({ length: 4 }).map((_, i) => <SkeletonKpi key={i} />)
        ) : (
          <>
            <KpiCard
              title="Từ mới OOV chờ duyệt"
              value={liveOovPending ?? kpis.oovPending}
              subtitle={
                (liveOovPending ?? kpis.oovPending) === 0
                  ? "Tất cả đã được thẩm định"
                  : `${Math.min(kpis.oovUrgent, liveOovPending ?? kpis.oovUrgent)} từ khẩn cấp cần xử lý ngay`
              }
              accent={(liveOovPending ?? kpis.oovPending) > 0}
            />
            <KpiCard
              title="Tổng mục từ điển khả dụng"
              value={kpis.dictionaryTotal.toLocaleString()}
              subtitle="Từ vựng & slang đang hoạt động"
            />
            <KpiCard
              title="Báo cáo phụ đề cần xử lý"
              value={kpis.reportsPending}
              subtitle="Báo cáo từ học viên chờ phản hồi"
              accent={kpis.reportsPending > 10}
            />
            <KpiCard
              title="Trạng thái đồng bộ FTS5"
              value={kpis.ftsSynced ? "Synced ✓" : "Out of sync"}
              subtitle={`${kpis.ftsLatencyMs}ms latency`}
            />
          </>
        )}
      </div>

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
              />
            )}
            {activeTab === "dictionary" && <DictionaryTabPlaceholder />}
            {activeTab === "reports"    && <ReportsTabPlaceholder />}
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
        <div className="p-6 space-y-4 animate-pulse bg-slate-50 dark:bg-[#0e161e] min-h-screen">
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
