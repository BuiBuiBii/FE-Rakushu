"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Link2,
  AlertCircle,
  Tag,
  Loader2,
  ChevronDown,
  Check,
  Clock,
  Lock,
  Image as ImageIcon,
  X,
  Upload,
  Sliders,
  Layers,
  ExternalLink,
  Sparkles,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ContentCategoryItem } from "@/types/profile";
import { SeriesResponse } from "@/types/series";
import { SourceTypeOption, getCategoryColor } from "./upload-types";

interface UploadStepTwoProps {
  title: string;
  onTitleChange: (val: string) => void;
  videoSlug: string;
  onSlugChange: (val: string) => void;
  onAutoGenerateSlug: () => void;
  userSlug: string;
  description: string;
  onDescriptionChange: (val: string) => void;
  contentCategoryId: string;
  onCategoryChange: (id: string) => void;
  selectedCategory: ContentCategoryItem | undefined;
  selectedCategoryColor: string;
  categories: ContentCategoryItem[];
  isLoadingCategories: boolean;
  isCategoryDropdownOpen: boolean;
  setIsCategoryDropdownOpen: React.Dispatch<React.SetStateAction<boolean>>;
  categoryDropdownRef: React.RefObject<any>;
  duration: string;
  thumbnailKey: string;
  thumbnailPreviewUrl: string;
  selectedThumbnailFile: File | null;
  isUploadingThumbnail: boolean;
  thumbnailInputRef: React.RefObject<any>;
  onThumbnailChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onRemoveThumbnail: () => void;
  sourceType: string;
  onSourceTypeChange: (val: string) => void;
  availableSourceTypes: SourceTypeOption[];
  seriesId: string;
  onSeriesChange: (id: string) => void;
  selectedSeries: SeriesResponse | undefined;
  mySeries: SeriesResponse[];
  isLoadingSeries: boolean;
  isSeriesDropdownOpen: boolean;
  setIsSeriesDropdownOpen: React.Dispatch<React.SetStateAction<boolean>>;
  seriesDropdownRef: React.RefObject<any>;
  sortOrder: number;
  onSortOrderChange: (val: number) => void;
  enableAiSubtitles: boolean;
  onToggleAiSubtitles: (checked: boolean) => void;
  formFieldErrors: Record<string, string>;
  onBackToStepOne: () => void;
  onProceedToStepThree: () => void;
}

