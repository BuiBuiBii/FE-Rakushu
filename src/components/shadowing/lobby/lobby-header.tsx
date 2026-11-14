"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Users2, Plus, RefreshCw, ArrowRight, ShieldCheck, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

interface LobbyHeaderProps {
  onRefresh: () => void;
  isRefreshing?: boolean;
  onQuickEnter: (sessionId: string) => void;
  pendingCount?: number;
}

export function LobbyHeader({
  onRefresh,
  isRefreshing = false,
  onQuickEnter,
  pendingCount = 0,
}: LobbyHeaderProps) {
  const [quickCode, setQuickCode] = useState("");

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickCode.trim();
    if (trimmed) {
      onQuickEnter(trimmed);
    }
  };

  return (
    <div className="relative overflow-hidden rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm p-6 sm:p-8">
      {/* Background Accent Gradients */}
      <div className="absolute top-0 right-0 -mt-12 -mr-12 w-96 h-96 bg-[#5B8267]/10 dark:bg-[#5B8267]/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-1/3 -mb-12 w-64 h-64 bg-emerald-500/10 dark:bg-emerald-500/5 rounded-full blur-2xl pointer-events-none" />

      <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        {/* Left: Title & Description */}
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#5B8267]/10 dark:bg-[#5B8267]/20 border border-[#5B8267]/20 text-[#5B8267] dark:text-emerald-400 text-xs font-semibold">
            <Users2 className="w-3.5 h-3.5" />
            <span>Luyện nói phân vai theo nhóm</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
            Sảnh chờ Luyện tập Shadowing
          </h1>

          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Hóa thân vào các nhân vật trong video, kết hợp cùng các bạn học khác để luân phiên luyện nói theo mạch hội thoại thời gian thực.
          </p>
        </div>

        {/* Right: Actions */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {/* Quick Room Code Form */}
          <form onSubmit={handleQuickSubmit} className="flex items-center gap-2">
            <input
              type="text"
              value={quickCode}
              onChange={(e) => setQuickCode(e.target.value)}
              placeholder="Nhập mã phòng..."
              className="px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-750 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#5B8267] focus:border-transparent transition-all w-44 sm:w-52"
            />
            <button
              type="submit"
              disabled={!quickCode.trim()}
              className="px-3.5 py-2 rounded-xl text-sm font-semibold text-white bg-[#5B8267] hover:bg-[#476952] disabled:opacity-40 disabled:cursor-not-allowed transition-all inline-flex items-center gap-1 shadow-sm shrink-0"
            >
              <span>Vào</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Refresh Button */}
          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="p-2 sm:px-3 sm:py-2 rounded-xl text-sm font-medium border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800/60 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-all inline-flex items-center justify-center gap-1.5 shrink-0"
            title="Làm mới danh sách"
          >
            <RefreshCw className={cn("w-4 h-4 text-slate-500", isRefreshing && "animate-spin")} />
            <span className="hidden sm:inline">Làm mới</span>
          </button>

          {/* Create Room Button */}
          <Link
            href="/shadowing/create"
            className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-[#5B8267] hover:bg-[#476952] shadow-sm hover:shadow transition-all inline-flex items-center justify-center gap-1.5 shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Tạo phòng mới</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

