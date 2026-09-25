import React from "react";
import { OovMetrics } from "@/types/curator";

interface OovKpiCardsProps {
  metrics: OovMetrics;
}

export function OovKpiCards({ metrics }: OovKpiCardsProps) {
  return (
    <section aria-label="Thống kê hàng đợi OOV" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Card 1: Chờ kiểm định */}
      <div className="bg-white dark:bg-[#131c24] border border-slate-200/80 dark:border-slate-800/80 rounded-2xl p-5 transition-shadow hover:shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Chờ thẩm định
          </span>
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-[#E8A33D] border border-[#E8A33D]/25">
            Cần xử lý
          </span>
        </div>
        <div className="mt-3 flex items-baseline gap-2">
          <span className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
            {metrics.totalPending}
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            ứng viên từ vựng
          </span>
        </div>
        <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
          Trích xuất từ 6 video vừa xử lý qua Whisper & GiNZA.
        </p>
      </div>

      {/* Card 2: Độ chính xác AI */}
      <div className="bg-white dark:bg-[#131c24] border border-slate-200/80 dark:border-slate-800/80 rounded-2xl p-5 transition-shadow hover:shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Độ chính xác AI
          </span>
          <span className="text-[11px] font-bold text-[#5B8267] dark:text-[#7da78c]">
            Mục tiêu &gt; 85%
          </span>
        </div>
        <div className="mt-3 flex items-baseline gap-2">
          <span className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
            {metrics.aiPrecisionRate}%
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            tỷ lệ khớp slang thực
          </span>
        </div>
        {/* Subtle Progress Bar */}
        <div className="mt-3 w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
          <div
            className="bg-[#5B8267] h-full rounded-full transition-all duration-500"
            style={{ width: `${Math.min(100, metrics.aiPrecisionRate)}%` }}
          />
        </div>
      </div>

      {/* Card 3: Đã duyệt tuần này */}
      <div className="bg-white dark:bg-[#131c24] border border-slate-200/80 dark:border-slate-800/80 rounded-2xl p-5 transition-shadow hover:shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Đã nạp từ điển tuần này
          </span>
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#5B8267]/10 text-[#5B8267] dark:text-[#7da78c] border border-[#5B8267]/20">
            FTS5 Synced
          </span>
        </div>
        <div className="mt-3 flex items-baseline gap-2">
          <span className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
            {metrics.approvedThisWeek}
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            mục từ mới
          </span>
        </div>
        <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
          Người học có thể tra cứu tức thì (&lt; 200ms) trên video.
        </p>
      </div>

      {/* Card 4: Tạp âm ASR đã lọc */}
      <div className="bg-white dark:bg-[#131c24] border border-slate-200/80 dark:border-slate-800/80 rounded-2xl p-5 transition-shadow hover:shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Lỗi nghe nhầm (ASR Artifacts)
          </span>
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
            Đã chặn
          </span>
        </div>
        <div className="mt-3 flex items-baseline gap-2">
          <span className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
            {metrics.asrArtifactsFiltered}
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            ảo giác / tiếng ồn
          </span>
        </div>
        <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
          Loại bỏ khỏi từ điển để tránh gây hiểu nhầm cho học viên.
        </p>
      </div>
    </section>
  );
}
