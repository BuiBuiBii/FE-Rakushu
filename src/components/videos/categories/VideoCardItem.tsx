"use client";

import React from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Clock, Play, BookOpen, Layers } from "lucide-react";
import {
  VideoDetailDto,
  getCategoryVietnameseName,
  getCategoryLucideIcon,
} from "@/types/category-videos";
import { cn } from "@/lib/utils";

interface VideoCardItemProps {
  video: VideoDetailDto;
  className?: string;
}

/**
 * Format string duration (hh:mm:ss hoặc mm:ss) thành dạng hiển thị gọn gàng (mm:ss hoặc h:mm:ss)
 */
function formatDuration(duration?: string | null): string {
  if (!duration) return "00:00";
  const trimmed = duration.trim();
  if (trimmed.includes(":")) {
    const parts = trimmed.split(":");
    if (parts.length === 3) {
      const h = parseInt(parts[0], 10);
      const m = parts[1];
      const s = parts[2].split(".")[0];
      return h > 0 ? `${h}:${m}:${s}` : `${m}:${s}`;
    }
    return trimmed;
  }
  return trimmed;
}

/**
 * Trích xuất URL hình ảnh thumbnail từ mảng mediaAssets hoặc trả về ảnh fallback
 */
function getThumbnailUrl(video: VideoDetailDto): string {
  const thumbAsset = video.mediaAssets?.find(
    (a) =>
      a.mediaType?.toLowerCase() === "thumbnail" ||
      a.contentType?.toLowerCase().startsWith("image/")
  );

  const raw = thumbAsset?.storageKey || "";
  if (raw.startsWith("http://") || raw.startsWith("https://") || raw.startsWith("blob:")) {
    return raw;
  }

  if (raw.length > 0) {
    const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080";
    return `${baseUrl}/${raw.replace(/^\/+/, "")}`;
  }

  // Fallback ảnh bìa học tiếng Nhật chất lượng cao từ Unsplash
  return "https://images.unsplash.com/photo-1528164344705-475426879c0d?q=80&w=600&auto=format&fit=crop";
}

export function VideoCardItem({ video, className }: VideoCardItemProps) {
  const router = useRouter();
  const [imgSrc, setImgSrc] = React.useState<string>(getThumbnailUrl(video));
  const [isImgError, setIsImgError] = React.useState<boolean>(false);

  const handleLearnVideo = () => {
    // Điều hướng trực tiếp đến trang học video bài giảng (watch player)
    router.push(`/watch/${video.id}`);
  };

  return (
    <div
      className={cn(
        "rounded-2xl overflow-hidden border flex flex-col justify-between group",
        "bg-white dark:bg-[#1E293B]",
        "border-slate-200/80 dark:border-slate-800",
        "hover:border-[#5B8267]/60 dark:hover:border-emerald-500/50",
        "shadow-xs hover:shadow-md transition-all duration-200",
        className
      )}
    >
      {/* Khối Ảnh đại diện Thumbnail (16:9) */}
      <div
        onClick={handleLearnVideo}
        className="relative aspect-video w-full overflow-hidden bg-slate-900 cursor-pointer"
      >
        <Image
          src={isImgError ? "https://images.unsplash.com/photo-1528164344705-475426879c0d?q=80&w=600&auto=format&fit=crop" : imgSrc}
          alt={video.title}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="object-cover group-hover:scale-105 transition-transform duration-300"
          onError={() => {
            setIsImgError(true);
          }}
        />

        {/* Lớp phủ gradient mờ nhẹ */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-80" />

        {/* Badge Tên Series (nếu có) */}
        {video.series?.title && (
          <div className="absolute top-2 left-2 z-10 max-w-[80%]">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] font-bold bg-[#6366F1]/90 text-white backdrop-blur-xs truncate shadow-xs">
              <Layers className="w-3 h-3 shrink-0" />
              <span className="truncate">{video.series.title}</span>
            </span>
          </div>
        )}

        {/* Badge Thời lượng video góc dưới phải */}
        <div className="absolute bottom-2 right-2 z-10">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-mono font-bold bg-black/80 text-white backdrop-blur-xs shadow-xs">
            <Clock className="w-3 h-3 text-emerald-400" />
            <span>{formatDuration(video.duration)}</span>
          </span>
        </div>

        {/* Nút Play trung tâm khi hover */}
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 bg-black/30 backdrop-blur-[1px]">
          <span className="w-11 h-11 rounded-full bg-[#5B8267] text-white flex items-center justify-center shadow-lg transform group-hover:scale-110 transition-transform">
            <Play className="w-5 h-5 fill-current ml-0.5" />
          </span>
        </div>
      </div>

      {/* Khối Nội dung chi tiết */}
      <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
        <div className="space-y-1.5">
          {/* Tag thể loại */}
          {video.contentCategory?.name && (() => {
            const CategoryIcon = getCategoryLucideIcon(
              video.contentCategory.name,
              video.contentCategory.slug
            );
            return (
              <div className="flex items-center gap-1.5">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#5B8267] dark:text-emerald-400 bg-[#5B8267]/10 dark:bg-[#5B8267]/20 px-2 py-0.5 rounded-md">
                  <CategoryIcon className="w-3 h-3" />
                  <span>
                    {getCategoryVietnameseName(
                      video.contentCategory.name,
                      video.contentCategory.slug
                    )}
                  </span>
                </span>
              </div>
            );
          })()}

          {/* Tiêu đề bài giảng */}
          <h3
            onClick={handleLearnVideo}
            className="text-sm sm:text-base font-bold text-slate-900 dark:text-[#F8FAFC] line-clamp-2 leading-snug group-hover:text-[#5B8267] dark:group-hover:text-emerald-400 transition-colors cursor-pointer"
            title={video.title}
          >
            {video.title}
          </h3>

          {/* Mô tả ngắn (cắt gọn 2 dòng) */}
          {video.description && (
            <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
              {video.description}
            </p>
          )}
        </div>

        {/* Nút Hành Động (CTA): [Học video này ▶] */}
        <button
          type="button"
          onClick={handleLearnVideo}
          className={cn(
            "w-full py-2 px-3 rounded-xl font-bold text-xs",
            "bg-[#5B8267] hover:bg-[#4a6b54] text-white",
            "shadow-sm hover:shadow active:scale-[0.99]",
            "inline-flex items-center justify-center gap-1.5",
            "transition-all duration-150 cursor-pointer"
          )}
        >
          <span>Học video này</span>
          <Play className="w-3.5 h-3.5 fill-current" />
        </button>
      </div>
    </div>
  );
}

export default VideoCardItem;
