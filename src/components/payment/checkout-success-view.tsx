"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Sparkles,
  Download,
  Copy,
  Check,
  User,
  ArrowRight,
  Calendar,
  CreditCard,
} from "lucide-react";
import { PaymentOrderSummary } from "@/types/payment";
import { formatVND } from "@/services/payment-data";

interface CheckoutSuccessViewProps {
  orderSummary: PaymentOrderSummary;
}

export function CheckoutSuccessView({ orderSummary }: CheckoutSuccessViewProps) {
  const [copiedCode, setCopiedCode] = useState(false);

  const handleCopyOrderCode = () => {
    navigator.clipboard.writeText(orderSummary.orderCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handlePrint = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8 animate-in fade-in-50 duration-500 font-sans">
      {/* Celebration Header */}
      <div className="text-center space-y-3 pt-4">
        <div className="w-16 h-16 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-[#5B8267] dark:text-emerald-300 flex items-center justify-center mx-auto shadow-inner border border-emerald-200/60 dark:border-emerald-800">
          <CheckCircle2 className="w-9 h-9 stroke-[2.5]" />
        </div>

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-[#5B8267] dark:text-emerald-300 text-xs font-semibold">
          <Sparkles className="w-3.5 h-3.5 text-[#E8A33D]" />
          <span>Giao dịch hoàn tất thành công</span>
        </div>

        <h2 className="text-2xl sm:text-3xl font-extrabold text-[#2D3436] dark:text-neutral-100 tracking-tight">
          Chào mừng bạn đến với {orderSummary.planName}!
        </h2>

        <p className="text-sm text-slate-500 max-w-lg mx-auto">
          Tài khoản{" "}
          <strong className="text-[#2D3436] dark:text-neutral-200">
            {orderSummary.customerEmail}
          </strong>{" "}
          đã được nâng cấp đặc quyền{" "}
          <span className="text-[#5B8267] font-bold">
            {orderSummary.planName}
          </span>
          .
        </p>
      </div>

      {/* Digital Receipt Card */}
      <div className="bg-white dark:bg-[#1E2421] rounded-2xl border border-slate-200/90 dark:border-neutral-800 p-6 sm:p-8 shadow-xs space-y-5">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-neutral-800">
          <div>
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
              Biên lai thanh toán điện tử
            </span>
            <h3 className="text-base sm:text-lg font-bold text-[#2D3436] dark:text-neutral-100">
              Chi tiết giao dịch
            </h3>
          </div>
          <span className="text-xs font-bold px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-[#5B8267] dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800">
            Đã kích hoạt ngay
          </span>
        </div>

        <div className="space-y-3 text-xs">
          <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-neutral-800/60">
            <span className="text-slate-500">Mã đơn hàng</span>
            <div className="flex items-center gap-2">
              <span className="font-mono font-bold text-[#2D3436] dark:text-neutral-100">
                {orderSummary.orderCode}
              </span>
              <button
                type="button"
                onClick={handleCopyOrderCode}
                className="p-1 hover:bg-slate-100 dark:hover:bg-neutral-800 rounded text-slate-400 hover:text-slate-700 cursor-pointer transition-colors"
                title="Sao chép"
              >
                {copiedCode ? (
                  <Check className="w-3.5 h-3.5 text-[#5B8267]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-neutral-800/60">
            <span className="text-slate-500">Gói đăng ký</span>
            <span className="font-bold text-[#2D3436] dark:text-neutral-100">
              {orderSummary.planName} (
              {orderSummary.billingCycle === "yearly" ? "Gói 12 tháng" : "Gói 1 tháng"}
              )
            </span>
          </div>

          <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-neutral-800/60">
            <span className="text-slate-500">Hạn sử dụng</span>
            <span className="font-medium text-[#2D3436] dark:text-neutral-100 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              Đến hết {orderSummary.expiryDate}
            </span>
          </div>

          <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-neutral-800/60">
            <span className="text-slate-500">Phương thức thanh toán</span>
            <span className="font-medium text-[#2D3436] dark:text-neutral-100 flex items-center gap-1.5">
              <CreditCard className="w-3.5 h-3.5 text-slate-400" />
              {orderSummary.paymentMethod === "vnpay"
                ? "Cổng thanh toán VNPAY"
                : orderSummary.paymentMethod === "sepay"
                ? "Cổng thanh toán SePay"
                : orderSummary.paymentMethod === "vietqr"
                ? "Chuyển khoản VietQR 24/7"
                : "Ví điện tử MoMo"}
            </span>
          </div>

          {orderSummary.voucherCode && (
            <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-neutral-800/60 text-[#5B8267] font-bold">
              <span>Mã giảm giá ({orderSummary.voucherCode})</span>
              <span>-{formatVND(orderSummary.discountAmount)}</span>
            </div>
          )}

          <div className="flex items-center justify-between pt-2 text-sm">
            <span className="font-bold text-[#2D3436] dark:text-neutral-100">
              Tổng số tiền đã thanh toán
            </span>
            <span className="text-xl font-black text-[#5B8267] dark:text-[#7da78c]">
              {formatVND(orderSummary.finalTotal)}
            </span>
          </div>
        </div>

        {/* Buttons */}
        <div className="pt-3 flex flex-col sm:flex-row items-center gap-3">
          <Link
            href="/video_library"
            className="w-full sm:flex-1 py-3.5 px-5 rounded-xl bg-[#5B8267] hover:bg-[#476852] text-white font-bold text-xs transition-all flex items-center justify-center gap-2 shadow-xs"
          >
            <span>Vào Thư viện Video học ngay</span>
            <ArrowRight className="w-4 h-4" />
          </Link>

          <Link
            href="/profile"
            className="w-full sm:w-auto py-3.5 px-5 rounded-xl border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-700 dark:text-slate-300 font-bold text-xs hover:border-[#5B8267]/50 transition-colors flex items-center justify-center gap-1.5"
          >
            <User className="w-3.5 h-3.5" />
            <span>Hồ sơ của tôi</span>
          </Link>

          <button
            type="button"
            onClick={handlePrint}
            className="w-full sm:w-auto py-3.5 px-4 rounded-xl border border-slate-200 dark:border-neutral-700 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 font-medium text-xs hover:bg-slate-50 dark:hover:bg-neutral-800 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>In hóa đơn</span>
          </button>
        </div>
      </div>
    </div>
  );
}