export function UploadStepTwo({
  title,
  onTitleChange,
  videoSlug,
  onSlugChange,
  onAutoGenerateSlug,
  userSlug,
  description,
  onDescriptionChange,
  contentCategoryId,
  onCategoryChange,
  selectedCategory,
  selectedCategoryColor,
  categories,
  isLoadingCategories,
  isCategoryDropdownOpen,
  setIsCategoryDropdownOpen,
  categoryDropdownRef,
  duration,
  thumbnailKey,
  thumbnailPreviewUrl,
  selectedThumbnailFile,
  isUploadingThumbnail,
  thumbnailInputRef,
  onThumbnailChange,
  onRemoveThumbnail,
  sourceType,
  onSourceTypeChange,
  availableSourceTypes,
  seriesId,
  onSeriesChange,
  selectedSeries,
  mySeries,
  isLoadingSeries,
  isSeriesDropdownOpen,
  setIsSeriesDropdownOpen,
  seriesDropdownRef,
  sortOrder,
  onSortOrderChange,
  enableAiSubtitles,
  onToggleAiSubtitles,
  formFieldErrors,
  onBackToStepOne,
  onProceedToStepThree,
}: UploadStepTwoProps) {
  return (
    <>
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Bước 2: Điền thông tin video
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Điền đầy đủ các thông tin của video theo chuẩn hệ thống Rakushu trước khi gửi kiểm duyệt.
          </p>
        </div>

        <button
          type="button"
          onClick={onBackToStepOne}
          className="text-xs text-slate-500 hover:text-slate-900 inline-flex items-center gap-1 font-semibold p-1.5 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Đổi tệp video khác</span>
        </button>
      </div>

      {/* 1. Tiêu đề video (title - bắt buộc) */}
      <div
        className={cn(
          "space-y-1.5 p-4 rounded-2xl bg-white border transition-all shadow-xs",
          formFieldErrors.title
            ? "border-rose-400 ring-2 ring-rose-400/20 bg-rose-50/10"
            : "border-slate-200 focus-within:border-[#5B8267] focus-within:ring-2 focus-within:ring-[#5B8267]/20"
        )}
      >
        <div className="flex items-center justify-between text-xs font-bold text-slate-700">
          <span className="flex items-center gap-1.5">
            <span>Tiêu đề video</span>
            <span className="text-rose-500 font-extrabold">*</span>
          </span>
          <span className="font-mono text-[11px] text-slate-400">
            {title.length}/150
          </span>
        </div>
        <input
          type="text"
          maxLength={150}
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
          placeholder="Thêm tiêu đề mô tả nội dung video của bạn..."
          className="w-full bg-transparent text-sm sm:text-base font-semibold text-slate-900 focus:outline-none placeholder:text-slate-400"
        />
        {formFieldErrors.title ? (
          <span className="text-[11px] font-semibold text-rose-600 flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{formFieldErrors.title}</span>
          </span>
        ) : (
          <span className="text-[11px] text-slate-500 block">
            Tiêu đề rõ ràng giúp học viên dễ dàng tìm thấy và bắt đầu học tập.
          </span>
        )}
      </div>

      {/* 2. Đường dẫn định danh (slug) */}
      <div
        className={cn(
          "space-y-1.5 p-4 rounded-2xl bg-white border transition-all shadow-xs",
          formFieldErrors.slug
            ? "border-rose-400 ring-2 ring-rose-400/20 bg-rose-50/10"
            : "border-slate-200 focus-within:border-[#5B8267] focus-within:ring-2 focus-within:ring-[#5B8267]/20"
        )}
      >
        <div className="flex items-center justify-between text-xs font-bold text-slate-700">
          <span className="flex items-center gap-1.5">
            <Link2 className="w-3.5 h-3.5 text-slate-500" />
            <span>Đường dẫn slug (URL identifier)</span>
            <span className="text-rose-500 font-extrabold">*</span>
          </span>
          <button
            type="button"
            onClick={onAutoGenerateSlug}
            className="text-[11px] text-[#5B8267] hover:underline font-semibold"
          >
            Tự động sinh từ tiêu đề
          </button>
        </div>
        <div className="flex items-center gap-1.5 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200">
          <span className="text-xs text-slate-400 font-mono select-none whitespace-nowrap">
            rakushu.jp/video/
          </span>
          <span
            className="inline-flex items-center text-xs font-mono font-medium text-slate-500 bg-slate-200/80 px-2 py-0.5 rounded border border-slate-300/70 select-none cursor-not-allowed whitespace-nowrap"
            title="Tên người dùng cố định theo họ tên tài khoản của bạn"
          >
            {userSlug || "user"}
          </span>
          <span className="text-xs text-slate-400 font-mono select-none font-bold">
            /
          </span>
          <input
            type="text"
            value={videoSlug}
            onChange={(e) => onSlugChange(e.target.value)}
            placeholder="ten-video-slug"
            className="w-full bg-transparent text-xs font-mono font-medium text-slate-800 focus:outline-none placeholder:text-slate-400"
          />
        </div>
        {formFieldErrors.slug ? (
          <span className="text-[11px] font-semibold text-rose-600 flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{formFieldErrors.slug}</span>
          </span>
        ) : (
          <span className="text-[11px] text-slate-400 block">
            Tên người dùng được cố định để tránh trùng lặp. Bạn chỉ cần tùy chỉnh đường dẫn cho video bài học.
          </span>
        )}
      </div>

      {/* 3. Mô tả video (description) */}
      <div className="space-y-1.5 p-4 rounded-2xl bg-white border border-slate-200 focus-within:border-[#5B8267] focus-within:ring-2 focus-within:ring-[#5B8267]/20 transition-all shadow-xs">
        <div className="flex items-center justify-between text-xs font-bold text-slate-700">
          <span>Mô tả video</span>
          <span className="font-mono text-[11px] text-slate-400">
            {description.length}/5000
          </span>
        </div>
        <textarea
          rows={4}
          maxLength={5000}
          value={description}
          onChange={(e) => onDescriptionChange(e.target.value)}
          placeholder="Giới thiệu nội dung video, từ vựng trọng tâm, điểm ngữ pháp hoặc bối cảnh giao tiếp trong bài..."
          className="w-full bg-transparent text-xs sm:text-sm text-slate-900 focus:outline-none placeholder:text-slate-400 resize-none leading-relaxed"
        />
      </div>

      {/* 4. Thể loại nội dung & Thời lượng */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
        {/* Thể loại */}
        <div
          style={
            selectedCategory
              ? {
                borderColor: `${selectedCategoryColor}40`,
              }
              : undefined
          }
          className={cn(
            "sm:col-span-8 space-y-1.5 p-4 rounded-2xl bg-white border shadow-xs transition-all",
            formFieldErrors.category
              ? "border-rose-400 ring-2 ring-rose-400/20 bg-rose-50/10"
              : "border-slate-200"
          )}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <Tag
                className="w-3.5 h-3.5 transition-colors"
                style={{ color: selectedCategory ? selectedCategoryColor : "#5B8267" }}
              />
              <span>Thể loại nội dung</span>
              <span className="text-rose-500 font-extrabold">*</span>
            </span>
            {isLoadingCategories && (
              <span className="text-[10px] text-slate-400 flex items-center gap-1 font-mono">
                <Loader2 className="w-3 h-3 animate-spin" /> Đang tải...
              </span>
            )}
          </div>

          <div className="relative" ref={categoryDropdownRef}>
            <button
              type="button"
              onClick={() => setIsCategoryDropdownOpen((prev) => !prev)}
              style={
                selectedCategory
                  ? {
                    backgroundColor: `${selectedCategoryColor}18`,
                    borderColor: `${selectedCategoryColor}60`,
                    boxShadow: isCategoryDropdownOpen
                      ? `0 0 0 3px ${selectedCategoryColor}30`
                      : `0 2px 8px ${selectedCategoryColor}15`,
                  }
                  : undefined
              }
              className={cn(
                "w-full rounded-xl px-3.5 py-2.5 text-xs font-semibold focus:outline-none transition-all duration-300 flex items-center justify-between gap-2 text-left cursor-pointer border",
                selectedCategory
                  ? "hover:brightness-95"
                  : "bg-slate-50 hover:bg-slate-100/70 border-slate-200 text-slate-800",
                isCategoryDropdownOpen && !selectedCategory && "ring-2 ring-slate-400 ring-offset-1"
              )}
            >
              {selectedCategory ? (
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <span
                    className="px-2.5 py-1 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 shadow-xs shrink-0"
                    style={{
                      backgroundColor: selectedCategoryColor,
                      color: "#ffffff",
                    }}
                  >
                    <Tag className="w-3 h-3" />
                    <span>{selectedCategory.name}</span>
                  </span>

                  {selectedCategory.japaneseName && (
                    <span
                      className="text-[11px] font-semibold truncate px-2 py-0.5 rounded-md"
                      style={{
                        backgroundColor: `${selectedCategoryColor}22`,
                        color: selectedCategoryColor,
                      }}
                    >
                      ({selectedCategory.japaneseName})
                    </span>
                  )}
                </div>
              ) : (
                <span className="text-slate-400 font-normal">-- Chọn thể loại nội dung --</span>
              )}
              <ChevronDown
                className={cn(
                  "w-4 h-4 transition-transform duration-200 shrink-0",
                  isCategoryDropdownOpen && "rotate-180"
                )}
                style={{ color: selectedCategory ? selectedCategoryColor : "#94a3b8" }}
              />
            </button>

            {isCategoryDropdownOpen && (
              <div className="absolute top-full left-0 right-0 mt-1.5 z-40 bg-white rounded-2xl shadow-xl border border-slate-200/90 p-1.5 space-y-1 max-h-64 overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
                {categories.map((c) => {
                  const color = getCategoryColor(c);
                  const isSelected = c.id === contentCategoryId;

                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        onCategoryChange(c.id);
                        setIsCategoryDropdownOpen(false);
                      }}
                      style={
                        isSelected
                          ? {
                            backgroundColor: `${color}18`,
                            borderColor: `${color}40`,
                          }
                          : undefined
                      }
                      className={cn(
                        "w-full px-3 py-2.5 rounded-xl text-left text-xs flex items-center justify-between gap-2.5 transition-all cursor-pointer group border",
                        isSelected
                          ? "font-bold shadow-xs"
                          : "border-transparent text-slate-700"
                      )}
                      onMouseEnter={(e) => {
                        if (!isSelected) {
                          (e.currentTarget as HTMLElement).style.backgroundColor = `${color}12`;
                          (e.currentTarget as HTMLElement).style.borderColor = `${color}30`;
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (!isSelected) {
                          (e.currentTarget as HTMLElement).style.backgroundColor = "transparent";
                          (e.currentTarget as HTMLElement).style.borderColor = "transparent";
                        }
                      }}
                    >
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <span
                          className="w-3.5 h-3.5 rounded-full shrink-0 ring-2 ring-white shadow-xs transition-transform group-hover:scale-110"
                          style={{ backgroundColor: color }}
                        />
                        <span
                          className="truncate font-semibold"
                          style={isSelected ? { color } : undefined}
                        >
                          {c.name}
                        </span>
                        {c.japaneseName && (
                          <span
                            className="text-[11px] truncate px-1.5 py-0.5 rounded font-medium"
                            style={
                              isSelected
                                ? { backgroundColor: `${color}25`, color }
                                : { color: "#64748b" }
                            }
                          >
                            ({c.japaneseName})
                          </span>
                        )}
                      </div>

                      {isSelected && (
                        <span
                          className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 shadow-xs"
                          style={{ backgroundColor: color, color: "#ffffff" }}
                        >
                          <Check className="w-3 h-3 stroke-[3]" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {formFieldErrors.category ? (
            <span className="text-[11px] font-semibold text-rose-600 flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{formFieldErrors.category}</span>
            </span>
          ) : (
            <span className="text-[10px] text-slate-400 block">
              Chọn danh mục phù hợp để xuất hiện trong thư viện đề xuất.
            </span>
          )}
        </div>

        {/* Thời lượng video (cố định) */}
        <div className="sm:col-span-4 space-y-1.5 p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#5B8267]" />
              <span>Thời lượng</span>
            </span>
            <span className="text-[10px] font-semibold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full flex items-center gap-1">
              <Lock className="w-2.5 h-2.5 text-slate-400" />
              Cố định
            </span>
          </div>
          <div className="relative">
            <input
              type="text"
              value={duration}
              readOnly
              tabIndex={-1}
              title="Thời lượng được tự động nhận diện từ tệp video tải lên và không thể chỉnh sửa."
              placeholder="00:00:00"
              className="w-full bg-slate-100/90 border border-slate-200 rounded-xl pl-3 pr-8 py-2 text-xs font-mono font-bold text-slate-700 cursor-not-allowed select-none focus:outline-none"
            />
            <div className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
              <Lock className="w-3.5 h-3.5" />
            </div>
          </div>
          <span className="text-[10px] text-slate-400 block truncate">
            Tự động đọc từ file video tải lên (hh:mm:ss)
          </span>
        </div>
      </div>

      {/* 5. Ảnh bìa video (Thumbnail) */}
      <div
        className={cn(
          "p-4 rounded-2xl bg-white border space-y-3 shadow-xs transition-all",
          formFieldErrors.thumbnail
            ? "border-rose-400 ring-2 ring-rose-400/20 bg-rose-50/10"
            : "border-slate-200"
        )}
      >
        <input
          ref={thumbnailInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={onThumbnailChange}
        />

        <div className="flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <ImageIcon className="w-3.5 h-3.5 text-[#5B8267]" />
              <span>Hình thu nhỏ (Thumbnail)</span>
              <span className="text-rose-500 font-extrabold">*</span>
            </span>
            <span className="text-[11px] text-slate-500 block mt-0.5">
              Tải lên ảnh bìa bắt mắt để thu hút người học nhấn vào bài học của bạn.
            </span>
          </div>

          {(thumbnailKey || selectedThumbnailFile || thumbnailPreviewUrl) && (
            <button
              type="button"
              onClick={onRemoveThumbnail}
              className="text-[11px] text-rose-500 hover:text-rose-700 flex items-center gap-1 font-semibold cursor-pointer"
            >
              <X className="w-3 h-3" />
              <span>Gỡ ảnh bìa</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
          <div
            onClick={() => {
              if (!isUploadingThumbnail) {
                thumbnailInputRef.current?.click();
              }
            }}
            className={cn(
              "aspect-video rounded-xl border-2 border-dashed flex flex-col items-center justify-center p-4 transition-all cursor-pointer text-center",
              formFieldErrors.thumbnail
                ? "border-rose-400 bg-rose-50/30"
                : thumbnailKey || selectedThumbnailFile
                  ? "border-[#5B8267]/40 bg-[#5B8267]/5"
                  : "border-slate-300 hover:border-slate-400 bg-slate-50 hover:bg-slate-100/70"
            )}
          >
            {isUploadingThumbnail ? (
              <div className="flex flex-col items-center gap-2">
                <Loader2 className="w-6 h-6 animate-spin text-[#5B8267]" />
                <span className="text-xs font-bold text-slate-600">Đang tải ảnh lên S3...</span>
              </div>
            ) : thumbnailPreviewUrl ? (
              <div className="relative w-full h-full rounded-lg overflow-hidden flex items-center justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={thumbnailPreviewUrl}
                  alt="Thumbnail preview"
                  className="w-full h-full object-cover rounded-lg"
                />
                <div className="absolute inset-0 bg-black/40 opacity-0 hover:opacity-100 flex items-center justify-center transition-opacity rounded-lg">
                  <span className="px-3 py-1.5 rounded-lg bg-white/90 text-slate-900 text-xs font-bold shadow-md">
                    Đổi ảnh khác
                  </span>
                </div>
              </div>
            ) : (
              <>
                <div className="w-10 h-10 rounded-full bg-white shadow-2xs flex items-center justify-center text-slate-500 mb-2">
                  <Upload className="w-5 h-5 text-[#5B8267]" />
                </div>
                <span className="text-xs font-bold text-slate-800">
                  Chọn ảnh bìa từ máy
                </span>
                <span className="text-[10px] text-slate-400 mt-0.5">
                  Định dạng JPG, PNG, WEBP (Tỉ lệ 16:9)
                </span>
              </>
            )}
          </div>

          <div className="flex flex-col justify-center space-y-2 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs">
            <span className="font-bold text-slate-700 text-[11px] uppercase tracking-wider">
              Trạng thái ảnh bìa:
            </span>
            {thumbnailKey || selectedThumbnailFile ? (
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[11px]">
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                  <span>{thumbnailKey ? "Ảnh bìa đã tải lên" : "Ảnh bìa đã chọn"}</span>
                </div>
                <p className="text-[11px] text-slate-500">
                  Hình ảnh này sẽ được dùng làm ảnh đại diện cho bài học trên thư viện video.
                </p>
              </div>
            ) : (
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Chưa chọn ảnh bìa. Bạn có thể chọn ảnh từ thiết bị hoặc bấm nút &quot;Lấy ảnh bìa&quot; ở khung xem trước video bên phải.
              </p>
            )}
          </div>
        </div>

        {formFieldErrors.thumbnail && (
          <span className="text-[11px] font-semibold text-rose-600 flex items-center gap-1 pt-0.5">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{formFieldErrors.thumbnail}</span>
          </span>
        )}
      </div>

      {/* 6. Nguồn video */}
      <div className="space-y-1.5 p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
        <span className="text-xs font-bold text-slate-800 block">
          Nguồn video (Source Type)
        </span>
        <select
          value={sourceType}
          onChange={(e) => onSourceTypeChange(e.target.value)}
          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/20 cursor-pointer"
        >
          {availableSourceTypes.map((st) => (
            <option key={st.value} value={st.value}>
              {st.label}
            </option>
          ))}
        </select>
        <span className="text-[10px] text-slate-400 block">
          Định danh phân loại nguồn cấp của nội dung bài học.
        </span>
      </div>

      {/* 7. Cài đặt bổ sung (Series & Sort Order) */}
      <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-3 shadow-xs">
        <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
          <Sliders className="w-3.5 h-3.5 text-[#5B8267]" />
          <span>Cài đặt bổ sung (Tùy chọn)</span>
        </span>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-semibold text-slate-600 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-[#5B8267]" />
                <span>Series</span>
              </label>
              <div className="flex items-center gap-2">
                {isLoadingSeries && (
                  <span className="text-[10px] text-slate-400 flex items-center gap-1 font-mono">
                    <Loader2 className="w-3 h-3 animate-spin" /> Đang tải...
                  </span>
                )}
                <Link
                  href="/my-series"
                  target="_blank"
                  className="text-[10px] text-[#5B8267] hover:underline font-bold inline-flex items-center gap-0.5"
                >
                  <span>Quản lý series</span>
                  <ExternalLink className="w-2.5 h-2.5" />
                </Link>
              </div>
            </div>

            <div className="relative" ref={seriesDropdownRef}>
              <button
                type="button"
                onClick={() => setIsSeriesDropdownOpen((prev) => !prev)}
                style={
                  selectedSeries
                    ? {
                      backgroundColor: "#5B826718",
                      borderColor: "#5B826760",
                      boxShadow: isSeriesDropdownOpen
                        ? "0 0 0 3px #5B826730"
                        : "0 2px 8px #5B826715",
                    }
                    : undefined
                }
                className={cn(
                  "w-full rounded-xl px-3.5 py-2.5 text-xs font-semibold focus:outline-none transition-all duration-300 flex items-center justify-between gap-2 text-left cursor-pointer border",
                  selectedSeries
                    ? "hover:brightness-95"
                    : "bg-slate-50 hover:bg-slate-100/70 border-slate-200 text-slate-800",
                  isSeriesDropdownOpen && !selectedSeries && "ring-2 ring-slate-400 ring-offset-1"
                )}
              >
                {selectedSeries ? (
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <span className="px-2.5 py-1 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 shadow-xs shrink-0 bg-[#5B8267] text-white">
                      <Layers className="w-3 h-3" />
                      <span className="truncate max-w-[120px] sm:max-w-[160px]">{selectedSeries.name}</span>
                    </span>

                    {selectedSeries.japaneseName && (
                      <span className="text-[11px] font-semibold truncate px-2 py-0.5 rounded-md bg-[#5B8267]/15 text-[#5B8267]">
                        ({selectedSeries.japaneseName})
                      </span>
                    )}
                  </div>
                ) : (
                  <span className="text-slate-500 font-normal truncate">-- Không thuộc chuỗi bài (Video lẻ) --</span>
                )}
                <ChevronDown
                  className={cn(
                    "w-4 h-4 transition-transform duration-200 shrink-0",
                    isSeriesDropdownOpen && "rotate-180"
                  )}
                  style={{ color: selectedSeries ? "#5B8267" : "#94a3b8" }}
                />
              </button>

              {isSeriesDropdownOpen && (
                <div className="absolute top-full left-0 right-0 mt-1.5 z-40 bg-white rounded-2xl shadow-xl border border-slate-200/90 p-1.5 space-y-1 max-h-64 overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
                  <button
                    type="button"
                    onClick={() => {
                      onSeriesChange("");
                      setIsSeriesDropdownOpen(false);
                    }}
                    className={cn(
                      "w-full rounded-xl px-3 py-2 text-xs font-semibold flex items-center justify-between gap-2 text-left transition-colors cursor-pointer border border-transparent",
                      !seriesId
                        ? "bg-slate-100 text-slate-900 font-bold border-slate-200 shadow-2xs"
                        : "hover:bg-slate-50 text-slate-700"
                    )}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-2 h-2 rounded-full bg-slate-400 shrink-0" />
                      <span className="truncate">-- Không thuộc chuỗi bài (Video lẻ) --</span>
                    </div>
                    {!seriesId && <Check className="w-3.5 h-3.5 text-slate-700 shrink-0" />}
                  </button>

                  {mySeries.map((s) => {
                    const isSelected = s.id === seriesId;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          onSeriesChange(s.id);
                          setIsSeriesDropdownOpen(false);
                        }}
                        style={
                          isSelected
                            ? {
                              backgroundColor: "#5B826718",
                              borderColor: "#5B826740",
                            }
                            : undefined
                        }
                        className={cn(
                          "w-full rounded-xl px-3 py-2 text-xs font-semibold flex items-center justify-between gap-2 text-left transition-colors cursor-pointer border border-transparent",
                          isSelected
                            ? "shadow-2xs text-[#5B8267]"
                            : "hover:bg-slate-50 text-slate-700"
                        )}
                      >
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <span
                            className="px-2 py-0.5 rounded-md text-[11px] font-bold inline-flex items-center gap-1 shadow-2xs shrink-0"
                            style={{
                              backgroundColor: isSelected ? "#5B8267" : "#5B826720",
                              color: isSelected ? "#ffffff" : "#5B8267",
                            }}
                          >
                            <Layers className="w-3 h-3" />
                            <span className="truncate max-w-[130px] sm:max-w-[170px]">{s.name}</span>
                          </span>

                          {s.japaneseName && (
                            <span className="text-[11px] font-japanese font-medium text-slate-500 truncate">
                              ({s.japaneseName})
                            </span>
                          )}
                        </div>

                        {isSelected && (
                          <Check className="w-3.5 h-3.5 text-[#5B8267] stroke-[2.5] shrink-0" />
                        )}
                      </button>
                    );
                  })}

                  {mySeries.length === 0 && !isLoadingSeries && (
                    <div className="p-3 text-center text-xs text-slate-400">
                      Chưa có chuỗi bài nào. Bạn có thể bấm &quot;Quản lý series&quot; để tạo mới.
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-semibold text-slate-600 block">
                Thứ tự sắp xếp trong chuỗi (Sort Order) <span className="text-rose-500 font-extrabold">*</span>
              </label>
              <span className="text-[10px] text-slate-400 font-medium">Bắt đầu từ 1</span>
            </div>
            <input
              type="number"
              min={1}
              value={sortOrder}
              onChange={(e) => {
                const val = e.target.value === "" ? 0 : parseInt(e.target.value, 10);
                onSortOrderChange(isNaN(val) ? 0 : val);
              }}
              className={cn(
                "w-full bg-slate-50 border rounded-xl px-3 py-2 text-xs font-mono font-bold text-slate-800 focus:outline-none focus:ring-2 transition-all",
                formFieldErrors.sortOrder
                  ? "border-rose-400 ring-2 ring-rose-400/20 bg-rose-50/10"
                  : "border-slate-200 focus:ring-[#5B8267]/20"
              )}
            />
            {formFieldErrors.sortOrder ? (
              <span className="text-[11px] font-semibold text-rose-600 flex items-center gap-1 mt-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{formFieldErrors.sortOrder}</span>
              </span>
            ) : (
              <span className="text-[10px] text-slate-400 block">
                Quy định thứ tự bài học trong chuỗi hoặc danh sách phát (phải &gt; 0, không được để số 0).
              </span>
            )}
          </div>
        </div>
      </div>

      {/* 8. Tùy chọn trích xuất phụ đề AI */}
      {false && (
      <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-2 shadow-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#5B8267]" />
            <span className="text-xs font-bold text-slate-800">
              Tự động nhận diện phụ đề AI &amp; Furigana
            </span>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={enableAiSubtitles}
              onChange={(e) => onToggleAiSubtitles(e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#5B8267]"></div>
          </label>
        </div>
        <p className="text-[11px] text-slate-500">
          Bật tính năng Whisper AI để tự động tạo phụ đề tiếng Nhật, phân giải Kanji sang Furigana hỗ trợ học viên tương tác tra từ vựng.
        </p>
      </div>

      )}

      {/* Nút điều hướng bước 2 */}
      <div className="flex items-center justify-between pt-3">
        <button
          type="button"
          onClick={onBackToStepOne}
          className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs hover:bg-slate-100 transition-all cursor-pointer"
        >
          ← Quay lại bước tải tệp
        </button>
        <button
          type="button"
          onClick={onProceedToStepThree}
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#5B8267] text-white font-bold text-xs hover:bg-[#4a6b54] transition-all shadow-md active:scale-95 cursor-pointer"
        >
          <span>Tiếp theo: Xác nhận thông tin</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </>
  );
}
