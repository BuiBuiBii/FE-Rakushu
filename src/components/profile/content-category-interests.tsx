"use client";

import React from "react";
import {
  Sparkles,
  Check,
} from "lucide-react";
import {
  CATEGORIES_WITH_CONTENT,
  CategoryItem,
} from "./create-profile-interests-section";
import { LearningTimeLineChart } from "./learning-time-line-chart";
import { cn } from "@/lib/utils";

interface ContentCategoryInterestsProps {
  isEditing?: boolean;
  selectedInterestIds?: string[];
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
  dailyLearningMinutes = 20,
  sessionDurationMinutes = 10,
  onDailyLearningMinutesChange,
  onSessionDurationMinutesChange,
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
            {CATEGORIES_WITH_CONTENT.map((cat) => {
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
                        #{cat.code}
                      </span>
                    ) : (
                      <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold text-slate-400 dark:text-slate-500 bg-slate-200/70 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700/60 whitespace-nowrap">
                        #{cat.code}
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
