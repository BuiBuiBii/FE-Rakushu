"use client";

import React from "react";
import { Check, X } from "lucide-react";

export type CuratorVideoStatusKey =
  | "draft"
  | "pending"
  | "pending_review"
  | "processing"
  | "engine_processing"
  | "reviewing"
  | "completed"
  | "approved"
  | "ready"
  | "rejected"
  | "archived"
  | string;

interface CuratorVideoStatusBadgeProps {
  status?: CuratorVideoStatusKey;
  className?: string;
  size?: "sm" | "md";
}

/**
 * Badge trạng thái video phía Curator thiết kế theo chuẩn Figma:
 * - Dạng capsule (rounded-full) với nền xám nhạt nhẹ nhàng
 * - Icon hình tròn trực quan tương ứng với tiến trình:
 *   + Bản nháp (Draft): Vòng tròn nét đứt (dashed circle)
 *   + Chờ kiểm định (Pending): Vòng tròn lấp đầy 1/4 (25%)
 *   + Đang xử lý (In-Progress): Vòng tròn lấp đầy một nửa bên phải (50%)
 *   + Đang kiểm duyệt (In-Review): Vòng tròn lấp đầy 3/4 (75%)
 *   + Sẵn sàng (Completed): Vòng tròn đặc màu xanh lá kèm dấu tích trắng
 *   + Bị từ chối (Rejected): Vòng tròn đặc màu đỏ kèm dấu X trắng
 *   + Đã lưu trữ (Archived): Vòng tròn xám kèm gạch ngang trắng
 * - Giữ nguyên màu nhận diện và nhãn văn bản tiếng Việt
 */
export function CuratorVideoStatusBadge({
  status = "draft",
  className = "",
  size = "md",
}: CuratorVideoStatusBadgeProps) {
  const normStatus = (status || "").toLowerCase().trim();

  // 1. Bản nháp (Draft)
  if (normStatus === "draft") {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full bg-slate-100 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700/80 text-slate-800 dark:text-slate-200 font-semibold shrink-0 select-none ${
          size === "sm" ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs"
        } ${className}`}
      >
        <svg
          className={`${size === "sm" ? "w-3 h-3" : "w-3.5 h-3.5"} shrink-0 text-slate-600 dark:text-slate-400`}
          viewBox="0 0 24 24"
          fill="none"
        >
          <circle
            cx="12"
            cy="12"
            r="9"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeDasharray="3 3.5"
          />
        </svg>
        <span>Bản nháp</span>
      </span>
    );
  }

  // 2. Chờ kiểm định (Pending / Pending Review)
  if (normStatus === "pending" || normStatus === "pending_review") {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full bg-slate-100 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700/80 text-amber-700 dark:text-amber-400 font-semibold shrink-0 select-none ${
          size === "sm" ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs"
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

  // 3. Đang xử lý (In-Progress: Processing / Engine Processing) - Nửa vòng tròn 50%
  if (normStatus === "processing" || normStatus === "engine_processing") {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full bg-slate-100 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700/80 text-sky-700 dark:text-sky-300 font-semibold shrink-0 select-none ${
          size === "sm" ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs"
        } ${className}`}
      >
        <svg
          className={`${size === "sm" ? "w-3 h-3" : "w-3.5 h-3.5"} shrink-0 text-sky-600 dark:text-sky-400`}
          viewBox="0 0 24 24"
          fill="none"
        >
          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
          <path d="M 12 3 A 9 9 0 0 1 12 21 Z" fill="currentColor" />
        </svg>
        <span>Đang xử lý</span>
      </span>
    );
  }

  // 4. Đang kiểm duyệt (In-Review: Reviewing) - 3/4 vòng tròn 75%
  if (normStatus === "reviewing") {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full bg-slate-100 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700/80 text-indigo-700 dark:text-indigo-400 font-semibold shrink-0 select-none ${
          size === "sm" ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs"
        } ${className}`}
      >
        <svg
          className={`${size === "sm" ? "w-3 h-3" : "w-3.5 h-3.5"} shrink-0 text-indigo-600 dark:text-indigo-400`}
          viewBox="0 0 24 24"
          fill="none"
        >
          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
          <path d="M 12 3 A 9 9 0 1 1 3 12 L 12 12 Z" fill="currentColor" />
        </svg>
        <span>Đang kiểm duyệt</span>
      </span>
    );
  }

  // 5. Sẵn sàng / Hoàn tất (Completed: Completed / Approved / Ready) - Vòng tròn xanh lá kèm dấu check trắng
  if (
    normStatus === "completed" ||
    normStatus === "approved" ||
    normStatus === "ready"
  ) {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full bg-slate-100 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700/80 text-emerald-700 dark:text-emerald-400 font-semibold shrink-0 select-none ${
          size === "sm" ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs"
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
        <span>Sẵn sàng</span>
      </span>
    );
  }

  // 6. Bị từ chối (Rejected) - Vòng tròn đỏ kèm dấu X trắng
  if (normStatus === "rejected") {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full bg-slate-100 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700/80 text-rose-700 dark:text-rose-400 font-semibold shrink-0 select-none ${
          size === "sm" ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs"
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
        <span>Bị từ chối</span>
      </span>
    );
  }

  // 7. Đã lưu trữ / Xóa mềm (Archived) - Vòng tròn xám kèm gạch ngang trắng
  if (normStatus === "archived") {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full bg-slate-100 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700/80 text-zinc-600 dark:text-zinc-400 font-semibold shrink-0 select-none ${
          size === "sm" ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs"
        } ${className}`}
      >
        <span
          className={`${
            size === "sm" ? "w-3 h-3" : "w-3.5 h-3.5"
          } rounded-full bg-zinc-500 dark:bg-zinc-400 flex items-center justify-center shrink-0`}
        >
          <span className="w-1.5 h-0.5 bg-white rounded-full" />
        </span>
        <span>Đã lưu trữ</span>
      </span>
    );
  }

  // Mặc định fallback
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full bg-slate-100 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700/80 text-slate-700 dark:text-slate-300 font-semibold shrink-0 select-none ${
        size === "sm" ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs"
      } ${className}`}
    >
      <span
        className={`${size === "sm" ? "w-1.5 h-1.5" : "w-2 h-2"} rounded-full bg-slate-400 shrink-0`}
      />
      <span>{status}</span>
    </span>
  );
}

