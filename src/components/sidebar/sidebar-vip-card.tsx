"use client";

import React from "react";
import Link from "next/link";
import { Crown } from "lucide-react";

interface SidebarVipCardProps {
  isCollapsed: boolean;
  onUpgrade?: () => void;
}

export function SidebarVipCard({ isCollapsed, onUpgrade }: SidebarVipCardProps) {
  if (isCollapsed) {
    return (
      <div className="flex justify-center pt-4 pb-2 mt-auto">
        <Link
          href="/subscription"
          onClick={onUpgrade}
          aria-label="Nâng cấp VIP"
          className="w-12 h-12 rounded-full bg-[#E8A33D] hover:bg-amber-400 flex items-center justify-center text-slate-950 shadow-lg shadow-[#E8A33D]/30 hover:scale-105 active:scale-95 transition-all duration-200"
          title="Rakushu VIP - Nâng cấp ngay"
        >
          <Crown className="w-5 h-5 fill-slate-950 stroke-[2.5]" />
        </Link>
      </div>
    );
  }

  return (
    <div className="mt-auto pt-4">
      <div className="p-4 rounded-2xl bg-[#15202b] border border-slate-800/90 shadow-lg relative overflow-hidden">
        {/* Subtle background glow */}
        <div className="absolute top-0 right-0 w-24 h-24 bg-[#E8A33D]/5 rounded-full blur-2xl pointer-events-none" />

        {/* Top: Crown Icon, Title, PRO Badge */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[#E8A33D] flex items-center justify-center text-slate-950 shadow-md shadow-[#E8A33D]/30 shrink-0">
            <Crown className="w-5 h-5 fill-slate-950 stroke-[2.5]" />
          </div>

          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-extrabold text-white">
                Rakushu VIP
              </span>
              <span className="px-1.5 py-0.5 rounded text-[9px] font-black bg-[#E8A33D]/20 text-[#E8A33D] border border-[#E8A33D]/40 uppercase leading-none">
                PRO
              </span>
            </div>
            <span className="text-[11px] font-medium text-slate-400">
              Học không giới hạn
            </span>
          </div>
        </div>

        {/* Description */}
        <p className="text-[11px] text-slate-300 leading-relaxed mt-3">
          Mở khóa phụ đề song ngữ, AI phân tích ngữ pháp và flashcards không giới
          hạn.
        </p>

        {/* Upgrade CTA Button */}
        <Link
          href="/subscription"
          onClick={onUpgrade}
          className="w-full mt-3.5 py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#E8A33D] to-amber-500 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-[#E8A33D]/20 active:scale-[0.98] transition-all"
        >
          <span>Nâng cấp ngay</span>
          <Crown className="w-3.5 h-3.5 fill-slate-950" />
        </Link>
      </div>
    </div>
  );
}

