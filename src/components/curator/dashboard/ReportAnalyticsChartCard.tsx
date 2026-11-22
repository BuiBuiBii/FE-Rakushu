"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import {
  Clock,
  ArrowRight,
  CheckCircle2,
  FileQuestion,
  BookA,
  Video,
  TrendingUp,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  CuratorDashboardResponse,
} from "@/types/curator-dashboard";
import { ReportTrendPointDto } from "@/types/curator-analytics";

interface ReportAnalyticsChartCardProps {
  funnel: CuratorDashboardResponse["reportFunnel"];
  avgResolutionHours: number;
  targetDistribution: CuratorDashboardResponse["targetTypeDistribution"];
  trendData: ReportTrendPointDto[];
}

const CATEGORY_DONUT_DATA = [
  { code: "TimestampDesync", label: "Lệch mốc thời gian", count: 14, percentage: 38.9, fill: "#2E90D9" },
  { code: "Mistranslation", label: "Sai nghĩa từ vựng", count: 10, percentage: 27.8, fill: "#5B8267" },
  { code: "WrongKanji", label: "Sai chữ Hán / Kanji", count: 6, percentage: 16.7, fill: "#E8A33D" },
  { code: "WrongAnswerKey", label: "Lỗi đáp án câu hỏi", count: 4, percentage: 11.1, fill: "#E11D48" },
  { code: "Other", label: "Khác", count: 2, percentage: 5.5, fill: "#94A3B8" },
];

