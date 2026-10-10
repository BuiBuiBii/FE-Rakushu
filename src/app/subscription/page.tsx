"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { PricingHeader } from "@/components/subscription/pricing-header";
import { PricingCard } from "@/components/subscription/pricing-card";
import { PricingCompareModal } from "@/components/subscription/pricing-compare-modal";
import {
  COMPARISON_TABLE_DATA,
  PRICING_PLANS,
} from "@/services/subscription-data";
import { BillingCycle } from "@/types/subscription";

export default function SubscriptionPage() {
  const router = useRouter();
  const [billingCycle, setBillingCycle] = useState<BillingCycle>("monthly");
  const [isCompareOpen, setIsCompareOpen] = useState<boolean>(false);

  useEffect(() => {
    router.prefetch("/payment");
  }, [router]);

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

      {/* 2. Three Pricing Tier Cards (Overlapping into Header Banner) */}
      <div className="-mt-16 md:-mt-24 relative z-20 px-2 sm:px-4 max-w-6xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-7 items-stretch">
          {PRICING_PLANS.map((plan) => (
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
        onSelectPlan={handleSelectPlan}
      />
    </div>
  );
}
