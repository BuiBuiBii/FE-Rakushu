"use client";

import React, { useRef, useState } from "react";
import { UploadCloud, FileVideo, X, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface VideoFileDropzoneProps {
  selectedFile: File | null;
  onFileSelect: (file: File | null) => void;
}

export function VideoFileDropzone({
  selectedFile,
  onFileSelect,
}: VideoFileDropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      if (file.type.startsWith("video/") || file.type.startsWith("audio/")) {
        onFileSelect(file);
      } else {
        alert("Vui lòng tải lên định dạng file video hoặc audio hợp lệ (MP4, MKV, WebM, MP3).");
      }
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onFileSelect(e.target.files[0]);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} KB`;
    }
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  if (selectedFile) {
    return (
      <div className="p-3.5 rounded-2xl bg-white border border-emerald-200 shadow-sm flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-100">
            <FileVideo className="w-6 h-6" />
          </div>

          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-700">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Đã chọn file video</span>
            </div>
            <p className="text-xs font-bold text-slate-800 truncate" title={selectedFile.name}>
              {selectedFile.name}
            </p>
            <p className="text-[10px] text-slate-400 font-medium">
              {formatFileSize(selectedFile.size)} • {selectedFile.type || "Video file"}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            onFileSelect(null);
            if (fileInputRef.current) fileInputRef.current.value = "";
          }}
          className="p-1.5 rounded-full text-slate-400 hover:text-rose-500 hover:bg-rose-50 transition-colors shrink-0"
          title="Xóa file"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    );
  }

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={() => fileInputRef.current?.click()}
      className={cn(
        "relative rounded-2xl border-2 border-dashed p-6 text-center cursor-pointer transition-all duration-200 bg-white/70 hover:bg-white hover:border-[#20b88e]",
        isDragging
          ? "border-[#20b88e] bg-emerald-50/60 ring-2 ring-[#20b88e]/20"
          : "border-emerald-200/80"
      )}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="video/mp4,video/webm,video/mkv,video/quicktime,audio/*"
        onChange={handleInputChange}
        className="hidden"
      />

      <div className="flex flex-col items-center justify-center space-y-2">
        <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-[#20b88e] flex items-center justify-center shadow-inner border border-emerald-100">
          <UploadCloud className="w-6 h-6 stroke-[2]" />
        </div>

        <div className="space-y-0.5">
          <p className="text-xs sm:text-sm font-bold text-[#1a3826]">
            Kéo thả video vào đây hoặc <span className="text-[#20b88e] underline">chọn từ thiết bị</span>
          </p>
          <p className="text-[10px] text-slate-400">
            Hỗ trợ MP4, MKV, WebM, QuickTime (Dung lượng tối đa: 500MB)
          </p>
        </div>
      </div>
    </div>
  );
}

