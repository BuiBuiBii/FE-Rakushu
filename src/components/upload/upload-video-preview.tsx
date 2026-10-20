"use client";

import React from "react";
import {
  Play,
  Camera,
  AlertCircle,
  FileVideo,
  ShieldCheck,
  Loader2,
  Clock,
} from "lucide-react";
import { formatBytes } from "./upload-types";

interface UploadVideoPreviewProps {
  videoPreviewUrl: string;
  videoPlaybackError: boolean;
  setVideoPlaybackError: React.Dispatch<React.SetStateAction<boolean>>;
  thumbnailPreviewUrl: string;
  thumbnailKey: string;
  duration: string;
  fileName: string;
  fileSize: number;
  title: string;
  videoKey: string;
  isSubmitting: boolean;
  isUploading: boolean;
  uploadProgress: number;
  isCompleted: boolean;
  submitError: string | null;
  videoPlayerRef: React.RefObject<any>;
  previewFileInputRef: React.RefObject<any>;
  onCaptureFrame: () => void;
  onSelectVideoFile: (file: File) => void;
  setIsPlaying: React.Dispatch<React.SetStateAction<boolean>>;
}

export function UploadVideoPreview({
  videoPreviewUrl,
  videoPlaybackError,
  setVideoPlaybackError,
  thumbnailPreviewUrl,
  thumbnailKey,
  duration,
  fileName,
  fileSize,
  title,
  videoKey,
  isSubmitting,
  isUploading,
  uploadProgress,
  isCompleted,
  submitError,
  videoPlayerRef,
  previewFileInputRef,
  onCaptureFrame,
  onSelectVideoFile,
  setIsPlaying,
}: UploadVideoPreviewProps) {
  return (
    <div className="lg:col-span-5 xl:col-span-4 sticky top-24 space-y-4">
      <input
        ref={previewFileInputRef}
        type="file"
        accept="video/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            onSelectVideoFile(file);
          }
          if (e.target) e.target.value = "";
        }}
      />

      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs">
        {/* Header xem trước video */}
        <div className="flex items-center justify-between px-3.5 py-2.5 bg-slate-50/90 border-b border-slate-200">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
            <Play className="w-3.5 h-3.5 fill-[#5B8267] text-[#5B8267]" />
            <span>Xem video</span>
          </div>

          {videoPreviewUrl && !videoPlaybackError && (
            <button
              type="button"
              onClick={onCaptureFrame}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-slate-200 text-[10px] font-bold text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors shadow-2xs cursor-pointer"
              title="Chụp khung hình hiện tại làm ảnh bìa"
            >
              <Camera className="w-3 h-3 text-[#5B8267]" />
              <span>Lấy ảnh bìa</span>
            </button>
          )}
        </div>

        {/* Vùng phát Video Preview */}
        <div className="aspect-video w-full bg-slate-950 relative flex items-center justify-center border-b border-slate-200 overflow-hidden group">
          {videoPreviewUrl ? (
            videoPlaybackError ? (
              <div className="flex flex-col items-center justify-center p-4 text-center text-slate-300 space-y-2">
                <AlertCircle className="w-9 h-9 text-amber-400" />
                <span className="text-xs font-bold text-white">
                  Định dạng tệp: {fileName.split(".").pop()?.toUpperCase() || "Video"}
                </span>
                <p className="text-[11px] text-slate-300 max-w-xs leading-relaxed">
                  Trình duyệt không hỗ trợ giải mã trực tiếp codec này ở chế độ xem trước (container MKV/AVI). Tệp đã được lưu an toàn trên S3 và sẽ tự động được chuyển mã tối ưu sau khi gửi duyệt.
                </p>
              </div>
            ) : (
              <div className="w-full h-full relative flex items-center justify-center bg-black">
                <video
                  ref={videoPlayerRef}
                  src={videoPreviewUrl}
                  controls
                  playsInline
                  preload="auto"
                  poster={thumbnailPreviewUrl || undefined}
                  className="w-full h-full object-contain"
                  onPlay={() => setIsPlaying(true)}
                  onPause={() => setIsPlaying(false)}
                  onError={() => setVideoPlaybackError(true)}
                />
              </div>
            )
          ) : (
            <div className="flex flex-col items-center gap-2 text-slate-400 p-4 text-center">
              <FileVideo className="w-10 h-10 text-slate-500" />
              <span className="text-xs font-bold text-slate-300">
                {fileName || "Video bài học"}
              </span>
              <p className="text-[10px] text-slate-400 max-w-xs">
                Tệp video đã được chọn. Nhấn nút bên dưới để chọn lại tệp nếu muốn phát xem trước.
              </p>
              <button
                type="button"
                onClick={() => previewFileInputRef.current?.click()}
                className="px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 mt-1"
              >
                <Play className="w-3 h-3 fill-current" />
                <span>Chọn tệp để phát thử</span>
              </button>
            </div>
          )}

          {/* Badge thời lượng */}
          <span className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded bg-slate-900/85 text-[10px] font-mono text-white font-bold shadow-xs pointer-events-none">
            {duration || "1080p HD"}
          </span>
        </div>

        {/* Thông tin bài học & Tệp */}
        <div className="p-4 sm:p-5 space-y-3.5 text-xs">
          <div>
            <span className="text-[11px] text-slate-500 block uppercase tracking-wider font-semibold">
              Tiêu đề hiển thị:
            </span>
            <h4 className="text-sm font-bold text-slate-900 mt-1 line-clamp-2">
              {title || "Chưa đặt tiêu đề"}
            </h4>
          </div>

          <div className="space-y-1.5 pt-1 border-t border-slate-200">
            <div className="flex justify-between">
              <span className="text-slate-500">Tên tệp gốc:</span>
              <strong className="text-slate-900 font-medium truncate max-w-[170px]">
                {fileName || "video.mp4"}
              </strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Dung lượng:</span>
              <span className="font-mono text-slate-700 font-bold">
                {fileSize > 0 ? formatBytes(fileSize) : "---"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Thời lượng:</span>
              <span className="font-mono text-slate-700 font-bold">
                {duration || "00:00"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Ảnh bìa:</span>
              <span className="font-semibold text-slate-700 truncate max-w-[150px]">
                {thumbnailKey ? "Đã tải lên" : "Tự động"}
              </span>
            </div>
          </div>

          {/* Trạng thái kiểm tra */}
          {isCompleted && !submitError ? (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200/80 text-xs space-y-1">
              <div className="flex items-center gap-1.5 text-emerald-700 font-bold text-[11px]">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Trạng thái: Đã đăng tải thành công</span>
              </div>
              <p className="text-[10px] text-emerald-600/90">
                Tệp video đã được lưu trữ an toàn và gửi đến đội ngũ kiểm duyệt Rakushu.
              </p>
            </div>
          ) : submitError ? (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs space-y-1">
              <div className="flex items-center gap-1.5 text-rose-700 font-bold text-[11px]">
                <AlertCircle className="w-3.5 h-3.5" />
                <span>Trạng thái: Chưa hoàn tất (Có lỗi)</span>
              </div>
              <p className="text-[10px] text-rose-600">
                Quá trình tạo bài học thất bại. Vui lòng kiểm tra lại thông tin và thử lại.
              </p>
            </div>
          ) : isSubmitting && isUploading ? (
            <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs space-y-1">
              <div className="flex items-center gap-1.5 text-blue-700 font-bold text-[11px]">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Trạng thái: Đang tải lên S3 ({uploadProgress}%)</span>
              </div>
              <p className="text-[10px] text-blue-600">
                Đang truyền các phần video (Multipart) lên máy chủ lưu trữ...
              </p>
            </div>
          ) : videoKey ? (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs space-y-1">
              <div className="flex items-center gap-1.5 text-amber-700 font-bold text-[11px]">
                <Clock className="w-3.5 h-3.5" />
                <span>Trạng thái: Đã lưu S3 - Chờ gửi duyệt</span>
              </div>
              <p className="text-[10px] text-amber-600">
                Tệp đã được lưu tạm trên S3. Nhấn Xác nhận ở Bước 3 để hoàn tất.
              </p>
            </div>
          ) : (
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
              <div className="flex items-center gap-1.5 text-slate-700 font-bold text-[11px]">
                <FileVideo className="w-3.5 h-3.5 text-[#5B8267]" />
                <span>Trạng thái: Tệp cục bộ (Chưa tải lên S3)</span>
              </div>
              <p className="text-[10px] text-slate-500">
                Tệp đã được chọn từ máy của bạn. Video sẽ bắt đầu tải lên khi bạn nhấn Xác nhận ở Bước 3.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
