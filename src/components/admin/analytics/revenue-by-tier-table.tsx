import React from "react";
import { Layers, CheckCircle2, TrendingUp } from "lucide-react";
import { TierRevenueBreakdown } from "@/types/admin-analytics";
import { cn } from "@/lib/utils";

interface RevenueByTierTableProps {
  tiersBreakdown: TierRevenueBreakdown[];
  isLoading?: boolean;
}

export function RevenueByTierTable({
  tiersBreakdown,
  isLoading = false,
}: RevenueByTierTableProps) {
  const formatVnd = (val: number) => {
    return new Intl.NumberFormat("vi-VN").format(val) + " ₫";
  };

  const totalSubscribers = tiersBreakdown.reduce((sum, t) => sum + t.activeSubscribers, 0);
  const totalRevenue = tiersBreakdown.reduce((sum, t) => sum + t.monthlyRevenue, 0);

  return (
    <div className="p-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151f2b] shadow-sm space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-[#5B8267]/10 text-[#5B8267] dark:text-emerald-400">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-800 dark:text-white">
              Cơ cấu doanh thu & Hiệu quả từng gói đăng ký
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Phân bổ số lượng thuê bao, đóng góp doanh thu và tỷ lệ gia hạn theo gói
            </p>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/70 dark:bg-[#121a24] text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <th className="px-4 py-3">Gói đăng ký</th>
              <th className="px-4 py-3">Thuê bao trả phí</th>
              <th className="px-4 py-3">Doanh thu / tháng</th>
              <th className="px-4 py-3">Tỷ trọng</th>
              <th className="px-4 py-3">ARPU bình quân</th>
              <th className="px-4 py-3 text-right">Tỷ lệ gia hạn</th>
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
                    <div className="h-4 w-20 bg-slate-200 dark:bg-slate-700 rounded" />
                  </td>
                  <td className="px-4 py-4 text-right">
                    <div className="h-4 w-12 bg-slate-200 dark:bg-slate-700 rounded ml-auto" />
                  </td>
                </tr>
              ))
            ) : tiersBreakdown.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-xs text-slate-400">
                  Chưa có dữ liệu phân bổ gói học.
                </td>
              </tr>
            ) : (
              tiersBreakdown.map((tier) => (
                <tr
                  key={tier.tierId}
                  className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30 transition-colors"
                >
                  {/* Tier Name */}
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 dark:text-white">
                        {tier.tierName}
                      </span>
                      {tier.badge && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-400 border border-[#5B8267]/30">
                          {tier.badge}
                        </span>
                      )}
                    </div>
                  </td>

                  {/* Active Subscribers */}
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-800 dark:text-white font-mono">
                        {tier.activeSubscribers}
                      </span>
                      <span className="text-xs text-slate-400">
                        ({totalSubscribers > 0 ? Math.round((tier.activeSubscribers / totalSubscribers) * 100) : 0}%)
                      </span>
                    </div>
                  </td>

                  {/* Monthly Revenue */}
                  <td className="px-4 py-3.5 whitespace-nowrap font-mono font-bold text-slate-900 dark:text-white">
                    {formatVnd(tier.monthlyRevenue)}
                  </td>

                  {/* Percentage bar */}
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <div className="flex items-center gap-2.5">
                      <div className="w-20 h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#5B8267] rounded-full"
                          style={{ width: `${tier.percentageOfTotal}%` }}
                        />
                      </div>
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                        {tier.percentageOfTotal}%
                      </span>
                    </div>
                  </td>

                  {/* ARPU */}
                  <td className="px-4 py-3.5 whitespace-nowrap font-mono text-xs text-slate-600 dark:text-slate-300">
                    {formatVnd(tier.arpu)} / th
                  </td>

                  {/* Renewal Rate */}
                  <td className="px-4 py-3.5 text-right whitespace-nowrap">
                    <span className="inline-flex items-center gap-1 font-bold text-emerald-600 dark:text-emerald-400 font-mono text-xs bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-lg">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {tier.renewalRate}%
                    </span>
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

