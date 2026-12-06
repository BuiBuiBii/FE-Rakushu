"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";
import {
  SlidersHorizontal,
  ChevronDown,
  CalendarRange,
  RotateCcw,
} from "lucide-react";
import { cn } from "@/lib/utils";

const ALL_MONTHS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

const QUARTERS: { label: string; months: number[] }[] = [
  { label: "Q1", months: [1, 2, 3] },
  { label: "Q2", months: [4, 5, 6] },
  { label: "Q3", months: [7, 8, 9] },
  { label: "Q4", months: [10, 11, 12] },
];

export interface PaymentsFilterState {
  timeMode: "period" | "range";
  selectedYear: number | null; // null = Tất cả năm
  selectedMonths: number[]; // empty = Cả năm
  fromDate: string; // YYYY-MM-DD
  toDate: string; // YYYY-MM-DD
  planCode: string; // "all" or plan code/name
  billingCycle: string; // "all" | "weekly" | "monthly" | "yearly"
  minAmount: string;
  maxAmount: string;
}

export const DEFAULT_PAYMENTS_FILTER: PaymentsFilterState = {
  timeMode: "period",
  selectedYear: null,
  selectedMonths: [],
  fromDate: "",
  toDate: "",
  planCode: "all",
  billingCycle: "all",
  minAmount: "",
  maxAmount: "",
};

export function hasActiveReconcileFilter(filter: PaymentsFilterState): boolean {
  if (filter.timeMode === "period") {
    if (filter.selectedYear !== null || filter.selectedMonths.length > 0) {
      return true;
    }
  } else if (filter.fromDate || filter.toDate) {
    return true;
  }

  return (
    filter.planCode !== "all" ||
    filter.billingCycle !== "all" ||
    filter.minAmount.trim() !== "" ||
    filter.maxAmount.trim() !== ""
  );
}

export function formatPaymentsFilterSummary(filter: PaymentsFilterState): string {
  const parts: string[] = [];

  if (filter.timeMode === "period") {
    const sorted = [...filter.selectedMonths].sort((a, b) => a - b);
    let periodText = "";

    if (sorted.length > 0) {
      const matchedQuarter = QUARTERS.find(
        (q) =>
          sorted.length === q.months.length &&
          q.months.every((m) => sorted.includes(m))
      );
      if (matchedQuarter) {
        periodText = matchedQuarter.label;
      } else if (sorted.length <= 3) {
        periodText = sorted.map((m) => `T${m}`).join(", ");
      } else {
        // Check contiguous range like T3-T7
        const isContiguous = sorted.every(
          (m, idx) => idx === 0 || m === sorted[idx - 1] + 1
        );
        periodText = isContiguous
          ? `T${sorted[0]}–T${sorted[sorted.length - 1]}`
          : `${sorted.length} tháng`;
      }
    } else if (filter.selectedYear !== null) {
      periodText = "Cả năm";
    }

    if (periodText && filter.selectedYear !== null) {
      parts.push(`${periodText} · ${filter.selectedYear}`);
    } else if (periodText) {
      parts.push(periodText);
    } else if (filter.selectedYear !== null) {
      parts.push(`Năm ${filter.selectedYear}`);
    }
  } else if (filter.fromDate || filter.toDate) {
    const fmt = (d: string) => {
      if (!d) return "...";
      const [y, m, day] = d.split("-");
      return `${day}/${m}/${y}`;
    };
    parts.push(`${fmt(filter.fromDate)} – ${fmt(filter.toDate)}`);
  }

  if (filter.planCode !== "all") {
    parts.push(filter.planCode);
  }
  if (filter.billingCycle !== "all") {
    const cycleMap: Record<string, string> = {
      weekly: "Tuần",
      monthly: "Tháng",
      yearly: "Năm",
    };
    parts.push(cycleMap[filter.billingCycle] || filter.billingCycle);
  }
  if (filter.minAmount.trim() || filter.maxAmount.trim()) {
    parts.push("Khoảng tiền");
  }

  return parts.length > 0 ? parts.join(" · ") : "Tất cả thời gian";
}

