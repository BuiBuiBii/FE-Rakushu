"use client";

import React from "react";

function SkeletonBox({ className }: { className: string }) {
  return (
    <div
      className={`animate-pulse rounded-lg bg-slate-200/80 dark:bg-slate-800/90 ${className}`}
    />
  );
}

export function CuratorDashboardSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Đang tải dữ liệu điều hành kiểm định"
      className="w-full space-y-5 pb-10"
    >
      {/* Header Skeleton */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between pb-1">
        <div className="space-y-2">
          <SkeletonBox className="h-7 w-64" />
          <SkeletonBox className="h-4 w-96" />
        </div>
        <SkeletonBox className="h-9 w-56 rounded-xl" />
      </div>

      {/* Row 1: 3 Workload Hero KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-12 gap-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="xl:col-span-4 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 p-5 space-y-3"
          >
            <SkeletonBox className="h-3.5 w-32" />
            <SkeletonBox className="h-8 w-16" />
            <SkeletonBox className="h-3 w-44" />
            <SkeletonBox className="h-9 w-full rounded-xl" />
          </div>
        ))}
      </div>

      {/* Row 2: Reports (6 col) + Shadowing Calibration (6 col) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 p-6 space-y-4">
          <SkeletonBox className="h-5 w-48" />
          <div className="grid grid-cols-2 gap-3">
            <SkeletonBox className="h-16 w-full rounded-xl" />
            <SkeletonBox className="h-16 w-full rounded-xl" />
          </div>
          <SkeletonBox className="h-[160px] w-full rounded-xl" />
        </div>

        <div className="lg:col-span-6 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 p-6 space-y-4">
          <SkeletonBox className="h-5 w-56" />
          <div className="grid grid-cols-2 gap-3">
            <SkeletonBox className="h-16 w-full rounded-xl" />
            <SkeletonBox className="h-16 w-full rounded-xl" />
          </div>
          <SkeletonBox className="h-[175px] w-full rounded-xl" />
          <SkeletonBox className="h-12 w-full rounded-xl" />
        </div>
      </div>

      {/* Row 3: Question Bank (4 col) + Urgent Tasks (8 col) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 p-6 space-y-4">
          <SkeletonBox className="h-5 w-44" />
          <SkeletonBox className="h-20 w-full rounded-xl" />
          <SkeletonBox className="h-3.5 w-32" />
          <SkeletonBox className="h-[180px] w-full rounded-xl" />
        </div>

        <div className="lg:col-span-8 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 p-6 space-y-4">
          <SkeletonBox className="h-5 w-56" />
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <SkeletonBox key={i} className="h-12 w-full rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
