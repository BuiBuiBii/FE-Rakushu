"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Sparkles, BookCheck, ShieldCheck } from "lucide-react";
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CuratorOovAnalyticsDto } from "@/types/curator-analytics";

interface OovAnalyticsChartCardProps {
  analytics: CuratorOovAnalyticsDto;
}

function formatShortDate(iso: string): string {
  const parts = iso.split("-");
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}`;
}

export function OovAnalyticsChartCard({ analytics }: OovAnalyticsChartCardProps) {
  const {
    totalDetected,
    approvedCount,
    rejectedCount,
    aiPrecisionRate,
    trend,
    byCategory,
  } = analytics;

  const chartData = trend.map((pt) => ({
    ...pt,
    shortDate: formatShortDate(pt.date),
  }));

  return (
    <div className="rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-2xs space-y-4">
      {/* 1. Header Card */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800/80">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm sm:text-base font-bold text-[#2D3436] dark:text-slate-100">
              Thích ứng Từ mới OOV & Độ chính xác AI
            </h2>
            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
              Flow 4 · OovDetected
            </span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Tỷ lệ từ lóng thực tế được phê duyệt vào từ điển vs lỗi nghe nhầm của Whisper ASR bị lọc bỏ
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-[#5B8267]/15 text-[#3d654a] dark:bg-[#5B8267]/25 dark:text-[#7da78c] border border-[#5B8267]/25">
            <Sparkles className="w-3.5 h-3.5" />
            Độ chính xác AI: {aiPrecisionRate}%
          </span>
          <Link
            href="/curator/oov-queue"
            className="text-xs font-semibold text-[#5B8267] dark:text-[#7da78c] hover:underline flex items-center gap-1"
          >
            <span>Hàng đợi OOV</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* 2. Grid 2 Cột: Biểu đồ Trend OOV (7 col) & Phân bổ theo Thể loại video (5 col) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* CỘT TRÁI (7/12): ComposedChart OOV Trend */}
        <div className="lg:col-span-7 flex flex-col justify-between space-y-3">
          <div className="rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800/80 p-3 sm:p-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-700 dark:text-slate-300">
                Xu hướng phát hiện & thẩm định từ mới theo ngày
              </span>
              <div className="flex items-center gap-3 text-[11px]">
                <div className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-sm bg-sky-500" />
                  <span className="text-slate-500 dark:text-slate-400">Phát hiện</span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#5B8267]" />
                  <span className="text-slate-500 dark:text-slate-400">Đã duyệt</span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-sm bg-amber-500" />
                  <span className="text-slate-500 dark:text-slate-400">Lọc bỏ</span>
                </div>
              </div>
            </div>

            <div className="h-44 w-full pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#94a3b825" />
                  <XAxis
                    dataKey="shortDate"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 11, fill: "#94a3b8" }}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 11, fill: "#94a3b8" }}
                    allowDecimals={false}
                  />
                  <RechartsTooltip
                    contentStyle={{
                      backgroundColor: "#1e293b",
                      borderColor: "#334155",
                      borderRadius: "0.5rem",
                      fontSize: "12px",
                      color: "#f8fafc",
                    }}
                  />
                  <Bar dataKey="detectedCount" name="Phát hiện" fill="#0EA5E9" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="asrArtifactsFiltered" name="Lỗi nghe nhầm lọc bỏ" fill="#F59E0B" radius={[4, 4, 0, 0]} />
                  <Line
                    type="monotone"
                    dataKey="approvedCount"
                    name="Duyệt vào từ điển"
                    stroke="#5B8267"
                    strokeWidth={2.5}
                    dot={{ fill: "#5B8267", r: 3 }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* 3 Metric Cards */}
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="p-2 sm:p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800/80">
              <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium block">
                Tổng phát hiện
              </span>
              <span className="text-sm sm:text-base font-extrabold font-mono text-sky-600 dark:text-sky-400">
                {totalDetected} từ
              </span>
            </div>
            <div className="p-2 sm:p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800/80">
              <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium block">
                Đã duyệt vào từ điển
              </span>
              <span className="text-sm sm:text-base font-extrabold font-mono text-[#5B8267] dark:text-emerald-400">
                {approvedCount} từ
              </span>
            </div>
            <div className="p-2 sm:p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800/80">
              <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium block">
                Lọc bỏ (Hallucination)
              </span>
              <span className="text-sm sm:text-base font-extrabold font-mono text-amber-600 dark:text-amber-400">
                {rejectedCount} từ
              </span>
            </div>
          </div>
        </div>

        {/* CỘT PHẢI (5/12): Phân bổ Từ mới theo Thể loại video */}
        <div className="lg:col-span-5 flex flex-col justify-between space-y-3">
          <div className="rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800/80 p-3 sm:p-3.5 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-700 dark:text-slate-300">
                Phân bổ từ mới theo Thể loại video
              </span>
              <span className="text-[10px] text-slate-400 font-mono">content.categories</span>
            </div>

            <div className="space-y-2 pt-1">
              {byCategory.map((cat) => (
                <div key={cat.categoryCode} className="space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-700 dark:text-slate-300 font-medium truncate">
                      {cat.categoryName}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0 tabular-nums">
                      <span className="font-bold text-slate-900 dark:text-white">{cat.count} từ</span>
                      <span className="text-slate-400">({cat.percentage}%)</span>
                    </div>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      style={{ width: `${cat.percentage}%`, backgroundColor: cat.color }}
                      className="h-full rounded-full"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Ghi chú ngữ nghĩa */}
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/40 border border-slate-200/80 dark:border-slate-800/80 flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-400">
            <BookCheck className="w-4 h-4 text-[#5B8267] shrink-0 mt-0.5" />
            <p className="text-[11px] leading-relaxed">
              Các video thể loại <strong>Anime & Vlog</strong> đóng góp 67% số lượng từ lóng hiện đại mới phát hiện. Sau khi Curator duyệt, từ vựng sẽ tự động lập chỉ mục tra cứu FTS5.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
