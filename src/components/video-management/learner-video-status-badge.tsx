"use client";

import React from "react";
import { Check, Loader2, ShieldAlert, X } from "lucide-react";
import { VideoProcessingStatus } from "@/types/video-management";

interface LearnerVideoStatusBadgeProps {
  status?: VideoProcessingStatus | string;
  isSoftDeleted?: boolean;
  className?: string;
  size?: "sm" | "md";
}

/**
 * Badge trạng thái video phía Learner (My Videos) thiết kế đồng bộ theo chuẩn Figma:
 * - Dạng capsule (rounded-full) với nền xám nhạt trung tính nhẹ nhàng
 * - Icon hình tròn trực quan tương ứng:
 *   + Đang tải video (Processing / Pending): Vòng tròn lấp đầy một nửa bên phải (50% pie) màu hổ phách/cam
 *   + Đã duyệt (Approved / Completed): Vòng tròn đặc màu xanh lá kèm dấu check trắng
 *   + Bị từ chối (Rejected): Vòng tròn đặc màu đỏ kèm dấu X trắng
 *   + Đã xóa bởi Curator (Archived / Soft-deleted): Vòng tròn đặc màu xám kèm gạch ngang trắng
 * - Giữ nguyên màu nhận diện và nhãn văn bản tiếng Việt
 */
export function LearnerVideoStatusBadge({
  status,
  isSoftDeleted = false,
  className = "",
  size = "md",
}: LearnerVideoStatusBadgeProps) {
  const normStatus = (status || "").toLowerCase().trim();

  // 1. Đã bị xóa bởi Curator (Archived / Soft-deleted)
  if (isSoftDeleted || normStatus === "archived") {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full bg-slate-100 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700/80 text-zinc-600 dark:text-zinc-400 font-semibold shrink-0 select-none ${size === "sm" ? "px-2.5 py-0.5 text-[11px]" : "px-3 py-1 text-xs"
          } ${className}`}
      >
        <span
          className={`${size === "sm" ? "w-3 h-3" : "w-3.5 h-3.5"
            } rounded-full bg-zinc-500 dark:bg-zinc-400 flex items-center justify-center shrink-0`}
        >
          <span className="w-1.5 h-0.5 bg-white rounded-full" />
        </span>
        <span>Đã xóa bởi Curator</span>
      </span>
    );
  }

  // 2. Đã duyệt (Approved / Completed / Ready)
  if (
    normStatus === "approved" ||
    normStatus === "completed" ||
    normStatus === "ready"
  ) {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full bg-slate-100 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700/80 text-emerald-700 dark:text-emerald-400 font-semibold shrink-0 select-none ${size === "sm" ? "px-2.5 py-0.5 text-[11px]" : "px-3 py-1 text-xs"
          } ${className}`}
      >
        <span
          className={`${size === "sm" ? "w-3 h-3" : "w-3.5 h-3.5"
            } rounded-full bg-emerald-600 dark:bg-emerald-500 flex items-center justify-center shrink-0`}
        >
          <Check
            className={`${size === "sm" ? "w-2 h-2" : "w-2.5 h-2.5"} text-white stroke-[3.5]`}
          />
        </span>
        <span>Đã duyệt</span>
      </span>
    );
  }

  // 3. Bị từ chối (Rejected)
  if (normStatus === "rejected") {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full bg-slate-100 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700/80 text-rose-700 dark:text-rose-400 font-semibold shrink-0 select-none ${size === "sm" ? "px-2.5 py-0.5 text-[11px]" : "px-3 py-1 text-xs"
          } ${className}`}
      >
        <span
          className={`${size === "sm" ? "w-3 h-3" : "w-3.5 h-3.5"
            } rounded-full bg-rose-600 dark:bg-rose-500 flex items-center justify-center shrink-0`}
        >
          <X
            className={`${size === "sm" ? "w-2 h-2" : "w-2.5 h-2.5"} text-white stroke-[3.5]`}
          />
        </span>
        <span>Bị từ chối</span>
      </span>
    );
  }

  // 4. Đang nhập video (Importing - YouTube)
  if (normStatus === "importing") {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800/80 text-sky-700 dark:text-sky-300 font-semibold shrink-0 select-none ${
          size === "sm" ? "px-2.5 py-0.5 text-[11px]" : "px-3 py-1 text-xs"
        } ${className}`}
      >
        <Loader2
          className={`${size === "sm" ? "w-3 h-3" : "w-3.5 h-3.5"} shrink-0 animate-spin text-sky-600 dark:text-sky-400`}
        />
        <span>Đang nhập video</span>
      </span>
    );
  }

  // 5. Đang kiểm duyệt nội dung (Moderating)
  if (normStatus === "moderating") {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full bg-violet-50 dark:bg-violet-950/60 border border-violet-200 dark:border-violet-800/80 text-violet-700 dark:text-violet-300 font-semibold shrink-0 select-none ${
          size === "sm" ? "px-2.5 py-0.5 text-[11px]" : "px-3 py-1 text-xs"
        } ${className}`}
      >
        <ShieldAlert
          className={`${size === "sm" ? "w-3 h-3" : "w-3.5 h-3.5"} shrink-0 animate-pulse text-violet-600 dark:text-violet-400`}
        />
        <span>Đang kiểm duyệt nội dung</span>
      </span>
    );
  }

  // 6. Chờ kiểm định (Pending)
  if (normStatus === "pending" || normStatus === "pending_review") {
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
        <span>Chờ kiểm định</span>
      </span>
    );
  }

  // 7. Đang tải video (Processing / Mặc định)
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full bg-slate-100 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700/80 text-amber-700 dark:text-amber-400 font-semibold shrink-0 select-none ${size === "sm" ? "px-2.5 py-0.5 text-[11px]" : "px-3 py-1 text-xs"
        } ${className}`}
    >
      <svg
        className={`${size === "sm" ? "w-3 h-3" : "w-3.5 h-3.5"} shrink-0 text-amber-600 dark:text-amber-400`}
        viewBox="0 0 24 24"
        fill="none"
      >
        <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
        <path d="M 12 3 A 9 9 0 0 1 12 21 Z" fill="currentColor" />
      </svg>
      <span>Đang tải video</span>
    </span>
  );
}

