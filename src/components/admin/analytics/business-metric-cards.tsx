import React from "react";
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  Users,
  Percent,
  RefreshCw,
  Wallet,
  Sparkles,
} from "lucide-react";
import { BusinessMetric } from "@/types/admin-analytics";
import { cn } from "@/lib/utils";

interface BusinessMetricCardsProps {
  metrics: BusinessMetric[];
}

export function BusinessMetricCards({ metrics }: BusinessMetricCardsProps) {
  const getMetricIcon = (id: string) => {
    switch (id) {
      case "mrr":
        return DollarSign;
      case "arr":
        return Sparkles;
      case "subscribers":
        return Users;
      case "conversion":
        return Percent;
      case "churn":
        return RefreshCw;
      case "arpu":
      default:
        return Wallet;
    }
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
      {metrics.map((m) => {
        const Icon = getMetricIcon(m.id);
        const isUp = m.changePercentage >= 0;

        return (
          <div
            key={m.id}
            className="flex flex-col justify-between p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151f2b] shadow-sm hover:border-slate-300 dark:hover:border-slate-700 transition-all"
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 line-clamp-1">
                  {m.label}
                </span>
                <div className="p-1.5 rounded-lg bg-[#5B8267]/10 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#b5dec0] border border-transparent dark:border-[#7da78c]/45 shrink-0">
                  <Icon className="w-3.5 h-3.5" />
                </div>
              </div>

              <p className="text-lg font-extrabold text-slate-900 dark:text-white tracking-tight font-mono">
                {m.value}
              </p>
            </div>

            <div className="flex items-center gap-1.5 mt-3 pt-2 border-t border-slate-100 dark:border-slate-800/80 text-[11px]">
              <span
                className={cn(
                  "inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded font-bold",
                  m.isPositive
                    ? "bg-[#5B8267]/12 text-[#3d654a] dark:bg-[#5B8267]/25 dark:text-[#b5dec0] border border-transparent dark:border-[#7da78c]/45"
                    : "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400"
                )}
              >
                {isUp ? (
                  <TrendingUp className="w-3 h-3 shrink-0" />
                ) : (
                  <TrendingDown className="w-3 h-3 shrink-0" />
                )}
                <span>{isUp ? `+${m.changePercentage}%` : `${m.changePercentage}%`}</span>
              </span>
              <span className="text-slate-400 truncate text-[10px]">{m.timeframeText}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

