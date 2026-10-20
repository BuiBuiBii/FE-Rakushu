"use client";

import React from "react";
import { ArrowLeft } from "lucide-react";
import { formatBytes } from "./upload-types";

interface UploadHeaderProps {
  title: string;
  fileName: string;
  fileSize: number;
  onBack: () => void;
}

export function UploadHeader({
  title,
  fileName,
  fileSize,
  onBack,
}: UploadHeaderProps) {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200">
      <div className="w-full px-4 sm:px-8 lg:px-10 h-16 flex items-center justify-between gap-4">
        {/* Nút quay lại & Tiêu đề bài học */}
        <div className="flex items-center gap-3 sm:gap-4 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="w-9 h-9 rounded-full flex items-center justify-center text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors shrink-0 cursor-pointer"
            title="Quay lại"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-extrabold text-slate-900 truncate tracking-tight">
              {title || fileName || "Tải video bài học mới"}
            </h1>
            <div className="flex items-center gap-2 text-[11px] text-slate-400">
              <span className="truncate max-w-[200px] sm:max-w-md">
                Tệp: {fileName || "Chưa chọn tệp"}
              </span>
              {fileSize > 0 && (
                <>
                  <span>•</span>
                  <span className="font-mono">{formatBytes(fileSize)}</span>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
