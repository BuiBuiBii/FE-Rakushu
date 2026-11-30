"use client";

import React, { useState } from "react";
import { PaymentMethodType } from "@/types/payment";
import { formatVND } from "@/services/payment-data";
import { cn } from "@/lib/utils";

export type ResultTone = "brand" | "rose" | "amber";

export interface CheckoutReceiptRow {
  label: string;
  value: React.ReactNode;
  badge?: string;
  highlightClassName?: string;
}

interface CheckoutResultLayoutProps {
  tone: ResultTone;
  statusPill: string;
  heading: React.ReactNode;
  subtitle: React.ReactNode;
  receiptEyebrow: string;
  receiptTitle: string;
  receiptBadge: string;
  orderCode: string;
  rows: CheckoutReceiptRow[];
  totalLabel: string;
  totalHint: string;
  totalAmount: number;
  rightTitle: string;
  rightSubtitle: string;
  features: string[];
  primaryAction: React.ReactNode;
  secondaryActions: React.ReactNode;
}

const TONE_CLASSES: Record<
  ResultTone,
  {
    pill: string;
    dot: string;
    cardTopBorder: string;
    accentText: string;
  }
> = {
  brand: {
    pill: "bg-[#5B8267]/12 dark:bg-[#5B8267]/20 text-[#5B8267] dark:text-[#b5dec0] border-[#5B8267]/25 dark:border-[#7da78c]/40",
    dot: "bg-[#5B8267] dark:bg-[#b5dec0]",
    cardTopBorder: "border-t-2 border-t-[#5B8267] dark:border-t-[#5B8267]",
    accentText: "text-[#5B8267] dark:text-[#7da78c]",
  },
  rose: {
    pill: "bg-rose-500/12 dark:bg-rose-500/20 text-rose-600 dark:text-rose-300 border-rose-500/25 dark:border-rose-500/40",
    dot: "bg-rose-500 dark:bg-rose-400",
    cardTopBorder: "border-t-2 border-t-rose-500 dark:border-t-rose-500",
    accentText: "text-rose-600 dark:text-rose-400",
  },
  amber: {
    pill: "bg-amber-500/12 dark:bg-amber-500/20 text-amber-600 dark:text-amber-300 border-amber-500/25 dark:border-amber-500/40",
    dot: "bg-amber-500 dark:bg-amber-400",
    cardTopBorder: "border-t-2 border-t-amber-500 dark:border-t-amber-500",
    accentText: "text-amber-600 dark:text-amber-400",
  },
};

export function getCycleSummaryLabel(billingCycle?: string, periodLabel?: string): string {
  if (billingCycle === "yearly") return "Gói 12 tháng";
  if (periodLabel?.includes("tuần")) return "Gói 1 tuần";
  return "Gói 1 tháng";
}

export function getPaymentMethodInfo(method: PaymentMethodType): {
  badge: string;
  label: string;
} {
  if (method === "vnpay") {
    return { badge: "VNPAY", label: "Cổng thanh toán VNPAY" };
  }
  if (method === "sepay") {
    return { badge: "SEPAY", label: "Cổng thanh toán SePay" };
  }
  if (method === "vietqr") {
    return { badge: "VIETQR", label: "Chuyển khoản VietQR 24/7" };
  }
  return { badge: "MOMO", label: "Ví điện tử MoMo" };
}

/**
 * Shared 2-column checkout result layout (used across success, failed, and expired states).
 */
