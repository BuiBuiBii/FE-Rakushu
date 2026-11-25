"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import {
  Home,
  ChevronRight,
  GraduationCap,
  Tag,
  Network,
  Users,
} from "lucide-react";
import { LinguisticsProficiencyTab } from "@/components/curator/linguistics-proficiency-tab";
import { LinguisticsPosTab } from "@/components/curator/linguistics-pos-tab";
import { LinguisticsDependenciesTab } from "@/components/curator/linguistics-dependencies-tab";

// ─── Tab definitions ──────────────────────────────────────────────────────────

export type LinguisticsTab = "proficiency" | "pos" | "dependencies";

const TAB_CONFIG: {
  id: LinguisticsTab;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}[] = [
  {
    id: "proficiency",
    label: "Proficiency Level",
    shortLabel: "Proficiency Level",
    icon: GraduationCap,
    badge: "5 cấp độ (N5 → N1)",
  },
  {
    id: "pos",
    label: "Từ loại",
    shortLabel: "Từ loại",
    icon: Tag,
    badge: "Japanese & UPOS",
  },
  {
    id: "dependencies",
    label: "係り受け (Cú pháp phụ thuộc)",
    shortLabel: "係り受け",
    icon: Network,
    badge: "Universal Dependencies",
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
    tabParam && ["proficiency", "pos", "dependencies"].includes(tabParam)
      ? tabParam
      : "proficiency"
  );
  const [tabLoading, setTabLoading] = useState(false);

  // Tab param validation & normalization
  useEffect(() => {
    if (tabParam && !["proficiency", "pos", "dependencies"].includes(tabParam)) {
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
          Tiêu chuẩn Ngôn ngữ Master Data
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        <span className="font-semibold text-slate-800 dark:text-slate-200">
          {TAB_CONFIG.find((t) => t.id === activeTab)?.label}
        </span>
      </nav>

      {/* ── Page Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2 flex-wrap">
            Tiêu chuẩn Ngôn ngữ Master Data
            <span className="text-xs px-2.5 py-0.5 rounded-full font-mono font-medium bg-[#5B8267]/15 dark:bg-[#5B8267]/25 text-[#3d654a] dark:text-[#b5dec0] border border-[#5B8267]/30 dark:border-[#7da78c]/45">
              Linguistic Standards Hub
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Quản trị chuẩn hóa cấp độ năng lực JLPT (N5 → N1), danh mục từ loại tiếng Nhật và cây quan hệ cú pháp 係り受け
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Link
            href="/curator/learner-levels"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-[#5B8267]/10 hover:text-[#5B8267] dark:hover:text-[#b5dec0] border border-slate-200 dark:border-slate-700 transition-colors shadow-sm"
          >
            <Users className="w-3.5 h-3.5 text-[#5B8267] dark:text-[#b5dec0]" />
            <span>Xem Level Người Dùng ➔</span>
          </Link>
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
                  ? "text-[#5B8267] dark:text-[#b5dec0] font-semibold"
                  : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{tab.label}</span>
              {tab.badge && (
                <span
                  className={`px-1.5 py-0.5 text-[10px] font-mono font-medium rounded-full border ${
                    isActive
                      ? "bg-[#5B8267]/15 dark:bg-[#5B8267]/25 text-[#3d654a] dark:text-[#b5dec0] border-[#5B8267]/30 dark:border-[#7da78c]/45"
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

      {/* ── Tab Content Area ── */}
      <div>
        {tabLoading ? (
          <SkeletonBlock rows={5} />
        ) : (
          <>
            {activeTab === "proficiency" && <LinguisticsProficiencyTab />}
            {activeTab === "pos" && <LinguisticsPosTab />}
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
            {Array.from({ length: 3 }).map((_, i) => (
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
