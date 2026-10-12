"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { PricingHeader } from "@/components/subscription/pricing-header";
import { PricingCard } from "@/components/subscription/pricing-card";
import { PricingCompareModal } from "@/components/subscription/pricing-compare-modal";
import { mapPlanItemToPricingPlan } from "@/services/subscription-data";
import { BillingCycle, PricingPlan } from "@/types/subscription";
import { PlanItem } from "@/types/plan";
import { planApi } from "@/api";
import { cn } from "@/lib/utils";

export default function SubscriptionPage() {
  const router = useRouter();
  const [billingCycle, setBillingCycle] = useState<BillingCycle>("monthly");
  const [isCompareOpen, setIsCompareOpen] = useState<boolean>(false);
  const [plans, setPlans] = useState<PricingPlan[]>([]);
  const [rawPlans, setRawPlans] = useState<PlanItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    router.prefetch("/payment");
  }, [router]);

  useEffect(() => {
    let isMounted = true;
    const loadPlans = async () => {
      try {
        setIsLoading(true);
        const data = await planApi.getPlans();
        if (isMounted && data && data.length > 0) {
          setRawPlans(data);
          setPlans(data.map(mapPlanItemToPricingPlan));
        }
      } catch (err) {
        console.error("Lỗi khi tải danh sách gói từ API:", err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };
    loadPlans();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleSelectPlan = (planId: string) => {
    router.push(`/payment?plan=${planId}&cycle=${billingCycle}`);
  };

  return (
    <div className="pb-24 pt-2">
      {/* 1. Header Banner with Green Gradient & Dot Pattern */}
      <PricingHeader
        billingCycle={billingCycle}
        onBillingCycleChange={setBillingCycle}
        onOpenCompare={() => setIsCompareOpen(true)}
      />

      {/* 2. Pricing Tier Cards (Overlapping into Header Banner) */}
      <div className="-mt-16 md:-mt-24 relative z-20 px-2 sm:px-4 max-w-6xl mx-auto">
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
                billingCycle={billingCycle}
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
