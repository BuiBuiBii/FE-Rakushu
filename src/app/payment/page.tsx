"use client";

import React, { Suspense, useState, useEffect, useMemo } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { CheckoutBreadcrumb } from "@/components/payment/checkout-breadcrumb";
import { OrderSummarySidebar } from "@/components/payment/order-summary-sidebar";
import { CheckoutPaymentMethods } from "@/components/payment/checkout-payment-methods";
import { CheckoutQRStep } from "@/components/payment/checkout-qr-step";
import { CheckoutSuccessView } from "@/components/payment/checkout-success-view";
import { PRICING_PLANS } from "@/services/subscription-data";
import {
  PaymentStep,
  PaymentMethodType,
  VoucherCode,
  PaymentOrderSummary,
} from "@/types/payment";
import { BillingCycle, PricingPlan } from "@/types/subscription";

function PaymentCheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // URL query params
  const initialPlanParam = searchParams.get("plan");
  const initialCycleParam = searchParams.get("cycle") as BillingCycle | null;

  // Wizard Step: "payment" -> "qr" -> "confirm"
  const [currentStep, setCurrentStep] = useState<PaymentStep>("payment");

  // Selected payment method & order note
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethodType>("vietqr");
  const [orderNote, setOrderNote] = useState("không cần");

  // Selected Plan
  const [selectedPlanId, setSelectedPlanId] = useState<string>(() => {
    if (initialPlanParam && PRICING_PLANS.some((p) => p.id === initialPlanParam)) {
      return initialPlanParam;
    }
    return "starters"; // Default to Immersion Pro
  });

  // Billing Cycle
  const [billingCycle, setBillingCycle] = useState<BillingCycle>(() => {
    if (initialCycleParam === "monthly" || initialCycleParam === "yearly") {
      return initialCycleParam;
    }
    return "yearly"; // Default to yearly (save 25%)
  });

  // Applied Voucher
  const [appliedVoucher, setAppliedVoucher] = useState<VoucherCode | null>(null);

  // Completed Order Summary
  const [completedOrder, setCompletedOrder] = useState<PaymentOrderSummary | null>(null);

  // Stable Order Code
  const [orderCode, setOrderCode] = useState<string>("");

  useEffect(() => {
    const randomDigits = Math.floor(100000 + Math.random() * 900000);
    setOrderCode(`RAK-${randomDigits}`);
  }, []);

  // Update if query params change
  useEffect(() => {
    if (initialPlanParam && PRICING_PLANS.some((p) => p.id === initialPlanParam)) {
      setSelectedPlanId(initialPlanParam);
    }
    if (initialCycleParam === "monthly" || initialCycleParam === "yearly") {
      setBillingCycle(initialCycleParam);
    }
  }, [initialPlanParam, initialCycleParam]);

  const selectedPlan: PricingPlan = useMemo(() => {
    return (
      PRICING_PLANS.find((p) => p.id === selectedPlanId) || PRICING_PLANS[1]
    );
  }, [selectedPlanId]);

  // Compute final price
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

  // Navigation handlers
  const handleProceedToQR = () => {
    setCurrentStep("qr");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleBackToPayment = () => {
    setCurrentStep("payment");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleFinishPayment = () => {
    const now = new Date();
    const formattedNow = `${now.getHours().toString().padStart(2, "0")}:${now
      .getMinutes()
      .toString()
      .padStart(2, "0")} ${now.getDate().toString().padStart(2, "0")}/${(
      now.getMonth() + 1
    )
      .toString()
      .padStart(2, "0")}/${now.getFullYear()}`;

    const expiryDate = new Date(now);
    if (billingCycle === "yearly") {
      expiryDate.setFullYear(expiryDate.getFullYear() + 1);
    } else {
      expiryDate.setMonth(expiryDate.getMonth() + 1);
    }
    const formattedExpiry = `${expiryDate.getDate().toString().padStart(2, "0")}/${(
      expiryDate.getMonth() + 1
    )
      .toString()
      .padStart(2, "0")}/${expiryDate.getFullYear()}`;

    setCompletedOrder({
      orderCode,
      planId: selectedPlan.id,
      planName: selectedPlan.name,
      billingCycle,
      unitPrice: rawPrice,
      totalBeforeDiscount: rawPrice,
      discountAmount,
      finalTotal,
      voucherCode: appliedVoucher?.code,
      paymentMethod: selectedMethod,
      customerName: "Nguyễn Văn Hùng",
      customerEmail: "hung.nguyen@rakushu.io",
      note: orderNote,
      createdAt: formattedNow,
      expiryDate: formattedExpiry,
    });

    setCurrentStep("confirm");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#121614] text-[#2D3436] dark:text-neutral-100 font-sans transition-colors duration-200 pb-16">
      {/* Top Container with Back Arrow Link & Title */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8">
        {/* Back Arrow Link (strictly the only way to go back) */}
        <div className="mb-2">
          {currentStep === "payment" && (
            <Link
              href="/subscription"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-[#5B8267] dark:hover:text-[#7da78c] transition-colors uppercase tracking-wider"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Quay lại bảng giá</span>
            </Link>
          )}

          {currentStep === "qr" && (
            <button
              type="button"
              onClick={handleBackToPayment}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-[#5B8267] dark:hover:text-[#7da78c] transition-colors uppercase tracking-wider cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Quay lại chọn phương thức</span>
            </button>
          )}

          {currentStep === "confirm" && (
            <Link
              href="/subscription"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-[#5B8267] dark:hover:text-[#7da78c] transition-colors uppercase tracking-wider"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Quay lại bảng giá</span>
            </Link>
          )}
        </div>

        {/* Page Title */}
        <h1 className="text-2xl sm:text-3xl font-black text-[#2D3436] dark:text-neutral-100 tracking-tight">
          Thanh Toán
        </h1>

        {/* Breadcrumb Steps (Non-clickable, visual progress only) */}
        <div className="mt-3 mb-7">
          <CheckoutBreadcrumb currentStep={currentStep} />
        </div>

        {/* Main 2-Column Layout */}
        {currentStep === "payment" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Column: 2 phương thức thanh toán, ghi chú, nút lấy mã */}
            <div className="lg:col-span-7 xl:col-span-8">
              <CheckoutPaymentMethods
                selectedMethod={selectedMethod}
                onSelectMethod={setSelectedMethod}
                note={orderNote}
                onNoteChange={setOrderNote}
                onProceedToQR={handleProceedToQR}
              />
            </div>

            {/* Right Column: Tóm tắt đơn hàng (Sticky) */}
            <div className="lg:col-span-5 xl:col-span-4">
              <OrderSummarySidebar
                selectedPlan={selectedPlan}
                billingCycle={billingCycle}
                appliedVoucher={appliedVoucher}
                onPlanChange={setSelectedPlanId}
                onBillingCycleChange={setBillingCycle}
                onApplyVoucher={setAppliedVoucher}
              />
            </div>
          </div>
        )}

        {/* Dedicated QR Step */}
        {currentStep === "qr" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Column: Quét mã QR & Thông tin chuyển tiền */}
            <div className="lg:col-span-7 xl:col-span-8">
              <CheckoutQRStep
                selectedMethod={selectedMethod}
                orderCode={orderCode || "RAK-889920"}
                finalTotal={finalTotal}
                onBackToMethods={handleBackToPayment}
                onConfirmDone={handleFinishPayment}
              />
            </div>

            {/* Right Column: Tóm tắt đơn hàng (Sticky, Locked) */}
            <div className="lg:col-span-5 xl:col-span-4">
              <OrderSummarySidebar
                selectedPlan={selectedPlan}
                billingCycle={billingCycle}
                appliedVoucher={appliedVoucher}
                onPlanChange={setSelectedPlanId}
                onBillingCycleChange={setBillingCycle}
                onApplyVoucher={setAppliedVoucher}
                isLocked={true}
              />
            </div>
          </div>
        )}

        {/* Step 4: Xác nhận & Hoàn tất */}
        {currentStep === "confirm" && completedOrder && (
          <CheckoutSuccessView orderSummary={completedOrder} />
        )}
      </div>
    </div>
  );
}

export default function PaymentPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] dark:bg-[#121614]">
          <div className="flex flex-col items-center gap-3">
            <div className="w-10 h-10 border-3 border-[#5B8267] border-t-transparent rounded-full animate-spin" />
            <p className="text-sm text-slate-500 font-sans font-medium">
              Đang chuẩn bị trang thanh toán...
            </p>
          </div>
        </div>
      }
    >
      <PaymentCheckoutContent />
    </Suspense>
  );
}
