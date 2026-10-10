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
  Flame,
  Tv,
} from "lucide-react";
import {
  CURATED_CATEGORY_DATA,
  MOCK_LEARNER_SERIES,
  LearnerSeries,
} from "@/services/profile-data";
import {
  INITIAL_CATEGORIES_DATA,
  CategoryWithPolicies,
} from "@/services/curator-categories-data";
import { CuratedCategoryVideo } from "@/types/profile";
import { cn } from "@/lib/utils";

interface ContentCategoryInterestsProps {
  isEditing?: boolean;
  selectedInterestIds?: string[];
  onToggleInterest?: (interestId: string) => void;
  onOpenEditModal?: () => void;
}

// Bổ sung mock series cho các thể loại khác nhau để hiển thị phong phú
const CATEGORY_SERIES_MAP: Record<string, LearnerSeries[]> = {
  anime: [
    MOCK_LEARNER_SERIES[0] || {
      id: "series-1",
      title: "Hội thoại Anime & Tiếng lóng đời thường",
      description:
        "Tuyển tập các đoạn đối thoại biểu cảm tự nhiên từ Jujutsu Kaisen, Frieren, Spy x Family để luyện shadow và bắt chước ngữ điệu nhân vật.",
      coverThumbnail:
        "https://images.unsplash.com/photo-1578632767115-351597cf2477?w=800&auto=format&fit=crop&q=80",
      tags: ["#Anime", "#HoiThoai", "#JLPT_N3"],
      createdAt: "2 tuần trước",
      videoIds: ["saved-1", "saved-2", "saved-3"],
      accentColor: "matcha",
    },
  ],
  vlog: [
    MOCK_LEARNER_SERIES[1] || {
      id: "series-2",
      title: "Vlog đời sống Tokyo & Giao tiếp thực tế",
      description:
        "Tình huống thực tế khi đi quán cà phê, săn đồ vintage, đi siêu thị ban đêm tại Tokyo giúp tự tin giao tiếp khi sang Nhật.",
      coverThumbnail:
        "https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=800&auto=format&fit=crop&q=80",
      tags: ["#TokyoLife", "#CafeVlog", "#N4_N5"],
      createdAt: "3 ngày trước",
      videoIds: ["saved-4", "saved-5", "saved-6"],
      accentColor: "sky",
    },
  ],
  news: [
    {
      id: "series-news",
      title: "Bản tin thời sự NHK Hyojungo Chuyên đề",
      description:
        "Chuỗi bản tin chính luận chuẩn giọng Tokyo (Hyojungo), bồi dưỡng từ vựng báo chí kinh tế và thời sự N2/N1.",
      coverThumbnail:
        "https://images.unsplash.com/photo-1585829365295-ab7cd400c167?w=800&auto=format&fit=crop&q=80",
      tags: ["#NHKNews", "#ChinhLuan", "#JLPT_N2"],
      createdAt: "1 tuần trước",
      videoIds: ["news-1", "news-2"],
      accentColor: "sky",
    },
  ],
  culture: [
    {
      id: "series-culture",
      title: "Văn hóa truyền thống & Mỹ học Nhật Bản",
      description:
        "Khám phá tinh thần Trà đạo Urasenke, kiến trúc cố đô Kyoto và nghệ thuật rèn kiếm Katana cùng nghệ nhân Shokunin.",
      coverThumbnail:
        "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=800&auto=format&fit=crop&q=80",
      tags: ["#TraDao", "#Kyoto", "#WabiSabi"],
      createdAt: "4 ngày trước",
      videoIds: ["culture-1", "culture-2"],
      accentColor: "amber",
    },
  ],
  business: [
    {
      id: "series-business",
      title: "Tiếng Nhật thương mại & Đàm phán doanh nghiệp",
      description:
        "Quy tắc viết email Keigo, phong thái trao danh thiếp Meishi và cách thức thương lượng hợp đồng chuẩn mực.",
      coverThumbnail:
        "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=800&auto=format&fit=crop&q=80",
      tags: ["#Keigo", "#ThuongMai", "#JLPT_N1"],
      createdAt: "5 ngày trước",
      videoIds: ["biz-1", "biz-2"],
      accentColor: "matcha",
    },
  ],
};

