"use client";

import React, { useState, useMemo } from "react";
import {
  FolderKanban,
  Tags,
  CheckCircle2,
  XCircle,
  Folder,
  ChevronLeft,
  ChevronRight,
  Search,
} from "lucide-react";
import { SeriesResponse } from "@/types/series";
import { ContentCategoryResponse } from "@/types/content-category";
import { LearnerVideoItem } from "@/types/video-api";
import { cn } from "@/lib/utils";

interface MaterialsTaxonomyTabsProps {
  seriesList: SeriesResponse[];
  categoriesList: ContentCategoryResponse[];
  videos: LearnerVideoItem[];
  isLoading: boolean;
}

export function MaterialsTaxonomyTabs({
  seriesList,
  categoriesList,
  videos,
  isLoading,
}: MaterialsTaxonomyTabsProps) {
  const [activeTab, setActiveTab] = useState<"series" | "category">("series");

  // Series state
  const [seriesSearch, setSeriesSearch] = useState("");
  const [seriesPage, setSeriesPage] = useState(1);
  const seriesPageSize = 10;

  // Category state
  const [categorySearch, setCategorySearch] = useState("");
  const [categoryPage, setCategoryPage] = useState(1);
  const categoryPageSize = 10;

  // Calculate video counts per series and per category
  const videoCountPerSeries = useMemo(() => {
    const counts: Record<string, number> = {};
    videos.forEach((v) => {
      const sId = v.series?.id || (v as any).seriesId;
      if (sId) {
        counts[sId] = (counts[sId] || 0) + 1;
      }
    });
    return counts;
  }, [videos]);

  const videoCountPerCategory = useMemo(() => {
    const counts: Record<string, number> = {};
    videos.forEach((v) => {
      const cId = v.contentCategory?.id || (v as any).contentCategoryId;
      if (cId) {
        counts[cId] = (counts[cId] || 0) + 1;
      }
    });
    return counts;
  }, [videos]);

  // Filtered series
  const filteredSeries = useMemo(() => {
    if (!seriesSearch.trim()) return seriesList;
    const q = seriesSearch.toLowerCase();
    return seriesList.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        (s.japaneseName && s.japaneseName.toLowerCase().includes(q)) ||
        s.slug.toLowerCase().includes(q)
    );
  }, [seriesList, seriesSearch]);

  const totalSeriesPages = Math.max(1, Math.ceil(filteredSeries.length / seriesPageSize));
  const paginatedSeries = useMemo(() => {
    const start = (seriesPage - 1) * seriesPageSize;
    return filteredSeries.slice(start, start + seriesPageSize);
  }, [filteredSeries, seriesPage]);

  // Filtered categories
  const filteredCategories = useMemo(() => {
    if (!categorySearch.trim()) return categoriesList;
    const q = categorySearch.toLowerCase();
    return categoriesList.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.japaneseName && c.japaneseName.toLowerCase().includes(q)) ||
        c.code.toLowerCase().includes(q) ||
        c.slug.toLowerCase().includes(q)
    );
  }, [categoriesList, categorySearch]);

  const totalCategoryPages = Math.max(1, Math.ceil(filteredCategories.length / categoryPageSize));
  const paginatedCategories = useMemo(() => {
    const start = (categoryPage - 1) * categoryPageSize;
    return filteredCategories.slice(start, start + categoryPageSize);
  }, [filteredCategories, categoryPage]);

  return (
    <div className="bg-white dark:bg-[#151f28] border border-slate-100 dark:border-slate-800/80 rounded-3xl p-5 sm:p-6 shadow-sm">
      {/* Header & Tabs Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4 mb-5">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white font-sans flex items-center gap-2">
            <span>Thống kê phân bổ tuyển tập (Series) & thể loại (Category)</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Dữ liệu thống kê số lượng video và trạng thái phân bổ bài học toàn sàn
          </p>
        </div>

        {/* Tab Buttons */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-100/80 dark:bg-slate-800/60 rounded-2xl border border-slate-200/60 dark:border-slate-700/60 shrink-0 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setActiveTab("series")}
            className={cn(
              "flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer",
              activeTab === "series"
                ? "bg-white dark:bg-[#151f28] text-[#5B8267] dark:text-[#b5dec0] shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            )}
          >
            <FolderKanban className="w-3.5 h-3.5" />
            <span>Tuyển tập (Series)</span>
            <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] bg-[#5B8267]/12 text-[#3d654a] border border-[#5B8267]/25 dark:bg-[#5B8267]/25 dark:text-[#b5dec0] dark:border-[#7da78c]/45">
              {seriesList.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("category")}
            className={cn(
              "flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer",
              activeTab === "category"
                ? "bg-white dark:bg-[#151f28] text-[#5B8267] dark:text-[#b5dec0] shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            )}
          >
            <Tags className="w-3.5 h-3.5" />
            <span>Thể loại (Category)</span>
            <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] bg-[#5B8267]/12 text-[#3d654a] border border-[#5B8267]/25 dark:bg-[#5B8267]/25 dark:text-[#b5dec0] dark:border-[#7da78c]/45">
              {categoriesList.length}
            </span>
          </button>
        </div>
      </div>

      {/* TAB 1: THỐNG KÊ TUYỂN TẬP / GIÁO TRÌNH */}
      {activeTab === "series" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={seriesSearch}
                onChange={(e) => {
                  setSeriesSearch(e.target.value);
                  setSeriesPage(1);
                }}
                placeholder="Tìm tên tuyển tập, tiếng Nhật, slug..."
                className="w-full pl-9 pr-3.5 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 text-slate-900 dark:text-white placeholder:text-slate-400"
              />
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto rounded-2xl border border-slate-100 dark:border-slate-800/80">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/70 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800/80 text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider text-[11px]">
                  <th className="py-3 px-4 w-16">Ảnh</th>
                  <th className="py-3 px-4">Tên Tuyển tập</th>
                  <th className="py-3 px-4 w-32">Nguồn</th>
                  <th className="py-3 px-4 w-32 text-center">Số Video</th>
                  <th className="py-3 px-4 w-28 text-center">Thứ tự</th>
                  <th className="py-3 px-4 w-32 text-center">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-slate-700 dark:text-slate-300">
                {isLoading ? (
                  [1, 2, 3, 4].map((i) => (
                    <tr key={i} className="animate-pulse">
                      <td className="py-3 px-4">
                        <div className="w-10 h-10 bg-slate-200 dark:bg-slate-800 rounded-lg" />
                      </td>
                      <td className="py-3 px-4 space-y-1">
                        <div className="w-40 h-3.5 bg-slate-200 dark:bg-slate-800 rounded" />
                        <div className="w-24 h-3 bg-slate-100 dark:bg-slate-800/60 rounded" />
                      </td>
                      <td className="py-3 px-4">
                        <div className="w-16 h-5 bg-slate-200 dark:bg-slate-800 rounded" />
                      </td>
                      <td className="py-3 px-4 text-center">
                        <div className="w-8 h-4 bg-slate-200 dark:bg-slate-800 rounded mx-auto" />
                      </td>
                      <td className="py-3 px-4 text-center">
                        <div className="w-6 h-4 bg-slate-200 dark:bg-slate-800 rounded mx-auto" />
                      </td>
                      <td className="py-3 px-4 text-center">
                        <div className="w-14 h-5 bg-slate-200 dark:bg-slate-800 rounded mx-auto" />
                      </td>
                    </tr>
                  ))
                ) : paginatedSeries.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-400">
                      <Folder className="w-8 h-8 mx-auto mb-2 opacity-40" />
                      <p className="text-sm font-medium">Không tìm thấy tuyển tập nào phù hợp.</p>
                    </td>
                  </tr>
                ) : (
                  paginatedSeries.map((series) => {
                    const videoCount = videoCountPerSeries[series.id] || 0;
                    const isCurated =
                      series.sourceType === "1" ||
                      series.sourceType === "Curated" ||
                      !series.userId;

                    return (
                      <tr
                        key={series.id}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        {/* Thumbnail */}
                        <td className="py-2.5 px-4">
                          <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 overflow-hidden relative flex items-center justify-center shrink-0">
                            {series.thumbnailKey ? (
                              <img
                                src={series.thumbnailKey}
                                alt={series.name}
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  (e.target as HTMLElement).style.display = "none";
                                }}
                              />
                            ) : (
                              <Folder className="w-4 h-4 text-slate-400" />
                            )}
                          </div>
                        </td>

                        {/* Name + Japanese Name */}
                        <td className="py-2.5 px-4 max-w-xs">
                          <div className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {series.name}
                          </div>
                          {series.japaneseName && (
                            <div className="text-[11px] font-japanese text-slate-500 dark:text-slate-400 truncate">
                              {series.japaneseName}
                            </div>
                          )}
                          <div className="text-[10px] text-slate-400 dark:text-slate-500 truncate">
                            /{series.slug}
                          </div>
                        </td>

                        {/* Source Type */}
                        <td className="py-2.5 px-4">
                          {isCurated ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#5B8267]/12 text-[#3d654a] border border-[#5B8267]/25 dark:bg-[#5B8267]/25 dark:text-[#b5dec0] dark:border-[#7da78c]/45">
                              Hệ thống
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#6b9678]/15 text-[#3d654a] border border-[#7da78c]/30 dark:bg-[#5B8267]/25 dark:text-[#b5dec0] dark:border-[#7da78c]/45">
                              Học viên
                            </span>
                          )}
                        </td>

                        {/* Video count */}
                        <td className="py-2.5 px-4 text-center font-semibold text-slate-800 dark:text-slate-200">
                          {videoCount} video
                        </td>

                        {/* Display Order */}
                        <td className="py-2.5 px-4 text-center text-slate-500 dark:text-slate-400">
                          {series.displayOrder ?? 0}
                        </td>

                        {/* Status Badge */}
                        <td className="py-2.5 px-4 text-center">
                          {series.isActive ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#5B8267]/12 text-[#3d654a] border border-[#5B8267]/25 dark:bg-[#5B8267]/25 dark:text-[#b5dec0] dark:border-[#7da78c]/45">
                              <CheckCircle2 className="w-3 h-3 text-[#5B8267] dark:text-[#b5dec0]" />
                              <span>Hoạt động</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                              <XCircle className="w-3 h-3 text-slate-400" />
                              <span>Tạm ẩn</span>
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalSeriesPages > 1 && (
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-2">
              <div>
                Hiển thị {paginatedSeries.length} / {filteredSeries.length} tuyển tập
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSeriesPage((p) => Math.max(1, p - 1))}
                  disabled={seriesPage <= 1}
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <span className="px-2 font-medium">
                  Trang {seriesPage} / {totalSeriesPages}
                </span>
                <button
                  type="button"
                  onClick={() => setSeriesPage((p) => Math.min(totalSeriesPages, p + 1))}
                  disabled={seriesPage >= totalSeriesPages}
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: THỐNG KÊ THỂ LOẠI CHỦ ĐỀ */}
      {activeTab === "category" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={categorySearch}
                onChange={(e) => {
                  setCategorySearch(e.target.value);
                  setCategoryPage(1);
                }}
                placeholder="Tìm mã code, tên thể loại, tiếng Nhật..."
                className="w-full pl-9 pr-3.5 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 focus:outline-none focus:ring-2 focus:ring-[#a3c4ad]/40 text-slate-900 dark:text-white placeholder:text-slate-400"
              />
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto rounded-2xl border border-slate-100 dark:border-slate-800/80">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/70 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800/80 text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider text-[11px]">
                  <th className="py-3 px-4 w-36">Mã Thể loại</th>
                  <th className="py-3 px-4">Tên Thể loại</th>
                  <th className="py-3 px-4 w-40">Màu đại diện</th>
                  <th className="py-3 px-4 w-32 text-center">Số Video</th>
                  <th className="py-3 px-4 w-28 text-center">Thứ tự</th>
                  <th className="py-3 px-4 w-32 text-center">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-slate-700 dark:text-slate-300">
                {isLoading ? (
                  [1, 2, 3, 4].map((i) => (
                    <tr key={i} className="animate-pulse">
                      <td className="py-3 px-4">
                        <div className="w-20 h-5 bg-slate-200 dark:bg-slate-800 rounded" />
                      </td>
                      <td className="py-3 px-4 space-y-1">
                        <div className="w-36 h-3.5 bg-slate-200 dark:bg-slate-800 rounded" />
                        <div className="w-24 h-3 bg-slate-100 dark:bg-slate-800/60 rounded" />
                      </td>
                      <td className="py-3 px-4">
                        <div className="w-24 h-5 bg-slate-200 dark:bg-slate-800 rounded" />
                      </td>
                      <td className="py-3 px-4 text-center">
                        <div className="w-8 h-4 bg-slate-200 dark:bg-slate-800 rounded mx-auto" />
                      </td>
                      <td className="py-3 px-4 text-center">
                        <div className="w-6 h-4 bg-slate-200 dark:bg-slate-800 rounded mx-auto" />
                      </td>
                      <td className="py-3 px-4 text-center">
                        <div className="w-14 h-5 bg-slate-200 dark:bg-slate-800 rounded mx-auto" />
                      </td>
                    </tr>
                  ))
                ) : paginatedCategories.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-400">
                      <Tags className="w-8 h-8 mx-auto mb-2 opacity-40" />
                      <p className="text-sm font-medium">Không tìm thấy thể loại nào phù hợp.</p>
                    </td>
                  </tr>
                ) : (
                  paginatedCategories.map((category) => {
                    const videoCount = videoCountPerCategory[category.id] || 0;
                    const themeColor = category.themeColor || "#5B8267";

                    return (
                      <tr
                        key={category.id}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        {/* Code */}
                        <td className="py-2.5 px-4 font-mono font-bold text-slate-800 dark:text-slate-200">
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-[11px]">
                            {category.code}
                          </span>
                        </td>

                        {/* Name + Japanese Name */}
                        <td className="py-2.5 px-4 max-w-xs">
                          <div className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {category.name}
                          </div>
                          {category.japaneseName && (
                            <div className="text-[11px] font-japanese text-slate-500 dark:text-slate-400 truncate">
                              {category.japaneseName}
                            </div>
                          )}
                        </td>

                        {/* Theme color */}
                        <td className="py-2.5 px-4">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0 shadow-2xs"
                              style={{ backgroundColor: themeColor }}
                            />
                            <span>{themeColor}</span>
                          </span>
                        </td>

                        {/* Video count */}
                        <td className="py-2.5 px-4 text-center font-semibold text-slate-800 dark:text-slate-200">
                          {videoCount} video
                        </td>

                        {/* Display order */}
                        <td className="py-2.5 px-4 text-center text-slate-500 dark:text-slate-400">
                          {category.displayOrder ?? 0}
                        </td>

                        {/* Status Badge */}
                        <td className="py-2.5 px-4 text-center">
                          {category.isActive ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#5B8267]/12 text-[#3d654a] border border-[#5B8267]/25 dark:bg-[#5B8267]/25 dark:text-[#b5dec0] dark:border-[#7da78c]/45">
                              <CheckCircle2 className="w-3 h-3 text-[#5B8267] dark:text-[#b5dec0]" />
                              <span>Hoạt động</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                              <XCircle className="w-3 h-3 text-slate-400" />
                              <span>Tạm ẩn</span>
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalCategoryPages > 1 && (
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-2">
              <div>
                Hiển thị {paginatedCategories.length} / {filteredCategories.length} thể loại
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setCategoryPage((p) => Math.max(1, p - 1))}
                  disabled={categoryPage <= 1}
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <span className="px-2 font-medium">
                  Trang {categoryPage} / {totalCategoryPages}
                </span>
                <button
                  type="button"
                  onClick={() => setCategoryPage((p) => Math.min(totalCategoryPages, p + 1))}
                  disabled={categoryPage >= totalCategoryPages}
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
