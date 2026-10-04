"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import type { CategoryMetrics, CategoryFilterState } from "@/types/curator";

/** Simple placeholder for a KPI card */
const KpiCard: React.FC<{ title: string; value: string | number; subtitle?: string }> = ({
  title,
  value,
  subtitle,
}) => (
  <div className="rounded-lg bg-white dark:bg-[#151f28] p-4 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col items-start transition-all hover:border-[#5B8267]/40">
    <span className="text-xs text-slate-500 dark:text-slate-400 mb-1">{title}</span>
    <span className="text-2xl font-bold font-mono text-[#5B8267] dark:text-[#7ba989]">{value}</span>
    {subtitle && <span className="text-[11px] text-slate-400 mt-1">{subtitle}</span>}
  </div>
);

/** Skeleton block for loading state */
const SkeletonKpi: React.FC = () => (
  <div className="rounded-lg bg-white dark:bg-[#151f28] p-4 border border-slate-200 dark:border-slate-800 animate-pulse space-y-2">
    <div className="h-3 bg-slate-200 dark:bg-slate-700 rounded w-1/2" />
    <div className="h-7 bg-slate-200 dark:bg-slate-700 rounded w-3/4" />
  </div>
);

function CategoriesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();

  const tabParam = searchParams?.get("tab");
  const [activeTab, setActiveTab] = useState<"categories" | "policies">(
    tabParam === "policies" ? "policies" : "categories"
  );

  // Sync active tab to URL query param
  useEffect(() => {
    const currentTab = searchParams?.get("tab");
    if (currentTab !== activeTab) {
      const params = new URLSearchParams(searchParams ? searchParams.toString() : "");
      params.set("tab", activeTab);
      router.replace(`${pathname}?${params.toString()}`);
    }
  }, [activeTab, pathname, router, searchParams]);

  // Loading simulation
  const [loading, setLoading] = useState(true);
  const [metrics, setMetrics] = useState<CategoryMetrics | null>(null);
  const [filter, setFilter] = useState<CategoryFilterState>({
    searchQuery: "",
    status: "all",
  });

  useEffect(() => {
    const timer = setTimeout(() => {
      setMetrics({
        totalVideos: 142,
        activePolicies: 5,
        pendingVideos: 0,
      });
      setLoading(false);
    }, 400);
    return () => clearTimeout(timer);
  }, []);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFilter({ ...filter, searchQuery: e.target.value });
  };

  const handleStatusChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setFilter({ ...filter, status: e.target.value as any });
  };

  const actionLabel = activeTab === "categories" ? "+ Thêm thể loại mới" : "+ Tạo chính sách AI";

  return (
    <div className="p-6 space-y-6 bg-slate-50 dark:bg-[#0e161e] min-h-screen text-slate-800 dark:text-slate-100">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <span>Quản lý Thể loại & Chính sách AI</span>
          <span className="text-xs px-2 py-0.5 rounded font-mono font-medium bg-[#5B8267]/15 text-[#5B8267] border border-[#5B8267]/30">
            Pipeline Hub
          </span>
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Định hình danh mục nội dung và thiết lập thông số mô hình Whisper & GiNZA cho từng thể loại
        </p>
      </div>

      {/* Tab navigation */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 gap-6">
        <button
          className={`pb-3 text-sm font-medium transition-colors relative ${
            activeTab === "categories"
              ? "text-[#5B8267] font-semibold"
              : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
          }`}
          onClick={() => setActiveTab("categories")}
        >
          Thể loại nội dung (Categories)
          {activeTab === "categories" && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#5B8267]" />
          )}
        </button>
        <button
          className={`pb-3 text-sm font-medium transition-colors relative ${
            activeTab === "policies"
              ? "text-[#5B8267] font-semibold"
              : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
          }`}
          onClick={() => setActiveTab("policies")}
        >
          Chính sách xử lý AI (Processing Policies)
          {activeTab === "policies" && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#5B8267]" />
          )}
        </button>
      </div>

      {/* Summary KPI cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {loading || !metrics ? (
          Array.from({ length: 4 }).map((_, i) => <SkeletonKpi key={i} />)
        ) : (
          <>
            <KpiCard title="Tổng thể loại khả dụng" value={8} subtitle="Anime, News, Vlog, v.v." />
            <KpiCard title="Chính sách AI đang chạy" value={metrics.activePolicies} subtitle="Áp dụng Whisper & GiNZA" />
            <KpiCard title="Model ASR mặc định" value="Whisper v3" subtitle="large-v3 japanese" />
            <KpiCard title="Video đã liên kết" value={metrics.totalVideos} subtitle="Đã gắn policy xử lý" />
          </>
        )}
      </div>

      {/* Filter & Action bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-[#151f28] p-3 rounded-lg border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            placeholder={activeTab === "categories" ? "Tìm theo mã, tên thể loại..." : "Tìm theo tên chính sách..."}
            value={filter.searchQuery}
            onChange={handleSearchChange}
            className="rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-xs focus:ring-1 focus:ring-[#5B8267] outline-none"
          />
          <select
            value={filter.status}
            onChange={handleStatusChange}
            className="rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-xs focus:ring-1 focus:ring-[#5B8267] outline-none"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="active">Đang hoạt động (Active)</option>
            <option value="draft">Bản nháp (Draft)</option>
          </select>
        </div>
        <button className="bg-[#5B8267] hover:bg-[#4a6b54] text-white rounded-md px-3.5 py-1.5 text-xs font-semibold shadow-sm transition-colors">
          {actionLabel}
        </button>
      </div>

      {/* Content placeholder ready for Commit 10 and 11 */}
      <div className="border border-dashed border-slate-300 dark:border-slate-700 rounded-lg p-12 text-center text-slate-500 dark:text-slate-400 bg-white/50 dark:bg-[#151f28]/40">
        <p className="text-sm font-medium">
          {activeTab === "categories"
            ? "Khu vực hiển thị danh sách Thể loại (Content Categories Grid) — Sẽ hoàn thiện ở Commit 10"
            : "Khu vực hiển thị danh sách Chính sách AI (Policy DataTable) — Sẽ hoàn thiện ở Commit 11"}
        </p>
        <p className="text-xs text-slate-400 mt-1">Đang chờ nạp component chuyên dụng</p>
      </div>
    </div>
  );
}

export default function CategoriesPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6 space-y-4 animate-pulse">
          <div className="h-6 bg-slate-200 dark:bg-slate-800 rounded w-1/4" />
          <div className="h-20 bg-slate-200 dark:bg-slate-800 rounded" />
        </div>
      }
    >
      <CategoriesContent />
    </Suspense>
  );
}