export const ContentCategoryInterests: React.FC<ContentCategoryInterestsProps> = ({
  isEditing = false,
  selectedInterestIds = ["anime", "news", "vlog", "business", "culture"],
  onToggleInterest,
}) => {
  // Thể loại đang được người dùng bấm chọn để xem danh sách video/series bên phải
  const [activeCategoryCode, setActiveCategoryCode] = useState<string>("anime");

  // Tab chuyển đổi giữa Video bài học và Series tuyển chọn ở cột phải
  const [contentTypeTab, setContentTypeTab] = useState<"videos" | "series">("videos");

  // Lọc các thể loại theo style và màu sắc chuẩn từ Curator
  const userCuratorCategories = INITIAL_CATEGORIES_DATA.filter((cat) =>
    selectedInterestIds.includes(cat.code)
  );

  // Hiển thị top các thể loại đã chọn (nếu chưa chọn đủ thì lấy top 5 mặc định)
  const displayCategories: CategoryWithPolicies[] =
    userCuratorCategories.length > 0
      ? userCuratorCategories.slice(0, 5)
      : INITIAL_CATEGORIES_DATA.slice(0, 5);

  // Lấy dữ liệu video của thể loại đang được chọn
  const activeCuratedData = CURATED_CATEGORY_DATA.find(
    (item) => item.id.toLowerCase() === activeCategoryCode.toLowerCase()
  );

  // Lấy dữ liệu thể loại Curator đang được chọn
  const activeCategoryMeta =
    INITIAL_CATEGORIES_DATA.find((cat) => cat.code === activeCategoryCode) ||
    displayCategories[0] ||
    INITIAL_CATEGORIES_DATA[0];

  const categoryVideos: CuratedCategoryVideo[] = activeCuratedData?.curatedVideos || [];
  const categorySeries: LearnerSeries[] = CATEGORY_SERIES_MAP[activeCategoryCode] || [];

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
                  ? `Đã chọn ${selectedInterestIds.length} thể loại`
                  : "Sở thích đã chọn"}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isEditing
                ? "Nhấp vào các thể loại bên dưới để chọn hoặc bỏ chọn theo sở thích của bạn"
                : "Nhấp vào bất kỳ thể loại nào ở bên trái để khám phá ngay danh sách video và series nổi bật tương ứng"}
            </p>
          </div>
        </div>

        {/* Nút Xem chi tiết tùy chỉnh sở thích */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          {!isEditing && (
            <Link
              href="/profile/interests"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 hover:border-[#5B8267] text-xs font-bold text-slate-700 dark:text-slate-200 hover:text-[#5B8267] transition-all shadow-xs group"
            >
              <Edit3 className="w-3.5 h-3.5 text-slate-500 group-hover:text-[#5B8267] transition-colors" />
              <span>Quản lý sở thích</span>
            </Link>
          )}
        </div>
      </div>

      {/* 2. Main Content */}
      {isEditing ? (
        /* Edit Mode: Chọn thể loại với style & màu sắc chuẩn của Curator */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
          {INITIAL_CATEGORIES_DATA.map((cat) => {
            const isSelected = selectedInterestIds.includes(cat.code);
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
        /* View Mode: BÊN TRÁI là Danh sách thể loại (Bấm để chọn) | BÊN PHẢI là Danh sách Video / Series của thể loại đó */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* CỘT TRÁI (5 Cột): Danh sách Thể loại ưa chuộng, có thể nhấp chọn */}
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

            {/* Bảng danh sách thể loại có thể chọn */}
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
            {/* Header của Cột Phải: Thông tin thể loại đang chọn & Tabs (Video vs Series) */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-1 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div
                  className="w-8 h-8 rounded-xl flex items-center justify-center text-sm border shadow-2xs"
                  style={{
                    backgroundColor: `${activeCategoryMeta.badgeColor}18`,
                    borderColor: `${activeCategoryMeta.badgeColor}35`,
                  }}
                >
                  {activeCategoryMeta.icon}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-black text-slate-900 dark:text-white">
                      {activeCategoryMeta.nameVi}
                    </h4>
                    <span
                      className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold text-white"
                      style={{ backgroundColor: activeCategoryMeta.badgeColor }}
                    >
                      #{activeCategoryMeta.code}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 font-japanese">
                    {activeCategoryMeta.nameJa} · Video &amp; Series học tập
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
                      href={video.videoHref || "/watch/demo"}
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
                          <span>•</span>
                          <span>{video.viewsText}</span>
                        </div>

                        {video.keyPhrases && video.keyPhrases.length > 0 && (
                          <div className="pt-1 flex items-center gap-1.5 flex-wrap">
                            <span className="text-[9.5px] text-slate-400">Từ khóa:</span>
                            {video.keyPhrases.slice(0, 3).map((phrase, pIdx) => (
                              <span
                                key={pIdx}
                                className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-750 text-slate-600 dark:text-slate-300 text-[9.5px] font-japanese font-semibold"
                              >
                                {phrase}
                              </span>
                            ))}
                          </div>
                        )}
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
                    <Link
                      key={series.id}
                      href={`/profile/series/${series.id}`}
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
                          {series.videoIds.length} video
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
                          <span>Xem series</span>
                          <ExternalLink className="w-3 h-3" />
                        </span>
                      </div>
                    </Link>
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
