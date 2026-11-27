"use client";

import React from "react";
import Link from "next/link";
import {
  Zap,
  AlertTriangle,
  Clock,
  CheckCircle2,
  Video,
  Bot,
  HelpCircle,
  Mic,
  ShieldAlert,
  CreditCard,
  ExternalLink,
} from "lucide-react";
import { SubscriptionQuotaAnalyticsDto } from "@/types/admin-dashboard";
import { cn } from "@/lib/utils";

interface AdminQuotaSectionProps {
  quota?: SubscriptionQuotaAnalyticsDto;
  isLoading?: boolean;
}

export function AdminQuotaSection({
  quota,
  isLoading = false,
}: AdminQuotaSectionProps) {
  const getFeatureIcon = (code: string) => {
    switch (code.toUpperCase()) {
      case "VIDEO":
        return <Video className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />;
      case "CHAT":
        return <Bot className="w-4 h-4 text-purple-600 dark:text-purple-400" />;
      case "QUIZ":
        return <HelpCircle className="w-4 h-4 text-blue-600 dark:text-blue-400" />;
      case "CHARACTER":
      case "SHADOWING":
        return <Mic className="w-4 h-4 text-amber-600 dark:text-amber-400" />;
      default:
        return <Zap className="w-4 h-4 text-[#5B8267]" />;
    }
  };

  const getProgressColor = (percent: number) => {
    if (percent >= 70) return "bg-rose-500";
    if (percent >= 55) return "bg-amber-500";
    return "bg-[#5B8267]";
  };

  return (
    <div className="space-y-4">
      {/* SECTION HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-1 border-b border-slate-100 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-amber-500" />
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight">
              Khối 3: Sức ép Hạn mức Gói cước AI & Quota
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Giám sát mức độ tiêu thụ thực tế từ bảng subscription.subscription_usages và cảnh báo nguy cơ quá tải server
          </p>
        </div>

        <Link
          href="/admin/subscriptions"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-600 dark:text-amber-400 hover:underline shrink-0"
        >
          <span>Quản lý Gói & Bảng giá</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* 3 TOP STATUS CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Card 1: Active Paid Subscriptions */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-4 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-medium text-slate-400 dark:text-slate-500 block">
              Gói trả phí đang chạy
            </span>
            <div className="text-2xl font-black text-slate-900 dark:text-white tabular-nums mt-0.5">
              {isLoading ? (
                <div className="h-7 w-16 bg-slate-100 dark:bg-slate-800 rounded animate-pulse" />
              ) : (
                quota?.activePaidCount?.toLocaleString("vi-VN") || "0"
              )}
            </div>
            <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">
              Trạng thái Active
            </span>
          </div>
          <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-[#5B8267] dark:bg-emerald-950/40 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <CreditCard className="w-5 h-5" />
          </div>
        </div>

        {/* Card 2: Expiring in 7 Days */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-4 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-medium text-slate-400 dark:text-slate-500 block">
              Sắp hết hạn (7 ngày tới)
            </span>
            <div className="text-2xl font-black text-amber-600 dark:text-amber-400 tabular-nums mt-0.5">
              {isLoading ? (
                <div className="h-7 w-16 bg-slate-100 dark:bg-slate-800 rounded animate-pulse" />
              ) : (
                quota?.expiringIn7DaysCount?.toLocaleString("vi-VN") || "0"
              )}
            </div>
            <span className="text-[11px] text-slate-400">Cần gửi email nhắc gia hạn</span>
          </div>
          <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400 flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        {/* Card 3: Over Limit Alert */}
        <div className="rounded-2xl bg-rose-50/80 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 p-4 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-medium text-rose-700 dark:text-rose-300 block">
              Học viên chạm trần Quota
            </span>
            <div className="text-2xl font-black text-rose-600 dark:text-rose-400 tabular-nums mt-0.5">
              {isLoading ? (
                <div className="h-7 w-16 bg-rose-200/50 dark:bg-rose-900/50 rounded animate-pulse" />
              ) : (
                quota?.overLimitUsersCount?.toLocaleString("vi-VN") || "0"
              )}
            </div>
            <span className="text-[11px] text-rose-600 dark:text-rose-400 font-semibold">
              Đã dùng cạn hạn mức gói
            </span>
          </div>
          <div className="w-10 h-10 rounded-2xl bg-rose-100 dark:bg-rose-900/50 text-rose-600 dark:text-rose-300 flex items-center justify-center shrink-0">
            <ShieldAlert className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* 4 FEATURE PROGRESS BARS */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              Tỷ lệ Tiêu thụ Hạn mức Tính năng (% Quota Utilization)
            </h3>
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
              Đo lường mức độ sử dụng trung bình của toàn bộ học viên có trả phí
            </p>
          </div>
          <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
            <span>Thời gian thực</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {isLoading ? (
            [1, 2, 3, 4].map((i) => (
              <div key={i} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 animate-pulse h-24" />
            ))
          ) : quota?.featureQuotas?.length ? (
            quota.featureQuotas.map((feat) => {
              const isAlarm = feat.avgPercent >= 70;
              return (
                <div
                  key={feat.code}
                  className={cn(
                    "p-4 rounded-2xl border transition-all",
                    isAlarm
                      ? "bg-rose-50/40 dark:bg-rose-950/20 border-rose-200 dark:border-rose-900/50"
                      : "bg-slate-50/70 dark:bg-slate-800/40 border-slate-100 dark:border-slate-800/60"
                  )}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-white dark:bg-slate-900 shadow-2xs flex items-center justify-center shrink-0">
                        {getFeatureIcon(feat.code)}
                      </div>
                      <span className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white">
                        {feat.name}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {isAlarm && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-700 dark:bg-rose-900/60 dark:text-rose-300 animate-pulse">
                          Báo động
                        </span>
                      )}
                      <span className={cn(
                        "text-sm font-black tabular-nums",
                        isAlarm ? "text-rose-600 dark:text-rose-400" : "text-slate-900 dark:text-white"
                      )}>
                        {feat.avgPercent.toFixed(1)}%
                      </span>
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div className="w-full h-2.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden mb-2">
                    <div
                      className={cn(
                        "h-full rounded-full transition-all duration-500",
                        getProgressColor(feat.avgPercent)
                      )}
                      style={{ width: `${Math.min(100, Math.max(0, feat.avgPercent))}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                    <span>Mã tính năng: <code className="font-mono">{feat.code}</code></span>
                    <span className={cn(feat.overLimitCount > 0 ? "text-rose-600 dark:text-rose-400 font-bold" : "")}>
                      {feat.overLimitCount > 0 ? `${feat.overLimitCount} học viên đã hết hạn mức` : "Tất cả trong hạn mức"}
                    </span>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="col-span-2 text-xs text-slate-400 py-6 text-center">
              Chưa có dữ liệu hạn mức gói cước.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
