"use client";

import React from "react";
import {
  Receipt,
  Users,
  CreditCard,
  HardDrive,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  Video,
} from "lucide-react";
import {
  RevenueCurrencyDto,
  UserDemographicsDto,
  SubscriptionQuotaAnalyticsDto,
  ContentAndStorageAnalyticsDto,
} from "@/types/admin-dashboard";
import { cn } from "@/lib/utils";

interface AdminTopStatCardsProps {
  revenueVnd?: RevenueCurrencyDto;
  users?: UserDemographicsDto;
  quota?: SubscriptionQuotaAnalyticsDto;
  contentStorage?: ContentAndStorageAnalyticsDto;
  isLoading?: boolean;
}

export function AdminTopStatCards({
  revenueVnd,
  users,
  quota,
  contentStorage,
  isLoading = false,
}: AdminTopStatCardsProps) {
  const formatVnd = (val?: number) => {
    if (val === undefined || val === null) return "0 ₫";
    return new Intl.NumberFormat("vi-VN").format(val) + " ₫";
  };

  const renderGrowthBadge = (percent?: number) => {
    const p = percent ?? 0;
    const isPositive = p >= 0;
    const formatted = `${isPositive ? "+" : ""}${p.toFixed(1)}%`;

    return (
      <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[11px] font-bold bg-white/20 text-white backdrop-blur-sm">
        {isPositive ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
        <span>{formatted}</span>
      </span>
    );
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
      {/* THẺ 1: Doanh thu VNĐ (Hero Matcha Green) */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#5B8267] via-[#4d7258] to-[#3a5843] p-5 sm:p-6 text-white shadow-lg shadow-[#5B8267]/20 flex flex-col justify-between min-h-[160px] transition-transform hover:-translate-y-0.5">
        <div className="flex items-center justify-between">
          <span className="text-xs sm:text-sm font-medium text-white/80">
            Doanh thu VNĐ
          </span>
          <div className="w-10 h-10 rounded-2xl bg-white/20 backdrop-blur-sm text-white flex items-center justify-center shadow-xs">
            <Receipt className="w-5 h-5" />
          </div>
        </div>

        <div className="my-2">
          {isLoading ? (
            <div className="h-9 w-36 bg-white/20 rounded-xl animate-pulse" />
          ) : (
            <div className="flex items-baseline gap-2.5 flex-wrap">
              <span className="text-2xl sm:text-3xl font-black tracking-tight tabular-nums">
                {formatVnd(revenueVnd?.totalAmount)}
              </span>
              {renderGrowthBadge(revenueVnd?.growthPercent)}
            </div>
          )}
        </div>

        <div className="text-[11px] text-white/70">
          (+{revenueVnd?.growthPercent ?? 0}% so với tháng trước)
        </div>
      </div>

      {/* THẺ 2: Tổng Người dùng */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm flex flex-col justify-between min-h-[160px] transition-transform hover:-translate-y-0.5">
        <div className="flex items-center justify-between">
          <span className="text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400">
            Tổng Người dùng
          </span>
          <div className="w-10 h-10 rounded-2xl bg-blue-50 text-[#2E90D9] dark:bg-blue-950/40 dark:text-blue-400 flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="my-2">
          {isLoading ? (
            <div className="h-9 w-28 bg-slate-100 dark:bg-slate-800 rounded-xl animate-pulse" />
          ) : (
            <div className="flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight tabular-nums">
                {users?.totalCount?.toLocaleString("vi-VN") || 0}
              </span>
              <span className="text-xs font-semibold text-slate-400 dark:text-slate-500">
                tài khoản
              </span>
            </div>
          )}
        </div>

        <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
          <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-400">
            +{users?.newInPeriod || 0} mới
          </span>
          <span>trong 30 ngày qua</span>
        </div>
      </div>

      {/* THẺ 3: Gói Active */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm flex flex-col justify-between min-h-[160px] transition-transform hover:-translate-y-0.5">
        <div className="flex items-center justify-between">
          <span className="text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400">
            Gói cước Active
          </span>
          <div className="w-10 h-10 rounded-2xl bg-purple-50 text-purple-600 dark:bg-purple-950/40 dark:text-purple-400 flex items-center justify-center">
            <CreditCard className="w-5 h-5" />
          </div>
        </div>

        <div className="my-2">
          {isLoading ? (
            <div className="h-9 w-28 bg-slate-100 dark:bg-slate-800 rounded-xl animate-pulse" />
          ) : (
            <div className="flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight tabular-nums">
                {quota?.activePaidCount?.toLocaleString("vi-VN") || 0}
              </span>
              <span className="text-xs font-semibold text-slate-400 dark:text-slate-500">
                gói trả phí
              </span>
            </div>
          )}
        </div>

        <div className="text-[11px] text-amber-600 dark:text-amber-400 font-medium flex items-center gap-1">
          <Clock className="w-3.5 h-3.5" />
          <span>({quota?.expiringIn7DaysCount || 0} gói sắp hết hạn 7 ngày tới)</span>
        </div>
      </div>

      {/* THẺ 4: Tổng Dung lượng Lưu trữ */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm flex flex-col justify-between min-h-[160px] transition-transform hover:-translate-y-0.5">
        <div className="flex items-center justify-between">
          <span className="text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400">
            Tổng Dung lượng Lưu trữ
          </span>
          <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-[#5B8267] dark:bg-emerald-950/40 dark:text-emerald-400 flex items-center justify-center">
            <HardDrive className="w-5 h-5" />
          </div>
        </div>

        <div className="my-2">
          {isLoading ? (
            <div className="h-9 w-28 bg-slate-100 dark:bg-slate-800 rounded-xl animate-pulse" />
          ) : (
            <div className="flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight tabular-nums">
                {contentStorage?.totalStorageGigabytes || 0} GB
              </span>
              <span className="text-xs font-semibold text-slate-400 dark:text-slate-500">
                trên Amazon S3
              </span>
            </div>
          )}
        </div>

        <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
          <Video className="w-3.5 h-3.5 text-slate-400" />
          <span>({contentStorage?.totalVideosCount || 0} video · {contentStorage?.totalDurationHours || 0} giờ học)</span>
        </div>
      </div>
    </div>
  );
}
