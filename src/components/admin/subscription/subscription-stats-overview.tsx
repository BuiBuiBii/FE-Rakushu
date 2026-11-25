import React from "react";
import { Layers, CheckCircle2, Sparkles, CalendarRange } from "lucide-react";
import { SubscriptionStats } from "@/types/admin-subscription";

interface SubscriptionStatsOverviewProps {
  stats: SubscriptionStats;
}

export function SubscriptionStatsOverview({ stats }: SubscriptionStatsOverviewProps) {
  const cards = [
    {
      id: "total",
      label: "Tổng số gói cấu hình",
      value: stats.totalTiers,
      icon: Layers,
      color: "text-[#5B8267] dark:text-[#b5dec0]",
      bg: "bg-[#5B8267]/10 dark:bg-[#5B8267]/25",
      border: "border-[#5B8267]/20 dark:border-[#7da78c]/45",
    },
    {
      id: "active",
      label: "Đang mở cho học viên",
      value: `${stats.activeTiers} / ${stats.totalTiers} gói`,
      icon: CheckCircle2,
      color: "text-[#5B8267] dark:text-[#b5dec0]",
      bg: "bg-[#5B8267]/10 dark:bg-[#5B8267]/25",
      border: "border-[#5B8267]/20 dark:border-[#7da78c]/45",
    },
    {
      id: "popular",
      label: "Gói nổi bật chính",
      value: stats.popularTierName,
      icon: Sparkles,
      color: "text-amber-500",
      bg: "bg-amber-500/10",
      border: "border-amber-500/20",
    },
    {
      id: "cycles",
      label: "Chu kỳ thanh toán",
      value: `${stats.availableCyclesCount} chu kỳ khả dụng`,
      icon: CalendarRange,
      color: "text-teal-600 dark:text-teal-400",
      bg: "bg-teal-500/10",
      border: "border-teal-500/20",
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.id}
            className="flex items-center gap-4 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151f2b] shadow-sm"
          >
            <div className={`p-3 rounded-xl flex items-center justify-center shrink-0 ${card.bg} ${card.color}`}>
              <Icon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                {card.label}
              </p>
              <p className="text-lg sm:text-xl font-bold text-slate-800 dark:text-white mt-0.5 truncate tracking-tight">
                {card.value}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

