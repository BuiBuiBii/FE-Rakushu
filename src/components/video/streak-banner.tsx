"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  Bot,
  Video,
  Mic,
  Sparkles,
  Calendar,
  ChevronDown,
} from "lucide-react";
import { DetailedStreakData } from "@/types/discovery";
import { subscriptionApi } from "@/api";
import {
  SubscriptionItem,
  SubscriptionUsageItem,
} from "@/types/subscription-api";
import { cn } from "@/lib/utils";

interface StreakBannerProps {
  data?: DetailedStreakData;
  isLoading?: boolean;
}

const BRAND_COLORS = ["#5B8267", "#2E90D9", "#E8A33D", "#8E44AD", "#E74C3C"];

export function StreakBanner({ data, isLoading }: StreakBannerProps) {
  const [activeSubscription, setActiveSubscription] =
    useState<SubscriptionItem | null>(null);
  const [internalLoading, setInternalLoading] = useState<boolean>(true);
  const [selectedDayKey, setSelectedDayKey] = useState<string>("auto");
  const [isOlderDaysDropdownOpen, setIsOlderDaysDropdownOpen] =
    useState<boolean>(false);

  // Tải thông tin gói đăng ký đang hoạt động
  const fetchSubscriptions = useCallback(async () => {
    try {
      setInternalLoading(true);
      const active = await subscriptionApi.getActiveSubscription();
      setActiveSubscription(active);
    } catch (err) {
      console.error("Lỗi khi tải gói đăng ký trong StreakBanner:", err);
    } finally {
      setInternalLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSubscriptions();
  }, [fetchSubscriptions]);

  const isSkeleton = isLoading !== undefined ? isLoading : internalLoading;

  const usages: SubscriptionUsageItem[] =
    activeSubscription?.subscriptionUsages || [];

  // Helper định dạng ngày
  const formatYMD = (d: Date): string => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  };

  // Helper render icon tính năng chuẩn giống bên profile
  const renderFeatureIcon = (nameOrCode: string, color: string) => {
    const s = (nameOrCode || "").toUpperCase();
    if (s.includes("VIDEO")) {
      return <Video className="w-4 h-4 shrink-0" style={{ color }} />;
    }
    if (s.includes("QUIZ")) {
      return <Sparkles className="w-4 h-4 shrink-0" style={{ color }} />;
    }
    if (
      s.includes("CHARACTER") ||
      s.includes("SHADOWING") ||
      s.includes("PRONUNCIATION") ||
      s.includes("TALK")
    ) {
      return <Mic className="w-4 h-4 shrink-0" style={{ color }} />;
    }
    return <Bot className="w-4 h-4 shrink-0" style={{ color }} />;
  };

  // Helper lấy màu sắc đặc trưng theo tính năng
  const getFeatureColor = (nameOrCode: string, index: number) => {
    const s = (nameOrCode || "").toUpperCase();
    if (s.includes("VIDEO")) return "#E8A33D";
    if (s.includes("QUIZ")) return "#2E90D9";
    if (s.includes("CHAT") || s.includes("AI")) return "#5B8267";
    if (
      s.includes("CHARACTER") ||
      s.includes("SHADOWING") ||
      s.includes("PRONUNCIATION") ||
      s.includes("TALK")
    ) {
      return "#8E44AD";
    }
    return BRAND_COLORS[index % BRAND_COLORS.length];
  };

  // Helper đơn vị (unit)
  const getFeatureUnit = (nameOrCode: string) => {
    const s = (nameOrCode || "").toUpperCase();
    if (s.includes("VIDEO")) return "video";
    if (
      s.includes("SHADOWING") ||
      s.includes("PRONUNCIATION") ||
      s.includes("TALK")
    )
      return "phút";
    if (s.includes("QUIZ")) return "bài";
    return "lượt";
  };

  // Nhóm các hạn mức usages theo ngày giống hệt logic ProfileSubscriptionTab
  const dayGroups = useMemo(() => {
    const now = new Date();
    const todayStart = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate()
    ).getTime();

    const daysOfWeek = [
      "Chủ nhật",
      "Thứ Hai",
      "Thứ Ba",
      "Thứ Tư",
      "Thứ Năm",
      "Thứ Sáu",
      "Thứ Bảy",
    ];

    // Nếu API có usages thực tế
    if (usages && usages.length > 0) {
      const featureMap = new Map<string, SubscriptionUsageItem[]>();
      usages.forEach((u) => {
        const featKey = (
          u.feature?.code ||
          u.feature?.name ||
          u.feature?.id ||
          "FEATURE"
        ).toUpperCase();
        const list = featureMap.get(featKey) || [];
        list.push(u);
        featureMap.set(featKey, list);
      });

      featureMap.forEach((items) => {
        items.sort((a, b) => {
          if (a.isExpired !== b.isExpired) {
            return a.isExpired ? 1 : -1;
          }
          const dateA = new Date(
            a.periodEnd || a.periodStart || a.updatedAt || a.createdAt || 0
          ).getTime();
          const dateB = new Date(
            b.periodEnd || b.periodStart || b.updatedAt || b.createdAt || 0
          ).getTime();
          if (dateA !== dateB) {
            return dateB - dateA;
          }
          if ((a.usedValue === 0) !== (b.usedValue === 0)) {
            return a.usedValue === 0 ? -1 : 1;
          }
          return 0;
        });
      });

      let maxDays = 1;
      featureMap.forEach((items) => {
        if (items.length > maxDays) maxDays = items.length;
      });

      const buckets: SubscriptionUsageItem[][] = Array.from(
        { length: maxDays },
        () => []
      );

      featureMap.forEach((items) => {
        items.forEach((item, idx) => {
          if (buckets[idx]) {
            buckets[idx].push(item);
          } else {
            buckets[buckets.length - 1].push(item);
          }
        });
      });

      const resultDays: Array<{
        dateKey: string;
        dateLabel: string;
        shortDateLabel: string;
        relativeLabel: string;
        dayOfWeekIndex: number;
        isToday: boolean;
        isYesterday: boolean;
        isPast: boolean;
        items: SubscriptionUsageItem[];
        totalUsed: number;
        totalMax: number;
      }> = [];

      const usedDateKeys = new Set<string>();

      buckets.forEach((bucketItems, bIdx) => {
        if (bucketItems.length === 0) return;

        let targetDate: Date;
        if (bIdx === 0 && maxDays > 1) {
          targetDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        } else {
          const firstItem = bucketItems[0];
          const rawDate =
            firstItem.periodStart || firstItem.createdAt || firstItem.periodEnd;
          let d = rawDate ? new Date(rawDate) : null;
          if (!d || isNaN(d.getTime())) {
            d = new Date(todayStart - bIdx * 86400000);
          } else {
            d = new Date(d.getFullYear(), d.getMonth(), d.getDate());
          }
          let key = formatYMD(d);
          if (key === formatYMD(now) || usedDateKeys.has(key)) {
            const prevDayTime = todayStart - Math.max(1, bIdx) * 86400000;
            d = new Date(prevDayTime);
          }
          targetDate = d;
        }

        const year = targetDate.getFullYear();
        const month = targetDate.getMonth() + 1;
        const day = targetDate.getDate();
        const dateKey = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
        usedDateKeys.add(dateKey);

        const dateTime = targetDate.getTime();
        const isToday = dateTime === todayStart;
        const isYesterday = dateTime === todayStart - 86400000;
        const isPast = dateTime < todayStart;

        const dayOfWeekIndex = targetDate.getDay();
        const dayName = daysOfWeek[dayOfWeekIndex];
        const formatted = `${String(day).padStart(2, "0")}/${String(month).padStart(2, "0")}/${year}`;
        const shortFormatted = `${String(day).padStart(2, "0")}/${String(month).padStart(2, "0")}`;
        const relativeLabel = isToday ? "Hôm nay" : isYesterday ? "Hôm qua" : "";

        resultDays.push({
          dateKey,
          dateLabel: `${dayName}, ${formatted}`,
          shortDateLabel: `${dayName}, ${shortFormatted}`,
          relativeLabel,
          dayOfWeekIndex,
          isToday,
          isYesterday,
          isPast,
          items: bucketItems,
          totalUsed: bucketItems.reduce((sum, i) => sum + (i.usedValue || 0), 0),
          totalMax: bucketItems.reduce((sum, i) => sum + (i.maxValue || 0), 0),
        });
      });

      resultDays.sort((a, b) => b.dateKey.localeCompare(a.dateKey));
      return resultDays;
    }

    // Dữ liệu mẫu hoàn chỉnh khi người dùng chưa có lượt ghi nhận
    const fallbackDays = [
      {
        offset: 0,
        label: "Hôm nay",
        items: [
          {
            id: "feat-video-today",
            feature: { id: "1", code: "VIDEO", name: "Video", isActive: true, createdAt: "", updatedAt: "" },
            usedValue: 0,
            maxValue: 5,
            isOverLimit: false,
            isExpired: false,
            isCanceled: false,
            periodStart: "",
            periodEnd: "",
            createdAt: "",
            updatedAt: "",
          },
          {
            id: "feat-quiz-today",
            feature: { id: "2", code: "QUIZ", name: "Quiz trắc nghiệm", isActive: true, createdAt: "", updatedAt: "" },
            usedValue: 0,
            maxValue: 5,
            isOverLimit: false,
            isExpired: false,
            isCanceled: false,
            periodStart: "",
            periodEnd: "",
            createdAt: "",
            updatedAt: "",
          },
          {
            id: "feat-chat-today",
            feature: { id: "3", code: "CHAT_AI", name: "Hỏi Trợ lý AI", isActive: true, createdAt: "", updatedAt: "" },
            usedValue: 12,
            maxValue: 100,
            isOverLimit: false,
            isExpired: false,
            isCanceled: false,
            periodStart: "",
            periodEnd: "",
            createdAt: "",
            updatedAt: "",
          },
          {
            id: "feat-shadowing-today",
            feature: { id: "4", code: "SHADOWING", name: "Phát âm & Shadowing", isActive: true, createdAt: "", updatedAt: "" },
            usedValue: 15,
            maxValue: 60,
            isOverLimit: false,
            isExpired: false,
            isCanceled: false,
            periodStart: "",
            periodEnd: "",
            createdAt: "",
            updatedAt: "",
          },
        ],
      },
      {
        offset: 1,
        label: "Hôm qua",
        items: [
          {
            id: "feat-video-yesterday",
            feature: { id: "1", code: "VIDEO", name: "Video", isActive: true, createdAt: "", updatedAt: "" },
            usedValue: 2,
            maxValue: 5,
            isOverLimit: false,
            isExpired: false,
            isCanceled: false,
            periodStart: "",
            periodEnd: "",
            createdAt: "",
            updatedAt: "",
          },
          {
            id: "feat-quiz-yesterday",
            feature: { id: "2", code: "QUIZ", name: "Quiz trắc nghiệm", isActive: true, createdAt: "", updatedAt: "" },
            usedValue: 3,
            maxValue: 5,
            isOverLimit: false,
            isExpired: false,
            isCanceled: false,
            periodStart: "",
            periodEnd: "",
            createdAt: "",
            updatedAt: "",
          },
          {
            id: "feat-chat-yesterday",
            feature: { id: "3", code: "CHAT_AI", name: "Hỏi Trợ lý AI", isActive: true, createdAt: "", updatedAt: "" },
            usedValue: 35,
            maxValue: 100,
            isOverLimit: false,
            isExpired: false,
            isCanceled: false,
            periodStart: "",
            periodEnd: "",
            createdAt: "",
            updatedAt: "",
          },
          {
            id: "feat-shadowing-yesterday",
            feature: { id: "4", code: "SHADOWING", name: "Phát âm & Shadowing", isActive: true, createdAt: "", updatedAt: "" },
            usedValue: 45,
            maxValue: 60,
            isOverLimit: false,
            isExpired: false,
            isCanceled: false,
            periodStart: "",
            periodEnd: "",
            createdAt: "",
            updatedAt: "",
          },
        ],
      },
      {
        offset: 2,
        label: "",
        items: [
          {
            id: "feat-video-d2",
            feature: { id: "1", code: "VIDEO", name: "Video", isActive: true, createdAt: "", updatedAt: "" },
            usedValue: 5,
            maxValue: 5,
            isOverLimit: true,
            isExpired: false,
            isCanceled: false,
            periodStart: "",
            periodEnd: "",
            createdAt: "",
            updatedAt: "",
          },
          {
            id: "feat-quiz-d2",
            feature: { id: "2", code: "QUIZ", name: "Quiz trắc nghiệm", isActive: true, createdAt: "", updatedAt: "" },
            usedValue: 5,
            maxValue: 5,
            isOverLimit: true,
            isExpired: false,
            isCanceled: false,
            periodStart: "",
            periodEnd: "",
            createdAt: "",
            updatedAt: "",
          },
          {
            id: "feat-chat-d2",
            feature: { id: "3", code: "CHAT_AI", name: "Hỏi Trợ lý AI", isActive: true, createdAt: "", updatedAt: "" },
            usedValue: 68,
            maxValue: 100,
            isOverLimit: false,
            isExpired: false,
            isCanceled: false,
            periodStart: "",
            periodEnd: "",
            createdAt: "",
            updatedAt: "",
          },
        ],
      },
    ];

    return fallbackDays.map((fb) => {
      const targetDate = new Date(todayStart - fb.offset * 86400000);
      const year = targetDate.getFullYear();
      const month = targetDate.getMonth() + 1;
      const day = targetDate.getDate();
      const dateKey = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      const dayOfWeekIndex = targetDate.getDay();
      const dayName = daysOfWeek[dayOfWeekIndex];
      const formatted = `${String(day).padStart(2, "0")}/${String(month).padStart(2, "0")}/${year}`;
      const shortFormatted = `${String(day).padStart(2, "0")}/${String(month).padStart(2, "0")}`;
      const isToday = fb.offset === 0;
      const isYesterday = fb.offset === 1;

      return {
        dateKey,
        dateLabel: `${dayName}, ${formatted}`,
        shortDateLabel: `${dayName}, ${shortFormatted}`,
        relativeLabel: isToday ? "Hôm nay" : isYesterday ? "Hôm qua" : "",
        dayOfWeekIndex,
        isToday,
        isYesterday,
        isPast: fb.offset > 0,
        items: fb.items as SubscriptionUsageItem[],
        totalUsed: fb.items.reduce((sum, i) => sum + (i.usedValue || 0), 0),
        totalMax: fb.items.reduce((sum, i) => sum + (i.maxValue || 0), 0),
      };
    });
  }, [usages]);

  // Xác định ngày đang chọn xem
  const effectiveSelectedDay = useMemo(() => {
    if (
      selectedDayKey !== "auto" &&
      selectedDayKey !== "all" &&
      dayGroups.some((g) => g.dateKey === selectedDayKey)
    ) {
      return selectedDayKey;
    }
    const todayGroup = dayGroups.find((g) => g.isToday);
    if (todayGroup) return todayGroup.dateKey;
    return dayGroups[0]?.dateKey || "";
  }, [selectedDayKey, dayGroups]);

  const currentDayGroup = useMemo(() => {
    return (
      dayGroups.find((g) => g.dateKey === effectiveSelectedDay) ||
      dayGroups[0] ||
      null
    );
  }, [effectiveSelectedDay, dayGroups]);

  // Gom các ngày: giữ tối đa 2 ngày gần nhất (Hôm nay, Hôm qua), các ngày cũ hơn gom vào dropdown
  const { primaryDays, olderDays } = useMemo(() => {
    return {
      primaryDays: dayGroups.slice(0, 2),
      olderDays: dayGroups.slice(2),
    };
  }, [dayGroups]);

  const selectedOlderGroup = useMemo(() => {
    if (olderDays.length === 0) return null;
    return olderDays.find((g) => g.dateKey === effectiveSelectedDay) || null;
  }, [olderDays, effectiveSelectedDay]);

  return (
    <div className="w-full h-full bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-4 sm:p-5 shadow-sm flex flex-col gap-3 transition-all">
      {/* 1. LỊCH SỬ CÁC NGÀY SỬ DỤNG AI (ĐỂ LÊN TRÊN CÙNG) */}
      {isSkeleton ? (
        <div className="flex items-center justify-between gap-2 animate-pulse">
          <div className="flex items-center gap-1.5">
            <div className="h-6.5 w-24 sm:w-28 bg-slate-200 dark:bg-slate-800 rounded-xl" />
            <div className="h-6.5 w-24 sm:w-28 bg-slate-100 dark:bg-slate-800/60 rounded-xl" />
            <div className="h-6.5 w-8 bg-slate-100 dark:bg-slate-800/60 rounded-xl" />
          </div>
          <div className="h-4 w-28 bg-slate-100 dark:bg-slate-800/60 rounded hidden sm:block ml-auto" />
        </div>
      ) : dayGroups.length > 0 ? (
        <div className="flex items-center justify-between gap-2 text-xs relative w-full">
          <div className="flex items-center gap-1 sm:gap-1.5">
            {primaryDays.map((group) => {
              const isSelected = effectiveSelectedDay === group.dateKey;
              return (
                <button
                  key={group.dateKey}
                  type="button"
                  onClick={() => {
                    setSelectedDayKey(group.dateKey);
                    setIsOlderDaysDropdownOpen(false);
                  }}
                  className={cn(
                    "px-2.5 py-1 rounded-xl text-[11px] whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5",
                    isSelected
                      ? "bg-[#5B8267] text-white shadow-xs font-semibold"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 font-medium"
                  )}
                >
                  <span
                    className={cn(
                      "w-1.5 h-1.5 rounded-full shrink-0",
                      isSelected
                        ? "bg-white"
                        : group.isToday
                          ? "bg-[#5B8267]"
                          : "bg-slate-400"
                    )}
                  />
                  <span>{group.shortDateLabel}</span>
                  {group.relativeLabel && (
                    <span
                      className={cn(
                        "text-[9.5px] px-1.5 py-0.5 rounded-md font-semibold",
                        isSelected
                          ? "bg-white/20 text-white"
                          : group.isToday
                            ? "bg-emerald-100 text-[#5B8267] dark:bg-emerald-950/80 dark:text-emerald-300"
                            : "bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300"
                      )}
                    >
                      {group.relativeLabel}
                    </span>
                  )}
                </button>
              );
            })}

            {/* Dropdown gom các ngày trước đó: Bỏ chữ, giữ icon, nằm ngang hàng */}
            {olderDays.length > 0 && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setIsOlderDaysDropdownOpen((prev) => !prev)}
                  className={cn(
                    "px-2 py-1 rounded-xl text-[11px] whitespace-nowrap transition-all cursor-pointer flex items-center gap-1 font-medium",
                    selectedOlderGroup
                      ? "bg-[#5B8267] text-white shadow-xs font-semibold"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                  )}
                  title={
                    selectedOlderGroup
                      ? selectedOlderGroup.shortDateLabel
                      : `Các ngày trước đó (${olderDays.length})`
                  }
                >
                  <Calendar
                    className={cn(
                      "w-3.5 h-3.5 shrink-0",
                      selectedOlderGroup ? "text-white" : "text-slate-400"
                    )}
                  />
                  {selectedOlderGroup && (
                    <span>{selectedOlderGroup.shortDateLabel}</span>
                  )}
                  <ChevronDown
                    className={cn(
                      "w-3 h-3 shrink-0 transition-transform duration-200",
                      isOlderDaysDropdownOpen && "rotate-180",
                      selectedOlderGroup ? "text-white" : "text-slate-400"
                    )}
                  />
                </button>

                {isOlderDaysDropdownOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setIsOlderDaysDropdownOpen(false)}
                    />
                    <div className="absolute left-0 mt-1.5 w-60 max-h-64 overflow-y-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl z-50 p-1.5 space-y-1">
                      <div className="px-2.5 py-1 text-[11px] font-semibold text-slate-400 dark:text-slate-500 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                        <span>Lịch sử các ngày trước</span>
                        <span>{olderDays.length} ngày</span>
                      </div>
                      <div className="pt-1 space-y-0.5">
                        {olderDays.map((group) => {
                          const isSelected = effectiveSelectedDay === group.dateKey;
                          return (
                            <button
                              key={group.dateKey}
                              type="button"
                              onClick={() => {
                                setSelectedDayKey(group.dateKey);
                                setIsOlderDaysDropdownOpen(false);
                              }}
                              className={cn(
                                "w-full text-left px-2.5 py-1.5 rounded-lg text-xs transition-colors flex items-center justify-between cursor-pointer",
                                isSelected
                                  ? "bg-[#5B8267]/10 text-[#5B8267] dark:bg-[#5B8267]/25 dark:text-emerald-300 font-semibold"
                                  : "text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                              )}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <span
                                  className={cn(
                                    "w-1.5 h-1.5 rounded-full shrink-0",
                                    isSelected
                                      ? "bg-[#5B8267]"
                                      : "bg-slate-300 dark:bg-slate-600"
                                  )}
                                />
                                <span className="truncate">
                                  {group.shortDateLabel}
                                </span>
                              </div>
                              <span className="text-[10px] text-slate-400 shrink-0 ml-2">
                                {group.totalUsed} lượt
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          {currentDayGroup && (
            <div className="flex items-center gap-1 text-[11px] text-slate-400 shrink-0 font-medium ml-auto whitespace-nowrap">
              <span>Đã dùng trong ngày:</span>
              <strong className="text-slate-700 dark:text-slate-200 font-bold">
                {currentDayGroup.totalUsed} lượt
              </strong>
            </div>
          )}
        </div>
      ) : null}

      {/* 2. CÁC TÍNH NĂNG AI USAGE (CHIA ĐỀU MỖI BÊN 2 TÍNH NĂNG VỚI ĐƯỜNG PHÂN CÁCH TINH TẾ) */}
      {isSkeleton ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 rounded-2xl border border-slate-100 dark:border-slate-800 w-full overflow-hidden flex-1">
          {[1, 2, 3, 4].map((key, i) => (
            <div
              key={key}
              className={cn(
                "flex items-center gap-3.5 p-3.5 sm:p-4 bg-white dark:bg-slate-900 animate-pulse h-full",
                i === 0 && "sm:border-r border-b border-slate-100 dark:border-slate-800",
                i === 1 && "border-b border-slate-100 dark:border-slate-800",
                i === 2 && "sm:border-r border-b sm:border-b-0 border-slate-100 dark:border-slate-800"
              )}
            >
              <div className="w-14 h-14 sm:w-15 sm:h-15 rounded-full bg-slate-200 dark:bg-slate-800 shrink-0" />
              <div className="min-w-0 flex-1 space-y-2">
                <div className="h-3.5 w-24 bg-slate-200 dark:bg-slate-800 rounded" />
                <div className="h-2.5 w-32 bg-slate-100 dark:bg-slate-800/60 rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : selectedDayKey === "all" ? (
        /* Xem tất cả các ngày */
        <div className="space-y-4 max-h-[300px] overflow-y-auto pr-1 scrollbar-thin">
          {dayGroups.map((group) => (
            <div
              key={group.dateKey}
              className="p-3.5 rounded-2xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 space-y-3"
            >
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <Calendar className="w-3.5 h-3.5 text-[#5B8267]" />
                  <span className="font-bold text-[#2D3436] dark:text-white">
                    {group.dateLabel}
                  </span>
                  {group.isToday && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-[#5B8267] dark:bg-emerald-950/80 dark:text-emerald-300">
                      Hôm nay
                    </span>
                  )}
                </div>
                <span className="text-[11px] text-slate-400">
                  Tổng dùng:{" "}
                  <strong className="text-slate-700 dark:text-slate-200 font-bold">
                    {group.totalUsed}
                  </strong>{" "}
                  lượt
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {group.items.map((item, idx) => {
                  const featName =
                    item.feature?.name || item.feature?.code || "Tính năng";
                  const color = getFeatureColor(featName, idx);
                  const unitText = getFeatureUnit(featName);
                  const maxVal = item.maxValue || 0;
                  const usedVal = item.usedValue || 0;
                  const remaining = Math.max(0, maxVal - usedVal);

                  return (
                    <div
                      key={item.id || `${group.dateKey}-${idx}`}
                      className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 text-xs shadow-2xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {renderFeatureIcon(featName, color)}
                        <span className="font-bold text-slate-800 dark:text-slate-100 truncate">
                          {featName}
                        </span>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="font-bold text-[#2D3436] dark:text-white">
                          {usedVal}/{maxVal > 0 ? maxVal : "∞"}
                        </span>
                        <span className="text-[10px] text-slate-400 block">
                          {maxVal > 0 ? `Còn ${remaining} ${unitText}` : "Không giới hạn"}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      ) : currentDayGroup ? (
        /* Xem một ngày được chọn (mặc định là Hôm nay) - 2x2 Grid có đường phân cách chia 4 ô đều nhau */
        <div className="grid grid-cols-1 sm:grid-cols-2 rounded-2xl border border-slate-100 dark:border-slate-800 w-full overflow-hidden flex-1">
          {currentDayGroup.items.slice(0, 4).map((item, idx) => {
            const featName =
              item.feature?.name || item.feature?.code || "Tính năng";
            const color = getFeatureColor(featName, idx);
            const unitText = getFeatureUnit(featName);
            const maxVal = item.maxValue || 0;
            const usedVal = item.usedValue || 0;
            const remaining = Math.max(0, maxVal - usedVal);
            const percentage =
              maxVal > 0
                ? Math.min(100, Math.round((usedVal / maxVal) * 100))
                : 0;

            const radius = 22;
            const circumference = 2 * Math.PI * radius;
            const strokeDashoffset =
              circumference - (percentage / 100) * circumference;

            const valueText = maxVal > 0 ? `${usedVal}/${maxVal}` : `${usedVal}`;
            const remainingText =
              maxVal > 0
                ? `Còn ${remaining} ${unitText}`
                : "Không giới hạn";

            return (
              <div
                key={item.id || `${currentDayGroup.dateKey}-${idx}`}
                className={cn(
                  "flex items-center gap-3.5 p-3.5 sm:p-4 bg-white dark:bg-slate-900 hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition-colors w-full min-w-0 h-full",
                  idx === 0 && "sm:border-r border-b border-slate-100 dark:border-slate-800",
                  idx === 1 && "border-b border-slate-100 dark:border-slate-800",
                  idx === 2 && "sm:border-r border-b sm:border-b-0 border-slate-100 dark:border-slate-800"
                )}
              >
                {/* Circle Graph */}
                <div className="relative w-14 h-14 sm:w-15 sm:h-15 shrink-0 flex items-center justify-center">
                  <svg
                    className="w-14 h-14 sm:w-15 sm:h-15 -rotate-90 transform"
                    viewBox="0 0 56 56"
                  >
                    <circle
                      cx="28"
                      cy="28"
                      r={radius}
                      fill="none"
                      className="stroke-slate-100 dark:stroke-slate-800"
                      strokeWidth="4"
                    />
                    <circle
                      cx="28"
                      cy="28"
                      r={radius}
                      fill="none"
                      stroke={color}
                      strokeWidth="4"
                      strokeDasharray={circumference}
                      strokeDashoffset={strokeDashoffset}
                      strokeLinecap="round"
                      className="transition-all duration-700 ease-out"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none select-none">
                    <span className="text-xs sm:text-[13px] font-black tracking-tight leading-none text-[#2d3436] dark:text-white">
                      {valueText}
                    </span>
                    <span className="text-[9px] font-semibold text-slate-400 leading-none mt-0.5">
                      {unitText}
                    </span>
                  </div>
                </div>

                {/* Quota Details */}
                <div className="min-w-0 flex-1 flex flex-col justify-center">
                  <div className="flex items-center gap-1.5">
                    {renderFeatureIcon(featName, color)}
                    <h4
                      className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 leading-snug truncate"
                      title={featName}
                    >
                      {featName}
                    </h4>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 mt-1 text-[11px]">
                    <span className="font-bold" style={{ color }}>
                      {percentage}% đã dùng
                    </span>
                    <span className="text-slate-400 font-medium text-[10px]">
                      · {remainingText}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="py-6 text-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
          Chưa có dữ liệu hạn mức ghi nhận cho ngày này.
        </div>
      )}
    </div>
  );
}