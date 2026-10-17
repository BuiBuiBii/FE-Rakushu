"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Edit3,
  Sparkles,
  Check,
  Play,
  Film,
  Layers,
  ChevronRight,
  ExternalLink,
  Tv,
} from "lucide-react";
import {
  CATEGORIES_WITH_CONTENT,
  CategoryItem,
} from "./create-profile-interests-section";
import { cn } from "@/lib/utils";

interface ContentCategoryInterestsProps {
  isEditing?: boolean;
  selectedInterestIds?: string[];
  onToggleInterest?: (interestId: string) => void;
  onStartEdit?: () => void;
  isLoading?: boolean;
}

export const ContentCategoryInterestsSkeleton: React.FC = () => {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-slate-300 dark:border-slate-800 p-6 md:p-7 shadow-sm space-y-6 animate-pulse">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-slate-200 dark:bg-slate-700" />
            <div className="h-6 w-52 bg-slate-200 dark:bg-slate-700 rounded-lg" />
          </div>
          <div className="h-3.5 w-80 bg-slate-100 dark:bg-slate-800 rounded-md" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Cột trái: Chip thể loại skeleton */}
        <div className="lg:col-span-5 space-y-2.5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-14 w-full rounded-2xl bg-slate-100 dark:bg-slate-800/60" />
          ))}
        </div>

        {/* Cột phải: Video cards skeleton */}
        <div className="lg:col-span-7 rounded-2xl p-4 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="h-5 w-40 bg-slate-200 dark:bg-slate-700 rounded" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            {[1, 2].map((i) => (
              <div key={i} className="rounded-xl border border-slate-200 dark:border-slate-800 p-2 space-y-2 bg-white dark:bg-slate-900">
                <div className="aspect-video w-full rounded-lg bg-slate-200 dark:bg-slate-700" />
                <div className="h-4 w-3/4 bg-slate-200 dark:bg-slate-700 rounded" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

// Kiểm tra xem một thể loại có được người dùng lựa chọn hay không
export const isCategorySelected = (cat: CategoryItem, selectedIds: string[]) => {
  if (!selectedIds || selectedIds.length === 0) return false;
  return selectedIds.some((id) => {
    if (!id) return false;
    const cleanId = id.trim().toLowerCase();
    return (
      cleanId === cat.code.toLowerCase() ||
      cleanId === cat.id.toLowerCase()
    );
  });
};

