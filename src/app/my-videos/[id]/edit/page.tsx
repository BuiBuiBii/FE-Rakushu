"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Edit3,
  Tag,
  Layers,
  ChevronDown,
  ExternalLink,
  Copy,
  Clock,
  Play,
  FileVideo,
  ShieldCheck,
  AlertTriangle,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { videoApi, profileApi, seriesApi } from "@/api";
import { ContentCategoryItem } from "@/types/profile";
import { SeriesResponse } from "@/types/series";
import { LearnerVideoItem, UpdateVideoRequest } from "@/types/video-api";
import { cn } from "@/lib/utils";
import { toSlug } from "@/lib/slug";
import { getCategoryColor } from "@/components/profile/content-category-interests";

function parseApiError(err: any): string {
  if (!err) return "Đã xảy ra lỗi không xác định.";
  const response = err.response;
  if (!response) {
    return err.message || "Không thể kết nối đến máy chủ.";
  }
  const status = response.status;
  const statusText = response.statusText || "";
  const data = response.data;
  const header = `[HTTP ${status}${statusText ? ` - ${statusText}` : ""}]:`;

  if (typeof data === "string" && data.trim()) return `${header} ${data.trim()}`;
  if (data && typeof data === "object") {
    if (data.errors && typeof data.errors === "object") {
      const errorLines: string[] = [];
      for (const [field, msgs] of Object.entries(data.errors)) {
        if (Array.isArray(msgs)) {
          errorLines.push(`• ${field}: ${msgs.join("; ")}`);
        } else if (typeof msgs === "string") {
          errorLines.push(`• ${field}: ${msgs}`);
        }
      }
      if (errorLines.length > 0) {
        return `${header} ${data.title || "Dữ liệu không hợp lệ:"}\n${errorLines.join("\n")}`;
      }
    }
    const msg = data.detail || data.message || data.title;
    if (msg) return `${header} ${msg}`;
  }
  return `${header} Cập nhật thông tin video thất bại.`;
}

