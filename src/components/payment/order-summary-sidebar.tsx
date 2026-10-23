"use client";

import React from "react";
import { ShieldCheck, Lock, Loader2, Trash2 } from "lucide-react";
import { PricingPlan, BillingCycle } from "@/types/subscription";
import { VoucherCode } from "@/types/payment";
import { formatVND } from "@/services/payment-data";
import { PRICING_PLANS } from "@/services/subscription-data";
import { cn } from "@/lib/utils";

interface OrderSummarySidebarProps {
  selectedPlan: PricingPlan;
  billingCycle: BillingCycle;
  appliedVoucher: VoucherCode | null;
  onPlanChange?: (planId: string) => void;
  onBillingCycleChange?: (cycle: BillingCycle) => void;
  onApplyVoucher?: (voucher: VoucherCode | null) => void;
  isLocked?: boolean;
  plans?: PricingPlan[];
  onCancelOrder?: () => void;
  isCancelling?: boolean;
}

export function OrderSummarySidebar({
  selectedPlan,
  billingCycle,
  appliedVoucher,
  isLocked = false,
  onCancelOrder,
  isCancelling = false,
}: OrderSummarySidebarProps) {
  // Compute pricing
  const rawPrice =
    billingCycle === "yearly"
      ? selectedPlan.priceYearly * 12
      : selectedPlan.priceMonthly;

  let discountAmount = 0;
  if (appliedVoucher) {
    if (appliedVoucher.discountPercent) {
      discountAmount = Math.round(
        (rawPrice * appliedVoucher.discountPercent) / 100
      );
    } else if (appliedVoucher.discountAmount) {
      discountAmount = appliedVoucher.discountAmount;
    }
  }

  const finalTotal = Math.max(0, rawPrice - discountAmount);

  return (
    <div className="bg-white dark:bg-[#1E2421] rounded-2xl border border-slate-200/90 dark:border-neutral-800 p-5 sm:p-6 shadow-xs space-y-5 sticky top-24 font-sans">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-100 dark:border-neutral-800 pb-3">
        <h3 className="text-base sm:text-lg font-bold text-[#2D3436] dark:text-neutral-100 tracking-tight">
          Tóm tắt đơn hàng
        </h3>
        {isLocked ? (
          <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-neutral-800 text-slate-600 dark:text-slate-300 flex items-center gap-1 border border-slate-200 dark:border-neutral-700">
            <Lock className="w-3 h-3 text-slate-500" />
            <span>Đã chốt đơn</span>
          </span>
        ) : (
          <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-[#5B8267] dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800">
            Kích hoạt tức thì
          </span>
        )}
      </div>

      {/* Item Card */}
      <div className="flex gap-3.5 items-start">
        {/* Japanese Immersion Icon */}
        <div className="w-14 h-14 rounded-2xl bg-[#5B8267] flex flex-col items-center justify-center text-white shrink-0 shadow-xs border border-[#4d6f57]">
          <span className="text-xl font-bold font-japanese leading-none">楽</span>
          <span className="text-[8px] font-bold tracking-wider uppercase opacity-90 mt-0.5">
            PRO
          </span>
        </div>

        {/* Plan Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <h4 className="font-bold text-sm text-[#2D3436] dark:text-neutral-100 truncate">
              {selectedPlan.name}
            </h4>
            <span className="font-bold text-sm text-[#2D3436] dark:text-neutral-100 shrink-0">
              {formatVND(rawPrice)}
            </span>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {billingCycle === "yearly"
              ? "Gói 12 tháng (Tiết kiệm 25%)"
              : "Gói thanh toán theo tháng"}
          </p>
          <p className="text-[11px] text-slate-400 dark:text-slate-500">
            Số lượng: 1 tài khoản
          </p>
        </div>
      </div>

      {/* Divider */}
      <div className="border-t border-slate-100 dark:border-neutral-800" />

      {/* Breakdown Rows */}
      <div className="space-y-2.5 text-xs">
        <div className="flex justify-between text-slate-600 dark:text-slate-400">
          <span>Tạm tính</span>
          <span className="font-bold text-[#2D3436] dark:text-neutral-200">
            {formatVND(rawPrice)}
          </span>
        </div>

        {discountAmount > 0 && (
          <div className="flex justify-between text-[#5B8267] dark:text-emerald-400 font-bold">
            <span>Giảm giá ({appliedVoucher?.code})</span>
            <span>-{formatVND(discountAmount)}</span>
          </div>
        )}

        {/* Total */}
        <div className="pt-3 border-t border-slate-100 dark:border-neutral-800 flex justify-between items-baseline">
          <span className="text-sm font-bold text-[#2D3436] dark:text-neutral-100">
            Tổng cộng
          </span>
          <span className="text-2xl font-black text-[#5B8267] dark:text-[#7da78c] tracking-tight">
            {formatVND(finalTotal)}
          </span>
        </div>
      </div>

      {onCancelOrder && (
        <button
          type="button"
          onClick={onCancelOrder}
          disabled={isCancelling}
          className="w-full py-2.5 px-4 rounded-xl border border-slate-200 dark:border-neutral-700 hover:border-rose-300 dark:hover:border-rose-900 bg-white dark:bg-neutral-800 text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 font-semibold text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
        >
          {isCancelling ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-rose-500" />
          ) : (
            <Trash2 className="w-3.5 h-3.5 text-slate-400 group-hover:text-rose-500" />
          )}
          <span>{isCancelling ? "Đang hủy đơn hàng..." : "Hủy phiên thanh toán"}</span>
        </button>
      )}

      {/* Trust reassurance */}
      <div className="pt-2 flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-neutral-800">
        <ShieldCheck className="w-4 h-4 text-[#5B8267] shrink-0" />
        <span>Bảo hành hoàn tiền 7 ngày nếu không hài lòng.</span>
      </div>
    </div>
  );
}
