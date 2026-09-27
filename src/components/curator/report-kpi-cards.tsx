import React from "react";
import { ReportMetrics } from "@/types/curator";

interface ReportKpiCardsProps {
  metrics: ReportMetrics;
}

export function ReportKpiCards({ metrics }: ReportKpiCardsProps) {
  return (
    <section
      aria-label="Thống kê trung tâm báo cáo phụ đề"
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
    >
      {/* Card 1: Chờ xử lý */}
      <div className="bg-white dark:bg-[#131c24] border border-slate-200/80 dark:border-slate-800/80 rounded-2xl p-5 transition-shadow hover:shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Chờ thẩm định
          </span>
          {metrics.urgentCount > 0 && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#E8A33D]/15 text-[#b8761a] dark:text-[#E8A33D] border border-[#E8A33D]/30 animate-pulse">
              {metrics.urgentCount} Khẩn cấp
            </span>
          )}
        </div>
        <div className="mt-3 flex items-baseline gap-2">
          <span className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
            {metrics.pendingCount}
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            báo cáo tồn đọng
          </span>
        </div>
        <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
          Ý kiến học viên về sai lệch phụ đề, timing hoặc ngữ nghĩa.
        </p>
      </div>

      {/* Card 2: Đã tiếp thu & sửa đổi */}
      <div className="bg-white dark:bg-[#131c24] border border-slate-200/80 dark:border-slate-800/80 rounded-2xl p-5 transition-shadow hover:shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Đã sửa đổi phụ đề
          </span>
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7da78c] border border-[#5B8267]/20">
            {metrics.acceptanceRatePercent}% Chấp thuận
          </span>
        </div>
        <div className="mt-3 flex items-baseline gap-2">
          <span className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
            {metrics.acceptedCount}
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            phụ đề chuẩn hóa
          </span>
        </div>
        <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
          Đã đồng bộ lại phụ đề video và cập nhật vào kho tri thức.
        </p>
      </div>

      {/* Card 3: Từ chối / Giữ nguyên */}
      <div className="bg-white dark:bg-[#131c24] border border-slate-200/80 dark:border-slate-800/80 rounded-2xl p-5 transition-shadow hover:shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Từ chối / Giữ nguyên
          </span>
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
            Không hợp lệ
          </span>
        </div>
        <div className="mt-3 flex items-baseline gap-2">
          <span className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
            {metrics.rejectedCount}
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            phản ánh
          </span>
        </div>
        <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
          Báo cáo do học viên hiểu nhầm ngữ cảnh hoặc sai quy chuẩn.
        </p>
      </div>

      {/* Card 4: Tốc độ phản hồi trung bình */}
      <div className="bg-white dark:bg-[#131c24] border border-slate-200/80 dark:border-slate-800/80 rounded-2xl p-5 transition-shadow hover:shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Tốc độ xử lý TB
          </span>
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#2E90D9]/10 text-[#2E90D9] border border-[#2E90D9]/20">
            SLA &lt; 4h
          </span>
        </div>
        <div className="mt-3 flex items-baseline gap-2">
          <span className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
            {metrics.avgResolutionTimeHours}
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            giờ / báo cáo
          </span>
        </div>
        <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
          Thời gian trung bình từ lúc tiếp nhận đến khi cập nhật phụ đề.
        </p>
      </div>
    </section>
  );
}
