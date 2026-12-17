"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import {
  MessageSquareQuote,
  ArrowRight,
  Inbox,
  BarChart3,
  CheckCircle2,
  TrendingUp,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
} from "recharts";
import { CuratorReportsAnalyticsDto } from "@/types/curator-dashboard";
import { formatCategoryVietnamese } from "@/lib/curation-helpers";
import { cn } from "@/lib/utils";

interface ReportAnalyticsSectionProps {
  analytics: CuratorReportsAnalyticsDto;
  periodDays: number;
}

const CATEGORY_LABELS: Record<string, string> = {
  Mistranslation: "Sai nghĩa từ vựng",
  SubtitleTranslationError: "Lệch phụ đề / câu thoại",
  WrongAnswerKey: "Lỗi câu hỏi Quiz",
  AudioVideoSync: "Lệch âm thanh",
  IncorrectMatching: "Gán sai ngữ cảnh",
  Oov: "Từ mới (OOV)",
  WrongSpeaker: "Gắn sai nhân vật",
  ShadowingReevaluation: "Đánh giá lại Shadowing",
  GrammarError: "Lỗi ngữ pháp",
  Typo: "Lỗi chính tả",
  Other: "Lỗi khác",
};

const STATUS_LABELS: Record<string, string> = {
  Pending: "Chờ duyệt",
  InReview: "Đang xem",
  Resolved: "Đã xong",
  Dismissed: "Bỏ qua",
};

const TARGET_TYPE_LABELS: Record<string, string> = {
  TranscriptSegment: "Câu thoại",
  LearningUnit: "Đơn vị học",
  BankQuestion: "Câu hỏi Quiz",
  ShadowingAttempt: "Luyện Shadowing",
};

function formatAgeLabel(ageHours: number): string {
  if (ageHours < 1) return "< 1h";
  if (ageHours < 24) return `${Math.round(ageHours)}h trước`;
  return `${Math.floor(ageHours / 24)} ngày trước`;
}

