"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  X,
  Check,
  AlertCircle,
  Loader2,
  Sliders,
  ShieldCheck,
} from "lucide-react";
import {
  PlanFeature,
  PlanEntitlement,
  CreateEntitlementRequest,
  UpdateEntitlementRequest,
} from "@/types/plan";
import { featureApi } from "@/api/feature.api";
import { getApiErrorMessage } from "@/lib/api-error";
import { cn } from "@/lib/utils";

interface EntitlementModalProps {
  isOpen: boolean;
  planId: string;
  planName: string;
  entitlement: PlanEntitlement | null; // null = Tạo mới, != null = Chỉnh sửa
  existingFeatureIds?: string[];
  onClose: () => void;
  onSave: (
    payload: CreateEntitlementRequest | UpdateEntitlementRequest,
    entitlementId?: string
  ) => Promise<void>;
}

const COMMON_LIMIT_UNITS = [
  { value: "Video", label: "Video (Bài học video)" },
  { value: "Chat", label: "Chat (Tin nhắn AI Chatbot)" },
  { value: "Quiz", label: "Quiz (Bài tập trắc nghiệm)" },
  { value: "Character", label: "Character (Ký tự dịch/viết)" },
  { value: "Lượt", label: "Lượt (Lượt sử dụng chung)" },
  { value: "Thẻ", label: "Thẻ (Thẻ nhớ từ vựng SRS)" },
];

const LIMIT_PERIODS = [
  { value: "Day", label: "Theo ngày (Day)", desc: "Giới hạn làm mới mỗi ngày" },
  { value: "Total", label: "Tổng cộng / Trọn đời (Total)", desc: "Hạn mức dùng suốt thời hạn gói" },
];

