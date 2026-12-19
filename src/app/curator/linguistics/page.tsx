"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import {
  Home,
  ChevronRight,
  Tag,
  Network,
  Search,
} from "lucide-react";
import { LinguisticsPosTab, UPOS_CATEGORIES } from "@/components/curator/linguistics-pos-tab";
import { LinguisticsDependenciesTab } from "@/components/curator/linguistics-dependencies-tab";

// ─── Tab definitions ──────────────────────────────────────────────────────────

export type LinguisticsTab = "pos" | "dependencies";

const TAB_CONFIG: {
  id: LinguisticsTab;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: "pos",
    label: "Từ loại",
    shortLabel: "Từ loại",
    icon: Tag,
  },
  {
    id: "dependencies",
    label: "Cú pháp phụ thuộc",
    shortLabel: "Cú pháp phụ thuộc",
    icon: Network,
  },
];

const SkeletonBlock: React.FC<{ rows?: number }> = ({ rows = 5 }) => (
  <div className="space-y-3 animate-pulse">
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="h-10 bg-slate-200 dark:bg-slate-700 rounded-md" />
    ))}
  </div>
);

// ─── Main Content Component (Inside Suspense) ─────────────────────────────────

function LinguisticsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();

  const tabParam = searchParams?.get("tab") as LinguisticsTab | null;
  const [activeTab, setActiveTab] = useState<LinguisticsTab>(
    tabParam && ["pos", "dependencies"].includes(tabParam)
      ? tabParam
      : "pos"
  );
  const [tabLoading, setTabLoading] = useState(false);
  const [posSearchQuery, setPosSearchQuery] = useState("");
  const [posUposFilter, setPosUposFilter] = useState("all");

  // Tab param validation & normalization
  useEffect(() => {
    if (tabParam && !["pos", "dependencies"].includes(tabParam)) {
      setActiveTab("pos");
      const params = new URLSearchParams(searchParams ? searchParams.toString() : "");
      params.set("tab", "pos");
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
    setTabLoading(true);
    const t = setTimeout(() => setTabLoading(false), 250);
    return () => clearTimeout(t);
  }, [activeTab]);

  return (
    <div className="w-full space-y-6 text-slate-800 dark:text-slate-100">
      {/* ── Breadcrumb Navigation ── */}
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 overflow-x-auto whitespace-nowrap pb-1"
      >
        <Link
          href="/curator/videos"
          className="flex items-center gap-1 hover:text-[#5B8267] dark:hover:text-[#b5dec0] transition-colors"
        >
          <Home className="w-3.5 h-3.5 shrink-0" />
          <span>Curator</span>
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        <Link
          href="/curator/linguistics"
          className="hover:text-[#5B8267] dark:hover:text-[#b5dec0] transition-colors"
        >
          Tiêu chuẩn Ngôn ngữ
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        <span className="font-semibold text-slate-800 dark:text-slate-200">
          {TAB_CONFIG.find((t) => t.id === activeTab)?.label}
        </span>
      </nav>

      {/* ── Tab Switcher & Inline Filter Controls ── */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-3 border-b border-slate-200 dark:border-slate-800">
        <div className="flex gap-4 sm:gap-6 overflow-x-auto">
          {TAB_CONFIG.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`pb-3 text-sm font-medium transition-colors relative whitespace-nowrap flex-shrink-0 flex items-center gap-2 ${
                  isActive
                    ? "text-[#5B8267] dark:text-[#b5dec0] font-semibold"
                    : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
                {isActive && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#5B8267]" />
                )}
              </button>
            );
          })}
        </div>

        {activeTab === "pos" && (
          <div className="flex items-center gap-2 flex-1 md:max-w-md justify-end pb-2 flex-wrap sm:flex-nowrap">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Tìm thẻ tiếng Nhật (名詞, NOUN, 動詞, ví dụ...)"
                value={posSearchQuery}
                onChange={(e) => setPosSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-[#5B8267]"
              />
            </div>

            <select
              value={posUposFilter}
              onChange={(e) => setPosUposFilter(e.target.value)}
              className="text-xs px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#5B8267]"
            >
              <option value="all">Lọc: Tất cả UPOS</option>
              {UPOS_CATEGORIES.map((u) => (
                <option key={u.tag} value={u.tag}>
                  {u.tag}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* ── Tab Content Area ── */}
      <div>
        {tabLoading ? (
          <SkeletonBlock rows={5} />
        ) : (
          <>
            {activeTab === "pos" && (
              <LinguisticsPosTab
                searchQuery={posSearchQuery}
                selectedUposFilter={posUposFilter}
              />
            )}
            {activeTab === "dependencies" && <LinguisticsDependenciesTab />}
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
        <div className="w-full space-y-4 animate-pulse">
          <div className="h-6 bg-slate-200 dark:bg-slate-800 rounded w-1/3" />
          <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-1/2" />
          <div className="flex gap-6 border-b border-slate-200 dark:border-slate-800 pb-3">
            {Array.from({ length: 2 }).map((_, i) => (
              <div key={i} className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-32" />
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