export default function EditVideoPage() {
  const params = useParams();
  const router = useRouter();
  const videoId = typeof params?.id === "string" ? params.id : Array.isArray(params?.id) ? params.id[0] : "";

  // Data states
  const [video, setVideo] = useState<LearnerVideoItem | null>(null);
  const [categories, setCategories] = useState<ContentCategoryItem[]>([]);
  const [mySeries, setMySeries] = useState<SeriesResponse[]>([]);

  // Form states
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [contentCategoryId, setContentCategoryId] = useState("");
  const [seriesId, setSeriesId] = useState("");
  const [sortOrder, setSortOrder] = useState<number>(1);

  // UI & loading states
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Dropdown states
  const [isCategoryDropdownOpen, setIsCategoryDropdownOpen] = useState(false);
  const [isSeriesDropdownOpen, setIsSeriesDropdownOpen] = useState(false);
  const categoryDropdownRef = useRef<HTMLDivElement | null>(null);
  const seriesDropdownRef = useRef<HTMLDivElement | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        categoryDropdownRef.current &&
        !categoryDropdownRef.current.contains(event.target as Node)
      ) {
        setIsCategoryDropdownOpen(false);
      }
      if (
        seriesDropdownRef.current &&
        !seriesDropdownRef.current.contains(event.target as Node)
      ) {
        setIsSeriesDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Fetch Video details, Categories, and Series
  useEffect(() => {
    if (!videoId) return;
    let isMounted = true;

    const loadData = async () => {
      setIsLoading(true);
      setErrorMsg(null);
      try {
        const [catsRes, seriesRes] = await Promise.all([
          profileApi.getContentCategories().catch(() => []),
          seriesApi.getMySeries().catch(() => []),
        ]);

        if (isMounted) {
          if (Array.isArray(catsRes) && catsRes.length > 0) setCategories(catsRes);
          if (Array.isArray(seriesRes)) setMySeries(seriesRes);
        }

        // Fetch video details
        let videoData: LearnerVideoItem | null = null;
        try {
          videoData = await videoApi.getVideoById(videoId);
        } catch {
          // Fallback: check myVideos list
          const myVids = await videoApi.getMyVideos({ pageSize: 50 });
          const matched = myVids.items.find((item) => item.id === videoId);
          if (matched) videoData = matched;
        }

        if (isMounted) {
          if (videoData) {
            setVideo(videoData);
            setTitle(videoData.title || "");
            setDescription(videoData.description || "");
            setContentCategoryId(videoData.contentCategory?.id || "");
            setSeriesId(videoData.series?.id || "");
            setSortOrder(videoData.sortOrder !== undefined && videoData.sortOrder > 0 ? videoData.sortOrder : 1);
          } else {
            setErrorMsg("Không tìm thấy thông tin video bài học này trong hệ thống.");
          }
        }
      } catch (err: any) {
        console.error("Lỗi khi tải thông tin video:", err);
        if (isMounted) {
          setErrorMsg(parseApiError(err));
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    loadData();
    return () => {
      isMounted = false;
    };
  }, [videoId]);

  // Selected Category & Color
  const selectedCategory = useMemo(() => {
    return categories.find((c) => c.id === contentCategoryId) || null;
  }, [categories, contentCategoryId]);

  const selectedCategoryColor = useMemo(() => {
    return selectedCategory ? getCategoryColor(selectedCategory) : "#5B8267";
  }, [selectedCategory]);

  // Selected Series
  const selectedSeries = useMemo(() => {
    return mySeries.find((s) => s.id === seriesId) || null;
  }, [mySeries, seriesId]);

  // Copy UUID
  const handleCopyId = () => {
    if (!videoId) return;
    navigator.clipboard.writeText(videoId);
    setCopiedId(true);
    showToast("Đã sao chép mã định danh video vào bộ nhớ tạm!");
    setTimeout(() => setCopiedId(false), 2000);
  };

  // Submit Handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMsg("Vui lòng nhập tiêu đề cho video bài học.");
      return;
    }

    const sortNum = Number(sortOrder);
    if (isNaN(sortNum) || sortNum <= 0) {
      setErrorMsg("Thứ tự hiển thị (Sort Order) phải là số nguyên lớn hơn 0.");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    const guidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
    const validSeriesId = seriesId.trim() && guidRegex.test(seriesId.trim()) ? seriesId.trim() : undefined;
    const validCategoryId = contentCategoryId.trim() && guidRegex.test(contentCategoryId.trim())
      ? contentCategoryId.trim()
      : (contentCategoryId.trim() || undefined);

    const payload: UpdateVideoRequest = {
      title: title.trim(),
      description: description.trim() || undefined,
      contentCategoryId: validCategoryId,
      seriesId: validSeriesId,
      sortOrder: sortNum,
    };

    try {
      await videoApi.updateVideo(videoId, payload);
      showToast("🎉 Đã lưu thay đổi thông tin bài học thành công!");
      setTimeout(() => {
        router.push("/my-videos");
      }, 700);
    } catch (err: any) {
      console.error("Lỗi khi gọi PUT /api/videos/{id}:", err);
      const detailed = parseApiError(err);
      setErrorMsg(detailed);
      setIsSubmitting(false);
    }
  };

  // Status Helpers
  const statusStr = (video?.status || "").toLowerCase();
  const isApproved = statusStr === "approved" || statusStr === "published" || statusStr === "completed";
  const isPendingReview = statusStr === "pending" || statusStr === "pending_review" || !statusStr;
  const isProcessing = statusStr === "processing";
  const isRejected = statusStr === "rejected";

  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto py-10 px-4 sm:px-6 lg:px-8 space-y-6 animate-pulse">
        <div className="h-5 w-40 bg-slate-200 dark:bg-slate-700 rounded-lg" />
        <div className="h-10 w-96 bg-slate-200 dark:bg-slate-700 rounded-xl" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-4">
          <div className="lg:col-span-8 space-y-5">
            <div className="h-44 bg-slate-100 dark:bg-slate-800 rounded-3xl" />
            <div className="h-60 bg-slate-100 dark:bg-slate-800 rounded-3xl" />
          </div>
          <div className="lg:col-span-4 h-96 bg-slate-100 dark:bg-slate-800 rounded-3xl" />
        </div>
      </div>
    );
  }

  if (!video && errorMsg) {
    return (
      <div className="max-w-2xl mx-auto py-20 px-4 text-center space-y-5 animate-in fade-in duration-300">
        <div className="w-16 h-16 rounded-3xl bg-rose-50 dark:bg-rose-950/30 text-rose-500 flex items-center justify-center mx-auto">
          <AlertCircle className="w-8 h-8" />
        </div>
        <div className="space-y-1.5">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Không tìm thấy video bài học</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">{errorMsg}</p>
        </div>
        <Link
          href="/my-videos"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#5B8267] text-white font-bold text-xs shadow-md hover:bg-[#4d6f57] transition-all"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Quay lại Danh sách Video</span>
        </Link>
      </div>
    );
  }

  // Thumbnail fallback
  const thumbnailSrc =
    (video?.mediaAssets &&
      video.mediaAssets.find(
        (a) =>
          a.mediaType?.toLowerCase().includes("thumbnail") ||
          a.contentType?.toLowerCase().includes("image")
      )?.storageKey) ||
    (video as any)?.thumbnail ||
    "https://images.unsplash.com/photo-1578632767115-351597cf2477?w=800&auto=format&fit=crop&q=80";

  return (
    <div className="max-w-6xl mx-auto py-6 px-4 sm:px-6 lg:px-8 space-y-6 animate-in fade-in duration-300 pb-20">
      {/* 1. Header Navigation & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="space-y-1">
          <Link
            href="/my-videos"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#5B8267] transition-colors group"
          >
            <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" />
            <span>Quay lại Danh sách Video</span>
          </Link>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
              Chỉnh sửa thông tin bài học
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-[#5B8267]/15 text-[#5B8267] border border-[#5B8267]/30">
              PUT /api/videos/{videoId ? `${videoId.slice(0, 8)}...` : ""}
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Cập nhật tiêu đề, mô tả, thể loại tuyển chọn và thứ tự trong chuỗi bài giảng cá nhân.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <Link
            href="/my-videos"
            className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 text-xs font-bold shadow-2xs transition-all"
          >
            Hủy bỏ
          </Link>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="px-5 py-2 rounded-xl bg-[#5B8267] hover:bg-[#4d6f57] disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-[#5B8267]/25 inline-flex items-center gap-2 transition-all cursor-pointer active:scale-98"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Đang lưu...</span>
              </>
            ) : (
              <>
                <Check className="w-4 h-4 stroke-[2.5]" />
                <span>Lưu thay đổi</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* 2. Error Banner (Nếu có) */}
      {errorMsg && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-3 animate-in fade-in duration-200">
          <AlertCircle className="w-5 h-5 shrink-0 text-rose-500 mt-0.5" />
          <div className="space-y-1">
            <span className="font-bold">Không thể lưu thay đổi:</span>
            <p className="whitespace-pre-line leading-relaxed">{errorMsg}</p>
          </div>
        </div>
      )}

      {/* 3. Main Form & Preview Grid */}
      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Form Controls (8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          {/* Card 1: Thông tin cơ bản */}
          <div className="p-6 sm:p-7 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xs space-y-5">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="w-8 h-8 rounded-xl bg-[#5B8267]/10 dark:bg-[#5B8267]/20 flex items-center justify-center text-[#5B8267]">
                <Edit3 className="w-4 h-4" />
              </div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                Nội dung bài học
              </h2>
            </div>

            {/* Tiêu đề bài học */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300">
                <label className="flex items-center gap-1.5">
                  <span>Tiêu đề bài học (Title)</span>
                  <span className="text-rose-500 font-extrabold">*</span>
                </label>
                <span className="font-mono text-[11px] text-slate-400">
                  {title.length}/200
                </span>
              </div>
              <input
                type="text"
                maxLength={200}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Nhập tiêu đề video bài học..."
                className="w-full px-4 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/20 focus:border-[#5B8267] transition-all"
              />
              <span className="text-[11px] text-slate-400 block">
                Tiêu đề xúc tích, thể hiện rõ chủ đề chính của bài học tiếng Nhật.
              </span>
            </div>

            {/* Mô tả video */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300">
                <label>Mô tả video (Description)</label>
                <span className="font-mono text-[11px] text-slate-400">
                  {description.length}/5000
                </span>
              </div>
              <textarea
                rows={5}
                maxLength={5000}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Giới thiệu nội dung bài giảng, ngữ pháp trọng tâm hoặc bối cảnh giao tiếp trong video..."
                className="w-full px-4 py-3 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/20 focus:border-[#5B8267] transition-all resize-none leading-relaxed"
              />
            </div>
          </div>

          {/* Card 2: Phân loại & Chuỗi bài giảng */}
          <div className="p-6 sm:p-7 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xs space-y-5">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="w-8 h-8 rounded-xl bg-[#2E90D9]/10 dark:bg-[#2E90D9]/20 flex items-center justify-center text-[#2E90D9]">
                <Tag className="w-4 h-4" />
              </div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                Phân loại & Chuỗi bài giảng
              </h2>
            </div>

            {/* 1. Thể loại nội dung - Custom Dropdown */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-[#5B8267]" />
                <span>Thể loại nội dung (Content Category)</span>
              </label>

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
                    "w-full rounded-2xl px-4 py-3 text-xs font-semibold focus:outline-none transition-all duration-300 flex items-center justify-between gap-2 text-left cursor-pointer border",
                    selectedCategory
                      ? "hover:brightness-95"
                      : "bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white",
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
                  <div className="absolute top-full left-0 right-0 mt-1.5 z-40 bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-1.5 space-y-1 max-h-64 overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
                    {categories.map((c) => {
                      const color = getCategoryColor(c);
                      const isSelected = c.id === contentCategoryId;

                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            setContentCategoryId(c.id);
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
                            "w-full rounded-xl px-3 py-2 text-xs font-semibold flex items-center justify-between gap-2 text-left transition-colors cursor-pointer border border-transparent",
                            isSelected
                              ? "shadow-2xs text-[#5B8267] dark:text-emerald-400"
                              : "hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
                          )}
                        >
                          <div className="flex items-center gap-2 min-w-0 flex-1">
                            <span
                              className="px-2 py-0.5 rounded-md text-[11px] font-bold inline-flex items-center gap-1 shadow-2xs shrink-0"
                              style={{
                                backgroundColor: isSelected ? color : `${color}20`,
                                color: isSelected ? "#ffffff" : color,
                              }}
                            >
                              <Tag className="w-3 h-3" />
                              <span className="truncate max-w-[140px]">{c.name}</span>
                            </span>

                            {c.japaneseName && (
                              <span className="text-[11px] font-japanese font-medium text-slate-500 truncate">
                                ({c.japaneseName})
                              </span>
                            )}
                          </div>

                          {isSelected && (
                            <Check className="w-3.5 h-3.5 text-[#5B8267] dark:text-emerald-400 stroke-[2.5] shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* 2. Chuỗi bài giảng & Thứ tự hiển thị */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 pt-1">
              {/* Chuỗi bài giảng */}
              <div className="sm:col-span-8 space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-[#5B8267]" />
                    <span>Chuỗi bài giảng (Series)</span>
                  </label>
                  <Link
                    href="/my-series"
                    target="_blank"
                    className="text-[11px] text-[#5B8267] hover:underline font-bold inline-flex items-center gap-0.5"
                  >
                    <span>Quản lý series</span>
                    <ExternalLink className="w-2.5 h-2.5" />
                  </Link>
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
                      "w-full rounded-2xl px-4 py-3 text-xs font-semibold focus:outline-none transition-all duration-300 flex items-center justify-between gap-2 text-left cursor-pointer border",
                      selectedSeries
                        ? "hover:brightness-95"
                        : "bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white",
                      isSeriesDropdownOpen && !selectedSeries && "ring-2 ring-slate-400 ring-offset-1"
                    )}
                  >
                    {selectedSeries ? (
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <span className="px-2.5 py-1 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 shadow-xs shrink-0 bg-[#5B8267] text-white">
                          <Layers className="w-3 h-3" />
                          <span className="truncate max-w-[140px] sm:max-w-[200px]">{selectedSeries.name}</span>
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
                    <div className="absolute top-full left-0 right-0 mt-1.5 z-40 bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-1.5 space-y-1 max-h-64 overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
                      <button
                        type="button"
                        onClick={() => {
                          setSeriesId("");
                          setIsSeriesDropdownOpen(false);
                        }}
                        className={cn(
                          "w-full rounded-xl px-3 py-2 text-xs font-semibold flex items-center justify-between gap-2 text-left transition-colors cursor-pointer border border-transparent",
                          !seriesId
                            ? "bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-bold border-slate-200 dark:border-slate-700 shadow-2xs"
                            : "hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
                        )}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-2 h-2 rounded-full bg-slate-400 shrink-0" />
                          <span className="truncate">-- Không thuộc chuỗi bài (Video lẻ) --</span>
                        </div>
                        {!seriesId && <Check className="w-3.5 h-3.5 text-slate-700 dark:text-slate-200 shrink-0" />}
                      </button>

                      {mySeries.map((s) => {
                        const isSelected = s.id === seriesId;
                        return (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => {
                              setSeriesId(s.id);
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
                                ? "shadow-2xs text-[#5B8267] dark:text-emerald-400"
                                : "hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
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
                                <span className="truncate max-w-[140px] sm:max-w-[200px]">{s.name}</span>
                              </span>

                              {s.japaneseName && (
                                <span className="text-[11px] font-japanese font-medium text-slate-500 truncate">
                                  ({s.japaneseName})
                                </span>
                              )}
                            </div>

                            {isSelected && (
                              <Check className="w-3.5 h-3.5 text-[#5B8267] dark:text-emerald-400 stroke-[2.5] shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {seriesId && !mySeries.some((s) => s.id === seriesId) && (
                  <input
                    type="text"
                    value={seriesId}
                    onChange={(e) => setSeriesId(e.target.value)}
                    placeholder="Hoặc nhập mã UUID chuỗi bài khác"
                    className="w-full bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-[11px] font-mono text-slate-600 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/20 mt-1"
                  />
                )}
              </div>

              {/* Thứ tự hiển thị */}
              <div className="sm:col-span-4 space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Thứ tự hiển thị
                  </label>
                  <span className="text-[10px] text-slate-400 font-medium">Từ 1 trở lên</span>
                </div>
                <input
                  type="number"
                  min={1}
                  value={sortOrder}
                  onChange={(e) => {
                    const val = e.target.value === "" ? 1 : parseInt(e.target.value, 10);
                    setSortOrder(isNaN(val) ? 1 : val);
                  }}
                  className="w-full px-4 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-sm font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/20 focus:border-[#5B8267] transition-all"
                />
              </div>
            </div>
          </div>

          {/* Bottom Save Action Bar */}
          <div className="flex items-center justify-between gap-4 pt-2">
            <Link
              href="/my-videos"
              className="text-xs font-bold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
            >
              ← Quay lại danh sách
            </Link>

            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2.5 rounded-2xl bg-[#5B8267] hover:bg-[#4d6f57] disabled:opacity-50 text-white text-xs sm:text-sm font-bold shadow-md shadow-[#5B8267]/25 inline-flex items-center gap-2 transition-all cursor-pointer active:scale-98"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Đang lưu thông tin...</span>
                </>
              ) : (
                <>
                  <Check className="w-4 h-4 stroke-[3]" />
                  <span>Lưu thay đổi bài học</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Right Column: Preview & Details Summary (4 cols) */}
        <div className="lg:col-span-4 space-y-6">
          {/* Card: Ảnh bìa & Xem trước */}
          <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xs space-y-4">
            <div className="relative aspect-video rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 group">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={thumbnailSrc}
                alt={title || "Video preview"}
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
              />

              {video?.duration && (
                <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-black/75 text-white font-mono text-[11px] font-bold backdrop-blur-xs">
                  {video.duration}
                </div>
              )}

              <div className="absolute top-2 left-2">
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-black/60 text-white backdrop-blur-xs">
                  {video?.sourceType === "url" ? "Liên kết URL" : "Tệp tải lên"}
                </span>
              </div>
            </div>

            {/* Video Meta Info */}
            <div className="space-y-3 pt-1">
              <div>
                <span className="text-[10px] uppercase tracking-wider font-extrabold text-slate-400 block mb-0.5">
                  Mã định danh video (UUID):
                </span>
                <div className="flex items-center justify-between gap-2 p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70">
                  <span className="font-mono text-[11px] text-slate-600 dark:text-slate-300 truncate select-all">
                    {videoId}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyId}
                    className="p-1 rounded-md text-slate-400 hover:text-[#5B8267] hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors shrink-0"
                    title="Sao chép ID"
                  >
                    {copiedId ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              {/* Status Box */}
              <div>
                <span className="text-[10px] uppercase tracking-wider font-extrabold text-slate-400 block mb-1">
                  Trạng thái kiểm duyệt:
                </span>
                {isApproved && (
                  <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/40 text-xs space-y-1">
                    <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300 font-bold">
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      <span>Đã được phê duyệt</span>
                    </div>
                    <p className="text-[11px] text-emerald-600/90 dark:text-emerald-400">
                      Bài học đã vượt qua thẩm định và sẵn sàng cho học viên luyện nghe & học từ vựng.
                    </p>
                  </div>
                )}

                {isPendingReview && (
                  <div className="p-3 rounded-2xl bg-[#E8A33D]/10 border border-[#E8A33D]/30 text-xs space-y-1">
                    <div className="flex items-center gap-1.5 text-[#9A5C05] dark:text-[#E8A33D] font-bold">
                      <Clock className="w-4 h-4 text-[#E8A33D]" />
                      <span>Đang chờ duyệt (Pending)</span>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300">
                      Video đang trong hàng đợi kiểm duyệt chất lượng âm thanh và bản quyền học liệu.
                    </p>
                  </div>
                )}

                {isProcessing && (
                  <div className="p-3 rounded-2xl bg-violet-50 dark:bg-violet-950/30 border border-violet-200 dark:border-violet-800/40 text-xs space-y-1">
                    <div className="flex items-center gap-1.5 text-violet-700 dark:text-violet-300 font-bold">
                      <Sparkles className="w-4 h-4 text-violet-600 animate-pulse" />
                      <span>AI đang phân tích phụ đề</span>
                    </div>
                    <p className="text-[11px] text-violet-600/90 dark:text-violet-400">
                      Hệ thống đang tự động bóc tách hội thoại, gán Furigana và trích xuất từ vựng JLPT.
                    </p>
                  </div>
                )}

                {isRejected && (
                  <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/40 text-xs space-y-1">
                    <div className="flex items-center gap-1.5 text-rose-700 dark:text-rose-300 font-bold">
                      <AlertTriangle className="w-4 h-4 text-rose-500" />
                      <span>Yêu cầu bị từ chối</span>
                    </div>
                    <p className="text-[11px] text-rose-600 dark:text-rose-400">
                      Vui lòng chỉnh sửa lại thông tin hoặc bổ sung nguồn hợp lệ theo tiêu chuẩn cộng đồng.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </form>

      {/* Floating Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-2xl text-xs font-bold flex items-center gap-2 animate-in fade-in slide-in-from-bottom-2 duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
