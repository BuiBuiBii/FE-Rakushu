"use client";

import React, { useState, useEffect } from "react";
import { CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface VideoCreationLoaderProps {
  category?: string;
  fileCount?: number;
  onComplete?: () => void;
}

export function VideoCreationLoader({
  category = "Podcast",
  fileCount = 1,
  onComplete,
}: VideoCreationLoaderProps) {
  const [isSuccess, setIsSuccess] = useState(false);

  useEffect(() => {
    // Phase 1: Display "Đang đăng video" with loading spinner
    const successTimer = setTimeout(() => {
      setIsSuccess(true);
    }, 2200);

    // Phase 2: Show "Đã đăng video thành công" before invoking onComplete
    const completeTimer = setTimeout(() => {
      onComplete?.();
    }, 3600);

    return () => {
      clearTimeout(successTimer);
      clearTimeout(completeTimer);
    };
  }, [onComplete]);

  // Clean category label for the bottom pill
  const cleanCategory =
    category.replace(/[^\w\s\u00C0-\u1EF9]/gi, "").trim() || "Podcast";

  return (
    <div className="absolute inset-0 z-50 bg-slate-900/30 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn rounded-3xl">
      <div className="w-full max-w-sm bg-white rounded-3xl p-7 shadow-2xl border border-slate-100 text-center space-y-4 animate-scaleUp">
        {/* Mint Spinner with Sparkle Orbit Icon OR Success Checkmark */}
        {!isSuccess ? (
          <div className="relative w-16 h-16 rounded-full bg-[#e6f8f2] flex items-center justify-center mx-auto shadow-inner transition-all duration-300">
            {/* Subtle spinning outer orbit dots */}
            <div className="absolute inset-0 rounded-full border-2 border-dashed border-[#20b88e]/40 animate-spin" />

            {/* Central AI Sparkle / Star Icon */}
            <svg
              className="w-7 h-7 text-[#20b88e] animate-pulse"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {/* 4-point star */}
              <path d="M12 3c0 4.5-3.5 8-8 8 4.5 0 8 3.5 8 8 0-4.5 3.5-8 8-8-4.5 0-8-3.5-8-8z" />
              {/* Orbital micro dots */}
              <circle cx="19" cy="5" r="1.5" fill="currentColor" stroke="none" />
              <circle cx="5" cy="19" r="1.5" fill="currentColor" stroke="none" />
            </svg>
          </div>
        ) : (
          <div className="relative w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center mx-auto shadow-sm animate-scaleUp transition-all duration-300">
            <CheckCircle2
              className="w-9 h-9 text-emerald-600 animate-fadeIn"
              strokeWidth={2.5}
            />
          </div>
        )}

        {/* Heading */}
        <div>
          <h3
            className={cn(
              "text-base sm:text-lg font-extrabold tracking-tight transition-colors duration-200",
              isSuccess ? "text-emerald-700 animate-fadeIn" : "text-[#1e293b]"
            )}
          >
            {isSuccess
              ? fileCount > 1
                ? `Đã gửi ${fileCount} video thành công`
                : "Đã đăng video thành công"
              : fileCount > 1
              ? `Đang gửi ${fileCount} video...`
              : "Đang đăng video"}
          </h3>
        </div>

        {/* Bottom Tag Pill */}
        <div className="pt-1 flex justify-center">
          <div
            className={cn(
              "inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold border shadow-2xs transition-colors duration-200",
              isSuccess
                ? "bg-emerald-100/80 text-emerald-800 border-emerald-300"
                : "bg-emerald-50 text-emerald-700 border-emerald-200/60"
            )}
          >
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>Tiếng Nhật • Thể loại: {cleanCategory}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

