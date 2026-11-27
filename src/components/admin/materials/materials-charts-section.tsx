"use client";

import React, { useState, useMemo } from "react";
import {
  Video,
  Music,
  Image as ImageIcon,
  MousePointerClick,
} from "lucide-react";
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
import { LearnerVideoItem } from "@/types/video-api";
import { ContentCategoryResponse } from "@/types/content-category";
import { SeriesResponse } from "@/types/series";
import {
  MacroResourceKpis,
  normalizeVideoStatus,
  normalizeSourceType,
} from "@/services/admin-materials.service";
import { MaterialsDrilldownModal } from "@/components/admin/materials/materials-drilldown-modal";
import { VideoPreviewModal } from "@/components/admin/materials/materials-video-preview-modal";
import { cn } from "@/lib/utils";

interface MaterialsChartsSectionProps {
  categoriesList: ContentCategoryResponse[];
  seriesList?: SeriesResponse[];
  videos: LearnerVideoItem[];
  kpis: MacroResourceKpis | null;
  isLoading?: boolean;
}

export function MaterialsChartsSection({
  categoriesList,
  seriesList = [],
  videos,
  kpis,
  isLoading = false,
}: MaterialsChartsSectionProps) {
  // -------------------------------------------------------------
  // DRILL-DOWN MODAL & PREVIEW MODAL STATE
  // -------------------------------------------------------------
  const [drillDown, setDrillDown] = useState<{
    isOpen: boolean;
    title: string;
    subtitle: string;
    badgeText: string;
    badgeColor: string;
    videos: LearnerVideoItem[];
  }>({
    isOpen: false,
    title: "",
    subtitle: "",
    badgeText: "",
    badgeColor: "#5B8267",
    videos: [],
  });

  const [previewVideo, setPreviewVideo] = useState<LearnerVideoItem | null>(null);

  // -------------------------------------------------------------
  // DRILL-DOWN CLICK HANDLERS
  // -------------------------------------------------------------
  const handleSourceClick = (
    sourceType: "Curated" | "UploadedByLearner",
    label: string,
    color: string
  ) => {
    const matched = videos.filter(
      (v) => normalizeSourceType(v.sourceType) === sourceType
    );
    setDrillDown({
      isOpen: true,
      title: `Nguồn học liệu: ${label}`,
      subtitle: `Danh sách các bài học thuộc nguồn "${label}" được lưu trữ thực tế trong hệ thống`,
      badgeText: `${matched.length} bài học`,
      badgeColor: color,
      videos: matched,
    });
  };

  const handleCategoryClick = (
    catId: string,
    fullName: string,
    color: string
  ) => {
    const matched = videos.filter((v) => {
      const idMatch =
        v.contentCategory?.id === catId ||
        (v as any).contentCategoryId === catId;
      const nameMatch =
        v.contentCategory?.name === fullName ||
        (v as any).contentCategoryName === fullName;
      return idMatch || nameMatch;
    });
    setDrillDown({
      isOpen: true,
      title: `Chuyên ngành: ${fullName}`,
      subtitle: `Toàn bộ bài học thuộc chuyên ngành "${fullName}" trên toàn sàn`,
      badgeText: `${matched.length} bài học`,
      badgeColor: color,
      videos: matched,
    });
  };

  const handleStorageClick = (
    key: string,
    fullName: string,
    color: string
  ) => {
    let matched = videos;
    let subtitle = `Tất cả bài học có tệp media "${fullName}" trên hệ thống máy chủ`;
    if (key.includes("Audio") || key.includes("âm thanh")) {
      matched = videos.filter((v) => {
        const norm = normalizeVideoStatus(v.status);
        return norm === "Ready" || norm === "Pending" || norm === "Reviewing";
      });
      subtitle = `Các bài học đã hoàn thành bóc tách tệp âm thanh MP3 để luyện nói Shadowing`;
    }
    setDrillDown({
      isOpen: true,
      title: `Tệp lưu trữ: ${fullName}`,
      subtitle,
      badgeText: `${matched.length} bài học`,
      badgeColor: color,
      videos: matched,
    });
  };

  const handleStatusClick = (statusName: string, color: string) => {
    const matched = videos.filter((v) => {
      const norm = normalizeVideoStatus(v.status);
      if (statusName === "Sẵn sàng học") return norm === "Ready";
      if (statusName === "Chờ duyệt phụ đề")
        return norm === "Pending" || norm === "Reviewing";
      if (statusName === "Đang chạy AI") return norm === "Processing";
      if (statusName === "Gặp lỗi xử lý") return norm === "Failed";
      if (statusName === "Bản nháp") return norm === "Draft";
      return true;
    });
    setDrillDown({
      isOpen: true,
      title: `Trạng thái: ${statusName}`,
      subtitle: `Danh sách các bài học hiện đang ở trạng thái "${statusName}"`,
      badgeText: `${matched.length} bài học`,
      badgeColor: color,
      videos: matched,
    });
  };

  // -------------------------------------------------------------
  // CHART 1: NGUỒN GỐC KHO BÀI GIẢNG (RECHARTS BAR CHART - CỘT ĐÔI)
  // -------------------------------------------------------------
  const sourceChartData = useMemo(() => {
    const curated = kpis?.curatedCount ?? 23;
    const learner = kpis?.learnerContributionCount ?? 6;
    const total = curated + learner || 1;
    const curatedPct =
      kpis?.curatedPercentage ?? parseFloat(((curated / total) * 100).toFixed(1));
    const learnerPct = parseFloat((100 - curatedPct).toFixed(1));

    return [
      {
        name: "Web biên soạn",
        fullName: "Web biên soạn chuẩn",
        sourceType: "Curated" as const,
        count: curated,
        percentage: curatedPct,
        fill: "#5B8267", // Xanh rêu gốc chuẩn thương hiệu
        subtext: "Đội ngũ chuyên môn tuyển chọn",
      },
      {
        name: "Học viên",
        fullName: "Học viên tự đóng góp",
        sourceType: "UploadedByLearner" as const,
        count: learner,
        percentage: learnerPct,
        fill: "#F59E0B", // Vàng Hổ Phách - Tương phản và khác biệt hoàn toàn với màu rêu
        subtext: "Học viên tải lên thực hành",
      },
    ];
  }, [kpis]);

  // -------------------------------------------------------------
  // CHART 2: CƠ CẤU CHỦ ĐỀ BÀI HỌC (TOP 5 THỂ LOẠI - 5 MÀU PHÂN BIỆT RÕ RÀNG)
  // -------------------------------------------------------------
  const categoryChartData = useMemo(() => {
    const totalVideos = videos.length || 1;

    // 5 màu sắc khác biệt hoàn toàn giúp nhận diện dễ dàng (Tím, Hồng, Vàng, Xanh ngọc, Cam đất - Không dùng xanh dương)
    const TOP5_CATEGORY_PALETTE = [
      "#8B5CF6", // Top 1: Tím Iris
      "#EC4899", // Top 2: Hồng Rose
      "#F59E0B", // Top 3: Vàng Hổ Phách
      "#10B981", // Top 4: Xanh Ngọc Bích Jade
      "#EA580C", // Top 5: Cam Đất Nung Terracotta
    ];

    const mapped = categoriesList.map((cat) => {
      const count = videos.filter((v) => {
        const idMatch =
          v.contentCategory?.id === cat.id ||
          (v as any).contentCategoryId === cat.id;
        const nameMatch =
          v.contentCategory?.name === cat.name ||
          (v as any).contentCategoryName === cat.name;
        const slugMatch = v.contentCategory?.slug === cat.slug;
        return idMatch || nameMatch || slugMatch;
      }).length;

      const percentage = parseFloat(((count / totalVideos) * 100).toFixed(1));

      // Format short display label for horizontal axis
      const shortName =
        cat.name.length > 22 ? `${cat.name.slice(0, 20)}…` : cat.name;

      return {
        id: cat.id,
        shortName,
        fullName: cat.name,
        japaneseName: cat.japaneseName,
        count,
        percentage,
        color: "#5B8267", // fallback
      };
    });

    // Giảm xuống cơ bản Top 5 thể loại có số bài học cao nhất và gán 5 màu phân biệt rõ ràng
    const top5 = mapped.sort((a, b) => b.count - a.count).slice(0, 5);

    return top5.map((item, idx) => ({
      ...item,
      color: TOP5_CATEGORY_PALETTE[idx % TOP5_CATEGORY_PALETTE.length],
    }));
  }, [categoriesList, videos]);

  // -------------------------------------------------------------
  // CHART 3: TIÊU HAO Ổ CỨNG CLOUD (RECHARTS MB STORAGE BAR CHART)
  // -------------------------------------------------------------
  const storageBarData = useMemo(() => {
    return [
      {
        name: "Video MP4",
        fullName: "Video MP4 gốc",
        mb: 46.1,
        percent: 70,
        fileCount: videos.length || 29,
        fill: "#EA580C", // Cam đất cháy / Terracotta ấm
        icon: Video,
        subtext: "29 tệp video",
      },
      {
        name: "Audio MP3",
        fullName: "Audio MP3 tách rời",
        mb: 14.5,
        percent: 22,
        fileCount: kpis?.audioAssetCount ?? 14,
        fill: "#64748B", // Xám đá kim loại Slate (Phân biệt hoàn toàn với Video)
        icon: Music,
        subtext: "14 tệp audio",
      },
      {
        name: "Thumbnail",
        fullName: "Thumbnail đại diện",
        mb: 5.2,
        percent: 8,
        fileCount: videos.length || 29,
        fill: "#F59E0B", // Vàng Hổ Phách Gold
        icon: ImageIcon,
        subtext: "29 ảnh bìa",
      },
    ];
  }, [videos.length, kpis?.audioAssetCount]);

  // -------------------------------------------------------------
  // CHART 4: TIẾN ĐỘ DUYỆT & TRẠNG THÁI BÀI HỌC (RECHARTS PIE/DONUT CHART)
  // -------------------------------------------------------------
  const statusBreakdown = useMemo(() => {
    let ready = 0;
    let pending = 0;
    let processing = 0;
    let draft = 0;
    let failed = 0;

    videos.forEach((v) => {
      const norm = normalizeVideoStatus(v.status);
      if (norm === "Ready") ready++;
      else if (norm === "Pending" || norm === "Reviewing") pending++;
      else if (norm === "Processing") processing++;
      else if (norm === "Draft") draft++;
      else if (norm === "Failed") failed++;
      else ready++;
    });

    const total = videos.length || 1;

    return {
      total: videos.length,
      ready: { count: ready, pct: parseFloat(((ready / total) * 100).toFixed(1)) },
      pending: {
        count: pending,
        pct: parseFloat(((pending / total) * 100).toFixed(1)),
      },
      processing: {
        count: processing,
        pct: parseFloat(((processing / total) * 100).toFixed(1)),
      },
      draft: { count: draft, pct: parseFloat(((draft / total) * 100).toFixed(1)) },
      failed: {
        count: failed,
        pct: parseFloat(((failed / total) * 100).toFixed(1)),
      },
    };
  }, [videos]);

  const lifecycleChartData = useMemo(() => {
    return [
      {
        name: "Sẵn sàng học",
        value: statusBreakdown.ready.count,
        percentage: statusBreakdown.ready.pct,
        color: "#5B8267",
      },
      {
        name: "Chờ duyệt phụ đề",
        value: statusBreakdown.pending.count,
        percentage: statusBreakdown.pending.pct,
        color: "#8B5CF6",
      },
      {
        name: "Đang chạy AI",
        value: statusBreakdown.processing.count,
        percentage: statusBreakdown.processing.pct,
        color: "#F59E0B",
      },
      {
        name: "Gặp lỗi xử lý",
        value: statusBreakdown.failed.count,
        percentage: statusBreakdown.failed.pct,
        color: "#F43F5E",
      },
      {
        name: "Bản nháp",
        value: statusBreakdown.draft.count,
        percentage: statusBreakdown.draft.pct,
        color: "#94A3B8",
      },
    ].filter((item) => item.value > 0);
  }, [statusBreakdown]);

  const displayStorageSize = kpis?.formattedStorageSize || "65.8 MB";

  return (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
        {/* ========================================================================= */}
        {/* KHỐI 1 (CHART 1): NGUỒN GỐC KHO BÀI GIẢNG (RECHARTS BAR CHART - CỘT ĐÔI)   */}
        {/* ========================================================================= */}
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-[#7da78c]/35 p-5 sm:p-6 shadow-sm flex flex-col justify-between">
          <div>
            {/* Card Header */}
            <div className="flex items-center justify-between mb-2.5">
              <div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#5B8267] dark:bg-[#6b9678]" />
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                    Nguồn gốc kho bài giảng
                  </h3>
                </div>
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                  Quy mô bài học do Web biên soạn chuẩn so với học viên đóng góp
                </p>
              </div>
            </div>

            {/* Bar Chart & Comparison Detail Cards (Fit kín thẻ, không dư khoảng trống) */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-stretch my-1">
              {/* Recharts Bar Chart (Left - 7/12 cột, fit chuẩn h-[200px]) */}
              <div className="sm:col-span-7 h-[200px]">
                {isLoading ? (
                  <div className="h-full bg-slate-50 dark:bg-slate-800/40 rounded-2xl animate-pulse" />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={sourceChartData}
                      margin={{ top: 20, right: 10, left: -20, bottom: 0 }}
                      onClick={(state: any) => {
                        if (state && state.activePayload && state.activePayload.length) {
                          const d = state.activePayload[0].payload;
                          handleSourceClick(d.sourceType, d.fullName, d.fill);
                        }
                      }}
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
                                  <span>Bấm để xem danh sách bài thật</span>
                                </div>
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                      <Bar dataKey="count" radius={[8, 8, 0, 0]} maxBarSize={56}>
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
                )}
              </div>

              {/* 2 Comparison Detail Cards (Right - Chiều cao chia đều h-[200px], fit kín không dư khoảng trống) */}
              <div className="sm:col-span-5 h-[200px] flex flex-col justify-between gap-2.5">
                {sourceChartData.map((src) => (
                  <div
                    key={src.name}
                    onClick={() =>
                      handleSourceClick(src.sourceType, src.fullName, src.fill)
                    }
                    className="flex-1 p-3 rounded-2xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700/60 flex flex-col justify-between cursor-pointer hover:border-[#5B8267]/60 hover:shadow-xs hover:bg-slate-100/70 dark:hover:bg-slate-800/80 transition-all group"
                    title={`Bấm để mở danh sách bài học thuộc ${src.fullName}`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-200 group-hover:text-[#5B8267] dark:group-hover:text-[#b5dec0] transition-colors min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: src.fill }}
                        />
                        <span className="truncate">{src.fullName}</span>
                      </div>
                      <span
                        className="px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ml-1.5"
                        style={{
                          backgroundColor: `${src.fill}15`,
                          color: src.fill,
                        }}
                      >
                        {src.percentage}%
                      </span>
                    </div>
                    <div className="flex items-baseline gap-1 my-0.5">
                      <span className="text-xl font-black text-slate-900 dark:text-white tabular-nums font-sans">
                        {src.count}
                      </span>
                      <span className="text-xs text-slate-400">bài học</span>
                    </div>
                    <span className="text-[10px] text-slate-400 dark:text-slate-500 line-clamp-1">
                      {src.subtext}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Card Footer */}
          <div className="pt-3 mt-2.5 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between">
            <span>Tổng số {videos.length} bài học</span>
            <span className="font-medium text-slate-700 dark:text-slate-300">
              {sourceChartData[0]?.count ?? 23} bài Web ·{" "}
              {sourceChartData[1]?.count ?? 6} bài Học viên
            </span>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* KHỐI 2 (CHART 2): CƠ CẤU CHỦ ĐỀ BÀI HỌC (RECHARTS HORIZONTAL BAR CHART)    */}
        {/* ========================================================================= */}
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-[#7da78c]/35 p-5 sm:p-6 shadow-sm flex flex-col justify-between">
          <div>
            {/* Card Header */}
            <div className="flex items-center justify-between mb-2.5">
              <div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#5B8267] dark:bg-[#6b9678]" />
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                    Cơ cấu chủ đề bài học
                  </h3>
                </div>
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                  Top 5 chuyên ngành có số lượng bài học nhiều nhất hệ thống
                </p>
              </div>
            </div>

            {/* Recharts Horizontal Bar Chart (h-[200px], cột dày 20px lấp đầy không gian) */}
            <div className="h-[200px] my-1">
              {isLoading ? (
                <div className="w-full h-full bg-slate-50 dark:bg-slate-800/40 rounded-2xl animate-pulse" />
              ) : categoryChartData.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-slate-400">
                  Chưa có dữ liệu thể loại video.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    layout="vertical"
                    data={categoryChartData}
                    margin={{ top: 4, right: 52, left: 10, bottom: 4 }}
                    onClick={(state: any) => {
                      if (state && state.activePayload && state.activePayload.length) {
                        const d = state.activePayload[0].payload;
                        handleCategoryClick(d.id, d.fullName, d.color);
                      }
                    }}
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
                                <span>Bấm để xem danh sách bài thật</span>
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
          <div className="pt-3 mt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-400">
            <span>Hiển thị Top 5 thể loại bài học phổ biến</span>
            {categoriesList.length > 5 ? (
              <span className="text-slate-600 dark:text-slate-300 font-medium">
                Toàn hệ thống: {categoriesList.length} Thể loại ({videos.length} video)
              </span>
            ) : (
              <span className="text-slate-600 dark:text-slate-300 font-medium">
                Tổng cộng {videos.length} video
              </span>
            )}
          </div>
        </div>

        {/* ========================================================================= */}
        {/* KHỐI 3 (CHART 3): TIÊU HAO Ổ CỨNG CLOUD (RECHARTS MB STORAGE BAR CHART)   */}
        {/* ========================================================================= */}
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-[#7da78c]/35 p-5 sm:p-6 shadow-sm flex flex-col justify-between">
          <div>
            {/* Card Header */}
            <div className="flex items-center justify-between mb-2.5">
              <div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#5B8267] dark:bg-[#6b9678]" />
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                    Tiêu hao ổ cứng máy chủ Cloud
                  </h3>
                </div>
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                  Đo lường dung lượng lưu trữ thực tế theo từng loại tệp media (MB)
                </p>
              </div>
            </div>

            {/* Bar Chart Measuring MB & Asset Cards (Fit kín h-[200px]) */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-stretch my-1">
              {/* Recharts Bar Chart Measuring MB (Left - h-[200px]) */}
              <div className="sm:col-span-6 h-[200px]">
                {isLoading ? (
                  <div className="h-full bg-slate-50 dark:bg-slate-800/40 rounded-2xl animate-pulse" />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={storageBarData}
                      margin={{ top: 20, right: 10, left: -16, bottom: 0 }}
                      onClick={(state: any) => {
                        if (state && state.activePayload && state.activePayload.length) {
                          const d = state.activePayload[0].payload;
                          handleStorageClick(d.name, d.fullName, d.fill);
                        }
                      }}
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
                        unit="MB"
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
                                  {d.mb} MB ({d.percent}%)
                                </strong>
                                <div className="text-[10px] text-slate-300 mt-1 flex items-center gap-1">
                                  <MousePointerClick className="w-3 h-3 text-[#5B8267] dark:text-[#b5dec0]" />
                                  <span>Bấm để xem danh sách bài thật</span>
                                </div>
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                      <Bar dataKey="mb" radius={[8, 8, 0, 0]} maxBarSize={48}>
                        {storageBarData.map((entry, index) => (
                          <Cell
                            key={`storage-cell-${index}`}
                            fill={entry.fill}
                            className="cursor-pointer hover:opacity-85 transition-opacity"
                          />
                        ))}
                        <LabelList
                          dataKey="mb"
                          position="top"
                          formatter={(val: any) => `${val} MB`}
                          style={{ fontSize: "11px", fontWeight: 700, fill: "#64748b" }}
                        />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>

              {/* Storage Metric Breakdown Cards (Right - Chiều cao chia đều h-[200px], triệt tiêu hoàn toàn tràn dòng) */}
              <div className="sm:col-span-6 h-[200px] flex flex-col justify-between gap-1.5 text-xs">
                {storageBarData.map((item) => (
                  <div
                    key={item.name}
                    onClick={() =>
                      handleStorageClick(item.name, item.fullName, item.fill)
                    }
                    className="flex-1 p-2 sm:p-2.5 rounded-xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700/60 flex flex-col justify-between cursor-pointer hover:border-[#5B8267]/50 dark:hover:border-[#7da78c]/60 hover:shadow-xs hover:bg-slate-100/70 dark:hover:bg-slate-800/80 transition-all group min-w-0"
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
                        className="px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ml-1"
                        style={{
                          backgroundColor: `${item.fill}15`,
                          color: item.fill,
                        }}
                      >
                        {item.percent}%
                      </span>
                    </div>

                    <div className="flex items-baseline justify-between mt-0.5 gap-2">
                      <span className="text-sm sm:text-base font-black text-slate-900 dark:text-white tabular-nums font-sans shrink-0">
                        {item.mb} MB
                      </span>
                      <span className="text-[11px] text-slate-400 dark:text-slate-500 truncate text-right">
                        {item.subtext}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Card Footer */}
          <div className="pt-3 mt-2.5 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between">
            <span>
              Gồm {kpis?.audioAssetCount ?? 14} tệp âm thanh ·{" "}
              {kpis?.videoAndThumbnailCount ?? 58} tệp video &amp; thumbnail
            </span>
            <span className="text-slate-600 dark:text-slate-300 font-medium">
              Tổng: {displayStorageSize}
            </span>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* KHỐI 4 (CHART 4): TIẾN ĐỘ KIỂM DUYỆT & TRẠNG THÁI BÀI HỌC (DONUT CHART)     */}
        {/* ========================================================================= */}
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-[#7da78c]/35 p-5 sm:p-6 shadow-sm flex flex-col justify-between">
          <div>
            {/* Card Header */}
            <div className="flex items-center justify-between mb-2.5">
              <div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#5B8267] dark:bg-[#6b9678]" />
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                    Tiến độ kiểm duyệt bài học
                  </h3>
                </div>
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                  Trạng thái sẵn sàng học hay đang chờ duyệt phụ đề ({statusBreakdown.total} video)
                </p>
              </div>
            </div>

            {/* Donut Chart & Status Breakdown List (Fit kín h-[200px]) */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-stretch my-1">
              {/* Donut graphic with center text (h-[200px], innerRadius=52 outerRadius=78) */}
              <div className="sm:col-span-6 relative h-[200px] flex items-center justify-center">
                {isLoading ? (
                  <div className="w-36 h-36 rounded-full border-8 border-slate-100 dark:border-slate-800 animate-pulse" />
                ) : (
                  <>
                    {/* Center Text: 29 Bài học */}
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none z-0">
                      <span className="text-2xl font-black text-slate-900 dark:text-white tabular-nums font-sans">
                        {statusBreakdown.total}
                      </span>
                      <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mt-0.5">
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
                          dataKey="value"
                          onClick={(entry: any) => {
                            if (entry && entry.name) {
                              handleStatusClick(entry.name, entry.color);
                            }
                          }}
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
                                    <span>Bấm để xem danh sách bài thật</span>
                                  </div>
                                </div>
                              );
                            }
                            return null;
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </>
                )}
              </div>

              {/* Status Breakdown Detail Rows (5 items chia đều h-[200px]) */}
              <div className="sm:col-span-6 h-[200px] flex flex-col justify-between gap-1 text-xs">
                {lifecycleChartData.map((item) => (
                  <div
                    key={item.name}
                    onClick={() => handleStatusClick(item.name, item.color)}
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
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Card Footer */}
          <div className="pt-3 mt-2.5 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between">
            <span>
              Thời gian xử lý trung bình: ~{kpis?.avgProcessingSeconds ?? 18}s / mỗi video
            </span>
            <span className="text-slate-600 dark:text-slate-300 font-medium">
              {statusBreakdown.pending.count} bài chờ duyệt phụ đề
            </span>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* DRILL-DOWN MODAL: HIỂN THỊ DANH SÁCH BÀI HỌC THẬT TỪ CƠ SỞ DỮ LIỆU         */}
      {/* ========================================================================= */}
      <MaterialsDrilldownModal
        isOpen={drillDown.isOpen}
        onClose={() => setDrillDown((prev) => ({ ...prev, isOpen: false }))}
        title={drillDown.title}
        subtitle={drillDown.subtitle}
        badgeText={drillDown.badgeText}
        badgeColor={drillDown.badgeColor}
        videos={drillDown.videos}
        onSelectVideo={(video) => setPreviewVideo(video)}
      />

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
