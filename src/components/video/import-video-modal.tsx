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
        alert("Vui lòng chọn định dạng video hợp lệ (MP4, MKV, MOV, WEBM).");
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
    <div className="fixed inset-0 z-[9999] w-screen h-screen bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-fadeIn">
      <div className="relative w-full max-w-4xl bg-[#1f1f1f] border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col text-white transition-all">
        {/* Input file ẩn */}
        <input
          ref={fileInputRef}
          type="file"
          accept="video/*"
          className="hidden"
          onChange={handleFileChange}
        />

        {/* 1. Modal Header: Logo Rakushu + Tiêu đề + Trợ giúp & Đóng */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800 shrink-0">
          <div className="flex items-center gap-3">
            {/* Thay logo YouTube sang Logo của Rakushu */}
            <div className="w-7 h-7 shrink-0">
              <LogoIcon className="w-full h-full" />
            </div>
            <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
              Tải video lên
            </h2>
          </div>

          <div className="flex items-center gap-2 text-zinc-400">
            <button
              type="button"
              className="p-1.5 rounded-full hover:bg-zinc-800 hover:text-white transition-colors cursor-pointer"
              title="Trợ giúp"
            >
              <HelpCircle className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={onClose}
              disabled={isUploading}
              aria-label="Đóng"
              className="p-1.5 rounded-full hover:bg-zinc-800 hover:text-white transition-colors cursor-pointer disabled:opacity-40"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 2. Modal Body: Giao diện chuẩn YouTube Studio (không điền thông tin lên) */}
        <div className="p-6 sm:p-10">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
            {/* Cột trái: Hướng dẫn các bước */}
            <div className="md:col-span-5 space-y-5">
              <div>
                <span className="text-xs font-bold text-sky-400 uppercase tracking-widest block mb-2">
                  Bắt đầu sáng tạo
                </span>
                <h3 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight leading-tight mb-2.5">
                  Chia sẻ video của bạn
                </h3>
                <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                  Thêm tệp video để bắt đầu. Bạn có thể bổ sung thông tin và chọn người xem ở bước tiếp theo.
                </p>
              </div>

              <div className="space-y-4 pt-1">
                {/* Step 01 */}
                <div className="flex items-start gap-3">
                  <div className="w-7 h-7 rounded-full border border-sky-400 text-sky-400 font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    01
                  </div>
                  <div>
                    <strong className="text-sm font-bold text-white block">
                      Chọn video
                    </strong>
                    <span className="text-xs text-zinc-400 block mt-0.5">
                      Tải một tệp từ thiết bị của bạn.
                    </span>
                  </div>
                </div>

                {/* Step 02 */}
                <div className="flex items-start gap-3">
                  <div className="w-7 h-7 rounded-full border border-zinc-700 text-zinc-400 font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    02
                  </div>
                  <div>
                    <strong className="text-sm font-bold text-zinc-300 block">
                      Thêm chi tiết
                    </strong>
                    <span className="text-xs text-zinc-500 block mt-0.5">
                      Đặt tiêu đề và mô tả dễ tìm.
                    </span>
                  </div>
                </div>

                {/* Step 03 */}
                <div className="flex items-start gap-3">
                  <div className="w-7 h-7 rounded-full border border-zinc-700 text-zinc-400 font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    03
                  </div>
                  <div>
                    <strong className="text-sm font-bold text-zinc-300 block">
                      Chọn người xem
                    </strong>
                    <span className="text-xs text-zinc-500 block mt-0.5">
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
                    ? "border-sky-500 bg-sky-500/10 scale-[1.01]"
                    : "border-zinc-700/80 hover:border-zinc-600 bg-[#161616]/70"
                }`}
              >
                {isUploading ? (
                  /* Trạng thái đang tải lên */
                  <div className="w-full max-w-sm space-y-4 py-4 animate-fadeIn">
                    <div className="w-20 h-20 rounded-full bg-zinc-800/90 flex items-center justify-center text-sky-400 mx-auto shadow-inner relative">
                      {isCompleted ? (
                        <CheckCircle2 className="w-10 h-10 text-emerald-400 animate-in zoom-in-75 duration-200" />
                      ) : (
                        <Loader2 className="w-9 h-9 animate-spin text-sky-400" />
                      )}
                    </div>

                    <div className="space-y-1">
                      <h4 className="text-sm sm:text-base font-bold text-white truncate px-2">
                        {selectedFile?.name}
                      </h4>
                      <p className="text-xs text-zinc-400">
                        {formatBytes(uploadedBytes)} / {formatBytes(totalBytes)} ({uploadProgress}%)
                      </p>
                    </div>

                    {/* Thanh Progress Bar */}
                    <div className="w-full h-2 rounded-full bg-zinc-800 overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 rounded-full ${
                          isCompleted ? "bg-emerald-500" : "bg-gradient-to-r from-sky-500 to-[#5B8267]"
                        }`}
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-xs text-zinc-400 pt-1">
                      <span className="font-medium text-emerald-400">{statusText}</span>
                      <button
                        type="button"
                        onClick={handleCancelUpload}
                        className="text-xs text-rose-400 hover:underline cursor-pointer"
                      >
                        Hủy tải lên
                      </button>
                    </div>
                  </div>
                ) : uploadError ? (
                  /* Trạng thái lỗi tải lên */
                  <div className="w-full max-w-sm space-y-3 py-4 animate-fadeIn">
                    <div className="w-16 h-16 rounded-full bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400 mx-auto">
                      <AlertCircle className="w-8 h-8" />
                    </div>
                    <h4 className="text-sm font-bold text-white">Tải lên thất bại</h4>
                    <p className="text-xs text-rose-400 px-2">{uploadError}</p>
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
                        className="px-4 py-2 rounded-full bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-zinc-300 transition-all cursor-pointer"
                      >
                        Chọn tệp khác
                      </button>
                    </div>
                  </div>
                ) : (
                  /* Trạng thái ban đầu: Kéo thả và Chọn tệp */
                  <>
                    <div className="w-24 h-24 rounded-full bg-zinc-800/80 flex items-center justify-center text-zinc-300 mb-6 shadow-inner">
                      <Upload className="w-9 h-9 text-zinc-300" strokeWidth={2.2} />
                    </div>

                    <h4 className="text-base sm:text-lg font-bold text-white mb-1.5">
                      Kéo và thả video vào đây
                    </h4>
                    <p className="text-xs text-zinc-400 mb-6 max-w-xs">
                      Tệp vẫn nằm trên thiết bị cho đến khi bạn tải lên.
                    </p>

                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-6 py-2.5 rounded-full bg-white text-zinc-950 font-bold text-xs sm:text-sm hover:bg-zinc-200 transition-all active:scale-95 cursor-pointer shadow-md"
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
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-6 sm:px-8 py-3.5 border-t border-zinc-800/80 text-[11px] text-zinc-500 bg-[#1a1a1a]/40">
          <div>
            Khi tải video lên, bạn xác nhận rằng nội dung tuân thủ{" "}
            <a href="#" className="text-sky-400 hover:underline">
              Điều khoản dịch vụ
            </a>{" "}
            và{" "}
            <a href="#" className="text-sky-400 hover:underline">
              Nguyên tắc cộng đồng
            </a>
            .
          </div>

          <div className="text-zinc-400 font-mono shrink-0">
            {selectedFile ? selectedFile.name : "Chưa có tệp được chọn"}
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
