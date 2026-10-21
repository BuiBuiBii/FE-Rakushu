"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, Headphones } from "lucide-react";
import { VideoSection as VideoSectionType } from "@/types/discovery";
import { VideoCard, VideoCardSkeleton } from "@/components/video/video-card";
import { cn } from "@/lib/utils";

interface VideoSectionProps {
  section?: VideoSectionType;
  isLoading?: boolean;
}

export function VideoSectionSkeleton() {
  return (
    <section className="space-y-3.5 animate-pulse">
      {/* Section Header Skeleton */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded-md bg-slate-200 dark:bg-slate-800" />
          <div className="h-6 w-44 bg-slate-200 dark:bg-slate-800 rounded-lg" />
        </div>
        <div className="h-4 w-20 bg-slate-100 dark:bg-slate-800/60 rounded" />
      </div>

      {/* Video Grid (4 columns) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <VideoCardSkeleton />
        <VideoCardSkeleton />
        <VideoCardSkeleton />
        <VideoCardSkeleton />
      </div>
    </section>
  );
}

export function VideoSection({ section, isLoading }: VideoSectionProps) {
  if (isLoading || !section) {
    return <VideoSectionSkeleton />;
  }
  const getHeaderIcon = (iconType: VideoSectionType["iconType"]) => {
    switch (iconType) {
      case "beginner":
        return (
          <span className="w-5 h-5 rounded-md bg-emerald-100 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300 flex items-center justify-center text-xs">
            🔰
          </span>
        );
      case "grammar":
        return (
          <div className="w-5 h-5 rounded-md bg-sky-100 text-sky-600 dark:bg-sky-950/80 dark:text-sky-300 flex items-center justify-center">
            <BookOpen className="w-3.5 h-3.5" />
          </div>
        );
      case "media":
        return (
          <div className="w-5 h-5 rounded-md bg-amber-100 text-amber-600 dark:bg-amber-950/80 dark:text-amber-300 flex items-center justify-center">
            <Headphones className="w-3.5 h-3.5" />
          </div>
        );
      case "playlist":
        return null;
      default:
        return null;
    }
  };

  const getLinkColor = (accent: VideoSectionType["accentColor"]) => {
    switch (accent) {
      case "green":
        return "text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300";
      case "blue":
        return "text-sky-600 dark:text-sky-400 hover:text-sky-700 dark:hover:text-sky-300";
      case "amber":
        return "text-amber-600 dark:text-amber-400 hover:text-amber-700 dark:hover:text-amber-300";
      default:
        return "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white";
    }
  };

  return (
    <section className="space-y-3.5">
      {/* Section Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {getHeaderIcon(section.iconType)}
          <h2 className="text-xl font-extrabold tracking-tight text-[#2d3436] dark:text-white">
            {section.title}
          </h2>
        </div>

        {section.viewAllHref && (
          <Link
            href={section.viewAllHref}
            className={cn(
              "inline-flex items-center gap-1 text-xs font-bold transition-colors group",
              getLinkColor(section.accentColor)
            )}
          >
            <span>Xem tất cả</span>
            <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
          </Link>
        )}
      </div>

      {/* Video Grid (4 columns) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {section.videos.map((video) => (
          <VideoCard key={video.id} video={video} />
        ))}
      </div>
    </section>
  );
}
