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
    <div className="relative w-full rounded-3xl overflow-hidden bg-gradient-to-b from-[#385e45] via-[#2d4d38] to-[#203728] text-white px-6 pt-16 pb-28 md:pt-20 md:pb-36 text-center shadow-lg">
      {/* Decorative Dot Matrix Background */}
      <div
        className="absolute inset-0 opacity-15 pointer-events-none"
        style={{
          backgroundImage:
            "radial-gradient(circle, #ffffff 1.5px, transparent 1.5px)",
          backgroundSize: "24px 24px",
        }}
      />

      {/* Content */}
      <div className="relative z-10 max-w-3xl mx-auto space-y-4">
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-white leading-tight">
          Bảng giá đơn giản, minh bạch
        </h1>

        <p className="text-slate-200/90 text-sm md:text-base max-w-2xl mx-auto font-normal leading-relaxed">
          Lựa chọn gói dịch vụ phù hợp nhất với nhu cầu thụ đắc tiếng Nhật của
          bạn. Không phí ẩn, mở khóa toàn diện sức mạnh học qua video tương tác.
        </p>

        {/* Monthly / Yearly Billing Toggle + Compare Button */}
        <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-3">
          <div className="inline-flex items-center p-1 rounded-full bg-black/30 backdrop-blur-md border border-white/10 shadow-inner">
            <button
              onClick={() => onBillingCycleChange("monthly")}
              className={cn(
                "px-6 py-2 rounded-full text-xs md:text-sm font-bold transition-all duration-200",
                billingCycle === "monthly"
                  ? "bg-white text-slate-900 shadow-md"
                  : "text-slate-300 hover:text-white"
              )}
            >
              Hàng tháng
            </button>

            <button
              onClick={() => onBillingCycleChange("yearly")}
              className={cn(
                "flex items-center gap-1.5 px-6 py-2 rounded-full text-xs md:text-sm font-bold transition-all duration-200",
                billingCycle === "yearly"
                  ? "bg-white text-slate-900 shadow-md"
                  : "text-slate-300 hover:text-white"
              )}
            >
              <span>Hàng năm</span>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-black bg-[#E8A33D] text-slate-950 uppercase tracking-tight shadow-2xs">
                -25%
              </span>
            </button>
          </div>

          <button
            onClick={onOpenCompare}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/20 text-xs md:text-sm font-bold text-white transition-all shadow-sm"
          >
            <TableProperties className="w-4 h-4 text-amber-400" />
            <span>So sánh chi tiết các gói</span>
          </button>
        </div>
      </div>
    </div>
  );
}
