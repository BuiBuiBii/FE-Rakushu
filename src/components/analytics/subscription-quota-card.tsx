"use client";

import React from "react";
import Link from "next/link";
import { AlertCircle, ArrowUpRight, CalendarClock, Sparkles } from "lucide-react";
import { ActiveSubscriptionDto } from "@/types/learner-analytics";
import { cn } from "@/lib/utils";

interface SubscriptionQuotaCardProps {
  subscription: ActiveSubscriptionDto | null;
}

const FEATURE_META: Record<string, { label: string; unit: string }> = {
  VIDEO: { label: "Video phân tích", unit: "video" },
  CHAT: { label: "Hỏi đáp AI", unit: "lượt" },
  QUIZ: { label: "Tạo bài Quiz", unit: "lượt" },
  CHARACTER: { label: "Ký tự phụ đề", unit: "ký tự" },
};

const BILLING_CYCLE_LABELS: Record<string, string> = {
  Weekly: "Theo tuần",
  Monthly: "Theo tháng",
  Yearly: "Theo năm",
};

function formatDateVi(iso?: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function SubscriptionQuotaCard({ subscription }: SubscriptionQuotaCardProps) {
  if (!subscription) {
    return (
      <section className="rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 flex flex-col justify-between h-full shadow-sm">
        <div>
          <h2 className="text-sm sm:text-base font-bold text-[#2D3436] dark:text-slate-100">
            Gói cước & Hạn mức
          </h2>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Theo dõi quyền lợi theo chu kỳ sử dụng hiện tại
          </p>
        </div>

        <div className="my-6 flex flex-col items-center text-center px-3">
          <Sparkles className="w-7 h-7 text-slate-300 dark:text-slate-600 mb-2.5" />
          <p className="text-xs sm:text-sm font-bold text-[#2D3436] dark:text-slate-100">
            Chưa có gói đang kích hoạt
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 max-w-[220px]">
            Nâng cấp gói học để mở rộng hạn mức nhập video, Quiz và trợ lý ngữ cảnh.
          </p>
          <Link
            href="/subscription"
            className="mt-3.5 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#5B8267] hover:bg-[#476852] text-white text-xs font-bold transition-colors"
          >
            <span>Xem các gói học</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div />
      </section>
    );
  }

  const orderedCodes = ["VIDEO", "CHAT", "QUIZ", "CHARACTER"];
  const sortedUsages = [...subscription.usages].sort((a, b) => {
    const ia = orderedCodes.indexOf(a.featureCode);
    const ib = orderedCodes.indexOf(b.featureCode);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  });

  const statusNormalized = subscription.status;
  const isActive = statusNormalized === "Active";

  return (
    <section className="rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 flex flex-col gap-3.5 h-full shadow-sm">
      {/* Card Heading - Gọn gàng */}
      <div className="flex items-start justify-between gap-2 shrink-0">
        <div>
          <h2 className="text-sm sm:text-base font-bold text-[#2D3436] dark:text-slate-100 leading-tight">
            Gói cước & Hạn mức
          </h2>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Hạn mức chu kỳ hiện tại · Cảnh báo từ ≥ 80%
          </p>
        </div>
        <Link
          href="/subscription"
          className="text-xs font-bold text-[#5B8267] hover:text-[#476852] dark:text-emerald-400 dark:hover:text-emerald-300 inline-flex items-center gap-0.5 shrink-0 hover:underline"
        >
          <span>Nâng cấp gói</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Active Plan Summary Strip - Thu gọn tinh tế */}
      <div className="rounded-xl bg-[#F8FAFC] dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 p-3 space-y-1.5 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-baseline gap-1.5 min-w-0">
            <span className="text-base font-extrabold text-[#2D3436] dark:text-white truncate">
              {subscription.plan.name}
            </span>
            {subscription.plan.japaneseName && (
              <span className="font-japanese text-sm font-bold text-[#5B8267] dark:text-emerald-400 shrink-0">
                {subscription.plan.japaneseName}
              </span>
            )}
          </div>

          <span
            className={cn(
              "inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0",
              isActive
                ? "bg-emerald-50 dark:bg-emerald-950/60 text-[#476852] dark:text-emerald-300 border-[#5B8267]/30"
                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700"
            )}
          >
            {statusNormalized}
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
          <span>
            Chu kỳ:{" "}
            <strong className="text-slate-700 dark:text-slate-200">
              {BILLING_CYCLE_LABELS[subscription.plan.billingCycle] ??
                subscription.plan.billingCycle}
            </strong>
          </span>
          <span className="inline-flex items-center gap-1 tabular-nums">
            <CalendarClock className="w-3 h-3 text-slate-400" />
            Hết hạn:{" "}
            <strong className="text-slate-700 dark:text-slate-200">
              {formatDateVi(subscription.endAt)}
            </strong>
          </span>
        </div>
      </div>

      {/* Feature Quota Progress Bars: Gọn gàng vừa vặn, chỉ cuộn khi số lượng thẻ vượt quá chiều cao */}
      <div className="flex-1 min-h-0 overflow-y-auto pr-1.5 space-y-2.5 sm:space-y-3">
        {sortedUsages.map((usage) => {
          const meta = FEATURE_META[usage.featureCode];
          const rawPercent =
            usage.maxValue > 0 ? (usage.usedValue / usage.maxValue) * 100 : 0;
          const barWidth = Math.min(100, Math.max(0, rawPercent));
          const isWarning = !usage.isOverLimit && rawPercent >= 80;

          const barColorClass = usage.isOverLimit
            ? "bg-rose-600 dark:bg-rose-500"
            : isWarning
            ? "bg-[#E8A33D]"
            : "bg-[#5B8267]";

          const valueTextClass = usage.isOverLimit
            ? "text-rose-600 dark:text-rose-400"
            : isWarning
            ? "text-[#c06d17] dark:text-amber-400"
            : "text-[#2D3436] dark:text-slate-100";

          return (
            <div
              key={usage.id}
              className="p-2.5 sm:p-3 rounded-xl bg-slate-50/70 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800/80 space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-xs font-bold text-[#2D3436] dark:text-slate-200 truncate">
                    {meta?.label || usage.featureName}
                  </span>
                  <span className="text-[9.5px] font-mono font-semibold text-slate-400 dark:text-slate-500">
                    {usage.featureCode}
                  </span>
                </div>

                {usage.isOverLimit && (
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-rose-50 dark:bg-rose-950/70 text-rose-600 dark:text-rose-300 border border-rose-200/80 dark:border-rose-800/70 shrink-0">
                    <AlertCircle className="w-2.5 h-2.5" />
                    Vượt hạn mức
                  </span>
                )}
              </div>

              <div className="h-2 w-full rounded-full bg-slate-200/70 dark:bg-slate-800 overflow-hidden">
                <div
                  className={cn("h-full rounded-full transition-all duration-500", barColorClass)}
                  style={{ width: `${barWidth}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-[10.5px] tabular-nums">
                <span className={cn("font-bold", valueTextClass)}>
                  {usage.usedValue.toLocaleString("vi-VN")} /{" "}
                  {usage.maxValue.toLocaleString("vi-VN")}{" "}
                  <span className="font-normal text-slate-400">{meta?.unit ?? ""}</span>
                </span>
                <span
                  className={cn(
                    "font-bold",
                    usage.isOverLimit
                      ? "text-rose-600 dark:text-rose-400"
                      : isWarning
                      ? "text-[#c06d17] dark:text-amber-400"
                      : "text-slate-400 dark:text-slate-500"
                  )}
                >
                  {Math.round(rawPercent)}%
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
