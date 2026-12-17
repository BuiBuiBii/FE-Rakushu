import React from "react";
import { Layers } from "lucide-react";
import {
  AdminDashboardPeriod,
  AdminPlanRevenueBreakdownDto,
} from "@/types/admin-dashboard";
import { getAdminPeriodLabels } from "@/lib/analytics-formatters";

interface RevenueByTierTableProps {
  period: AdminDashboardPeriod;
  tiersBreakdown: AdminPlanRevenueBreakdownDto[];
  isLoading?: boolean;
}

const formatVnd = (val: number) => `${new Intl.NumberFormat("vi-VN").format(val)} ₫`;

export function RevenueByTierTable({
  period,
  tiersBreakdown,
  isLoading = false,
}: RevenueByTierTableProps) {
  const labels = getAdminPeriodLabels(period);
  const totalActiveSubscribers = tiersBreakdown.reduce(
    (sum, t) => sum + t.activeSubscribers,
    0
  );

  return (
    <div className="p-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151f2b] shadow-sm space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-[#5B8267]/10 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#b5dec0] border border-transparent dark:border-[#7da78c]/45">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-800 dark:text-white">
              Cơ cấu doanh thu theo gói đăng ký
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Số học viên đang có gói hiệu lực (user duy nhất) và doanh thu {labels.currentLabel.toLowerCase()}
            </p>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/70 dark:bg-[#121a24] text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <th className="px-4 py-3">Gói đăng ký</th>
              <th className="px-4 py-3">Học viên hiệu lực</th>
              <th className="px-4 py-3">{labels.revenueColumnLabel}</th>
              <th className="px-4 py-3">Tỷ trọng kỳ</th>
              <th className="px-4 py-3">Doanh thu lũy kế</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-sm">
            {isLoading ? (
              [1, 2, 3].map((idx) => (
                <tr key={idx} className="animate-pulse">
                  <td className="px-4 py-4">
                    <div className="h-4 w-32 bg-slate-200 dark:bg-slate-700 rounded" />
                  </td>
                  <td className="px-4 py-4">
                    <div className="h-4 w-16 bg-slate-200 dark:bg-slate-700 rounded" />
                  </td>
                  <td className="px-4 py-4">
                    <div className="h-4 w-24 bg-slate-200 dark:bg-slate-700 rounded" />
                  </td>
                  <td className="px-4 py-4">
                    <div className="h-4 w-20 bg-slate-200 dark:bg-slate-700 rounded" />
                  </td>
                  <td className="px-4 py-4">
                    <div className="h-4 w-24 bg-slate-200 dark:bg-slate-700 rounded" />
                  </td>
                </tr>
              ))
            ) : tiersBreakdown.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-xs text-slate-400">
                  Chưa có dữ liệu phân bổ gói học.
                </td>
              </tr>
            ) : (
              tiersBreakdown.map((tier) => (
                <tr
                  key={tier.planId}
                  className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30 transition-colors"
                >
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 dark:text-white">
                        {tier.planName}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#5B8267]/15 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#b5dec0] border border-[#5B8267]/30 dark:border-[#7da78c]/50">
                        {tier.billingCycle}
                      </span>
                    </div>
                  </td>

                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-800 dark:text-white font-mono">
                        {tier.activeSubscribers.toLocaleString("vi-VN")}
                      </span>
                      <span className="text-xs text-slate-400">
                        (
                        {totalActiveSubscribers > 0
                          ? Math.round((tier.activeSubscribers / totalActiveSubscribers) * 100)
                          : 0}
                        %)
                      </span>
                    </div>
                  </td>

                  <td className="px-4 py-3.5 whitespace-nowrap font-mono font-bold text-slate-900 dark:text-white">
                    {formatVnd(tier.periodRevenueVnd)}
                  </td>

                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <div className="flex items-center gap-2.5">
                      <div className="w-20 h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#5B8267] dark:bg-[#7da78c] rounded-full"
                          style={{ width: `${Math.min(100, tier.revenueSharePercent)}%` }}
                        />
                      </div>
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                        {tier.revenueSharePercent.toFixed(1)}%
                      </span>
                    </div>
                  </td>

                  <td className="px-4 py-3.5 whitespace-nowrap font-mono text-xs text-slate-600 dark:text-slate-300">
                    {formatVnd(tier.cumulativeRevenueVnd)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
