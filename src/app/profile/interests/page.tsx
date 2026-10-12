"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  Plus,
  Play,
  Sparkles,
  Tv,
  Coffee,
  Landmark,
  Newspaper,
  Music,
  Clapperboard,
  Mic,
  Briefcase,
  Flame,
  CheckCircle2,
  ExternalLink,
  SlidersHorizontal,
  Eye,
} from "lucide-react";
import {
  CURATED_CATEGORY_DATA,
} from "@/services/profile-data";
import { CategoryWithCuratedVideos, LearnerProfileResponse, CreateProfileRequest } from "@/types/profile";
import { profileApi } from "@/api";
import { RichTextViewer } from "@/components/ui/rich-text-viewer";

const CATEGORY_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  anime: Tv,
  vlog: Coffee,
  culture: Landmark,
  news: Newspaper,
  music: Music,
  drama: Clapperboard,
  podcast: Mic,
  business: Briefcase,
};

export default function ProfileInterestsPage() {
  const router = useRouter();

  // Selected interest IDs (dữ liệu thật từ tài khoản)
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  // Filter state for page
  const [filterView, setFilterView] = useState<"all" | "selected" | "unselected">("all");
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isSaved, setIsSaved] = useState(false);

  // Nạp sở thích thực tế của người dùng từ Backend API
  useEffect(() => {
    let isMounted = true;
    const loadInterests = async () => {
      try {
        setIsLoading(true);
        const data = await profileApi.getProfile<LearnerProfileResponse>();
        if (!isMounted || !data) return;
        if (data.profile?.interests && data.profile.interests.length > 0) {
          const codes = data.profile.interests
            .map((item) => item.content?.code || item.content?.slug || "")
            .filter(Boolean);
          setSelectedInterests(codes);
        }
      } catch (err) {
        console.error("Không thể tải sở thích từ API:", err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };
    loadInterests();
    return () => {
      isMounted = false;
    };
  }, []);

  // Toggle single category
  const toggleCategory = (id: string) => {
    setSelectedInterests((prev) => {
      const updated = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      return updated;
    });
    setIsSaved(false);
  };

  // Select or Deselect all
  const handleSelectAll = () => {
    if (selectedInterests.length === CURATED_CATEGORY_DATA.length) {
      setSelectedInterests([]);
    } else {
      setSelectedInterests(CURATED_CATEGORY_DATA.map((c) => c.id));
    }
    setIsSaved(false);
  };

  // Save changes lên Backend API
  const handleSave = async () => {
    setIsSaving(true);
    try {
      const payload: Partial<CreateProfileRequest> = {
        interests: selectedInterests.map((code, index) => ({
          categoryCode: code,
          priority: index + 1,
        })),
      };
      await profileApi.updateProfile(payload);
      setIsSaved(true);
      setToastMessage("🎉 Đã lưu sở thích học tập lên hệ thống!");
      setTimeout(() => {
        setToastMessage(null);
      }, 3500);
    } catch (err) {
      console.error("Lỗi khi lưu sở thích:", err);
      setToastMessage("⚠️ Có lỗi khi lưu sở thích. Vui lòng thử lại!");
    } finally {
      setIsSaving(false);
    }
  };

  // Filter categories to display
  const displayedCategories = CURATED_CATEGORY_DATA.filter((cat) => {
    const isSelected = selectedInterests.includes(cat.id);
    if (filterView === "selected") return isSelected;
    if (filterView === "unselected") return !isSelected;
    return true;
  });

  return (
    <div className="w-full max-w-7xl mx-auto space-y-6 pb-20">
      {/* 1. Top Navigation & Breadcrumbs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
        <div className="flex items-center gap-3">
          <Link
            href="/profile"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-800 shadow-2xs transition-all active:scale-95"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Quay lại Hồ sơ</span>
          </Link>

          <span className="text-slate-300 dark:text-slate-700">/</span>

          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Tùy chỉnh sở thích nội dung
          </span>
        </div>

        {/* Action button in header */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleSelectAll}
            className="px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-300 text-xs font-bold transition-all"
          >
            {selectedInterests.length === CURATED_CATEGORY_DATA.length
              ? "Bỏ chọn tất cả"
              : "Chọn tất cả (8/8)"}
          </button>

          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#5B8267] hover:bg-[#4d6f57] text-white text-xs font-bold shadow-xs hover:shadow-md transition-all active:scale-98"
          >
            <Check className="w-4 h-4 stroke-[3]" />
            <span>Lưu thay đổi</span>
          </button>
        </div>
      </div>

      {/* 2. Banner Header */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#5B8267]/10 via-[#2E90D9]/10 to-[#E8A33D]/10 dark:from-slate-900 dark:via-slate-850 dark:to-slate-900 border border-[#5B8267]/20 dark:border-slate-800 p-6 sm:p-8 shadow-xs">
        <div className="relative z-10 max-w-3xl space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-400 text-xs font-extrabold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Cá nhân hóa trải nghiệm Immersion</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
            Tùy chỉnh sở thích nội dung học tập
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-medium leading-relaxed">
            Chọn các thể loại video bạn muốn xem nhiều hơn. Rakushu đã tuyển chọn sẵn các video mẫu tiêu biểu ngay bên cạnh mỗi chủ đề để bạn dễ dàng đánh giá nội dung phù hợp với trình độ và sở thích của mình.
          </p>
        </div>

        {/* Ambient background decoration */}
        <div className="absolute -top-12 -right-12 w-48 h-48 bg-[#5B8267]/10 rounded-full blur-3xl pointer-events-none" />
      </div>

      {/* 3. Filter Bar & Quick Stats */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs">
        {/* Filter View Segmented Pills */}
        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl text-xs font-bold">
          <button
            type="button"
            onClick={() => setFilterView("all")}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              filterView === "all"
                ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs"
                : "text-slate-500 hover:text-slate-700 dark:text-slate-400"
            }`}
          >
            Tất cả thể loại ({CURATED_CATEGORY_DATA.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterView("selected")}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              filterView === "selected"
                ? "bg-white dark:bg-slate-700 text-[#5B8267] dark:text-emerald-400 shadow-xs"
                : "text-slate-500 hover:text-slate-700 dark:text-slate-400"
            }`}
          >
            Đang quan tâm ({selectedInterests.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterView("unselected")}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              filterView === "unselected"
                ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs"
                : "text-slate-500 hover:text-slate-700 dark:text-slate-400"
            }`}
          >
            Chưa chọn ({CURATED_CATEGORY_DATA.length - selectedInterests.length})
          </button>
        </div>

        {/* Counter & Status */}
        <div className="flex items-center gap-3 text-xs font-semibold text-slate-600 dark:text-slate-300 px-2">
          <span>
            Đã chọn:{" "}
            <strong className="text-[#5B8267] dark:text-emerald-400 font-black">
              {selectedInterests.length}/{CURATED_CATEGORY_DATA.length}
            </strong>{" "}
            chủ đề
          </span>
          {isSaved && (
            <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-md">
              <CheckCircle2 className="w-3 h-3" />
              Đã lưu
            </span>
          )}
        </div>
      </div>

      {/* 4. Dedicated Content Categories List with Side-by-Side Curated Videos */}
      <div className="space-y-6">
        {displayedCategories.map((category) => {
          const isSelected = selectedInterests.includes(category.id);
          const IconComponent = CATEGORY_ICONS[category.id] || Tv;

          return (
            <div
              key={category.id}
              className={`rounded-3xl border transition-all duration-200 overflow-hidden shadow-xs ${
                isSelected
                  ? "bg-white dark:bg-slate-900 border-[#5B8267]/60 dark:border-[#5B8267]/60 ring-1 ring-[#5B8267]/20"
                  : "bg-white/70 dark:bg-slate-900/60 border-slate-200/90 dark:border-slate-800 opacity-90 hover:opacity-100"
              }`}
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-100 dark:divide-slate-800">
                {/* LEFT COLUMN: Category Info & Selection Control (col-span-5) */}
                <div className="lg:col-span-4 xl:col-span-4 p-5 sm:p-6 flex flex-col justify-between space-y-4">
                  <div className="space-y-3">
                    {/* Header: Icon + Category Name + Toggle */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 transition-colors ${
                            isSelected
                              ? "bg-[#5B8267] text-white shadow-xs"
                              : "bg-slate-100 dark:bg-slate-800 text-slate-500"
                          }`}
                        >
                          <IconComponent className="w-5 h-5" />
                        </div>
                        <div>
                          <span className="block text-[10px] font-bold font-mono tracking-wider text-slate-400 dark:text-slate-500 uppercase">
                            {category.japaneseName}
                          </span>
                          <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white leading-tight">
                            {category.name}
                          </h3>
                        </div>
                      </div>

                      {/* Status Badge */}
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase shrink-0 ${
                          isSelected
                            ? "bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-400"
                            : "bg-slate-100 dark:bg-slate-800 text-slate-400"
                        }`}
                      >
                        {isSelected ? "Đang chọn" : "Bỏ qua"}
                      </span>
                    </div>

                    {/* Description */}
                    <div className="leading-relaxed">
                      <RichTextViewer content={category.description} compact />
                    </div>

                    {/* Learning Focus Card */}
                    <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-750 space-y-1">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-200">
                        <Sparkles className="w-3.5 h-3.5 text-[#5B8267]" />
                        <span>Trọng tâm học tập:</span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                        {category.learningFocus}
                      </p>
                    </div>

                    {/* Tags */}
                    <div className="flex items-center flex-wrap gap-1.5 pt-1">
                      {category.tags.map((tag) => (
                        <span
                          key={tag}
                          className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Toggle Button */}
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => toggleCategory(category.id)}
                      className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 active:scale-98 ${
                        isSelected
                          ? "bg-[#5B8267] text-white shadow-xs hover:bg-[#4d6f57]"
                          : "border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-[#5B8267] text-slate-600 dark:text-slate-300 hover:text-[#5B8267] hover:bg-[#5B8267]/5"
                      }`}
                    >
                      {isSelected ? (
                        <>
                          <Check className="w-4 h-4 stroke-[3]" />
                          <span>Đang quan tâm thể loại này</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-4 h-4 stroke-[3]" />
                          <span>+ Thêm thể loại này vào sở thích</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* RIGHT COLUMN: Showcase of Curated Videos (col-span-7) */}
                <div className="lg:col-span-8 xl:col-span-8 p-5 sm:p-6 space-y-3 bg-slate-50/50 dark:bg-slate-900/30">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <Flame className="w-3.5 h-3.5 text-amber-500" />
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        Video tiêu biểu được tuyển chọn cho {category.name}
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-400 font-medium hidden sm:inline">
                      {category.curatedVideos.length} video mẫu
                    </span>
                  </div>

                  {/* Curated Videos Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
                    {category.curatedVideos.map((video) => (
                      <div
                        key={video.id}
                        className="group relative rounded-2xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 overflow-hidden shadow-2xs hover:shadow-md transition-all duration-200 flex flex-col justify-between"
                      >
                        {/* Video Thumbnail */}
                        <div className="relative aspect-video w-full overflow-hidden bg-slate-900">
                          <img
                            src={video.thumbnail}
                            alt={video.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />

                          {/* Dark overlay on hover */}
                          <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <div className="w-9 h-9 rounded-full bg-white/90 text-slate-900 flex items-center justify-center shadow-lg transform group-hover:scale-110 transition-transform">
                              <Play className="w-4 h-4 fill-slate-900 ml-0.5" />
                            </div>
                          </div>

                          {/* Duration Badge */}
                          <div className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded-md bg-black/80 text-white font-mono text-[10px] font-bold">
                            {video.duration}
                          </div>

                          {/* Level Badge */}
                          <div className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-[#5B8267] text-white text-[10px] font-black shadow-xs">
                            {video.jlptLevel}
                          </div>
                        </div>

                        {/* Video Info */}
                        <div className="p-3 space-y-2 flex-1 flex flex-col justify-between">
                          <div className="space-y-1">
                            <h4
                              className="text-xs font-bold text-slate-900 dark:text-white line-clamp-2 leading-snug group-hover:text-[#5B8267] transition-colors"
                              title={video.title}
                            >
                              {video.title}
                            </h4>

                            {video.japaneseTitle && (
                              <p className="text-[10px] text-slate-400 font-mono line-clamp-1">
                                {video.japaneseTitle}
                              </p>
                            )}
                          </div>

                          {/* Channel & Views */}
                          <div className="pt-2 border-t border-slate-100 dark:border-slate-700/60 flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400">
                            <span className="truncate max-w-[110px]">{video.channelName}</span>
                            <span className="font-medium shrink-0">{video.viewsText}</span>
                          </div>

                          {/* Sample Vocabulary Chips */}
                          {video.keyPhrases && video.keyPhrases.length > 0 && (
                            <div className="pt-1 flex items-center gap-1 flex-wrap">
                              <span className="text-[9px] text-slate-400 font-semibold">Từ khóa:</span>
                              {video.keyPhrases.slice(0, 2).map((phrase, pIdx) => (
                                <span
                                  key={pIdx}
                                  className="text-[9px] px-1.5 py-0.2 rounded-sm bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 font-mono"
                                >
                                  {phrase}
                                </span>
                              ))}
                            </div>
                          )}

                          {/* Watch Demo Link */}
                          <div className="pt-1">
                            <Link
                              href={video.videoHref}
                              className="w-full inline-flex items-center justify-center gap-1.5 py-1 px-2 rounded-lg bg-slate-100 hover:bg-[#5B8267]/15 dark:bg-slate-700 dark:hover:bg-[#5B8267]/20 text-slate-700 hover:text-[#5B8267] dark:text-slate-200 dark:hover:text-emerald-400 text-[10px] font-bold transition-colors"
                            >
                              <Play className="w-3 h-3 fill-current" />
                              <span>Học thử video này</span>
                            </Link>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* 5. Sticky Bottom Action Bar */}
      <div className="sticky bottom-6 z-40 p-4 rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200 dark:border-slate-800 shadow-xl flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-400 flex items-center justify-center font-black text-sm">
            {selectedInterests.length}
          </div>
          <div>
            <div className="text-xs font-bold text-slate-900 dark:text-white">
              Đã chọn {selectedInterests.length}/{CURATED_CATEGORY_DATA.length} thể loại nội dung
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Bảng tin và đề xuất video sẽ cập nhật ngay khi bạn lưu thay đổi
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/profile"
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            Hủy bỏ
          </Link>
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#5B8267] hover:bg-[#4d6f57] text-white text-xs font-bold shadow-md hover:shadow-lg transition-all active:scale-98"
          >
            <Check className="w-4 h-4 stroke-[3]" />
            <span>Lưu sở thích & Áp dụng</span>
          </button>
        </div>
      </div>

      {/* Transient Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-24 right-6 z-50 px-4 py-3 rounded-2xl bg-slate-900 text-white text-xs font-semibold shadow-2xl border border-slate-700 animate-in fade-in slide-in-from-bottom-2 duration-200 flex items-center gap-2.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
