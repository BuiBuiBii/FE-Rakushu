"use client";

import React, { useState } from "react";
import { MousePointerClick } from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  LabelList,
} from "recharts";
import { AdminMaterialsAnalyticsDto } from "@/types/admin-dashboard";
import type { LearnerVideoItem } from "@/types/video-api";
import {
  groupVideoStatuses,
  materialAssetKind,
  normalizeSourceType,
  normalizeVideoStatus,
  type NormalizedVideoStatus,
} from "@/services/admin-materials.service";
import { MaterialsDrilldownModal, type MaterialSelection } from "@/components/admin/materials/materials-drilldown-modal";
import { VideoPreviewModal } from "@/components/admin/materials/materials-video-preview-modal";
import { cn } from "@/lib/utils";

interface MaterialsChartsSectionProps {
  materialsAnalytics: AdminMaterialsAnalyticsDto;
  categoryCount: number | null | undefined;
}

const STATUS_COLORS: Record<NormalizedVideoStatus, string> = {
  Ready: "var(--matcha-chart)",
  Pending: "#8B5CF6",
  Reviewing: "#6366F1",
  Processing: "#F59E0B",
  Draft: "#94A3B8",
  Rejected: "#F43F5E",
  Failed: "#BE123C",
  Archived: "#64748B",
  Importing: "#0284C7",
  Moderating: "#0D9488",
  Unknown: "#78716C",
};

const ASSET_TYPES = [
  { kind: "video", name: "Video", fullName: "Video và bản xem trước", fill: "#EA580C" },
  { kind: "audio", name: "Âm thanh", fullName: "Âm thanh", fill: "#64748B" },
  { kind: "thumbnail", name: "Ảnh bìa", fullName: "Ảnh bìa", fill: "#F59E0B" },
] as const;

function formatStorageMegabytes(mb: number): string {
  return mb >= 1024 ? `${Number((mb / 1024).toFixed(2))} GB` : `${mb} MB`;
}

