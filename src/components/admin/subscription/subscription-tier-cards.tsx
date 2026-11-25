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
  Eye,
  EyeOff,
  Sliders,
  Trash2,
  Plus,
  Loader2,
  ShieldCheck,
  ShieldAlert,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { AdminSubscriptionTier } from "@/types/admin-subscription";
import {
  PlanEntitlement,
  CreateEntitlementRequest,
  UpdateEntitlementRequest,
} from "@/types/plan";
import { EntitlementModal } from "./entitlement-modal";
import { RichTextViewer } from "@/components/ui/rich-text-viewer";
import { cn } from "@/lib/utils";

interface SubscriptionTierCardsProps {
  tiers: AdminSubscriptionTier[];
  onEditTier: (tier: AdminSubscriptionTier) => void;
  onDuplicateTier: (tier: AdminSubscriptionTier) => void;
  onToggleActiveTier: (tierId: string) => void;
  onDeleteTier?: (tier: AdminSubscriptionTier) => void;
  onAddEntitlement?: (planId: string, payload: CreateEntitlementRequest) => Promise<void>;
  onUpdateEntitlement?: (
    planId: string,
    entitlementId: string,
    payload: UpdateEntitlementRequest
  ) => Promise<void>;
  onDeleteEntitlement?: (
    planId: string,
    entitlementId: string,
    featureName: string
  ) => Promise<void>;
  onToggleEntitlement?: (planId: string, entitlement: PlanEntitlement) => Promise<void>;
}

