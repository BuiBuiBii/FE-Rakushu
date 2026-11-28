"use client";

import React from "react";
import Link from "next/link";
import {
  DollarSign,
  TrendingUp,
  Receipt,
  ArrowUpRight,
  ArrowDownRight,
  CreditCard,
  Layers,
  ExternalLink,
  ShieldCheck,
  Building2,
} from "lucide-react";
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { RevenueAnalyticsDto } from "@/types/admin-dashboard";
import { cn } from "@/lib/utils";

interface AdminRevenueSectionProps {
  revenue?: RevenueAnalyticsDto;
  isLoading?: boolean;
}

export function AdminRevenueSection({
  revenue,
  isLoading = false,
}: AdminRevenueSectionProps) {
  const formatVnd = (val?: number) => {
    if (val === undefined || val === null) return "0 ₫";
    return new Intl.NumberFormat("vi-VN").format(val) + " ₫";
  };

  const formatUsd = (val?: number) => {
    if (val === undefined || val === null) return "$0.00";
    return "$" + val.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  const renderGrowthBadge = (percent?: number, isLightBg = false) => {
    const p = percent ?? 0;
    const isPositive = p >= 0;
    const formatted = `${isPositive ? "+" : ""}${p.toFixed(1)}%`;

    if (!isLightBg) {
      return (
        <span className="inline-flex items-center gap-0.5 px-2.5 py-1 rounded-full text-xs font-bold bg-white/20 text-white backdrop-blur-sm">
          {isPositive ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
          <span>{formatted}</span>
        </span>
      );
    }

    return (
      <span
        className={cn(
          "inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-xs font-bold",
          isPositive
            ? "bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-400"
            : "bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400"
        )}
      >
        {isPositive ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
        <span>{formatted}</span>
      </span>
    );
  };

  // Monthly trend chart data
  const chartData = revenue?.monthlyTrend?.map((item) => ({
    month: item.month,
    amount: item.amountVnd,
    formatted: formatVnd(item.amountVnd),
  })) || [];

  return (
    <div className="space-y-4">
      {/* SECTION HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-1 border-b border-slate-100 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-[#5B8267]" />
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight">
              Khối 1: Tài chính & Dòng tiền Thực thu
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Tổng hợp doanh thu tách biệt VNĐ / USD và đối soát hiệu quả 2 cổng thanh toán VNPAY & SEPAY
          </p>
        </div>

        <Link
          href="/admin/payments"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5B8267] dark:text-emerald-400 hover:underline shrink-0"
        >
          <span>Xem Lịch sử giao dịch</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* TOP 2 REVENUE CARDS: VNĐ + USD */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
        {/* Card 1: VNĐ Hero Card with Brand Matcha Green */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#5B8267] via-[#4d7258] to-[#3a5843] p-5 sm:p-6 text-white shadow-lg shadow-[#5B8267]/20 flex flex-col justify-between min-h-[150px]">
          <div className="flex items-center justify-between">
            <span className="text-xs sm:text-sm font-medium text-white/80">
              Tổng doanh thu VNĐ (Completed)
            </span>
            <div className="w-9 h-9 rounded-2xl bg-white/20 backdrop-blur-sm text-white flex items-center justify-center">
              <Receipt className="w-5 h-5" />
            </div>
          </div>

          <div className="my-2">
            {isLoading ? (
              <div className="h-9 w-40 bg-white/20 rounded-xl animate-pulse" />
            ) : (
              <div className="flex items-baseline gap-3 flex-wrap">
                <span className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight tabular-nums">
                  {formatVnd(revenue?.vnd?.totalAmount)}
                </span>
                {renderGrowthBadge(revenue?.vnd?.growthPercent, false)}
              </div>
            )}
          </div>

          <div className="text-[11px] text-white/70">
            Số liệu thực thu đã đối soát từ các giao dịch thành công trong kỳ
          </div>
        </div>

        {/* Card 2: USD Secondary Card */}
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm flex flex-col justify-between min-h-[150px]">
          <div className="flex items-center justify-between">
            <span className="text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400">
              Tổng doanh thu USD (Quốc tế)
            </span>
            <div className="w-9 h-9 rounded-2xl bg-blue-50 text-[#2E90D9] dark:bg-blue-950/40 dark:text-blue-400 flex items-center justify-center">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>

          <div className="my-2">
            {isLoading ? (
              <div className="h-9 w-32 bg-slate-100 dark:bg-slate-800 rounded-xl animate-pulse" />
            ) : (
              <div className="flex items-baseline gap-3 flex-wrap">
                <span className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-900 dark:text-white tracking-tight tabular-nums">
                  {formatUsd(revenue?.usd?.totalAmount)}
                </span>
                {renderGrowthBadge(revenue?.usd?.growthPercent, true)}
              </div>
            )}
          </div>

          <div className="text-[11px] text-slate-400 dark:text-slate-500">
            Học viên quốc tế thanh toán qua cổng thẻ Stripe / PayPal
          </div>
        </div>
      </div>

      {/* MIDDLE SECTION: Monthly Trend Bar Chart (8 cols) + Gateways (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left: Monthly Trend Bar Chart */}
        <div className="lg:col-span-7 rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                Biểu đồ Doanh thu theo Tháng (VNĐ)
              </h3>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                Xu hướng dòng tiền thực thu qua các kỳ
              </p>
            </div>
            <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#5B8267]/10 text-[#5B8267] dark:text-emerald-400">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Theo tháng</span>
            </div>
          </div>

          <div className="h-[240px] w-full">
            {isLoading ? (
              <div className="h-full w-full bg-slate-50 dark:bg-slate-800/40 rounded-2xl animate-pulse" />
            ) : chartData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                Chưa có dữ liệu xu hướng doanh thu.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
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
                  <Bar dataKey="amount" fill="#5B8267" radius={[6, 6, 0, 0]} maxBarSize={40} />
                </ComposedChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Right: Payment Gateways (VNPAY vs SEPAY) */}
        <div className="lg:col-span-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                  Hiệu quả Cổng thanh toán
                </h3>
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                  Tỷ lệ giao dịch thành công VNPAY vs SEPAY
                </p>
              </div>
              <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-700 dark:bg-purple-950/40 dark:text-purple-300 flex items-center justify-center">
                <CreditCard className="w-4 h-4" />
              </div>
            </div>

            <div className="space-y-4 my-2">
              {isLoading ? (
                [1, 2].map((i) => (
                  <div key={i} className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/40 animate-pulse h-16" />
                ))
              ) : revenue?.gateways?.length ? (
                revenue.gateways.map((gw) => {
                  const failed = Math.max(0, gw.total - gw.success);
                  const isVnPay = gw.provider.toUpperCase().includes("VNPAY");
                  return (
                    <div
                      key={gw.provider}
                      className="p-3.5 rounded-2xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/60"
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <div className="flex items-center gap-2">
                          <span className={cn(
                            "w-2 h-2 rounded-full",
                            isVnPay ? "bg-blue-500" : "bg-[#5B8267]"
                          )} />
                          <span className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white">
                            {gw.provider}
                          </span>
                        </div>
                        <span className="text-xs font-black text-[#5B8267] dark:text-emerald-400 tabular-nums">
                          {gw.successRate.toFixed(1)}% thành công
                        </span>
                      </div>

                      {/* Progress bar */}
                      <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden mb-2">
                        <div
                          className={cn(
                            "h-full rounded-full transition-all duration-500",
                            isVnPay ? "bg-blue-500" : "bg-[#5B8267]"
                          )}
                          style={{ width: `${Math.min(100, Math.max(0, gw.successRate))}%` }}
                        />
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                        <span>
                          Tổng: <strong className="text-slate-700 dark:text-slate-300">{gw.total} đơn</strong>
                        </span>
                        <span>
                          Thành công: <strong className="text-emerald-600 dark:text-emerald-400">{gw.success}</strong> · Thất bại/hủy: <strong className="text-rose-600 dark:text-rose-400">{failed}</strong>
                        </span>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="text-xs text-slate-400 py-4 text-center">
                  Chưa có dữ liệu cổng thanh toán.
                </div>
              )}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-400 flex items-center justify-between">
            <span>Tự động đối soát webhook IPN</span>
            <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Hoạt động bình thường</span>
          </div>
        </div>
      </div>

      {/* PLAN REVENUE BREAKDOWN TABLE & DONUT */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[#5B8267]/10 text-[#5B8267] dark:text-emerald-400">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                Cơ cấu Doanh thu theo Gói cước (Plans)
              </h3>
              <p className="text-xs text-slate-400 dark:text-slate-500">
                Phân bổ đóng góp doanh thu VNĐ và tỷ trọng phần trăm theo từng gói học
              </p>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-800/50 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th className="px-4 py-3">Tên gói học</th>
                <th className="px-4 py-3">Doanh thu VNĐ</th>
                <th className="px-4 py-3">Tỷ trọng đóng góp</th>
                <th className="px-4 py-3 text-right">Mức độ đóng góp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-xs sm:text-sm">
              {isLoading ? (
                [1, 2].map((i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="px-4 py-3.5"><div className="h-4 w-32 bg-slate-200 dark:bg-slate-700 rounded" /></td>
                    <td className="px-4 py-3.5"><div className="h-4 w-24 bg-slate-200 dark:bg-slate-700 rounded" /></td>
                    <td className="px-4 py-3.5"><div className="h-4 w-16 bg-slate-200 dark:bg-slate-700 rounded" /></td>
                    <td className="px-4 py-3.5"><div className="h-4 w-28 bg-slate-200 dark:bg-slate-700 rounded ml-auto" /></td>
                  </tr>
                ))
              ) : revenue?.planBreakdown?.length ? (
                revenue.planBreakdown.map((plan, idx) => (
                  <tr key={plan.planName} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="px-4 py-3.5 font-bold text-slate-900 dark:text-white">
                      <div className="flex items-center gap-2">
                        <span className={cn(
                          "w-2.5 h-2.5 rounded-full shrink-0",
                          idx === 0 ? "bg-[#5B8267]" : idx === 1 ? "bg-[#2E90D9]" : "bg-purple-500"
                        )} />
                        <span>{plan.planName}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                      {formatVnd(plan.revenueVnd)}
                    </td>
                    <td className="px-4 py-3.5 font-black text-[#5B8267] dark:text-emerald-400 tabular-nums">
                      {plan.percentage.toFixed(1)}%
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2 w-32">
                        <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className={cn(
                              "h-full rounded-full",
                              idx === 0 ? "bg-[#5B8267]" : idx === 1 ? "bg-[#2E90D9]" : "bg-purple-500"
                            )}
                            style={{ width: `${Math.min(100, Math.max(0, plan.percentage))}%` }}
                          />
                        </div>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="px-4 py-6 text-center text-xs text-slate-400">
                    Chưa có dữ liệu cơ cấu gói học.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
