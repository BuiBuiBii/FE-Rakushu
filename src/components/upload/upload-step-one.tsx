"use client";

import React from "react";
import {
  Upload,
  FileVideo,
  Loader2,
  AlertCircle,
  RotateCcw,
  ChevronRight,
  CheckCircle2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatBytes } from "./upload-types";

interface UploadStepOneProps {
  selectedFile: File | null;
  fileName: string;
  fileSize: number;
  isUploading: boolean;
  uploadProgress: number;
  uploadedBytes: number;
  totalBytes: number;
  statusText: string;
  uploadError: string | null;
  isDragging: boolean;
  isCompleted?: boolean;
  fileInputRef: React.RefObject<any>;
  onDragOver: (e: React.DragEvent) => void;
  onDragLeave: (e: React.DragEvent) => void;
  onDrop: (e: React.DragEvent) => void;
  onSelectFileInput: () => void;
  onProceedToStepTwo: () => void;
  onRetryUpload: () => void;
  onResetFile: () => void;
  onCancelUpload?: () => void;
}

export function UploadStepOne({
  selectedFile,
  fileName,
  fileSize,
  isUploading,
  uploadProgress,
  uploadedBytes,
  totalBytes,
  statusText,
  uploadError,
  isDragging,
  isCompleted = false,
  fileInputRef,
  onDragOver,
  onDragLeave,
  onDrop,
  onSelectFileInput,
  onProceedToStepTwo,
  onRetryUpload,
  onResetFile,
  onCancelUpload,
}: UploadStepOneProps) {
  return (
    <div className="w-full max-w-5xl mx-auto my-auto animate-fadeIn">
      <div className="bg-white border border-slate-200/90 rounded-3xl p-5 sm:p-7 lg:p-8 shadow-sm">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
          {/* Cột trái: Hướng dẫn các bước */}
          <div className="lg:col-span-5 space-y-4">
            <div>
              <span className="text-xs font-bold text-sky-600 uppercase tracking-widest block mb-1">
                Bắt đầu sáng tạo
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight leading-tight mb-2">
                Chia sẻ video của bạn
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
                Thêm tệp video để bắt đầu. Bạn có thể bổ sung thông tin chi tiết và gửi kiểm duyệt ở các bước tiếp theo.
              </p>
            </div>

            <div className="space-y-2.5 pt-1">
              {/* Step 01 */}
              <div className="flex items-start gap-3 p-2.5 rounded-2xl bg-sky-50/60 border border-sky-100">
                <div className="w-7 h-7 rounded-full border border-sky-500 text-sky-600 bg-white font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 shadow-2xs">
                  01
                </div>
                <div>
                  <strong className="text-xs sm:text-sm font-bold text-slate-900 block">
                    Chọn video
                  </strong>
                  <span className="text-[11px] text-slate-600 block mt-0.5">
                    Tải một tệp video bài học từ thiết bị của bạn.
                  </span>
                </div>
              </div>

              {/* Step 02 */}
              <div className="flex items-start gap-3 p-2.5 rounded-2xl bg-slate-50 border border-slate-100">
                <div className="w-7 h-7 rounded-full border border-slate-300 text-slate-400 bg-white font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                  02
                </div>
                <div>
                  <strong className="text-xs sm:text-sm font-bold text-slate-700 block">
                    Thêm thông tin chi tiết
                  </strong>
                  <span className="text-[11px] text-slate-400 block mt-0.5">
                    Tiêu đề, slug, thể loại, ảnh bìa và thời lượng.
                  </span>
                </div>
              </div>

              {/* Step 03 */}
              <div className="flex items-start gap-3 p-2.5 rounded-2xl bg-slate-50 border border-slate-100">
                <div className="w-7 h-7 rounded-full border border-slate-300 text-slate-400 bg-white font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                  03
                </div>
                <div>
                  <strong className="text-xs sm:text-sm font-bold text-slate-700 block">
                    Kiểm duyệt &amp; Xuất bản
                  </strong>
                  <span className="text-[11px] text-slate-400 block mt-0.5">
                    Gửi video cho Curator để phê duyệt vào thư viện.
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Cột phải: Khu vực Kéo thả & Chọn tệp (Dropzone) */}
          <div className="lg:col-span-7">
            <div
              onDragOver={onDragOver}
              onDragLeave={onDragLeave}
              onDrop={onDrop}
              className={cn(
                "relative border-2 border-dashed rounded-3xl p-6 sm:p-8 flex flex-col items-center justify-center text-center transition-all min-h-[300px]",
                isDragging
                  ? "border-sky-500 bg-sky-50/70 scale-[1.01]"
                  : "border-slate-300 hover:border-slate-400 bg-slate-50/80 hover:bg-slate-50"
              )}
            >
              {isUploading ? (
                /* Trạng thái đang tải lên */
                <div className="w-full max-w-md space-y-4 py-2 animate-fadeIn">
                  <div className="w-20 h-20 rounded-full bg-white flex items-center justify-center text-sky-500 mx-auto shadow-md relative">
                    {isCompleted ? (
                      <CheckCircle2 className="w-10 h-10 text-emerald-500 animate-in zoom-in-75 duration-200" />
                    ) : (
                      <Loader2 className="w-9 h-9 animate-spin text-sky-500" />
                    )}
                  </div>

                  <div className="space-y-1">
                    <h4 className="text-sm sm:text-base font-bold text-slate-900 truncate px-4">
                      {selectedFile?.name}
                    </h4>
                    <p className="text-xs text-slate-500">
                      {formatBytes(uploadedBytes)} / {formatBytes(totalBytes)} ({uploadProgress}%)
                    </p>
                  </div>

                  {/* Thanh Progress Bar */}
                  <div className="w-full h-2.5 rounded-full bg-slate-200 overflow-hidden shadow-inner">
                    <div
                      className={cn(
                        "h-full transition-all duration-300 rounded-full",
                        isCompleted ? "bg-emerald-500" : "bg-gradient-to-r from-sky-500 to-[#5B8267]"
                      )}
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-500 px-1 font-medium">
                    <span>{statusText || "Đang xử lý tệp tin..."}</span>
                    <span>{uploadProgress}%</span>
                  </div>

                  {/* Nút hủy phiên tải */}
                  {!isCompleted && onCancelUpload && (
                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={onCancelUpload}
                        className="px-4 py-1.5 rounded-full text-xs font-semibold text-rose-600 hover:bg-rose-50 border border-rose-200 transition-colors cursor-pointer"
                      >
                        Hủy tải lên
                      </button>
                    </div>
                  )}
                </div>
              ) : uploadError ? (
                /* Trạng thái lỗi tải lên */
                <div className="w-full max-w-md space-y-3.5 py-2 animate-fadeIn">
                  <div className="w-16 h-16 rounded-full bg-rose-50 flex items-center justify-center text-rose-500 mx-auto">
                    <AlertCircle className="w-8 h-8" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-sm sm:text-base font-bold text-rose-600">
                      Không thể tải video
                    </h4>
                    <p className="text-xs text-slate-500 px-4">
                      {uploadError}
                    </p>
                  </div>
                  <div className="flex items-center justify-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={onRetryUpload}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition-colors cursor-pointer shadow-xs"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Thử lại</span>
                    </button>
                    <button
                      type="button"
                      onClick={onResetFile}
                      className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-100 transition-colors cursor-pointer"
                    >
                      Chọn video khác
                    </button>
                  </div>
                </div>
              ) : selectedFile ? (
                /* Trạng thái đã chọn tệp thành công */
                <div className="flex flex-col items-center justify-center space-y-4 py-3 animate-fadeIn">
                  <div className="w-16 h-16 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 shadow-sm">
                    <FileVideo className="w-8 h-8" />
                  </div>

                  <div className="space-y-1 text-center max-w-sm px-4">
                    <h4 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                      {selectedFile.name}
                    </h4>
                    <p className="text-xs text-slate-500">
                      Dung lượng: {formatBytes(selectedFile.size)} • Sẵn sàng điền thông tin
                    </p>
                  </div>

                  <div className="flex items-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={onProceedToStepTwo}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#5B8267] hover:bg-[#4a6b54] text-white text-xs font-bold shadow-md transition-all active:scale-95 cursor-pointer"
                    >
                      <span>Tiếp tục điền thông tin</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={onSelectFileInput}
                      className="px-4 py-2.5 rounded-full border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition-all cursor-pointer"
                    >
                      Chọn video khác
                    </button>
                  </div>
                </div>
              ) : (
                /* Trạng thái ban đầu: Kéo thả và nút Chọn tệp */
                <div className="flex flex-col items-center justify-center space-y-4">
                  <div className="w-20 h-20 rounded-full bg-white flex items-center justify-center text-slate-600 shadow-sm border border-slate-100 group-hover:scale-105 transition-transform">
                    <Upload className="w-8 h-8 stroke-[2.2] text-slate-700" />
                  </div>

                  <div className="space-y-1">
                    <h3 className="text-base sm:text-lg font-extrabold text-slate-900">
                      Kéo và thả video vào đây
                    </h3>
                    <p className="text-xs text-slate-500">
                      Tệp vẫn nằm trên thiết bị cho đến khi bạn tải lên.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={onSelectFileInput}
                    className="px-6 py-2.5 rounded-full bg-[#1e232a] hover:bg-[#2c323c] text-white text-xs sm:text-sm font-bold shadow-md transition-all active:scale-95 cursor-pointer"
                  >
                    Chọn tệp
                  </button>

                  <div className="text-[11px] text-slate-400">
                    Hỗ trợ các định dạng: MP4, MKV, MOV, WEBM (Tối đa 2GB)
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer ghi chú điều khoản */}
        <div className="mt-4 pt-3 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between text-[11px] text-slate-400 gap-1.5">
          <p>
            Khi tải video lên, bạn xác nhận rằng nội dung tuân thủ{" "}
            <span className="text-sky-600 hover:underline cursor-pointer">
              Điều khoản dịch vụ
            </span>{" "}
            và{" "}
            <span className="text-sky-600 hover:underline cursor-pointer">
              Nguyên tắc cộng đồng
            </span>
            .
          </p>
          <span>
            {selectedFile ? `Đã chọn: ${selectedFile.name}` : "Chưa có tệp được chọn"}
          </span>
        </div>
      </div>
    </div>
  );
}
