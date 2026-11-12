"use client";

import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Play,
  FolderKanban,
  CheckCircle2,
  Clock,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  Search,
  BookOpen,
  AlertTriangle,
  RotateCw,
  Film,
  LayoutGrid,
} from "lucide-react";
import { seriesApi, videoApi } from "@/api";
import { SeriesResponse } from "@/types/series";
import { LearnerVideoItem } from "@/types/video-api";
import { cn } from "@/lib/utils";

// Helper kiểm tra video đã được duyệt và sẵn sàng cho học viên (Ready / Approved)
function isVideoApproved(item: LearnerVideoItem): boolean {
  if (!item) return false;
  const statusStr = String(item.status ?? "").toLowerCase().trim();
  if (statusStr === "6" || ["ready", "approved", "completed", "published"].includes(statusStr)) {
    return true;
  }
  const st = String(item.sourceType ?? "").toLowerCase();
  if (
    st === "curated" &&
    (!item.status || statusStr === "ready" || statusStr === "published" || statusStr === "6")
  ) {
    return true;
  }
  return false;
}

// Helper loại bỏ các thẻ HTML để hiển thị văn bản rõ ràng, không bị lộ thẻ <p>, <br>
function cleanDescription(text?: string): string {
  if (!text) return "";
  return text
    .replace(/<\/p>/gi, " ")
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

// Helper format thời lượng video sang chuỗi đẹp mm:ss hoặc HH:mm:ss
function formatDuration(duration?: string | number): string {
  if (!duration) return "00:00";
  const str = String(duration).trim();

  // Đã ở dạng chuỗi mốc thời gian "HH:mm:ss" hoặc "mm:ss"
  if (str.includes(":")) {
    const parts = str.split(":");
    if (parts.length === 3) {
      const h = parseInt(parts[0], 10) || 0;
      const m = parseInt(parts[1], 10) || 0;
      const s = parseInt(parts[2], 10) || 0;
      if (h > 0) {
        return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
      }
      return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    }
    if (parts.length === 2) {
      const m = parseInt(parts[0], 10) || 0;
      const s = parseInt(parts[1], 10) || 0;
      return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    }
  }

  // Nếu ở dạng "3m", "3m 5s", "180s", "1h 20m"
  if (str.includes("m") || str.includes("s") || str.includes("h") || str.includes("phút")) {
    const hMatch = str.match(/(\d+)\s*h/i);
    const mMatch = str.match(/(\d+)\s*(?:m|phút)/i);
    const sMatch = str.match(/(\d+)\s*(?:s|giây)/i);
    const h = hMatch ? parseInt(hMatch[1], 10) : 0;
    const m = mMatch ? parseInt(mMatch[1], 10) : 0;
    const s = sMatch ? parseInt(sMatch[1], 10) : 0;
    if (h > 0) {
      return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    }
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  // Nếu là số giây nguyên (VD: 185 -> 03:05)
  const num = Number(str);
  if (!isNaN(num) && num > 0) {
    const h = Math.floor(num / 3600);
    const m = Math.floor((num % 3600) / 60);
    const s = Math.floor(num % 60);
    if (h > 0) {
      return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    }
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  return str;
}

// Skeleton loading cho trang chi tiết Series dạng Cinematic Netflix
function SeriesDetailSkeleton() {
  return (
    <div className="space-y-6 pb-20 animate-pulse">
      {/* Breadcrumb Skeleton */}
      <div className="flex items-center justify-between">
        <div className="h-5 w-64 bg-slate-200 dark:bg-slate-800 rounded-lg" />
        <div className="h-8 w-28 bg-slate-200 dark:bg-slate-800 rounded-xl" />
      </div>

      {/* Cinematic Banner Skeleton */}
      <div className="w-full rounded-3xl bg-slate-900 border border-slate-800 min-h-[360px] sm:min-h-[420px] p-6 sm:p-10 flex flex-col justify-end space-y-4">
        <div className="flex items-center gap-2">
          <div className="h-6 w-36 bg-slate-800 rounded-full" />
          <div className="h-6 w-24 bg-slate-800 rounded-full" />
        </div>
        <div className="h-5 w-48 bg-slate-800 rounded" />
        <div className="h-10 w-2/3 bg-slate-800 rounded-xl" />
        <div className="h-12 w-full max-w-xl bg-slate-800/60 rounded-xl" />
        <div className="h-11 w-44 bg-slate-800 rounded-full mt-2" />
      </div>

      {/* Episodes List Skeleton */}
      <div className="space-y-4 pt-4">
        <div className="flex items-center justify-between">
          <div className="h-8 w-40 bg-slate-200 dark:bg-slate-800 rounded-lg" />
          <div className="h-9 w-60 bg-slate-200 dark:bg-slate-800 rounded-xl" />
        </div>
        <div className="flex gap-4 overflow-hidden">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="w-[300px] shrink-0 rounded-2xl border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-[#18181b] p-3 space-y-3"
            >
              <div className="aspect-video w-full rounded-xl bg-slate-200 dark:bg-slate-800" />
              <div className="h-4 w-4/5 bg-slate-200 dark:bg-slate-800 rounded" />
              <div className="h-3 w-1/2 bg-slate-100 dark:bg-slate-800/60 rounded" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function LearnerSeriesDetailPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawId = (params?.id as string) || "";
  const selectedEpisodeId = searchParams?.get("episode") || searchParams?.get("videoId") || "";

  const [series, setSeries] = useState<SeriesResponse | null>(null);
  const [allVideos, setAllVideos] = useState<LearnerVideoItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [viewMode, setViewMode] = useState<"carousel" | "grid">("carousel");

  // Carousel scroll ref & state
  const episodesCarouselRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  // 1. Tải thông tin Series & Danh sách video chỉ đã được duyệt
  const loadSeriesDetail = useCallback(async (isManualRefresh = false) => {
    if (!rawId) return;
    if (isManualRefresh) setIsRefreshing(true);
    else setIsLoading(true);
    setError(null);

    try {
      let seriesResult: SeriesResponse | null = null;
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(rawId);

      // Tra cứu Series theo UUID hoặc Slug
      if (isUuid) {
        try {
          seriesResult = await seriesApi.getById(rawId);
        } catch {
          try {
            const all = await seriesApi.getAll();
            seriesResult = all.find((s) => s.id === rawId) || null;
          } catch {}
        }
      } else {
        try {
          seriesResult = await seriesApi.getBySlug(rawId);
        } catch {
          try {
            const all = await seriesApi.getAll();
            seriesResult = all.find((s) => s.slug === rawId) || null;
          } catch {}
        }
      }

      if (!seriesResult) {
        setError("Không tìm thấy chuỗi bài học này hoặc chuỗi bài chưa được phát hành.");
        setIsLoading(false);
        setIsRefreshing(false);
        return;
      }

      // Kiểm tra trạng thái kích hoạt (isActive): Nếu series đang Tạm ẩn thì chặn Learner truy cập
      if (seriesResult.isActive === false) {
        setError("Chuỗi bài học này hiện đang tạm ẩn bởi Curator.");
        setSeries(null);
        setIsLoading(false);
        setIsRefreshing(false);
        return;
      }

      // Kiểm tra chéo với danh sách series để đảm bảo trạng thái mới nhất từ server
      try {
        const allSeries = await seriesApi.getAll();
        const matched = allSeries.find(
          (s) => s.id === seriesResult?.id || (seriesResult?.slug && s.slug === seriesResult.slug)
        );
        if (matched && matched.isActive === false) {
          setError("Chuỗi bài học này hiện đang tạm ẩn bởi Curator.");
          setSeries(null);
          setIsLoading(false);
          setIsRefreshing(false);
          return;
        }
      } catch {}

      setSeries(seriesResult);

      // Tải danh sách video thuộc series này
      try {
        const videoRes = await videoApi.getCuratedVideos({
          seriesId: seriesResult.id,
          pageSize: 100,
        });
        const items = Array.isArray(videoRes?.items) ? videoRes.items : [];
        setAllVideos(items);
      } catch (videoErr) {
        try {
          const fallbackRes = await videoApi.getAllVideos({
            seriesId: seriesResult.id,
            pageSize: 100,
          });
          const items = Array.isArray(fallbackRes?.items) ? fallbackRes.items : [];
          setAllVideos(items);
        } catch {
          setAllVideos([]);
        }
      }
    } catch (err: any) {
      console.error("Lỗi khi tải chi tiết series:", err);
      setError("Đã xảy ra lỗi khi tải dữ liệu chuỗi bài học. Vui lòng thử lại sau.");
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [rawId]);

  useEffect(() => {
    loadSeriesDetail();
  }, [loadSeriesDetail]);

  // 2. Lọc NGHIÊM NGẶT: Chỉ hiển thị các video ĐÃ ĐƯỢC DUYỆT (Ready / Approved)
  const approvedVideos = useMemo(() => {
    return allVideos
      .filter((video) => isVideoApproved(video))
      .sort((a, b) => {
        // Sắp xếp tăng dần theo sortOrder hoặc thứ tự tự nhiên của bài học
        if (typeof a.sortOrder === "number" && typeof b.sortOrder === "number") {
          return a.sortOrder - b.sortOrder;
        }
        return (a.title || "").localeCompare(b.title || "");
      });
  }, [allVideos]);

  // 3. Tìm kiếm bài học bên trong series
  const filteredVideos = useMemo(() => {
    if (!searchQuery.trim()) return approvedVideos;
    const q = searchQuery.toLowerCase().trim();
    return approvedVideos.filter(
      (v) =>
        v.title.toLowerCase().includes(q) ||
        (v.description && v.description.toLowerCase().includes(q)) ||
        (v.contentCategory?.name && v.contentCategory.name.toLowerCase().includes(q))
    );
  }, [approvedVideos, searchQuery]);

  // Kiểm tra trạng thái cuộn Carousel
  const checkScrollButtons = useCallback(() => {
    const el = episodesCarouselRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 20);
    setCanScrollRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 20);
  }, []);

  useEffect(() => {
    const el = episodesCarouselRef.current;
    if (!el) return;
    checkScrollButtons();
    el.addEventListener("scroll", checkScrollButtons);
    window.addEventListener("resize", checkScrollButtons);
    return () => {
      el.removeEventListener("scroll", checkScrollButtons);
      window.removeEventListener("resize", checkScrollButtons);
    };
  }, [checkScrollButtons, filteredVideos, viewMode]);

  const handleScrollEpisodes = (direction: "left" | "right") => {
    const el = episodesCarouselRef.current;
    if (!el) return;
    const scrollAmount = direction === "left" ? -400 : 400;
    el.scrollBy({ left: scrollAmount, behavior: "smooth" });
  };

  // Thumbnail đại diện của series (Cinematic Hero Banner)
  const bannerImage = useMemo(() => {
    if (
      series?.thumbnailKey &&
      (series.thumbnailKey.startsWith("http://") ||
        series.thumbnailKey.startsWith("https://") ||
        series.thumbnailKey.startsWith("blob:") ||
        series.thumbnailKey.startsWith("data:") ||
        series.thumbnailKey.startsWith("/"))
    ) {
      return series.thumbnailKey;
    }
    // Lấy thumbnail của tập đầu tiên nếu series chưa có ảnh riêng
    if (approvedVideos.length > 0) {
      const first = approvedVideos[0];
      const thumbAsset = first.mediaAssets?.find(
        (a) => a.mediaType?.toLowerCase() === "thumbnail" || a.contentType?.toLowerCase().startsWith("image/")
      );
      if (thumbAsset?.storageKey) return thumbAsset.storageKey;
    }
    return "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?q=80&w=1200&auto=format&fit=crop";
  }, [series, approvedVideos]);

  // Video đầu tiên để bắt đầu học ngay, hoặc video đang được chọn qua URL (?episode=...)
  const firstVideo = approvedVideos[0] || null;
  const activeSelectedVideo = useMemo(() => {
    if (selectedEpisodeId) {
      return approvedVideos.find((v) => v.id === selectedEpisodeId) || null;
    }
    return null;
  }, [approvedVideos, selectedEpisodeId]);

  if (isLoading) {
    return <SeriesDetailSkeleton />;
  }

  if (error || !series) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
          <AlertTriangle className="w-8 h-8" />
        </div>
        <div className="space-y-1.5 max-w-md">
          <h2 className="text-xl font-bold text-slate-800 dark:text-white">
            Không tìm thấy chuỗi bài học
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {error || "Chuỗi bài học này có thể đã bị gỡ hoặc chưa được công khai."}
          </p>
        </div>
        <div className="flex items-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => loadSeriesDetail(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span>Thử lại</span>
          </button>
          <Link
            href="/video_library"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#5B8267] text-white text-xs font-semibold hover:bg-[#4a6b54] transition-colors shadow-xs"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Quay lại Kho video</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-20 animate-in fade-in duration-200">
      {/* ── 1. Breadcrumbs & Top Back Button ── */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-2">
          <Link
            href="/video_library"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151f28] text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shadow-2xs"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#5B8267]" />
            <span>Kho video</span>
          </Link>
          <div className="h-4 w-px bg-slate-200 dark:bg-slate-700 hidden sm:block" />
          <div className="text-xs text-slate-400 hidden sm:flex items-center gap-1.5">
            <span>Chuỗi bài học</span>
            <ChevronRight className="w-3 h-3 text-slate-400" />
            <span className="font-semibold text-slate-700 dark:text-slate-200 truncate max-w-[220px]">
              {series.name}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/video_library"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors cursor-pointer shadow-2xs"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Về Kho video</span>
          </Link>
        </div>
      </div>

      {/* ── 2. Series Hero Banner (Cinematic Netflix-Style) ── */}
      <div className="relative w-full rounded-3xl overflow-hidden shadow-2xl border border-slate-800/80 bg-slate-950 min-h-[340px] sm:min-h-[400px] md:min-h-[460px] flex flex-col justify-end">
        {/* Background image: hiển thị sáng và rõ nét */}
        {bannerImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={bannerImage}
            alt={series.name}
            className="absolute inset-0 w-full h-full object-cover object-center select-none brightness-105"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-tr from-slate-950 via-slate-900 to-[#1b2b23] flex items-center justify-center">
            <FolderKanban className="w-24 h-24 text-white/10" />
          </div>
        )}

        {/* Ambient Overlay Gradients for optimal readability - làm mỏng để ảnh sáng rõ */}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/30 to-transparent pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/75 via-slate-950/20 to-transparent pointer-events-none" />

        {/* Top-right order badge */}
        <div className="absolute top-4 right-4 z-10 flex items-center gap-2">
          {series.displayOrder !== undefined && (
            <span className="px-3 py-1 rounded-full text-xs font-mono font-bold bg-black/60 text-white/90 backdrop-blur-md border border-white/10 shadow-sm">
              #{series.displayOrder}
            </span>
          )}
        </div>

        {/* Bottom-left Content: Series Name & Metadata & Start Learning CTA */}
        <div className="relative z-10 p-6 sm:p-8 md:p-10 max-w-3xl space-y-3.5">
          {/* Badges */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold backdrop-blur-md shadow-xs bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Series Curator Tuyển Chọn</span>
            </span>

            <span className="px-2.5 py-0.5 rounded-full text-xs font-medium text-slate-300 bg-black/40 backdrop-blur-md border border-white/10">
              {approvedVideos.length} bài học đã phát hành
            </span>

            {series.slug && (
              <span className="font-mono text-xs text-slate-400 bg-black/40 backdrop-blur-md px-2.5 py-0.5 rounded-full border border-white/10">
                slug: {series.slug}
              </span>
            )}
          </div>

          {/* Japanese Name */}
          {series.japaneseName && (
            <h3 className="font-japanese text-sm sm:text-base font-bold text-emerald-400 drop-shadow-md">
              {series.japaneseName}
            </h3>
          )}

          {/* Main Series Title */}
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-white tracking-tight drop-shadow-lg leading-tight">
            {series.name}
          </h1>

          {/* Clean Description (No raw <p> tags!) */}
          <p className="text-xs sm:text-sm md:text-base text-slate-300 line-clamp-3 leading-relaxed drop-shadow-sm max-w-2xl pt-0.5">
            {cleanDescription(series.description) ||
              "Chuỗi bài học tương tác theo lộ trình được tuyển chọn và kiểm duyệt kỹ lưỡng bởi đội ngũ Curator Rakushu, tích hợp đầy đủ phụ đề Furigana chuẩn và bài học ngữ pháp."}
          </p>

          {/* Call-to-Action Start Learning Button */}
          <div className="pt-2 flex items-center gap-3 flex-wrap">
            {activeSelectedVideo ? (
              <>
                <Link
                  href={`/watch/${activeSelectedVideo.id}`}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#5B8267] hover:bg-[#496a53] text-white text-sm font-bold shadow-lg shadow-[#5B8267]/30 hover:scale-102 active:scale-98 transition-all cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current ml-0.5" />
                  <span>Vào xem trực tiếp bài học ({activeSelectedVideo.title})</span>
                </Link>
                {firstVideo && firstVideo.id !== activeSelectedVideo.id && (
                  <Link
                    href={`/watch/${firstVideo.id}`}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full bg-black/40 hover:bg-black/60 text-white text-xs font-semibold backdrop-blur-md border border-white/10 transition-all cursor-pointer"
                  >
                    <span>Bắt đầu từ Tập 1</span>
                  </Link>
                )}
              </>
            ) : firstVideo ? (
              <Link
                href={`/watch/${firstVideo.id}`}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#5B8267] hover:bg-[#496a53] text-white text-sm font-bold shadow-lg shadow-[#5B8267]/30 hover:scale-102 active:scale-98 transition-all cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current ml-0.5" />
                <span>Bắt đầu học (Tập 1)</span>
              </Link>
            ) : (
              <button
                type="button"
                disabled
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-slate-800 text-slate-400 text-sm font-bold opacity-60 cursor-not-allowed border border-slate-700"
              >
                <Clock className="w-4 h-4" />
                <span>Đang chuẩn bị bài học</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ── 3. Episodes Section: Danh sách video đã được duyệt ── */}
      <div className="space-y-5 pt-2">
        {/* Header: "Episodes" title with Season pill + Search & View Toggle */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
              <span>Episodes</span>
              <span className="text-sm font-semibold text-slate-400 dark:text-slate-500 font-normal">
                ({approvedVideos.length})
              </span>
            </h2>

            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-100 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700/80 text-xs font-semibold text-slate-700 dark:text-zinc-200 shadow-xs cursor-default">
              <span>Season 1</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 dark:text-zinc-400" />
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* View Mode Toggle (Carousel / Grid) */}
            <div className="flex items-center gap-1 bg-slate-100 dark:bg-zinc-800/80 p-1 rounded-xl border border-slate-200/80 dark:border-zinc-700/80">
              <button
                type="button"
                onClick={() => setViewMode("carousel")}
                className={cn(
                  "p-1.5 rounded-lg transition-all cursor-pointer",
                  viewMode === "carousel"
                    ? "bg-white dark:bg-zinc-700 text-[#5B8267] dark:text-white shadow-2xs"
                    : "text-slate-400 hover:text-slate-700 dark:hover:text-white"
                )}
                title="Dạng hàng ngang (Carousel)"
              >
                <Film className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={cn(
                  "p-1.5 rounded-lg transition-all cursor-pointer",
                  viewMode === "grid"
                    ? "bg-white dark:bg-zinc-700 text-[#5B8267] dark:text-white shadow-2xs"
                    : "text-slate-400 hover:text-slate-700 dark:hover:text-white"
                )}
                title="Dạng lưới (Grid)"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
            </div>

            {/* Search video */}
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm tập trong series..."
                className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#5B8267]"
              />
            </div>
          </div>
        </div>

        {/* Video Cards (Carousel / Grid) */}
        {filteredVideos.length === 0 ? (
          <div className="py-14 text-center bg-white dark:bg-zinc-900/60 rounded-3xl border border-dashed border-slate-200 dark:border-zinc-800 p-6 space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-zinc-800 text-slate-400 flex items-center justify-center mx-auto">
              <BookOpen className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                {searchQuery ? "Không tìm thấy tập bài học phù hợp" : "Các tập bài học đang được hoàn tất"}
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                {searchQuery
                  ? "Thử thay đổi từ khóa tìm kiếm để tra cứu bài học khác trong chuỗi."
                  : "Đội ngũ Curator đang tiến hành kiểm duyệt phụ đề và đơn vị học tập. Các video sẽ tự động xuất hiện khi được duyệt thành công."}
              </p>
            </div>
          </div>
        ) : viewMode === "carousel" ? (
          /* Netflix-Style Carousel Track with Left/Right Nav Arrows */
          <div className="relative group/carousel -mx-2 sm:-mx-4 px-2 sm:px-4">
            {canScrollLeft && (
              <button
                type="button"
                onClick={() => handleScrollEpisodes("left")}
                className="absolute left-2 top-1/2 -translate-y-1/2 z-20 w-8 sm:w-10 h-16 sm:h-20 bg-black/60 hover:bg-black/90 text-white flex items-center justify-center rounded-r-xl backdrop-blur-md border border-white/10 shadow-2xl transition-all cursor-pointer hover:scale-105"
                title="Tập trước"
              >
                <ChevronLeft className="w-5 h-5 text-white" />
              </button>
            )}

            {canScrollRight && (
              <button
                type="button"
                onClick={() => handleScrollEpisodes("right")}
                className="absolute right-2 top-1/2 -translate-y-1/2 z-20 w-8 sm:w-10 h-16 sm:h-20 bg-black/60 hover:bg-black/90 text-white flex items-center justify-center rounded-l-xl backdrop-blur-md border border-white/10 shadow-2xl transition-all cursor-pointer hover:scale-105"
                title="Tập kế tiếp"
              >
                <ChevronRight className="w-5 h-5 text-white" />
              </button>
            )}

            <div
              ref={episodesCarouselRef}
              className="flex gap-4 overflow-x-auto scroll-smooth pb-4 pt-1 px-1 no-scrollbar snap-x snap-mandatory"
            >
              {filteredVideos.map((video, idx) => {
                const thumbAsset = video.mediaAssets?.find(
                  (a) => a.mediaType?.toLowerCase() === "thumbnail" || a.contentType?.toLowerCase().startsWith("image/")
                );
                const thumbUrl =
                  thumbAsset?.storageKey ||
                  "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?q=80&w=400&auto=format&fit=crop";
                const durText = formatDuration(video.duration);
                const episodeNum = idx + 1;

                const isSelected = Boolean(selectedEpisodeId && video.id === selectedEpisodeId);

                return (
                  <div
                    key={video.id}
                    className={cn(
                      "w-[280px] sm:w-[320px] md:w-[350px] shrink-0 snap-start rounded-2xl border p-3 sm:p-3.5 flex flex-col justify-between space-y-3 transition-all group",
                      isSelected
                        ? "border-[#5B8267] ring-2 ring-[#5B8267]/70 shadow-xl bg-emerald-50/20 dark:bg-emerald-950/30"
                        : "border-slate-200/90 dark:border-zinc-800/90 bg-white dark:bg-[#18181b] hover:border-[#5B8267]/60 dark:hover:border-[#5B8267]/60 hover:shadow-xl"
                    )}
                  >
                    <div className="space-y-3">
                      {/* Video Thumbnail with duration badge & Play button */}
                      <Link
                        href={`/watch/${video.id}`}
                        className="relative aspect-video w-full rounded-xl bg-black overflow-hidden flex items-center justify-center block cursor-pointer group/thumb"
                      >
                        <img
                          src={thumbUrl}
                          alt={video.title}
                          className="w-full h-full object-cover group-hover/thumb:scale-105 transition-transform duration-300 select-none"
                          loading="lazy"
                        />

                        {/* Hover play button */}
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/thumb:opacity-100 transition-opacity flex items-center justify-center">
                          <div className="w-12 h-12 rounded-full bg-[#5B8267]/90 text-white flex items-center justify-center shadow-lg transform scale-90 group-hover/thumb:scale-100 transition-transform">
                            <Play className="w-5 h-5 ml-0.5 fill-white" />
                          </div>
                        </div>

                        {/* Episode number badge */}
                        <span className={cn(
                          "absolute top-2 left-2 px-2 py-0.5 rounded-md text-[10.5px] font-bold backdrop-blur-xs shadow-xs",
                          isSelected
                            ? "bg-emerald-600 text-white ring-1 ring-white/30"
                            : "bg-[#5B8267]/90 text-white"
                        )}>
                          Bài #{episodeNum} {isSelected && "• Đang chọn"}
                        </span>

                        {/* Duration badge */}
                        <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-black/80 text-white font-medium text-[11px] backdrop-blur-xs font-mono shadow-sm">
                          {durText}
                        </span>
                      </Link>

                      {/* Episode Title & Description */}
                      <div className="space-y-1">
                        <Link
                          href={`/watch/${video.id}`}
                          className="font-bold text-sm sm:text-[15px] text-slate-900 dark:text-white line-clamp-2 leading-snug group-hover:text-[#5B8267] dark:group-hover:text-emerald-400 transition-colors block cursor-pointer"
                          title={video.title}
                        >
                          {episodeNum}. {video.title}
                        </Link>
                        <p className="text-xs text-slate-500 dark:text-zinc-400 line-clamp-2 leading-relaxed">
                          {cleanDescription(video.description) || "Chưa có mô tả cho tập bài học này."}
                        </p>
                      </div>
                    </div>

                    {/* Footer: Category & Học ngay */}
                    <div className="pt-2.5 border-t border-slate-100 dark:border-zinc-800/90 flex items-center justify-between gap-2">
                      <span className="text-[10px] font-semibold text-[#5B8267] dark:text-[#88be96] bg-[#5B8267]/10 dark:bg-[#5B8267]/20 px-2 py-0.5 rounded-md truncate max-w-[170px]">
                        {video.contentCategory?.name || "Curator Tuyển Chọn"}
                      </span>
                      <Link
                        href={`/watch/${video.id}`}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#5B8267] dark:text-[#88be96] hover:translate-x-0.5 transition-transform shrink-0"
                      >
                        <span>Học ngay</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          /* Grid View */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredVideos.map((video, idx) => {
              const thumbAsset = video.mediaAssets?.find(
                (a) => a.mediaType?.toLowerCase() === "thumbnail" || a.contentType?.toLowerCase().startsWith("image/")
              );
              const thumbUrl =
                thumbAsset?.storageKey ||
                "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?q=80&w=400&auto=format&fit=crop";
              const durText = formatDuration(video.duration);
              const episodeNum = idx + 1;

              const isSelected = Boolean(selectedEpisodeId && video.id === selectedEpisodeId);

              return (
                <div
                  key={video.id}
                  className={cn(
                    "rounded-2xl border p-3 sm:p-3.5 flex flex-col justify-between space-y-3 transition-all group",
                    isSelected
                      ? "border-[#5B8267] ring-2 ring-[#5B8267]/70 shadow-xl bg-emerald-50/20 dark:bg-emerald-950/30"
                      : "border-slate-200/90 dark:border-zinc-800/90 bg-white dark:bg-[#18181b] hover:border-[#5B8267]/60 dark:hover:border-[#5B8267]/60 hover:shadow-xl"
                  )}
                >
                  <div className="space-y-3">
                    <Link
                      href={`/watch/${video.id}`}
                      className="relative aspect-video w-full rounded-xl bg-black overflow-hidden flex items-center justify-center block cursor-pointer group/thumb"
                    >
                      <img
                        src={thumbUrl}
                        alt={video.title}
                        className="w-full h-full object-cover group-hover/thumb:scale-105 transition-transform duration-300 select-none"
                        loading="lazy"
                      />

                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/thumb:opacity-100 transition-opacity flex items-center justify-center">
                        <div className="w-12 h-12 rounded-full bg-[#5B8267]/90 text-white flex items-center justify-center shadow-lg transform scale-90 group-hover/thumb:scale-100 transition-transform">
                          <Play className="w-5 h-5 ml-0.5 fill-white" />
                        </div>
                      </div>

                      <span className={cn(
                        "absolute top-2 left-2 px-2 py-0.5 rounded-md text-[10.5px] font-bold backdrop-blur-xs shadow-xs",
                        isSelected
                          ? "bg-emerald-600 text-white ring-1 ring-white/30"
                          : "bg-[#5B8267]/90 text-white"
                      )}>
                        Bài #{episodeNum} {isSelected && "• Đang chọn"}
                      </span>

                      <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-black/80 text-white font-medium text-[11px] backdrop-blur-xs font-mono shadow-sm">
                        {durText}
                      </span>
                    </Link>

                    <div className="space-y-1">
                      <Link
                        href={`/watch/${video.id}`}
                        className="font-bold text-sm sm:text-[15px] text-slate-900 dark:text-white line-clamp-2 leading-snug group-hover:text-[#5B8267] dark:group-hover:text-emerald-400 transition-colors block cursor-pointer"
                        title={video.title}
                      >
                        {episodeNum}. {video.title}
                      </Link>
                      <p className="text-xs text-slate-500 dark:text-zinc-400 line-clamp-2 leading-relaxed">
                        {cleanDescription(video.description) || "Chưa có mô tả cho tập bài học này."}
                      </p>
                    </div>
                  </div>

                  <div className="pt-2.5 border-t border-slate-100 dark:border-zinc-800/90 flex items-center justify-between gap-2">
                    <span className="text-[10px] font-semibold text-[#5B8267] dark:text-[#88be96] bg-[#5B8267]/10 dark:bg-[#5B8267]/20 px-2 py-0.5 rounded-md truncate max-w-[170px]">
                      {video.contentCategory?.name || "Curator Tuyển Chọn"}
                    </span>
                    <Link
                      href={`/watch/${video.id}`}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#5B8267] dark:text-[#88be96] hover:translate-x-0.5 transition-transform shrink-0"
                    >
                      <span>Học ngay</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