interface PlanOption {
  value: string;
  label: string;
}

interface PaymentsReconcileFilterProps {
  value: PaymentsFilterState;
  onChange: (next: PaymentsFilterState) => void;
  availablePlans: PlanOption[];
}

export function PaymentsReconcileFilter({
  value,
  onChange,
  availablePlans,
}: PaymentsReconcileFilterProps) {
  const [isOpen, setIsOpen] = useState(false);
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

  const isActive = hasActiveReconcileFilter(value);
  const summaryLabel = formatPaymentsFilterSummary(value);

  const handleToggleMonth = (month: number) => {
    const exists = value.selectedMonths.includes(month);
    const nextMonths = exists
      ? value.selectedMonths.filter((m) => m !== month)
      : [...value.selectedMonths, month];
    onChange({
      ...value,
      timeMode: "period",
      selectedYear: value.selectedYear ?? currentYear,
      selectedMonths: nextMonths,
    });
  };

  const handleSelectQuarter = (quarterMonths: number[]) => {
    const isExact =
      value.selectedMonths.length === quarterMonths.length &&
      quarterMonths.every((m) => value.selectedMonths.includes(m));
    onChange({
      ...value,
      timeMode: "period",
      selectedYear: value.selectedYear ?? currentYear,
      selectedMonths: isExact ? [] : quarterMonths,
    });
  };

  return (
    <div className="relative" ref={popoverRef}>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        className={cn(
          "inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl border text-xs font-semibold transition-all cursor-pointer",
          isOpen || isActive
            ? "bg-[#5B8267]/12 dark:bg-[#5B8267]/25 text-[#3d654a] dark:text-[#b5dec0] border-[#5B8267]/40 dark:border-[#7da78c]/55"
            : "bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
        )}
      >
        <SlidersHorizontal className="w-3.5 h-3.5 text-[#5B8267] dark:text-[#b5dec0] shrink-0" />
        <span className="text-slate-500 dark:text-slate-400 font-medium">
          Đối soát:
        </span>
        <span className="font-bold max-w-[200px] truncate">{summaryLabel}</span>
        <ChevronDown
          className={cn(
            "w-3.5 h-3.5 text-slate-400 transition-transform duration-150 shrink-0",
            isOpen && "rotate-180"
          )}
        />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-[330px] sm:w-[390px] rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl z-40 p-4 space-y-4 animate-in fade-in duration-150">
          {/* Header + Reset */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-white">
              <CalendarRange className="w-4 h-4 text-[#5B8267] dark:text-[#b5dec0]" />
              <span>Bộ lọc đối soát doanh thu</span>
            </div>
            {isActive && (
              <button
                type="button"
                onClick={() => onChange(DEFAULT_PAYMENTS_FILTER)}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Đặt lại</span>
              </button>
            )}
          </div>

          {/* Time Mode Switcher */}
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => onChange({ ...value, timeMode: "period" })}
              className={cn(
                "py-1.5 rounded-lg transition-all cursor-pointer",
                value.timeMode === "period"
                  ? "bg-white dark:bg-slate-900 text-[#3d654a] dark:text-[#b5dec0] shadow-2xs"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
              )}
            >
              Theo Năm / Tháng
            </button>
            <button
              type="button"
              onClick={() => onChange({ ...value, timeMode: "range" })}
              className={cn(
                "py-1.5 rounded-lg transition-all cursor-pointer",
                value.timeMode === "range"
                  ? "bg-white dark:bg-slate-900 text-[#3d654a] dark:text-[#b5dec0] shadow-2xs"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
              )}
            >
              Khoảng ngày cụ thể
            </button>
          </div>

          {value.timeMode === "period" ? (
            <div className="space-y-3">
              {/* Year Selector */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                  Năm đối soát
                </span>
                <div className="grid grid-cols-4 gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...value,
                        selectedYear: null,
                        selectedMonths: [],
                      })
                    }
                    className={cn(
                      "py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer",
                      value.selectedYear === null
                        ? "bg-[#5B8267] text-white border-[#5B8267]"
                        : "bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-[#5B8267]/50"
                    )}
                  >
                    Tất cả
                  </button>
                  {yearOptions.map((yr) => (
                    <button
                      key={yr}
                      type="button"
                      onClick={() =>
                        onChange({
                          ...value,
                          selectedYear: yr,
                        })
                      }
                      className={cn(
                        "py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer",
                        value.selectedYear === yr
                          ? "bg-[#5B8267] text-white border-[#5B8267]"
                          : "bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-[#5B8267]/50"
                      )}
                    >
                      {yr}
                    </button>
                  ))}
                </div>
              </div>

              {/* Quarter & Month Grid */}
              <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Kỳ / Tháng (chọn nhiều tháng)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...value,
                        selectedYear: value.selectedYear ?? currentYear,
                        selectedMonths: [],
                      })
                    }
                    className={cn(
                      "px-2 py-0.5 rounded-md text-[11px] font-semibold border transition-all cursor-pointer",
                      value.selectedYear !== null &&
                        value.selectedMonths.length === 0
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
                      value.selectedMonths.length === q.months.length &&
                      q.months.every((m) => value.selectedMonths.includes(m));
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
                    const isSelected = value.selectedMonths.includes(m);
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
          ) : (
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
                  Từ ngày
                </label>
                <input
                  type="date"
                  value={value.fromDate}
                  max={value.toDate || undefined}
                  onChange={(e) =>
                    onChange({ ...value, fromDate: e.target.value })
                  }
                  className="w-full px-2.5 py-1.5 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 focus:border-[#5B8267]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
                  Đến ngày
                </label>
                <input
                  type="date"
                  value={value.toDate}
                  min={value.fromDate || undefined}
                  onChange={(e) =>
                    onChange({ ...value, toDate: e.target.value })
                  }
                  className="w-full px-2.5 py-1.5 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 focus:border-[#5B8267]"
                />
              </div>
            </div>
          )}

          {/* Plan & Billing Cycle Filter */}
          <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
            <div className="space-y-1">
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                Gói học
              </label>
              <select
                value={value.planCode}
                onChange={(e) =>
                  onChange({ ...value, planCode: e.target.value })
                }
                className="w-full px-2.5 py-1.5 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 focus:border-[#5B8267]"
              >
                <option value="all">Tất cả gói</option>
                {availablePlans.map((plan) => (
                  <option key={plan.value} value={plan.value}>
                    {plan.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                Chu kỳ
              </label>
              <select
                value={value.billingCycle}
                onChange={(e) =>
                  onChange({ ...value, billingCycle: e.target.value })
                }
                className="w-full px-2.5 py-1.5 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 focus:border-[#5B8267]"
              >
                <option value="all">Tất cả chu kỳ</option>
                <option value="weekly">Hàng tuần</option>
                <option value="monthly">Hàng tháng</option>
                <option value="yearly">Hàng năm</option>
              </select>
            </div>
          </div>

          {/* Amount Range */}
          <div className="space-y-1.5 pt-3 border-t border-slate-100 dark:border-slate-800">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
              Khoảng số tiền (VNĐ)
            </span>
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="number"
                min={0}
                placeholder="Từ (vd: 50000)"
                value={value.minAmount}
                onChange={(e) =>
                  onChange({ ...value, minAmount: e.target.value })
                }
                className="w-full px-2.5 py-1.5 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 focus:border-[#5B8267]"
              />
              <input
                type="number"
                min={0}
                placeholder="Đến (vd: 500000)"
                value={value.maxAmount}
                onChange={(e) =>
                  onChange({ ...value, maxAmount: e.target.value })
                }
                className="w-full px-2.5 py-1.5 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 focus:border-[#5B8267]"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
