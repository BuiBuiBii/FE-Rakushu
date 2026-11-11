"use client";

import React from "react";
import { TableProperties } from "lucide-react";
import { BillingCycle } from "@/types/subscription";
import { cn } from "@/lib/utils";

interface PricingHeaderProps {
  billingCycle: BillingCycle;
  onBillingCycleChange: (cycle: BillingCycle) => void;
  onOpenCompare: () => void;
}

export function PricingHeader({
  billingCycle,
  onBillingCycleChange,
  onOpenCompare,
}: PricingHeaderProps) {
  return (
    <div className="relative w-full px-4 pt-6 pb-4 md:pt-10 md:pb-6 text-center">
      {/* Content */}
      <div className="relative z-10 max-w-3xl mx-auto space-y-3.5">
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight text-[#2d3436] dark:text-white leading-tight">
          Bảng giá đơn giản, minh bạch
        </h1>

        <p className="text-slate-500 dark:text-slate-400 text-sm md:text-base max-w-2xl mx-auto font-normal leading-relaxed">
          Lựa chọn gói dịch vụ phù hợp nhất với nhu cầu thụ đắc tiếng Nhật của
          bạn. Không phí ẩn, mở khóa toàn diện sức mạnh học qua video tương tác.
        </p>

        {/* Monthly / Yearly Billing Toggle + Compare Button */}
        <div className="pt-3 flex flex-col sm:flex-row items-center justify-center gap-3">
          <div className="inline-flex items-center p-1 rounded-full bg-slate-100 dark:bg-slate-800/80 border border-slate-200/90 dark:border-slate-700 shadow-inner">
            <button
              type="button"
              onClick={() => onBillingCycleChange("monthly")}
              className={cn(
                "px-5 py-2 rounded-full text-xs md:text-sm font-bold transition-all duration-200 cursor-pointer",
                billingCycle === "monthly"
                  ? "bg-white dark:bg-[#1c2630] text-slate-900 dark:text-white shadow-xs"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              )}
            >
              Hàng tháng
            </button>

            <button
              type="button"
              onClick={() => onBillingCycleChange("yearly")}
              className={cn(
                "flex items-center gap-1.5 px-5 py-2 rounded-full text-xs md:text-sm font-bold transition-all duration-200 cursor-pointer",
                billingCycle === "yearly"
                  ? "bg-white dark:bg-[#1c2630] text-slate-900 dark:text-white shadow-xs"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              )}
            >
              <span>Hàng năm</span>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-black bg-[#E8A33D] text-slate-950 uppercase tracking-tight shadow-2xs">
                -25%
              </span>
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenCompare}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white dark:bg-[#1c2630] hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs md:text-sm font-bold text-slate-700 dark:text-slate-200 transition-all shadow-2xs cursor-pointer"
          >
            <TableProperties className="w-4 h-4 text-[#5B8267] dark:text-[#7ba989]" />
            <span>So sánh chi tiết các gói</span>
          </button>
        </div>
      </div>
    </div>
  );
}