export function CheckoutResultLayout({
  tone,
  statusPill,
  heading,
  subtitle,
  receiptEyebrow,
  receiptTitle,
  receiptBadge,
  orderCode,
  rows,
  totalLabel,
  totalHint,
  totalAmount,
  rightTitle,
  rightSubtitle,
  features,
  primaryAction,
  secondaryActions,
}: CheckoutResultLayoutProps) {
  const [copiedCode, setCopiedCode] = useState(false);
  const styles = TONE_CLASSES[tone];

  const handleCopyOrderCode = () => {
    navigator.clipboard.writeText(orderCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-in fade-in-50 duration-500 font-sans pt-2">
      {/* Status Hero (No icons) */}
      <div className="text-center space-y-3 pt-2">
        <div
          className={cn(
            "inline-flex items-center gap-2 px-3.5 py-1 rounded-full border text-xs font-semibold",
            styles.pill
          )}
        >
          <span className={cn("w-1.5 h-1.5 rounded-full", styles.dot)} />
          <span>{statusPill}</span>
        </div>

        <h2 className="text-2xl sm:text-4xl font-extrabold text-[#2D3436] dark:text-white tracking-tight">
          {heading}
        </h2>

        <p className="text-sm text-slate-500 dark:text-slate-400 max-w-xl mx-auto leading-relaxed">
          {subtitle}
        </p>
      </div>

      {/* 2-Column Layout: Left Receipt Card + Right Plan Info & Action Buttons */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column: Digital Receipt / Session Info */}
        <div
          className={cn(
            "lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-6 sm:p-7 shadow-xs space-y-5",
            styles.cardTopBorder
          )}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                {receiptEyebrow}
              </span>
              <h3 className="text-lg font-extrabold text-[#2D3436] dark:text-white mt-0.5">
                {receiptTitle}
              </h3>
            </div>
            <span
              className={cn(
                "text-xs font-bold px-3 py-1 rounded-full border shrink-0",
                styles.pill
              )}
            >
              {receiptBadge}
            </span>
          </div>

          {/* Order Code Box */}
          <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/70 text-xs">
            <span className="text-slate-500 dark:text-slate-400 font-medium">
              Mã đơn hàng
            </span>
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="font-mono font-bold text-[#2D3436] dark:text-white truncate">
                {orderCode}
              </span>
              <button
                type="button"
                onClick={handleCopyOrderCode}
                className="px-2 py-0.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:text-[#5B8267] dark:hover:text-[#b5dec0] hover:border-[#5B8267]/50 transition-colors cursor-pointer shrink-0"
              >
                {copiedCode ? "Đã sao chép" : "Sao chép"}
              </button>
            </div>
          </div>

          {/* Transaction Metadata Rows */}
          <div className="space-y-3 text-xs">
            {rows.map((row, idx) => (
              <div
                key={`${row.label}-${idx}`}
                className={cn(
                  "flex items-center justify-between gap-3 py-1.5",
                  row.highlightClassName
                )}
              >
                <span
                  className={
                    row.highlightClassName
                      ? undefined
                      : "text-slate-500 dark:text-slate-400"
                  }
                >
                  {row.label}
                </span>
                <span
                  className={cn(
                    "font-semibold inline-flex items-center gap-2 text-right",
                    row.highlightClassName ? undefined : "text-[#2D3436] dark:text-slate-100"
                  )}
                >
                  {row.badge && (
                    <span className="px-2 py-0.5 rounded bg-sky-500/15 text-sky-700 dark:text-sky-300 font-mono text-[10px] font-bold tracking-wide">
                      {row.badge}
                    </span>
                  )}
                  <span>{row.value}</span>
                </span>
              </div>
            ))}
          </div>

          {/* Total Amount Footer */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-end justify-between gap-4">
            <div>
              <span className="text-sm font-bold text-[#2D3436] dark:text-white block">
                {totalLabel}
              </span>
              <span className="text-[11px] text-slate-400 dark:text-slate-500">
                {totalHint}
              </span>
            </div>
            <span
              className={cn(
                "text-2xl sm:text-3xl font-black tracking-tight shrink-0",
                styles.accentText
              )}
            >
              {formatVND(totalAmount)}
            </span>
          </div>
        </div>

        {/* Right Column: Plan Info & Actions */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-6 sm:p-7 shadow-xs space-y-5">
          <div>
            <h3 className="text-base font-extrabold text-[#2D3436] dark:text-white">
              {rightTitle}
            </h3>
            <p className={cn("text-xs font-medium mt-0.5", styles.accentText)}>
              {rightSubtitle}
            </p>
          </div>

          <ul className="space-y-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {features.map((feat, idx) => (
              <li key={idx} className="flex items-start gap-2.5">
                <span className={cn("w-1.5 h-1.5 rounded-full shrink-0 mt-1.5", styles.dot)} />
                <span>{feat}</span>
              </li>
            ))}
          </ul>

          <div className="pt-2 space-y-2.5">
            {primaryAction}
            {secondaryActions}
          </div>
        </div>
      </div>
    </div>
  );
}
