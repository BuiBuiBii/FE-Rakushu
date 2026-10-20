"use client";

import React from "react";
import { Sparkles, Check } from "lucide-react";
import {
  CATEGORIES_WITH_CONTENT,
  CategoryItem,
} from "./create-profile-interests-section";
import { LearningTimeLineChart } from "./learning-time-line-chart";
import { cn } from "@/lib/utils";
import { profileApi } from "@/api";
import { ContentCategoryItem } from "@/types/profile";
import { toSlug } from "@/lib/slug";

interface ContentCategoryInterestsProps {
  isEditing?: boolean;
  selectedInterestIds?: string[];
  categories?: ContentCategoryItem[];
  dailyLearningMinutes?: number;
  sessionDurationMinutes?: number;
  onDailyLearningMinutesChange?: (minutes: number) => void;
  onSessionDurationMinutesChange?: (minutes: number) => void;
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

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="h-16 w-full rounded-2xl bg-slate-100 dark:bg-slate-800/60" />
        ))}
      </div>

      <div className="pt-2">
        <div className="h-48 rounded-2xl bg-slate-100 dark:bg-slate-800/60" />
      </div>
    </div>
  );
};

export const getCategoryColor = (cat: any): string => {
  if (!cat) return "#5B8267";
  if (cat.themeColor && typeof cat.themeColor === "string" && cat.themeColor.trim()) {
    return cat.themeColor.trim();
  }
  if (cat.badgeColor && typeof cat.badgeColor === "string" && cat.badgeColor.trim()) {
    return cat.badgeColor.trim();
  }
  const palette = [
    "#5B8267", "#2E90D9", "#E8A33D", "#E86A92", "#7C3AED", "#E11D48", "#10B981", "#0D9488", "#475569"
  ];
  const str = cat.slug || cat.code || cat.name || cat.nameVi || cat.id || "";
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  return palette[Math.abs(hash) % palette.length];
};

export const getCategoryIcon = (codeOrName: string, icon?: string): string => {
  if (icon && typeof icon === "string" && icon.trim()) return icon.trim();
  const lower = (codeOrName || "").toLowerCase();
  if (lower.includes("anime") || lower.includes("entertainment") || lower.includes("hoạt họa") || lower.includes("giải trí")) return "🎬";
  if (lower.includes("learn") || lower.includes("học tập") || lower.includes("news") || lower.includes("tin tức")) return "📺";
  if (lower.includes("travel") || lower.includes("du lịch") || lower.includes("vlog") || lower.includes("life") || lower.includes("đời sống")) return "📹";
  if (lower.includes("biz") || lower.includes("business") || lower.includes("kinh doanh") || lower.includes("thương mại") || lower.includes("finance") || lower.includes("tài chính")) return "💼";
  if (lower.includes("culture") || lower.includes("văn hóa") || lower.includes("lịch sử") || lower.includes("society") || lower.includes("xã hội")) return "⛩️";
  if (lower.includes("health") || lower.includes("sức khỏe") || lower.includes("wellness") || lower.includes("ẩm thực") || lower.includes("lifestyle")) return "🌿";
  if (lower.includes("science") || lower.includes("khoa học") || lower.includes("nature") || lower.includes("tự nhiên")) return "🔬";
  if (lower.includes("tech") || lower.includes("công nghệ") || lower.includes("it")) return "💻";
  if (lower.includes("music") || lower.includes("âm nhạc") || lower.includes("art")) return "🎵";
  return "🏷️";
};

// Kiểm tra xem một thể loại có được người dùng lựa chọn hay không
export const isCategorySelected = (cat: any, selectedIds: string[]) => {
  if (!selectedIds || selectedIds.length === 0) return false;
  return selectedIds.some((id) => {
    if (!id) return false;
    const cleanId = String(id).trim().toLowerCase();
    return (
      (cat.code && cleanId === String(cat.code).toLowerCase()) ||
      (cat.id && cleanId === String(cat.id).toLowerCase()) ||
      (cat.slug && cleanId === String(cat.slug).toLowerCase()) ||
      (cat.name && cleanId === String(cat.name).toLowerCase()) ||
      (cat.nameVi && cleanId === String(cat.nameVi).toLowerCase()) ||
      (cat.nameJa && cleanId === String(cat.nameJa).toLowerCase())
    );
  });
};

