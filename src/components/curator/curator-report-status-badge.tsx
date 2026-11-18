"use client";

import React from "react";
import { Check, X, Search, Clock } from "lucide-react";

export type CuratorReportStatusKey =
  | "pending"
  | "in_review"
  | "inreview"
  | "accepted"
  | "resolved"
  | "rejected"
  | "dismissed"
  | string;

interface CuratorReportStatusBadgeProps {
  status?: CuratorReportStatusKey;
  className?: string;
  size?: "sm" | "md";
}

/**
 * Badge trạng thái Báo cáo (Report) phía Curator:
 * - Dạng capsule (rounded-full)
 * - Chờ xử lý (Pending): Màu vàng hổ phách kèm icon Clock
 * - Đang thẩm định (InReview): Màu xanh lam kèm icon Search (kính lúp kiểm định)
 * - Đã khắc phục (Resolved / Accepted): Màu xanh lá kèm icon Check
 * - Đã từ chối (Dismissed / Rejected): Màu đỏ kèm icon X
 */
export function CuratorReportStatusBadge({
  status = "pending",
  className = "",
  size = "md",
}: CuratorReportStatusBadgeProps) {
  const normStatus = (status || "").toLowerCase().replace(/[-_\s]/g, "").trim();

  // 1. Chờ xử lý (Pending)
  if (normStatus === "pending") {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800 text-amber-700 dark:text-amber-400 font-semibold shrink-0 select-none ${
          size === "sm" ? "px-2.5 py-0.5 text-[11px]" : "px-3 py-1 text-xs"
        } ${className}`}
      >
        <Clock
          className={`${size === "sm" ? "w-3 h-3" : "w-3.5 h-3.5"} shrink-0 text-amber-600 dark:text-amber-400 stroke-[2.5]`}
        />
        <span>Chờ xử lý</span>
      </span>
    );
  }

  // 2. Đang thẩm định (InReview / In-Review)
  if (normStatus === "inreview" || normStatus === "reviewing") {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full bg-blue-50 dark:bg-blue-950/40 border border-blue-200/80 dark:border-blue-800 text-blue-700 dark:text-blue-400 font-semibold shrink-0 select-none ${
          size === "sm" ? "px-2.5 py-0.5 text-[11px]" : "px-3 py-1 text-xs"
        } ${className}`}
      >
        <Search
          className={`${size === "sm" ? "w-3 h-3" : "w-3.5 h-3.5"} shrink-0 text-blue-600 dark:text-blue-400 stroke-[2.5]`}
        />
        <span>Đang thẩm định</span>
      </span>
    );
  }

  // 3. Đã khắc phục (Accepted / Resolved / Completed)
  if (
    normStatus === "accepted" ||
    normStatus === "resolved" ||
    normStatus === "completed"
  ) {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 font-semibold shrink-0 select-none ${
          size === "sm" ? "px-2.5 py-0.5 text-[11px]" : "px-3 py-1 text-xs"
        } ${className}`}
      >
        <span
          className={`${
            size === "sm" ? "w-3 h-3" : "w-3.5 h-3.5"
          } rounded-full bg-emerald-600 dark:bg-emerald-500 flex items-center justify-center shrink-0`}
        >
          <Check
            className={`${size === "sm" ? "w-2 h-2" : "w-2.5 h-2.5"} text-white stroke-[3.5]`}
          />
        </span>
        <span>Đã khắc phục</span>
      </span>
    );
  }

  // 4. Từ chối / Bác bỏ (Rejected / Dismissed)
  if (normStatus === "rejected" || normStatus === "dismissed") {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full bg-rose-50 dark:bg-rose-950/40 border border-rose-200/80 dark:border-rose-800 text-rose-700 dark:text-rose-400 font-semibold shrink-0 select-none ${
          size === "sm" ? "px-2.5 py-0.5 text-[11px]" : "px-3 py-1 text-xs"
        } ${className}`}
      >
        <span
          className={`${
            size === "sm" ? "w-3 h-3" : "w-3.5 h-3.5"
          } rounded-full bg-rose-600 dark:bg-rose-500 flex items-center justify-center shrink-0`}
        >
          <X
            className={`${size === "sm" ? "w-2 h-2" : "w-2.5 h-2.5"} text-white stroke-[3.5]`}
          />
        </span>
        <span>Đã từ chối</span>
      </span>
    );
  }

  // Fallback
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full bg-slate-100 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700/80 text-slate-700 dark:text-slate-300 font-semibold shrink-0 select-none ${
        size === "sm" ? "px-2.5 py-0.5 text-[11px]" : "px-3 py-1 text-xs"
      } ${className}`}
    >
      <span
        className={`${size === "sm" ? "w-1.5 h-1.5" : "w-2 h-2"} rounded-full bg-slate-400 shrink-0`}
      />
      <span>{status}</span>
    </span>
  );
}

