"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { PricingHeader } from "@/components/subscription/pricing-header";
import { PricingCard } from "@/components/subscription/pricing-card";
import { PricingCompareModal } from "@/components/subscription/pricing-compare-modal";
import {
  COMPARISON_TABLE_DATA,
  PRICING_PLANS,
  mapPlanItemToPricingPlan,
} from "@/services/subscription-data";
import { BillingCycle, PricingPlan } from "@/types/subscription";
import { PlanItem } from "@/types/plan";
import { planApi } from "@/api";
import { Loader2 } from "lucide-react";

export default function SubscriptionPage() {
  const router = useRouter();
  const [billingCycle, setBillingCycle] = useState<BillingCycle>("monthly");
  const [isCompareOpen, setIsCompareOpen] = useState<boolean>(false);
  const [plans, setPlans] = useState<PricingPlan[]>(PRICING_PLANS);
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
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-7 items-stretch">
          {plans.map((plan) => (
            <PricingCard
              key={plan.id}
              plan={plan}
              billingCycle={billingCycle}
              onSelectPlan={handleSelectPlan}
            />
          ))}
        </div>
      </div>

      {/* 3. Modal So Sánh Chi Tiết Các Gói Dịch Vụ (Compare Plans) */}
      <PricingCompareModal
        isOpen={isCompareOpen}
        onClose={() => setIsCompareOpen(false)}
        categories={COMPARISON_TABLE_DATA}
        plans={rawPlans}
        onSelectPlan={handleSelectPlan}
      />
    </div>
  );
}