export interface ProfileCategoryItem {
  id: string;
  code: string;
  slug: string;
  name?: string;
  nameJa: string;
  nameVi: string;
  description: string;
  badgeColor: string;
  themeColor: string;
  icon: string;
}

export const ContentCategoryInterests: React.FC<ContentCategoryInterestsProps> = ({
  isEditing = false,
  selectedInterestIds = [],
  categories: propCategories,
  dailyLearningMinutes = 20,
  sessionDurationMinutes = 10,
  onDailyLearningMinutesChange,
  onSessionDurationMinutesChange,
  onToggleInterest,
  onStartEdit,
  isLoading = false,
}) => {
  const [curatorCategories, setCuratorCategories] = React.useState<ContentCategoryItem[]>([]);

  React.useEffect(() => {
    if (propCategories && propCategories.length > 0) {
      setCuratorCategories(propCategories);
      return;
    }
    let isMounted = true;
    profileApi
      .getContentCategories()
      .then((cats) => {
        if (isMounted && Array.isArray(cats) && cats.length > 0) {
          setCuratorCategories(cats);
        }
      })
      .catch((err) => {
        console.warn("Không thể tải categories từ Curator:", err);
      });
    return () => {
      isMounted = false;
    };
  }, [propCategories]);

  // Danh sách thể loại hiển thị: nạp trực tiếp danh mục do Curator tạo ra
  const displayCategories: ProfileCategoryItem[] = React.useMemo(() => {
    if (curatorCategories.length > 0) {
      return curatorCategories.map((c) => {
        const curatedMock = CATEGORIES_WITH_CONTENT.find(
          (m) =>
            (c.code && m.code.toUpperCase() === c.code.toUpperCase()) ||
            (c.name && m.nameVi.toLowerCase() === c.name.toLowerCase())
        );
        const color = getCategoryColor(c);
        return {
          id: c.id,
          code: c.code,
          slug: c.slug || (c.code ? c.code.toLowerCase() : toSlug(c.name || "")),
          name: c.name,
          nameJa: c.japaneseName || curatedMock?.nameJa || c.name,
          nameVi: c.name || curatedMock?.nameVi || "Chưa đặt tên",
          description: c.description || curatedMock?.description || "Thể loại nội dung tuyển chọn bởi Curator",
          badgeColor: color,
          themeColor: color,
          icon: getCategoryIcon(c.code || c.name, c.icon || curatedMock?.icon),
        };
      });
    }
    return CATEGORIES_WITH_CONTENT.map((m) => ({
      id: m.id,
      code: m.code,
      slug: m.code.toLowerCase(),
      name: m.nameVi,
      nameJa: m.nameJa,
      nameVi: m.nameVi,
      description: m.description,
      badgeColor: m.badgeColor,
      themeColor: m.badgeColor,
      icon: m.icon,
    }));
  }, [curatorCategories]);

  // Lọc các thể loại mà người dùng ĐÃ CHỌN trong hồ sơ
  const userSelectedCategories = React.useMemo(() => {
    return displayCategories.filter((cat) =>
      isCategorySelected(cat, selectedInterestIds)
    );
  }, [displayCategories, selectedInterestIds]);

  if (isLoading) {
    return <ContentCategoryInterestsSkeleton />;
  }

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
                {isEditing ? "Chỉnh sửa sở thích thể loại" : "Sở thích nội dung học tập"}
              </h3>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 font-bold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                Đã chọn {userSelectedCategories.length} thể loại
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isEditing
                ? "Nhấp vào các thể loại bên dưới để chọn hoặc bỏ chọn theo sở thích của bạn"
                : "Các chủ đề và thể loại nội dung tiếng Nhật bạn quan tâm trong lộ trình học tập"}
            </p>
          </div>
        </div>
      </div>

      {/* 2. Main Content */}
      {isEditing ? (
        <div className="space-y-4">
          {/* Edit Mode: Chọn thể loại trực tiếp */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
            {displayCategories.map((cat) => {
              const isSelected = isCategorySelected(cat, selectedInterestIds);
              return (
                <div
                  key={cat.id}
                  onClick={() => {
                    if (isSelected) {
                      const matchedItem = selectedInterestIds.find((id) => {
                        const cleanId = String(id).trim().toLowerCase();
                        return (
                          (cat.code && cleanId === String(cat.code).toLowerCase()) ||
                          (cat.id && cleanId === String(cat.id).toLowerCase()) ||
                          (cat.slug && cleanId === String(cat.slug).toLowerCase()) ||
                          (cat.name && cleanId === String(cat.name).toLowerCase()) ||
                          (cat.nameVi && cleanId === String(cat.nameVi).toLowerCase())
                        );
                      });
                      onToggleInterest?.(matchedItem || cat.code || cat.slug || cat.id);
                    } else {
                      onToggleInterest?.(cat.code || cat.slug || cat.id);
                    }
                  }}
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
                      #{cat.slug || cat.code}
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

          {/* Biểu đồ Line Chart Nhịp độ học tập (Chế độ chỉnh sửa) */}
          <LearningTimeLineChart
            dailyLearningMinutes={dailyLearningMinutes}
            sessionDurationMinutes={sessionDurationMinutes}
            isEditing={true}
            onDailyLearningMinutesChange={onDailyLearningMinutesChange}
            onSessionDurationMinutesChange={onSessionDurationMinutesChange}
          />
        </div>
      ) : (
        /* View Mode: Hiển thị tất cả thể loại, các phần chưa chọn chuyển sang màu xám nhạt thay vì ẩn đi */
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
            {displayCategories.map((cat) => {
              const isSelected = isCategorySelected(cat, selectedInterestIds);

              return (
                <div
                  key={cat.id}
                  className={cn(
                    "p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-3 select-none",
                    isSelected
                      ? "border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs hover:shadow-xs group"
                      : "border-slate-200/60 dark:border-slate-800/50 bg-slate-100/40 dark:bg-slate-800/20 opacity-60"
                  )}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={cn(
                        "w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0 border shadow-2xs transition-transform",
                        isSelected
                          ? "group-hover:scale-105"
                          : "bg-slate-100 dark:bg-slate-800 border-slate-200/60 dark:border-slate-700/50 grayscale opacity-60"
                      )}
                      style={
                        isSelected
                          ? {
                            backgroundColor: `${cat.badgeColor}18`,
                            borderColor: `${cat.badgeColor}35`,
                          }
                          : undefined
                      }
                    >
                      {cat.icon}
                    </div>
                    <div className="min-w-0">
                      <div
                        className={cn(
                          "font-japanese font-bold text-xs truncate",
                          isSelected
                            ? "text-slate-900 dark:text-white"
                            : "text-slate-400 dark:text-slate-500"
                        )}
                      >
                        {cat.nameJa}
                      </div>
                      <div
                        className={cn(
                          "text-[11px] font-medium truncate",
                          isSelected
                            ? "text-slate-500 dark:text-slate-400"
                            : "text-slate-400/80 dark:text-slate-600"
                        )}
                      >
                        {cat.nameVi}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {isSelected ? (
                      <span
                        className="inline-block px-2 py-0.5 rounded-md text-[10px] font-mono font-bold text-white shadow-2xs whitespace-nowrap"
                        style={{ backgroundColor: cat.badgeColor }}
                      >
                        #{cat.slug || cat.code}
                      </span>
                    ) : (
                      <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold text-slate-400 dark:text-slate-500 bg-slate-200/70 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700/60 whitespace-nowrap">
                        #{cat.slug || cat.code}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Biểu đồ Line Chart Nhịp độ học tập (Chế độ xem) */}
          <LearningTimeLineChart
            dailyLearningMinutes={dailyLearningMinutes}
            sessionDurationMinutes={sessionDurationMinutes}
            isEditing={false}
          />
        </div>
      )}
    </div>
  );
};
