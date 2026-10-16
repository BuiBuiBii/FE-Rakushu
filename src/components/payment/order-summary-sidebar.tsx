"use client";

import React, { useState } from "react";
import { Tag, Check, X, ShieldCheck, ChevronDown, Lock, Loader2, Trash2 } from "lucide-react";
import { PricingPlan, BillingCycle } from "@/types/subscription";
import { VoucherCode } from "@/types/payment";
import { AVAILABLE_VOUCHERS, formatVND } from "@/services/payment-data";
import { PRICING_PLANS } from "@/services/subscription-data";
import { cn } from "@/lib/utils";

interface OrderSummarySidebarProps {
  selectedPlan: PricingPlan;
  billingCycle: BillingCycle;
  appliedVoucher: VoucherCode | null;
  onPlanChange: (planId: string) => void;
  onBillingCycleChange: (cycle: BillingCycle) => void;
  onApplyVoucher: (voucher: VoucherCode | null) => void;
  isLocked?: boolean;
  plans?: PricingPlan[];
  onCancelOrder?: () => void;
  isCancelling?: boolean;
}

export function OrderSummarySidebar({
  selectedPlan,
  billingCycle,
  appliedVoucher,
  onPlanChange,
  onBillingCycleChange,
  onApplyVoucher,
  isLocked = false,
  plans = PRICING_PLANS,
  onCancelOrder,
  isCancelling = false,
}: OrderSummarySidebarProps) {
  const [isEnteringCode, setIsEnteringCode] = useState(false);
  const [voucherInput, setVoucherInput] = useState("");
  const [voucherError, setVoucherError] = useState<string | null>(null);
  const [isChangingPlan, setIsChangingPlan] = useState(false);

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

  const handleApplyVoucherSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isLocked) return;
    setVoucherError(null);
    const codeKey = voucherInput.trim().toUpperCase();
    if (!codeKey) {
      setVoucherError("Vui lòng nhập mã ưu đãi.");
      return;
    }
    const found = AVAILABLE_VOUCHERS[codeKey];
    if (found) {
      onApplyVoucher(found);
      setIsEnteringCode(false);
      setVoucherInput("");
    } else {
      setVoucherError("Mã giảm giá không hợp lệ hoặc đã hết hạn.");
    }
  };

  const handleQuickApply = (code: string) => {
    if (isLocked) return;
    setVoucherError(null);
    const found = AVAILABLE_VOUCHERS[code];
    if (found) {
      onApplyVoucher(found);
      setIsEnteringCode(false);
    }
  };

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

          {/* Toggle Change Plan button - ONLY allowed if NOT locked */}
          {!isLocked ? (
            <button
              type="button"
              onClick={() => setIsChangingPlan(!isChangingPlan)}
              className="text-[11px] font-bold text-[#5B8267] hover:text-[#476852] dark:text-[#7da78c] mt-1.5 inline-flex items-center gap-1 cursor-pointer transition-colors"
            >
              <span>{isChangingPlan ? "Đóng tùy chọn" : "Thay đổi gói & kỳ hạn"}</span>
              <ChevronDown
                className={cn(
                  "w-3.5 h-3.5 transition-transform",
                  isChangingPlan && "rotate-180"
                )}
              />
            </button>
          ) : (
            <div className="text-[11px] text-slate-400 dark:text-slate-500 mt-1.5 flex items-center gap-1">
              <Lock className="w-3 h-3 text-slate-400" />
              <span>Gói học đã cố định theo mã QR</span>
            </div>
          )}
        </div>
      </div>

      {/* Quick Plan Switcher Panel (Disabled if locked) */}
      {!isLocked && isChangingPlan && (
        <div className="p-3 bg-slate-50 dark:bg-neutral-800/60 rounded-xl border border-slate-200/80 dark:border-neutral-700 text-xs space-y-3 animate-in fade-in duration-200">
          <div>
            <label className="text-[11px] font-bold text-slate-500 block mb-1.5">
              Chọn gói học:
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {plans.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onPlanChange(p.id)}
                  className={cn(
                    "py-1.5 px-2 rounded-lg font-bold border text-center transition-all cursor-pointer text-xs",
                    selectedPlan.id === p.id
                      ? "bg-[#5B8267] text-white border-[#5B8267] shadow-xs"
                      : "bg-white dark:bg-neutral-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-neutral-700 hover:border-slate-300"
                  )}
                >
                  {p.name.replace("Gói ", "")}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-[11px] font-bold text-slate-500 block mb-1.5">
              Kỳ hạn thanh toán:
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => onBillingCycleChange("monthly")}
                className={cn(
                  "py-1.5 px-2 rounded-lg font-bold border text-center transition-all cursor-pointer text-xs",
                  billingCycle === "monthly"
                    ? "bg-[#5B8267] text-white border-[#5B8267] shadow-xs"
                    : "bg-white dark:bg-neutral-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-neutral-700"
                )}
              >
                1 Tháng
              </button>
              <button
                type="button"
                onClick={() => onBillingCycleChange("yearly")}
                className={cn(
                  "py-1.5 px-2 rounded-lg font-bold border text-center transition-all cursor-pointer flex items-center justify-center gap-1.5 text-xs",
                  billingCycle === "yearly"
                    ? "bg-[#5B8267] text-white border-[#5B8267] shadow-xs"
                    : "bg-white dark:bg-neutral-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-neutral-700"
                )}
              >
                <span>12 Tháng</span>
                <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-[#E8A33D] text-white font-extrabold">
                  -25%
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Divider */}
      <div className="border-t border-slate-100 dark:border-neutral-800" />

      {/* Voucher Code Section */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <div className="flex items-center gap-1.5 font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider text-[11px]">
            <Tag className="w-3.5 h-3.5 text-[#E8A33D]" />
            <span>Mã giảm giá</span>
          </div>

          {!appliedVoucher && !isEnteringCode && !isLocked && (
            <button
              type="button"
              onClick={() => setIsEnteringCode(true)}
              className="text-[#E8A33D] hover:text-[#d38f2a] font-bold text-xs cursor-pointer hover:underline transition-colors"
            >
              Nhập mã
            </button>
          )}
        </div>

        {/* If voucher applied */}
        {appliedVoucher ? (
          <div className="flex items-center justify-between p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-300">
            <div className="flex items-center gap-2">
              <span className="font-mono font-bold bg-white dark:bg-neutral-900 px-2 py-0.5 rounded border border-emerald-300 dark:border-emerald-700">
                {appliedVoucher.code}
              </span>
              <span className="text-[11px] truncate max-w-[150px]">
                {appliedVoucher.description}
              </span>
            </div>
            {!isLocked && (
              <button
                type="button"
                onClick={() => onApplyVoucher(null)}
                className="p-1 hover:bg-emerald-100 dark:hover:bg-emerald-900 rounded text-slate-500 cursor-pointer transition-colors"
                title="Gỡ mã giảm giá"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        ) : isEnteringCode && !isLocked ? (
          <form
            onSubmit={handleApplyVoucherSubmit}
            className="flex gap-2 items-center"
          >
            <input
              type="text"
              placeholder="VD: RAKUSHU"
              value={voucherInput}
              onChange={(e) => setVoucherInput(e.target.value)}
              className="flex-1 px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-800 uppercase focus:outline-none focus:ring-1 focus:ring-[#5B8267]"
              autoFocus
            />
            <button
              type="submit"
              className="px-3.5 py-2 text-xs font-bold rounded-xl bg-[#5B8267] text-white hover:bg-[#476852] transition-colors cursor-pointer shadow-2xs"
            >
              Áp dụng
            </button>
            <button
              type="button"
              onClick={() => {
                setIsEnteringCode(false);
                setVoucherError(null);
              }}
              className="p-1.5 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </form>
        ) : isLocked ? (
          <p className="text-[11px] text-slate-400 dark:text-slate-500">
            Số tiền đã được chốt cố định theo mã QR.
          </p>
        ) : (
          <p className="text-[11px] text-slate-400 dark:text-slate-500">
            Bạn chưa có voucher nào. Bấm &quot;Nhập mã&quot; để nhập thủ công.
          </p>
        )}

        {voucherError && (
          <p className="text-[11px] text-rose-500 font-medium">{voucherError}</p>
        )}

        {/* Suggestion tags (only when not locked) */}
        {!appliedVoucher && !isEnteringCode && !isLocked && (
          <div className="pt-1 flex flex-wrap gap-1.5 items-center">
            <span className="text-[10px] text-slate-400 font-medium">Gợi ý:</span>
            {["RAKUSHU", "TIETKIEM", "JLPTN2"].map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => handleQuickApply(c)}
                className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-slate-700 dark:text-slate-300 font-bold transition-colors cursor-pointer border border-slate-200/60 dark:border-neutral-700"
              >
                {c}
              </button>
            ))}
          </div>
        )}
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

        <div className="flex justify-between text-slate-600 dark:text-slate-400">
          <span>Phí giao dịch</span>
          <span className="text-[#5B8267] font-bold">Miễn phí</span>
        </div>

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
