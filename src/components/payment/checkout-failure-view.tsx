"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  XCircle,
  AlertTriangle,
  RotateCcw,
  Copy,
  Check,
  Calendar,
  CreditCard,
  ArrowLeft,
  Clock,
  Loader2,
  Trash2,
} from "lucide-react";
import { PaymentOrderSummary } from "@/types/payment";
import { formatVND } from "@/services/payment-data";

interface CheckoutFailureViewProps {
  orderSummary: PaymentOrderSummary;
  onRetry: () => void;
  onCancel?: () => void;
  isRetrying?: boolean;
  isCancelling?: boolean;
}

export function CheckoutFailureView({
  orderSummary,
  onRetry,
  onCancel,
  isRetrying = false,
  isCancelling = false,
}: CheckoutFailureViewProps) {
  const [copiedCode, setCopiedCode] = useState(false);

  const handleCopyOrderCode = () => {
    navigator.clipboard.writeText(orderSummary.orderCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const isExpired =
    orderSummary.status === "expired" ||
    orderSummary.responseCode === "11" ||
    (orderSummary.failureReason || "").toLowerCase().includes("hết hạn");

  return (
    <div className="max-w-3xl mx-auto space-y-8 animate-in fade-in-50 duration-500 font-sans">
      {/* Failure Header */}
      <div className="text-center space-y-3 pt-4">
        <div className="w-16 h-16 rounded-full bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto shadow-inner border border-rose-200/70 dark:border-rose-900">
          {isExpired ? (
            <Clock className="w-9 h-9 stroke-[2.5]" />
          ) : (
            <XCircle className="w-9 h-9 stroke-[2.5]" />
          )}
        </div>

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 text-xs font-semibold border border-rose-200/60 dark:border-rose-900/50">
          <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
          <span>
            {isExpired ? "Giao dịch đã hết hạn chờ" : "Giao dịch không thành công"}
          </span>
        </div>

        <h2 className="text-2xl sm:text-3xl font-extrabold text-[#2D3436] dark:text-neutral-100 tracking-tight">
          {isExpired ? "Hết thời gian thanh toán" : "Thanh toán chưa hoàn tất"}
        </h2>

        <p className="text-sm text-slate-500 dark:text-slate-400 max-w-lg mx-auto leading-relaxed">
          {orderSummary.failureReason ||
            "Giao dịch của bạn đã bị hủy hoặc gặp gián đoạn. Đừng lo lắng, tài khoản của bạn chưa bị trừ tiền và bạn có thể dễ dàng thanh toán lại ngay."}
        </p>
      </div>

      {/* Digital Receipt Card (Failure Mode) */}
      <div className="bg-white dark:bg-[#1E2421] rounded-2xl border border-slate-200/90 dark:border-neutral-800 p-6 sm:p-8 shadow-xs space-y-5">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-neutral-800">
          <div>
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
              Thông tin phiên giao dịch
            </span>
            <h3 className="text-base sm:text-lg font-bold text-[#2D3436] dark:text-neutral-100">
              Chi tiết đơn hàng
            </h3>
          </div>
          <span className="text-xs font-bold px-3 py-1 rounded-full bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border border-rose-200/60 dark:border-rose-900">
            {isExpired ? "Đã hết hạn (Expired)" : "Chưa thanh toán"}
          </span>
        </div>

        <div className="space-y-3 text-xs">
          <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-neutral-800/60">
            <span className="text-slate-500 dark:text-slate-400">Mã đơn hàng</span>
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
            <span className="text-slate-500 dark:text-slate-400">Gói đăng ký</span>
            <span className="font-bold text-[#2D3436] dark:text-neutral-100">
              {orderSummary.planName} (
              {orderSummary.billingCycle === "yearly" ? "Gói 12 tháng" : "Gói 1 tháng"}
              )
            </span>
          </div>

          <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-neutral-800/60">
            <span className="text-slate-500 dark:text-slate-400">Thời gian khởi tạo</span>
            <span className="font-medium text-[#2D3436] dark:text-neutral-100 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              {orderSummary.createdAt}
            </span>
          </div>

          <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-neutral-800/60">
            <span className="text-slate-500 dark:text-slate-400">Phương thức thanh toán</span>
            <span className="font-medium text-[#2D3436] dark:text-neutral-100 flex items-center gap-1.5">
              <CreditCard className="w-3.5 h-3.5 text-slate-400" />
              Cổng thanh toán VNPay
            </span>
          </div>

          {orderSummary.responseCode && (
            <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-neutral-800/60">
              <span className="text-slate-500 dark:text-slate-400">Mã phản hồi cổng</span>
              <span className="font-mono font-semibold text-rose-600 dark:text-rose-400">
                VNPay Code {orderSummary.responseCode}
              </span>
            </div>
          )}

          <div className="flex items-center justify-between pt-2 text-sm">
            <span className="font-bold text-[#2D3436] dark:text-neutral-100">
              Số tiền cần thanh toán
            </span>
            <span className="text-xl font-black text-rose-600 dark:text-rose-400">
              {formatVND(orderSummary.finalTotal)}
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="pt-3 flex flex-col sm:flex-row items-center gap-3">
          <button
            type="button"
            onClick={onRetry}
            disabled={isRetrying || isCancelling}
            className="w-full sm:flex-1 py-3.5 px-5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs transition-all flex items-center justify-center gap-2 shadow-xs cursor-pointer disabled:opacity-60"
          >
            {isRetrying ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <RotateCcw className="w-4 h-4" />
            )}
            <span>{isRetrying ? "Đang chuẩn bị cổng VNPay..." : "Thanh toán lại qua VNPay"}</span>
          </button>

          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              disabled={isRetrying || isCancelling}
              className="w-full sm:w-auto py-3.5 px-5 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/60 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 font-bold text-xs hover:bg-rose-100 dark:hover:bg-rose-950/60 transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
              title="Hủy phiên thanh toán hiện tại"
            >
              {isCancelling ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Trash2 className="w-3.5 h-3.5" />
              )}
              <span>{isCancelling ? "Đang hủy đơn..." : "Hủy đơn hàng này"}</span>
            </button>
          )}

          <Link
            href="/subscription"
            className="w-full sm:w-auto py-3.5 px-5 rounded-xl border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-700 dark:text-slate-300 font-bold text-xs hover:border-slate-300 dark:hover:border-neutral-600 transition-colors flex items-center justify-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Chọn gói khác</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
