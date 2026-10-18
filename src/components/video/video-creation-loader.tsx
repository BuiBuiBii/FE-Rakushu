"use client";

import React from "react";
import { CheckCircle2, AlertTriangle, X, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";

interface VideoCreationLoaderProps {
  category?: string;
  fileCount?: number;
  currentFileIndex?: number;
  currentFileName?: string;
  progress?: number;
  uploadedBytes?: number;
  totalBytes?: number;
  statusText?: string;
  isSuccess?: boolean;
  error?: string | null;
  onCancel?: () => void;
  onRetry?: () => void;
}

function formatBytes(bytes?: number, decimals = 1) {
  if (!bytes || bytes === 0) return "0 B";
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + " " + sizes[i];
}

export function VideoCreationLoader({
  category = "Podcast",
  fileCount = 1,
  currentFileIndex = 0,
  currentFileName,
  progress = 0,
  uploadedBytes = 0,
  totalBytes = 0,
  statusText,
  isSuccess = false,
  error = null,
  onCancel,
  onRetry,
}: VideoCreationLoaderProps) {
  const cleanCategory =
    category.replace(/[^\w\s\u00C0-\u1EF9]/gi, "").trim() || "Podcast";

  return (
    <div className="absolute inset-0 z-50 bg-slate-950/40 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn rounded-3xl">
      <div className="w-full max-w-sm bg-white rounded-3xl p-6 sm:p-7 shadow-2xl border border-slate-100 text-center space-y-4 animate-scaleUp">
        {/* Top Status Icon: Spinner, Success Checkmark or Error Warning */}
        {error ? (
          <div className="relative w-16 h-16 rounded-full bg-rose-50 border border-rose-200/80 flex items-center justify-center mx-auto shadow-sm animate-scaleUp">
            <AlertTriangle className="w-8 h-8 text-rose-500 animate-pulse" />
          </div>
        ) : isSuccess ? (
          <div className="relative w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center mx-auto shadow-sm animate-scaleUp transition-all duration-300">
            <CheckCircle2
              className="w-9 h-9 text-emerald-600 animate-fadeIn"
              strokeWidth={2.5}
            />
          </div>
        ) : (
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
              <path d="M12 3c0 4.5-3.5 8-8 8 4.5 0 8 3.5 8 8 0-4.5 3.5-8 8-8-4.5 0-8-3.5-8-8z" />
              <circle cx="19" cy="5" r="1.5" fill="currentColor" stroke="none" />
              <circle cx="5" cy="19" r="1.5" fill="currentColor" stroke="none" />
            </svg>
          </div>
        )}

        {/* Heading */}
        <div className="space-y-1">
          <h3
            className={cn(
              "text-base sm:text-lg font-extrabold tracking-tight transition-colors duration-200",
              error
                ? "text-rose-600"
                : isSuccess
                  ? "text-emerald-700 animate-fadeIn"
                  : "text-[#1e293b]"
            )}
          >
            {error
              ? "Tải video lên thất bại"
              : isSuccess
                ? fileCount > 1
                  ? `Đã tải lên ${fileCount} video thành công`
                  : "Đã tải lên video thành công"
                : fileCount > 1
                  ? `Đang tải video ${currentFileIndex + 1}/${fileCount}...`
                  : "Đang tải video lên S3..."}
          </h3>

          {currentFileName && !isSuccess && (
            <p
              className="text-xs text-slate-500 truncate max-w-[260px] mx-auto font-medium"
              title={currentFileName}
            >
              {currentFileName}
            </p>
          )}

          {error && (
            <p className="text-xs text-rose-500 max-w-[280px] mx-auto leading-relaxed pt-1">
              {error}
            </p>
          )}
        </div>

        {/* Progress Bar & Stats (When uploading and not in error) */}
        {!error && !isSuccess && (
          <div className="space-y-2 pt-1">
            {/* Progress bar container */}
            <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
              <div
                className="bg-gradient-to-r from-[#20b88e] to-emerald-500 h-2.5 rounded-full transition-all duration-300 ease-out"
                style={{ width: `${Math.max(4, Math.min(100, progress))}%` }}
              />
            </div>

            {/* Progress percentage and bytes info */}
            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
              <span className="text-emerald-700 font-bold">{progress}%</span>
              <span>
                {totalBytes > 0
                  ? `${formatBytes(uploadedBytes)} / ${formatBytes(totalBytes)}`
                  : statusText || "Đang kết nối..."}
              </span>
            </div>

            {statusText && totalBytes > 0 && (
              <p className="text-[11px] text-slate-400 font-normal">
                {statusText}
              </p>
            )}
          </div>
        )}

        {/* Bottom Tag Pill */}
        {!error && (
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
        )}

        {/* Actions: Cancel during upload OR Retry / Close on error */}
        <div className="pt-2 flex items-center justify-center gap-2">
          {error ? (
            <>
              {onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#20b88e] hover:bg-[#1a9d79] text-white text-xs font-bold transition-all shadow-xs cursor-pointer active:scale-95"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Thử lại</span>
                </button>
              )}
              {onCancel && (
                <button
                  type="button"
                  onClick={onCancel}
                  className="px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-600 transition-all cursor-pointer"
                >
                  Đóng
                </button>
              )}
            </>
          ) : !isSuccess && onCancel ? (
            <button
              type="button"
              onClick={onCancel}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-medium text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>Hủy tải lên</span>
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