export function ReportAnalyticsChartCard({
  funnel,
  avgResolutionHours,
  targetDistribution,
  trendData,
}: ReportAnalyticsChartCardProps) {
  const totalDonutReports = useMemo(
    () => CATEGORY_DONUT_DATA.reduce((sum, item) => sum + item.count, 0),
    []
  );

  return (
    <div className="rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-2xs space-y-4">
      {/* 1. Header Card */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800/80">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm sm:text-base font-bold text-[#2D3436] dark:text-slate-100">
              Phân tích & Xu hướng Báo cáo Lỗi
            </h2>
            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
              curation.reports
            </span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Biểu đồ xu hướng tiếp nhận sự cố theo thời gian & tỷ trọng danh mục lỗi
          </p>
        </div>
        <Link
          href="/curator/reports"
          className="text-xs font-semibold text-[#5B8267] dark:text-[#7da78c] hover:underline flex items-center gap-1 self-start sm:self-auto"
        >
          <span>Xem chi tiết danh sách</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* 2. Grid 2 Cột: Biểu đồ Xu hướng theo tuần (7 col) & Biểu đồ Donut Danh mục (5 col) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* CỘT TRÁI (7/12): Xu hướng theo tuần & SLA */}
        <div className="lg:col-span-7 flex flex-col justify-between space-y-3">
          {/* Biểu đồ Cột Xu hướng Báo cáo */}
          <div className="rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800/80 p-3 sm:p-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5 text-[#5B8267]" />
                Số lượng báo cáo mới vs Đã xử lý (theo tuần)
              </span>
              <div className="flex items-center gap-3 text-[11px]">
                <div className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-sm bg-sky-500" />
                  <span className="text-slate-500 dark:text-slate-400">Báo cáo mới</span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-sm bg-[#5B8267]" />
                  <span className="text-slate-500 dark:text-slate-400">Đã giải quyết</span>
                </div>
              </div>
            </div>

            {/* Recharts Bar Chart */}
            <div className="h-44 w-full pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={trendData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#94a3b825" />
                  <XAxis
                    dataKey="periodLabel"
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
                  <Bar dataKey="newReportsCount" name="Báo cáo mới" fill="#0EA5E9" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="resolvedReportsCount" name="Đã giải quyết" fill="#5B8267" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* SLA & Tiến độ Funnel */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            {/* Funnel (7 col) */}
            <div className="sm:col-span-7 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800/80 p-3 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-700 dark:text-slate-300">
                  Tỷ lệ giải quyết
                </span>
                <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                  {funnel.resolvedPercent}% Hoàn tất
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden flex">
                <div style={{ width: `${funnel.resolvedPercent}%` }} className="bg-emerald-500 h-full" />
                <div style={{ width: `${funnel.inReviewPercent}%` }} className="bg-sky-500 h-full" />
                <div style={{ width: `${funnel.pendingPercent}%` }} className="bg-rose-500 h-full" />
              </div>
              <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400 pt-0.5">
                <span>Resolved: <strong className="text-slate-700 dark:text-slate-200">{funnel.resolvedPercent}%</strong></span>
                <span>InReview: <strong className="text-slate-700 dark:text-slate-200">{funnel.inReviewPercent}%</strong></span>
                <span>Pending: <strong className="text-slate-700 dark:text-slate-200">{funnel.pendingPercent}%</strong></span>
              </div>
            </div>

            {/* SLA Box (5 col) */}
            <div className="sm:col-span-5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800/80 p-3 flex flex-col justify-between">
              <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                <Clock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span className="text-[10px] font-bold uppercase tracking-wider">
                  SLA Xử lý
                </span>
              </div>
              <div className="my-0.5">
                <span className="text-xl font-black font-mono text-emerald-700 dark:text-emerald-400">
                  {avgResolutionHours.toFixed(1)} <span className="text-xs font-semibold text-slate-500">giờ</span>
                </span>
              </div>
              <div className="text-[10px] text-emerald-700 dark:text-emerald-400 flex items-center gap-1 font-medium">
                <CheckCircle2 className="w-3 h-3 shrink-0" />
                <span>Đạt chuẩn cam kết (&lt; 6h)</span>
              </div>
            </div>
          </div>
        </div>

        {/* CỘT PHẢI (5/12): Donut Chart Danh mục & Target Type */}
        <div className="lg:col-span-5 flex flex-col justify-between space-y-3">
          {/* Donut Chart Phân bổ Danh mục lỗi */}
          <div className="rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800/80 p-3 sm:p-3.5 space-y-2">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
              Tỷ trọng danh mục báo cáo lỗi (category)
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-2">
              <div className="sm:col-span-5 relative h-32 flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={CATEGORY_DONUT_DATA}
                      dataKey="count"
                      nameKey="label"
                      cx="50%"
                      cy="50%"
                      innerRadius={36}
                      outerRadius={52}
                      paddingAngle={2}
                      strokeWidth={0}
                    >
                      {CATEGORY_DONUT_DATA.map((entry) => (
                        <Cell key={entry.code} fill={entry.fill} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-base font-extrabold font-mono text-slate-900 dark:text-white leading-none">
                    {totalDonutReports}
                  </span>
                  <span className="text-[9px] text-slate-400 mt-0.5">lỗi</span>
                </div>
              </div>

              {/* Legend */}
              <div className="sm:col-span-7 space-y-1">
                {CATEGORY_DONUT_DATA.map((cat) => (
                  <div key={cat.code} className="flex items-center justify-between text-[11px]">
                    <div className="flex items-center gap-1.5 truncate">
                      <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: cat.fill }} />
                      <span className="text-slate-600 dark:text-slate-300 truncate" title={cat.label}>
                        {cat.label}
                      </span>
                    </div>
                    <span className="font-mono text-slate-700 dark:text-slate-300 shrink-0 font-bold ml-1">
                      {cat.percentage}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Phân bổ theo 3 TargetType thật trong DB */}
          <div className="rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800/80 p-3 space-y-2">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
              Phân bổ theo đối tượng bị báo (target_type)
            </span>
            <div className="space-y-1.5 text-xs">
              <div>
                <div className="flex justify-between text-[11px] mb-0.5">
                  <span className="flex items-center gap-1 text-slate-600 dark:text-slate-300 font-medium">
                    <Video className="w-3 h-3 text-sky-500" />
                    LearningUnit (Từ vựng video)
                  </span>
                  <span className="font-mono font-bold text-sky-600 dark:text-sky-400">
                    {targetDistribution.learningUnitPercent}%
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div style={{ width: `${targetDistribution.learningUnitPercent}%` }} className="h-full bg-sky-500" />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-[11px] mb-0.5">
                  <span className="flex items-center gap-1 text-slate-600 dark:text-slate-300 font-medium">
                    <FileQuestion className="w-3 h-3 text-amber-500" />
                    BankQuestion (Câu hỏi Quiz)
                  </span>
                  <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                    {targetDistribution.bankQuestionPercent}%
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div style={{ width: `${targetDistribution.bankQuestionPercent}%` }} className="h-full bg-amber-500" />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-[11px] mb-0.5">
                  <span className="flex items-center gap-1 text-slate-600 dark:text-slate-300 font-medium">
                    <BookA className="w-3 h-3 text-purple-500" />
                    KnowledgeMeaning (Nghĩa từ vựng)
                  </span>
                  <span className="font-mono font-bold text-purple-600 dark:text-purple-400">
                    {targetDistribution.knowledgeMeaningPercent}%
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div style={{ width: `${targetDistribution.knowledgeMeaningPercent}%` }} className="h-full bg-purple-500" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