export const ContentCategoryInterests: React.FC<ContentCategoryInterestsProps> = ({
  isEditing = false,
  selectedInterestIds = [],
  onToggleInterest,
  onStartEdit,
  isLoading = false,
}) => {
  // Lọc các thể loại mà người dùng ĐÃ CHỌN trong hồ sơ
  const userSelectedCategories = React.useMemo(() => {
    return CATEGORIES_WITH_CONTENT.filter((cat) =>
      isCategorySelected(cat, selectedInterestIds)
    );
  }, [selectedInterestIds]);

  // View Mode: nếu đã chọn thì chỉ hiển thị đúng các thể loại đã chọn; nếu chưa chọn thì hiển thị toàn bộ để khám phá
  const displayCategories: CategoryItem[] = React.useMemo(() => {
    if (userSelectedCategories.length > 0) return userSelectedCategories;
    return CATEGORIES_WITH_CONTENT;
  }, [userSelectedCategories]);

  // Thể loại đang được người dùng bấm chọn để xem danh sách video/series bên phải
  const [activeCategoryCode, setActiveCategoryCode] = useState<string>(() => {
    return displayCategories[0]?.code || "ENTERTAINMENT";
  });

  // Tự động đồng bộ activeCategory nếu danh sách displayCategories thay đổi
  React.useEffect(() => {
    if (displayCategories.length > 0 && !displayCategories.some((c) => c.code === activeCategoryCode)) {
      setActiveCategoryCode(displayCategories[0].code);
    }
  }, [displayCategories, activeCategoryCode]);

  // Tab chuyển đổi giữa Video bài học và Series tuyển chọn ở cột phải
  const [contentTypeTab, setContentTypeTab] = useState<"videos" | "series">("videos");

  if (isLoading) {
    return <ContentCategoryInterestsSkeleton />;
  }

  // Dữ liệu thể loại đang được chọn
  const activeCategory =
    displayCategories.find((cat) => cat.code === activeCategoryCode) ||
    displayCategories[0] ||
    CATEGORIES_WITH_CONTENT[0];

  const categoryVideos = activeCategory.videos || [];
  const categorySeries = activeCategory.series || [];

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-slate-300 dark:border-slate-800 p-6 md:p-7 shadow-sm transition-all hover:shadow-md animate-in fade-in slide-in-from-bottom-3 duration-500">
      {/* 1. Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-400 flex items-center justify-center font-bold shadow-sm">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base md:text-lg font-black tracking-tight text-slate-900 dark:text-white uppercase">
                {isEditing ? "Chỉnh sửa sở thích thể loại" : "Sở thích nội dung & Video theo thể loại"}
              </h3>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 font-bold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                {isEditing
                  ? `Đã chọn ${userSelectedCategories.length} thể loại`
                  : `Đã chọn ${userSelectedCategories.length || displayCategories.length} thể loại`}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isEditing
                ? "Nhấp vào các thể loại bên dưới để chọn hoặc bỏ chọn theo sở thích của bạn"
                : "Nhấp vào bất kỳ thể loại nào ở bên trái để khám phá ngay danh sách video và series nổi bật tương ứng"}
            </p>
          </div>
        </div>

        {/* Nút hành động Chỉnh sửa sở thích trực tiếp trên trang */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          {!isEditing && onStartEdit && (
            <button
              type="button"
              onClick={onStartEdit}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 hover:border-[#5B8267] text-xs font-bold text-slate-700 dark:text-slate-200 hover:text-[#5B8267] transition-all shadow-xs group cursor-pointer active:scale-95"
            >
              <Edit3 className="w-3.5 h-3.5 text-slate-500 group-hover:text-[#5B8267] transition-colors" />
              <span>Chỉnh sửa sở thích</span>
            </button>
          )}
        </div>
      </div>

      {/* 2. Main Content */}
      {isEditing ? (
        /* Edit Mode: Chọn thể loại trực tiếp */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
          {CATEGORIES_WITH_CONTENT.map((cat) => {
            const isSelected = isCategorySelected(cat, selectedInterestIds);
            return (
              <div
                key={cat.id}
                onClick={() => onToggleInterest?.(cat.code)}
                className={cn(
                  "p-3.5 rounded-2xl border-2 transition-all cursor-pointer flex items-center justify-between gap-3 group select-none active:scale-98",
                  isSelected
                    ? "border-[#5B8267] bg-[#5B8267]/10 dark:bg-[#5B8267]/20 ring-2 ring-[#5B8267]/30 shadow-xs"
                    : "border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/40 hover:border-slate-300 dark:hover:border-slate-600 hover:bg-white dark:hover:bg-slate-800"
                )}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0 border shadow-2xs"
                    style={{
                      backgroundColor: `${cat.badgeColor}18`,
                      borderColor: `${cat.badgeColor}35`,
                    }}
                  >
                    {cat.icon}
                  </div>
                  <div className="min-w-0">
                    <div className="font-japanese font-bold text-xs text-slate-900 dark:text-white truncate">
                      {cat.nameJa}
                    </div>
                    <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                      {cat.nameVi}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className="inline-block px-2 py-0.5 rounded-md text-[10px] font-mono font-bold text-white shadow-xs whitespace-nowrap"
                    style={{ backgroundColor: cat.badgeColor }}
                  >
                    #{cat.code}
                  </span>
                  <div
                    className={cn(
                      "w-5 h-5 rounded-full flex items-center justify-center transition-all",
                      isSelected
                        ? "bg-[#5B8267] text-white shadow-2xs"
                        : "border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900"
                    )}
                  >
                    {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* View Mode: BÊN TRÁI là Danh sách thể loại đã chọn | BÊN PHẢI là Danh sách Video / Series của thể loại đó */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* CỘT TRÁI (5 Cột): Danh sách Thể loại ưa chuộng */}
          <div className="lg:col-span-5 space-y-3">
            <div className="flex items-center justify-between pb-0.5">
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#5B8267]" />
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  Sở thích nội dung
                </h4>
              </div>
              <span className="text-[11px] font-semibold text-slate-400">
                Bấm thể loại để xem
              </span>
            </div>

            {/* Bảng danh sách thể loại */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-white dark:bg-slate-900 shadow-2xs">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50/90 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 font-semibold">
                  <tr>
                    <th className="px-3 py-3 w-8 text-center whitespace-nowrap font-bold text-slate-500">
                      #
                    </th>
                    <th className="px-3 py-3 whitespace-nowrap font-bold text-slate-600 dark:text-slate-300">
                      Thể loại &amp; Biểu tượng
                    </th>
                    <th className="px-3 py-3 text-right whitespace-nowrap font-bold text-slate-600 dark:text-slate-300">
                      Slug
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {displayCategories.map((cat, index) => {
                    const isActive = activeCategoryCode === cat.code;
                    return (
                      <tr
                        key={cat.id}
                        onClick={() => setActiveCategoryCode(cat.code)}
                        className={cn(
                          "cursor-pointer transition-all select-none group",
                          isActive
                            ? "bg-slate-100/90 dark:bg-slate-800/90 font-bold"
                            : "hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                        )}
                      >
                        {/* # Index & Active Indicator */}
                        <td className="px-3 py-3 text-center whitespace-nowrap">
                          {isActive ? (
                            <div className="w-2 h-2 rounded-full bg-[#5B8267] mx-auto ring-4 ring-[#5B8267]/20" />
                          ) : (
                            <span className="text-slate-400 font-mono text-[11px]">
                              {index + 1}
                            </span>
                          )}
                        </td>

                        {/* Thể loại & Biểu tượng */}
                        <td className="px-3 py-3 whitespace-nowrap">
                          <div className="flex items-center gap-2.5">
                            <div
                              className="w-9 h-9 rounded-xl flex items-center justify-center text-base shrink-0 border shadow-2xs transition-transform group-hover:scale-105"
                              style={{
                                backgroundColor: `${cat.badgeColor}18`,
                                borderColor: `${cat.badgeColor}35`,
                              }}
                            >
                              {cat.icon}
                            </div>
                            <div className="min-w-0">
                              <div
                                className={cn(
                                  "font-japanese text-xs transition-colors truncate",
                                  isActive
                                    ? "font-black text-[#2D3436] dark:text-white"
                                    : "font-bold text-slate-800 dark:text-slate-200"
                                )}
                              >
                                {cat.nameJa}
                              </div>
                              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                                {cat.nameVi}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Mã Slug & Mũi tên */}
                        <td className="px-3 py-3 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            <span
                              className="inline-block px-2 py-0.5 rounded-md text-[10px] font-mono font-bold text-white shadow-xs whitespace-nowrap"
                              style={{ backgroundColor: cat.badgeColor }}
                            >
                              #{cat.code}
                            </span>
                            <ChevronRight
                              className={cn(
                                "w-3.5 h-3.5 transition-transform",
                                isActive
                                  ? "text-[#5B8267] translate-x-0.5"
                                  : "text-slate-300 dark:text-slate-600 opacity-60"
                              )}
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <p className="text-[11px] text-slate-400 italic">
              💡 Bấm vào một dòng thể loại để thay đổi danh sách video &amp; series bên cạnh.
            </p>
          </div>

          {/* CỘT PHẢI (7 Cột): Danh sách Video hoặc Series của thể loại đang được chọn */}
          <div className="lg:col-span-7 space-y-3.5">
            {/* Header của Cột Phải */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-1 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div
                  className="w-8 h-8 rounded-xl flex items-center justify-center text-sm border shadow-2xs"
                  style={{
                    backgroundColor: `${activeCategory.badgeColor}18`,
                    borderColor: `${activeCategory.badgeColor}35`,
                  }}
                >
                  {activeCategory.icon}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-black text-slate-900 dark:text-white">
                      {activeCategory.nameVi}
                    </h4>
                    <span
                      className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold text-white"
                      style={{ backgroundColor: activeCategory.badgeColor }}
                    >
                      #{activeCategory.code}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 font-japanese">
                    {activeCategory.nameJa} · Video &amp; Series học tập
                  </p>
                </div>
              </div>

              {/* Toggle Switcher: Video vs Series */}
              <div className="flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold self-start sm:self-auto border border-slate-200 dark:border-slate-700/80">
                <button
                  type="button"
                  onClick={() => setContentTypeTab("videos")}
                  className={cn(
                    "flex items-center gap-1.5 px-3 py-1 rounded-lg transition-all cursor-pointer",
                    contentTypeTab === "videos"
                      ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-2xs font-black"
                      : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
                  )}
                >
                  <Film className="w-3.5 h-3.5 text-[#5B8267]" />
                  <span>Video ({categoryVideos.length})</span>
                </button>

                <button
                  type="button"
                  onClick={() => setContentTypeTab("series")}
                  className={cn(
                    "flex items-center gap-1.5 px-3 py-1 rounded-lg transition-all cursor-pointer",
                    contentTypeTab === "series"
                      ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-2xs font-black"
                      : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
                  )}
                >
                  <Layers className="w-3.5 h-3.5 text-[#2E90D9]" />
                  <span>Series ({categorySeries.length})</span>
                </button>
              </div>
            </div>

            {/* TAB 1: Danh sách Video của thể loại đã chọn */}
            {contentTypeTab === "videos" && (
              <div className="space-y-3 animate-in fade-in duration-200">
                {categoryVideos.length === 0 ? (
                  <div className="p-8 text-center bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 text-slate-400 space-y-2">
                    <Tv className="w-8 h-8 mx-auto opacity-50" />
                    <p className="text-xs">Chưa có video nào trong thể loại này.</p>
                  </div>
                ) : (
                  categoryVideos.map((video) => (
                    <Link
                      key={video.id}
                      href={`/watch/${video.id}`}
                      className="group p-3 rounded-2xl bg-white dark:bg-slate-800/70 border border-slate-200/90 dark:border-slate-700/80 hover:border-[#5B8267] dark:hover:border-[#5B8267] shadow-2xs hover:shadow-md transition-all flex flex-col sm:flex-row items-start sm:items-center gap-3.5 cursor-pointer"
                    >
                      {/* Video Thumbnail */}
                      <div className="relative aspect-video w-full sm:w-36 shrink-0 rounded-xl overflow-hidden bg-slate-900 border border-slate-200/60 dark:border-slate-700">
                        <img
                          src={video.thumbnail}
                          alt={video.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <div className="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <div className="w-8 h-8 rounded-full bg-white/90 text-slate-900 flex items-center justify-center shadow-md">
                            <Play className="w-3.5 h-3.5 fill-slate-900 ml-0.5" />
                          </div>
                        </div>
                        {/* Duration */}
                        <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/80 text-white font-mono text-[9px] font-bold">
                          {video.duration}
                        </span>
                        {/* JLPT Badge */}
                        <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-[#5B8267] text-white text-[9.5px] font-black shadow-xs">
                          {video.jlptLevel}
                        </span>
                      </div>

                      {/* Video Info */}
                      <div className="min-w-0 flex-1 space-y-1">
                        <h5 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white line-clamp-2 leading-snug group-hover:text-[#5B8267] dark:group-hover:text-[#7ba989] transition-colors">
                          {video.title}
                        </h5>

                        {video.japaneseTitle && (
                          <p className="text-[10px] text-slate-400 font-japanese line-clamp-1">
                            {video.japaneseTitle}
                          </p>
                        )}

                        <div className="pt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-slate-500 dark:text-slate-400">
                          <span className="font-semibold text-slate-700 dark:text-slate-300">
                            {video.channelName}
                          </span>
                          {video.viewsText && (
                            <>
                              <span>•</span>
                              <span>{video.viewsText}</span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="self-end sm:self-center shrink-0">
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#5B8267] dark:text-emerald-400 group-hover:translate-x-0.5 transition-transform">
                          <span>Học ngay</span>
                          <ExternalLink className="w-3 h-3" />
                        </span>
                      </div>
                    </Link>
                  ))
                )}
              </div>
            )}

            {/* TAB 2: Danh sách Series của thể loại đã chọn */}
            {contentTypeTab === "series" && (
              <div className="space-y-3 animate-in fade-in duration-200">
                {categorySeries.length === 0 ? (
                  <div className="p-8 text-center bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 text-slate-400 space-y-2">
                    <Layers className="w-8 h-8 mx-auto opacity-50" />
                    <p className="text-xs">Chưa có series chuyên đề nào cho thể loại này.</p>
                  </div>
                ) : (
                  categorySeries.map((series) => (
                    <div
                      key={series.id}
                      className="group p-4 rounded-2xl bg-white dark:bg-slate-800/70 border border-slate-200/90 dark:border-slate-700/80 hover:border-[#2E90D9] dark:hover:border-[#2E90D9] shadow-2xs hover:shadow-md transition-all flex flex-col sm:flex-row items-start sm:items-center gap-4 cursor-pointer"
                    >
                      {/* Series Cover Thumbnail */}
                      <div className="relative aspect-video w-full sm:w-40 shrink-0 rounded-xl overflow-hidden bg-slate-900 border border-slate-200/60 dark:border-slate-700">
                        <img
                          src={series.coverThumbnail}
                          alt={series.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <div className="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <div className="w-8 h-8 rounded-full bg-white/90 text-slate-900 flex items-center justify-center shadow-md">
                            <Layers className="w-3.5 h-3.5 text-[#2E90D9]" />
                          </div>
                        </div>
                        <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded bg-[#2E90D9] text-white text-[9.5px] font-black shadow-xs">
                          SERIES
                        </span>
                        <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/80 text-white text-[9px] font-bold">
                          {series.episodeCount} tập
                        </span>
                      </div>

                      {/* Series Details */}
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex items-center gap-2">
                          <h5 className="text-sm font-bold text-slate-900 dark:text-white leading-snug group-hover:text-[#2E90D9] dark:group-hover:text-[#5ab1ed] transition-colors">
                            {series.title}
                          </h5>
                        </div>

                        <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                          {series.description}
                        </p>

                        <div className="pt-1 flex items-center gap-2 flex-wrap">
                          {series.tags.map((tag: string, tIdx: number) => (
                            <span
                              key={tIdx}
                              className="px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-300 text-[10px] font-semibold"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="self-end sm:self-center shrink-0">
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#2E90D9] dark:text-[#5ab1ed] group-hover:translate-x-0.5 transition-transform">
                          <span>Khám phá</span>
                          <ExternalLink className="w-3 h-3" />
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
