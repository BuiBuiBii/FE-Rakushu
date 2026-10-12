"use client";

import React, { Suspense, useState, useEffect, useMemo } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { CheckoutBreadcrumb } from "@/components/payment/checkout-breadcrumb";
import { OrderSummarySidebar } from "@/components/payment/order-summary-sidebar";
import { CheckoutPaymentMethods } from "@/components/payment/checkout-payment-methods";
import { CheckoutQRStep } from "@/components/payment/checkout-qr-step";
import { CheckoutSuccessView } from "@/components/payment/checkout-success-view";
import { PRICING_PLANS, mapPlanItemToPricingPlan } from "@/services/subscription-data";
import { planApi } from "@/api";
import {
  PaymentStep,
  PaymentMethodType,
  VoucherCode,
  PaymentOrderSummary,
} from "@/types/payment";
import { BillingCycle, PricingPlan } from "@/types/subscription";

// Gliding animation variants for step transitions
const stepVariants = {
  enter: (direction: number) => ({
    x: direction > 0 ? 36 : -36,
    opacity: 0,
    filter: "blur(2px)",
  }),
  center: {
    x: 0,
    opacity: 1,
    filter: "blur(0px)",
    transition: {
      duration: 0.3,
      ease: [0.22, 1, 0.36, 1], // Smooth cubic-bezier glide
    },
  },
  exit: (direction: number) => ({
    x: direction > 0 ? -36 : 36,
    opacity: 0,
    filter: "blur(2px)",
    transition: {
      duration: 0.22,
      ease: [0.22, 1, 0.36, 1],
    },
  }),
};

function PaymentCheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // URL query params
  const initialPlanParam = searchParams.get("plan");
  const initialCycleParam = searchParams.get("cycle") as BillingCycle | null;

  // Wizard Step: "payment" -> "qr" -> "confirm"
  const [currentStep, setCurrentStep] = useState<PaymentStep>("payment");
  const [direction, setDirection] = useState<number>(1); // 1 = forward, -1 = back

  // Selected payment method & order note
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethodType>("vietqr");
  const [orderNote, setOrderNote] = useState("không cần");

  // Plans list & loading (Loaded dynamically from API)
  const [plans, setPlans] = useState<PricingPlan[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    let isMounted = true;
    planApi
      .getPlans()
      .then((data) => {
        if (isMounted && data && data.length > 0) {
          const mapped = data.map(mapPlanItemToPricingPlan);
          setPlans(mapped);
          if (initialPlanParam) {
            const matched = mapped.find(
              (p) =>
                p.id === initialPlanParam ||
                p.code?.toLowerCase() === initialPlanParam.toLowerCase()
            );
            if (matched) {
              setSelectedPlanId(matched.id);
            } else {
              setSelectedPlanId(mapped[0].id);
            }
          } else {
            setSelectedPlanId((prev) => prev || mapped[0].id);
          }
        }
      })
      .catch((err) => console.error("Lỗi khi tải danh sách gói cho thanh toán:", err))
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });
    return () => {
      isMounted = false;
    };
  }, [initialPlanParam]);

  // Selected Plan
  const [selectedPlanId, setSelectedPlanId] = useState<string>(() => {
    return initialPlanParam || "";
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
    if (initialPlanParam) {
      setSelectedPlanId(initialPlanParam);
    }
    if (initialCycleParam === "monthly" || initialCycleParam === "yearly") {
      setBillingCycle(initialCycleParam);
    }
  }, [initialPlanParam, initialCycleParam]);

  const selectedPlan: PricingPlan | null = useMemo(() => {
    if (plans.length === 0) return null;
    return (
      plans.find((p) => p.id === selectedPlanId) ||
      plans.find((p) => p.code?.toLowerCase() === selectedPlanId?.toLowerCase()) ||
      plans[0]
    );
  }, [plans, selectedPlanId]);

  // Compute final price
  const rawPrice = selectedPlan
    ? billingCycle === "yearly"
      ? (selectedPlan.priceYearly || 0) * 12
      : selectedPlan.priceMonthly || 0
    : 0;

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

  // Navigation handlers with direction
  const handleProceedToQR = () => {
    setDirection(1);
    setCurrentStep("qr");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleBackToPayment = () => {
    setDirection(-1);
    setCurrentStep("payment");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleFinishPayment = () => {
    if (!selectedPlan) return;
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

    setDirection(1);
    setCurrentStep("confirm");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (isLoading || !selectedPlan) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#121614] text-[#2D3436] dark:text-neutral-100 font-sans pb-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8 space-y-6">
          <div className="h-4 w-32 bg-slate-200 dark:bg-neutral-800 rounded animate-pulse" />
          <div className="h-8 w-48 bg-slate-200 dark:bg-neutral-800 rounded-lg animate-pulse" />
          <div className="h-10 w-72 bg-slate-200 dark:bg-neutral-800 rounded-full animate-pulse" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 xl:col-span-8 bg-white dark:bg-[#1E2421] rounded-3xl p-6 h-96 border border-slate-200/90 dark:border-neutral-800 animate-pulse" />
            <div className="lg:col-span-5 xl:col-span-4 bg-white dark:bg-[#1E2421] rounded-3xl p-6 h-96 border border-slate-200/90 dark:border-neutral-800 animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#121614] text-[#2D3436] dark:text-neutral-100 font-sans transition-colors duration-200 pb-16 overflow-x-hidden">
      {/* Top Container with Back Arrow Link & Title */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8">
        {/* Back Arrow Link */}
        <div className="mb-2">
          {currentStep === "payment" && (
            <Link
              href="/subscription"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-[#5B8267] dark:hover:text-[#7da78c] transition-colors uppercase tracking-wider group"
            >
              <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" />
              <span>Quay lại bảng giá</span>
            </Link>
          )}

          {currentStep === "qr" && (
            <button
              type="button"
              onClick={handleBackToPayment}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-[#5B8267] dark:hover:text-[#7da78c] transition-colors uppercase tracking-wider cursor-pointer group"
            >
              <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" />
              <span>Quay lại chọn phương thức</span>
            </button>
          )}

          {currentStep === "confirm" && (
            <Link
              href="/subscription"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-[#5B8267] dark:hover:text-[#7da78c] transition-colors uppercase tracking-wider group"
            >
              <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" />
              <span>Quay lại bảng giá</span>
            </Link>
          )}
        </div>

        {/* Page Title */}
        <h1 className="text-2xl sm:text-3xl font-black text-[#2D3436] dark:text-neutral-100 tracking-tight">
          Thanh Toán
        </h1>

        {/* Breadcrumb Steps (Non-clickable, animated gliding highlight) */}
        <div className="mt-3 mb-7">
          <CheckoutBreadcrumb currentStep={currentStep} />
        </div>

        {/* Main Content with Gliding Step Animation */}
        <div className="relative">
          <AnimatePresence mode="wait" custom={direction}>
            {/* Step 1: Chọn phương thức */}
            {currentStep === "payment" && (
              <motion.div
                key="step-payment"
                custom={direction}
                variants={stepVariants}
                initial="enter"
                animate="center"
                exit="exit"
                className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
              >
                {/* Left Column: 2 phương thức thanh toán & nút thanh toán */}
                <div className="lg:col-span-7 xl:col-span-8">
                  <CheckoutPaymentMethods
                    selectedMethod={selectedMethod}
                    onSelectMethod={setSelectedMethod}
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
                    plans={plans}
                  />
                </div>
              </motion.div>
            )}

            {/* Step 2: Quét mã QR & Thông tin chuyển khoản */}
            {currentStep === "qr" && (
              <motion.div
                key="step-qr"
                custom={direction}
                variants={stepVariants}
                initial="enter"
                animate="center"
                exit="exit"
                className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
              >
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
                    plans={plans}
                  />
                </div>
              </motion.div>
            )}

            {/* Step 3: Xác nhận & Hoàn tất */}
            {currentStep === "confirm" && completedOrder && (
              <motion.div
                key="step-confirm"
                custom={direction}
                variants={stepVariants}
                initial="enter"
                animate="center"
                exit="exit"
              >
                <CheckoutSuccessView orderSummary={completedOrder} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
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
