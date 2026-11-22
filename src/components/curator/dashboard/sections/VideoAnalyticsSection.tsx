"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import {
  Film,
  Search,
  ArrowUpRight,
  Inbox,
  BarChart3,
  CheckCircle2,
  Sparkles,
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
import { CuratorVideosAnalytics } from "@/types/curator-dashboard";
import { LearnerVideoItem } from "@/types/video-api";
import { cn } from "@/lib/utils";

interface VideoAnalyticsSectionProps {
  analytics: CuratorVideosAnalytics;
  videos: LearnerVideoItem[];
}

export function VideoAnalyticsSection({
  analytics,
  videos,
}: VideoAnalyticsSectionProps) {
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [page, setPage] = useState<number>(1);
  const [isMounted, setIsMounted] = useState<boolean>(false);
  const pageSize = 5;

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const filteredVideos = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return videos;
    return videos.filter(
      (v) =>
        v.title?.toLowerCase().includes(q) ||
        v.status?.toLowerCase().includes(q) ||
        ((v as any).level || (v as any).proficiencyLevel?.code || "")?.toLowerCase().includes(q)
    );
  }, [videos, searchQuery]);

  const totalPages = Math.ceil(filteredVideos.length / pageSize) || 1;
  const paginatedVideos = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredVideos.slice(start, start + pageSize);
  }, [filteredVideos, page, pageSize]);

  // Dữ liệu biểu đồ phễu quy trình 4 giai đoạn của video
  const pipelineData = useMemo(() => {
    return [
      {
        stage: "Sẵn sàng học",
        count: analytics.readyCount,
        percent: analytics.totalVideos > 0 ? Math.round((analytics.readyCount / analytics.totalVideos) * 100) : 0,
        color: "#10B981", // Xanh ngọc emerald
        description: "Đã hoàn tất bóc tách & kiểm duyệt, học viên có thể học ngay",
      },
      {
        stage: "Đang duyệt ASR",
        count: analytics.reviewingCount,
        percent: analytics.totalVideos > 0 ? Math.round((analytics.reviewingCount / analytics.totalVideos) * 100) : 0,
        color: "#F59E0B", // Vàng hổ phách
        description: "AI đã sinh câu thoại, đang chờ Curator đối chiếu âm thanh",
      },
      {
        stage: "Mới tải lên",
        count: analytics.pendingCount,
        percent: analytics.totalVideos > 0 ? Math.round((analytics.pendingCount / analytics.totalVideos) * 100) : 0,
        color: "#0284C7", // Xanh lam sky
        description: "Video mới import/upload, đang xếp hàng chờ mô hình AI bóc tách",
      },
      {
        stage: "Bản nháp",
        count: analytics.draftCount,
        percent: analytics.totalVideos > 0 ? Math.round((analytics.draftCount / analytics.totalVideos) * 100) : 0,
        color: "#94A3B8", // Xám tro
        description: "Video nháp chưa kích hoạt vào quy trình kiểm định",
      },
    ];
  }, [analytics]);

  const maxCount = useMemo(() => {
    const m = Math.max(...pipelineData.map((d) => d.count), 3);
    return m < 5 ? 5 : m + 2;
  }, [pipelineData]);

  return (
    <div className="space-y-2.5">
      {/* ── Tiêu đề Phần 2: Kho Video bài học & Kiểm định phụ đề ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-0.5">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400 flex items-center justify-center font-bold shrink-0">
            <Film className="w-4.5 h-4.5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight">
              Kho Video bài học & Kiểm định phụ đề
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Kiểm soát tiến độ xử lý ASR, đồng bộ câu thoại và tình trạng sẵn sàng phát hành video
            </p>
          </div>
        </div>

        <Link
          href="/curator/videos"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#5B8267] hover:bg-[#476852] text-white text-xs font-bold transition-all shadow-2xs self-start sm:self-auto cursor-pointer"
        >
          <span>Quản lý kho video</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* ── 2 THẺ TÁCH RỜI: TRÁI 60% (lg:col-span-6) + PHẢI 40% (lg:col-span-4) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-10 gap-3.5 sm:gap-4 items-stretch">
        {/* ========================================================================= */}
        {/* THẺ TRÁI (TỶ LỆ 6/10 = 60%): BẢNG TỔNG QUAN & BIỂU ĐỒ PHỄU TIẾN ĐỘ        */}
        {/* ========================================================================= */}
        <section className="lg:col-span-6 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-2xs flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            {/* Header Thẻ Trái */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800/80">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-[#5B8267] dark:text-emerald-400 shrink-0" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                  Tổng quan tiến độ kho video
                </h3>
              </div>
              <span className="text-xs font-mono font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-full">
                Tổng: {analytics.totalVideos} video
              </span>
            </div>

            {/* 1. Ba trạng thái video trực quan gọn gàng */}
            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800/60">
                <span className="text-xs text-slate-500 dark:text-slate-400 block font-medium">Đã sẵn sàng</span>
                <span className="text-xl font-black font-mono text-emerald-600 dark:text-emerald-400 block my-0.5">
                  {analytics.readyCount}
                </span>
                <span className="text-[11px] text-slate-400">sẵn sàng học</span>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800/60">
                <span className="text-xs text-slate-500 dark:text-slate-400 block font-medium">Chờ kiểm định</span>
                <span className="text-xl font-black font-mono text-amber-600 dark:text-amber-400 block my-0.5">
                  {analytics.reviewingCount + analytics.pendingCount}
                </span>
                <span className="text-[11px] text-slate-400">cần rà soát</span>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800/60">
                <span className="text-xs text-slate-500 dark:text-slate-400 block font-medium">Bản nháp</span>
                <span className="text-xl font-black font-mono text-slate-600 dark:text-slate-300 block my-0.5">
                  {analytics.draftCount}
                </span>
                <span className="text-[11px] text-slate-400">chưa xuất bản</span>
              </div>
            </div>

            {/* 2. BIỂU ĐỒ CỘT NGANG: PHỄU TIẾN ĐỘ QUY TRÌNH KIỂM ĐỊNH VIDEO */}
            <div className="p-3.5 rounded-xl bg-slate-50/80 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800/60 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    Phễu chuyển đổi quy trình kiểm định video
                  </span>
                </div>
                <span className="text-[11px] text-slate-400">
                  {analytics.readyPercentage}% hoàn tất
                </span>
              </div>

              {/* Khung Recharts BarChart ngang */}
              <div className="w-full h-44 sm:h-48 pt-1">
                {isMounted ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      layout="vertical"
                      data={pipelineData}
                      margin={{ top: 5, right: 25, left: 15, bottom: 0 }}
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
                        width={95}
                      />

                      <RechartsTooltip
                        content={({ active, payload }) => {
                          if (active && payload && payload.length) {
                            const data = payload[0].payload;
                            return (
                              <div className="rounded-xl bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 p-2.5 shadow-lg text-xs space-y-1 z-50">
                                <div className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-200">
                                  <span
                                    className="w-2.5 h-2.5 rounded-full"
                                    style={{ backgroundColor: data.color }}
                                  />
                                  <span>{data.stage}</span>
                                </div>
                                <p className="text-slate-500 dark:text-slate-400 text-[11px]">
                                  {data.description}
                                </p>
                                <div className="flex items-center justify-between gap-4 pt-1 border-t border-slate-100 dark:border-slate-800 text-xs">
                                  <span className="text-slate-400">Số lượng:</span>
                                  <span className="font-mono font-bold text-slate-900 dark:text-white">
                                    {data.count} video ({data.percent}%)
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
                ) : (
                  <div className="w-full h-full bg-slate-100 dark:bg-slate-800/40 rounded-lg animate-pulse" />
                )}
              </div>
            </div>

            {/* 3. Chi tiết xử lý kiểm định ASR & Phụ đề */}
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800/60 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-sky-50 dark:bg-sky-950/50 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                    Tiến trình kiểm định ASR & Phụ đề
                  </span>
                  <span className="text-[11px] text-slate-400">
                    Phụ đề sinh tự động từ AI & âm thanh video
                  </span>
                </div>
              </div>
              <div className="text-right">
                <span className="text-xs font-bold text-amber-600 dark:text-amber-400 block font-mono">
                  {analytics.pendingCount} mới • {analytics.reviewingCount} đang duyệt
                </span>
              </div>
            </div>

            {/* 4. Tỷ lệ video đạt chuẩn vào học */}
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800/60 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <Film className="w-4 h-4" />
                </div>
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  Tỷ lệ video đạt chuẩn phát hành
                </span>
              </div>
              <span className="text-base font-black font-mono text-emerald-600 dark:text-emerald-400">
                {analytics.readyPercentage}%
              </span>
            </div>
          </div>

          {/* Footer Thẻ Trái */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs text-slate-500">
            <span>Tồn đọng cần kiểm định hôm nay:</span>
            <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
              {analytics.pendingCount + analytics.reviewingCount} video
            </span>
          </div>
        </section>

        {/* ========================================================================= */}
        {/* THẺ PHẢI (TỶ LỆ 4/10 = 40%): DỮ LIỆU THỰC TẾ CHỨNG MINH                  */}
        {/* ========================================================================= */}
        <section className="lg:col-span-4 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-2xs flex flex-col justify-between space-y-3">
          <div className="space-y-3">
            {/* Header Thẻ Phải */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800/80">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#5B8267] dark:text-emerald-400 shrink-0" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                  Dữ liệu thực tế chứng minh
                </h3>
              </div>
              <span className="text-xs font-mono text-slate-500 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full">
                {filteredVideos.length} bản ghi
              </span>
            </div>

            {/* Ô tìm kiếm */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Tìm theo tiêu đề video, level..."
                className="w-full pl-8 pr-3 py-1.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#5B8267] transition-colors"
              />
            </div>

            {/* Danh sách video chứng minh dạng thẻ con compact */}
            {filteredVideos.length === 0 ? (
              <div className="py-12 flex flex-col items-center justify-center text-center p-3">
                <div className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 mb-2">
                  <Inbox className="w-4.5 h-4.5" />
                </div>
                <p className="text-xs font-bold text-slate-600 dark:text-slate-400">
                  Chưa có video nào trong hệ thống
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  {searchQuery
                    ? `Không tìm thấy video nào khớp với "${searchQuery}".`
                    : "Kho video hiện đang trống."}
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {paginatedVideos.map((v) => {
                  const isReady = v.status === "Ready" || v.status === "Approved";
                  const isReviewing = v.status === "Reviewing";
                  const isPending = v.status === "Pending";
                  const durationStr = v.duration
                    ? typeof v.duration === "number"
                      ? `${Math.floor(Number(v.duration) / 60)}p ${Number(v.duration) % 60}s`
                      : String(v.duration)
                    : null;

                  return (
                    <div
                      key={v.id}
                      className={cn(
                        "rounded-xl border p-2.5 transition-all text-xs flex flex-col justify-between gap-1.5",
                        isReady
                          ? "bg-emerald-50/20 dark:bg-emerald-950/15 border-emerald-200/70 dark:border-emerald-900/40"
                          : isReviewing
                          ? "bg-amber-50/20 dark:bg-amber-950/15 border-amber-200/70 dark:border-amber-900/40"
                          : isPending
                          ? "bg-sky-50/20 dark:bg-sky-950/15 border-sky-200/70 dark:border-sky-900/40"
                          : "bg-slate-50/60 dark:bg-slate-900/40 border-slate-200/70 dark:border-slate-800/70"
                      )}
                    >
                      {/* Dòng 1: Tiêu đề + Trạng thái badge + Nút kiểm định */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className={cn(
                              "px-1.5 py-0.2 rounded-full text-[10px] font-bold shrink-0",
                              isReady && "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400 border border-emerald-200/70",
                              isReviewing && "bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400 border border-amber-200/70",
                              isPending && "bg-sky-50 text-sky-600 dark:bg-sky-950/50 dark:text-sky-400 border border-sky-200/70",
                              !isReady && !isReviewing && !isPending && "bg-slate-100 text-slate-600 dark:bg-slate-800"
                            )}
                          >
                            {v.status}
                          </span>
                          <span className="font-bold text-slate-800 dark:text-slate-200 text-xs truncate">
                            {v.title}
                          </span>
                        </div>

                        <Link
                          href="/curator/videos"
                          className="inline-flex items-center gap-1 text-[#5B8267] dark:text-[#7da78c] hover:underline font-bold text-[11px] shrink-0"
                        >
                          <span>Kiểm định</span>
                          <ArrowUpRight className="w-3 h-3" />
                        </Link>
                      </div>

                      {/* Dòng 2: Trình độ JLPT & Thời lượng */}
                      <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                        <span className="px-1.5 py-0.2 rounded text-[10px] font-mono font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                          Trình độ: {(v as any).level || (v as any).proficiencyLevel?.code || "N/A"}
                        </span>
                        {durationStr && (
                          <span className="font-mono text-[10px] text-slate-400">
                            Thời lượng: {durationStr}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Phân trang Thẻ Phải */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800/80">
              <span className="text-[11px] text-slate-400">
                Trang {page} / {totalPages}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-40 transition-colors cursor-pointer"
                >
                  Trước
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-40 transition-colors cursor-pointer"
                >
                  Sau
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
