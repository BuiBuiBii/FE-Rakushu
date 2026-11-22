"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import {
  MessageSquareQuote,
  Search,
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
import { CuratorReportsAnalytics } from "@/types/curator-dashboard";
import { CuratorReportSummaryDto } from "@/types/curation";
import { cn } from "@/lib/utils";

interface ReportAnalyticsSectionProps {
  analytics: CuratorReportsAnalytics;
  reports: CuratorReportSummaryDto[];
}

const CATEGORY_LABELS: Record<string, string> = {
  Mistranslation: "Sai nghĩa từ vựng",
  SubtitleTranslationError: "Lệch phụ đề / câu thoại",
  WrongAnswerKey: "Lỗi câu hỏi Quiz",
  AudioVideoSync: "Lệch âm thanh",
  IncorrectMatching: "Gán sai ngữ cảnh",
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

export function ReportAnalyticsSection({
  analytics,
  reports = [],
}: ReportAnalyticsSectionProps) {
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [isMounted, setIsMounted] = useState<boolean>(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const safeReports = useMemo(() => {
    return Array.isArray(reports) ? reports : [];
  }, [reports]);

  // Top các khiếu nại trong ngày (ưu tiên Chờ duyệt / Đang xem và lượt khiếu nại nhiều nhất)
  const topReports = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    let list = safeReports;
    if (q) {
      list = list.filter((r) => {
        const idMatch = r.id?.toLowerCase().includes(q) || (r as any).reportId?.toLowerCase().includes(q);
        const catMatch = r.category?.toLowerCase().includes(q) || (CATEGORY_LABELS[r.category] || "").toLowerCase().includes(q);
        const titleMatch = r.targetTitle?.toLowerCase().includes(q);
        const statusMatch = r.status?.toLowerCase().includes(q) || (STATUS_LABELS[r.status] || "").toLowerCase().includes(q);
        return idMatch || catMatch || titleMatch || statusMatch;
      });
    }
    const statusPriority: Record<string, number> = { Pending: 3, InReview: 2, Resolved: 1, Dismissed: 0 };
    return [...list]
      .sort((a, b) => {
        const pDiff = (statusPriority[b.status] ?? 0) - (statusPriority[a.status] ?? 0);
        if (pDiff !== 0) return pDiff;
        return (b.reportCount ?? 1) - (a.reportCount ?? 1);
      })
      .slice(0, 5);
  }, [safeReports, searchQuery]);

  // Tính toán dữ liệu xu hướng theo 7 ngày gần nhất từ các bản ghi thực tế
  const dailyTrendData = useMemo(() => {
    const days: Array<{
      date: string;
      fullDate: string;
      newCount: number;
      resolvedCount: number;
    }> = [];

    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split("T")[0];
      const displayLabel = `${d.getDate().toString().padStart(2, "0")}/${(d.getMonth() + 1).toString().padStart(2, "0")}`;

      days.push({
        date: displayLabel,
        fullDate: dateStr,
        newCount: 0,
        resolvedCount: 0,
      });
    }

    for (const r of safeReports) {
      if (r.createdAt) {
        const createdDate = new Date(r.createdAt).toISOString().split("T")[0];
        const match = days.find((item) => item.fullDate === createdDate);
        if (match) {
          match.newCount++;
        }
      }

      if (r.status === "Resolved" && (r.resolvedAt || (r as any).updatedAt)) {
        const resolvedDate = new Date(r.resolvedAt || (r as any).updatedAt).toISOString().split("T")[0];
        const match = days.find((item) => item.fullDate === resolvedDate);
        if (match) {
          match.resolvedCount++;
        }
      }
    }

    return days;
  }, [safeReports]);

  // Tìm giá trị max để scale trục Y hợp lý
  const maxVal = useMemo(() => {
    const maxNumber = Math.max(
      ...dailyTrendData.map((d) => Math.max(d.newCount, d.resolvedCount)),
      3
    );
    return maxNumber < 5 ? 5 : maxNumber + 2;
  }, [dailyTrendData]);

  return (
    <div className="space-y-2.5">
      {/* ── Tiêu đề Phần: Báo cáo lỗi từ học viên ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-0.5">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center font-bold shrink-0">
            <MessageSquareQuote className="w-4.5 h-4.5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight">
              Báo cáo lỗi từ học viên
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Theo dõi tiến độ tiếp nhận và xử lý các khiếu nại phát sinh từ người học
            </p>
          </div>
        </div>
      </div>

      {/* ── 2 THẺ TÁCH RỜI: TRÁI 60% (lg:col-span-6) + PHẢI 40% (lg:col-span-4) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-10 gap-3.5 sm:gap-4 items-stretch">
        {/* ========================================================================= */}
        {/* THẺ TRÁI (TỶ LỆ 6/10 = 60%): BẢNG TỔNG QUAN & BIỂU ĐỒ XU HƯỚNG THEO NGÀY  */}
        {/* ========================================================================= */}
        <section className="lg:col-span-6 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-2xs flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            {/* Header Thẻ Trái */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800/80">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-[#5B8267] dark:text-emerald-400 shrink-0" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                  Tổng quan xử lý báo cáo
                </h3>
              </div>
              <span className="text-xs font-mono font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-full">
                Tổng: {analytics.totalReports} báo cáo
              </span>
            </div>

            {/* 1. Bốn chỉ số trạng thái & thời gian xử lý trực quan gọn gàng */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
              <div className="p-2.5 sm:p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800/60">
                <span className="text-xs text-slate-500 dark:text-slate-400 block font-medium">Đã giải quyết</span>
                <span className="text-xl font-black font-mono text-emerald-600 dark:text-emerald-400 block my-0.5">
                  {analytics.resolvedCount}
                </span>
                <span className="text-[11px] text-slate-400">hoàn tất</span>
              </div>

              <div className="p-2.5 sm:p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800/60">
                <span className="text-xs text-slate-500 dark:text-slate-400 block font-medium">Đang xử lý</span>
                <span className="text-xl font-black font-mono text-sky-600 dark:text-sky-400 block my-0.5">
                  {analytics.inReviewCount}
                </span>
                <span className="text-[11px] text-slate-400">đang xem</span>
              </div>

              <div className="p-2.5 sm:p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800/60">
                <span className="text-xs text-slate-500 dark:text-slate-400 block font-medium">Chờ tiếp nhận</span>
                <span className="text-xl font-black font-mono text-rose-600 dark:text-rose-400 block my-0.5">
                  {analytics.pendingCount}
                </span>
                <span className="text-[11px] text-slate-400">chờ duyệt</span>
              </div>

              <div className="p-2.5 sm:p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800/60">
                <span className="text-xs text-slate-500 dark:text-slate-400 block font-medium truncate" title="Thời gian xử lý trung bình">
                  Thời gian xử lý
                </span>
                <span className="text-xl font-black font-mono text-amber-600 dark:text-amber-400 block my-0.5">
                  {analytics.avgResolutionHours !== null ? `${analytics.avgResolutionHours}h` : "0.0h"}
                </span>
                <span className="text-[11px] text-slate-400">trung bình</span>
              </div>
            </div>

            {/* 2. BIỂU ĐỒ ĐƯỜNG / MIỀN XU HƯỚNG TIẾP NHẬN & XỬ LÝ THEO NGÀY */}
            <div className="p-3.5 rounded-xl bg-slate-50/80 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800/60 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <TrendingUp className="w-3.5 h-3.5 text-[#5B8267] dark:text-emerald-400 shrink-0" />
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    Xu hướng tiếp nhận & giải quyết theo ngày
                  </span>
                </div>
                {/* Chú giải màu 2 đường */}
                <div className="flex items-center gap-3 text-[11px]">
                  <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 font-medium">
                    <span className="w-2 h-2 rounded-full bg-rose-500" />
                    <span>Mới nhận</span>
                  </span>
                  <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    <span>Đã xử lý</span>
                  </span>
                </div>
              </div>

              {/* Khung vẽ Recharts */}
              <div className="w-full h-44 sm:h-48 pt-1">
                {isMounted ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={dailyTrendData}
                      margin={{ top: 10, right: 10, left: -25, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient id="colorNewReports" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#F43F5E" stopOpacity={0.25} />
                          <stop offset="95%" stopColor="#F43F5E" stopOpacity={0.0} />
                        </linearGradient>
                        <linearGradient id="colorResolvedReports" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10B981" stopOpacity={0.25} />
                          <stop offset="95%" stopColor="#10B981" stopOpacity={0.0} />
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
                                <div className="flex items-center justify-between gap-3 text-emerald-600 dark:text-emerald-400">
                                  <span className="flex items-center gap-1.5">
                                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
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

                      {/* Miền và đường: Mới nhận (Đỏ rose) */}
                      <Area
                        type="monotone"
                        dataKey="newCount"
                        name="Mới nhận"
                        stroke="#F43F5E"
                        strokeWidth={2}
                        fillOpacity={1}
                        fill="url(#colorNewReports)"
                        dot={{ r: 2.5, fill: "#F43F5E", strokeWidth: 1, stroke: "#ffffff" }}
                        activeDot={{ r: 4.5, fill: "#F43F5E", stroke: "#ffffff", strokeWidth: 2 }}
                      />

                      {/* Miền và đường: Đã xử lý (Xanh emerald) */}
                      <Area
                        type="monotone"
                        dataKey="resolvedCount"
                        name="Đã xử lý"
                        stroke="#10B981"
                        strokeWidth={2}
                        fillOpacity={1}
                        fill="url(#colorResolvedReports)"
                        dot={{ r: 2.5, fill: "#10B981", strokeWidth: 1, stroke: "#ffffff" }}
                        activeDot={{ r: 4.5, fill: "#10B981", stroke: "#ffffff", strokeWidth: 2 }}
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

        {/* ========================================================================= */}
        {/* THẺ PHẢI (TỶ LỆ 4/10 = 40%): TOP CÁC KHIẾU NẠI TRONG NGÀY                */}
        {/* ========================================================================= */}
        <section className="lg:col-span-4 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-2xs flex flex-col justify-between space-y-3">
          <div className="space-y-3">
            {/* Header Thẻ Phải */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800/80">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#5B8267] dark:text-emerald-400 shrink-0" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                  Top khiếu nại trong ngày
                </h3>
              </div>
              <span className="text-xs font-mono text-slate-500 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full">
                {topReports.length} khiếu nại
              </span>
            </div>

            {/* Ô tìm kiếm */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm theo mã vé, loại lỗi, nội dung..."
                className="w-full pl-8 pr-3 py-1.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#5B8267] transition-colors"
              />
            </div>

            {/* Danh sách top khiếu nại dạng thẻ con compact */}
            {topReports.length === 0 ? (
              <div className="py-12 flex flex-col items-center justify-center text-center p-3">
                <div className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 mb-2">
                  <Inbox className="w-4.5 h-4.5" />
                </div>
                <p className="text-xs font-bold text-slate-600 dark:text-slate-400">
                  Chưa có báo cáo nào trong hệ thống
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  {searchQuery
                    ? `Không tìm thấy báo cáo nào khớp với "${searchQuery}".`
                    : "Hòm thư báo cáo hiện đang trống, chưa có khiếu nại phát sinh."}
                </p>
              </div>
            ) : (
              <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
                {topReports.map((r) => {
                  const label = CATEGORY_LABELS[r.category] || r.category;
                  const isPending = r.status === "Pending";
                  const isInReview = r.status === "InReview";
                  const isResolved = r.status === "Resolved";
                  const displayId = r.id || (r as any).reportId || "N/A";
                  const statusLabel = STATUS_LABELS[r.status] || r.status;

                  return (
                    <div
                      key={displayId}
                      className={cn(
                        "rounded-xl border p-2.5 transition-all text-xs flex flex-col justify-between gap-1.5",
                        isPending
                          ? "bg-rose-50/20 dark:bg-rose-950/15 border-rose-200/70 dark:border-rose-900/40"
                          : isInReview
                          ? "bg-sky-50/20 dark:bg-sky-950/15 border-sky-200/70 dark:border-sky-900/40"
                          : "bg-slate-50/60 dark:bg-slate-900/40 border-slate-200/70 dark:border-slate-800/70"
                      )}
                    >
                      {/* Dòng 1: Mã vé + Trạng thái badge + Nút xử lý */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="font-mono text-[10px] text-slate-400 bg-white dark:bg-[#151f28] px-1.5 py-0.5 rounded border border-slate-200/60 dark:border-slate-800/60">
                            #{displayId.substring(0, 8)}
                          </span>
                          <span
                            className={cn(
                              "px-2 py-0.5 rounded-full text-[10px] font-bold",
                              isPending && "bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400 border border-rose-200/70",
                              isInReview && "bg-sky-50 text-sky-600 dark:bg-sky-950/50 dark:text-sky-400 border border-sky-200/70",
                              isResolved && "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400 border border-emerald-200/70",
                              !isPending && !isInReview && !isResolved && "bg-slate-100 text-slate-600 dark:bg-slate-800"
                            )}
                          >
                            {statusLabel}
                          </span>
                        </div>

                        <Link
                          href={`/curator/reports?id=${displayId}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#5B8267] hover:bg-[#476852] text-white font-bold text-[11px] shadow-2xs transition-colors shrink-0"
                        >
                          <span>Xử lý</span>
                          <ArrowRight className="w-3 h-3" />
                        </Link>
                      </div>

                      {/* Dòng 2: Loại lỗi & Tên mục tiêu (đã bỏ • BankQuestion/entity model) */}
                      <div className="space-y-0.5">
                        <span className="font-bold text-slate-800 dark:text-slate-200 text-xs block truncate">
                          {label}
                        </span>
                        <p className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
                          {r.targetTitle || "Không có tiêu đề mục tiêu"}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Nút Mở hòm thư báo cáo chuyển xuống cuối thẻ bên phải */}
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