export function EntitlementModal({
  isOpen,
  planId,
  planName,
  entitlement,
  existingFeatureIds = [],
  onClose,
  onSave,
}: EntitlementModalProps) {
  const [mounted, setMounted] = useState<boolean>(false);
  const [features, setFeatures] = useState<PlanFeature[]>([]);
  const [isLoadingFeatures, setIsLoadingFeatures] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Form states
  const [featureId, setFeatureId] = useState<string>("");
  const [limitUnit, setLimitUnit] = useState<string>("Video");
  const [customUnit, setCustomUnit] = useState<string>("");
  const [isCustomUnit, setIsCustomUnit] = useState<boolean>(false);
  const [limitValue, setLimitValue] = useState<number>(10);
  const [isUnlimited, setIsUnlimited] = useState<boolean>(false);
  const [limitPeriod, setLimitPeriod] = useState<string>("Total");
  const [isEnabled, setIsEnabled] = useState<boolean>(true);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Fetch list of features when opening modal
  useEffect(() => {
    if (isOpen) {
      const loadFeatures = async () => {
        try {
          setIsLoadingFeatures(true);
          const data = await featureApi.getFeatures();
          setFeatures(data);
        } catch (err) {
          console.error("Lỗi khi tải danh sách tính năng:", err);
        } finally {
          setIsLoadingFeatures(false);
        }
      };
      loadFeatures();
    }
  }, [isOpen]);

  // Sync form states with entitlement prop
  useEffect(() => {
    if (isOpen) {
      setErrorMessage(null);
      setIsSubmitting(false);

      if (entitlement) {
        // Edit mode
        setFeatureId(entitlement.feature?.id || "");
        setIsEnabled(entitlement.isEnabled);
        const p = entitlement.limitPeriod || "Total";
        setLimitPeriod(p.toLowerCase() === "day" || p.toLowerCase() === "daily" ? "Day" : "Total");

        const val = entitlement.limitValue ?? 0;
        setLimitValue(val);
        setIsUnlimited(val === 0);

        const currentUnit = entitlement.limitUnit || "Video";
        const matched = COMMON_LIMIT_UNITS.some((u) => u.value.toLowerCase() === currentUnit.toLowerCase());
        if (matched) {
          setLimitUnit(currentUnit);
          setIsCustomUnit(false);
          setCustomUnit("");
        } else {
          setLimitUnit("custom");
          setIsCustomUnit(true);
          setCustomUnit(currentUnit);
        }
      } else {
        // Create mode
        // Auto select first available feature not yet attached
        const unattached = features.find((f) => !existingFeatureIds.includes(f.id));
        setFeatureId(unattached ? unattached.id : features[0]?.id || "");
        setLimitUnit("Video");
        setIsCustomUnit(false);
        setCustomUnit("");
        setLimitValue(20);
        setIsUnlimited(false);
        setLimitPeriod("Total");
        setIsEnabled(true);
      }
    }
  }, [entitlement, isOpen, features, existingFeatureIds]);

  if (!isOpen || !mounted) return null;

  const isEditMode = !!entitlement;

  const handleUnitSelectChange = (val: string) => {
    if (val === "custom") {
      setIsCustomUnit(true);
      setLimitUnit("custom");
    } else {
      setIsCustomUnit(false);
      setLimitUnit(val);
      setCustomUnit("");
    }
  };

  const handleUnlimitedToggle = (checked: boolean) => {
    setIsUnlimited(checked);
    if (checked) {
      setLimitValue(0);
    } else if (limitValue === 0) {
      setLimitValue(10);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isEditMode && !featureId) {
      setErrorMessage("Vui lòng chọn một tính năng để cấp quyền lợi.");
      return;
    }

    const finalUnit = isCustomUnit ? customUnit.trim() : limitUnit;
    if (!finalUnit) {
      setErrorMessage("Vui lòng nhập hoặc chọn đơn vị đo lường (Limit Unit).");
      return;
    }

    if (!isUnlimited && limitValue < 0) {
      setErrorMessage("Hạn mức (Limit Value) không được là số âm.");
      return;
    }

    try {
      setIsSubmitting(true);
      setErrorMessage(null);

      const effectiveLimitValue = isUnlimited ? 0 : Number(limitValue);

      if (isEditMode) {
        const payload: UpdateEntitlementRequest = {
          isEnabled,
          limitUnit: finalUnit,
          limitValue: effectiveLimitValue,
          limitPeriod,
        };
        await onSave(payload, entitlement.id);
      } else {
        const payload: CreateEntitlementRequest = {
          featureId,
          isEnabled,
          limitUnit: finalUnit,
          limitValue: effectiveLimitValue,
          limitPeriod,
        };
        await onSave(payload);
      }

      onClose();
    } catch (err: any) {
      console.error("Lỗi khi lưu quyền lợi:", err);
      const errMsg = getApiErrorMessage(
        err,
        "Đã xảy ra lỗi khi lưu quyền lợi. Vui lòng thử lại."
      );
      setErrorMessage(errMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectedFeature = features.find((f) => f.id === featureId) || entitlement?.feature;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="w-full max-w-lg bg-white dark:bg-[#151f2b] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-6 py-4.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-[#111923]/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#5B8267]/15 dark:bg-[#5B8267]/25 flex items-center justify-center text-[#5B8267] dark:text-[#b5dec0]">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {isEditMode ? "Chỉnh sửa quyền lợi" : "Thêm quyền lợi mới"}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Gói: <span className="font-semibold text-slate-700 dark:text-slate-300">{planName}</span>
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
          {errorMessage && (
            <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 flex items-start gap-2.5 text-rose-700 dark:text-rose-300 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* 1. Feature Selection */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
              Tính năng (Feature) <span className="text-rose-500">*</span>
            </label>

            {isEditMode ? (
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-slate-900 dark:text-white">
                      {selectedFeature?.name || "Tính năng"}
                    </span>
                    {selectedFeature?.code && (
                      <span className="px-2 py-0.5 rounded text-[11px] font-mono font-bold bg-[#5B8267]/15 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#b5dec0]">
                        {selectedFeature.code}
                      </span>
                    )}
                  </div>
                  {selectedFeature?.description && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      {selectedFeature.description}
                    </p>
                  )}
                </div>
                <span className="text-[11px] font-medium text-slate-400 bg-slate-200/60 dark:bg-slate-700 px-2 py-0.5 rounded">
                  Cố định
                </span>
              </div>
            ) : (
              <div>
                {isLoadingFeatures ? (
                  <div className="flex items-center gap-2 p-3 text-xs text-slate-500 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-700">
                    <Loader2 className="w-4 h-4 animate-spin text-[#5B8267]" />
                    <span>Đang tải danh sách tính năng hệ thống...</span>
                  </div>
                ) : (
                  <select
                    value={featureId}
                    onChange={(e) => setFeatureId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111923] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/20 focus:border-[#5B8267]"
                  >
                    <option value="" disabled>
                      -- Chọn tính năng để phân quyền --
                    </option>
                    {features.map((f) => {
                      const isAttached = existingFeatureIds.includes(f.id);
                      return (
                        <option key={f.id} value={f.id}>
                          {f.name} ({f.code}) {isAttached ? "• [Đã có trong gói]" : ""}
                        </option>
                      );
                    })}
                  </select>
                )}
                {selectedFeature?.description && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 italic">
                    {selectedFeature.description}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* 2. Limit Value & Unlimited checkbox */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                Hạn mức sử dụng (Limit Value) <span className="text-rose-500">*</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer text-xs font-semibold text-[#5B8267] dark:text-emerald-400">
                <input
                  type="checkbox"
                  checked={isUnlimited}
                  onChange={(e) => handleUnlimitedToggle(e.target.checked)}
                  className="rounded border-slate-300 text-[#5B8267] focus:ring-[#5B8267] w-3.5 h-3.5"
                />
                <span>Không giới hạn (0)</span>
              </label>
            </div>

            <div className="relative">
              <input
                type="number"
                min="0"
                step="1"
                disabled={isUnlimited}
                value={isUnlimited ? 0 : limitValue}
                onChange={(e) => setLimitValue(Number(e.target.value))}
                placeholder={isUnlimited ? "Không giới hạn" : "Ví dụ: 10, 50, 100..."}
                className={cn(
                  "w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111923] text-sm text-slate-900 dark:text-white font-mono focus:outline-none focus:ring-2 focus:ring-[#5B8267]/20 focus:border-[#5B8267]",
                  isUnlimited && "bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500 cursor-not-allowed"
                )}
              />
            </div>
            <p className="text-[11px] text-slate-400">
              {isUnlimited
                ? "Giá trị 0 được quy ước là không giới hạn hạn mức sử dụng tính năng này."
                : "Số lượt, bài học hoặc hạn mức tối đa học viên được hưởng."}
            </p>
          </div>

          {/* 3. Limit Unit */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
              Đơn vị đo lường (Limit Unit) <span className="text-rose-500">*</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <select
                value={isCustomUnit ? "custom" : limitUnit}
                onChange={(e) => handleUnitSelectChange(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111923] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/20 focus:border-[#5B8267]"
              >
                {COMMON_LIMIT_UNITS.map((u) => (
                  <option key={u.value} value={u.value}>
                    {u.label}
                  </option>
                ))}
                <option value="custom">✏️ Đơn vị khác (Tự nhập)...</option>
              </select>

              {isCustomUnit && (
                <input
                  type="text"
                  value={customUnit}
                  onChange={(e) => setCustomUnit(e.target.value)}
                  placeholder="Nhập tên đơn vị..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111923] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/20 focus:border-[#5B8267]"
                  autoFocus
                />
              )}
            </div>
          </div>

          {/* 4. Limit Period */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
              Chu kỳ áp dụng (Limit Period) <span className="text-rose-500">*</span>
            </label>
            <div className="grid grid-cols-2 gap-3">
              {LIMIT_PERIODS.map((p) => {
                const isSelected = limitPeriod === p.value;
                return (
                  <button
                    key={p.value}
                    type="button"
                    onClick={() => setLimitPeriod(p.value)}
                    className={cn(
                      "p-3 rounded-xl border text-xs font-medium text-left transition-all",
                      isSelected
                        ? "border-[#5B8267] dark:border-[#7da78c] bg-[#5B8267]/10 text-[#5B8267] dark:bg-[#5B8267]/25 dark:text-[#b5dec0] font-bold ring-1 ring-[#5B8267] dark:ring-[#7da78c]"
                        : "border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-[#111923] text-slate-600 dark:text-slate-300 hover:border-slate-300"
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold">{p.value}</span>
                      <span className="text-[10px] font-semibold opacity-75">
                        {p.value === "Day" ? "Hàng ngày" : "Trọn đời"}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                      {p.desc}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 5. Status Toggle (isEnabled) */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className={cn("w-5 h-5", isEnabled ? "text-[#5B8267] dark:text-[#b5dec0]" : "text-slate-400")} />
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white">
                    Kích hoạt quyền lợi này
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {isEnabled ? "Học viên gói này sẽ được hưởng quyền lợi này" : "Tạm vô hiệu hóa quyền lợi khỏi gói"}
                  </div>
                </div>
              </div>

              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={isEnabled}
                  onChange={(e) => setIsEnabled(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#5B8267]"></div>
              </label>
            </div>
          </div>
        </form>

        {/* Modal Footer */}
        <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-[#111923]/60 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
          >
            Hủy bỏ
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-bold text-white bg-[#5B8267] hover:bg-[#476852] rounded-xl transition-colors shadow-sm disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Đang lưu...</span>
              </>
            ) : (
              <>
                <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>{isEditMode ? "Cập nhật quyền lợi" : "Thêm quyền lợi"}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
