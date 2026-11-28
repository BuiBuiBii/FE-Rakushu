"use client";

import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import {
  X,
  HelpCircle,
  Upload,
  CheckCircle2,
  AlertCircle,
  Loader2,
  RotateCcw,
} from "lucide-react";
import { LogoIcon } from "@/components/ui/logo";
import { storageApi } from "@/api";
import { showTopToast } from "@/lib/toast-helper";

interface ImportVideoModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit?: (data: {
    type: "upload" | "url";
    value: string;
    file?: File;
    files?: File[];
    key?: string;
    keys?: string[];
  }) => void;
}

function formatBytes(bytes: number, decimals = 1): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}

export function ImportVideoModal({
  isOpen,
  onClose,
  onSubmit,
}: ImportVideoModalProps) {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);

  // Selected file & Upload state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [uploadedBytes, setUploadedBytes] = useState<number>(0);
  const [totalBytes, setTotalBytes] = useState<number>(0);
  const [statusText, setStatusText] = useState<string>("");
  const [isCompleted, setIsCompleted] = useState<boolean>(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Drag and drop state
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    setMounted(true);
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  // Reset state when modal opens
  useEffect(() => {
    if (isOpen) {
      setSelectedFile(null);
      setIsUploading(false);
      setUploadProgress(0);
      setUploadedBytes(0);
      setTotalBytes(0);
      setStatusText("");
      setIsCompleted(false);
      setUploadError(null);
    }
  }, [isOpen]);

  if (!isOpen || !mounted) return null;

  // Thực hiện tải file lên S3 (dùng Smart Upload: tự động Multipart cho file lớn)
  const uploadVideoFile = async (file: File) => {
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setSelectedFile(file);
    setIsUploading(true);
    setIsCompleted(false);
    setUploadError(null);
    setUploadProgress(0);
    setUploadedBytes(0);
    setTotalBytes(file.size);
    setStatusText("Đang khởi tạo phiên tải lên...");

    try {
      const result = await storageApi.smartUploadFile(file, {
        concurrency: 4,
        signal: controller.signal,
        onProgress: (percent, uploaded, total) => {
          setUploadProgress(percent);
          setUploadedBytes(uploaded);
          setTotalBytes(total);
          setStatusText(
            percent === 100
              ? "Đang hoàn tất ghép file trên máy chủ..."
              : `Đang tải lên (${percent}%)...`
          );
        },
      });

      setIsCompleted(true);
      setStatusText("Tải lên hoàn thành!");

      // Lưu thông tin video vào sessionStorage để trang riêng /upload sử dụng
      if (typeof window !== "undefined") {
        sessionStorage.setItem(
          "rakushu_uploaded_video",
          JSON.stringify({
            key: result.key,
            name: file.name,
            size: file.size,
            type: file.type || "video/mp4",
          })
        );
      }

      onSubmit?.({
        type: "upload",
        value: file.name,
        file: file,
        files: [file],
        key: result.key,
        keys: [result.key],
      });

      // Sau khi tải video thành công và hiện hoàn thành, đóng popup và chuyển sang trang riêng để điền thông tin
      setTimeout(() => {
        setIsUploading(false);
        onClose();
        router.push(
          `/upload?key=${encodeURIComponent(result.key)}&name=${encodeURIComponent(file.name)}&size=${file.size}`
        );
      }, 900);
    } catch (err: any) {
      if (err?.name === "AbortError" || controller.signal.aborted) {
        setUploadError("Bạn đã hủy phiên tải lên video.");
      } else {
        console.error("Lỗi khi tải video lên S3:", err);
        setUploadError(
          err?.response?.data?.message ||
            err?.message ||
            "Tải video thất bại. Vui lòng thử lại!"
        );
      }
      setIsUploading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      uploadVideoFile(file);
    }
    if (e.target) e.target.value = "";
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isUploading) setIsDragging(true);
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
    if (isUploading) return;

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      if (file.type.startsWith("video/") || /\.(mp4|mkv|mov|webm|avi)$/i.test(file.name)) {
        uploadVideoFile(file);
      } else {
        showTopToast("Vui lòng chọn định dạng video hợp lệ (MP4, MKV, MOV, WEBM).", "error");
      }
    }
  };

  const handleCancelUpload = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    setIsUploading(false);
    setIsCompleted(false);
    setSelectedFile(null);
    setUploadProgress(0);
    setStatusText("");
  };

  const handleRetryUpload = () => {
    if (selectedFile) {
      uploadVideoFile(selectedFile);
    }
  };

  const modalContent = (
    <div className="fixed inset-0 z-[9999] w-screen h-screen bg-black/50 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-fadeIn">
      <div className="relative w-full max-w-4xl bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden flex flex-col text-slate-900 transition-all">
        {/* Input file ẩn */}
        <input
          ref={fileInputRef}
          type="file"
          accept="video/*"
          className="hidden"
          onChange={handleFileChange}
        />

        {/* 1. Modal Header: Logo Rakushu + Tiêu đề + Trợ giúp & Đóng */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 shrink-0">
          <div className="flex items-center gap-3">
            {/* Logo Rakushu */}
            <div className="w-7 h-7 shrink-0">
              <LogoIcon className="w-full h-full" />
            </div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
              Tải video lên
            </h2>
          </div>

          <div className="flex items-center gap-2 text-slate-400">
            <button
              type="button"
              className="p-1.5 rounded-full hover:bg-slate-100 hover:text-slate-700 transition-colors cursor-pointer"
              title="Trợ giúp"
            >
              <HelpCircle className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={onClose}
              disabled={isUploading}
              aria-label="Đóng"
              className="p-1.5 rounded-full hover:bg-slate-100 hover:text-slate-700 transition-colors cursor-pointer disabled:opacity-40"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 2. Modal Body */}
        <div className="p-6 sm:p-10">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
            {/* Cột trái: Hướng dẫn các bước */}
            <div className="md:col-span-5 space-y-5">
              <div>
                <span className="text-xs font-bold text-sky-600 uppercase tracking-widest block mb-2">
                  Bắt đầu sáng tạo
                </span>
                <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight leading-tight mb-2.5">
                  Chia sẻ video của bạn
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
                  Thêm tệp video để bắt đầu. Bạn có thể bổ sung thông tin và chọn người xem ở bước tiếp theo.
                </p>
              </div>

              <div className="space-y-4 pt-1">
                {/* Step 01 */}
                <div className="flex items-start gap-3">
                  <div className="w-7 h-7 rounded-full border border-sky-500 text-sky-600 bg-sky-50 font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    01
                  </div>
                  <div>
                    <strong className="text-sm font-bold text-slate-900 block">
                      Chọn video
                    </strong>
                    <span className="text-xs text-slate-500 block mt-0.5">
                      Tải một tệp từ thiết bị của bạn.
                    </span>
                  </div>
                </div>

                {/* Step 02 */}
                <div className="flex items-start gap-3">
                  <div className="w-7 h-7 rounded-full border border-slate-300 text-slate-400 bg-slate-50 font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    02
                  </div>
                  <div>
                    <strong className="text-sm font-bold text-slate-700 block">
                      Thêm chi tiết
                    </strong>
                    <span className="text-xs text-slate-400 block mt-0.5">
                      Đặt tiêu đề và mô tả dễ tìm.
                    </span>
                  </div>
                </div>

                {/* Step 03 */}
                <div className="flex items-start gap-3">
                  <div className="w-7 h-7 rounded-full border border-slate-300 text-slate-400 bg-slate-50 font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    03
                  </div>
                  <div>
                    <strong className="text-sm font-bold text-slate-700 block">
                      Chọn người xem
                    </strong>
                    <span className="text-xs text-slate-400 block mt-0.5">
                      Video mới bắt đầu ở chế độ riêng tư.
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Cột phải: Khu vực Kéo thả & Chọn tệp (Dropzone) */}
            <div className="md:col-span-7">
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`relative border-2 border-dashed rounded-2xl p-8 sm:p-12 flex flex-col items-center justify-center text-center transition-all ${
                  isDragging
                    ? "border-sky-500 bg-sky-50/70 scale-[1.01]"
                    : "border-slate-300 hover:border-slate-400 bg-slate-50/80 hover:bg-slate-50"
                }`}
              >
                {isUploading ? (
                  /* Trạng thái đang tải lên */
                  <div className="w-full max-w-sm space-y-4 py-4 animate-fadeIn">
                    <div className="w-20 h-20 rounded-full bg-slate-100 flex items-center justify-center text-sky-500 mx-auto shadow-inner relative">
                      {isCompleted ? (
                        <CheckCircle2 className="w-10 h-10 text-emerald-500 animate-in zoom-in-75 duration-200" />
                      ) : (
                        <Loader2 className="w-9 h-9 animate-spin text-sky-500" />
                      )}
                    </div>

                    <div className="space-y-1">
                      <h4 className="text-sm sm:text-base font-bold text-slate-900 truncate px-2">
                        {selectedFile?.name}
                      </h4>
                      <p className="text-xs text-slate-500">
                        {formatBytes(uploadedBytes)} / {formatBytes(totalBytes)} ({uploadProgress}%)
                      </p>
                    </div>

                    {/* Thanh Progress Bar */}
                    <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 rounded-full ${
                          isCompleted ? "bg-emerald-500" : "bg-gradient-to-r from-sky-500 to-[#5B8267]"
                        }`}
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
                      <span className="font-medium text-emerald-600">{statusText}</span>
                      <button
                        type="button"
                        onClick={handleCancelUpload}
                        className="text-xs text-rose-500 hover:underline cursor-pointer"
                      >
                        Hủy tải lên
                      </button>
                    </div>
                  </div>
                ) : uploadError ? (
                  /* Trạng thái lỗi tải lên */
                  <div className="w-full max-w-sm space-y-3 py-4 animate-fadeIn">
                    <div className="w-16 h-16 rounded-full bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-500 mx-auto">
                      <AlertCircle className="w-8 h-8" />
                    </div>
                    <h4 className="text-sm font-bold text-slate-900">Tải lên thất bại</h4>
                    <p className="text-xs text-rose-600 px-2">{uploadError}</p>
                    <div className="flex items-center justify-center gap-3 pt-2">
                      <button
                        type="button"
                        onClick={handleRetryUpload}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-sky-500 hover:bg-sky-600 text-white text-xs font-bold transition-all cursor-pointer shadow-md"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Thử lại</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setUploadError(null);
                          setSelectedFile(null);
                        }}
                        className="px-4 py-2 rounded-full bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 transition-all cursor-pointer"
                      >
                        Chọn tệp khác
                      </button>
                    </div>
                  </div>
                ) : (
                  /* Trạng thái ban đầu: Kéo thả và Chọn tệp */
                  <>
                    <div className="w-24 h-24 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 mb-6 shadow-xs">
                      <Upload className="w-9 h-9 text-slate-600" strokeWidth={2.2} />
                    </div>

                    <h4 className="text-base sm:text-lg font-bold text-slate-900 mb-1.5">
                      Kéo và thả video vào đây
                    </h4>
                    <p className="text-xs text-slate-500 mb-6 max-w-xs">
                      Tệp vẫn nằm trên thiết bị cho đến khi bạn tải lên.
                    </p>

                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-6 py-2.5 rounded-full bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs sm:text-sm transition-all active:scale-95 cursor-pointer shadow-md"
                    >
                      Chọn tệp
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* 3. Modal Footer: Điều khoản dịch vụ & Trạng thái */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-6 sm:px-8 py-3.5 border-t border-slate-200 text-[11px] text-slate-500 bg-slate-50/60">
          <div>
            Khi tải video lên, bạn xác nhận rằng nội dung tuân thủ{" "}
            <a href="#" className="text-sky-600 hover:underline font-medium">
              Điều khoản dịch vụ
            </a>{" "}
            và{" "}
            <a href="#" className="text-sky-600 hover:underline font-medium">
              Nguyên tắc cộng đồng
            </a>
            .
          </div>

          <div className="text-slate-500 font-mono shrink-0">
            {selectedFile ? selectedFile.name : "Chưa có tệp được chọn"}
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