export function SubscriptionTierCards({
  tiers,
  onEditTier,
  onDuplicateTier,
  onToggleActiveTier,
  onDeleteTier,
  onAddEntitlement,
  onUpdateEntitlement,
  onDeleteEntitlement,
  onToggleEntitlement,
}: SubscriptionTierCardsProps) {
  // All package rows are collapsed by default
  const [expandedTierIds, setExpandedTierIds] = useState<Record<string, boolean>>({});

  // Entitlement Modal State
  const [entitlementModalState, setEntitlementModalState] = useState<{
    isOpen: boolean;
    planId: string;
    planName: string;
    entitlement: PlanEntitlement | null;
    existingFeatureIds: string[];
  }>({
    isOpen: false,
    planId: "",
    planName: "",
    entitlement: null,
    existingFeatureIds: [],
  });

  const [togglingEntitlementId, setTogglingEntitlementId] = useState<string | null>(null);

  const toggleExpand = (tierId: string) => {
    setExpandedTierIds((prev) => ({
      ...prev,
      [tierId]: !prev[tierId],
    }));
  };

  const formatPrice = (price: number, currency: string) => {
    return new Intl.NumberFormat("vi-VN").format(price) + " " + currency;
  };

  const handleOpenAddEntitlement = (tier: AdminSubscriptionTier) => {
    const existingIds = (tier.entitlements || [])
      .map((e) => e.feature?.id)
      .filter(Boolean) as string[];

    setEntitlementModalState({
      isOpen: true,
      planId: tier.id,
      planName: tier.name,
      entitlement: null,
      existingFeatureIds: existingIds,
    });
  };

  const handleOpenEditEntitlement = (tier: AdminSubscriptionTier, entitlement: PlanEntitlement) => {
    const existingIds = (tier.entitlements || [])
      .map((e) => e.feature?.id)
      .filter(Boolean) as string[];

    setEntitlementModalState({
      isOpen: true,
      planId: tier.id,
      planName: tier.name,
      entitlement,
      existingFeatureIds: existingIds,
    });
  };

  const handleSaveEntitlement = async (
    payload: CreateEntitlementRequest | UpdateEntitlementRequest,
    entitlementId?: string
  ) => {
    if (entitlementId) {
      if (onUpdateEntitlement) {
        await onUpdateEntitlement(
          entitlementModalState.planId,
          entitlementId,
          payload as UpdateEntitlementRequest
        );
      }
    } else {
      if (onAddEntitlement) {
        await onAddEntitlement(
          entitlementModalState.planId,
          payload as CreateEntitlementRequest
        );
      }
    }
  };

  const handleDeleteEntitlementClick = async (
    planId: string,
    entitlement: PlanEntitlement
  ) => {
    const featureName = entitlement.feature?.name || entitlement.limitUnit || "quyền lợi này";
    const confirmed = window.confirm(
      `Bạn có chắc chắn muốn xóa quyền lợi "${featureName}" khỏi gói dịch vụ này không?`
    );
    if (!confirmed) return;

    if (onDeleteEntitlement) {
      await onDeleteEntitlement(planId, entitlement.id, featureName);
    }
  };

  const handleToggleEntitlementClick = async (
    planId: string,
    entitlement: PlanEntitlement
  ) => {
    if (!onToggleEntitlement) return;
    try {
      setTogglingEntitlementId(entitlement.id);
      await onToggleEntitlement(planId, entitlement);
    } finally {
      setTogglingEntitlementId(null);
    }
  };

  // Helper to format limit text
  const formatEntitlementLimit = (e: PlanEntitlement): string => {
    if (e.limitValue === 0) {
      return "Không giới hạn";
    }
    const pLower = (e.limitPeriod || "").toLowerCase();
    const periodLabel =
      pLower === "day" || pLower === "daily"
        ? "/ ngày"
        : pLower === "total"
        ? "tổng cộng"
        : `(${e.limitPeriod})`;

    return `${e.limitValue.toLocaleString()} ${e.limitUnit} ${periodLabel}`;
  };

  return (
    <div className="flex flex-col gap-4">
      {tiers.map((tier) => {
        const isExpanded = !!expandedTierIds[tier.id];
        const monthlyCycle = tier.billingCycles.find((c) => c.cycle === "monthly" && c.enabled);
        const yearlyCycle = tier.billingCycles.find((c) => c.cycle === "yearly" && c.enabled);

        const entitlements = tier.entitlements || [];
        const totalEntitlements = entitlements.length;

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
                        ? "bg-[#5B8267]/10 text-[#5B8267] border-[#5B8267]/30 dark:bg-[#5B8267]/25 dark:text-[#b5dec0] dark:border-[#7da78c]/45"
                        : "bg-slate-100 text-slate-500 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700"
                    )}
                    title={isExpanded ? "Thu gọn quyền lợi" : "Xem chi tiết quyền lợi & hạn mức"}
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
                        className="text-base sm:text-lg font-bold text-slate-900 dark:text-white cursor-pointer hover:text-[#5B8267] dark:hover:text-[#b5dec0] transition-colors"
                      >
                        {tier.name}
                      </h3>

                      {tier.badge && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#5B8267]/15 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#b5dec0] border border-[#5B8267]/30 dark:border-[#7da78c]/50">
                          {tier.badge}
                        </span>
                      )}

                      {tier.code && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                          {tier.code}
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
                        <span className="font-bold text-[#5B8267] dark:text-[#b5dec0]">
                          {formatPrice(yearlyCycle.price, tier.currency)}
                        </span>
                        {yearlyCycle.discountPercentage ? (
                          <span className="px-1 py-0.2 rounded text-[10px] font-bold bg-[#5B8267]/15 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#b5dec0]">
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
                        ? "bg-[#5B8267]/12 text-[#3d654a] border-[#5B8267]/25 dark:bg-[#5B8267]/25 dark:text-[#b5dec0] dark:border-[#7da78c]/50 hover:bg-[#5B8267]/20"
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
                    <span>Sửa gói</span>
                  </button>

                  {/* Duplicate button */}
                  <button
                    onClick={() => onDuplicateTier(tier)}
                    title="Nhân bản gói"
                    className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>

                  {/* Delete button */}
                  {onDeleteTier && (
                    <button
                      onClick={() => onDeleteTier(tier)}
                      title="Xóa gói dịch vụ"
                      className="p-2 rounded-xl border border-rose-200 dark:border-rose-900/50 text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}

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
                        <Eye className="w-3.5 h-3.5 text-[#5B8267] dark:text-[#b5dec0]" />
                        <span>Quyền lợi ({totalEntitlements})</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Expanded Section: Entitlements Management Table */}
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
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mb-3">
                      <div className="flex items-center gap-2">
                        <Sliders className="w-4 h-4 text-[#5B8267] dark:text-[#b5dec0]" />
                        <h4 className="text-xs font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider">
                          Quyền lợi & Hạn mức tính năng (Entitlements)
                        </h4>
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                          {totalEntitlements}
                        </span>
                      </div>

                      {/* Add Entitlement Button */}
                      <button
                        onClick={() => handleOpenAddEntitlement(tier)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-white bg-[#5B8267] hover:bg-[#476852] transition-colors shadow-sm self-start sm:self-auto"
                      >
                        <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                        <span>Thêm quyền lợi</span>
                      </button>
                    </div>

                    {/* Entitlements Table */}
                    <div className="bg-white dark:bg-[#151f2b] rounded-xl border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-xs">
                      {/* Table Column Titles */}
                      <div className="grid grid-cols-12 bg-slate-100/70 dark:bg-slate-800/50 px-4 py-2.5 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider border-b border-slate-200/80 dark:border-slate-800">
                        <div className="col-span-12 sm:col-span-5 flex items-center gap-1.5">
                          <span>Tính năng</span>
                        </div>
                        <div className="col-span-6 sm:col-span-3 flex items-center">
                          <span>Hạn mức & Chu kỳ</span>
                        </div>
                        <div className="col-span-3 sm:col-span-2 flex items-center justify-center">
                          <span>Trạng thái</span>
                        </div>
                        <div className="col-span-3 sm:col-span-2 text-right flex items-center justify-end">
                          <span>Thao tác</span>
                        </div>
                      </div>

                      {/* Rows */}
                      {entitlements.length === 0 ? (
                        <div className="p-8 text-center space-y-3">
                          <div className="w-10 h-10 mx-auto rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400">
                            <Sliders className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                              Chưa có quyền lợi tính năng nào được cấu hình cho gói này
                            </p>
                            <p className="text-[11px] text-slate-400 mt-0.5">
                              Thêm quyền lợi để cấp hạn mức video, chat AI, trắc nghiệm cho học viên gói {tier.name}.
                            </p>
                          </div>
                          <button
                            onClick={() => handleOpenAddEntitlement(tier)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-[#5B8267] dark:text-[#b5dec0] bg-[#5B8267]/10 dark:bg-[#5B8267]/25 hover:bg-[#5B8267]/20 transition-colors"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Thêm quyền lợi đầu tiên</span>
                          </button>
                        </div>
                      ) : (
                        <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                          {entitlements.map((ent, idx) => {
                            const isToggling = togglingEntitlementId === ent.id;
                            const limitDisplay = formatEntitlementLimit(ent);
                            const isUnlimited = ent.limitValue === 0;

                            return (
                              <div
                                key={ent.id || idx}
                                className={cn(
                                  "grid grid-cols-12 px-4 py-3 items-center hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors gap-y-2 sm:gap-y-0",
                                  !ent.isEnabled && "opacity-60 bg-slate-50/40 dark:bg-slate-900/30"
                                )}
                              >
                                {/* Column 1: Feature name & Code & Description */}
                                <div className="col-span-12 sm:col-span-5 flex items-start gap-2.5 pr-2">
                                  <div
                                    className={cn(
                                      "w-6 h-6 rounded-md flex items-center justify-center shrink-0 mt-0.5",
                                      ent.isEnabled
                                        ? "bg-[#5B8267]/10 text-[#5B8267] dark:bg-[#5B8267]/25 dark:text-[#b5dec0]"
                                        : "bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500"
                                    )}
                                  >
                                    <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                                  </div>

                                  <div className="min-w-0">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <span className="text-xs font-bold text-slate-900 dark:text-white">
                                        {ent.feature?.name || "Tính năng"}
                                      </span>
                                      {ent.feature?.code && (
                                        <span className="px-1.5 py-0.2 rounded text-[10px] font-mono font-bold bg-[#5B8267]/10 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#b5dec0] border border-[#5B8267]/20 dark:border-[#7da78c]/45">
                                          {ent.feature.code}
                                        </span>
                                      )}
                                    </div>

                                    {ent.feature?.description && (
                                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                                        {ent.feature.description}
                                      </p>
                                    )}
                                  </div>
                                </div>

                                {/* Column 2: Limit badge / text */}
                                <div className="col-span-6 sm:col-span-3 flex items-center">
                                  <span
                                    className={cn(
                                      "inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-mono font-semibold",
                                      isUnlimited
                                        ? "bg-[#5B8267]/12 text-[#3d654a] dark:bg-[#5B8267]/25 dark:text-[#b5dec0] border border-[#5B8267]/25 dark:border-[#7da78c]/45"
                                        : "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 border border-blue-200 dark:border-blue-800/50"
                                    )}
                                  >
                                    {limitDisplay}
                                  </span>
                                </div>

                                {/* Column 3: Status Toggle Switch */}
                                <div className="col-span-3 sm:col-span-2 flex items-center justify-center">
                                  <button
                                    onClick={() => handleToggleEntitlementClick(tier.id, ent)}
                                    disabled={isToggling}
                                    title={ent.isEnabled ? "Nhấn để tạm tắt quyền lợi" : "Nhấn để kích hoạt"}
                                    className={cn(
                                      "inline-flex items-center gap-1.5 px-2 py-1 rounded-lg text-[11px] font-semibold transition-all border",
                                      ent.isEnabled
                                        ? "bg-[#5B8267]/12 text-[#3d654a] border-[#5B8267]/25 dark:bg-[#5B8267]/25 dark:text-[#b5dec0] dark:border-[#7da78c]/50 hover:bg-[#5B8267]/20"
                                        : "bg-slate-100 text-slate-500 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700 hover:bg-slate-200"
                                    )}
                                  >
                                    {isToggling ? (
                                      <Loader2 className="w-3 h-3 animate-spin text-slate-500" />
                                    ) : ent.isEnabled ? (
                                      <ShieldCheck className="w-3 h-3 text-[#5B8267] dark:text-[#b5dec0]" />
                                    ) : (
                                      <ShieldAlert className="w-3 h-3 text-slate-400" />
                                    )}
                                    <span>{ent.isEnabled ? "Bật" : "Tắt"}</span>
                                  </button>
                                </div>

                                {/* Column 4: Edit & Delete actions */}
                                <div className="col-span-3 sm:col-span-2 flex items-center justify-end gap-1.5">
                                  <button
                                    onClick={() => handleOpenEditEntitlement(tier, ent)}
                                    title="Chỉnh sửa hạn mức quyền lợi"
                                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-[#5B8267] dark:hover:text-[#b5dec0] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                                  >
                                    <Edit2 className="w-3.5 h-3.5" />
                                  </button>

                                  <button
                                    onClick={() => handleDeleteEntitlementClick(tier.id, ent)}
                                    title="Xóa quyền lợi này khỏi gói"
                                    className="p-1.5 rounded-lg border border-rose-200 dark:border-rose-900/50 text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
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

      {/* Entitlement Add / Edit Modal */}
      <EntitlementModal
        isOpen={entitlementModalState.isOpen}
        planId={entitlementModalState.planId}
        planName={entitlementModalState.planName}
        entitlement={entitlementModalState.entitlement}
        existingFeatureIds={entitlementModalState.existingFeatureIds}
        onClose={() =>
          setEntitlementModalState((prev) => ({ ...prev, isOpen: false }))
        }
        onSave={handleSaveEntitlement}
      />
    </div>
  );
}
