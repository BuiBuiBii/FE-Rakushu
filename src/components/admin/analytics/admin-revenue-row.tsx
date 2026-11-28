"use client";

import React from "react";
import Link from "next/link";
import {
  TrendingUp,
  Receipt,
  ArrowRight,
  ExternalLink,
  CreditCard,
  Layers,
  Sparkles,
} from "lucide-react";
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { RevenueAnalyticsDto } from "@/types/admin-dashboard";
import { cn } from "@/lib/utils";

interface AdminRevenueRowProps {
  revenue?: RevenueAnalyticsDto;
  isLoading?: boolean;
}

export function AdminRevenueRow({
  revenue,
  isLoading = false,
}: AdminRevenueRowProps) {
  const formatVnd = (val?: number) => {
    if (val === undefined || val === null) return "0 ₫";
    return new Intl.NumberFormat("vi-VN").format(val) + " ₫";
  };

  // Monthly trend chart data: last item is highlighted
  const monthlyData = (revenue?.monthlyTrend || []).map((item, idx, arr) => ({
    month: item.month,
    amount: item.amountVnd,
    formatted: formatVnd(item.amountVnd),
    isLatest: idx === arr.length - 1,
  }));

  // Donut chart colors
  const PLAN_COLORS = ["#5B8267", "#2E90D9", "#F59E0B", "#8B5CF6"];

  const planData = (revenue?.planBreakdown || []).map((plan) => ({
    name: plan.planName,
    value: plan.revenueVnd,
    percentage: plan.percentage,
    formatted: formatVnd(plan.revenueVnd),
  }));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
      {/* CỘT TRÁI (8 CỘT): BIỂU ĐỒ DOANH THU THEO THÁNG */}
      <div className="lg:col-span-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm flex flex-col justify-between">
        <div>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#5B8267]" />
                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                  Phần 1: Biểu đồ Doanh thu theo Tháng (VNĐ)
                </h3>
              </div>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                Xu hướng dòng tiền thực thu (cột tháng mới nhất được làm sáng màu)
              </p>
            </div>

            <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#5B8267]/10 text-[#5B8267] dark:text-emerald-400 self-start sm:self-auto">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Dòng tiền thực thu</span>
            </div>
          </div>

          {/* Bar Chart Container */}
          <div className="h-[220px] w-full">
            {isLoading ? (
              <div className="h-full w-full bg-slate-50 dark:bg-slate-800/40 rounded-2xl animate-pulse" />
            ) : monthlyData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                Chưa có dữ liệu doanh thu theo tháng.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={monthlyData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" opacity={0.5} />
                  <XAxis dataKey="month" stroke="#94A3B8" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis
                    stroke="#94A3B8"
                    fontSize={10}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => (v >= 1_000_000 ? `${(v / 1_000_000).toFixed(0)}M` : `${v}`)}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const d = payload[0].payload;
                        return (
                          <div className="bg-slate-900 text-white p-2.5 rounded-xl text-xs shadow-lg border border-slate-800">
                            <div className="font-semibold text-slate-300">{d.month}</div>
                            <div className="text-sm font-bold text-emerald-400 mt-1">{d.formatted}</div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar
                    dataKey="amount"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={44}
                    shape={(props: any) => {
                      const { x, y, width, height, isLatest } = props;
                      return (
                        <rect
                          x={x}
                          y={y}
                          width={width}
                          height={height}
                          rx={6}
                          ry={6}
                          fill={isLatest ? "#5B8267" : "#A7C1B0"}
                          className="transition-colors hover:opacity-90"
                        />
                      );
                    }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Cổng thanh toán tóm tắt */}
          {revenue?.gateways && revenue.gateways.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
              {revenue.gateways.map((gw) => (
                <div
                  key={gw.provider}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 text-xs"
                >
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    Cổng {gw.provider}:
                  </span>
                  <span className="font-bold text-[#5B8267] dark:text-emerald-400 tabular-nums">
                    {gw.successRate.toFixed(1)}% thành công ({gw.success}/{gw.total})
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* BOTTOM ACTION LINK */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs mt-3">
          <span className="text-slate-400">Báo cáo doanh thu đã đối soát hoàn tất</span>
          <Link
            href="/admin/payments"
            className="inline-flex items-center gap-1.5 font-semibold text-[#5B8267] dark:text-emerald-400 hover:underline"
          >
            <span>👉 Xem lịch sử thanh toán chi tiết</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* CỘT PHẢI (4 CỘT): DOANH THU THEO GÓI HỌC (DONUT CHART) */}
      <div className="lg:col-span-4 rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between mb-2">
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                Doanh thu theo Gói học
              </h3>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                Tỷ trọng đóng góp Manabu vs Jōtatsu
              </p>
            </div>
            <div className="w-8 h-8 rounded-xl bg-[#5B8267]/10 text-[#5B8267] dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Layers className="w-4 h-4" />
            </div>
          </div>

          {/* Donut Chart */}
          <div className="h-[170px] w-full flex items-center justify-center my-1">
            {isLoading ? (
              <div className="w-32 h-32 rounded-full border-8 border-slate-100 dark:border-slate-800 animate-pulse" />
            ) : planData.length === 0 ? (
              <div className="text-xs text-slate-400">Chưa có dữ liệu gói học.</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={planData}
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={65}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {planData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={PLAN_COLORS[index % PLAN_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const d = payload[0].payload;
                        return (
                          <div className="bg-slate-900 text-white p-2 rounded-xl text-xs shadow-lg">
                            <span className="font-semibold">{d.name}</span>: {d.formatted} ({d.percentage.toFixed(1)}%)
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

          {/* Plan legend list */}
          <div className="space-y-2 mt-2">
            {planData.map((plan, idx) => (
              <div
                key={plan.name}
                className="flex items-center justify-between text-xs p-2 rounded-xl bg-slate-50/70 dark:bg-slate-800/40"
              >
                <div className="flex items-center gap-2">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: PLAN_COLORS[idx % PLAN_COLORS.length] }}
                  />
                  <span className="font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[120px]">
                    {plan.name}
                  </span>
                </div>
                <div className="text-right">
                  <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                    {plan.percentage.toFixed(1)}%
                  </span>
                  <span className="text-[10px] text-slate-400 block tabular-nums">
                    {plan.formatted}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* BOTTOM ACTION LINK */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs mt-3">
          <Link
            href="/admin/subscriptions"
            className="inline-flex items-center gap-1.5 font-semibold text-[#5B8267] dark:text-emerald-400 hover:underline"
          >
            <span>👉 Quản lý bảng giá gói cước</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
