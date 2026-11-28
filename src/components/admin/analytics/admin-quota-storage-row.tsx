"use client";

import React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  HardDrive,
  Cpu,
  Video,
  Bot,
  HelpCircle,
  Mic,
  ArrowRight,
  ShieldAlert,
  FileAudio,
  Image as ImageIcon,
  CheckCircle2,
} from "lucide-react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
} from "recharts";
import {
  SubscriptionQuotaAnalyticsDto,
  ContentAndStorageAnalyticsDto,
} from "@/types/admin-dashboard";
import { cn } from "@/lib/utils";

interface AdminQuotaStorageRowProps {
  quota?: SubscriptionQuotaAnalyticsDto;
  contentStorage?: ContentAndStorageAnalyticsDto;
  isLoading?: boolean;
}

export function AdminQuotaStorageRow({
  quota,
  contentStorage,
  isLoading = false,
}: AdminQuotaStorageRowProps) {
  // Feature icon mapping
  const getFeatureIcon = (code: string) => {
    switch (code.toUpperCase()) {
      case "VIDEO":
        return <Video className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />;
      case "CHAT":
        return <Bot className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />;
      case "QUIZ":
        return <HelpCircle className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />;
      case "CHARACTER":
      case "SHADOWING":
        return <Mic className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />;
      default:
        return <Cpu className="w-3.5 h-3.5 text-[#5B8267]" />;
    }
  };

  const getProgressColor = (percent: number) => {
    if (percent >= 70) return "bg-rose-500";
    if (percent >= 55) return "bg-amber-500";
    return "bg-[#5B8267]";
  };

  // Donut chart colors for storage breakdown
  const STORAGE_COLORS = ["#5B8267", "#2E90D9", "#8B5CF6"];

  const storageChartData = (contentStorage?.storageBreakdown || []).map((item) => ({
    name: item.type,
    value: item.sizeGb,
    percentage: item.percentage,
  }));

  const top1Video = contentStorage?.topLargestVideos?.[0];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
      {/* CỘT TRÁI (6 CỘT): PHẦN 3: SỨC ÉP HẠN MỨC GÓI CƯỚC AI */}
      <div className="lg:col-span-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between mb-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                  Phần 3: Sức ép Hạn mức Gói cước AI
                </h3>
              </div>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                Kiểm soát tỷ lệ sử dụng quota từ bảng subscription_usages
              </p>
            </div>
            <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400 flex items-center justify-center shrink-0">
              <ShieldAlert className="w-4 h-4" />
            </div>
          </div>

          {/* Overlimit Alert Box */}
          <div className="p-3 rounded-2xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-900/60 mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
              <span className="text-xs font-bold text-rose-800 dark:text-rose-200">
                ⚠ Cảnh báo: {quota?.overLimitUsersCount || 0} học viên đã chạm trần Quota
              </span>
            </div>
            <span className="text-[10px] font-semibold text-rose-600 dark:text-rose-400 bg-white dark:bg-slate-900 px-2 py-0.5 rounded-full border border-rose-200 dark:border-rose-800">
              Cần nâng cấp
            </span>
          </div>

          {/* 4 Feature Progress Bars */}
          <div className="space-y-3 my-2">
            {isLoading ? (
              [1, 2, 3, 4].map((i) => (
                <div key={i} className="h-10 bg-slate-50 dark:bg-slate-800/40 rounded-xl animate-pulse" />
              ))
            ) : quota?.featureQuotas?.length ? (
              quota.featureQuotas.map((feat) => {
                const isAlarm = feat.avgPercent >= 70;
                return (
                  <div key={feat.code} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        {getFeatureIcon(feat.code)}
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {feat.name}
                        </span>
                        {isAlarm && (
                          <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-rose-100 text-rose-700 dark:bg-rose-900/60 dark:text-rose-300">
                            Báo động
                          </span>
                        )}
                      </div>
                      <span className={cn(
                        "font-bold tabular-nums",
                        isAlarm ? "text-rose-600 dark:text-rose-400" : "text-slate-900 dark:text-white"
                      )}>
                        {feat.avgPercent.toFixed(1)}%
                      </span>
                    </div>

                    <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={cn(
                          "h-full rounded-full transition-all duration-500",
                          getProgressColor(feat.avgPercent)
                        )}
                        style={{ width: `${Math.min(100, Math.max(0, feat.avgPercent))}%` }}
                      />
                    </div>
                  </div>
                );
              })
            ) : null}
          </div>
        </div>

        {/* BOTTOM ACTION LINK */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs mt-3">
          <span className="text-slate-400">{quota?.activePaidCount || 0} gói cước active</span>
          <Link
            href="/admin/subscriptions"
            className="inline-flex items-center gap-1.5 font-semibold text-amber-600 dark:text-amber-400 hover:underline"
          >
            <span>👉 Điều chỉnh hạn mức tính năng</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* CỘT PHẢI (6 CỘT): PHẦN 4: QUY MÔ HỌC LIỆU & DUNG LƯỢNG CLOUD */}
      <div className="lg:col-span-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between mb-2">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#5B8267]" />
                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                  Phần 4: Quy mô Học liệu & Dung lượng Cloud
                </h3>
              </div>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                Dung lượng S3 (48.6 GB) và hiệu suất bóc tách bồi đắp video
              </p>
            </div>
            <div className="w-8 h-8 rounded-xl bg-[#5B8267]/10 text-[#5B8267] dark:text-emerald-400 flex items-center justify-center shrink-0">
              <HardDrive className="w-4 h-4" />
            </div>
          </div>

          {/* Donut Chart Storage + Submetrics */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center my-2">
            {/* Donut Chart (5 cols) */}
            <div className="sm:col-span-5 h-[140px] flex items-center justify-center">
              {isLoading ? (
                <div className="w-28 h-28 rounded-full border-6 border-slate-100 dark:border-slate-800 animate-pulse" />
              ) : storageChartData.length === 0 ? (
                <div className="text-xs text-slate-400">Chưa có dữ liệu file.</div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={storageChartData}
                      cx="50%"
                      cy="50%"
                      innerRadius={36}
                      outerRadius={56}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {storageChartData.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={STORAGE_COLORS[index % STORAGE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          const d = payload[0].payload;
                          return (
                            <div className="bg-slate-900 text-white p-2 rounded-xl text-xs shadow-lg">
                              <span className="font-semibold">{d.name}</span>: {d.value} GB ({d.percentage.toFixed(1)}%)
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>

            {/* Storage breakdown legend (7 cols) */}
            <div className="sm:col-span-7 space-y-1.5 text-xs">
              {storageChartData.map((item, idx) => (
                <div key={item.name} className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: STORAGE_COLORS[idx % STORAGE_COLORS.length] }}
                    />
                    <span className="text-slate-600 dark:text-slate-400 truncate max-w-[120px]">
                      {item.name}
                    </span>
                  </div>
                  <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                    {item.value} GB ({item.percentage.toFixed(1)}%)
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Submetrics: Source mix, AI Pipeline, Top 1 video */}
          <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Nguồn video:</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                Hệ thống {contentStorage?.sourceMix?.curatedPercent || 0}% · Học viên {contentStorage?.sourceMix?.learnerPercent || 0}%
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-slate-500">Pipeline AI bóc tách:</span>
              <span className="font-bold text-[#5B8267] dark:text-emerald-400">
                {contentStorage?.aiPipeline?.successRatePercent || 0}% thành công (TB {contentStorage?.aiPipeline?.avgProcessingSeconds || 0}s/video)
              </span>
            </div>

            {top1Video && (
              <div className="flex items-center justify-between text-[11px] pt-1">
                <span className="text-slate-400">Top 1 nặng nhất:</span>
                <span className="font-semibold text-slate-700 dark:text-slate-300 truncate max-w-[200px]" title={top1Video.title}>
                  {top1Video.title} ({top1Video.sizeMb} MB)
                </span>
              </div>
            )}
          </div>
        </div>

        {/* BOTTOM ACTION LINK */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs mt-3">
          <span className="text-slate-400">{contentStorage?.totalVideosCount || 0} video khả dụng</span>
          <Link
            href="/admin/materials"
            className="inline-flex items-center gap-1.5 font-semibold text-[#5B8267] dark:text-emerald-400 hover:underline"
          >
            <span>👉 Quản lý kho học liệu chi tiết</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
