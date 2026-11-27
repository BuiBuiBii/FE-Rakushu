"use client";

import React from "react";
import Link from "next/link";
import {
  LibraryBig,
  HardDrive,
  Cpu,
  Video,
  FileAudio,
  Image as ImageIcon,
  ExternalLink,
  CheckCircle2,
  Clock,
  Sparkles,
} from "lucide-react";
import { ContentAndStorageAnalyticsDto } from "@/types/admin-dashboard";
import { cn } from "@/lib/utils";

interface AdminContentStorageSectionProps {
  contentStorage?: ContentAndStorageAnalyticsDto;
  isLoading?: boolean;
}

export function AdminContentStorageSection({
  contentStorage,
  isLoading = false,
}: AdminContentStorageSectionProps) {
  const getStorageTypeIcon = (type: string) => {
    if (type.toLowerCase().includes("video") || type.toLowerCase().includes("mp4")) {
      return <Video className="w-4 h-4 text-[#5B8267]" />;
    }
    if (type.toLowerCase().includes("audio") || type.toLowerCase().includes("mp3")) {
      return <FileAudio className="w-4 h-4 text-[#2E90D9]" />;
    }
    return <ImageIcon className="w-4 h-4 text-purple-600" />;
  };

  return (
    <div className="space-y-4">
      {/* SECTION HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-1 border-b border-slate-100 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-[#5B8267]" />
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight">
              Khối 4: Quy mô Học liệu & Dung lượng Lưu trữ Cloud
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Giám sát tài nguyên Amazon S3, cơ cấu nguồn học liệu và hiệu suất bóc tách tự động của Pipeline AI
          </p>
        </div>

        <Link
          href="/admin/materials"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5B8267] dark:text-emerald-400 hover:underline shrink-0"
        >
          <span>Chi tiết Kho học liệu</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* 4 MACRO METRIC CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Videos & Duration */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-4 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-medium text-slate-400 dark:text-slate-500 block">
              Quy mô kho video
            </span>
            <div className="text-2xl font-black text-slate-900 dark:text-white tabular-nums mt-0.5">
              {isLoading ? (
                <div className="h-7 w-20 bg-slate-100 dark:bg-slate-800 rounded animate-pulse" />
              ) : (
                `${contentStorage?.totalVideosCount || 0} Video`
              )}
            </div>
            <span className="text-[11px] text-[#5B8267] dark:text-emerald-400 font-semibold">
              Tổng {contentStorage?.totalDurationHours || 0} giờ học
            </span>
          </div>
          <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-[#5B8267] dark:bg-emerald-950/40 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <LibraryBig className="w-5 h-5" />
          </div>
        </div>

        {/* Card 2: Source Mix */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-4 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-medium text-slate-400 dark:text-slate-500 block">
              Cơ cấu nguồn video
            </span>
            <div className="text-2xl font-black text-slate-900 dark:text-white tabular-nums mt-0.5">
              {isLoading ? (
                <div className="h-7 w-24 bg-slate-100 dark:bg-slate-800 rounded animate-pulse" />
              ) : (
                `${contentStorage?.sourceMix?.curatedPercent || 0}% Hệ thống`
              )}
            </div>
            <span className="text-[11px] text-slate-400">
              {contentStorage?.sourceMix?.curatedCount || 0} Curated · {contentStorage?.sourceMix?.learnerCount || 0} Học viên
            </span>
          </div>
          <div className="w-10 h-10 rounded-2xl bg-blue-50 text-[#2E90D9] dark:bg-blue-950/40 dark:text-blue-400 flex items-center justify-center shrink-0">
            <Video className="w-5 h-5" />
          </div>
        </div>

        {/* Card 3: Cloud Storage S3 */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-4 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-medium text-slate-400 dark:text-slate-500 block">
              Dung lượng Amazon S3
            </span>
            <div className="text-2xl font-black text-slate-900 dark:text-white tabular-nums mt-0.5">
              {isLoading ? (
                <div className="h-7 w-20 bg-slate-100 dark:bg-slate-800 rounded animate-pulse" />
              ) : (
                `${contentStorage?.totalStorageGigabytes || 0} GB`
              )}
            </div>
            <span className="text-[11px] text-purple-600 dark:text-purple-400 font-semibold">
              Media & Transcode
            </span>
          </div>
          <div className="w-10 h-10 rounded-2xl bg-purple-50 text-purple-600 dark:bg-purple-950/40 dark:text-purple-400 flex items-center justify-center shrink-0">
            <HardDrive className="w-5 h-5" />
          </div>
        </div>

        {/* Card 4: AI Pipeline Performance */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-4 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-medium text-slate-400 dark:text-slate-500 block">
              AI Pipeline bóc tách
            </span>
            <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 tabular-nums mt-0.5">
              {isLoading ? (
                <div className="h-7 w-20 bg-slate-100 dark:bg-slate-800 rounded animate-pulse" />
              ) : (
                `${contentStorage?.aiPipeline?.successRatePercent || 0}%`
              )}
            </div>
            <span className="text-[11px] text-slate-400">
              TB {contentStorage?.aiPipeline?.avgProcessingSeconds || 0}s / mỗi video
            </span>
          </div>
          <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <Cpu className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* STORAGE BREAKDOWN + TOP 5 LARGEST VIDEOS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left: Storage Breakdown by File Type (4 cols) */}
        <div className="lg:col-span-4 rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-5 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Cơ cấu Tệp Lưu trữ
              </h3>
              <HardDrive className="w-4 h-4 text-slate-400" />
            </div>

            <div className="space-y-4 my-2">
              {isLoading ? (
                [1, 2, 3].map((i) => (
                  <div key={i} className="h-12 bg-slate-50 dark:bg-slate-800/40 rounded-xl animate-pulse" />
                ))
              ) : contentStorage?.storageBreakdown?.length ? (
                contentStorage.storageBreakdown.map((item, idx) => (
                  <div key={item.type} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        {getStorageTypeIcon(item.type)}
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {item.type}
                        </span>
                      </div>
                      <span className="text-slate-500 font-bold tabular-nums">
                        {item.sizeGb} GB ({item.percentage.toFixed(1)}%)
                      </span>
                    </div>

                    <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={cn(
                          "h-full rounded-full transition-all duration-500",
                          idx === 0 ? "bg-[#5B8267]" : idx === 1 ? "bg-[#2E90D9]" : "bg-purple-500"
                        )}
                        style={{ width: `${Math.min(100, Math.max(0, item.percentage))}%` }}
                      />
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-xs text-slate-400 py-4 text-center">
                  Chưa có dữ liệu cơ cấu tệp.
                </div>
              )}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-400 flex items-center justify-between">
            <span>Bucket S3 MinIO</span>
            <span className="text-[#5B8267] font-semibold">Đồng bộ tự động</span>
          </div>
        </div>

        {/* Right: Top 5 Largest Videos (8 cols) */}
        <div className="lg:col-span-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                Top 5 Video Chiếm Nhiều Dung lượng Nhất
              </h3>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                Các bài giảng video có dung lượng lưu trữ lớn cần theo dõi tối ưu băng thông
              </p>
            </div>
            <span className="text-[11px] text-slate-400 font-semibold px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800">
              Định dạng MP4/HLS
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-800/50 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <th className="px-3.5 py-2.5">Tiêu đề video</th>
                  <th className="px-3.5 py-2.5">Dung lượng</th>
                  <th className="px-3.5 py-2.5">Thời lượng</th>
                  <th className="px-3.5 py-2.5 text-right">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-xs">
                {isLoading ? (
                  [1, 2, 3].map((i) => (
                    <tr key={i} className="animate-pulse">
                      <td className="px-3.5 py-3"><div className="h-4 w-44 bg-slate-200 dark:bg-slate-700 rounded" /></td>
                      <td className="px-3.5 py-3"><div className="h-4 w-16 bg-slate-200 dark:bg-slate-700 rounded" /></td>
                      <td className="px-3.5 py-3"><div className="h-4 w-14 bg-slate-200 dark:bg-slate-700 rounded" /></td>
                      <td className="px-3.5 py-3"><div className="h-4 w-16 bg-slate-200 dark:bg-slate-700 rounded ml-auto" /></td>
                    </tr>
                  ))
                ) : contentStorage?.topLargestVideos?.length ? (
                  contentStorage.topLargestVideos.map((video) => (
                    <tr key={video.title} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30 transition-colors">
                      <td className="px-3.5 py-3 font-semibold text-slate-800 dark:text-slate-200 max-w-[280px] truncate">
                        {video.title}
                      </td>
                      <td className="px-3.5 py-3 font-black text-slate-900 dark:text-white tabular-nums">
                        {video.sizeMb} MB
                      </td>
                      <td className="px-3.5 py-3 text-slate-500 tabular-nums">
                        {video.duration}
                      </td>
                      <td className="px-3.5 py-3 text-right">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-400">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>{video.status}</span>
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="px-3.5 py-6 text-center text-xs text-slate-400">
                      Chưa có dữ liệu video.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