export function ReportAnalyticsSection({
  analytics,
  periodDays,
}: ReportAnalyticsSectionProps) {
  const [isMounted, setIsMounted] = useState<boolean>(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const dailyTrendData = useMemo(() => {
    return (analytics.dailyTrend ?? []).map((point) => ({
      date: point.label,
      fullDate: point.date,
      newCount: point.createdCount,
      resolvedCount: point.closedCount ?? point.resolvedCount,
      strictResolvedCount: point.resolvedCount,
      dismissedCount: point.dismissedCount ?? 0,
    }));
  }, [analytics.dailyTrend]);

  const maxVal = useMemo(() => {
    if (dailyTrendData.length === 0) return 5;
    const maxNumber = Math.max(
      ...dailyTrendData.map((d) => Math.max(d.newCount, d.resolvedCount)),
      3
    );
    return maxNumber < 5 ? 5 : maxNumber + 2;
  }, [dailyTrendData]);

  const priorityReports = useMemo(() => {
    return (analytics.priorityReports ?? []).slice(0, 4);
  }, [analytics.priorityReports]);

  const xAxisInterval = periodDays <= 7 ? 0 : periodDays <= 30 ? 4 : 14;

  return (
    <div className="space-y-2.5">
      {/* Tiêu đề Phần: Báo cáo lỗi từ học viên */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-0.5">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center font-bold shrink-0">
            <MessageSquareQuote className="w-4.5 h-4.5" />
          </div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight">
            Báo cáo lỗi từ học viên
          </h2>
        </div>
      </div>

      {/* 2 THẺ TÁCH RỜI: TRÁI 60% + PHẢI 40% */}
      <div className="grid grid-cols-1 lg:grid-cols-10 gap-3.5 sm:gap-4 items-stretch">
        {/* THẺ TRÁI (60%): TỔNG QUAN & BIỂU ĐỒ XU HƯỚNG THEO NGÀY */}
        <section className="lg:col-span-6 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-2xs flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800/80 flex-wrap">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-[#5B8267] dark:text-[#b5dec0] shrink-0" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                  Tổng quan xử lý báo cáo
                </h3>
              </div>
              <div className="flex items-center gap-2">
                {analytics.dismissedCount > 0 && (
                  <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-[#0e161e]/60 border border-slate-200/60 dark:border-slate-800 px-2 py-0.5 rounded-full">
                    Bỏ qua: {analytics.dismissedCount}
                  </span>
                )}
                <span className="text-xs font-mono font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-full">
                  Tổng: {analytics.totalReports} báo cáo
                </span>
              </div>
            </div>

            {/* 1. Bốn chỉ số trạng thái & SLA */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
              <div className="p-2.5 sm:p-3 rounded-xl bg-slate-50 dark:bg-[#0e161e]/60 border border-slate-200/60 dark:border-slate-800/60">
                <span className="text-xs text-slate-500 dark:text-slate-400 block font-medium">Đã giải quyết</span>
                <span className="text-xl font-black font-mono text-[#5B8267] dark:text-[#b5dec0] block my-0.5 tabular-nums">
                  {analytics.resolvedCount}
                </span>
                <span className="text-[11px] text-slate-400">
                  +{analytics.periodResolvedCount} trong {periodDays}n · Đã đóng:{" "}
                  {analytics.periodClosedCount ?? analytics.periodResolvedCount}
                </span>
              </div>

              <div className="p-2.5 sm:p-3 rounded-xl bg-slate-50 dark:bg-[#0e161e]/60 border border-slate-200/60 dark:border-slate-800/60">
                <span className="text-xs text-slate-500 dark:text-slate-400 block font-medium">Đang xử lý</span>
                <span className="text-xl font-black font-mono text-sky-600 dark:text-sky-400 block my-0.5 tabular-nums">
                  {analytics.inReviewCount}
                </span>
                <span className="text-[11px] text-slate-400">đang xem</span>
              </div>

              <div className="p-2.5 sm:p-3 rounded-xl bg-slate-50 dark:bg-[#0e161e]/60 border border-slate-200/60 dark:border-slate-800/60">
                <span className="text-xs text-slate-500 dark:text-slate-400 block font-medium">Chờ tiếp nhận</span>
                <span className="text-xl font-black font-mono text-rose-600 dark:text-rose-400 block my-0.5 tabular-nums">
                  {analytics.pendingCount}
                </span>
                <span className="text-[11px] text-slate-400">
                  +{analytics.periodNewCount} mới ({periodDays}n)
                </span>
              </div>

              <div className="p-2.5 sm:p-3 rounded-xl bg-slate-50 dark:bg-[#0e161e]/60 border border-slate-200/60 dark:border-slate-800/60">
                <span
                  className="text-xs text-slate-500 dark:text-slate-400 block font-medium truncate"
                  title="Thời gian xử lý trung bình của báo cáo đóng trong kỳ"
                >
                  Thời gian xử lý
                </span>
                <span className="text-xl font-black font-mono text-amber-600 dark:text-amber-400 block my-0.5 tabular-nums">
                  {analytics.avgResolutionHours != null ? `${analytics.avgResolutionHours}h` : "—"}
                </span>
                <span className="text-[11px] text-slate-400" title="Thời gian xử lý trung bình của báo cáo đóng trong kỳ">
                  TB báo cáo đóng ({periodDays}n)
                </span>
              </div>
            </div>

            {/* 2. BIỂU ĐỒ XU HƯỚNG TIẾP NHẬN & ĐÓNG BÁO CÁO THEO NGÀY */}
            <div className="p-3.5 rounded-xl bg-slate-50/80 dark:bg-[#0e161e]/60 border border-slate-200/60 dark:border-slate-800/60 space-y-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1.5">
                  <TrendingUp className="w-3.5 h-3.5 text-[#5B8267] dark:text-[#b5dec0] shrink-0" />
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    Xu hướng tiếp nhận &amp; đóng báo cáo ({periodDays} ngày qua)
                  </span>
                </div>
                <div className="flex items-center gap-3 text-[11px]">
                  <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 font-medium">
                    <span className="w-2 h-2 rounded-full bg-rose-500" />
                    <span>Mới nhận</span>
                  </span>
                  <span
                    className="inline-flex items-center gap-1 text-[#5B8267] dark:text-[#b5dec0] font-medium"
                    title="Đã đóng gồm cả báo cáo Đã giải quyết và Bỏ qua"
                  >
                    <span className="w-2 h-2 rounded-full bg-[#6b9678]" />
                    <span>Đã đóng (Giải quyết + Bỏ qua)</span>
                  </span>
                </div>
              </div>

              <div className="w-full h-44 sm:h-48 pt-1">
                {isMounted ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={dailyTrendData}
                      margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient id="colorNewReports" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#F43F5E" stopOpacity={0.25} />
                          <stop offset="95%" stopColor="#F43F5E" stopOpacity={0.0} />
                        </linearGradient>
                        <linearGradient id="colorResolvedReports" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#6b9678" stopOpacity={0.28} />
                          <stop offset="95%" stopColor="#6b9678" stopOpacity={0.0} />
                        </linearGradient>
                      </defs>

                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="#94A3B8"
                        opacity={0.15}
                        vertical={false}
                      />

                      <XAxis
                        dataKey="date"
                        interval={xAxisInterval}
                        stroke="#94A3B8"
                        fontSize={10}
                        tickLine={false}
                        axisLine={{ stroke: "#94A3B8", opacity: 0.2 }}
                      />

                      <YAxis
                        stroke="#94A3B8"
                        fontSize={10}
                        tickLine={false}
                        axisLine={{ stroke: "#94A3B8", opacity: 0.2 }}
                        domain={[0, maxVal]}
                        allowDecimals={false}
                        width={36}
                      />

                      <RechartsTooltip
                        content={({ active, payload, label }) => {
                          if (active && payload && payload.length) {
                            const newCount = payload.find((p) => p.dataKey === "newCount")?.value ?? 0;
                            const resolvedCount = payload.find((p) => p.dataKey === "resolvedCount")?.value ?? 0;
                            return (
                              <div className="rounded-xl bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 p-2.5 shadow-lg text-xs space-y-1 z-50">
                                <p className="font-bold text-slate-800 dark:text-slate-200 border-b border-slate-100 dark:border-slate-800 pb-1">
                                  Ngày {label}
                                </p>
                                <div className="flex items-center justify-between gap-3 text-rose-600 dark:text-rose-400">
                                  <span className="flex items-center gap-1.5">
                                    <span className="w-2 h-2 rounded-full bg-rose-500" />
                                    <span>Mới nhận:</span>
                                  </span>
                                  <span className="font-mono font-bold">{newCount}</span>
                                </div>
                                <div className="flex items-center justify-between gap-3 text-[#5B8267] dark:text-[#b5dec0]">
                                  <span className="flex items-center gap-1.5">
                                    <span className="w-2 h-2 rounded-full bg-[#6b9678]" />
                                    <span>Đã xử lý:</span>
                                  </span>
                                  <span className="font-mono font-bold">{resolvedCount}</span>
                                </div>
                              </div>
                            );
                          }
                          return null;
                        }}
                      />

                      <Area
                        type="monotone"
                        dataKey="newCount"
                        name="Mới nhận"
                        stroke="#F43F5E"
                        strokeWidth={2}
                        fillOpacity={1}
                        fill="url(#colorNewReports)"
                        dot={periodDays <= 14 ? { r: 2.5, fill: "#F43F5E", strokeWidth: 1, stroke: "#ffffff" } : false}
                        activeDot={{ r: 4.5, fill: "#F43F5E", stroke: "#ffffff", strokeWidth: 2 }}
                      />

                      <Area
                        type="monotone"
                        dataKey="resolvedCount"
                        name="Đã xử lý"
                        stroke="#6b9678"
                        strokeWidth={2}
                        fillOpacity={1}
                        fill="url(#colorResolvedReports)"
                        dot={periodDays <= 14 ? { r: 2.5, fill: "#6b9678", strokeWidth: 1, stroke: "#ffffff" } : false}
                        activeDot={{ r: 4.5, fill: "#6b9678", stroke: "#ffffff", strokeWidth: 2 }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="w-full h-full bg-slate-100 dark:bg-slate-800/40 rounded-lg animate-pulse" />
                )}
              </div>
            </div>
          </div>
        </section>

        {/* THẺ PHẢI (40%): HÀNG ĐỢI KHIẾU NẠI CẦN XỬ LÝ */}
        <section className="lg:col-span-4 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-2xs flex flex-col justify-between space-y-3">
          <div className="space-y-3">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800/80">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#5B8267] dark:text-emerald-400 shrink-0" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                  Khiếu nại cần xử lý
                </h3>
              </div>
              <span className="text-xs font-mono text-slate-500 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full">
                {analytics.unresolvedReportsCount ?? analytics.pendingCount + analytics.inReviewCount} tồn đọng
              </span>
            </div>

            {priorityReports.length === 0 ? (
              <div className="py-12 flex flex-col items-center justify-center text-center p-3">
                <div className="w-9 h-9 rounded-full bg-[#5B8267]/12 dark:bg-[#5B8267]/25 border border-transparent dark:border-[#7da78c]/45 flex items-center justify-center text-[#5B8267] dark:text-[#b5dec0] mb-2">
                  <Inbox className="w-4.5 h-4.5" />
                </div>
                <p className="text-xs font-bold text-slate-600 dark:text-slate-400">
                  Không có khiếu nại tồn đọng
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Tất cả báo cáo lỗi từ học viên đã được tiếp nhận và xử lý.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {priorityReports.map((r) => {
                  const categoryLabel =
                    CATEGORY_LABELS[r.category] ||
                    formatCategoryVietnamese(r.category);
                  const isPending = r.status === "Pending";
                  const isInReview = r.status === "InReview";
                  const statusLabel = STATUS_LABELS[r.status] || r.status;
                  const targetTypeLabel = TARGET_TYPE_LABELS[r.targetType] || r.targetType;
                  const previewText =
                    r.targetPreview || r.latestFeedback || `${targetTypeLabel} • #${r.targetId.substring(0, 8)}`;

                  return (
                    <div
                      key={r.id}
                      className={cn(
                        "rounded-xl border p-3 transition-all text-xs flex flex-col justify-between gap-2",
                        isPending
                          ? "bg-rose-50/20 dark:bg-rose-950/15 border-rose-200/70 dark:border-rose-900/40"
                          : isInReview
                          ? "bg-sky-50/20 dark:bg-sky-950/15 border-sky-200/70 dark:border-sky-900/40"
                          : "bg-slate-50/60 dark:bg-[#0e161e]/40 border-slate-200/70 dark:border-slate-800/70"
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="font-mono text-[10px] text-slate-400 bg-white dark:bg-[#151f28] px-1.5 py-0.5 rounded border border-slate-200/60 dark:border-slate-800/60">
                            #{r.id.substring(0, 8)}
                          </span>
                          <span
                            className={cn(
                              "px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0",
                              isPending && "bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400 border border-rose-200/70",
                              isInReview && "bg-sky-50 text-sky-600 dark:bg-sky-950/50 dark:text-sky-400 border border-sky-200/70"
                            )}
                          >
                            {statusLabel}
                          </span>
                          <span className="text-[10px] text-slate-400 truncate">
                            {formatAgeLabel(r.ageHours)}
                          </span>
                        </div>

                        <Link
                          href={`/curator/reports?reportId=${r.id}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#5B8267] hover:bg-[#476852] text-white font-bold text-[11px] shadow-2xs transition-colors shrink-0"
                        >
                          <span>Xử lý</span>
                          <ArrowRight className="w-3 h-3" />
                        </Link>
                      </div>

                      <div className="space-y-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-slate-800 dark:text-slate-200 text-xs truncate">
                            {categoryLabel}
                          </span>
                          <span className="text-[10px] font-mono text-slate-400 shrink-0">
                            {targetTypeLabel} • {r.reportCount} lượt
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
                          {previewText}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80">
            <Link
              href="/curator/reports"
              className="w-full inline-flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-[#5B8267] hover:bg-[#476852] text-white text-xs font-bold transition-all shadow-2xs cursor-pointer"
            >
              <Inbox className="w-3.5 h-3.5" />
              <span>Mở hòm thư báo cáo</span>
              <ArrowRight className="w-3 h-3 ml-auto sm:ml-0" />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
