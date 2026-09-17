import React from "react";
import { CheckCircle2, AlertTriangle, Ban } from "lucide-react";
import { AccountStatus } from "@/types/admin";
import { cn } from "@/lib/utils";

interface AccountStatusBadgeProps {
  status: AccountStatus;
  className?: string;
  showIcon?: boolean;
}

export function AccountStatusBadge({
  status,
  className,
  showIcon = true,
}: AccountStatusBadgeProps) {
  switch (status) {
    case "active":
      return (
        <span
          className={cn(
            "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800/50",
            className
          )}
        >
          {showIcon && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />}
          <span>Hoạt động</span>
        </span>
      );
    case "suspended":
      return (
        <span
          className={cn(
            "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-800/50",
            className
          )}
        >
          {showIcon && <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />}
          <span>Tạm khóa</span>
        </span>
      );
    case "banned":
      return (
        <span
          className={cn(
            "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/40 dark:text-rose-400 dark:border-rose-800/50",
            className
          )}
        >
          {showIcon && <Ban className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0" />}
          <span>Đã khóa</span>
        </span>
      );
    default:
      return null;
  }
}

