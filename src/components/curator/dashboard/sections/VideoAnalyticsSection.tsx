"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import {
  Film,
  ArrowRight,
  Inbox,
  BarChart3,
  CheckCircle2,
  Layers,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Cell,
} from "recharts";
import { CuratorVideosAnalyticsDto } from "@/types/curator-dashboard";
import { cn } from "@/lib/utils";

interface VideoAnalyticsSectionProps {
  analytics: CuratorVideosAnalyticsDto;
  periodDays: number;
}

const VIDEO_STATUS_META: Record<
  string,
  { label: string; color: string; description: string }
> = {
  Ready: {
    label: "Sẵn sàng",
    color: "#6b9678",
    description: "Đã hoàn tất bóc tách & kiểm duyệt, học viên có thể học ngay",
  },
  Reviewing: {
    label: "Đang kiểm định",
    color: "#F59E0B",
    description: "AI đã sinh câu thoại, đang chờ Curator rà soát",
  },
  Pending: {
    label: "Chờ duyệt",
    color: "#0284C7",
    description: "Video mới tải lên/nhập ngoài, đang chờ phê duyệt",
  },
  Processing: {
    label: "Đang xử lý",
    color: "#6366F1",
    description: "Hệ thống AI đang chuyển mã và tách câu thoại",
  },
  Draft: {
    label: "Bản nháp",
    color: "#94A3B8",
    description: "Video nháp chưa kích hoạt quy trình kiểm định",
  },
  Rejected: {
    label: "Từ chối",
    color: "#F43F5E",
    description: "Video không đạt yêu cầu kiểm định nội dung",
  },
  Archived: {
    label: "Lưu trữ",
    color: "#64748B",
    description: "Video đã ngừng hiển thị và chuyển vào kho lưu trữ",
  },
  Importing: {
    label: "Đang nhập",
    color: "#0EA5E9",
    description: "Đang tải tệp video/phụ đề từ nguồn ngoài vào hệ thống",
  },
  Moderating: {
    label: "Đang kiểm duyệt",
    color: "#8B5CF6",
    description: "Hệ thống đang kiểm tra an toàn nội dung và bản quyền",
  },
};

function formatPercentValue(value: number): number {
  return Number(value.toFixed(1));
}

