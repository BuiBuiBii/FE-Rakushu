"use client";

import React, { useMemo } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import {
  UserCheck,
  TrendingDown,
  UserPlus,
  ArrowRight,
  ShieldCheck,
  DollarSign,
} from "lucide-react";
import {
  MOCK_MONTHLY_REVENUE_TRENDS,
  MOCK_CUSTOMER_FUNNEL_METRICS,
} from "@/services/admin-analytics-data";
import { MonthlyRevenuePoint, CustomerFunnelMetrics } from "@/types/admin-analytics";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";

export interface ChurnRetentionCardProps {
  funnelMetrics?: CustomerFunnelMetrics;
  trendData?: MonthlyRevenuePoint[];
  isLoading?: boolean;
}

export function ChurnRetentionCard({
  funnelMetrics = MOCK_CUSTOMER_FUNNEL_METRICS,
  trendData = MOCK_MONTHLY_REVENUE_TRENDS,
  isLoading = false,
}: ChurnRetentionCardProps) {
  const chartConfig = {
    newSubscribers: {
      label: "Thuê bao mới (+)",
      color: "#5B8267", // Matcha green
    },
    churnCount: {
      label: "Rời bỏ / Hủy gói (-)",
      color: "#E11D48", // Rose / Coral
    },
  };

  const chartData = useMemo(() => {
    return trendData.slice(-8).map((t) => ({
      month: t.month,
      newSubscribers: t.newSubscribers,
      churnCount: t.churnCount,
      netGain: t.newSubscribers - t.churnCount,
    }));
  }, [trendData]);

  const formatVnd = (val: number) => {
    return new Intl.NumberFormat("vi-VN").format(val) + " ₫";
  };

  return (
    <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm flex flex-col justify-between h-full">
      {/* Header */}
      <div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
                Phễu chuyển đổi & Duy trì học viên
              </h2>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#5B8267]/10 text-[#5B8267] dark:text-emerald-400">
                <ShieldCheck className="w-3 h-3" />
                <span>Retention 94.6%</span>
              </span>
            </div>
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
              Phân tích tỷ lệ kích hoạt trả phí từ dùng thử và xu hướng học viên mới vs rời bỏ
            </p>
          </div>
        </div>

        {/* 3-Stage Visual Funnel Bar */}
        <div className="p-3.5 rounded-2xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/60 mb-5">
          <div className="text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-2.5 flex items-center justify-between">
            <span>Tiến trình phễu học viên (Conversion Funnel)</span>
            <span className="text-xs text-[#5B8267] font-semibold">
              Tỷ lệ chuyển đổi tổng: {funnelMetrics.trialToPaidRate}%
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
            {/* Stage 1: Free Learners */}
            <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-700/60 flex items-center justify-between">
              <div>
                <span className="text-[10px] text-slate-400 font-semibold block uppercase">1. Đăng ký tài khoản</span>
                <span className="text-sm font-bold text-slate-900 dark:text-white tabular-nums">
                  {funnelMetrics.totalRegisteredLearners.toLocaleString("vi-VN")}
                </span>
              </div>
              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                100%
              </span>
            </div>

            {/* Stage 2: Trial Learners */}
            <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-700/60 flex items-center justify-between">
              <div>
                <span className="text-[10px] text-slate-400 font-semibold block uppercase">2. Bắt đầu dùng thử</span>
                <span className="text-sm font-bold text-slate-900 dark:text-white tabular-nums">
                  {funnelMetrics.activeTrialLearners.toLocaleString("vi-VN")}
                </span>
              </div>
              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-blue-50 text-[#2E90D9] dark:bg-blue-950/40">
                {funnelMetrics.freeToTrialRate}%
              </span>
            </div>

            {/* Stage 3: Paid Subscribers */}
            <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-[#5B8267]/30 dark:border-emerald-800/40 flex items-center justify-between bg-emerald-50/20">
              <div>
                <span className="text-[10px] text-[#5B8267] font-semibold block uppercase">3. Trả phí gói học</span>
                <span className="text-sm font-bold text-[#5B8267] dark:text-emerald-400 tabular-nums">
                  {funnelMetrics.paidSubscribers.toLocaleString("vi-VN")}
                </span>
              </div>
              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-400">
                {funnelMetrics.trialToPaidRate}%
              </span>
            </div>
          </div>
        </div>

        {/* 3 Mini KPI Badges */}
        <div className="grid grid-cols-3 gap-2.5 mb-4 text-center">
          <div className="p-2.5 rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/30">
            <span className="text-[10px] text-emerald-800 dark:text-emerald-300 font-medium block">
              Tỷ lệ gia hạn (Renewal)
            </span>
            <span className="text-base font-black text-[#5B8267] dark:text-emerald-400 tabular-nums">
              {funnelMetrics.monthlyRenewalRate}%
            </span>
          </div>

          <div className="p-2.5 rounded-2xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900/30">
            <span className="text-[10px] text-amber-800 dark:text-amber-300 font-medium block">
              Tỷ lệ rời bỏ (Churn)
            </span>
            <span className="text-base font-black text-amber-600 dark:text-amber-400 tabular-nums">
              {funnelMetrics.monthlyChurnRate}%
            </span>
          </div>

          <div className="p-2.5 rounded-2xl bg-blue-50/50 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900/30">
            <span className="text-[10px] text-blue-800 dark:text-blue-300 font-medium block">
              ARPU bình quân
            </span>
            <span className="text-base font-black text-[#2E90D9] tabular-nums">
              {formatVnd(funnelMetrics.arpuVnd)}
            </span>
          </div>
        </div>
      </div>

      {/* Recharts Area Chart: New Subscribers vs Churn */}
      <div>
        <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-2 flex items-center justify-between">
          <span>Xu hướng Thuê bao mới vs Hủy gói (8 tháng gần nhất)</span>
          <div className="flex items-center gap-3 text-[10px]">
            <span className="flex items-center gap-1 font-medium text-slate-600 dark:text-slate-300">
              <span className="w-2 h-2 rounded-full bg-[#5B8267]" />
              Mới kích hoạt
            </span>
            <span className="flex items-center gap-1 font-medium text-slate-600 dark:text-slate-300">
              <span className="w-2 h-2 rounded-full bg-[#E11D48]" />
              Hủy gói
            </span>
          </div>
        </div>

        {isLoading ? (
          <div className="h-44 w-full bg-slate-100 dark:bg-slate-800 rounded-2xl animate-pulse" />
        ) : (
          <div className="h-44 w-full">
            <ChartContainer config={chartConfig} className="h-full w-full">
              <AreaChart
                data={chartData}
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="gradientNewSubscribers" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#5B8267" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#5B8267" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="gradientChurn" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#E11D48" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#E11D48" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#e2e8f0"
                  opacity={0.5}
                />
                <XAxis
                  dataKey="month"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={6}
                  fontSize={11}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  fontSize={11}
                  width={30}
                />
                <ChartTooltip
                  content={
                    <ChartTooltipContent
                      labelFormatter={(label) => `Tháng ${label}`}
                      valueFormatter={(val, item) => `${val} học viên`}
                    />
                  }
                />
                <Area
                  type="monotone"
                  dataKey="newSubscribers"
                  stroke="#5B8267"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#gradientNewSubscribers)"
                />
                <Area
                  type="monotone"
                  dataKey="churnCount"
                  stroke="#E11D48"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#gradientChurn)"
                />
              </AreaChart>
            </ChartContainer>
          </div>
        )}
      </div>

      <div className="pt-3 mt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-400 flex items-center justify-between">
        <span>Tỷ lệ rời bỏ 2.1% thấp hơn chuẩn ngành EdTech (4.5% - 6.0%)</span>
        <span className="font-semibold text-[#5B8267]">Sức khỏe danh mục: Rất tốt</span>
      </div>
    </div>
  );
}
