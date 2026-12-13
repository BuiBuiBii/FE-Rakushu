"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Home, ChevronRight, CheckCircle2, Clock } from "lucide-react";
import { PricingHeader } from "@/components/subscription/pricing-header";
import { PricingCard } from "@/components/subscription/pricing-card";
import { PricingCompareModal } from "@/components/subscription/pricing-compare-modal";
import { mapPlanItemToPricingPlan } from "@/services/subscription-data";
import { PricingPlan } from "@/types/subscription";
import { PlanItem } from "@/types/plan";
import { SubscriptionItem } from "@/types/subscription-api";
import { PaymentDetailResponse } from "@/types/payment";
import { planApi, subscriptionApi, paymentApi } from "@/api";
import { extractPaymentList, findLatestPendingPayment } from "@/lib/payment-utils";
import { isPaidVipSubscription } from "@/components/sidebar/sidebar-vip-card";
import { cn } from "@/lib/utils";

export default function SubscriptionPage() {
  const router = useRouter();
  const [isCompareOpen, setIsCompareOpen] = useState<boolean>(false);
  const [plans, setPlans] = useState<PricingPlan[]>([]);
  const [rawPlans, setRawPlans] = useState<PlanItem[]>([]);
  const [activeSubscription, setActiveSubscription] = useState<SubscriptionItem | null>(null);
  const [pendingPayment, setPendingPayment] = useState<PaymentDetailResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    router.prefetch("/payment");
  }, [router]);

  useEffect(() => {
    let isMounted = true;
    const loadPlansAndSubscription = async () => {
      try {
        setIsLoading(true);

        // Nạp song song danh sách gói, gói đăng ký hiện tại & giao dịch đang chờ
        const [plansRes, activeSubRes, myPaymentsRes] = await Promise.allSettled([
          planApi.getPlans(),
          subscriptionApi.getActiveSubscription(),
          paymentApi.getMyPayments(),
        ]);

        if (!isMounted) return;

        if (myPaymentsRes.status === "fulfilled") {
          setPendingPayment(
            findLatestPendingPayment(extractPaymentList(myPaymentsRes.value))
          );
        }

        let currentSub: SubscriptionItem | null = null;
        if (activeSubRes.status === "fulfilled") {
          const rawSub = activeSubRes.value;
          const isActive =
            rawSub && (rawSub.status || "").toLowerCase() === "active";
          currentSub = isActive ? rawSub : null;
          setActiveSubscription(currentSub);

          if (typeof window !== "undefined") {
            const isPaid = isPaidVipSubscription(currentSub);
            localStorage.setItem("rakushu_has_active_vip", isPaid ? "true" : "false");
            window.dispatchEvent(new Event("rakushu_subscription_updated"));
          }
        }

        if (plansRes.status === "fulfilled" && plansRes.value && plansRes.value.length > 0) {
          setRawPlans(plansRes.value);
          const mappedPlans = plansRes.value.map((planItem) => {
            const mapped = mapPlanItemToPricingPlan(planItem);
            const isCurrent =
              Boolean(currentSub &&
              (currentSub.status || "").toLowerCase() === "active" &&
              (currentSub.plan?.id === planItem.id ||
                currentSub.plan?.code?.toLowerCase() === planItem.code?.toLowerCase()));

            if (isCurrent) {
              mapped.isCurrent = true;
              mapped.badge = "Đang sử dụng";
              mapped.ctaLabel = "Gói hiện tại";
            } else {
              mapped.isCurrent = false;
            }
            return mapped;
          });
          setPlans(mappedPlans);
        }
      } catch (err) {
        console.error("Lỗi khi tải dữ liệu gói & đăng ký:", err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    loadPlansAndSubscription();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleSelectPlan = (planId: string) => {
    router.push(`/payment?plan=${planId}`);
  };

  const formattedEndAt = activeSubscription?.endAt
    ? new Date(activeSubscription.endAt).toLocaleDateString("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    })
    : "";

  return (
    <div className="pb-24 pt-1">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 pb-2"
      >
        <Link
          href="/video_library"
          className="flex items-center gap-1 hover:text-[#5B8267] dark:hover:text-[#88be96] transition-colors font-medium"
        >
          <Home className="w-3.5 h-3.5 shrink-0" />
          <span>Kho video</span>
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        <span className="font-semibold text-[#5B8267] dark:text-[#88be96]">
          Gói học &amp; Nâng cấp
        </span>
      </nav>

      {/* 1. Header with Title, Description & Compare */}
      <PricingHeader onOpenCompare={() => setIsCompareOpen(true)} />

      {/* 2. Pricing Tier Cards */}
      <div className="relative z-20 px-2 sm:px-4 max-w-6xl mx-auto pt-6">
        {/* Banner giao dịch đang chờ thanh toán */}
        {!isLoading && pendingPayment && (
          <div className="mb-6 p-4 md:p-5 rounded-3xl bg-amber-50/90 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-in fade-in slide-in-from-top-2 duration-300">
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-2xl bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm md:text-base font-bold text-[#2d3436] dark:text-white">
                  Bạn đang có một giao dịch chờ thanh toán
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                  {pendingPayment.plan?.name
                    ? `Gói ${pendingPayment.plan.name} vẫn đang chờ hoàn tất thanh toán.`
                    : "Phiên thanh toán trước đó chưa hoàn tất. Bạn có thể tiếp tục hoặc hủy giao dịch."}
                </p>
              </div>
            </div>
            <Link
              href={`/profile/payments/${pendingPayment.id}`}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold shadow-xs transition-all self-start sm:self-auto shrink-0 cursor-pointer active:scale-95"
            >
              <Clock className="w-3.5 h-3.5 shrink-0" />
              <span>Quay lại giao dịch</span>
              <ChevronRight className="w-4 h-4 shrink-0" />
            </Link>
          </div>
        )}

        {/* Banner thông báo gói hiện tại của học viên (chỉ khi có gói Active) */}
        {!isLoading && activeSubscription && (activeSubscription.status || "").toLowerCase() === "active" && (
          <div className="mb-6 p-4 md:p-5 rounded-3xl bg-white/95 dark:bg-[#151f28]/95 backdrop-blur-md border border-slate-200/90 dark:border-slate-800 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-in fade-in slide-in-from-top-2 duration-300">
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-2xl bg-[#f3f7f4] dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#a3c4ad] flex items-center justify-center shrink-0 border border-[#c7dccd]/70 dark:border-[#7da78c]/50">
                <CheckCircle2 className="w-5 h-5 stroke-[2.5]" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                    Gói học của bạn
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-[#e2ede5] text-[#395342] dark:bg-[#5B8267]/30 dark:text-[#b5dec0] dark:border dark:border-[#7da78c]/50">
                    {activeSubscription.status === "Active" ? "Đang kích hoạt" : activeSubscription.status}
                  </span>
                </div>
                <h4 className="text-sm md:text-base font-extrabold text-[#2d3436] dark:text-white">
                  {activeSubscription.plan?.name}
                  {activeSubscription.plan?.japaneseName && (
                    <span className="opacity-70 font-normal ml-1 text-xs">
                      ({activeSubscription.plan.japaneseName})
                    </span>
                  )}
                </h4>
                {formattedEndAt && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Hạn sử dụng chu kỳ hiện tại đến ngày:{" "}
                    <strong className="text-slate-700 dark:text-slate-200">{formattedEndAt}</strong>
                  </p>
                )}
              </div>
            </div>

            <Link
              href="/profile?tab=subscription"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-slate-700 dark:text-slate-200 font-bold text-xs transition-colors self-start sm:self-auto shrink-0 shadow-2xs"
            >
              <span>Xem hạn mức AI &amp; Chi tiết</span>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </Link>
          </div>
        )}

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-7 items-stretch">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="relative bg-white dark:bg-slate-900 rounded-3xl p-7 md:p-8 flex flex-col justify-between border border-slate-200/80 dark:border-slate-800 shadow-md animate-pulse min-h-[460px]"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="h-6 w-32 bg-slate-200 dark:bg-slate-800 rounded-xl" />
                    <div className="h-5 w-16 bg-slate-200 dark:bg-slate-800 rounded-full" />
                  </div>
                  <div className="h-9 w-44 bg-slate-200 dark:bg-slate-800 rounded-xl" />
                  <div className="h-4 w-full bg-slate-100 dark:bg-slate-800/60 rounded" />
                  <div className="h-4 w-3/4 bg-slate-100 dark:bg-slate-800/60 rounded" />
                  <div className="pt-6 border-t border-slate-100 dark:border-slate-800 space-y-3">
                    {[1, 2, 3, 4].map((j) => (
                      <div key={j} className="flex items-center gap-3">
                        <div className="w-4 h-4 rounded-full bg-slate-200 dark:bg-slate-800 shrink-0" />
                        <div className="h-3.5 bg-slate-100 dark:bg-slate-800/60 rounded w-full" />
                      </div>
                    ))}
                  </div>
                </div>
                <div className="pt-8 mt-auto">
                  <div className="h-12 w-full bg-slate-200 dark:bg-slate-800 rounded-2xl" />
                </div>
              </div>
            ))}
          </div>
        ) : plans.length > 0 ? (
          <div
            className={cn(
              "grid gap-6 lg:gap-7 items-stretch",
              plans.length === 1
                ? "max-w-md mx-auto grid-cols-1"
                : plans.length === 2
                  ? "max-w-3xl mx-auto grid-cols-1 md:grid-cols-2"
                  : "grid-cols-1 md:grid-cols-2 lg:grid-cols-3"
            )}
          >
            {plans.map((plan) => (
              <PricingCard
                key={plan.id}
                plan={plan}
                onSelectPlan={handleSelectPlan}
              />
            ))}
          </div>
        ) : (
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-10 text-center border border-slate-200 dark:border-slate-800 max-w-lg mx-auto space-y-3">
            <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
              Chưa có gói dịch vụ nào khả dụng vào lúc này.
            </p>
          </div>
        )}
      </div>

      {/* 3. Modal So Sánh Chi Tiết Các Gói Dịch Vụ (Compare Plans) */}
      <PricingCompareModal
        isOpen={isCompareOpen}
        onClose={() => setIsCompareOpen(false)}
        plans={rawPlans}
        isLoading={isLoading}
        onSelectPlan={handleSelectPlan}
      />
    </div>
  );
}
