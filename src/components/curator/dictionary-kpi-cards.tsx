import React from "react";
import { DictionaryMetrics } from "@/types/curator";

interface DictionaryKpiCardsProps {
  metrics: DictionaryMetrics;
}

export function DictionaryKpiCards({ metrics }: DictionaryKpiCardsProps) {
  return (
    <section aria-label="Thống kê kho tri thức từ điển" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Card 1: Tổng mục từ bổ sung */}
      <div className="bg-white dark:bg-[#131c24] border border-slate-200/80 dark:border-slate-800/80 rounded-2xl p-5 transition-shadow hover:shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Kho từ điển bổ sung
          </span>
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#5B8267]/10 text-[#5B8267] dark:text-[#7da78c] border border-[#5B8267]/20">
            Đang hoạt động
          </span>
        </div>
        <div className="mt-3 flex items-baseline gap-2">
          <span className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
            {metrics.totalEntries}
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            mục từ &amp; slang
          </span>
        </div>
        <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
          Gồm tiếng lóng hiện đại, phương ngữ và từ mới ngoài JMDict.
        </p>
      </div>

      {/* Card 2: Lượt tra cứu tích lũy */}
      <div className="bg-white dark:bg-[#131c24] border border-slate-200/80 dark:border-slate-800/80 rounded-2xl p-5 transition-shadow hover:shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Lượt tra cứu tích lũy
          </span>
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#2E90D9]/10 text-[#2E90D9] border border-[#2E90D9]/20">
            Flow 2
          </span>
        </div>
        <div className="mt-3 flex items-baseline gap-2">
          <span className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
            {metrics.totalLearnerLookups.toLocaleString()}
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            lượt từ học viên
          </span>
        </div>
        <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
          Tra cứu trực tiếp trên video phụ đề tương tác thông minh.
        </p>
      </div>

      {/* Card 3: Từ lóng hot nhất */}
      <div className="bg-white dark:bg-[#131c24] border border-slate-200/80 dark:border-slate-800/80 rounded-2xl p-5 transition-shadow hover:shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Từ tra nhiều nhất tuần
          </span>
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-[#E8A33D] border border-amber-500/25">
            Hot Trend
          </span>
        </div>
        <div className="mt-3 flex items-baseline gap-2">
          <span className="font-japanese text-2xl font-black text-slate-900 dark:text-white tracking-normal">
            {metrics.mostSearchedWord.token}
          </span>
          <span className="font-japanese text-xs text-slate-500 dark:text-slate-400">
            【{metrics.mostSearchedWord.reading}】
          </span>
        </div>
        <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
          Được học viên tra cứu <strong>{metrics.mostSearchedWord.count}</strong> lần trong 7 ngày qua.
        </p>
      </div>

      {/* Card 4: Chỉ mục SQLite FTS5 */}
      <div className="bg-white dark:bg-[#131c24] border border-slate-200/80 dark:border-slate-800/80 rounded-2xl p-5 transition-shadow hover:shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Chỉ mục SQLite FTS5
          </span>
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7da78c] border border-[#5B8267]/30">
            ● 100% Synced
          </span>
        </div>
        <div className="mt-3 flex items-baseline gap-2">
          <span className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
            {metrics.fts5LatencyMs}ms
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            độ trễ phản hồi
          </span>
        </div>
        <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
          Tìm kiếm toàn văn siêu tốc phục vụ tức thì khi click từ.
        </p>
      </div>
    </section>
  );
}
