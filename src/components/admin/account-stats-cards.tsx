import React from "react";
import { Users, CheckCircle2, AlertTriangle, Ban, Clock } from "lucide-react";
import { AccountStats, AccountStatus } from "@/types/admin";
import { cn } from "@/lib/utils";

interface AccountStatsCardsProps {
  stats: AccountStats;
  selectedFilter: "all" | AccountStatus;
  onFilterChange: (status: "all" | AccountStatus) => void;
}

export function AccountStatsCards({
  stats,
  selectedFilter,
  onFilterChange,
}: AccountStatsCardsProps) {
  const cards = [
    {
      id: "all" as const,
      label: "Tổng tài khoản",
      count: stats.total,
      icon: Users,
      color: "text-[#5B8267] dark:text-[#b5dec0]",
      bg: "bg-[#5B8267]/10 dark:bg-[#5B8267]/25",
      border: "border-[#5B8267]/20 dark:border-[#7da78c]/45",
      ringColor: "ring-[#5B8267]/40 dark:ring-[#a3c4ad]/50",
    },
    {
      id: "active" as const,
      label: "Đang hoạt động",
      count: stats.active,
      icon: CheckCircle2,
      color: "text-[#5B8267] dark:text-[#b5dec0]",
      bg: "bg-[#5B8267]/10 dark:bg-[#5B8267]/25",
      border: "border-[#5B8267]/20 dark:border-[#7da78c]/45",
      ringColor: "ring-[#5B8267]/40 dark:ring-[#a3c4ad]/50",
    },
    {
      id: "unverified" as const,
      label: "Chưa xác thực",
      count: stats.unverified,
      icon: Clock,
      color: "text-sky-600 dark:text-sky-400",
      bg: "bg-sky-500/10",
      border: "border-sky-500/20",
      ringColor: "ring-sky-500/40",
    },
    {
      id: "suspended" as const,
      label: "Tạm khóa",
      count: stats.suspended,
      icon: AlertTriangle,
      color: "text-amber-500",
      bg: "bg-amber-500/10",
      border: "border-amber-500/20",
      ringColor: "ring-amber-500/40",
    },
    {
      id: "banned" as const,
      label: "Đã khóa",
      count: stats.banned,
      icon: Ban,
      color: "text-rose-500",
      bg: "bg-rose-500/10",
      border: "border-rose-500/20",
      ringColor: "ring-rose-500/40",
    },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        const isSelected = selectedFilter === card.id;

        return (
          <button
            key={card.id}
            type="button"
            onClick={() => onFilterChange(card.id)}
            className={cn(
              "flex items-center gap-4 p-4 rounded-2xl border text-left transition-all duration-200 shadow-sm",
              "bg-white dark:bg-[#151f2b] hover:shadow-md",
              isSelected
                ? `ring-2 ${card.ringColor} border-transparent bg-slate-50/80 dark:bg-[#1a2636]`
                : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
            )}
          >
            <div className={cn("p-3 rounded-xl flex items-center justify-center shrink-0", card.bg, card.color)}>
              <Icon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                {card.label}
              </p>
              <p className="text-2xl font-bold text-slate-800 dark:text-white mt-0.5 tracking-tight">
                {card.count}
              </p>
            </div>
          </button>
        );
      })}
    </div>
  );
}

