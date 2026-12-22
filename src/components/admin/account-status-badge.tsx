import React from "react";
import { CheckCircle2, AlertTriangle, Ban, Clock } from "lucide-react";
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
            "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#5B8267]/12 text-[#3d654a] border border-[#5B8267]/25 dark:bg-[#5B8267]/25 dark:text-[#b5dec0] dark:border-[#7da78c]/50",
            className
          )}
        >
          {showIcon && <CheckCircle2 className="w-3.5 h-3.5 text-[#5B8267] dark:text-[#b5dec0] shrink-0" />}
          <span>Hoạt động</span>
        </span>
      );
    case "unverified":
      return (
        <span
          className={cn(
            "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-sky-50 text-sky-700 border border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800/50",
            className
          )}
        >
          {showIcon && <Clock className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />}
          <span>Chưa xác thực</span>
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

