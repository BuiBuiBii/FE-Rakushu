"use client";

import React from "react";

function SkeletonBar({ className }: { className: string }) {
  return (
    <div
      className={`animate-pulse rounded-lg bg-slate-200/80 dark:bg-slate-800/90 ${className}`}
    />
  );
}

export function LearnerDashboardSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Đang tải bảng thống kê học tập"
      className="w-full space-y-5 pb-10"
    >
      {/* Header Skeleton */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between pb-1">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <SkeletonBar className="h-7 w-48" />
            <SkeletonBar className="h-6 w-24 rounded-full" />
          </div>
          <div className="flex items-center gap-2">
            <SkeletonBar className="h-6 w-44 rounded-full" />
          </div>
        </div>
        <SkeletonBar className="h-9 w-56 rounded-xl" />
      </div>

      {/* Row 1: 6 col + 6 col (Knowledge Coverage + Quiz Diagnostics) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-6 space-y-5">
          <SkeletonBar className="h-5 w-44" />
          <SkeletonBar className="h-[200px] w-full rounded-xl" />
          <SkeletonBar className="h-[160px] w-full rounded-xl" />
        </div>
        <div className="lg:col-span-6 rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-6 space-y-5">
          <SkeletonBar className="h-5 w-56" />
          <SkeletonBar className="h-14 w-full rounded-xl" />
          <SkeletonBar className="h-[250px] w-full rounded-xl" />
        </div>
      </div>

      {/* Row 2: 4 Hero KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-4 h-[126px] flex items-stretch justify-between gap-3"
          >
            <div className="flex-1 flex flex-col justify-between py-0.5">
              <SkeletonBar className="h-3.5 w-24" />
              <SkeletonBar className="h-7 w-20" />
              <SkeletonBar className="h-2.5 w-32" />
            </div>
            <SkeletonBar className="w-[100px] h-[80px] rounded-xl self-center shrink-0" />
          </div>
        ))}
      </div>

      {/* Row 3: 3 x 4 col (F1 Video Learning & Context Workspace) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="lg:col-span-4 rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-6 space-y-4"
          >
            <SkeletonBar className="h-5 w-40" />
            <SkeletonBar className="h-14 w-full rounded-xl" />
            <SkeletonBar className="h-[140px] w-full rounded-xl" />
          </div>
        ))}
      </div>

      {/* Row 4: SRS Workload (Toàn chiều rộng) */}
      <div className="rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-6 space-y-5">
        <div className="space-y-2">
          <SkeletonBar className="h-5 w-48" />
          <SkeletonBar className="h-3.5 w-72" />
        </div>
        <SkeletonBar className="h-[180px] w-full rounded-xl" />
        <SkeletonBar className="h-[120px] w-full rounded-xl" />
      </div>

      {/* Row 4: 6 col + 6 col (Quiz Diagnostics + Shadowing Progress) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-6 space-y-5">
          <SkeletonBar className="h-5 w-44" />
          <SkeletonBar className="h-14 w-full rounded-xl" />
          <SkeletonBar className="h-[250px] w-full rounded-xl" />
        </div>
        <div className="lg:col-span-6 rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-6 space-y-5">
          <SkeletonBar className="h-5 w-44" />
          <div className="grid grid-cols-3 gap-3">
            <SkeletonBar className="h-16 w-full rounded-xl" />
            <SkeletonBar className="h-16 w-full rounded-xl" />
            <SkeletonBar className="h-16 w-full rounded-xl" />
          </div>
          <SkeletonBar className="h-[220px] w-full rounded-xl" />
        </div>
      </div>
    </div>
  );
}
