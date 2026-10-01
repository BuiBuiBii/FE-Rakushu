"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  Calendar,
  Clock,
  ChevronDown,
  Sparkles,
  Flame,
  Check,
  X,
  History,
  Tv,
} from "lucide-react";
import { TimeFilterOption, TimeFilterScope } from "@/types/profile";

interface ProfileTimeFilterPopupProps {
  currentFilter: TimeFilterOption;
  onFilterChange: (filter: TimeFilterOption) => void;
  totalImmersionHours: number;
  filteredHours: number;
  totalVideos: number;
  activeSessionMinutes?: number;
}

const MONTH_NAMES = [
  "Tháng 1",
  "Tháng 2",
  "Tháng 3",
  "Tháng 4",
  "Tháng 5",
  "Tháng 6",
  "Tháng 7",
  "Tháng 8",
  "Tháng 9",
  "Tháng 10",
  "Tháng 11",
  "Tháng 12",
];

const AVAILABLE_YEARS = [2026, 2025];

export const ProfileTimeFilterPopup: React.FC<ProfileTimeFilterPopupProps> = ({
  currentFilter,
  onFilterChange,
  totalImmersionHours,
  filteredHours,
  totalVideos,
  activeSessionMinutes = 45,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<TimeFilterScope>(currentFilter.scope);
  const [selectedYear, setSelectedYear] = useState<number>(currentFilter.year || 2026);
  const popupRef = useRef<HTMLDivElement>(null);

  // Close when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (popupRef.current && !popupRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  // Synchronize internal tab when external filter changes
  useEffect(() => {
    setActiveTab(currentFilter.scope);
    if (currentFilter.year) setSelectedYear(currentFilter.year);
  }, [currentFilter]);

  // Handlers for selecting options
  const handleSelectMonth = (monthNumber: number) => {
    const isCurrent = monthNumber === 10 && selectedYear === 2026;
    onFilterChange({
      scope: "month",
      month: monthNumber,
      year: selectedYear,
      label: isCurrent
        ? `Tháng 10, ${selectedYear} (Tháng này)`
        : `Tháng ${monthNumber < 10 ? `0${monthNumber}` : monthNumber}, ${selectedYear}`,
    });
    setIsOpen(false);
  };

  const handleSelectYear = (year: number) => {
    onFilterChange({
      scope: "year",
      year,
      label: year === 2026 ? `Năm 2026 (Năm nay)` : `Năm ${year}`,
    });
    setIsOpen(false);
  };

  const handleSelectAllTime = () => {
    onFilterChange({
      scope: "all",
      label: "Tất cả thời gian",
    });
    setIsOpen(false);
  };

  // Button Display Label
  const getDisplayLabel = () => {
    if (currentFilter.scope === "all") {
      return "Tất cả thời gian";
    }
    if (currentFilter.scope === "year") {
      return currentFilter.year === 2026 ? "Năm 2026 (Năm nay)" : `Năm ${currentFilter.year}`;
    }
    const m = currentFilter.month || 10;
    const y = currentFilter.year || 2026;
    if (m === 10 && y === 2026) {
      return "Tháng 10, 2026 (Tháng này)";
    }
    return `Tháng ${m < 10 ? `0${m}` : m}, ${y}`;
  };

  return (
    <div className="relative inline-block text-left" ref={popupRef}>
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center gap-2.5 px-3.5 py-1.5 rounded-xl border text-xs font-bold transition-all shadow-2xs hover:shadow-xs active:scale-98 ${
          isOpen
            ? "bg-white dark:bg-slate-900 border-[#5B8267] ring-2 ring-[#5B8267]/20 text-[#5B8267] dark:text-emerald-400"
            : "bg-white dark:bg-slate-900 border-slate-200/90 dark:border-slate-800 text-slate-800 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-700"
        }`}
        title="Lọc thời gian học theo tháng, năm hoặc toàn bộ thời gian"
      >
        {/* Live session active dot */}
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
        </span>

        <Calendar className="w-3.5 h-3.5 text-[#5B8267]" />

        <span className="truncate max-w-[170px] sm:max-w-none">{getDisplayLabel()}</span>

        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${
            isOpen ? "rotate-180 text-[#5B8267]" : ""
          }`}
        />
      </button>

      {/* Popup Dropdown Modal / Popover */}
      {isOpen && (
        <div className="absolute right-0 top-full mt-2 z-50 w-[330px] sm:w-[380px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
          {/* Header */}
          <div className="flex items-center justify-between px-5 pt-4 pb-2.5 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-[#5B8267]" />
              <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">
                Bộ lọc thời gian học
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Active Session Live Banner */}
          <div className="mx-4 mt-3 p-3 rounded-2xl bg-[#5B8267]/10 dark:bg-[#5B8267]/15 border border-[#5B8267]/20 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="relative flex h-2.5 w-2.5 shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-slate-900 dark:text-white">
                    Phiên học hôm nay
                  </span>
                  <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-[#5B8267] text-white font-extrabold uppercase">
                    Active
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 font-medium">
                  Đã tích lũy {activeSessionMinutes} phút immersion trong phiên hiện tại
                </p>
              </div>
            </div>
            <div className="text-right shrink-0">
              <span className="text-xs font-black text-[#5B8267] dark:text-emerald-400 font-mono">
                +{activeSessionMinutes}m
              </span>
            </div>
          </div>

          {/* Scope Segmented Control */}
          <div className="px-4 pt-3">
            <div className="flex items-center p-1 bg-slate-100 dark:bg-slate-800/80 rounded-2xl text-xs font-bold">
              <button
                type="button"
                onClick={() => setActiveTab("month")}
                className={`flex-1 py-1.5 px-2 rounded-xl transition-all ${
                  activeTab === "month"
                    ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs"
                    : "text-slate-500 hover:text-slate-700 dark:text-slate-400"
                }`}
              >
                Theo tháng
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("year")}
                className={`flex-1 py-1.5 px-2 rounded-xl transition-all ${
                  activeTab === "year"
                    ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs"
                    : "text-slate-500 hover:text-slate-700 dark:text-slate-400"
                }`}
              >
                Theo năm
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("all")}
                className={`flex-1 py-1.5 px-2 rounded-xl transition-all ${
                  activeTab === "all"
                    ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs"
                    : "text-slate-500 hover:text-slate-700 dark:text-slate-400"
                }`}
              >
                Toàn thời gian
              </button>
            </div>
          </div>

          {/* Tab Content */}
          <div className="p-4 space-y-3">
            {/* 1. Theo tháng */}
            {activeTab === "month" && (
              <div className="space-y-3 animate-in fade-in duration-100">
                {/* Year Selector within month view */}
                <div className="flex items-center justify-between px-1 text-xs">
                  <span className="font-semibold text-slate-500 dark:text-slate-400">
                    Chọn tháng năm:
                  </span>
                  <div className="flex items-center gap-1.5">
                    {AVAILABLE_YEARS.map((y) => (
                      <button
                        key={y}
                        type="button"
                        onClick={() => setSelectedYear(y)}
                        className={`px-2 py-0.5 rounded-lg text-xs font-bold transition-all ${
                          selectedYear === y
                            ? "bg-[#5B8267] text-white"
                            : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
                        }`}
                      >
                        {y}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 12 Months Grid */}
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {MONTH_NAMES.map((name, idx) => {
                    const monthNumber = idx + 1;
                    const isCurrent = monthNumber === 10 && selectedYear === 2026;
                    const isFuture = selectedYear === 2026 && monthNumber > 10;
                    const isSelected =
                      currentFilter.scope === "month" &&
                      (currentFilter.month || 10) === monthNumber &&
                      (currentFilter.year || 2026) === selectedYear;

                    return (
                      <button
                        key={monthNumber}
                        type="button"
                        disabled={isFuture}
                        onClick={() => handleSelectMonth(monthNumber)}
                        className={`relative p-2 rounded-xl text-center text-xs font-bold transition-all ${
                          isSelected
                            ? "bg-[#5B8267] text-white shadow-xs ring-2 ring-[#5B8267]/30 scale-102"
                            : isFuture
                            ? "bg-slate-50 dark:bg-slate-800/40 text-slate-300 dark:text-slate-650 cursor-not-allowed"
                            : "bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-750"
                        }`}
                      >
                        <div>{name}</div>
                        {isCurrent && (
                          <span
                            className={`inline-block text-[9px] font-extrabold uppercase mt-0.5 px-1 rounded-sm ${
                              isSelected
                                ? "bg-white/20 text-white"
                                : "bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-400"
                            }`}
                          >
                            Hiện tại
                          </span>
                        )}
                        {isSelected && (
                          <div className="absolute top-1 right-1">
                            <Check className="w-3 h-3 text-white stroke-[3]" />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 2. Theo năm */}
            {activeTab === "year" && (
              <div className="space-y-2.5 animate-in fade-in duration-100">
                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                  Chọn năm học để xem tổng kết toàn bộ năm:
                </p>
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => handleSelectYear(2026)}
                    className={`w-full p-3 rounded-2xl border text-left flex items-center justify-between transition-all ${
                      currentFilter.scope === "year" && (currentFilter.year || 2026) === 2026
                        ? "bg-[#5B8267]/5 border-[#5B8267] dark:bg-[#5B8267]/10 text-slate-900 dark:text-white"
                        : "bg-white dark:bg-slate-850 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300"
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-black">Năm 2026</span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#5B8267]/15 text-[#5B8267] font-bold">
                          Năm nay
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Tổng tích lũy: 124 giờ học Immersion · 116 video đã hoàn thành
                      </p>
                    </div>
                    {currentFilter.scope === "year" && (currentFilter.year || 2026) === 2026 && (
                      <div className="w-5 h-5 rounded-full bg-[#5B8267] text-white flex items-center justify-center shrink-0">
                        <Check className="w-3 h-3 stroke-[3]" />
                      </div>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectYear(2025)}
                    className={`w-full p-3 rounded-2xl border text-left flex items-center justify-between transition-all ${
                      currentFilter.scope === "year" && currentFilter.year === 2025
                        ? "bg-[#5B8267]/5 border-[#5B8267] dark:bg-[#5B8267]/10 text-slate-900 dark:text-white"
                        : "bg-white dark:bg-slate-850 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300"
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-black">Năm 2025</span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 font-bold">
                          Năm trước
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Tổng tích lũy: 48 giờ học Immersion · 45 video đã hoàn thành
                      </p>
                    </div>
                    {currentFilter.scope === "year" && currentFilter.year === 2025 && (
                      <div className="w-5 h-5 rounded-full bg-[#5B8267] text-white flex items-center justify-center shrink-0">
                        <Check className="w-3 h-3 stroke-[3]" />
                      </div>
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* 3. Toàn bộ thời gian (The total of time) */}
            {activeTab === "all" && (
              <div className="space-y-3 animate-in fade-in duration-100">
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-750 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      Tổng toàn bộ thời gian (All-Time)
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#5B8267]/15 text-[#5B8267]">
                      Tất cả
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Xem tổng kết toàn bộ quá trình học tiếng Nhật của bạn kể từ khi tạo tài khoản (Tháng 03, 2026).
                  </p>
                  <div className="pt-2 border-t border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between text-xs font-bold">
                    <span className="text-slate-500">Tổng tích lũy:</span>
                    <span className="text-[#5B8267] dark:text-emerald-400 text-sm">
                      {totalImmersionHours} giờ · 116 video
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleSelectAllTime}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#5B8267] hover:bg-[#4d6f57] text-white font-bold text-xs shadow-xs transition-all active:scale-98 flex items-center justify-center gap-2"
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>Áp dụng xem toàn bộ thời gian ({totalImmersionHours}h)</span>
                </button>
              </div>
            )}
          </div>

          {/* Quick Presets Footer */}
          <div className="px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
            <span className="text-slate-400 font-medium">Chọn nhanh:</span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleSelectMonth(10)}
                className="px-2 py-1 rounded-lg bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 hover:border-[#5B8267] font-semibold text-slate-700 dark:text-slate-200 transition-colors"
              >
                Tháng này
              </button>
              <button
                type="button"
                onClick={() => handleSelectMonth(9)}
                className="px-2 py-1 rounded-lg bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 hover:border-[#5B8267] font-semibold text-slate-700 dark:text-slate-200 transition-colors"
              >
                Tháng trước
              </button>
              <button
                type="button"
                onClick={handleSelectAllTime}
                className="px-2 py-1 rounded-lg bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 hover:border-[#5B8267] font-semibold text-slate-700 dark:text-slate-200 transition-colors"
              >
                Tất cả
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
