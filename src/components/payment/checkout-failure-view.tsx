"use client";

import React from "react";
import Link from "next/link";
import { PaymentOrderSummary } from "@/types/payment";
import {
  CheckoutReceiptRow,
  CheckoutResultLayout,
  getCycleSummaryLabel,
  getPaymentMethodInfo,
} from "./checkout-result-layout";

interface CheckoutFailureViewProps {
  orderSummary: PaymentOrderSummary;
  planFeatures?: string[];
  periodLabel?: string;
  onRetry: () => void;
  onCancel?: () => void;
  isRetrying?: boolean;
  isCancelling?: boolean;
}

export function CheckoutFailureView({
  orderSummary,
  planFeatures = [],
  periodLabel,
  onRetry,
  onCancel,
  isRetrying = false,
  isCancelling = false,
}: CheckoutFailureViewProps) {
  const isExpired =
    orderSummary.status === "expired" ||
    orderSummary.responseCode === "11" ||
    (orderSummary.failureReason || "").toLowerCase().includes("hết hạn");

  const cycleSummaryLabel = getCycleSummaryLabel(
    orderSummary.billingCycle,
    periodLabel
  );
  const paymentMethod = getPaymentMethodInfo(orderSummary.paymentMethod);

  const rows: CheckoutReceiptRow[] = [
    {
      label: "Gói đăng ký",
      value: (
        <>
          <span className="font-bold">{orderSummary.planName}</span>{" "}
          <span className="font-normal text-slate-500 dark:text-slate-400">
            ({cycleSummaryLabel})
          </span>
        </>
      ),
    },
    {
      label: "Thời gian khởi tạo",
      value: <span className="font-mono">{orderSummary.createdAt}</span>,
    },
    {
      label: "Phương thức thanh toán",
      badge: paymentMethod.badge,
      value: paymentMethod.label,
    },
  ];

  if (orderSummary.responseCode) {
    rows.push({
      label: "Mã phản hồi cổng",
      value: `VNPay Code ${orderSummary.responseCode}`,
      highlightClassName: isExpired
        ? "text-amber-600 dark:text-amber-400 font-mono font-semibold"
        : "text-rose-600 dark:text-rose-400 font-mono font-semibold",
    });
  }

  const displayFeatures =
    planFeatures.length > 0
      ? planFeatures
      : [
          "Tài khoản của bạn chưa bị trừ tiền cho phiên giao dịch này.",
          "Bạn có thể thanh toán lại ngay qua VNPay hoặc chọn gói khác.",
          "Quyền lợi gói sẽ được kích hoạt tức thì sau khi hoàn tất.",
        ];

  return (
    <CheckoutResultLayout
      tone={isExpired ? "amber" : "rose"}
      statusPill={
        isExpired ? "Giao dịch đã hết hạn chờ" : "Giao dịch không thành công"
      }
      heading={
        isExpired ? "Hết thời gian thanh toán" : "Thanh toán chưa hoàn tất"
      }
      subtitle={
        orderSummary.failureReason ||
        "Giao dịch của bạn đã bị hủy hoặc gặp gián đoạn. Tài khoản của bạn chưa bị trừ tiền và bạn có thể thử thanh toán lại ngay."
      }
      receiptEyebrow="Thông tin phiên giao dịch"
      receiptTitle="Chi tiết đơn hàng"
      receiptBadge={isExpired ? "Đã hết hạn" : "Chưa thanh toán"}
      orderCode={orderSummary.orderCode}
      rows={rows}
      totalLabel="Số tiền cần thanh toán"
      totalHint="Chưa phát sinh trừ tiền · Có thể thử thanh toán lại"
      totalAmount={orderSummary.finalTotal}
      rightTitle={`Gói ${orderSummary.planName}`}
      rightSubtitle={
        isExpired
          ? "Phiên thanh toán đã hết hạn, vui lòng tạo lại giao dịch"
          : "Giao dịch đang chờ hoàn tất thanh toán"
      }
      features={displayFeatures}
      primaryAction={
        <button
          type="button"
          onClick={onRetry}
          disabled={isRetrying || isCancelling}
          className={`w-full py-3.5 px-5 rounded-xl text-white font-bold text-xs sm:text-sm transition-all flex items-center justify-center shadow-xs cursor-pointer disabled:opacity-60 ${
            isExpired
              ? "bg-amber-600 hover:bg-amber-700"
              : "bg-rose-600 hover:bg-rose-700"
          }`}
        >
          {isRetrying
            ? "Đang chuẩn bị cổng VNPay..."
            : "Thanh toán lại qua VNPay"}
        </button>
      }
      secondaryActions={
        <div className={onCancel ? "grid grid-cols-2 gap-2.5" : "grid grid-cols-1"}>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              disabled={isRetrying || isCancelling}
              className="py-3 px-4 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/60 dark:bg-rose-950/30 hover:bg-rose-100 dark:hover:bg-rose-950/60 text-rose-600 dark:text-rose-400 font-bold text-xs transition-colors flex items-center justify-center cursor-pointer disabled:opacity-60"
              title="Hủy phiên thanh toán hiện tại"
            >
              {isCancelling ? "Đang hủy đơn..." : "Hủy đơn hàng này"}
            </button>
          )}

          <Link
            href="/subscription"
            className="py-3 px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600 text-slate-700 dark:text-slate-200 font-bold text-xs transition-colors flex items-center justify-center"
          >
            Chọn gói khác
          </Link>
        </div>
      }
    />
  );
}
