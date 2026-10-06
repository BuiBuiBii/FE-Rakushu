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
  Check,
  X,
  AlertCircle,
  CheckCircle2,
  FileJson,
} from "lucide-react";
import type { LinguisticsMetrics } from "@/types/curator";
import { LinguisticsProficiencyTab } from "@/components/curator/linguistics-proficiency-tab";
import { LinguisticsPosTab } from "@/components/curator/linguistics-pos-tab";
import { LinguisticsConjunctionsTab } from "@/components/curator/linguistics-conjunctions-tab";
import { LinguisticsDependenciesTab } from "@/components/curator/linguistics-dependencies-tab";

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

// ─── Import Modal ─────────────────────────────────────────────────────────────

interface ImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImport: (stats: { levels: number; pos: number; conjs: number; deps: number }) => void;
}

const ImportMasterDataModal: React.FC<ImportModalProps> = ({ isOpen, onClose, onImport }) => {
  const [jsonText, setJsonText] = useState("");
  const [parseError, setParseError] = useState<string | null>(null);
  const [parsedStats, setParsedStats] = useState<{
    levels: number;
    pos: number;
    conjs: number;
    deps: number;
  } | null>(null);

  if (!isOpen) return null;

  const handleTextChange = (text: string) => {
    setJsonText(text);
    if (!text.trim()) {
      setParseError(null);
      setParsedStats(null);
      return;
    }
    try {
      const obj = JSON.parse(text);
      const levels = Array.isArray(obj.proficiencyLevels) ? obj.proficiencyLevels.length : 5;
      const pos = Array.isArray(obj.posTags) ? obj.posTags.length : 17;
      const conjs = Array.isArray(obj.conjunctions) ? obj.conjunctions.length : 42;
      const deps = Array.isArray(obj.dependencyRelations) ? obj.dependencyRelations.length : 12;
      setParsedStats({ levels, pos, conjs, deps });
      setParseError(null);
    } catch {
      setParseError("Định dạng JSON chưa hợp lệ. Vui lòng kiểm tra lại cấu trúc.");
      setParsedStats(null);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const content = event.target?.result as string;
        handleTextChange(content);
      };
      reader.readAsText(file);
    }
  };

  const handleConfirm = () => {
    onImport(parsedStats || { levels: 5, pos: 17, conjs: 42, deps: 12 });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-[#151f28] rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Upload className="w-4 h-4 text-[#5B8267]" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Nhập Cấu hình Master Data
            </h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3">
          <div className="border border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-4 text-center bg-slate-50 dark:bg-[#0e161e]">
            <Upload className="w-6 h-6 text-slate-400 mx-auto mb-1.5" />
            <label className="cursor-pointer text-xs font-semibold text-[#5B8267] hover:underline">
              <span>Tải lên tệp JSON từ máy</span>
              <input type="file" accept=".json" onChange={handleFileUpload} className="hidden" />
            </label>
            <p className="text-[11px] text-slate-400 mt-0.5">Hỗ trợ tệp cấu hình JSON chuẩn Rakushu Master Data</p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Hoặc dán nội dung JSON:
            </label>
            <textarea
              rows={4}
              value={jsonText}
              onChange={(e) => handleTextChange(e.target.value)}
              placeholder='{\n  "proficiencyLevels": [...],\n  "posTags": [...]\n}'
              className="w-full text-xs font-mono px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
            />
          </div>

          {parseError && (
            <p className="text-xs text-rose-600 dark:text-rose-400 font-medium flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5" />
              {parseError}
            </p>
          )}

          {parsedStats && (
            <div className="p-3 rounded-lg bg-[#5B8267]/10 border border-[#5B8267]/20 space-y-1 text-xs">
              <span className="font-semibold text-[#5B8267] dark:text-[#7ba989] flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Kiểm tra hợp lệ cấu trúc:
              </span>
              <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600 dark:text-slate-300 font-mono pt-1">
                <span>• {parsedStats.levels} Cấp độ JLPT/CEFR</span>
                <span>• {parsedStats.pos} Thẻ từ loại UPOS</span>
                <span>• {parsedStats.conjs} Liên từ Setsuzokushi</span>
                <span>• {parsedStats.deps} Nhãn cú pháp UD</span>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#5B8267] hover:bg-[#4a6b54] text-white shadow-sm transition-colors"
          >
            Xác nhận Nhập dữ liệu
          </button>
        </div>
      </div>
    </div>
  );
};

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

  // Export & Import states
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  }, []);

  const handleExportJson = useCallback(() => {
    const exportData = {
      exportSchemaVersion: "1.0.0",
      exportedAt: new Date().toISOString(),
      platform: "Rakushu Japanese Learning & Subtitle Studio",
      module: "Curator Flow 4 - Master Linguistic Standards",
      metrics: metrics || {
        totalProficiencyLevels: 5,
        totalPosTags: 17,
        totalConjunctions: 42,
        totalDependencyRelations: 12,
        standardizedCoverageRate: 98.6,
      },
    };
    const blob = new Blob([JSON.stringify(exportData, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `rakushu-linguistics-master-data-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast("Đã xuất và tải xuống thành công tệp cấu hình Master Data JSON!");
  }, [metrics, showToast]);

  const handleImportData = useCallback(
    (stats: { levels: number; pos: number; conjs: number; deps: number }) => {
      setMetrics((prev) =>
        prev
          ? {
              ...prev,
              totalProficiencyLevels: stats.levels,
              totalPosTags: stats.pos,
              totalConjunctions: stats.conjs,
              totalDependencyRelations: stats.deps,
            }
          : null
      );
      showToast("Đã đồng bộ thành công dữ liệu Master Data vào hệ thống!");
    },
    [showToast]
  );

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
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Xuất JSON</span>
          </button>
          <button
            type="button"
            onClick={() => setIsImportModalOpen(true)}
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
            {activeTab === "proficiency" && <LinguisticsProficiencyTab />}
            {activeTab === "pos" && <LinguisticsPosTab />}
            {activeTab === "conjunctions" && <LinguisticsConjunctionsTab />}
            {activeTab === "dependencies" && <LinguisticsDependenciesTab />}
          </>
        )}
      </div>

      {/* Toast feedback */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-3 rounded-lg shadow-lg bg-[#5B8267] text-white text-xs font-semibold animate-in fade-in slide-in-from-bottom-2">
          <Check className="w-4 h-4" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Import Modal */}
      <ImportMasterDataModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onImport={handleImportData}
      />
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
