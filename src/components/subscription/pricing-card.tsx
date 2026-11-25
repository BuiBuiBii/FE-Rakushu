"use client";

import React from "react";
import { Check, Sparkles } from "lucide-react";
import { motion } from "framer-motion";
import { BillingCycle, PricingPlan } from "@/types/subscription";
import { RichTextViewer } from "@/components/ui/rich-text-viewer";
import { cn } from "@/lib/utils";

interface PricingCardProps {
  plan: PricingPlan;
  billingCycle: BillingCycle;
  onSelectPlan?: (planId: string) => void;
}

export function PricingCard({
  plan,
  billingCycle,
  onSelectPlan,
}: PricingCardProps) {
  const currentPrice =
    billingCycle === "yearly" ? plan.priceYearly : plan.priceMonthly;

  return (
    <div
      className={cn(
        "relative bg-white dark:bg-[#151f28] rounded-3xl p-7 md:p-8 flex flex-col justify-between transition-all duration-300 hover:shadow-xl",
        plan.isCurrent
          ? "border-2 border-[#5B8267] shadow-xl ring-4 ring-[#5B8267]/15 z-20"
          : plan.isPopular
          ? "border-2 border-[#5B8267] shadow-xl ring-4 ring-[#5B8267]/10 z-20"
          : "border border-slate-200/90 dark:border-slate-800 shadow-md z-10"
      )}
    >
      {/* Current Active Plan Badge OR Most Popular Top Badge */}
      {plan.isCurrent ? (
        <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#27372e] text-white text-[10px] md:text-[11px] font-black uppercase tracking-wider shadow-md whitespace-nowrap border border-[#7da78c]/50">
          <Check className="w-3.5 h-3.5 text-[#b5dec0] stroke-[3]" />
          <span>GÓI HIỆN TẠI CỦA BẠN</span>
        </div>
      ) : plan.isPopular ? (
        <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#2e5039] text-white text-[10px] md:text-[11px] font-black uppercase tracking-wider shadow-md whitespace-nowrap">
          <Sparkles className="w-3 h-3 text-amber-400" />
          <span>PHỔ BIẾN NHẤT</span>
        </div>
      ) : null}

      <div>
        {/* Plan Title & Optional Badge */}
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xl font-extrabold text-[#2d3436] dark:text-white tracking-tight">
            {plan.name}
          </h3>

          {plan.badge && (
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#f3f7f4] dark:bg-[#5B8267]/25 text-[#395342] dark:text-[#b5dec0] border border-[#c7dccd] dark:border-[#7da78c]/50">
              {plan.badge}
            </span>
          )}
        </div>

        {/* Price Row */}
        <div className="flex items-baseline gap-1 mt-4">
          <span className="text-3xl md:text-4xl font-black tracking-tight text-[#2d3436] dark:text-white">
            {currentPrice.toLocaleString("vi-VN")}
          </span>
          <span className="text-base font-bold text-[#2d3436] dark:text-slate-200 ml-0.5">
            {plan.currency}
          </span>
          <span className="text-xs md:text-sm font-semibold text-slate-400 dark:text-slate-400 ml-1">
            {plan.periodLabel}
          </span>
        </div>

        {/* Plan Description */}
        <div className="mt-3 min-h-[42px]">
          <RichTextViewer
            content={plan.description}
            className="text-xs md:text-sm text-slate-500 dark:text-slate-400 font-normal leading-relaxed"
          />
        </div>

        {/* Features List with Green Checkmarks */}
        <div className="mt-6 pt-6 border-t border-slate-100 dark:border-slate-800 space-y-3.5">
          {plan.features.map((feature, idx) => (
            <div key={idx} className="flex items-start gap-3">
              <div className="w-4 h-4 rounded-full bg-[#f3f7f4] dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#b5dec0] border border-transparent dark:border-[#7da78c]/40 flex items-center justify-center shrink-0 mt-0.5">
                <Check className="w-3 h-3 stroke-[3]" />
              </div>
              <span className="text-xs md:text-sm text-slate-600 dark:text-slate-300 leading-snug">
                {feature}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* CTA Button */}
      <div className="pt-8 mt-auto">
        <motion.button
          whileHover={plan.isCurrent ? {} : { scale: 1.02 }}
          whileTap={plan.isCurrent ? {} : { scale: 0.96 }}
          transition={{ type: "spring", stiffness: 400, damping: 25 }}
          onClick={() => {
            if (!plan.isCurrent) onSelectPlan?.(plan.id);
          }}
          disabled={plan.isCurrent}
          className={cn(
            "w-full py-3.5 px-6 rounded-2xl font-extrabold text-sm transition-colors duration-200 flex items-center justify-center gap-2",
            plan.isCurrent
              ? "bg-[#f3f7f4] dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#b5dec0] border border-[#c7dccd] dark:border-[#7da78c]/55 cursor-default shadow-xs"
              : plan.ctaVariant === "solid"
              ? "bg-[#385e45] hover:bg-[#2d4d38] dark:bg-[#5B8267] dark:hover:bg-[#6b9678] dark:ring-1 dark:ring-[#a3c4ad]/40 text-white shadow-md shadow-[#385e45]/20 dark:shadow-[#5B8267]/25 cursor-pointer"
              : "bg-white hover:bg-slate-50 dark:bg-slate-800 dark:hover:bg-slate-700/80 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white shadow-2xs cursor-pointer"
          )}
        >
          {plan.isCurrent && <Check className="w-4 h-4 stroke-[3]" />}
          <span>{plan.ctaLabel}</span>
        </motion.button>
      </div>
    </div>
  );
}
