"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Play,
  FolderKanban,
  CheckCircle2,
  Clock,
  Sparkles,
  Layers,
  ChevronRight,
  Search,
  BookOpen,
  Share2,
  AlertTriangle,
  RotateCw,
  Tv,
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

// Helper format thời lượng video sang chuỗi đẹp mm:ss
function formatDuration(duration?: string | number): string {
  if (!duration) return "05:00";
  const str = String(duration).trim();
  if (str.includes(":") || str.includes("m") || str.includes("s")) return str;
  const num = Number(duration);
  if (!isNaN(num) && num > 0) {
    const mins = Math.floor(num / 60);
    const secs = Math.floor(num % 60);
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return "05:00";
}

// Skeleton loading cho trang chi tiết Series
function SeriesDetailSkeleton() {
  return (
    <div className="space-y-6 pb-20 animate-pulse">
      {/* Breadcrumb Skeleton */}
      <div className="h-4 w-60 bg-slate-200 dark:bg-slate-800 rounded-md" />

      {/* Hero Banner Skeleton */}
      <div className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 md:p-8 flex flex-col md:flex-row gap-6 md:gap-8">
        <div className="w-full md:w-80 aspect-video md:aspect-[4/3] rounded-2xl bg-slate-200 dark:bg-slate-800 shrink-0" />
        <div className="flex-1 space-y-4">
          <div className="h-6 w-36 bg-slate-200 dark:bg-slate-800 rounded-full" />
          <div className="h-8 w-3/4 bg-slate-200 dark:bg-slate-800 rounded-lg" />
          <div className="h-4 w-1/2 bg-slate-100 dark:bg-slate-800/60 rounded" />
          <div className="h-16 w-full bg-slate-100 dark:bg-slate-800/60 rounded-xl" />
          <div className="h-11 w-48 bg-slate-200 dark:bg-slate-800 rounded-xl" />
        </div>
      </div>

      {/* Episodes List Skeleton */}
      <div className="space-y-4 pt-2">
        <div className="h-6 w-48 bg-slate-200 dark:bg-slate-800 rounded-lg" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-3">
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
  const rawId = (params?.id as string) || "";

  const [series, setSeries] = useState<SeriesResponse | null>(null);
  const [allVideos, setAllVideos] = useState<LearnerVideoItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [copied, setCopied] = useState<boolean>(false);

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

  // Thumbnail đại diện của series
  const seriesThumbnail = useMemo(() => {
    if (series?.thumbnailKey && (series.thumbnailKey.startsWith("http://") || series.thumbnailKey.startsWith("https://"))) {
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
    return "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?q=80&w=800&auto=format&fit=crop";
  }, [series, approvedVideos]);

  // Video đầu tiên để bắt đầu học ngay
  const firstVideo = approvedVideos[0] || null;

  // Xử lý sao chép đường dẫn chia sẻ series
  const handleCopyShare = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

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
    <div className="space-y-6 pb-20">
      {/* ── 1. Breadcrumbs & Top Back Button ── */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <Link
            href="/video_library"
            className="hover:text-[#5B8267] transition-colors flex items-center gap-1"
          >
            <Tv className="w-3.5 h-3.5" />
            <span>Kho Video</span>
          </Link>
          <ChevronRight className="w-3 h-3 text-slate-400" />
          <span className="text-slate-400 dark:text-slate-500">Chuỗi bài học</span>
          <ChevronRight className="w-3 h-3 text-slate-400" />
          <span className="font-semibold text-slate-800 dark:text-slate-200 max-w-[220px] truncate">
            {series.name}
          </span>
        </div>

        <Link
          href="/video_library"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 transition-colors shadow-2xs"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Về Kho video</span>
        </Link>
      </div>

      {/* ── 2. Series Header Banner (Curator Series Hero) ── */}
      <div className="relative rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 md:p-8 shadow-sm overflow-hidden">
        {/* Subtle decorative background gradient */}
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-[#5B8267]/10 dark:bg-[#5B8267]/5 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row gap-6 md:gap-8 items-start">
          {/* Series Thumbnail Banner */}
          <div className="relative w-full md:w-80 aspect-video md:aspect-[4/3] rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-800 shadow-md shrink-0 group">
            <img
              src={seriesThumbnail}
              alt={series.name}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-end p-4">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#5B8267]/90 text-white text-xs font-bold w-fit backdrop-blur-xs">
                <FolderKanban className="w-3.5 h-3.5" />
                <span>Series Curator Tuyển Chọn</span>
              </span>
            </div>
          </div>

          {/* Series Information & Actions */}
          <div className="flex-1 flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] border border-[#5B8267]/30">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>Đã thẩm định ngôn ngữ</span>
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                  {approvedVideos.length} bài học đã phát hành
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                {series.name}
              </h1>

              {series.japaneseName && (
                <p className="text-sm sm:text-base font-japanese font-bold text-[#5B8267] dark:text-[#7ba989]">
                  {series.japaneseName}
                </p>
              )}

              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed pt-1">
                {series.description ||
                  "Chuỗi bài học tương tác theo lộ trình được tuyển chọn và kiểm duyệt kỹ lưỡng bởi đội ngũ Curator Rakushu, tích hợp đầy đủ phụ đề Furigana chuẩn và bài học ngữ pháp."}
              </p>
            </div>

            {/* Quick Metrics & Call-to-Action */}
            <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              {firstVideo ? (
                <Link
                  href={`/watch/${firstVideo.id}`}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-[#5B8267] hover:bg-[#4a6b54] text-white text-sm font-bold shadow-md hover:shadow-lg transition-all duration-200 cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Bắt đầu học (Tập 1)</span>
                </Link>
              ) : (
                <button
                  type="button"
                  disabled
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-slate-300 dark:bg-slate-700 text-slate-500 dark:text-slate-400 text-sm font-bold opacity-60 cursor-not-allowed"
                >
                  <Clock className="w-4 h-4" />
                  <span>Đang chuẩn bị bài học</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleCopyShare}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shadow-2xs"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>{copied ? "Đã sao chép link!" : "Chia sẻ series"}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── 3. Episodes Section: Danh sách video đã được duyệt ── */}
      <div className="space-y-4">
        {/* Section Title & Search */}
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="space-y-0.5">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#5B8267]" />
              <span>Các tập bài học trong chuỗi ({approvedVideos.length})</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Chỉ hiển thị những video bài học đã được Curator thẩm định và phê duyệt chất lượng.
            </p>
          </div>

          {/* Tìm kiếm bài học bên trong series */}
          {approvedVideos.length > 3 && (
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm tập bài học..."
                className="w-full pl-8 pr-3 py-1.5 rounded-xl text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]"
              />
            </div>
          )}
        </div>

        {/* Video Cards Grid */}
        {filteredVideos.length === 0 ? (
          <div className="py-14 text-center bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/90 dark:border-slate-800 p-6 space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto">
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
        ) : (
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

              return (
                <Link
                  key={video.id}
                  href={`/watch/${video.id}`}
                  className="group block bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-2.5 shadow-sm hover:shadow-md hover:border-[#5B8267]/50 dark:hover:border-[#5B8267]/50 transition-all duration-200"
                >
                  {/* Thumbnail với Episode Badge & Duration */}
                  <div className="relative aspect-video w-full rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800">
                    <img
                      src={thumbUrl}
                      alt={video.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      loading="lazy"
                    />

                    {/* Số tập bài học */}
                    <div className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-[#5B8267]/90 text-white text-[10.5px] font-bold backdrop-blur-xs flex items-center gap-1 shadow-xs">
                      <span>Bài #{episodeNum}</span>
                    </div>

                    {/* Thời lượng */}
                    <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-black/80 backdrop-blur-sm text-white text-[11px] font-mono font-medium">
                      {durText}
                    </div>

                    {/* Play Overlay Button on Hover */}
                    <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <div className="w-10 h-10 rounded-full bg-[#5B8267] text-white flex items-center justify-center shadow-lg transform scale-90 group-hover:scale-100 transition-transform">
                        <Play className="w-4 h-4 fill-current ml-0.5" />
                      </div>
                    </div>
                  </div>

                  {/* Thông tin bài học */}
                  <div className="pt-2.5 px-0.5 pb-1 flex flex-col gap-1.5">
                    <h3
                      className="text-sm font-bold text-slate-800 dark:text-slate-100 line-clamp-2 group-hover:text-[#5B8267] dark:group-hover:text-[#7ba989] transition-colors leading-snug"
                      title={video.title}
                    >
                      {video.title}
                    </h3>

                    {video.description && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                        {video.description}
                      </p>
                    )}

                    {/* Footer card: Thể loại + Nút học */}
                    <div className="pt-1 flex items-center justify-between text-xs">
                      <span className="text-[10px] font-semibold text-[#5B8267] dark:text-[#7ba989] bg-[#5B8267]/10 dark:bg-[#5B8267]/20 px-2 py-0.5 rounded-md">
                        {video.contentCategory?.name || "Curator Tuyển Chọn"}
                      </span>
                      <span className="text-[11px] font-bold text-[#5B8267] dark:text-[#7ba989] group-hover:translate-x-0.5 transition-transform flex items-center gap-0.5">
                        <span>Học ngay</span>
                        <ChevronRight className="w-3 h-3" />
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

