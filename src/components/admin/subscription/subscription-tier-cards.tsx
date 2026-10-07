"use client";

import React, { useState } from "react";
import {
  Check,
  Edit2,
  Copy,
  Sparkles,
  Power,
  ChevronDown,
  ChevronUp,
  Layers,
  Bot,
  Video,
  Eye,
  EyeOff,
  Sliders,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { AdminSubscriptionTier, TierFeatureItem } from "@/types/admin-subscription";
import { RichTextViewer } from "@/components/ui/rich-text-viewer";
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
  // All package rows are collapsed by default
  const [expandedTierIds, setExpandedTierIds] = useState<Record<string, boolean>>({});

  const toggleExpand = (tierId: string) => {
    setExpandedTierIds((prev) => ({
      ...prev,
      [tierId]: !prev[tierId],
    }));
  };

  const formatPrice = (price: number, currency: string) => {
    return new Intl.NumberFormat("vi-VN").format(price) + " " + currency;
  };

  // Helper to get limit display text for a feature
  const getFeatureLimitText = (feature: TierFeatureItem, tier: AdminSubscriptionTier): string => {
    if (feature.limit) return feature.limit;

    // Fallback derivation based on text pattern or tier.limits
    const lowerText = feature.text.toLowerCase();
    if (lowerText.includes("video")) {
      return tier.limits.maxVideosPerMonth === "unlimited"
        ? "Không giới hạn / tháng"
        : `${tier.limits.maxVideosPerMonth} video / tháng`;
    }
    if (lowerText.includes("ai") || lowerText.includes("trợ lý")) {
      return tier.limits.aiQuestionsPerDay === "unlimited"
        ? "Không giới hạn / ngày"
        : `${tier.limits.aiQuestionsPerDay} câu hỏi / ngày`;
    }
    if (lowerText.includes("flashcard") || lowerText.includes("thẻ") || lowerText.includes("srs")) {
      return tier.limits.srsCardsLimit === "unlimited"
        ? "Không giới hạn"
        : `Tối đa ${tier.limits.srsCardsLimit} thẻ`;
    }

    return "Có sẵn";
  };

  return (
    <div className="flex flex-col gap-4">
      {tiers.map((tier) => {
        const isExpanded = !!expandedTierIds[tier.id];
        const monthlyCycle = tier.billingCycles.find((c) => c.cycle === "monthly" && c.enabled);
        const yearlyCycle = tier.billingCycles.find((c) => c.cycle === "yearly" && c.enabled);

        // Show all features that are not explicitly disabled
        const visibleFeatures = tier.features.filter(
          (f) => f.isEnabled !== false
        );

        return (
          <div
            key={tier.id}
            className={cn(
              "rounded-2xl border transition-all duration-200 bg-white dark:bg-[#151f2b] overflow-hidden shadow-sm",
              tier.isPopular
                ? "border-[#5B8267] ring-1 ring-[#5B8267]/20"
                : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700",
              !tier.isActive && "opacity-65 bg-slate-50/60 dark:bg-slate-900/40"
            )}
          >
            {/* Package Row Header */}
            <div className="p-4 sm:p-5">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                {/* Left: Package Name, Badges, Description */}
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  {/* Expand/Collapse Chevron Trigger */}
                  <button
                    onClick={() => toggleExpand(tier.id)}
                    className={cn(
                      "mt-0.5 p-1.5 rounded-xl border transition-colors shrink-0 flex items-center justify-center",
                      isExpanded
                        ? "bg-[#5B8267]/10 text-[#5B8267] border-[#5B8267]/30 dark:bg-[#5B8267]/20 dark:text-emerald-400"
                        : "bg-slate-100 text-slate-500 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700"
                    )}
                    title={isExpanded ? "Thu gọn tính năng" : "Xem chi tiết tính năng & giới hạn"}
                    aria-expanded={isExpanded}
                  >
                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3
                        onClick={() => toggleExpand(tier.id)}
                        className="text-base sm:text-lg font-bold text-slate-900 dark:text-white cursor-pointer hover:text-[#5B8267] dark:hover:text-emerald-400 transition-colors"
                      >
                        {tier.name}
                      </h3>

                      {tier.badge && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-400 border border-[#5B8267]/30">
                          {tier.badge}
                        </span>
                      )}

                      {tier.isPopular && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded-full border border-amber-200 dark:border-amber-800/60">
                          <Sparkles className="w-3 h-3 text-amber-500 fill-amber-500" />
                          Gói được đề xuất
                        </span>
                      )}

                      {!tier.isActive && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                          Đã tạm ẩn
                        </span>
                      )}
                    </div>

                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-2xl">
                      <RichTextViewer content={tier.description} compact emptyText="Chưa có mô tả gói cước." />
                    </div>
                  </div>
                </div>

                {/* Right: Pricing, Status, Actions & Show/Hide Button */}
                <div className="flex items-center flex-wrap gap-2.5 sm:gap-3 self-end lg:self-center shrink-0">
                  {/* Pricing Overview Pills */}
                  <div className="flex items-center gap-2 bg-slate-50 dark:bg-[#111923] px-3 py-1.5 rounded-xl border border-slate-200/80 dark:border-slate-800 text-xs">
                    {monthlyCycle ? (
                      <div className="flex items-baseline gap-1 font-mono">
                        <span className="text-slate-500 dark:text-slate-400 font-sans text-[11px]">Tháng:</span>
                        <span className="font-bold text-slate-800 dark:text-white">
                          {monthlyCycle.price === 0 ? "Miễn phí" : formatPrice(monthlyCycle.price, tier.currency)}
                        </span>
                      </div>
                    ) : null}

                    {yearlyCycle && monthlyCycle ? (
                      <span className="text-slate-300 dark:text-slate-700">|</span>
                    ) : null}

                    {yearlyCycle ? (
                      <div className="flex items-baseline gap-1 font-mono">
                        <span className="text-slate-500 dark:text-slate-400 font-sans text-[11px]">Năm:</span>
                        <span className="font-bold text-[#5B8267] dark:text-emerald-400">
                          {formatPrice(yearlyCycle.price, tier.currency)}
                        </span>
                        {yearlyCycle.discountPercentage ? (
                          <span className="px-1 py-0.2 rounded text-[10px] font-bold bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-400">
                            -{yearlyCycle.discountPercentage}%
                          </span>
                        ) : null}
                      </div>
                    ) : null}
                  </div>

                  {/* Active/Inactive Power Toggle */}
                  <button
                    onClick={() => onToggleActiveTier(tier.id)}
                    title={tier.isActive ? "Tạm ẩn gói khỏi học viên" : "Kích hoạt hiển thị gói"}
                    className={cn(
                      "p-2 rounded-xl border transition-colors shrink-0",
                      tier.isActive
                        ? "bg-emerald-50 text-emerald-600 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800/60 hover:bg-emerald-100"
                        : "bg-slate-100 text-slate-400 border-slate-200 dark:bg-slate-800 dark:text-slate-500 hover:bg-slate-200"
                    )}
                  >
                    <Power className="w-4 h-4" />
                  </button>

                  {/* Edit button */}
                  <button
                    onClick={() => onEditTier(tier)}
                    className="inline-flex items-center gap-1.5 py-1.5 px-3 rounded-xl text-xs font-bold text-white bg-[#5B8267] hover:bg-[#476852] transition-colors shadow-sm"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>Chỉnh sửa gói</span>
                  </button>

                  {/* Duplicate button */}
                  <button
                    onClick={() => onDuplicateTier(tier)}
                    title="Nhân bản gói"
                    className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>

                  {/* Show/Hide Features Toggle Button */}
                  <button
                    onClick={() => toggleExpand(tier.id)}
                    className={cn(
                      "inline-flex items-center gap-1.5 py-1.5 px-3 rounded-xl text-xs font-semibold border transition-all",
                      isExpanded
                        ? "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700"
                        : "bg-slate-50 hover:bg-slate-100 dark:bg-[#111923] dark:hover:bg-[#192433] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800"
                    )}
                  >
                    {isExpanded ? (
                      <>
                        <EyeOff className="w-3.5 h-3.5 text-slate-500" />
                        <span>Thu gọn</span>
                      </>
                    ) : (
                      <>
                        <Eye className="w-3.5 h-3.5 text-[#5B8267] dark:text-emerald-400" />
                        <span>Xem tính năng ({visibleFeatures.length})</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Expanded Section: Features & Usage Limits Table */}
            <AnimatePresence initial={false}>
              {isExpanded && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.22, ease: "easeInOut" }}
                  className="border-t border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-[#111923]/60"
                >
                  <div className="p-4 sm:p-5">
                    {/* Header bar of the table */}
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <Sliders className="w-4 h-4 text-[#5B8267] dark:text-emerald-400" />
                        <h4 className="text-xs font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider">
                          Danh sách tính năng & giới hạn sử dụng
                        </h4>
                      </div>
                      <span className="text-[11px] text-slate-400">
                        Tổng cộng {visibleFeatures.length} quyền lợi
                      </span>
                    </div>

                    {/* Features and Limits Table */}
                    <div className="bg-white dark:bg-[#151f2b] rounded-xl border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-xs">
                      {/* Table Column Titles */}
                      <div className="grid grid-cols-12 bg-slate-100/70 dark:bg-slate-800/50 px-4 py-2.5 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider border-b border-slate-200/80 dark:border-slate-800">
                        <div className="col-span-8 sm:col-span-8 flex items-center gap-1.5">
                          <span>Tính năng / Quyền lợi</span>
                        </div>
                        <div className="col-span-4 sm:col-span-4 text-right sm:text-left flex items-center justify-end sm:justify-start">
                          <span>Giới hạn sử dụng</span>
                        </div>
                      </div>

                      {/* Feature rows */}
                      {visibleFeatures.length === 0 ? (
                        <div className="p-6 text-center text-xs text-slate-400 italic">
                          Chưa có tính năng nào được cấu hình cho gói này
                        </div>
                      ) : (
                        <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                          {visibleFeatures.map((f, idx) => {
                            const limitText = getFeatureLimitText(f, tier);

                            return (
                              <div
                                key={f.id || idx}
                                className="grid grid-cols-12 px-4 py-3 items-center hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                              >
                                {/* Left Column: Feature name & checkmark */}
                                <div className="col-span-8 sm:col-span-8 flex items-center gap-2.5 pr-2">
                                  <div className="w-5 h-5 rounded-md bg-[#5B8267]/10 dark:bg-[#5B8267]/20 flex items-center justify-center shrink-0">
                                    <Check className="w-3.5 h-3.5 text-[#5B8267] dark:text-emerald-400 stroke-[2.5]" />
                                  </div>
                                  <div className="min-w-0">
                                    <span className="text-xs font-medium text-slate-800 dark:text-slate-200">
                                      {f.text}
                                    </span>
                                    {f.isHighlighted && (
                                      <span className="ml-2 inline-flex items-center px-1.5 py-0.2 rounded text-[10px] font-semibold bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400 border border-amber-200/70 dark:border-amber-800/40">
                                        Nổi bật
                                      </span>
                                    )}
                                  </div>
                                </div>

                                {/* Right Column: Limit badge/text */}
                                <div className="col-span-4 sm:col-span-4 flex items-center justify-end sm:justify-start">
                                  <span
                                    className={cn(
                                      "inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-mono font-semibold",
                                      limitText.toLowerCase().includes("không giới hạn") ||
                                        limitText.toLowerCase().includes("vô hạn") ||
                                        limitText.toLowerCase().includes("đầy đủ")
                                        ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/50"
                                        : limitText.toLowerCase().includes("có sẵn") ||
                                          limitText.toLowerCase().includes("tiêu chuẩn")
                                        ? "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
                                        : "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 border border-blue-200 dark:border-blue-800/50"
                                    )}
                                  >
                                    {limitText}
                                  </span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
