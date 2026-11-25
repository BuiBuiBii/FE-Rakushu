"use client";

import React from "react";
import { Crown, Medal, Award, ArrowUpRight, Sparkles } from "lucide-react";
import { TopSpendingUser } from "@/types/admin-subscription";
import { cn } from "@/lib/utils";

interface TopSpendersCardProps {
  users: TopSpendingUser[];
  isLoading?: boolean;
}

export function TopSpendersCard({
  users,
  isLoading = false,
}: TopSpendersCardProps) {
  const getRankBadge = (index: number) => {
    switch (index) {
      case 0:
        return (
          <div className="w-6 h-6 rounded-full bg-amber-100 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400 flex items-center justify-center text-xs font-black shadow-xs shrink-0 border border-amber-300/60">
            <Crown className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
          </div>
        );
      case 1:
        return (
          <div className="w-6 h-6 rounded-full bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200 flex items-center justify-center text-xs font-black shrink-0 border border-slate-300">
            2
          </div>
        );
      case 2:
        return (
          <div className="w-6 h-6 rounded-full bg-[#5B8267]/15 text-[#5B8267] dark:bg-[#5B8267]/25 dark:text-[#b5dec0] flex items-center justify-center text-xs font-black shrink-0 border border-[#5B8267]/30 dark:border-[#7da78c]/45">
            3
          </div>
        );
      default:
        return (
          <div className="w-6 h-6 rounded-full bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400 flex items-center justify-center text-xs font-semibold shrink-0">
            {index + 1}
          </div>
        );
    }
  };

  return (
    <div className="bg-white dark:bg-[#151f2b] rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
      {/* Card Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800/80 mb-3.5">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
            <Crown className="w-4 h-4 fill-amber-500/20" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              Học viên chi tiêu nhiều nhất
            </h3>
            <p className="text-[11px] text-slate-400">Xếp hạng theo tổng giá trị gói đã mua</p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded-full border border-amber-200/60 dark:border-amber-800/40">
          <Sparkles className="w-3 h-3 fill-amber-400" />
          Top VIP
        </span>
      </div>

      {/* Users list */}
      <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
        {isLoading ? (
          [1, 2, 3, 4].map((i) => (
            <div key={i} className="py-3 flex items-center justify-between gap-3 animate-pulse">
              <div className="flex items-center gap-2.5">
                <div className="w-6 h-6 rounded-full bg-slate-200 dark:bg-slate-700" />
                <div className="w-9 h-9 rounded-full bg-slate-200 dark:bg-slate-700" />
                <div className="space-y-1">
                  <div className="w-24 h-3 bg-slate-200 dark:bg-slate-700 rounded" />
                  <div className="w-16 h-2.5 bg-slate-100 dark:bg-slate-800 rounded" />
                </div>
              </div>
              <div className="space-y-1 text-right">
                <div className="w-16 h-3 bg-slate-200 dark:bg-slate-700 rounded ml-auto" />
                <div className="w-12 h-2.5 bg-slate-100 dark:bg-slate-800 rounded ml-auto" />
              </div>
            </div>
          ))
        ) : users.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400">
            Chưa có giao dịch thanh toán nào được ghi nhận.
          </div>
        ) : (
          users.map((user, idx) => (
            <div
              key={user.id}
              className="py-3 flex items-center justify-between gap-3 hover:bg-slate-50/60 dark:hover:bg-slate-800/30 rounded-xl px-2 -mx-2 transition-colors"
            >
              {/* Left: Rank + Avatar + Name + Tier */}
              <div className="flex items-center gap-2.5 min-w-0">
                {getRankBadge(idx)}

                {/* Avatar */}
                <div className="relative shrink-0">
                  {user.avatar ? (
                    <img
                      src={user.avatar}
                      alt={user.name}
                      className="w-9 h-9 rounded-full object-cover border border-slate-200 dark:border-slate-700"
                    />
                  ) : (
                    <div className="w-9 h-9 rounded-full bg-[#5B8267]/15 text-[#5B8267] font-bold flex items-center justify-center text-xs">
                      {user.name.charAt(0)}
                    </div>
                  )}
                  <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-[#5B8267] dark:bg-[#7da78c] ring-2 ring-white dark:ring-[#151f2b]" />
                </div>

                {/* User details */}
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="text-xs font-bold text-slate-800 dark:text-white truncate">
                      {user.name}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="text-[10px] font-medium text-[#5B8267] dark:text-[#b5dec0] bg-[#5B8267]/10 dark:bg-[#5B8267]/25 px-1.5 py-0.2 rounded font-sans truncate">
                      {user.tierName}
                    </span>
                    <span className="text-[10px] text-slate-400 truncate">
                      • {user.billingDuration}
                    </span>
                  </div>
                </div>
              </div>

              {/* Right: Total Spent */}
              <div className="text-right shrink-0">
                <span className="text-xs font-black font-mono text-slate-900 dark:text-white block">
                  {user.formattedTotalSpent}
                </span>
                <span className="text-[10px] text-slate-400 block font-medium">
                  {user.ordersCount} lần đăng ký
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
