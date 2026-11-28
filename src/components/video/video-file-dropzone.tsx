"use client";

import React, { useRef, useState } from "react";
import { UploadCloud, FileVideo, X, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { showTopToast } from "@/lib/toast-helper";

interface VideoFileDropzoneProps {
  selectedFile?: File | null;
  onFileSelect?: (file: File | null) => void;
  selectedFiles?: File[];
  onFilesSelect?: (files: File[]) => void;
  maxFiles?: number;
}

export function VideoFileDropzone({
  selectedFile,
  onFileSelect,
  selectedFiles,
  onFilesSelect,
  maxFiles = 10,
}: VideoFileDropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Chuẩn hóa danh sách file từ selectedFiles hoặc selectedFile đơn lẻ
  const currentFiles: File[] =
    selectedFiles !== undefined
      ? selectedFiles
      : selectedFile
        ? [selectedFile]
        : [];

  const updateFiles = (newFiles: File[]) => {
    if (onFilesSelect) {
      onFilesSelect(newFiles);
    }
    if (onFileSelect) {
      onFileSelect(newFiles.length > 0 ? newFiles[0] : null);
    }
  };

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
      const incoming = Array.from(e.dataTransfer.files).filter((file) => {
        return (
          file.type.startsWith("video/") ||
          file.type.startsWith("audio/") ||
          Boolean(file.name.match(/\.(mp4|mkv|webm|mov|avi|mp3|m4a)$/i))
        );
      });

      if (incoming.length === 0) {
        showTopToast("Vui lòng tải lên định dạng file video hoặc audio hợp lệ (MP4, MKV, WebM, MOV).", "error");
        return;
      }

      // Ghép thêm vào danh sách hiện tại (giới hạn tối đa maxFiles)
      const combined = [...currentFiles, ...incoming].slice(0, maxFiles);
      updateFiles(combined);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const incoming = Array.from(e.target.files);
      const combined = [...currentFiles, ...incoming].slice(0, maxFiles);
      updateFiles(combined);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleRemoveFile = (indexToRemove: number) => {
    const updated = currentFiles.filter((_, idx) => idx !== indexToRemove);
    updateFiles(updated);
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} KB`;
    }
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const totalBytes = currentFiles.reduce((acc, f) => acc + f.size, 0);

  return (
    <div className="space-y-2">
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="video/mp4,video/webm,video/mkv,video/quicktime,video/x-matroska,audio/*"
        onChange={handleInputChange}
        className="hidden"
      />

      {/* Dropzone Area */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={cn(
          "relative rounded-2xl border-2 border-dashed p-4 sm:p-5 text-center cursor-pointer transition-all duration-200 bg-white/70 hover:bg-white hover:border-[#20b88e]",
          isDragging
            ? "border-[#20b88e] bg-emerald-50/60 ring-2 ring-[#20b88e]/20"
            : "border-emerald-200/80",
          currentFiles.length > 0 && "py-3 bg-emerald-50/20"
        )}
      >
        <div className="flex flex-col items-center justify-center space-y-1.5">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-[#20b88e] flex items-center justify-center shadow-inner border border-emerald-100">
            <UploadCloud className="w-5 h-5 stroke-[2]" />
          </div>

          <div className="space-y-0.5">
            <p className="text-xs sm:text-sm font-bold text-[#1a3826]">
              {currentFiles.length > 0
                ? "Bấm hoặc kéo thả để thêm video khác"
                : "Kéo thả một hoặc nhiều video vào đây hoặc chọn từ thiết bị"}
            </p>
            <p className="text-[10px] text-slate-400">
              Hỗ trợ chọn nhiều file MP4, MKV, WebM, MOV • Tối đa {maxFiles} video cùng lúc
            </p>
          </div>
        </div>
      </div>

      {/* Selected Files List */}
      {currentFiles.length > 0 && (
        <div className="space-y-1.5 pt-0.5">
          <div className="flex items-center justify-between px-1 text-[11px] font-bold text-emerald-800">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Đã chọn {currentFiles.length} file video</span>
            </span>
            <span className="font-mono text-[10px] text-slate-500">
              Tổng: {formatFileSize(totalBytes)}
            </span>
          </div>

          <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1 scrollbar-thin">
            {currentFiles.map((file, index) => (
              <div
                key={`${file.name}-${index}`}
                className="p-2.5 rounded-xl bg-white border border-emerald-100 shadow-2xs flex items-center justify-between gap-2.5 hover:border-emerald-200 transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-100 text-xs font-bold">
                    <FileVideo className="w-4 h-4" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-slate-800 truncate" title={file.name}>
                      {file.name}
                    </p>
                    <p className="text-[10px] text-slate-400 font-medium">
                      {formatFileSize(file.size)} • Video #{index + 1}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRemoveFile(index);
                  }}
                  className="p-1 rounded-full text-slate-400 hover:text-rose-500 hover:bg-rose-50 transition-colors shrink-0 cursor-pointer"
                  title="Xóa video này"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
