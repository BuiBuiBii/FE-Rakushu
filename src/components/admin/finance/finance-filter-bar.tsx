"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";
import { SlidersHorizontal, ChevronDown, RefreshCw, Check, Cloud, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import { financeAnalyticsApi } from "@/api/finance-analytics.api";
import { getApiErrorMessage } from "@/lib/api-error";
import { ExternalServiceName } from "@/types/finance-analytics";
import { EXTERNAL_SERVICES_META } from "./finance-constants";
import { cn } from "@/lib/utils";

const ALL_MONTHS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const SHOW_CLOUD_BILLING_SYNC = false;

const QUARTERS: { label: string; months: number[] }[] = [
  { label: "Q1", months: [1, 2, 3] },
  { label: "Q2", months: [4, 5, 6] },
  { label: "Q3", months: [7, 8, 9] },
  { label: "Q4", months: [10, 11, 12] },
];

interface FinanceFilterBarProps {
  selectedYear: number;
  onYearChange: (year: number) => void;
  selectedMonths: number[];
  onMonthsChange: (months: number[]) => void;
  activeService: ExternalServiceName | null;
  onSelectService: (service: ExternalServiceName | null) => void;
  onRefresh?: () => void;
  onSynced?: () => Promise<void> | void;
  isLoading?: boolean;
}

export function FinanceFilterBar({
  selectedYear,
  onYearChange,
  selectedMonths,
  onMonthsChange,
  activeService,
  onSelectService,
  onRefresh,
  onSynced,
  isLoading = false,
}: FinanceFilterBarProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  const currentYear = useMemo(() => new Date().getFullYear(), []);
  const yearOptions = useMemo(
    () => [currentYear, currentYear - 1, currentYear - 2],
    [currentYear]
  );

  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [isOpen]);

  const sortedMonths = useMemo(
    () => [...selectedMonths].sort((a, b) => a - b),
    [selectedMonths]
  );

  const periodLabel = useMemo(() => {
    if (sortedMonths.length === 0) return "Cả năm";
    const matchedQuarter = QUARTERS.find(
      (q) =>
        sortedMonths.length === q.months.length &&
        q.months.every((m) => sortedMonths.includes(m))
    );
    if (matchedQuarter) return matchedQuarter.label;
    if (sortedMonths.length <= 3) {
      return sortedMonths.map((m) => `T${m}`).join(", ");
    }
    return `${sortedMonths.length} tháng`;
  }, [sortedMonths]);

  const activeServiceMeta = useMemo(
    () =>
      activeService
        ? EXTERNAL_SERVICES_META.find(
          (s) => s.id.toLowerCase() === String(activeService).toLowerCase()
        )
        : null,
    [activeService]
  );

  const handleToggleMonth = (month: number) => {
    onMonthsChange(
      selectedMonths.includes(month)
        ? selectedMonths.filter((m) => m !== month)
        : [...selectedMonths, month]
    );
  };

  const handleSelectQuarter = (quarterMonths: number[]) => {
    const isExact =
      selectedMonths.length === quarterMonths.length &&
      quarterMonths.every((m) => selectedMonths.includes(m));
    onMonthsChange(isExact ? [] : quarterMonths);
  };

  const handleSyncBilling = async () => {
    if (isSyncing) return;
    setIsSyncing(true);
    try {
      const syncedPeriods = await financeAnalyticsApi.syncCloudBilling();
      toast.success(
        syncedPeriods > 0
          ? `Đã đồng bộ dữ liệu chi phí AWS/Azure (${syncedPeriods} chu kỳ).`
          : "Đã đồng bộ dữ liệu chi phí AWS/Azure thành công."
      );
      if (onSynced) {
        await onSynced();
      } else {
        onRefresh?.();
      }
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number; data?: unknown } })?.response?.status;
      const rawText = JSON.stringify(
        (err as { response?: { data?: unknown } })?.response?.data || ""
      ).toLowerCase();
      const isAlreadySyncedToday =
        status === 400 ||
        rawText.includes("already synced") ||
        rawText.includes("once per day") ||
        rawText.includes("synced today");

      if (isAlreadySyncedToday) {
        toast.error(
          "Dữ liệu chi phí hôm nay đã được đồng bộ rồi (mỗi ngày chỉ đồng bộ tối đa 1 lần theo giờ Việt Nam)."
        );
      } else {
        toast.error(
          getApiErrorMessage(
            err,
            "Không thể đồng bộ dữ liệu chi phí AWS/Azure. Vui lòng thử lại sau."
          )
        );
      }
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* Unified Filter Dropdown (Dịch vụ + Năm + Tháng/Quý) */}
      <div className="relative" ref={popoverRef}>
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          className={cn(
            "inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer",
            isOpen || activeService || selectedMonths.length > 0
              ? "bg-[#5B8267]/12 dark:bg-[#5B8267]/25 text-[#3d654a] dark:text-[#b5dec0] border-[#5B8267]/40 dark:border-[#7da78c]/50"
              : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800"
          )}
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-[#5B8267] dark:text-[#b5dec0]" />
          <span>Bộ lọc:</span>
          <span className="font-bold">
            {activeServiceMeta ? `${activeServiceMeta.shortLabel} · ` : ""}
            {periodLabel} · {selectedYear}
          </span>
          <ChevronDown
            className={cn(
              "w-3.5 h-3.5 text-slate-400 transition-transform duration-150",
              isOpen && "rotate-180"
            )}
          />
        </button>

        {isOpen && (
          <div className="absolute right-0 mt-2 w-80 sm:w-[360px] rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl z-40 p-4 space-y-4 animate-in fade-in duration-150">
            {/* 1. Service Filter (nhấn dịch vụ nào sẽ chuyển sang route chi tiết dịch vụ đó) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Dịch vụ xem chi tiết
                </span>
                {activeService && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsOpen(false);
                      onSelectService(null);
                    }}
                    className="text-[11px] font-semibold text-[#5B8267] dark:text-[#b5dec0] hover:underline cursor-pointer"
                  >
                    Về tổng quan
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    onSelectService(null);
                  }}
                  className={cn(
                    "inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer",
                    !activeService
                      ? "bg-[#5B8267] text-white border-[#5B8267]"
                      : "bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-[#5B8267]/50"
                  )}
                >
                  {!activeService && <Check className="w-3 h-3" />}
                  <span>Tổng quan</span>
                </button>

                {EXTERNAL_SERVICES_META.map((svc) => {
                  const isActive =
                    !!activeService &&
                    svc.id.toLowerCase() === String(activeService).toLowerCase();
                  return (
                    <button
                      key={svc.id}
                      type="button"
                      onClick={() => {
                        setIsOpen(false);
                        onSelectService(svc.id);
                      }}
                      title={svc.description}
                      className={cn(
                        "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer",
                        isActive
                          ? "bg-[#5B8267] text-white border-[#5B8267]"
                          : "bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-[#5B8267]/50"
                      )}
                    >
                      <span
                        className={cn(
                          "w-1.5 h-1.5 rounded-full shrink-0",
                          svc.provider === "Azure" ? "bg-sky-400" : "bg-amber-400"
                        )}
                      />
                      <span>{svc.shortLabel}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Year Selector */}
            <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                Năm báo cáo
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {yearOptions.map((yr) => (
                  <button
                    key={yr}
                    type="button"
                    onClick={() => onYearChange(yr)}
                    className={cn(
                      "py-1 rounded-lg text-xs font-semibold border transition-all cursor-pointer",
                      selectedYear === yr
                        ? "bg-[#5B8267] text-white border-[#5B8267]"
                        : "bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-[#5B8267]/50"
                    )}
                  >
                    {yr}
                  </button>
                ))}
              </div>
            </div>

            {/* 3. Month & Quarter Filter */}
            <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Kỳ / Tháng
                </span>
                <button
                  type="button"
                  onClick={() => onMonthsChange([])}
                  className={cn(
                    "px-2 py-0.5 rounded-md text-[11px] font-semibold border transition-all cursor-pointer",
                    selectedMonths.length === 0
                      ? "bg-[#5B8267] text-white border-[#5B8267]"
                      : "bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                  )}
                >
                  Cả năm
                </button>
              </div>

              <div className="grid grid-cols-4 gap-1.5">
                {QUARTERS.map((q) => {
                  const isQuarterActive =
                    selectedMonths.length === q.months.length &&
                    q.months.every((m) => selectedMonths.includes(m));
                  return (
                    <button
                      key={q.label}
                      type="button"
                      onClick={() => handleSelectQuarter(q.months)}
                      className={cn(
                        "py-1 rounded-lg text-xs font-semibold border transition-all cursor-pointer",
                        isQuarterActive
                          ? "bg-[#5B8267]/15 dark:bg-[#5B8267]/30 text-[#3d654a] dark:text-[#b5dec0] border-[#5B8267]/40"
                          : "bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700"
                      )}
                    >
                      {q.label}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-4 gap-1.5 pt-1">
                {ALL_MONTHS.map((m) => {
                  const isSelected = selectedMonths.includes(m);
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => handleToggleMonth(m)}
                      className={cn(
                        "py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer",
                        isSelected
                          ? "bg-[#5B8267] text-white border-[#5B8267] shadow-2xs"
                          : "bg-slate-50/80 dark:bg-slate-800/50 text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-slate-700/70 hover:border-[#5B8267]/50"
                      )}
                    >
                      T{m}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Manual Cloud Billing Sync Button (ẩn tạm, giữ nguyên logic để bật lại khi cần) */}
      {SHOW_CLOUD_BILLING_SYNC && (
        <button
          type="button"
          onClick={handleSyncBilling}
          disabled={isSyncing || isLoading}
          title="Đồng bộ thủ công dữ liệu chi phí AWS / Azure (tối đa 1 lần/ngày theo giờ Việt Nam)"
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-[#5B8267]/40 dark:border-[#7da78c]/45 text-[#3d654a] dark:text-[#b5dec0] hover:bg-[#5B8267]/10 dark:hover:bg-[#5B8267]/20 disabled:opacity-60 text-xs font-semibold shadow-2xs transition-all cursor-pointer disabled:cursor-not-allowed"
        >
          {isSyncing ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Cloud className="w-3.5 h-3.5" />
          )}
          <span>{isSyncing ? "Đang đồng bộ..." : "Đồng bộ chi phí"}</span>
        </button>
      )}

      {/* Refresh Button */}
      {onRefresh && (
        <button
          type="button"
          onClick={onRefresh}
          disabled={isLoading || isSyncing}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#5B8267] hover:bg-[#496b53] disabled:opacity-60 text-white text-xs font-semibold shadow-sm transition-all cursor-pointer disabled:cursor-not-allowed"
        >
          <RefreshCw className={cn("w-3.5 h-3.5", isLoading && "animate-spin")} />
          <span>{isLoading ? "Đang tải..." : "Làm mới"}</span>
        </button>
      )}
    </div>
  );
}
