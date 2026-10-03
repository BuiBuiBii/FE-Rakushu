// src/app/curator/videos/page.tsx
import React from "react";

// Simple mock data for KPI cards – replace with real API later
const kpis = [
  { label: "Tổng video", value: 128, bg: "bg-[#5B8267]/10" },
  { label: "Chờ duyệt", value: 34, bg: "bg-[#5B8267]/10" },
  { label: "Cần chỉnh timestamp", value: 12, bg: "bg-[#5B8267]/10" },
  { label: "Đã duyệt", value: 78, bg: "bg-[#5B8267]/10" },
];

export default function CuratorVideosPage() {
  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi) => (
          <div
            key={kpi.label}
            className={`rounded-lg border border-slate-200 dark:border-slate-800 p-4 ${kpi.bg}`}
          >
            <h3 className="text-sm font-medium text-slate-600 dark:text-slate-300">
              {kpi.label}
            </h3>
            <p className="mt-2 text-2xl font-bold text-slate-800 dark:text-white">
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 p-3 bg-white dark:bg-[#0e161e] rounded-lg shadow-sm border border-slate-200 dark:border-slate-800/80">
        <input
          type="text"
          placeholder="Tìm video…"
          className="flex-1 max-w-xs rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#0e161e] px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#5B8267]"
        />
        <select className="w-[150px] rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#0e161e] px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#5B8267]">
          <option value="all">Tất cả</option>
          <option value="anime">Anime</option>
          <option value="news">Tin tức</option>
          <option value="vlog">Vlog</option>
        </select>
        <select className="w-[150px] rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#0e161e] px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#5B8267]">
          <option value="all">Tất cả</option>
          <option value="N5">N5</option>
          <option value="N4">N4</option>
          <option value="N3">N3</option>
          <option value="N2">N2</option>
          <option value="N1">N1</option>
        </select>
        <button
          type="button"
          className="ml-auto rounded-md border border-[#5B8267] px-3 py-1.5 text-sm font-medium text-[#5B8267] hover:bg-[#5B8267]/10"
        >
          Áp dụng
        </button>
      </div>

      {/* Placeholder for video table – will be added in later commits */}
      <div className="p-4 text-center text-slate-500 dark:text-slate-400">
        <span className="inline-block bg-amber-100 text-amber-800 px-2 py-1 rounded">
          Chưa có danh sách video – sẽ được xây dựng trong các commit tiếp theo
        </span>
      </div>
    </div>
  );
}
