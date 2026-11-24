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
      {/* Header Skeleton (Breadcrumb + Period Switcher) */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-1">
        <SkeletonBar className="h-4 w-36" />
        <SkeletonBar className="h-9 w-56 rounded-xl" />
      </div>

      {/* Row 1: 3 x 4 col (F1 Video Learning & Context Workspace - Main Concept) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-5 space-y-3.5"
          >
            <SkeletonBar className="h-5 w-40" />
            <SkeletonBar className="h-16 w-full rounded-xl" />
            <SkeletonBar className="h-16 w-full rounded-xl" />
            <SkeletonBar className="h-16 w-full rounded-xl" />
            <SkeletonBar className="h-9 w-full rounded-xl" />
          </div>
        ))}
      </div>

      {/* Row 2: 3/5 Knowledge Coverage + 2/5 Top 5 Mastered */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        <div className="lg:col-span-3 rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-6 space-y-5">
          <SkeletonBar className="h-5 w-44" />
          <SkeletonBar className="h-[190px] w-full rounded-xl" />
          <SkeletonBar className="h-[150px] w-full rounded-xl" />
        </div>
        <div className="lg:col-span-2 rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-6 space-y-4">
          <SkeletonBar className="h-5 w-44" />
          {Array.from({ length: 5 }).map((_, i) => (
            <SkeletonBar key={i} className="h-14 w-full rounded-xl" />
          ))}
        </div>
      </div>

      {/* Row 3: Quiz Diagnostics */}
      <div className="rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-6 space-y-5">
        <SkeletonBar className="h-5 w-56" />
        <SkeletonBar className="h-14 w-full rounded-xl" />
        <SkeletonBar className="h-[240px] w-full rounded-xl" />
      </div>

      {/* Row 4: Shadowing Progress */}
      <div className="rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-6 space-y-5">
        <SkeletonBar className="h-5 w-48" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <SkeletonBar className="h-16 w-full rounded-xl" />
          <SkeletonBar className="h-16 w-full rounded-xl" />
          <SkeletonBar className="h-16 w-full rounded-xl" />
        </div>
        <SkeletonBar className="h-[210px] w-full rounded-xl" />
      </div>
    </div>
  );
}
