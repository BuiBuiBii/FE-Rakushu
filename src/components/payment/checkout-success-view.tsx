"use client";

import React from "react";
import Link from "next/link";
import { PaymentOrderSummary } from "@/types/payment";
import { formatVND } from "@/services/payment-data";
import {
  CheckoutReceiptRow,
  CheckoutResultLayout,
  getCycleSummaryLabel,
  getPaymentMethodInfo,
} from "./checkout-result-layout";

interface CheckoutSuccessViewProps {
  orderSummary: PaymentOrderSummary;
  planFeatures?: string[];
  periodLabel?: string;
}

export function CheckoutSuccessView({
  orderSummary,
  planFeatures = [],
  periodLabel,
}: CheckoutSuccessViewProps) {
  const handlePrint = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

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
      label: "Hạn sử dụng",
      value: `Đến hết ${orderSummary.expiryDate}`,
    },
    {
      label: "Phương thức thanh toán",
      badge: paymentMethod.badge,
      value: paymentMethod.label,
    },
    {
      label: "Thời gian ghi nhận",
      value: <span className="font-mono">{orderSummary.createdAt}</span>,
    },
  ];

  if (orderSummary.voucherCode) {
    rows.push({
      label: `Mã giảm giá (${orderSummary.voucherCode})`,
      value: `-${formatVND(orderSummary.discountAmount)}`,
      highlightClassName: "text-[#5B8267] dark:text-[#b5dec0] font-bold",
    });
  }

  const displayFeatures =
    planFeatures.length > 0
      ? planFeatures
      : [
          "Mở khóa toàn bộ Thư viện Video học chất lượng cao.",
          "Lưu tiến độ học tập & ôn luyện từ vựng, Kanji không giới hạn.",
          "Biên lai điện tử đã được ghi nhận trên hệ thống.",
        ];

  return (
    <CheckoutResultLayout
      tone="brand"
      statusPill="Giao dịch hoàn tất thành công"
      heading={
        <>
          Chào mừng bạn đến với{" "}
          <span className="text-[#5B8267] dark:text-[#7da78c]">
            {orderSummary.planName}
          </span>
          !
        </>
      }
      subtitle={
        <>
          Tài khoản{" "}
          {orderSummary.customerEmail ? (
            <>
              <strong className="text-[#2D3436] dark:text-slate-200">
                {orderSummary.customerEmail}
              </strong>{" "}
            </>
          ) : (
            "của bạn "
          )}
          đã được nâng cấp và kích hoạt toàn bộ đặc quyền{" "}
          <span className="text-[#5B8267] dark:text-[#7da78c] font-bold">
            {orderSummary.planName}
          </span>{" "}
          ngay lập tức.
        </>
      }
      receiptEyebrow="Biên lai thanh toán điện tử"
      receiptTitle="Chi tiết giao dịch"
      receiptBadge="Đã kích hoạt ngay"
      orderCode={orderSummary.orderCode}
      rows={rows}
      totalLabel="Tổng số tiền đã thanh toán"
      totalHint="Đã bao gồm VAT · Không tự động gia hạn"
      totalAmount={orderSummary.finalTotal}
      rightTitle={`Đặc quyền ${orderSummary.planName}`}
      rightSubtitle="Sẵn sàng trải nghiệm ngay bây giờ"
      features={displayFeatures}
      primaryAction={
        <Link
          href="/video_library"
          className="w-full py-3.5 px-5 rounded-xl bg-[#5B8267] hover:bg-[#4a6b54] text-white font-bold text-xs sm:text-sm transition-all flex items-center justify-center shadow-xs"
        >
          Vào Thư viện Video học ngay
        </Link>
      }
      secondaryActions={
        <div className="grid grid-cols-2 gap-2.5">
          <Link
            href="/profile"
            className="py-3 px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-[#5B8267]/50 text-slate-700 dark:text-slate-200 font-bold text-xs transition-colors flex items-center justify-center"
          >
            Hồ sơ của tôi
          </Link>

          <button
            type="button"
            onClick={handlePrint}
            className="py-3 px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-[#5B8267]/50 text-slate-700 dark:text-slate-200 font-bold text-xs transition-colors flex items-center justify-center cursor-pointer"
          >
            In hóa đơn
          </button>
        </div>
      }
    />
  );
}
