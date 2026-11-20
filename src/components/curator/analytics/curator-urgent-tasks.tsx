"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  AlertTriangle,
  Film,
  Sparkles,
  MessageSquareQuote,
  Mic,
  Clock,
} from "lucide-react";
import { UrgentTaskItemDto } from "@/types/curator-analytics";
import { cn } from "@/lib/utils";

interface CuratorUrgentTasksProps {
  tasks: UrgentTaskItemDto[];
}

const TYPE_ICONS = {
  video: Film,
  oov: Sparkles,
  report: MessageSquareQuote,
  shadowing: Mic,
};

const PRIORITY_BADGES = {
  high: {
    label: "Ưu tiên cao",
    className:
      "bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-300 border-rose-200/80 dark:border-rose-900/60",
  },
  medium: {
    label: "Trung bình",
    className:
      "bg-amber-50 dark:bg-amber-950/50 text-[#994f15] dark:text-amber-300 border-amber-200/80 dark:border-amber-800/60",
  },
  low: {
    label: "Bình thường",
    className:
      "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700",
  },
};

function formatTaskTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function CuratorUrgentTasks({ tasks }: CuratorUrgentTasksProps) {
  if (tasks.length === 0) {
    return (
      <section className="rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 p-6 text-center">
        <p className="text-sm font-bold text-[#5B8267] dark:text-emerald-400">
          ✓ Tất cả tác vụ kiểm định đã được giải quyết xong!
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Không có khiếu nại hoặc từ mới nào tồn đọng trong hàng đợi ưu tiên.
        </p>
      </section>
    );
  }

  return (
    <section className="rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-[#2D3436] dark:text-slate-100">
            Hàng đợi Tác vụ Cần xử lý Gấp
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Các yêu cầu có mức độ ưu tiên cao, nhiều lượt học viên khiếu nại hoặc từ mới xuất hiện nhiều lần
          </p>
        </div>
        <span className="text-xs font-semibold text-slate-400 tabular-nums">
          {tasks.length} mục đang chờ
        </span>
      </div>

      <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
        {tasks.map((task) => {
          const Icon = TYPE_ICONS[task.type] || AlertTriangle;
          const priority = PRIORITY_BADGES[task.priority] || PRIORITY_BADGES.low;

          return (
            <div
              key={task.id}
              className="py-3 sm:py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 px-2 rounded-xl transition-colors"
            >
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0 text-slate-600 dark:text-slate-300 mt-0.5">
                  <Icon className="w-4 h-4" />
                </div>

                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-[#2D3436] dark:text-slate-100 truncate">
                      {task.title}
                    </span>
                    <span
                      className={cn(
                        "inline-flex items-center px-2 py-0.2 rounded-full text-[10px] font-bold border shrink-0",
                        priority.className
                      )}
                    >
                      {priority.label}
                    </span>
                  </div>

                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                    {task.subtitle}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pl-12 sm:pl-0">
                <span className="text-[11px] text-slate-400 tabular-nums flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {formatTaskTime(task.createdAt)}
                </span>

                <Link
                  href={task.targetHref}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#5B8267] hover:bg-[#476852] text-white text-xs font-bold transition-colors shrink-0 shadow-xs"
                >
                  <span>Xử lý</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
