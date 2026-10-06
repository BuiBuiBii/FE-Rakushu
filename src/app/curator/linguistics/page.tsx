"use client";

import React, { useState, useEffect, Suspense, useCallback } from "react";
import Link from "next/link";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import {
  Home,
  ChevronRight,
  GraduationCap,
  Tag,
  GitFork,
  Network,
  Download,
  Upload,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import type { LinguisticsMetrics } from "@/types/curator";

// ─── KPI Primitives ───────────────────────────────────────────────────────────

const KpiCard: React.FC<{
  title: string;
  value: string | number;
  subtitle?: string;
  accent?: boolean;
}> = ({ title, value, subtitle, accent }) => (
  <div
    className={`rounded-lg bg-white dark:bg-[#151f28] p-4 border shadow-sm flex flex-col items-start transition-all hover:border-[#5B8267]/50 ${
      accent
        ? "border-[#5B8267]/40 ring-1 ring-[#5B8267]/20"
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

// ─── Tab definitions ──────────────────────────────────────────────────────────

export type LinguisticsTab = "proficiency" | "pos" | "conjunctions" | "dependencies";

const TAB_CONFIG: {
  id: LinguisticsTab;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}[] = [
  {
    id: "proficiency",
    label: "Chuẩn năng lực (JLPT & CEFR)",
    shortLabel: "Năng lực",
    icon: GraduationCap,
    badge: "5 cấp độ",
  },
  {
    id: "pos",
    label: "Từ loại POS & UPOS (UniDic)",
    shortLabel: "Từ loại POS",
    icon: Tag,
    badge: "17 thẻ",
  },
  {
    id: "conjunctions",
    label: "Liên từ Setsuzokushi (接続詞)",
    shortLabel: "Liên từ",
    icon: GitFork,
    badge: "42 từ",
  },
  {
    id: "dependencies",
    label: "Cú pháp phụ thuộc (Universal Dependencies)",
    shortLabel: "Cú pháp UD",
    icon: Network,
    badge: "12 nhãn",
  },
];

// ─── Placeholder bodies (Replaced in Commits 24-27) ──────────────────────────

const TabPlaceholder: React.FC<{
  title: string;
  desc: string;
  commitRef: string;
}> = ({ title, desc, commitRef }) => (
  <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-12 text-center bg-white dark:bg-[#151f28]/60 space-y-3">
    <div className="w-12 h-12 rounded-full bg-[#5B8267]/10 text-[#5B8267] flex items-center justify-center mx-auto">
      <Sparkles className="w-6 h-6 animate-pulse" />
    </div>
    <h3 className="text-base font-semibold text-slate-800 dark:text-slate-200">{title}</h3>
    <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">{desc}</p>
    <div className="pt-2">
      <span className="text-[10px] font-mono px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 border border-slate-200 dark:border-slate-700">
        Khung giao diện hoàn thiện trong {commitRef}
      </span>
    </div>
  </div>
);

// ─── Main Content Component (Inside Suspense) ─────────────────────────────────

function LinguisticsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();

  const tabParam = searchParams?.get("tab") as LinguisticsTab | null;
  const [activeTab, setActiveTab] = useState<LinguisticsTab>(
    tabParam && ["proficiency", "pos", "conjunctions", "dependencies"].includes(tabParam)
      ? tabParam
      : "proficiency"
  );

  // Tab param validation & normalization
  useEffect(() => {
    if (tabParam && !["proficiency", "pos", "conjunctions", "dependencies"].includes(tabParam)) {
      setActiveTab("proficiency");
      const params = new URLSearchParams(searchParams ? searchParams.toString() : "");
      params.set("tab", "proficiency");
      router.replace(`${pathname}?${params.toString()}`);
    }
  }, [tabParam, searchParams, pathname, router]);

  useEffect(() => {
    const params = new URLSearchParams(searchParams ? searchParams.toString() : "");
    params.set("tab", activeTab);
    router.replace(`${pathname}?${params.toString()}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  // Loading simulation
  const [loading, setLoading] = useState(true);
  const [metrics, setMetrics] = useState<LinguisticsMetrics | null>(null);
  const [tabLoading, setTabLoading] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      setMetrics({
        totalProficiencyLevels: 5,
        totalPosTags: 17,
        totalConjunctions: 42,
        totalDependencyRelations: 12,
        standardizedCoverageRate: 98.6,
      });
      setLoading(false);
    }, 550);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    setTabLoading(true);
    const t = setTimeout(() => setTabLoading(false), 300);
    return () => clearTimeout(t);
  }, [activeTab]);

  return (
    <div className="p-4 sm:p-6 space-y-6 bg-slate-50 dark:bg-[#0e161e] min-h-screen text-slate-800 dark:text-slate-100">
      {/* ── Breadcrumb Navigation ── */}
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 overflow-x-auto whitespace-nowrap pb-1"
      >
        <Link
          href="/curator/videos"
          className="flex items-center gap-1 hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-colors"
        >
          <Home className="w-3.5 h-3.5 shrink-0" />
          <span>Curator</span>
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        <Link
          href="/curator/linguistics"
          className="hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-colors"
        >
          Tiêu chuẩn Ngôn ngữ Master Data
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        <span className="font-semibold text-slate-800 dark:text-slate-200">
          {TAB_CONFIG.find((t) => t.id === activeTab)?.label}
        </span>
      </nav>

      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2 flex-wrap">
            Tiêu chuẩn Ngôn ngữ Master Data
            <span className="text-xs px-2.5 py-0.5 rounded-full font-mono font-medium bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] border border-[#5B8267]/30">
              Linguistic Standards Hub
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Quản trị chuẩn hóa cấp độ năng lực JLPT/CEFR, danh mục từ loại POS, liên từ tiếng Nhật và cây quan hệ cú pháp UD
          </p>
        </div>

        {/* Global actions */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => alert("Xuất khẩu dữ liệu Master Data đang được chuẩn bị...")}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Xuất JSON</span>
          </button>
          <button
            type="button"
            onClick={() => alert("Nhập dữ liệu Master Data chuẩn bị sẵn sàng...")}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#5B8267] hover:bg-[#4a6b54] text-white shadow-sm transition-colors"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Nhập Master Data</span>
          </button>
        </div>
      </div>

      {/* ── Tab Switcher ── */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 gap-4 sm:gap-6 overflow-x-auto">
        {TAB_CONFIG.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`pb-3 text-sm font-medium transition-colors relative whitespace-nowrap flex-shrink-0 flex items-center gap-2 ${
                isActive
                  ? "text-[#5B8267] font-semibold"
                  : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{tab.label}</span>
              {tab.badge && (
                <span
                  className={`px-1.5 py-0.5 text-[10px] font-mono font-medium rounded-full border ${
                    isActive
                      ? "bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] border-[#5B8267]/30"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700"
                  }`}
                >
                  {tab.badge}
                </span>
              )}
              {isActive && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#5B8267]" />
              )}
            </button>
          );
        })}
      </div>

      {/* ── Master KPI Cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {loading || !metrics ? (
          Array.from({ length: 4 }).map((_, i) => <SkeletonKpi key={i} />)
        ) : (
          <>
            <KpiCard
              title="Cấp độ năng lực JLPT / CEFR"
              value={`${metrics.totalProficiencyLevels} Levels`}
              subtitle="Chuẩn N5 → N1 & A1 → C2"
              accent={activeTab === "proficiency"}
            />
            <KpiCard
              title="Danh mục Từ loại POS & UPOS"
              value={`${metrics.totalPosTags} Tags`}
              subtitle="Ánh xạ UniDic / GiNZA sang UPOS"
              accent={activeTab === "pos"}
            />
            <KpiCard
              title="Liên từ Setsuzokushi (接続詞)"
              value={`${metrics.totalConjunctions} Từ vựng`}
              subtitle="7 nhóm quan hệ diễn ngôn (順接, 逆接...)"
              accent={activeTab === "conjunctions"}
            />
            <KpiCard
              title="Quan hệ Cú pháp Phụ thuộc UD"
              value={`${metrics.totalDependencyRelations} Nhãn UD`}
              subtitle={`Độ bao phủ chuẩn hóa: ${metrics.standardizedCoverageRate}%`}
              accent={activeTab === "dependencies"}
            />
          </>
        )}
      </div>

      {/* ── Tab Content Area ── */}
      <div>
        {tabLoading ? (
          <SkeletonBlock rows={5} />
        ) : (
          <>
            {activeTab === "proficiency" && (
              <TabPlaceholder
                title="Bảng Quản lý Cấp độ Năng lực JLPT (N5 - N1) & CEFR"
                desc="Cung cấp định nghĩa số lượng từ vựng mục tiêu, số lượng Kanji, cấu trúc ngữ pháp và tiêu chuẩn tốc độ âm thanh (WPM) cho từng cấp độ học viên."
                commitRef="Commit 24 (Linguistics Proficiency Management)"
              />
            )}
            {activeTab === "pos" && (
              <TabPlaceholder
                title="Từ điển Tham chiếu Từ loại Nhật - UPOS Universal Dependencies"
                desc="Ánh xạ các phân loại từ tính tiếng Nhật từ UniDic và GiNZA sang Universal POS tiêu chuẩn quốc tế (NOUN, VERB, AUX, ADJ, ADP...)."
                commitRef="Commit 25 (Linguistics POS & UPOS Reference Catalog)"
              />
            )}
            {activeTab === "conjunctions" && (
              <TabPlaceholder
                title="Danh mục Quản lý Liên từ Tiếng Nhật Setsuzokushi"
                desc="Quản lý tập hợp liên từ tiếng Nhật theo 7 quan hệ diễn ngôn (順接, 逆接, 並列, 累加, 選択, 説明, 転換) kèm cấp độ JLPT và sắc thái biểu đạt."
                commitRef="Commit 26 (Linguistics Conjunctions Manager)"
              />
            )}
            {activeTab === "dependencies" && (
              <TabPlaceholder
                title="Danh mục Quan hệ Phụ thuộc Cú pháp UD & Sơ đồ Cây"
                desc="Danh mục nhãn quan hệ ngữ pháp (nsubj, obj, obl, case, mark...) và sơ đồ trực quan hóa cú pháp cây liên kết các Bunsetsu."
                commitRef="Commit 27 (Linguistics Dependency Relations & Tree Diagram)"
              />
            )}
          </>
        )}
      </div>
    </div>
  );
}

// ─── Export Page with Suspense ────────────────────────────────────────────────

export default function LinguisticsPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6 space-y-4 animate-pulse bg-slate-50 dark:bg-[#0e161e] min-h-screen">
          <div className="h-6 bg-slate-200 dark:bg-slate-800 rounded w-1/3" />
          <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-1/2" />
          <div className="flex gap-6 border-b border-slate-200 dark:border-slate-800 pb-3">
            {Array.from({ length: 4 }).map((_, i) => (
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
      <LinguisticsContent />
    </Suspense>
  );
}