export function MaterialsChartsSection({ materialsAnalytics, categoryCount }: MaterialsChartsSectionProps) {
  const [drillDown, setDrillDown] = useState<MaterialSelection | null>(null);
  const [previewVideo, setPreviewVideo] = useState<LearnerVideoItem | null>(null);
  const { kpis, sourceBreakdown: sources, storageBreakdown: storage, topCategories } = materialsAnalytics;
  const { totalVideos: totalVideosCount } = kpis;

  const sourceChartData = [
    {
      name: "Web biên soạn", fullName: "Web biên soạn chuẩn", sourceType: "Curated",
      count: sources.curatedCount, percentage: sources.curatedPercentage, fill: "var(--matcha-chart)",
    },
    {
      name: "Học viên", fullName: "Học viên tải lên", sourceType: "UploadedByLearner",
      count: sources.learnerUploadedCount, percentage: sources.learnerUploadedPercentage, fill: "#F59E0B",
    },
    {
      name: "Nhập ngoài", fullName: "Nhập từ nguồn ngoài", sourceType: "ImportedFromExternal",
      count: sources.externalImportedCount, percentage: sources.externalImportedPercentage, fill: "#E11D48",
    },
  ];

  const categoryColors = ["#8B5CF6", "#EC4899", "#F59E0B", "#10B981", "#EA580C"];
  const categoryChartData = topCategories.slice(0, 5).map((cat, index) => ({
    id: cat.categoryId,
    shortName: cat.categoryName.length > 22 ? `${cat.categoryName.slice(0, 20)}…` : cat.categoryName,
    fullName: cat.categoryName,
    count: cat.videoCount,
    percentage: cat.percentage,
    color: categoryColors[index],
  }));

  const storageBarData = ASSET_TYPES.map(asset => {
    const { kind } = asset;
    const fileCount = storage[`${kind}FileCount`];
    const mb = storage[`${kind}Mb`];
    return {
      ...asset,
      mb,
      formattedSize: mb === 0 && storage[`${kind}Percentage`] > 0 ? "< 0,1 MB" : formatStorageMegabytes(mb),
      percent: storage[`${kind}Percentage`],
      fileCount,
      subtext: `${fileCount} tệp`,
    };
  });

  const lifecycleChartData = groupVideoStatuses(materialsAnalytics.statusBreakdown, totalVideosCount)
    .map(row => ({ ...row, color: STATUS_COLORS[row.status] }));

  const handleSourceClick = (source: typeof sourceChartData[number]) => {
    setDrillDown({
      title: `Nguồn học liệu: ${source.fullName}`,
      badgeColor: source.fill,
      expectedCount: source.count,
      matches: video => normalizeSourceType(video.sourceType) === source.sourceType,
    });
  };

  const handleCategoryClick = (category: typeof categoryChartData[number]) => {
    setDrillDown({
      title: `Chuyên ngành: ${category.fullName}`,
      badgeColor: category.color,
      expectedCount: category.count,
      params: { contentCategoryId: category.id },
      matches: video => video.contentCategory?.id === category.id,
    });
  };

  const handleStorageClick = (item: typeof storageBarData[number]) => {
    setDrillDown({
      title: `Tệp lưu trữ: ${item.fullName}`,
      subtitle: `Thống kê ghi nhận ${item.fileCount} tệp. Một bài học có thể có nhiều tệp.`,
      badgeColor: item.fill,
      matches: video => !!video.mediaAssets?.some(asset => materialAssetKind(asset) === item.kind),
    });
  };

  const handleStatusClick = (item: typeof lifecycleChartData[number]) => {
    setDrillDown({
      title: `Trạng thái: ${item.name}`,
      badgeColor: item.color,
      expectedCount: item.value,
      params: item.status === "Unknown" || item.status === "Failed" ? {} : { status: item.status },
      matches: video => normalizeVideoStatus(video.status) === item.status,
    });
  };

  return (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch [--matcha-chart:#5B8267] dark:[--matcha-chart:#82C995]">
        {/* ========================================================================= */}
        {/* KHỐI 1 (CHART 1): NGUỒN GỐC KHO BÀI GIẢNG (RECHARTS BAR CHART - CỘT ĐÔI)   */}
        {/* ========================================================================= */}
        <div className="rounded-3xl bg-white dark:bg-[#151f28] border border-slate-200/70 dark:border-[#84b393]/60 p-5 sm:p-6 shadow-sm flex flex-col justify-between">
          <div>
            {/* Card Header */}
            <div className="flex items-center justify-between mb-2.5">
              <div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#5B8267] dark:bg-[#82C995]" />
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                    Nguồn gốc kho bài giảng
                  </h3>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Bài học do đội ngũ biên soạn, học viên tải lên hoặc nhập từ nguồn ngoài
                </p>
              </div>
            </div>

            {/* Bar Chart & Comparison Detail Cards (Fit kín thẻ, không dư khoảng trống) */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-stretch my-1">
              {/* Recharts Bar Chart (Left - 7/12 cột, fit chuẩn h-[200px]) */}
              <div className="sm:col-span-7 h-[200px] [&_.recharts-cartesian-axis-tick_text]:!fill-slate-600 dark:[&_.recharts-cartesian-axis-tick_text]:!fill-slate-300 [&_.recharts-text.recharts-label]:!fill-slate-600 dark:[&_.recharts-text.recharts-label]:!fill-slate-300">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={sourceChartData}
                    margin={{ top: 20, right: 10, left: -20, bottom: 0 }}
                    className="cursor-pointer"
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="#e2e8f0"
                      opacity={0.5}
                    />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 11, fill: "#64748b" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 10, fill: "#94a3b8" }}
                      axisLine={false}
                      tickLine={false}
                      allowDecimals={false}
                    />
                    <Tooltip
                      cursor={false}
                      wrapperStyle={{ zIndex: 50, pointerEvents: "none" }}
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          const d = payload[0].payload;
                          return (
                            <div className="bg-slate-900 text-white p-2.5 rounded-xl text-xs shadow-lg border border-slate-700/50">
                              <span className="font-semibold">{d.fullName}</span>:{" "}
                              <strong style={{ color: d.fill }}>
                                {d.count} bài ({d.percentage}%)
                              </strong>
                              <div className="text-[10px] text-slate-300 mt-1 flex items-center gap-1">
                                <MousePointerClick className="w-3 h-3 text-[#5B8267] dark:text-[#b5dec0]" />
                                <span>Bấm để xem danh sách bài học</span>
                              </div>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <Bar
                      dataKey="count"
                      radius={[8, 8, 0, 0]}
                      maxBarSize={56}
                      isAnimationActive={false}
                      onClick={(_, index) => handleSourceClick(sourceChartData[index])}
                    >
                      {sourceChartData.map((entry, index) => (
                        <Cell
                          key={`bar-cell-${index}`}
                          fill={entry.fill}
                          className="cursor-pointer hover:opacity-85 transition-opacity"
                        />
                      ))}
                      <LabelList
                        dataKey="count"
                        position="top"
                        formatter={(val: any) => `${val} bài`}
                        style={{ fontSize: "11px", fontWeight: 700, fill: "#64748b" }}
                      />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* 3 Source Breakdown Cards (Right - 5/12 cột, fit kín min-h-[200px]) */}
              <div className="sm:col-span-5 min-h-[200px] flex flex-col justify-between gap-1.5 text-xs">
                {sourceChartData.map((src) => (
                  <button
                    type="button"
                    key={src.name}
                    onClick={() => handleSourceClick(src)}
                    className="flex-1 px-3 py-1.5 rounded-xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700/60 flex flex-col justify-between cursor-pointer hover:border-[#5B8267]/50 dark:hover:border-[#7da78c]/60 hover:shadow-xs hover:bg-slate-100/70 dark:hover:bg-slate-800/80 transition-all group min-w-0"
                    title={`Bấm để mở danh sách bài học thuộc ${src.fullName}`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-200 group-hover:text-[#5B8267] dark:group-hover:text-[#b5dec0] transition-colors min-w-0">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: src.fill }}
                        />
                        <span className="truncate">{src.fullName}</span>
                      </div>
                      <span
                        className={cn(
                          "px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ml-1",
                          src.fill === "var(--matcha-chart)" &&
                            "bg-[#5B8267]/12 text-[#3d654a] dark:bg-[#6fb082]/30 dark:text-[#b8f0c6] dark:border dark:border-[#8fd1a0]/60"
                        )}
                        style={
                          src.fill === "var(--matcha-chart)"
                            ? undefined
                            : {
                                backgroundColor: `${src.fill}15`,
                                color: src.fill,
                              }
                        }
                      >
                        {src.percentage}%
                      </span>
                    </div>

                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm sm:text-base font-black leading-tight text-slate-900 dark:text-white tabular-nums font-sans shrink-0">
                        {src.count}
                      </span>
                      <span className="text-[11px] text-slate-400 dark:text-slate-500 truncate text-right">
                        bài học
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Card Footer */}
          <div className="pt-3 mt-3.5 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 flex flex-wrap gap-2 items-center justify-between">
            <span>Tổng số {totalVideosCount} bài học</span>
            <span className="font-medium text-slate-700 dark:text-slate-300">
              {sources.curatedCount} biên soạn ·{" "}
              {sources.learnerUploadedCount} tải lên ·{" "}
              {sources.externalImportedCount} nhập ngoài
            </span>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* KHỐI 2 (CHART 2): CƠ CẤU CHỦ ĐỀ BÀI HỌC (RECHARTS HORIZONTAL BAR CHART)    */}
        {/* ========================================================================= */}
        <div className="rounded-3xl bg-white dark:bg-[#151f28] border border-slate-200/70 dark:border-[#84b393]/60 p-5 sm:p-6 shadow-sm flex flex-col justify-between">
          <div>
            {/* Card Header */}
            <div className="flex items-center justify-between mb-2.5">
              <div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#5B8267] dark:bg-[#82C995]" />
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                    Cơ cấu chủ đề bài học
                  </h3>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Tối đa 5 chuyên ngành có nhiều bài học nhất
                </p>
              </div>
            </div>

            {/* Recharts Horizontal Bar Chart (h-[200px], cột dày 20px lấp đầy không gian) */}
            <div className="h-[200px] my-1 [&_.recharts-cartesian-axis-tick_text]:!fill-slate-600 dark:[&_.recharts-cartesian-axis-tick_text]:!fill-slate-300 [&_.recharts-text.recharts-label]:!fill-slate-600 dark:[&_.recharts-text.recharts-label]:!fill-slate-300">
              {categoryChartData.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-slate-400">
                  Chưa có dữ liệu chuyên ngành.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    layout="vertical"
                    data={categoryChartData}
                    margin={{ top: 4, right: 52, left: 10, bottom: 4 }}
                    className="cursor-pointer"
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      horizontal={false}
                      stroke="#e2e8f0"
                      opacity={0.5}
                    />
                    <XAxis
                      type="number"
                      tick={{ fontSize: 10, fill: "#94a3b8" }}
                      axisLine={false}
                      tickLine={false}
                      allowDecimals={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="shortName"
                      tick={{ fontSize: 11, fill: "#475569", fontWeight: 500 }}
                      axisLine={false}
                      tickLine={false}
                      width={135}
                    />
                    <Tooltip
                      cursor={false}
                      wrapperStyle={{ zIndex: 50, pointerEvents: "none" }}
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          const d = payload[0].payload;
                          return (
                            <div className="bg-slate-900 text-white p-2.5 rounded-xl text-xs shadow-lg border border-slate-700/50">
                              <span className="font-semibold">{d.fullName}</span>:{" "}
                              <strong style={{ color: d.color }}>
                                {d.count} bài học ({d.percentage}%)
                              </strong>
                              <div className="text-[10px] text-slate-300 mt-1 flex items-center gap-1">
                                <MousePointerClick className="w-3 h-3 text-[#5B8267] dark:text-[#b5dec0]" />
                                <span>Bấm để xem danh sách bài học</span>
                              </div>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <Bar
                      dataKey="count"
                      radius={[0, 6, 6, 0]}
                      barSize={20}
                      isAnimationActive={false}
                      onClick={(_, index) => handleCategoryClick(categoryChartData[index])}
                    >
                      {categoryChartData.map((entry, index) => (
                        <Cell
                          key={`cat-cell-${index}`}
                          fill={entry.color}
                          className="cursor-pointer hover:opacity-85 transition-opacity"
                        />
                      ))}
                      <LabelList
                        dataKey="count"
                        position="right"
                        formatter={(val: any) => `${val} bài`}
                        style={{ fontSize: "11px", fontWeight: 600, fill: "#64748b" }}
                      />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* Card Footer */}
          <div className="pt-3 mt-2.5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-2 items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Hiển thị {categoryChartData.length} chuyên ngành</span>
            <span className="text-slate-600 dark:text-slate-300 font-medium">
              {categoryCount === undefined ? "Đang tải…" : categoryCount === null
                ? "Chưa có tổng số chuyên ngành"
                : `Toàn hệ thống: ${categoryCount} chuyên ngành`}
            </span>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* KHỐI 3 (CHART 3): TIÊU HAO Ổ CỨNG CLOUD (RECHARTS MB STORAGE BAR CHART)   */}
        {/* ========================================================================= */}
        <div className="rounded-3xl bg-white dark:bg-[#151f28] border border-slate-200/70 dark:border-[#84b393]/60 p-5 sm:p-6 shadow-sm flex flex-col justify-between">
          <div>
            {/* Card Header */}
            <div className="flex items-center justify-between mb-2.5">
              <div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#5B8267] dark:bg-[#82C995]" />
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                    Dung lượng lưu trữ
                  </h3>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Dung lượng máy chủ ghi nhận theo từng loại tệp
                </p>
              </div>
            </div>

            {/* Bar Chart Measuring Storage & Asset Cards (7:5 ratio) */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-stretch my-1">
              {/* Recharts Bar Chart (Left - 7/12 cột, h-[200px]) */}
              <div className="sm:col-span-7 h-[200px] [&_.recharts-cartesian-axis-tick_text]:!fill-slate-600 dark:[&_.recharts-cartesian-axis-tick_text]:!fill-slate-300 [&_.recharts-text.recharts-label]:!fill-slate-600 dark:[&_.recharts-text.recharts-label]:!fill-slate-300">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={storageBarData}
                    margin={{ top: 22, right: 10, left: 0, bottom: 0 }}
                    className="cursor-pointer"
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="#e2e8f0"
                      opacity={0.5}
                    />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 11, fill: "#64748b" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 10, fill: "#94a3b8" }}
                      axisLine={false}
                      tickLine={false}
                      width={52}
                      tickFormatter={(val) => formatStorageMegabytes(Number(val))}
                    />
                    <Tooltip
                      cursor={false}
                      wrapperStyle={{ zIndex: 50, pointerEvents: "none" }}
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          const d = payload[0].payload;
                          return (
                            <div className="bg-slate-900 text-white p-2.5 rounded-xl text-xs shadow-lg border border-slate-700/50">
                              <span className="font-semibold">{d.fullName}</span>:{" "}
                              <strong style={{ color: d.fill }}>
                                {d.formattedSize} ({d.percent}%)
                              </strong>
                              <div className="text-[10px] text-slate-300 mt-1 flex items-center gap-1">
                                <MousePointerClick className="w-3 h-3 text-[#5B8267] dark:text-[#b5dec0]" />
                                <span>Bấm để xem danh sách bài học</span>
                              </div>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <Bar
                      dataKey="mb"
                      radius={[8, 8, 0, 0]}
                      maxBarSize={52}
                      isAnimationActive={false}
                      onClick={(_, index) => handleStorageClick(storageBarData[index])}
                    >
                      {storageBarData.map((entry, index) => (
                        <Cell
                          key={`storage-cell-${index}`}
                          fill={entry.fill}
                          className="cursor-pointer hover:opacity-85 transition-opacity"
                        />
                      ))}
                      <LabelList
                        dataKey="formattedSize"
                        position="top"
                        style={{ fontSize: "11px", fontWeight: 700, fill: "#64748b" }}
                      />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Storage Metric Breakdown Cards (Right - 5/12 cột, fit kín min-h-[200px]) */}
              <div className="sm:col-span-5 min-h-[200px] flex flex-col justify-between gap-1.5 text-xs">
                {storageBarData.map((item) => (
                  <button
                    type="button"
                    key={item.name}
                    onClick={() => handleStorageClick(item)}
                    className="flex-1 px-3 py-1.5 rounded-xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700/60 flex flex-col justify-between cursor-pointer hover:border-[#5B8267]/50 dark:hover:border-[#7da78c]/60 hover:shadow-xs hover:bg-slate-100/70 dark:hover:bg-slate-800/80 transition-all group min-w-0"
                    title={`Bấm để mở danh sách bài học có ${item.fullName}`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-200 group-hover:text-[#5B8267] dark:group-hover:text-[#b5dec0] transition-colors min-w-0">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: item.fill }}
                        />
                        <span className="truncate">{item.fullName}</span>
                      </div>
                      <span
                        className={cn(
                          "px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ml-1",
                          item.fill === "#64748B" &&
                            "bg-slate-500/15 text-slate-600 dark:bg-slate-500/25 dark:text-slate-300"
                        )}
                        style={
                          item.fill === "#64748B"
                            ? undefined
                            : {
                                backgroundColor: `${item.fill}15`,
                                color: item.fill,
                              }
                        }
                      >
                        {item.percent}%
                      </span>
                    </div>

                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm sm:text-base font-black leading-tight text-slate-900 dark:text-white tabular-nums font-sans shrink-0">
                        {item.formattedSize}
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate text-right">
                        {item.subtext}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Card Footer */}
          <div className="pt-3 mt-3.5 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 flex flex-wrap gap-2 items-center justify-between">
            <span>
              Gồm {kpis.audioAssetCount} tệp âm thanh ·{" "}
              {kpis.videoAndThumbnailCount} tệp video và ảnh
            </span>
            <span className="text-slate-600 dark:text-slate-300 font-medium">
              Tổng: {kpis.formattedStorageSize}
            </span>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* KHỐI 4 (CHART 4): TIẾN ĐỘ KIỂM DUYỆT & TRẠNG THÁI BÀI HỌC (DONUT CHART)     */}
        {/* ========================================================================= */}
        <div className="rounded-3xl bg-white dark:bg-[#151f28] border border-slate-200/70 dark:border-[#84b393]/60 p-5 sm:p-6 shadow-sm flex flex-col justify-between">
          <div>
            {/* Card Header */}
            <div className="flex items-center justify-between mb-2.5">
              <div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#5B8267] dark:bg-[#82C995]" />
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                    Tiến độ kiểm duyệt bài học
                  </h3>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Trạng thái hiện tại của {totalVideosCount} video
                </p>
              </div>
            </div>

            {/* Donut Chart & Status Breakdown List (Fit kín h-[200px]) */}
            {lifecycleChartData.length === 0 ? (
              <div className="h-[200px] my-1 flex items-center justify-center text-xs text-slate-400">
                Chưa có dữ liệu trạng thái bài học.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-stretch my-1">
                {/* Donut graphic with center text (h-[200px], innerRadius=52 outerRadius=78) */}
                <div className="sm:col-span-6 relative h-[200px] flex items-center justify-center">
                  {/* Center Text */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none z-0">
                    <span className="text-2xl font-black text-slate-900 dark:text-white tabular-nums font-sans">
                      {totalVideosCount}
                    </span>
                    <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mt-0.5">
                      Bài học
                    </span>
                  </div>

                  <ResponsiveContainer width="100%" height="100%" className="relative z-10">
                    <PieChart>
                      <Pie
                        data={lifecycleChartData}
                        cx="50%"
                        cy="50%"
                        innerRadius={52}
                        outerRadius={78}
                        paddingAngle={3}
                        isAnimationActive={false}
                        dataKey="value"
                        onClick={(_, index) => handleStatusClick(lifecycleChartData[index])}
                        className="cursor-pointer"
                      >
                        {lifecycleChartData.map((item, index) => (
                          <Cell
                            key={`lifecycle-cell-${index}`}
                            fill={item.color}
                            className="cursor-pointer hover:opacity-85 transition-opacity"
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        wrapperStyle={{ zIndex: 100, pointerEvents: "none" }}
                        allowEscapeViewBox={{ x: true, y: true }}
                        content={({ active, payload }) => {
                          if (active && payload && payload.length) {
                            const d = payload[0].payload;
                            return (
                              <div className="bg-slate-900 text-white p-2.5 rounded-xl text-xs shadow-2xl border border-slate-700/60 pointer-events-none z-50">
                                <div className="flex items-center gap-1.5 font-semibold">
                                  <span
                                    className="w-2 h-2 rounded-full shrink-0"
                                    style={{ backgroundColor: d.color }}
                                  />
                                  <span>{d.name}</span>
                                </div>
                                <div className="mt-1 font-bold" style={{ color: d.color }}>
                                  {d.value} bài ({d.percentage}%)
                                </div>
                                <div className="text-[10px] text-slate-300 mt-1 flex items-center gap-1">
                                  <MousePointerClick className="w-3 h-3 text-[#5B8267] dark:text-[#b5dec0]" />
                                  <span>Bấm để xem danh sách bài học</span>
                                </div>
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                {/* Status Breakdown Detail Rows (chia đều min-h-[200px]) */}
                <div className="sm:col-span-6 min-h-[200px] flex flex-col justify-between gap-1 text-xs">
                  {lifecycleChartData.map((item) => (
                    <button
                      type="button"
                      key={item.status}
                      onClick={() => handleStatusClick(item)}
                      className="flex-1 px-2.5 py-1.5 rounded-xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between cursor-pointer hover:border-[#5B8267]/50 dark:hover:border-[#7da78c]/60 hover:shadow-xs hover:bg-slate-100/70 dark:hover:bg-slate-800/80 hover:z-10 transition-all group"
                      title={`Bấm để mở danh sách bài học ở trạng thái ${item.name}`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="text-slate-700 dark:text-slate-300 font-semibold truncate group-hover:text-slate-900 dark:group-hover:text-white transition-colors">
                          {item.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 font-bold shrink-0 ml-2">
                        <span className="text-slate-900 dark:text-white tabular-nums">
                          {item.value} bài
                        </span>
                        <span className="text-slate-400 font-normal text-[11px] tabular-nums">
                          ({item.percentage}%)
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Card Footer */}
          <div className="pt-3 mt-2.5 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 flex flex-wrap gap-2 items-center justify-between">
            <span>{kpis.activeVideoCount} bài sẵn sàng học</span>
            <span className="text-slate-600 dark:text-slate-300 font-medium">
              {lifecycleChartData.find(item => item.status === "Reviewing")?.value ?? 0} bài đang duyệt phụ đề
            </span>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* DRILL-DOWN MODAL: HIỂN THỊ DANH SÁCH BÀI HỌC THẬT TỪ CƠ SỞ DỮ LIỆU         */}
      {/* ========================================================================= */}
      {drillDown && (
        <MaterialsDrilldownModal
          selection={drillDown}
          onClose={() => setDrillDown(null)}
          onSelectVideo={setPreviewVideo}
          hideBackdrop={!!previewVideo}
        />
      )}

      {/* ========================================================================= */}
      {/* VIDEO PREVIEW MODAL: XEM TRỰC TIẾP VIDEO VÀ PHỤ ĐỀ KHI BẤM TỪ DRILL-DOWN   */}
      {/* ========================================================================= */}
      {previewVideo && (
        <VideoPreviewModal
          video={previewVideo}
          isOpen={!!previewVideo}
          onClose={() => setPreviewVideo(null)}
        />
      )}
    </>
  );
}