function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return "0p 00s";
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}p ${String(secs).padStart(2, "0")}s`;
}

export function VideoAnalyticsSection({
  analytics,
  periodDays,
}: VideoAnalyticsSectionProps) {
  const [isMounted, setIsMounted] = useState<boolean>(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const readyPercentage =
    typeof analytics.readyRatePercent === "number"
      ? formatPercentValue(analytics.readyRatePercent)
      : analytics.totalVideos > 0
      ? formatPercentValue((analytics.readyCount / analytics.totalVideos) * 100)
      : 0;

  const pendingReviewTotal =
    typeof analytics.pendingReviewTotal === "number"
      ? analytics.pendingReviewTotal
      : analytics.reviewingCount + analytics.pendingCount;

  const otherStatusCount =
    typeof analytics.otherStatusCount === "number"
      ? analytics.otherStatusCount
      : analytics.draftCount +
        analytics.processingCount +
        analytics.rejectedCount +
        analytics.archivedCount;

  const otherBreakdownText = useMemo(() => {
    const knownExtra =
      analytics.processingCount +
      analytics.draftCount +
      analytics.rejectedCount +
      analytics.archivedCount;
    const uncategorized = Math.max(0, otherStatusCount - knownExtra);
    const parts = [
      analytics.processingCount > 0 ? `${analytics.processingCount} xử lý` : null,
      analytics.draftCount > 0 ? `${analytics.draftCount} nháp` : null,
      analytics.rejectedCount > 0 ? `${analytics.rejectedCount} từ chối` : null,
      analytics.archivedCount > 0 ? `${analytics.archivedCount} lưu trữ` : null,
      uncategorized > 0 ? `${uncategorized} khác` : null,
    ].filter(Boolean);
    return parts.length > 0 ? parts.join(" • ") : "0 nháp • 0 từ chối";
  }, [
    analytics.processingCount,
    analytics.draftCount,
    analytics.rejectedCount,
    analytics.archivedCount,
    otherStatusCount,
  ]);

  const pipelineData = useMemo(() => {
    const items = analytics.statusBreakdown ?? [];
    return items
      .filter((item) => item.count > 0 || ["Ready", "Reviewing", "Pending", "Draft"].includes(item.status))
      .map((item) => {
        const meta = VIDEO_STATUS_META[item.status] ?? {
          label: item.status,
          color: "#94A3B8",
          description: item.status,
        };
        return {
          status: item.status,
          stage: meta.label,
          count: item.count,
          percent:
            typeof item.percentage === "number"
              ? formatPercentValue(item.percentage)
              : analytics.totalVideos > 0
              ? formatPercentValue((item.count / analytics.totalVideos) * 100)
              : 0,
          color: meta.color,
          description: meta.description,
        };
      });
  }, [analytics.statusBreakdown, analytics.totalVideos]);

  const maxCount = useMemo(() => {
    const m = Math.max(...pipelineData.map((d) => d.count), 3);
    return m < 5 ? 5 : m + 2;
  }, [pipelineData]);

  const attentionVideos = useMemo(() => {
    return (analytics.needsAttentionVideos ?? []).slice(0, 4);
  }, [analytics.needsAttentionVideos]);

  return (
    <div className="space-y-2.5">
      {/* Tiêu đề Phần 2 */}
      <div className="flex items-center justify-between gap-2 pb-0.5">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400 flex items-center justify-center font-bold shrink-0">
            <Film className="w-4.5 h-4.5" />
          </div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight">
            Kho Video bài học &amp; Kiểm định phụ đề
          </h2>
        </div>
      </div>

      {/* 2 THẺ TÁCH RỜI: TRÁI 60% + PHẢI 40% */}
      <div className="grid grid-cols-1 lg:grid-cols-10 gap-3.5 sm:gap-4 items-stretch">
        {/* THẺ TRÁI (60%) */}
        <section className="lg:col-span-6 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-2xs flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800/80 flex-wrap">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-[#5B8267] dark:text-[#b5dec0] shrink-0" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                  Tổng quan tiến độ kho video
                </h3>
              </div>
              <span className="text-xs font-mono font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-full">
                Tổng: {analytics.totalVideos} video
              </span>
            </div>

            {/* 1. Hai thẻ chất lượng kiểm định phụ đề & tỷ lệ đạt chuẩn */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="p-2.5 sm:p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800/60 flex items-center justify-between gap-2.5">
                <div className="min-w-0">
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block truncate">
                    Phụ đề &amp; đơn vị học chưa duyệt
                  </span>
                  <span className="text-[10px] text-slate-400 block truncate mt-0.5">
                    {analytics.lowConfidenceLearningUnitsCount} đơn vị độ tin cậy thấp (&lt;70%)
                  </span>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-xs font-bold text-amber-600 dark:text-amber-400 block font-mono whitespace-nowrap bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded-md border border-amber-200/60 dark:border-amber-900/40">
                    {analytics.unreviewedTranscriptsCount} phụ đề • {analytics.unreviewedLearningUnitsCount} từ
                  </span>
                </div>
              </div>

              <div className="p-2.5 sm:p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800/60 flex items-center justify-between gap-2.5">
                <div className="min-w-0">
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block truncate">
                    Tỷ lệ video đạt chuẩn phát hành
                  </span>
                  <span className="text-[10px] text-slate-400 block truncate mt-0.5">
                    +{analytics.periodAddedCount} mới • {analytics.periodReadyCount} sẵn sàng ({periodDays}n)
                  </span>
                </div>
                <span className="text-base sm:text-lg font-black font-mono text-[#5B8267] dark:text-[#b5dec0] shrink-0">
                  {readyPercentage}%
                </span>
              </div>
            </div>

            {/* 2. Ba thẻ trạng thái quy mô video */}
            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="p-2.5 sm:p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800/60">
                <span className="text-xs text-slate-500 dark:text-slate-400 block font-medium">Đã sẵn sàng</span>
                <span className="text-xl font-black font-mono text-[#5B8267] dark:text-[#b5dec0] block my-0.5">
                  {analytics.readyCount}
                </span>
                <span className="text-[11px] text-slate-400">sẵn sàng học</span>
              </div>

              <div className="p-2.5 sm:p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800/60">
                <span className="text-xs text-slate-500 dark:text-slate-400 block font-medium">Chờ kiểm định</span>
                <span className="text-xl font-black font-mono text-amber-600 dark:text-amber-400 block my-0.5">
                  {pendingReviewTotal}
                </span>
                <span className="text-[11px] text-slate-400">
                  {analytics.pendingCount} chờ • {analytics.reviewingCount} duyệt
                </span>
              </div>

              <div className="p-2.5 sm:p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800/60">
                <span className="text-xs text-slate-500 dark:text-slate-400 block font-medium">Trạng thái khác</span>
                <span className="text-xl font-black font-mono text-slate-600 dark:text-slate-300 block my-0.5">
                  {otherStatusCount}
                </span>
                <span className="text-[11px] text-slate-400">
                  {otherBreakdownText}
                </span>
              </div>
            </div>

            {/* 3. BIỂU ĐỒ PHỄU TIẾN ĐỘ (ĐỦ TẤT CẢ TRẠNG THÁI) */}
            <div className="p-3.5 rounded-xl bg-slate-50/80 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800/60 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    Phân bổ toàn bộ {analytics.totalVideos} video theo trạng thái kiểm định
                  </span>
                </div>
                <span className="text-[11px] text-slate-400">
                  {readyPercentage}% hoàn tất
                </span>
              </div>

              <div className="w-full h-52 sm:h-56 pt-1">
                {!isMounted ? (
                  <div className="w-full h-full bg-slate-100 dark:bg-slate-800/40 rounded-lg animate-pulse" />
                ) : analytics.totalVideos === 0 ? (
                  <div className="h-full w-full flex flex-col items-center justify-center text-center rounded-xl border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30 px-4">
                    <Inbox className="w-7 h-7 text-slate-300 dark:text-slate-600 mb-2" />
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Chưa có video nào trong hệ thống
                    </p>
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      layout="vertical"
                      data={pipelineData}
                      margin={{ top: 6, right: 25, left: 4, bottom: 4 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        horizontal={false}
                        stroke="#94A3B8"
                        opacity={0.15}
                      />

                      <XAxis
                        type="number"
                        stroke="#94A3B8"
                        fontSize={10}
                        tickLine={false}
                        axisLine={{ stroke: "#94A3B8", opacity: 0.2 }}
                        domain={[0, maxCount]}
                        allowDecimals={false}
                      />

                      <YAxis
                        type="category"
                        dataKey="stage"
                        stroke="#94A3B8"
                        fontSize={11}
                        tickLine={false}
                        axisLine={{ stroke: "#94A3B8", opacity: 0.2 }}
                        width={118}
                      />

                      <RechartsTooltip
                        cursor={false}
                        content={({ active, payload }) => {
                          if (active && payload && payload.length) {
                            const item = payload[0].payload;
                            return (
                              <div className="rounded-xl bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 p-2.5 shadow-lg text-xs space-y-1 z-50">
                                <div className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-200">
                                  <span
                                    className="w-2.5 h-2.5 rounded-full"
                                    style={{ backgroundColor: item.color }}
                                  />
                                  <span>{item.stage}</span>
                                </div>
                                <p className="text-slate-500 dark:text-slate-400 text-[11px]">
                                  {item.description}
                                </p>
                                <div className="flex items-center justify-between gap-4 pt-1 border-t border-slate-100 dark:border-slate-800 text-xs">
                                  <span className="text-slate-400">Số lượng:</span>
                                  <span className="font-mono font-bold text-slate-900 dark:text-white">
                                    {item.count} video ({item.percent}%)
                                  </span>
                                </div>
                              </div>
                            );
                          }
                          return null;
                        }}
                      />

                      <Bar dataKey="count" radius={[0, 6, 6, 0]} barSize={16}>
                        {pipelineData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* THẺ PHẢI (40%): VIDEO CẦN KIỂM ĐỊNH (CHỈ REVIEWING / PENDING) */}
        <section className="lg:col-span-4 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-2xs flex flex-col justify-between space-y-3">
          <div className="space-y-3">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800/80">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#5B8267] dark:text-emerald-400 shrink-0" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                  Video cần kiểm định
                </h3>
              </div>
              <span className="text-xs font-mono text-slate-500 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full">
                {pendingReviewTotal} chờ
              </span>
            </div>

            {attentionVideos.length === 0 ? (
              <div className="py-12 flex flex-col items-center justify-center text-center p-3">
                <div className="w-9 h-9 rounded-full bg-[#5B8267]/12 dark:bg-[#5B8267]/25 border border-transparent dark:border-[#7da78c]/45 flex items-center justify-center text-[#5B8267] dark:text-[#b5dec0] mb-2">
                  <Inbox className="w-4.5 h-4.5" />
                </div>
                <p className="text-xs font-bold text-slate-600 dark:text-slate-400">
                  Không có video chờ kiểm định
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Tất cả video cần duyệt trong hàng đợi đã được xử lý xong.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5 sm:space-y-3">
                {attentionVideos.map((v) => {
                  const isReviewing = v.status === "Reviewing";
                  const isPending = v.status === "Pending";
                  const statusLabel = VIDEO_STATUS_META[v.status]?.label ?? v.status;

                  return (
                    <div
                      key={v.id}
                      className={cn(
                        "rounded-xl border p-3 sm:p-3.5 transition-all text-xs flex flex-col justify-between gap-2",
                        isReviewing
                          ? "bg-amber-50/20 dark:bg-amber-950/15 border-amber-200/70 dark:border-amber-900/40"
                          : isPending
                          ? "bg-sky-50/20 dark:bg-sky-950/15 border-sky-200/70 dark:border-sky-900/40"
                          : "bg-slate-50/60 dark:bg-slate-900/40 border-slate-200/70 dark:border-slate-800/70"
                      )}
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          className={cn(
                            "px-2 py-0.5 rounded-full text-[10.5px] font-bold shrink-0",
                            isReviewing && "bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400 border border-amber-200/70",
                            isPending && "bg-sky-50 text-sky-600 dark:bg-sky-950/50 dark:text-sky-400 border border-sky-200/70",
                            !isReviewing && !isPending && "bg-slate-100 text-slate-600 dark:bg-slate-800"
                          )}
                        >
                          {statusLabel}
                        </span>
                        <span className="font-bold text-slate-800 dark:text-slate-200 text-xs sm:text-[13px] truncate">
                          {v.title}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-0.5">
                        <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 min-w-0 flex-wrap">
                          <span className="px-2 py-0.5 rounded text-[10.5px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 truncate max-w-[130px]">
                            {v.contentCategoryName || "Chưa phân loại"}
                          </span>
                          <span className="font-mono text-[10.5px] text-slate-400 shrink-0">
                            • {formatDuration(v.durationSeconds)}
                          </span>
                          {v.unreviewedUnitsCount > 0 && (
                            <span className="font-mono text-[10px] text-amber-600 dark:text-amber-400 shrink-0">
                              • {v.unreviewedUnitsCount} từ chưa duyệt
                            </span>
                          )}
                        </div>

                        <Link
                          href={`/curator/videos/${v.id}`}
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-[#5B8267] hover:bg-[#476852] text-white font-bold text-[11px] shadow-2xs transition-colors shrink-0"
                        >
                          <span>Kiểm định</span>
                          <ArrowRight className="w-3 h-3" />
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80">
            <Link
              href="/curator/videos"
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-[#5B8267] hover:bg-[#476852] text-white text-xs font-bold transition-all shadow-2xs cursor-pointer"
            >
              <Film className="w-3.5 h-3.5" />
              <span>Mở kho video kiểm định</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
