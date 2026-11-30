"use client";

import React, { useState } from "react";
import { User } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SubtitleSpeakerBadgeProps {
  name?: string | null;
  japaneseName?: string | null;
  avatarUrl?: string | null;
  themeColor?: string | null;
  isCinematic?: boolean;
  variant?: "card" | "plain";
  className?: string;
}

/**
 * Hiển thị avatar và tên nhân vật đang nói ở bên trái khung phụ đề trực tiếp.
 */
export function SubtitleSpeakerBadge({
  name,
  japaneseName,
  avatarUrl,
  themeColor,
  isCinematic = false,
  variant = "card",
  className,
}: SubtitleSpeakerBadgeProps) {
  const [failedAvatarUrl, setFailedAvatarUrl] = useState<string | null>(null);

  const trimmedName = name?.trim() || "";
  const isUnassigned =
    !trimmedName ||
    trimmedName === "Chưa gán vai" ||
    trimmedName.toLowerCase().startsWith("spk_");

  const displayName = isUnassigned ? "Chưa gán vai" : trimmedName;
  const accentColor = isUnassigned ? "#94a3b8" : themeColor || "#5B8267";
  const cleanAvatarUrl = !isUnassigned && avatarUrl ? avatarUrl.trim() : "";
  const showImage = Boolean(cleanAvatarUrl) && failedAvatarUrl !== cleanAvatarUrl;

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center shrink-0 transition-all duration-300 select-none",
        variant === "plain"
          ? cn(
              "gap-1 max-w-[96px]",
              isCinematic ? "text-white" : "text-slate-800 dark:text-slate-100"
            )
          : cn(
              "gap-1.5 px-3 py-2.5 rounded-2xl border backdrop-blur-xl min-w-[78px] max-w-[108px]",
              isCinematic
                ? "bg-slate-900/85 border-slate-600/70 text-white shadow-2xl"
                : "bg-white/95 dark:bg-[#121920]/95 border-slate-200/90 dark:border-slate-700/60 text-slate-800 dark:text-slate-100 shadow-[0_8px_24px_rgba(0,0,0,0.12)] dark:shadow-[0_8px_30px_rgba(0,0,0,0.3)]"
            ),
        className
      )}
      title={
        japaneseName && japaneseName !== displayName
          ? `${displayName} (${japaneseName})`
          : displayName
      }
    >
      <div
        className={cn(
          "w-10 h-10 sm:w-11 sm:h-11 rounded-full overflow-hidden flex items-center justify-center shrink-0 shadow-sm",
          isUnassigned &&
            (isCinematic
              ? "bg-slate-800 text-slate-400"
              : "bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500")
        )}
        style={{
          boxShadow: `0 0 0 2px ${accentColor}66`,
          backgroundColor: !showImage && !isUnassigned ? accentColor : undefined,
        }}
      >
        {showImage ? (
          <img
            src={cleanAvatarUrl}
            alt={displayName}
            onError={() => setFailedAvatarUrl(cleanAvatarUrl)}
            className="w-full h-full object-cover"
          />
        ) : isUnassigned ? (
          <User className="w-5 h-5" />
        ) : (
          <span className="text-sm sm:text-base font-extrabold text-white">
            {displayName.charAt(0).toUpperCase()}
          </span>
        )}
      </div>

      <span className="text-[11px] font-bold leading-tight truncate w-full text-center">
        {displayName}
      </span>

      {!isUnassigned && japaneseName && japaneseName !== displayName && (
        <span
          className={cn(
            "text-[10px] font-japanese leading-none truncate w-full text-center",
            isCinematic ? "text-slate-300" : "text-slate-500 dark:text-slate-400"
          )}
        >
          {japaneseName}
        </span>
      )}
    </div>
  );
}
