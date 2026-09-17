"use client";

import React from "react";
import {
  Check,
  Edit2,
  Copy,
  Sparkles,
  Power,
  Layers,
  Bot,
  Video,
  CreditCard,
} from "lucide-react";
import { AdminSubscriptionTier } from "@/types/admin-subscription";
import { cn } from "@/lib/utils";

interface SubscriptionTierCardsProps {
  tiers: AdminSubscriptionTier[];
  onEditTier: (tier: AdminSubscriptionTier) => void;
  onDuplicateTier: (tier: AdminSubscriptionTier) => void;
  onToggleActiveTier: (tierId: string) => void;
}

export function SubscriptionTierCards({
  tiers,
  onEditTier,
  onDuplicateTier,
  onToggleActiveTier,
}: SubscriptionTierCardsProps) {
  const formatPrice = (price: number, currency: string) => {
    return new Intl.NumberFormat("vi-VN").format(price) + " " + currency;
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
      {tiers.map((tier) => {
        const monthlyCycle = tier.billingCycles.find((c) => c.cycle === "monthly" && c.enabled);
        const yearlyCycle = tier.billingCycles.find((c) => c.cycle === "yearly" && c.enabled);

        return (
          <div
            key={tier.id}
            className={cn(
              "flex flex-col justify-between rounded-3xl border transition-all duration-200 shadow-sm bg-white dark:bg-[#151f2b] p-5",
              tier.isPopular
                ? "border-[#5B8267] ring-2 ring-[#5B8267]/20 shadow-md"
                : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700",
              !tier.isActive && "opacity-60 bg-slate-50/50 dark:bg-slate-900/30"
            )}
          >
            <div>
              {/* Card Top: Title, Badge, and Status Toggle */}
              <div className="flex items-start justify-between gap-2 mb-2">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      {tier.name}
                    </h3>
                    {tier.badge && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-400 border border-[#5B8267]/30">
                        {tier.badge}
                      </span>
                    )}
                  </div>
                  {tier.isPopular && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-500 mt-0.5">
                      <Sparkles className="w-3 h-3" />
                      Gói được đề xuất
                    </span>
                  )}
                </div>

                {/* Active Toggle Button */}
                <button
                  onClick={() => onToggleActiveTier(tier.id)}
                  title={tier.isActive ? "Tạm ẩn gói khỏi người dùng" : "Kích hoạt hiển thị"}
                  className={cn(
                    "p-1.5 rounded-xl border transition-colors shrink-0",
                    tier.isActive
                      ? "bg-emerald-50 text-emerald-600 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800/60"
                      : "bg-slate-100 text-slate-400 border-slate-200 dark:bg-slate-800 dark:text-slate-500"
                  )}
                >
                  <Power className="w-4 h-4" />
                </button>
              </div>

              {/* Description */}
              <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 min-h-[32px] mb-4">
                {tier.description}
              </p>

              {/* Pricing Section across enabled cycles */}
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#111923] border border-slate-100 dark:border-slate-800/80 mb-4 space-y-2">
                {monthlyCycle && (
                  <div className="flex items-baseline justify-between text-xs">
                    <span className="text-slate-500 dark:text-slate-400 font-medium">Hàng tháng:</span>
                    <span className="font-bold text-slate-800 dark:text-white font-mono">
                      {monthlyCycle.price === 0
                        ? "Miễn phí"
                        : formatPrice(monthlyCycle.price, tier.currency) + " / th"}
                    </span>
                  </div>
                )}

                {yearlyCycle && (
                  <div className="flex items-baseline justify-between text-xs pt-1 border-t border-slate-200/60 dark:border-slate-800">
                    <div className="flex items-center gap-1.5">
                      <span className="text-slate-500 dark:text-slate-400 font-medium">Hàng năm:</span>
                      {yearlyCycle.discountPercentage ? (
                        <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-400">
                          -{yearlyCycle.discountPercentage}%
                        </span>
                      ) : null}
                    </div>
                    <span className="font-bold text-[#5B8267] dark:text-emerald-400 font-mono">
                      {formatPrice(yearlyCycle.price, tier.currency)} / th
                    </span>
                  </div>
                )}
              </div>

              {/* Limits Highlights */}
              <div className="grid grid-cols-3 gap-1.5 p-2 rounded-xl bg-slate-100/70 dark:bg-slate-800/40 text-center mb-4 text-[11px]">
                <div className="p-1">
                  <span className="text-slate-400 block text-[10px]">Video/tháng</span>
                  <span className="font-bold text-slate-700 dark:text-slate-200">
                    {tier.limits.maxVideosPerMonth === "unlimited" ? "Vô hạn" : tier.limits.maxVideosPerMonth}
                  </span>
                </div>
                <div className="p-1 border-x border-slate-200 dark:border-slate-700">
                  <span className="text-slate-400 block text-[10px]">AI/ngày</span>
                  <span className="font-bold text-slate-700 dark:text-slate-200">
                    {tier.limits.aiQuestionsPerDay === "unlimited" ? "Vô hạn" : tier.limits.aiQuestionsPerDay}
                  </span>
                </div>
                <div className="p-1">
                  <span className="text-slate-400 block text-[10px]">SRS Cards</span>
                  <span className="font-bold text-slate-700 dark:text-slate-200">
                    {tier.limits.srsCardsLimit === "unlimited" ? "Vô hạn" : tier.limits.srsCardsLimit}
                  </span>
                </div>
              </div>

              {/* Features Preview List - Only show features with green tick */}
              {(() => {
                const visibleFeatures = tier.features.filter(
                  (f) =>
                    f.isEnabled !== undefined
                      ? f.isEnabled
                      : (f.isHighlighted ?? true)
                );

                return (
                  <div className="space-y-1.5 mb-5">
                    <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                      Quyền lợi ({visibleFeatures.length} tính năng):
                    </p>
                    <div className="space-y-1.5">
                      {visibleFeatures.length === 0 ? (
                        <p className="text-xs text-slate-400 italic py-1">
                          Không có tính năng nào được hiển thị
                        </p>
                      ) : (
                        visibleFeatures.slice(0, 4).map((f) => (
                          <div
                            key={f.id}
                            className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-200"
                          >
                            <Check className="w-3.5 h-3.5 text-[#5B8267] shrink-0 mt-0.5 stroke-[2.5]" />
                            <span className="line-clamp-1 font-medium">
                              {f.text}
                            </span>
                          </div>
                        ))
                      )}
                      {visibleFeatures.length > 4 && (
                        <p className="text-[11px] text-slate-400 italic pl-5">
                          + thêm {visibleFeatures.length - 4} quyền lợi khác...
                        </p>
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Bottom Actions */}
            <div className="flex items-center gap-2 pt-3 border-t border-slate-100 dark:border-slate-800/80">
              <button
                onClick={() => onEditTier(tier)}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold text-white bg-[#5B8267] hover:bg-[#476852] transition-colors shadow-sm"
              >
                <Edit2 className="w-3.5 h-3.5" />
                <span>Chỉnh sửa gói</span>
              </button>
              <button
                onClick={() => onDuplicateTier(tier)}
                title="Nhân bản gói"
                className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

