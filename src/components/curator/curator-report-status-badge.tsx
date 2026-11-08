"use client";

import React from "react";
import { Check, X } from "lucide-react";

export type CuratorReportStatusKey =
  | "pending"
  | "in_review"
  | "accepted"
  | "resolved"
  | "rejected"
  | string;

interface CuratorReportStatusBadgeProps {
  status?: CuratorReportStatusKey;
  className?: string;
  size?: "sm" | "md";
}

/**
 * Badge trạng thái Báo cáo (Report) phía Curator thiết kế theo chuẩn Figma:
 * - Dạng capsule (rounded-full) với nền xám nhạt trung tính nhẹ nhàng
 * - Icon hình tròn trực quan thể hiện tiến trình:
 *   + Chờ xử lý (Pending): Vòng tròn lấp đầy góc 1/4 (25%) màu vàng hổ phách
 *   + Đang xem xét (In-Review): Vòng tròn lấp đầy 3/4 (75%) màu xanh lam
 *   + Đã xử lý (Completed / Accepted): Vòng tròn đặc màu xanh lá kèm dấu check trắng
 *   + Từ chối (Rejected): Vòng tròn đặc màu đỏ kèm dấu X trắng
 * - Giữ nguyên màu nhận diện và nhãn văn bản tiếng Việt
 */
export function CuratorReportStatusBadge({
  status = "pending",
  className = "",
  size = "md",
}: CuratorReportStatusBadgeProps) {
  const normStatus = (status || "").toLowerCase().trim();

  // 1. Chờ xử lý (Pending)
  if (normStatus === "pending") {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full bg-slate-100 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700/80 text-amber-700 dark:text-amber-400 font-semibold shrink-0 select-none ${
          size === "sm" ? "px-2.5 py-0.5 text-[11px]" : "px-3 py-1 text-xs"
        } ${className}`}
      >
        <svg
          className={`${size === "sm" ? "w-3 h-3" : "w-3.5 h-3.5"} shrink-0 text-amber-600 dark:text-amber-400`}
          viewBox="0 0 24 24"
          fill="none"
        >
          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
          <path d="M 12 3 A 9 9 0 0 1 21 12 L 12 12 Z" fill="currentColor" />
        </svg>
        <span>Chờ xử lý</span>
      </span>
    );
  }

  // 2. Đang xem xét (In-Review)
  if (normStatus === "in_review" || normStatus === "reviewing") {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full bg-slate-100 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700/80 text-blue-700 dark:text-blue-400 font-semibold shrink-0 select-none ${
          size === "sm" ? "px-2.5 py-0.5 text-[11px]" : "px-3 py-1 text-xs"
        } ${className}`}
      >
        <svg
          className={`${size === "sm" ? "w-3 h-3" : "w-3.5 h-3.5"} shrink-0 text-blue-600 dark:text-blue-400`}
          viewBox="0 0 24 24"
          fill="none"
        >
          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
          <path d="M 12 3 A 9 9 0 1 1 3 12 L 12 12 Z" fill="currentColor" />
        </svg>
        <span>Đang xem xét</span>
      </span>
    );
  }

  // 3. Đã xử lý (Accepted / Resolved / Completed)
  if (
    normStatus === "accepted" ||
    normStatus === "resolved" ||
    normStatus === "completed"
  ) {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full bg-slate-100 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700/80 text-emerald-700 dark:text-emerald-400 font-semibold shrink-0 select-none ${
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
        <span>Đã xử lý</span>
      </span>
    );
  }

  // 4. Từ chối (Rejected)
  if (normStatus === "rejected") {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full bg-slate-100 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700/80 text-rose-700 dark:text-rose-400 font-semibold shrink-0 select-none ${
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
        <span>Từ chối</span>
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

