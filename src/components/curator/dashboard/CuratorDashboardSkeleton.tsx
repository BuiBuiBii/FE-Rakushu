import React from "react";

export function CuratorDashboardSkeleton() {
  return (
    <div className="w-full space-y-6 animate-pulse font-sans">
      {/* Header Skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-200/80 dark:border-slate-800/80">
        <div className="space-y-1.5">
          <div className="h-6 w-64 bg-slate-200 dark:bg-slate-800 rounded-lg" />
          <div className="h-4 w-96 bg-slate-200/70 dark:bg-slate-800/60 rounded" />
        </div>
        <div className="flex items-center gap-2">
          <div className="h-8 w-44 bg-slate-200 dark:bg-slate-800 rounded-xl" />
          <div className="h-8 w-20 bg-slate-200 dark:bg-slate-800 rounded-xl" />
        </div>
      </div>

      {/* 4 Khối lớn độc lập (Mỗi khối gồm 2 thẻ tách rời: Trái 60% + Phải 40%) */}
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="space-y-2.5">
          {/* Header khối */}
          <div className="flex items-center justify-between pb-0.5">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-slate-200 dark:bg-slate-800" />
              <div className="space-y-1">
                <div className="w-48 h-4 bg-slate-200 dark:bg-slate-800 rounded" />
                <div className="w-72 h-3 bg-slate-100 dark:bg-slate-850 rounded" />
              </div>
            </div>
            <div className="w-28 h-7 bg-slate-200 dark:bg-slate-800 rounded-xl" />
          </div>

          {/* Grid 2 thẻ tách rời: Trái 60% (lg:col-span-6) + Phải 40% (lg:col-span-4) */}
          <div className="grid grid-cols-1 lg:grid-cols-10 gap-3.5 sm:gap-4 items-stretch">
            {/* Trái: Thông số tổng hợp (60%) */}
            <div className="lg:col-span-6 h-72 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 p-5 space-y-4 shadow-2xs">
              <div className="flex justify-between items-center pb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="w-40 h-4 bg-slate-200 dark:bg-slate-800 rounded" />
                <div className="w-24 h-4 bg-slate-100 dark:bg-slate-800 rounded-full" />
              </div>
              <div className="w-full h-4 bg-slate-200 dark:bg-slate-800 rounded" />
              <div className="grid grid-cols-3 gap-2 pt-2">
                <div className="h-16 bg-slate-100 dark:bg-slate-900/60 rounded-xl" />
                <div className="h-16 bg-slate-100 dark:bg-slate-900/60 rounded-xl" />
                <div className="h-16 bg-slate-100 dark:bg-slate-900/60 rounded-xl" />
              </div>
              <div className="h-12 bg-slate-100 dark:bg-slate-900/60 rounded-xl" />
            </div>

            {/* Phải: Bảng chứng minh (40%) */}
            <div className="lg:col-span-4 h-72 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 p-5 space-y-3 shadow-2xs">
              <div className="flex justify-between items-center pb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="w-36 h-4 bg-slate-200 dark:bg-slate-800 rounded" />
                <div className="w-16 h-4 bg-slate-100 dark:bg-slate-800 rounded-full" />
              </div>
              <div className="w-full h-8 bg-slate-100 dark:bg-slate-900/60 rounded-lg" />
              <div className="space-y-2 pt-1">
                <div className="h-12 bg-slate-50 dark:bg-slate-900/40 rounded-xl" />
                <div className="h-12 bg-slate-50 dark:bg-slate-900/40 rounded-xl" />
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
