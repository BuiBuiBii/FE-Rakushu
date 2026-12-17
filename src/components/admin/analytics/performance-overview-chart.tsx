"use client";

import React, { useState, useMemo } from "react";
import {
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
} from "recharts";
import { TrendingUp, Layers, BarChart3, LineChart as LineChartIcon } from "lucide-react";
import {
  MOCK_PERFORMANCE_OVERVIEW_COLUMNS,
  PerformanceBarData,
} from "@/services/admin-analytics-data";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";

export interface PerformanceOverviewChartProps {
  monthlyData?: PerformanceBarData[];
  isLoading?: boolean;
  revenueOnly?: boolean;
}

type ViewMode = "both" | "revenue" | "sales";

export function PerformanceOverviewChart({
  monthlyData,
  isLoading = false,
  revenueOnly = false,
}: PerformanceOverviewChartProps) {
  const data = (monthlyData && monthlyData.length > 0)
    ? monthlyData
    : MOCK_PERFORMANCE_OVERVIEW_COLUMNS;

  const [viewMode, setViewMode] = useState<ViewMode>(revenueOnly ? "revenue" : "both");

  // Chart configuration for CSS variables and tooltips
  const chartConfig = {
      revenue: {
      label: "Doanh thu (VND)",
      color: "var(--revenue-bar-color)", // Synced light (#5B8267) / dark (#6b9678)
    },
    sales: {
      label: "Lượt đăng ký (đơn)",
      color: "#2E90D9", // Sky blue accent
    },
  };

  // Process data with numeric revenue for Recharts
  const chartData = useMemo(() => {
    return data.map((d) => {
      const revenueVnd =
        d.revenueVnd ?? (d.revenueValue ? d.revenueValue * 1000 : 0);
      return {
        month: d.month,
        revenue: revenueVnd,
        sales: d.salesVolume,
        revenueText: d.revenueText,
        isHighlight: d.isHighlight,
      };
    });
  }, [data]);

  // Aggregate insights
  const insights = useMemo(() => {
    if (chartData.length === 0) return { totalRevenue: 0, peakMonth: "—", totalSales: 0 };
    const totalRevenue = chartData.reduce((acc, c) => acc + c.revenue, 0);
    const totalSales = chartData.reduce((acc, c) => acc + c.sales, 0);
    const sorted = [...chartData].sort((a, b) => b.revenue - a.revenue);
    const peak = sorted[0];

    const formatVndShort = (val: number) => {
      if (val >= 1_000_000_000) return `${(val / 1_000_000_000).toFixed(2)} tỷ ₫`;
      if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(1)}M ₫`;
      if (val >= 1_000) return `${(val / 1_000).toFixed(0)}k ₫`;
      return `${val} ₫`;
    };

    const formatVndExact = (val: number) =>
      `${new Intl.NumberFormat("vi-VN").format(Math.round(val))} ₫`;

    return {
      totalRevenueText: formatVndExact(totalRevenue),
      avgMonthlyRevenueText: formatVndShort(Math.round(totalRevenue / chartData.length)),
      peakMonth: `${peak.month} (${formatVndShort(peak.revenue)})`,
      totalSalesText: `${totalSales.toLocaleString("vi-VN")} đơn`,
    };
  }, [chartData]);

  // Format Y-axis for revenue
  const formatYAxisRevenue = (value: number) => {
    if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(0)}M`;
    if (value >= 1_000) return `${(value / 1_000).toFixed(0)}k`;
    return `${value}`;
  };

  return (
    <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm flex flex-col justify-between h-full">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
              Hiệu suất tăng trưởng & Doanh thu
            </h2>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#5B8267]/10 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#b5dec0] border border-transparent dark:border-[#7da78c]/45">
              <TrendingUp className="w-3 h-3" />
              <span>Realtime</span>
            </span>
          </div>
          <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
             {revenueOnly
               ? "Theo dõi doanh thu theo các tháng"
               : "Phân tích đa trục: Doanh thu (VND) và Số lượng đơn kích hoạt gói qua các tháng"}
          </p>
        </div>

        {/* View Mode Toggle */}
         {!revenueOnly && <div className="flex items-center gap-1 bg-slate-100/80 dark:bg-slate-800/60 p-1 rounded-2xl border border-slate-200/60 dark:border-slate-700/60 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setViewMode("both")}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-semibold transition-all ${
              viewMode === "both"
                ? "bg-white dark:bg-[#24322b] text-[#5B8267] dark:text-[#c7dccd] shadow-xs"
                : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Kết hợp</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode("revenue")}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-semibold transition-all ${
              viewMode === "revenue"
                ? "bg-white dark:bg-[#24322b] text-[#5B8267] dark:text-[#c7dccd] shadow-xs"
                : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Doanh thu</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode("sales")}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-semibold transition-all ${
              viewMode === "sales"
                ? "bg-white dark:bg-slate-900 text-[#2E90D9] shadow-xs"
                : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            <LineChartIcon className="w-3.5 h-3.5" />
            <span>Số đơn</span>
          </button>
         </div>}
      </div>

      {/* Mini Insight Highlights */}
      <div className={`grid grid-cols-2 ${revenueOnly ? "sm:grid-cols-3" : "sm:grid-cols-4"} gap-2.5 mb-5 p-3 rounded-2xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/60`}>
        <div>
          <span className="text-[10px] text-slate-400 dark:text-slate-500 uppercase tracking-wider font-semibold block">
            Tổng chu kỳ
          </span>
          <span className="text-sm font-black text-slate-900 dark:text-white tabular-nums">
            {insights.totalRevenueText}
          </span>
        </div>
        <div>
          <span className="text-[10px] text-slate-400 dark:text-slate-500 uppercase tracking-wider font-semibold block">
            Trung bình / tháng
          </span>
          <span className="text-sm font-black text-[#5B8267] dark:text-[#b5dec0] tabular-nums">
            {insights.avgMonthlyRevenueText}
          </span>
        </div>
        <div>
          <span className="text-[10px] text-slate-400 dark:text-slate-500 uppercase tracking-wider font-semibold block">
            Tháng cao điểm
          </span>
          <span className="text-sm font-bold text-slate-800 dark:text-slate-200">
            {insights.peakMonth}
          </span>
        </div>
        {!revenueOnly && <div>
          <span className="text-[10px] text-slate-400 dark:text-slate-500 uppercase tracking-wider font-semibold block">
            Tổng đơn hàng
          </span>
          <span className="text-sm font-black text-[#2E90D9] tabular-nums">
            {insights.totalSalesText}
          </span>
        </div>}
      </div>

      {/* Recharts Canvas */}
      {isLoading ? (
        <div className="h-64 w-full flex items-center justify-center">
          <div className="space-y-3 w-full animate-pulse">
            <div className="h-4 bg-slate-100 dark:bg-slate-800 rounded w-1/3" />
            <div className="h-48 bg-slate-100 dark:bg-slate-800 rounded-2xl w-full" />
          </div>
        </div>
      ) : chartData.length === 0 ? (
        <div className="h-64 w-full flex flex-col items-center justify-center text-center p-6 border-2 border-dashed border-slate-100 dark:border-slate-800 rounded-2xl">
          <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
            Chưa có dữ liệu thống kê doanh số.
          </p>
          <p className="text-xs text-slate-400 mt-1">
            Dữ liệu sẽ tự động xuất hiện khi có giao dịch thanh toán VNPay đầu tiên.
          </p>
        </div>
      ) : (
        <div className="w-full h-64">
          <ChartContainer
            config={chartConfig}
            className="h-full w-full [--revenue-bar-color:#5B8267] dark:[--revenue-bar-color:#6b9678]"
          >
            <ComposedChart
              data={chartData}
              margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#e2e8f0"
                opacity={0.6}
              />
              <XAxis
                dataKey="month"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                fontSize={12}
                fontWeight={500}
              />
              {/* Left Y-Axis for Revenue */}
              {(viewMode === "both" || viewMode === "revenue") && (
                <YAxis
                  yAxisId="revenue"
                  orientation="left"
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={formatYAxisRevenue}
                  fontSize={11}
                  width={40}
                />
              )}
              {/* Right Y-Axis for Subscriptions count */}
              {(viewMode === "both" || viewMode === "sales") && (
                <YAxis
                  yAxisId="sales"
                  orientation="right"
                  tickLine={false}
                  axisLine={false}
                  fontSize={11}
                  width={30}
                />
              )}
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    labelFormatter={(label) => `Tháng ${label}`}
                    valueFormatter={(val, item) => {
                      if (item.dataKey === "revenue") {
                        return new Intl.NumberFormat("vi-VN").format(Number(val)) + " ₫";
                      }
                      return `${val} đơn`;
                    }}
                  />
                }
              />
              {/* Bar for Revenue */}
              {(viewMode === "both" || viewMode === "revenue") && (
                <Bar
                  yAxisId="revenue"
                  dataKey="revenue"
                  fill="var(--color-revenue)"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={42}
                  animationDuration={700}
                />
              )}
              {/* Line for Sales count */}
              {(viewMode === "both" || viewMode === "sales") && (
                <Line
                  yAxisId="sales"
                  type="monotone"
                  dataKey="sales"
                  stroke="var(--color-sales)"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: "var(--color-sales)", strokeWidth: 2, stroke: "#fff" }}
                  activeDot={{ r: 6, fill: "var(--color-sales)", strokeWidth: 2, stroke: "#fff" }}
                  animationDuration={800}
                />
              )}
            </ComposedChart>
          </ChartContainer>
        </div>
      )}

      {/* Footer Legend */}
      <div className="flex items-center justify-between pt-4 mt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-400">
        <div className="flex items-center gap-4">
          {(viewMode === "both" || viewMode === "revenue") && (
            <span className="flex items-center gap-1.5 font-medium">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#5B8267] dark:bg-[#6b9678]" />
              <span className="text-slate-600 dark:text-slate-300">Doanh thu (Cột xanh)</span>
            </span>
          )}
          {(viewMode === "both" || viewMode === "sales") && (
            <span className="flex items-center gap-1.5 font-medium">
              <span className="w-2.5 h-2.5 rounded-full bg-[#2E90D9]" />
              <span className="text-slate-600 dark:text-slate-300">Lượt đăng ký (Đường xanh lam)</span>
            </span>
          )}
        </div>
        <span className="text-[11px] text-slate-400 hidden sm:inline">
          Nguồn: Cổng thanh toán VNPay
        </span>
      </div>
    </div>
  );
}
