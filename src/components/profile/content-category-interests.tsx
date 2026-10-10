"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Edit3, Sparkles, Check, Clock, CheckCircle2, Flame } from "lucide-react";
import { GenreWatchStat, DailySessionData } from "@/types/profile";
import { MOCK_GENRE_WATCH_STATS, MOCK_DAILY_SESSION } from "@/services/profile-data";
import { INITIAL_CATEGORIES_DATA, CategoryWithPolicies } from "@/services/curator-categories-data";
import { cn } from "@/lib/utils";

interface ContentCategoryInterestsProps {
  stats?: GenreWatchStat[];
  dailySessionData?: DailySessionData;
  isEditing?: boolean;
  selectedInterestIds?: string[];
  onToggleInterest?: (interestId: string) => void;
  onOpenEditModal?: () => void;
}

export const ContentCategoryInterests: React.FC<ContentCategoryInterestsProps> = ({
  stats = MOCK_GENRE_WATCH_STATS,
  dailySessionData = MOCK_DAILY_SESSION,
  isEditing = false,
  selectedInterestIds = ["anime", "news", "vlog", "business", "culture"],
  onToggleInterest,
  onOpenEditModal,
}) => {
  const [activeActivityId, setActiveActivityId] = useState<string | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoaded(true);
    }, 120);
    return () => clearTimeout(timer);
  }, []);

  // Lọc các thể loại theo style và màu sắc chuẩn từ Curator
  const userCuratorCategories = INITIAL_CATEGORIES_DATA.filter((cat) =>
    selectedInterestIds.includes(cat.code)
  );

  // Hiển thị top 5 theo style Curator (nếu chưa chọn đủ thì lấy top 5 mặc định)
  const displayCategories: CategoryWithPolicies[] =
    userCuratorCategories.length > 0
      ? userCuratorCategories.slice(0, 5)
      : INITIAL_CATEGORIES_DATA.slice(0, 5);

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
                {isEditing ? "Chỉnh sửa sở thích & Phiên học" : "Sở thích nội dung & Phiên học hôm nay"}
              </h3>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 font-bold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                {isEditing
                  ? `Đã chọn ${selectedInterestIds.length} thể loại`
                  : "Sở thích đã chọn"}
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-400 border border-[#5B8267]/30">
                <CheckCircle2 className="w-3 h-3" /> Đạt 100% mục tiêu
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isEditing
                ? "Nhấp vào các thể loại bên dưới để chọn hoặc bỏ chọn theo sở thích của bạn"
                : `Thể loại yêu thích & Thời gian học tập hôm nay: ${dailySessionData.totalMinutes} phút (${dailySessionData.completedSessions} phiên)`}
            </p>
          </div>
        </div>

        {/* Right Action / Info */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800/80 px-3 py-1.5 rounded-2xl border border-slate-200 dark:border-slate-700">
            <Flame className="w-4 h-4 text-[#E8A33D] fill-[#E8A33D]" />
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Hôm nay:</span>
            <span className="text-xs font-black text-slate-900 dark:text-white">
              {dailySessionData.totalMinutes} phút
            </span>
          </div>

          {!isEditing && (
            <Link
              href="/profile/interests"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-amber-50 dark:hover:bg-amber-950/40 hover:border-[#E8A33D] text-xs font-bold text-slate-700 dark:text-slate-200 hover:text-[#E8A33D] transition-all shadow-xs group"
            >
              <Edit3 className="w-3.5 h-3.5 text-slate-500 group-hover:text-[#E8A33D] transition-colors" />
              <span>Xem chi tiết</span>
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
        /* View Mode: Bên trái là Sở thích nội dung theo đúng bảng/màu Curator, bên phải là Phiên học hôm nay */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* CỘT TRÁI: Sở thích nội dung theo đúng Table Style & Color của Curator */}
          <div className="lg:col-span-6 space-y-3">
            <div className="flex items-center justify-between pb-0.5">
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#5B8267]" />
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  Sở thích nội dung
                </h4>
              </div>
              <span className="text-[11px] font-semibold text-slate-400">
                Thể loại ưa chuộng
              </span>
            </div>

            {/* Bảng phong cách Curator */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-white dark:bg-slate-900 shadow-2xs">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50/90 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 font-semibold">
                  <tr>
                    <th className="px-3.5 py-3 w-10 text-center whitespace-nowrap font-bold text-slate-600 dark:text-slate-300">
                      #
                    </th>
                    <th className="px-3.5 py-3 whitespace-nowrap font-bold text-slate-600 dark:text-slate-300">
                      Thể loại &amp; Biểu tượng
                    </th>
                    <th className="px-3.5 py-3 text-right whitespace-nowrap font-bold text-slate-600 dark:text-slate-300">
                      Mã Slug
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {displayCategories.map((cat, index) => (
                    <tr
                      key={cat.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      {/* # Index */}
                      <td className="px-3.5 py-2.5 text-center text-slate-400 font-mono text-[11px] whitespace-nowrap font-bold">
                        {index + 1}
                      </td>

                      {/* Thể loại & Biểu tượng */}
                      <td className="px-3.5 py-2.5 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          <div
                            className="w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0 border shadow-2xs"
                            style={{
                              backgroundColor: `${cat.badgeColor}18`,
                              borderColor: `${cat.badgeColor}35`,
                            }}
                          >
                            {cat.icon}
                          </div>
                          <div>
                            <div className="font-japanese font-bold text-xs text-slate-900 dark:text-white">
                              {cat.nameJa}
                            </div>
                            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                              {cat.nameVi}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Mã Slug */}
                      <td className="px-3.5 py-2.5 text-right whitespace-nowrap">
                        <span
                          className="inline-block px-2.5 py-1 rounded-md text-[11px] font-mono font-bold text-white shadow-xs whitespace-nowrap"
                          style={{ backgroundColor: cat.badgeColor }}
                        >
                          #{cat.code}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* CỘT PHẢI: Phiên học hôm nay theo dạng Stack */}
          <div className="lg:col-span-6 space-y-3">
            <div className="flex items-center justify-between pb-0.5">
              <div className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#2E90D9]" />
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  Phiên học hôm nay
                </h4>
              </div>
              <span className="text-[11px] font-semibold text-[#5B8267] dark:text-emerald-400">
                {dailySessionData.totalMinutes} phút hoàn thành
              </span>
            </div>

            <div className="space-y-3">
              {dailySessionData.activities.map((act) => {
                const isHovered = activeActivityId === act.id;
                return (
                  <div
                    key={act.id}
                    onMouseEnter={() => setActiveActivityId(act.id)}
                    onMouseLeave={() => setActiveActivityId(null)}
                    className={cn(
                      "p-3 rounded-2xl border-2 transition-all duration-300 cursor-pointer flex flex-col gap-2",
                      isHovered
                        ? "border-slate-400 dark:border-slate-500 bg-white dark:bg-slate-800 shadow-md scale-[1.01]"
                        : "border-slate-200 dark:border-slate-700/80 bg-slate-50/60 dark:bg-slate-800/40 hover:bg-white dark:hover:bg-slate-800"
                    )}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="w-3 h-3 rounded-full shrink-0 shadow-2xs transition-transform duration-300"
                          style={{
                            backgroundColor: act.color,
                            transform: isHovered ? "scale(1.4)" : "scale(1)",
                          }}
                        />
                        <div>
                          <h4 className="text-xs font-black text-slate-900 dark:text-white">
                            {act.name}
                          </h4>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 line-clamp-1">
                            {act.details}
                          </p>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span
                          className="text-xs font-black transition-transform duration-200 inline-block"
                          style={{
                            color: act.color,
                            transform: isHovered ? "scale(1.05)" : "scale(1)",
                          }}
                        >
                          {act.minutes} phút
                        </span>
                        <span className="block text-[9.5px] font-bold text-slate-400">
                          {act.percentage}% phiên
                        </span>
                      </div>
                    </div>

                    {/* Thanh tiến độ */}
                    <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden shadow-inner">
                      <div
                        className="h-full rounded-full transition-all duration-1000 ease-out"
                        style={{
                          width: isLoaded ? `${act.percentage}%` : "0%",
                          backgroundColor: act.color,
                        }}
                      />
                    </div>
                  </div>
                );
              })}

              {/* Quick Metrics KPI Row */}
              <div className="grid grid-cols-3 gap-2.5 pt-0.5">
                <div className="bg-slate-50/80 dark:bg-slate-800/60 p-2.5 rounded-xl border border-slate-200/90 dark:border-slate-700/80 text-center">
                  <span className="text-[10px] font-bold text-slate-400 block">Số phiên</span>
                  <span className="text-xs font-black text-slate-800 dark:text-white">
                    {dailySessionData.completedSessions} phiên
                  </span>
                </div>
                <div className="bg-slate-50/80 dark:bg-slate-800/60 p-2.5 rounded-xl border border-slate-200/90 dark:border-slate-700/80 text-center">
                  <span className="text-[10px] font-bold text-slate-400 block">Video học</span>
                  <span className="text-xs font-black text-[#2E90D9]">
                    2 video (10p)
                  </span>
                </div>
                <div className="bg-slate-50/80 dark:bg-slate-800/60 p-2.5 rounded-xl border border-slate-200/90 dark:border-slate-700/80 text-center">
                  <span className="text-[10px] font-bold text-slate-400 block">Từ vựng mới</span>
                  <span className="text-xs font-black text-[#5B8267]">
                    +{dailySessionData.wordsLearned} từ
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
