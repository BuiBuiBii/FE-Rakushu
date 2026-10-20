"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Upload,
  CheckCircle2,
  AlertCircle,
  Loader2,
  FileVideo,
  Sparkles,
  Image as ImageIcon,
  Clock,
  ShieldCheck,
  ChevronRight,
  Send,
  Link2,
  FolderKanban,
  X,
  Play,
  Pause,
  Camera,
  RotateCcw,
  Sliders,
  Tag,
  Check,
  Volume2,
  VolumeX,
  Layers,
  Copy,
  ExternalLink,
} from "lucide-react";
import {
  storageApi,
  videoApi,
  contentCategoryApi,
  seriesApi,
  profileApi,
} from "@/api";
import { ContentCategoryResponse } from "@/types/content-category";
import { SeriesResponse } from "@/types/series";
import {
  CreateVideoRequest,
  toVideoSlug,
  validateCreateVideo,
} from "@/types/video-api";
import { cleanInputSlug } from "@/lib/slug";
import { getApiErrorMessage } from "@/lib/api-error";
import { cn } from "@/lib/utils";


// ─── Tiện ích định dạng byte & thời gian ─────────────────────────────────────

function formatBytes(bytes: number, decimals = 1): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}

function formatToTimeSpan(dur: string): string {
  const clean = (dur || "").trim();
  if (!clean) return "00:00:00";
  const parts = clean.split(":").map((p) => parseInt(p, 10) || 0);
  if (parts.length === 1) {
    const s = parts[0];
    const hours = Math.floor(s / 3600);
    const mins = Math.floor((s % 3600) / 60);
    const secs = s % 60;
    return `${hours.toString().padStart(2, "0")}:${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  }
  if (parts.length === 2) {
    const [m, s] = parts;
    const hours = Math.floor(m / 60);
    const mins = m % 60;
    return `${hours.toString().padStart(2, "0")}:${mins.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  }
  if (parts.length >= 3) {
    const [h, m, s] = parts;
    return `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  }
  return "00:00:00";
}

function formatSecondsToDuration(seconds: number): string {
  if (isNaN(seconds) || seconds <= 0) return "00:00:00";
  const totalSecs = Math.floor(seconds);
  const hrs = Math.floor(totalSecs / 3600);
  const mins = Math.floor((totalSecs % 3600) / 60);
  const secs = totalSecs % 60;
  return `${hrs.toString().padStart(2, "0")}:${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
}

export default function CuratorUploadVideoPage() {
  const router = useRouter();

  // Wizard active step:
  // 1: Chọn video (tệp hoặc link)
  // 2: Điền thông tin chi tiết
  // 3: Xác nhận & Đăng tải (chỉ khi bấm xác nhận ở bước này, S3 presign và multipart mới chạy)
  const [activeStep, setActiveStep] = useState<1 | 2 | 3>(1);

  // Nguồn video: "upload" (tệp cục bộ) hoặc "external" (link ngoài)
  const [sourceMode, setSourceMode] = useState<"upload" | "external">("upload");

  // Form states
  const [title, setTitle] = useState("");
  const [videoSlug, setVideoSlug] = useState("");
  const [userSlug, setUserSlug] = useState("curator");
  const [isSlugManual, setIsSlugManual] = useState(false);
  const [description, setDescription] = useState("");
  const [duration, setDuration] = useState("00:00:00");
  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const [selectedSeriesId, setSelectedSeriesId] = useState("");
  const [sortOrder, setSortOrder] = useState<number>(0);
  const [sourceType, setSourceType] = useState<string>("Curated");
  const [sourceUrl, setSourceUrl] = useState("");
  const [enableAiSubtitles, setEnableAiSubtitles] = useState(true);

  // Categories & Series
  const [categories, setCategories] = useState<ContentCategoryResponse[]>([]);
  const [seriesList, setSeriesList] = useState<SeriesResponse[]>([]);
  const [isLoadingMetadata, setIsLoadingMetadata] = useState(true);

  // File States (Chỉ lưu ở bộ nhớ máy khách client, CHƯA UPLOAD LÊN S3 ở bước 1 & 2)
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | null>(null);
  const [videoStorageKey, setVideoStorageKey] = useState<string | null>(null);

  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [thumbnailPreviewUrl, setThumbnailPreviewUrl] = useState<string | null>(null);
  const [thumbnailStorageKey, setThumbnailStorageKey] = useState<string | null>(null);

  // Drag & drop state
  const [isDragging, setIsDragging] = useState(false);

  // Upload Progress & State (CHỈ KÍCH HOẠT KHI XÁC NHẬN Ở BƯỚC 3)
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusText, setStatusText] = useState("");
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadedBytes, setUploadedBytes] = useState(0);
  const [totalBytes, setTotalBytes] = useState(0);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Video Preview Player Controls
  const videoPlayerRef = useRef<HTMLVideoElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const thumbnailInputRef = useRef<HTMLInputElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const [isPlayingPreview, setIsPlayingPreview] = useState(false);
  const [isMuted, setIsMuted] = useState(true);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // 1. Tải danh mục nội dung & Chuỗi bài học (Series)
  useEffect(() => {
    let isMounted = true;
    const fetchMetadata = async () => {
      setIsLoadingMetadata(true);
      try {
        const [catsRes, seriesRes] = await Promise.allSettled([
          contentCategoryApi.getAll(),
          seriesApi.getAll(),
        ]);

        if (isMounted) {
          if (catsRes.status === "fulfilled" && Array.isArray(catsRes.value)) {
            setCategories(catsRes.value);
            if (catsRes.value.length > 0) {
              setSelectedCategoryId(catsRes.value[0].id);
            }
          }
          if (seriesRes.status === "fulfilled" && Array.isArray(seriesRes.value)) {
            setSeriesList(seriesRes.value);
          }
        }
      } catch (err) {
        console.warn("Không thể tải metadata cho upload:", err);
      } finally {
        if (isMounted) setIsLoadingMetadata(false);
      }
    };

    fetchMetadata();
    return () => {
      isMounted = false;
    };
  }, []);

  // 2. Lấy thông tin tài khoản Curator để thiết lập userSlug cố định
  useEffect(() => {
    let isMounted = true;
    const fetchCuratorProfile = async () => {
      try {
        const res = await profileApi.getProfile<any>();
        if (!isMounted || !res) return;
        const name = res.fullName || res.name || (res.email ? res.email.split("@")[0] : "");
        if (name) {
          setUserSlug(toVideoSlug(name));
        }
      } catch (err) {
        console.warn("Không thể tải thông tin profile curator cho slug:", err);
      }
    };
    fetchCuratorProfile();
    return () => {
      isMounted = false;
    };
  }, []);

  // 3. Tự động sinh videoSlug theo tiêu đề khi chưa chỉnh sửa thủ công
  useEffect(() => {
    if (!isSlugManual && title) {
      setVideoSlug(toVideoSlug(title));
    }
  }, [title, isSlugManual]);

  // 3. Tự động tạo và duy trì Object URL từ videoFile (chỉ tạo lại khi videoFile thay đổi hoặc unmount trang)
  useEffect(() => {
    if (videoFile) {
      const url = URL.createObjectURL(videoFile);
      setVideoPreviewUrl(url);
      return () => {
        URL.revokeObjectURL(url);
      };
    } else {
      setVideoPreviewUrl(null);
    }
  }, [videoFile]);

  // 4. Tự động tạo và duy trì Object URL từ thumbnailFile
  useEffect(() => {
    if (thumbnailFile) {
      const url = URL.createObjectURL(thumbnailFile);
      setThumbnailPreviewUrl(url);
      return () => {
        URL.revokeObjectURL(url);
      };
    } else {
      setThumbnailPreviewUrl(null);
    }
  }, [thumbnailFile]);

  // 5. Hủy AbortController khi unmount trang
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  // 6. Xử lý khi chọn File Video (Client Only - Chưa upload)
  const handleSelectVideoFile = (file: File) => {
    if (!file) return;

    const isVideo =
      file.type.startsWith("video/") ||
      /\.(mp4|mkv|mov|webm|avi|flv|wmv|m4v|3gp|ts)$/i.test(file.name);

    if (!isVideo) {
      alert("Vui lòng chọn tệp tin đúng định dạng video (MP4, MKV, WebM, MOV...).");
      return;
    }

    setVideoFile(file);
    setVideoStorageKey(null);
    setUploadProgress(0);

    // Gợi ý tiêu đề từ tên file nếu chưa có
    if (!title.trim()) {
      const cleanName = file.name.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " ");
      setTitle(cleanName);
    }
  };

  // 7. Drag & Drop events
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleSelectVideoFile(file);
  };

  // 8. Đọc thời lượng từ video element preview
  const handleVideoLoadedMetadata = () => {
    if (videoPlayerRef.current) {
      const durSec = videoPlayerRef.current.duration;
      if (!isNaN(durSec) && durSec > 0) {
        setDuration(formatSecondsToDuration(durSec));
      }
    }
  };

  // 9. Chụp khung hình video làm thumbnail (Client Only - Chưa upload S3)
  const handleCaptureVideoThumbnail = () => {
    if (!videoPlayerRef.current) return;
    try {
      const video = videoPlayerRef.current;
      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 360;

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      canvas.toBlob(
        (blob) => {
          if (!blob) return;
          const thumbFile = new File(
            [blob],
            `thumb_${Date.now()}.jpg`,
            { type: "image/jpeg" }
          );

          setThumbnailFile(thumbFile);
          setThumbnailStorageKey(null);
          showToast("📸 Đã chụp khung hình làm ảnh bìa xem trước!");
        },
        "image/jpeg",
        0.92
      );
    } catch (err) {
      console.error("Lỗi khi chụp thumbnail từ video:", err);
    }
  };

  // 10. Chọn ảnh bìa từ máy tính (Client Only - Chưa upload S3)
  const handleSelectThumbnailFile = (file: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      alert("Vui lòng chọn tệp ảnh hợp lệ (JPG, PNG, WebP).");
      return;
    }

    setThumbnailFile(file);
    setThumbnailStorageKey(null);
    showToast("🖼️ Đã chọn ảnh bìa!");
  };

  // 9. Hủy phiên tải lên
  const handleCancelUpload = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
      setIsSubmitting(false);
      setStatusText("Đã hủy tải lên.");
      showToast("Bạn đã hủy quá trình tải lên video.");
    }
  };

  // =========================================================================
  // KIỂM TRA TÍNH HỢP LỆ CỦA DỮ LIỆU TRƯỚC KHI CHUYỂN BƯỚC HOẶC UPLOAD S3
  // =========================================================================
  const validateCuratorForm = (): { isValid: boolean; firstError: string } => {
    if (sourceMode === "upload" && !videoFile && !videoStorageKey) {
      return { isValid: false, firstError: "Chưa có tệp video. Vui lòng quay lại bước 1 để chọn tệp." };
    }

    if (sourceMode === "external" && !sourceUrl.trim()) {
      return { isValid: false, firstError: "Vui lòng nhập đường dẫn URL cho video ngoài." };
    }

    if (!title || !title.trim()) {
      return { isValid: false, firstError: "Tiêu đề video không được để trống." };
    } else if (title.trim().length < 2) {
      return { isValid: false, firstError: "Tiêu đề video phải có ít nhất 2 ký tự." };
    }

    const currentVideoSlug = (videoSlug.trim() || toVideoSlug(title)).toLowerCase();
    if (!currentVideoSlug) {
      return { isValid: false, firstError: "Đường dẫn slug (URL identifier) không được để trống." };
    } else if (!/^[a-z0-9-]+$/.test(currentVideoSlug)) {
      return { isValid: false, firstError: "Slug chỉ được chứa chữ thường không dấu (a-z), chữ số (0-9) và dấu gạch nối (-)." };
    }

    if (sourceMode === "external" && sourceUrl.trim()) {
      try {
        new URL(sourceUrl.trim());
      } catch {
        return { isValid: false, firstError: "Đường dẫn URL liên kết ngoài không đúng định dạng." };
      }
    }

    const sortNum = Number(sortOrder);
    if (isNaN(sortNum) || sortNum <= 0 || !Number.isInteger(sortNum)) {
      return { isValid: false, firstError: "Thứ tự sắp xếp (Sort Order) phải là số nguyên lớn hơn 0 (bắt đầu từ số 1 trở lên). Không được để số 0." };
    }

    return { isValid: true, firstError: "" };
  };

  const handleProceedToStep3 = () => {
    const check = validateCuratorForm();
    if (!check.isValid) {
      alert(`⚠️ Vui lòng hoàn thành thông tin trước khi tiếp tục:\n\n• ${check.firstError}`);
      showToast(`⚠️ ${check.firstError}`);
      return;
    }
    setActiveStep(3);
  };

  // =========================================================================
  // SUBMIT CHÍNH THỨC: CHỈ KHI BẤM NÚT XÁC NHẬN TẠI BƯỚC 3,
  // PRESIGNED URL VÀ MULTIPART UPLOAD MỚI THỰC SỰ CHẠY!
  // =========================================================================
  const handleConfirmAndUpload = async () => {
    const check = validateCuratorForm();
    if (!check.isValid) {
      setSubmitError(check.firstError);
      alert(`⚠️ Không thể tải lên! Vui lòng kiểm tra lại thông tin:\n\n• ${check.firstError}`);
      setActiveStep(2);
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);
    setStatusText("Bắt đầu xử lý tải tệp...");

    let finalVideoKey = videoStorageKey || "";
    let finalThumbnailKey = thumbnailStorageKey || "";

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      // BƯỚC 3A: Tải ảnh bìa (thumbnail) lên S3 qua Presigned URL nếu có
      if (thumbnailFile && !finalThumbnailKey) {
        setStatusText("Đang tải ảnh bìa lên kho lưu trữ S3...");
        const thumbResult = await storageApi.uploadFile(thumbnailFile);
        finalThumbnailKey = thumbResult.key;
        setThumbnailStorageKey(thumbResult.key);
      }

      // BƯỚC 3B: Tải video lớn lên S3 qua luồng Multipart Upload nếu chọn file
      if (sourceMode === "upload" && videoFile && !finalVideoKey) {
        setStatusText("Khởi tạo phiên tải video lớn lên S3 (Multipart)...");
        setTotalBytes(videoFile.size);

        const videoResult = await storageApi.uploadLargeFileMultipart(videoFile, {
          concurrency: 3,
          signal: controller.signal,
          onProgress: (percent, currentBytes, total) => {
            setUploadProgress(percent);
            setUploadedBytes(currentBytes);
            setTotalBytes(total);
            setStatusText(`Đang tải video lên S3 (${percent}%)...`);
          },
        });

        finalVideoKey = videoResult.key;
        setVideoStorageKey(videoResult.key);
      }

      // BƯỚC 3C: Chuẩn hóa payload và gọi POST /api/videos
      setStatusText("Đang tạo video học liệu tuyển chọn trong hệ thống...");

      const currentUserSlug = (userSlug || "curator").toLowerCase();
      const currentVideoSlug = (videoSlug.trim() || toVideoSlug(title)).toLowerCase();
      const cleanSlug = `${currentUserSlug}/${currentVideoSlug}`;

      const payload: CreateVideoRequest = {
        title: title.trim(),
        slug: cleanSlug,
        description: description.trim() || undefined,
        duration: formatToTimeSpan(duration),
        contentCategoryId: selectedCategoryId || undefined,
        seriesId: selectedSeriesId || undefined,
        sortOrder: Number(sortOrder) || 0,
        sourceType: sourceType || "Curated",
        sourceUrl: sourceMode === "external" ? sourceUrl.trim() : undefined,
        storageKeyOfVideo: sourceMode === "upload" ? finalVideoKey : undefined,
        storageKeyOfThumbnail: finalThumbnailKey || undefined,
      };

      const createdVideo = await videoApi.createVideo(payload);

      setStatusText("Hoàn tất!");
      showToast(`🎉 Tạo thành công video tuyển chọn: 「${createdVideo?.title || title}」`);

      // Điều hướng về danh sách quản lý video sau 1.2s
      setTimeout(() => {
        router.push("/curator/videos");
      }, 1200);
    } catch (err: any) {
      if (err?.name === "AbortError" || controller.signal.aborted) {
        setSubmitError("Bạn đã hủy tiến trình tải lên video.");
        setStatusText("Đã hủy tải lên.");
      } else {
        console.error("Lỗi khi tải hoặc tạo video tuyển chọn:", err);
        const detailedErrorMsg = getApiErrorMessage(
          err,
          "Đăng tải video tuyển chọn thất bại. Vui lòng kiểm tra lại thông số!"
        );
        setSubmitError(detailedErrorMsg);
      }
    } finally {
      setIsSubmitting(false);
      abortControllerRef.current = null;
    }
  };

  return (
    <div className="w-full flex flex-col text-slate-800 dark:text-slate-100 min-h-[calc(100vh-5rem)]">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-60 bg-slate-900 dark:bg-slate-800 text-white px-4 py-2.5 rounded-xl shadow-2xl text-xs font-bold flex items-center gap-2 animate-in fade-in slide-in-from-bottom-2 duration-200 border border-slate-700">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ── 1. Top Bar / Breadcrumb & Header ── */}
      <div className="border-b border-slate-200 dark:border-slate-800 pb-4 mb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/curator/videos"
            className="p-1.5 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors shrink-0"
            title="Quay lại danh sách video"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>

          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight truncate">
                {activeStep === 1
                  ? "Tải video lên (Curator)"
                  : title || (videoFile?.name ?? "Đăng tải video tuyển chọn")}
              </h1>
              <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full font-medium bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] border border-[#5B8267]/30">
                <ShieldCheck className="w-3 h-3" />
                Curated Content
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {activeStep === 1
                ? "Bước 1: Chọn video nguồn từ thiết bị hoặc liên kết ngoài"
                : activeStep === 2
                ? "Bước 2: Cấu hình siêu dữ liệu, phân loại thể loại và ảnh bìa"
                : "Bước 3: Xem lại và xác nhận tải lên máy chủ"}
            </p>
          </div>
        </div>

        {/* Action Buttons Top Right */}
        <div className="flex items-center gap-2.5 shrink-0">
          {activeStep === 1 ? (
            videoFile && (
              <button
                type="button"
                onClick={() => setActiveStep(2)}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-[#5B8267] text-white text-xs font-bold hover:bg-[#4a6b54] transition-all shadow-xs active:scale-95 cursor-pointer"
              >
                <span>Tiếp tục</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            )
          ) : activeStep === 2 ? (
            <button
              type="button"
              onClick={handleProceedToStep3}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-[#5B8267] text-white text-xs font-bold hover:bg-[#4a6b54] transition-all shadow-xs active:scale-95 cursor-pointer"
            >
              <span>Tiếp theo</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleConfirmAndUpload}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#5B8267] text-white text-xs font-bold hover:bg-[#4a6b54] transition-all shadow-md active:scale-95 cursor-pointer disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>
                    {uploadProgress > 0 && uploadProgress < 100
                      ? `Đang tải (${uploadProgress}%)...`
                      : "Đang xử lý..."}
                  </span>
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" />
                  <span>Xác nhận &amp; Đăng tải</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* ── 2. Stepper Tabs (3 Bước) ── */}
      <div className="bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200 dark:border-slate-800 p-2 mb-6 shadow-xs shrink-0">
        <div className="w-full flex items-center gap-2 sm:gap-4 text-xs font-bold">
          {/* BƯỚC 1: CHỌN VIDEO */}
          <button
            type="button"
            onClick={() => setActiveStep(1)}
            className={cn(
              "flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-xl border-b-2 transition-all cursor-pointer text-center",
              activeStep === 1
                ? "border-[#5B8267] text-[#5B8267] dark:text-[#7ba989] bg-[#5B8267]/10 font-extrabold"
                : activeStep > 1
                ? "border-emerald-500/60 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                : "border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
            )}
          >
            <span
              className={cn(
                "w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-mono shrink-0",
                activeStep === 1
                  ? "bg-[#5B8267] text-white font-bold shadow-xs"
                  : activeStep > 1
                  ? "bg-emerald-500 text-white"
                  : "bg-slate-200 dark:bg-slate-700 text-slate-500"
              )}
            >
              {activeStep > 1 ? <Check className="w-3 h-3 stroke-[3]" /> : "1"}
            </span>
            <span className="truncate">1. Chọn video</span>
          </button>

          <ChevronRight className="w-4 h-4 text-slate-300 dark:text-slate-700 shrink-0 hidden sm:block" />

          {/* BƯỚC 2: ĐIỀN THÔNG TIN */}
          <button
            type="button"
            onClick={() => {
              if (!videoFile) {
                showToast("Vui lòng chọn tệp video trước.");
                return;
              }
              setActiveStep(2);
            }}
            className={cn(
              "flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-xl border-b-2 transition-all cursor-pointer text-center",
              activeStep === 2
                ? "border-[#5B8267] text-[#5B8267] dark:text-[#7ba989] bg-[#5B8267]/10 font-extrabold"
                : activeStep > 2
                ? "border-emerald-500/60 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                : "border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
            )}
          >
            <span
              className={cn(
                "w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-mono shrink-0",
                activeStep === 2
                  ? "bg-[#5B8267] text-white font-bold shadow-xs"
                  : activeStep > 2
                  ? "bg-emerald-500 text-white"
                  : "bg-slate-200 dark:bg-slate-700 text-slate-500"
              )}
            >
              {activeStep > 2 ? <Check className="w-3 h-3 stroke-[3]" /> : "2"}
            </span>
            <span className="truncate">2. Điền thông tin video</span>
          </button>

          <ChevronRight className="w-4 h-4 text-slate-300 dark:text-slate-700 shrink-0 hidden sm:block" />

          {/* BƯỚC 3: XÁC NHẬN & ĐĂNG TẢI */}
          <button
            type="button"
            onClick={() => {
              if (activeStep < 3) {
                handleProceedToStep3();
              } else {
                setActiveStep(3);
              }
            }}
            className={cn(
              "flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-xl border-b-2 transition-all cursor-pointer text-center",
              activeStep === 3
                ? "border-[#5B8267] text-[#5B8267] dark:text-[#7ba989] bg-[#5B8267]/10 font-extrabold"
                : "border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
            )}
          >
            <span
              className={cn(
                "w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-mono shrink-0",
                activeStep === 3
                  ? "bg-[#5B8267] text-white font-bold shadow-xs"
                  : "bg-slate-200 dark:bg-slate-700 text-slate-500"
              )}
            >
              3
            </span>
            <span className="truncate">3. Xác nhận &amp; Đăng tải video</span>
          </button>
        </div>
      </div>

      {/* ── 3. Main Step Content ── */}
      <div className="flex-1">
        {/* ================================================================= */}
        {/* BƯỚC 1: CHỌN VIDEO NGUỒN (CHƯA UPLOAD S3) */}
        {/* ================================================================= */}
        {activeStep === 1 && (
          <div className="max-w-5xl mx-auto my-auto animate-in fade-in duration-200">
            <input
              ref={fileInputRef}
              type="file"
              accept="video/*,.mp4,.mkv,.mov,.webm,.avi,.wmv,.m4v"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleSelectVideoFile(file);
              }}
            />

            <div className="bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xs">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                {/* Cột trái: Hướng dẫn quy trình Curator */}
                <div className="lg:col-span-5 space-y-4">
                  <div>
                    <span className="text-xs font-bold text-[#5B8267] dark:text-[#7ba989] uppercase tracking-widest block mb-1">
                      Curator Video Studio
                    </span>
                    <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-tight mb-2">
                      Đăng tải video tuyển chọn
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                      Chọn tệp video từ máy tính của bạn. Tệp sẽ được lưu ở thiết bị và chỉ tải lên S3 khi bạn bấm Xác nhận ở bước cuối.
                    </p>
                  </div>

                  {/* 3 Step Cards Preview */}
                  <div className="space-y-2.5 pt-2">
                    <div className="flex items-start gap-3 p-3 rounded-2xl bg-[#5B8267]/10 border border-[#5B8267]/20">
                      <div className="w-7 h-7 rounded-full border border-[#5B8267] text-[#5B8267] bg-white dark:bg-[#151f28] font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                        01
                      </div>
                      <div>
                        <strong className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white block">
                          Chọn tệp video
                        </strong>
                        <span className="text-[11px] text-slate-600 dark:text-slate-400 block mt-0.5">
                          Tải một tệp video bài học từ thiết bị của bạn.
                        </span>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 p-3 rounded-2xl bg-slate-50 dark:bg-[#0e161e] border border-slate-100 dark:border-slate-800">
                      <div className="w-7 h-7 rounded-full border border-slate-300 dark:border-slate-700 text-slate-400 bg-white dark:bg-[#151f28] font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                        02
                      </div>
                      <div>
                        <strong className="text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-300 block">
                          Thiết lập siêu dữ liệu
                        </strong>
                        <span className="text-[11px] text-slate-400 block mt-0.5">
                          Tiêu đề, slug, thể loại, chuỗi Series và ảnh bìa.
                        </span>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 p-3 rounded-2xl bg-slate-50 dark:bg-[#0e161e] border border-slate-100 dark:border-slate-800">
                      <div className="w-7 h-7 rounded-full border border-slate-300 dark:border-slate-700 text-slate-400 bg-white dark:bg-[#151f28] font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                        03
                      </div>
                      <div>
                        <strong className="text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-300 block">
                          Xác nhận &amp; Đăng tải
                        </strong>
                        <span className="text-[11px] text-slate-400 block mt-0.5">
                          Tiến hành Multipart Upload lên S3 và kích hoạt pipeline AI.
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Cột phải: Khu vực Kéo thả & Chọn tệp (Dropzone) */}
                <div className="lg:col-span-7">
                  <div
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    className={cn(
                      "relative border-2 border-dashed rounded-3xl p-6 sm:p-8 flex flex-col items-center justify-center text-center transition-all min-h-[320px]",
                      isDragging
                        ? "border-[#5B8267] bg-[#5B8267]/10 scale-[1.01]"
                        : "border-slate-300 dark:border-slate-700 hover:border-[#5B8267] bg-slate-50/70 dark:bg-[#0e161e]/70 hover:bg-slate-50"
                    )}
                  >
                    {videoFile ? (
                      /* Đã chọn tệp (Xem trước & sẵn sàng sang bước 2) */
                      <div className="w-full flex flex-col items-center space-y-4 animate-in fade-in duration-200">
                        <div className="w-16 h-16 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shadow-xs">
                          <CheckCircle2 className="w-8 h-8" />
                        </div>

                        <div className="space-y-1 text-center max-w-sm px-4">
                          <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
                            {videoFile.name}
                          </h4>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            Dung lượng: {formatBytes(videoFile.size)} • Sẵn sàng điền thông tin
                          </p>
                        </div>

                        <div className="flex items-center gap-3 pt-2 flex-wrap justify-center">
                          <button
                            type="button"
                            onClick={() => setActiveStep(2)}
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#5B8267] hover:bg-[#4a6b54] text-white text-xs font-bold shadow-md transition-all active:scale-95 cursor-pointer"
                          >
                            <span>Tiếp tục điền thông tin</span>
                            <ChevronRight className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="px-4 py-2.5 rounded-full border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold transition-all cursor-pointer"
                          >
                            Chọn tệp khác
                          </button>
                        </div>
                      </div>
                    ) : (
                      /* Chưa chọn tệp */
                      <div className="flex flex-col items-center justify-center space-y-4">
                        <div className="w-20 h-20 rounded-full bg-white dark:bg-[#151f28] flex items-center justify-center text-slate-600 dark:text-slate-300 shadow-xs border border-slate-200 dark:border-slate-800 group-hover:scale-105 transition-transform">
                          <Upload className="w-8 h-8 stroke-[2.2] text-[#5B8267]" />
                        </div>

                        <div className="space-y-1">
                          <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                            Kéo và thả tệp video vào đây
                          </h3>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            Tệp vẫn nằm trên máy khách cho đến khi bạn bấm xác nhận ở bước cuối.
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="px-6 py-2.5 rounded-full bg-[#1e232a] dark:bg-slate-700 hover:bg-[#2c323c] text-white text-xs sm:text-sm font-bold shadow-md transition-all active:scale-95 cursor-pointer"
                        >
                          Chọn tệp video
                        </button>

                        <div className="text-[11px] text-slate-400">
                          Hỗ trợ: MP4, MKV, MOV, WEBM. Tự động hỗ trợ Multipart Upload cho file lớn.
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* BƯỚC 2: ĐIỀN THÔNG TIN VIDEO (CHƯA UPLOAD S3) */}
        {/* ================================================================= */}
        {activeStep === 2 && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start animate-in fade-in duration-200">
            {/* CỘT TRÁI: FORM ĐIỀN THÔNG TIN */}
            <div className="lg:col-span-8 space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                    Bước 2: Điền thông tin video
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Điền đầy đủ thông tin chi tiết và phân loại học liệu cho video trước khi gửi lên máy chủ.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveStep(1)}
                  className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white inline-flex items-center gap-1 font-semibold p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Đổi video khác</span>
                </button>
              </div>

              {/* 1. Tiêu đề video (title) */}
              <div className="p-4 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 focus-within:border-[#5B8267] focus-within:ring-2 focus-within:ring-[#5B8267]/20 transition-all shadow-xs space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300">
                  <span className="flex items-center gap-1.5">
                    <span>Tiêu đề video (title)</span>
                    <span className="text-rose-500 font-extrabold">*</span>
                  </span>
                  <span className="font-mono text-[11px] text-slate-400">
                    {title.length}/250
                  </span>
                </div>
                <input
                  type="text"
                  maxLength={250}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ví dụ: NHK News Web Easy – Tình hình phục hồi kinh tế Nhật Bản"
                  className="w-full bg-transparent text-sm sm:text-base font-semibold text-slate-900 dark:text-white focus:outline-none placeholder:text-slate-400"
                />
                <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                  Tiêu đề chuẩn mực giúp học viên dễ dàng tìm thấy trong thư viện bài học.
                </span>
              </div>

              {/* 2. Đường dẫn slug (URL identifier) */}
              <div className="space-y-1.5 p-4 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 shadow-xs">
                <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300">
                  <span className="flex items-center gap-1.5">
                    <Link2 className="w-3.5 h-3.5 text-slate-400" />
                    <span>Đường dẫn slug (URL identifier)</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setIsSlugManual(false);
                      setVideoSlug(toVideoSlug(title));
                    }}
                    className="text-[11px] text-[#5B8267] dark:text-[#7ba989] hover:underline cursor-pointer"
                  >
                    Tự động sinh từ tiêu đề
                  </button>
                </div>

                <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-[#0e161e] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800">
                  <span className="text-xs text-slate-400 font-mono select-none whitespace-nowrap">
                    rakushu.jp/video/
                  </span>
                  {/* Tên người dùng / curator cố định */}
                  <span
                    className="inline-flex items-center text-xs font-mono font-medium text-slate-500 dark:text-slate-400 bg-slate-200/80 dark:bg-slate-800 px-2 py-0.5 rounded border border-slate-300/70 dark:border-slate-700 select-none cursor-not-allowed whitespace-nowrap"
                    title="Tên người dùng được cố định để tránh trùng lặp"
                  >
                    {userSlug || "curator"}
                  </span>
                  <span className="text-xs text-slate-400 font-mono select-none font-bold">
                    /
                  </span>
                  <input
                    type="text"
                    value={videoSlug}
                    onChange={(e) => {
                      setIsSlugManual(true);
                      setVideoSlug(cleanInputSlug(e.target.value));
                    }}
                    onBlur={() => {
                      setVideoSlug((prev) => prev.replace(/-+$/g, ""));
                    }}
                    placeholder="2026-03-15-00-32-34"
                    className="w-full bg-transparent text-xs font-mono font-medium text-slate-800 dark:text-slate-100 focus:outline-none placeholder:text-slate-400"
                  />

                </div>
                <span className="text-[11px] text-slate-400 block">
                  Tên người dùng được cố định để tránh trùng lặp. Bạn chỉ cần tùy chỉnh đường dẫn cho video bài học.
                </span>
              </div>

              {/* 3. Phân loại Thể loại (ContentCategory) & Chuỗi (Series) & Số tập (sortOrder) */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {/* Thể loại */}
                <div className="p-4 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 shadow-xs space-y-2">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Thể loại nội dung
                  </label>
                  <select
                    value={selectedCategoryId}
                    onChange={(e) => setSelectedCategoryId(e.target.value)}
                    disabled={isLoadingMetadata}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30"
                  >
                    <option value="">-- Chọn danh mục --</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Chuỗi Series */}
                <div className="p-4 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 shadow-xs space-y-2">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Chuỗi bài học (Series)
                  </label>
                  <select
                    value={selectedSeriesId}
                    onChange={(e) => setSelectedSeriesId(e.target.value)}
                    disabled={isLoadingMetadata}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30"
                  >
                    <option value="">-- Đứng độc lập --</option>
                    {seriesList.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} {s.sourceType === "Curated" ? "★" : ""}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Số tập sortOrder */}
                <div className="p-4 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 shadow-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                      Số tập / Thứ tự (Sort Order) <span className="text-rose-500">*</span>
                    </label>
                    <span className="text-[10px] text-slate-400 font-medium">Bắt đầu từ 1</span>
                  </div>
                  <input
                    type="number"
                    min="1"
                    value={sortOrder}
                    onChange={(e) => setSortOrder(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-xs font-mono font-bold focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30"
                  />
                  <span className="text-[10px] text-slate-400 block">
                    Thứ tự sắp xếp video (phải lớn hơn 0, không được để số 0).
                  </span>
                </div>
              </div>

              {/* 4. Nguồn video (sourceType - Đặc quyền Curator) */}
              <div className="p-4 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 shadow-xs space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Loại nguồn dữ liệu (sourceType) <span className="text-rose-500">*</span>
                  </label>
                  <span className="text-[11px] font-semibold text-[#5B8267] dark:text-[#7ba989]">
                    ★ Đặc quyền Curator
                  </span>
                </div>
                <select
                  value={sourceType}
                  onChange={(e) => setSourceType(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 text-slate-900 dark:text-white"
                >
                  <option value="Curated">Curated – Nội dung tuyển chọn chính thức của hệ thống (Mặc định)</option>
                  <option value="ImportedFromExternal">ImportedFromExternal – Nhập từ nguồn bên ngoài (YouTube, NHK...)</option>
                </select>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Chỉ tài khoản Curator mới có thẩm quyền tạo video với nguồn <strong className="text-[#5B8267]">Curated</strong> để đưa trực tiếp vào kho học liệu chuẩn của hệ thống Rakushu.
                </p>
              </div>

              {/* 5. Mô tả video (description) */}
              <div className="p-4 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 shadow-xs space-y-2">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Mô tả nội dung &amp; Trọng tâm ngữ pháp (description)
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Ghi chú tóm tắt bài học, cấu trúc Bunsetsu hoặc từ vựng trọng tâm..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-[#0e161e] text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 resize-y"
                />
              </div>

              {/* 6. Ảnh bìa (Thumbnail) - Lưu tạm client, chưa upload S3 */}
              <div className="p-4 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
                <input
                  ref={thumbnailInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleSelectThumbnailFile(f);
                  }}
                />

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ImageIcon className="w-4 h-4 text-[#5B8267]" />
                    <span className="text-xs font-bold text-slate-800 dark:text-white">
                      Ảnh bìa đại diện (Thumbnail)
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-400">
                    Sẽ được tự động tải lên S3 khi bạn bấm Xác nhận
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-4">
                  <div className="w-40 aspect-video rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-[#0e161e] overflow-hidden flex items-center justify-center relative shrink-0">
                    {thumbnailPreviewUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={thumbnailPreviewUrl}
                        alt="Thumbnail"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-[11px] text-slate-400">Chưa có ảnh</span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => thumbnailInputRef.current?.click()}
                      className="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
                    >
                      Chọn ảnh từ máy
                    </button>
                    {videoPreviewUrl && (
                      <button
                        type="button"
                        onClick={handleCaptureVideoThumbnail}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-[#5B8267]/40 hover:bg-[#5B8267]/10 text-xs font-semibold text-[#5B8267] dark:text-[#7ba989] transition-colors cursor-pointer"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        <span>Chụp khung hình video này</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* 6. Tùy chọn ASR / Whisper AI */}
              <div className="p-4 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 space-y-2 shadow-xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#5B8267]" />
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      Tự động bóc tách phụ đề Whisper AI &amp; Bunsetsu
                    </span>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={enableAiSubtitles}
                      onChange={(e) => setEnableAiSubtitles(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#5B8267]"></div>
                  </label>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Kích hoạt pipeline nhận diện giọng nói Whisper Large-v3, tạo mốc thời gian phụ đề và nhóm cụm từ Bunsetsu tương tác.
                </p>
              </div>

              {/* Nút điều hướng bước 2 */}
              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setActiveStep(1)}
                  className="px-5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs hover:bg-slate-100 dark:hover:bg-slate-800 transition-all cursor-pointer"
                >
                  ← Quay lại bước chọn video
                </button>
                <button
                  type="button"
                  onClick={handleProceedToStep3}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#5B8267] text-white font-bold text-xs hover:bg-[#4a6b54] transition-all shadow-md active:scale-95 cursor-pointer"
                >
                  <span>Tiếp theo: Xác nhận thông tin</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* CỘT PHẢI: VIDEO PREVIEW PLAYER (CLIENT ONLY) */}
            <div className="lg:col-span-4 space-y-4 sticky top-6">
              <div className="bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs p-3">
                <div className="aspect-video bg-black rounded-xl overflow-hidden relative flex items-center justify-center">
                  {videoPreviewUrl ? (
                    <video
                      key={videoPreviewUrl}
                      ref={videoPlayerRef}
                      src={videoPreviewUrl}
                      controls
                      playsInline
                      preload="auto"
                      muted={isMuted}
                      onLoadedMetadata={handleVideoLoadedMetadata}
                      onPlay={() => setIsPlayingPreview(true)}
                      onPause={() => setIsPlayingPreview(false)}
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <div className="text-center text-slate-500 p-4">
                      <FileVideo className="w-10 h-10 mx-auto mb-2 text-slate-600" />
                      <p className="text-xs">Chưa có tệp video xem trước</p>
                    </div>
                  )}
                </div>

                <div className="pt-3 px-1 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Thời lượng:</span>
                    <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                      {formatToTimeSpan(duration)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Dung lượng:</span>
                    <span className="font-mono text-slate-800 dark:text-slate-200">
                      {videoFile ? formatBytes(videoFile.size) : "Liên kết ngoài"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Loại nguồn:</span>
                    <span className="font-semibold text-[#5B8267] dark:text-[#7ba989]">
                      {sourceType}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* BƯỚC 3: XÁC NHẬN & ĐĂNG TẢI (CHỈ TẠI ĐÂY S3 VÀ API POST MỚI CHẠY) */}
        {/* ================================================================= */}
        {activeStep === 3 && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start animate-in fade-in duration-200">
            {/* CỘT TRÁI: REVIEW SUMMARY VÀ TIẾN TRÌNH UPLOAD */}
            <div className="lg:col-span-8 space-y-6">
              <div>
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                  Bước 3: Xác nhận &amp; Đăng tải video
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Kiểm tra lại toàn bộ thông số kỹ thuật. Khi bấm Xác nhận, hệ thống sẽ tiến hành tải tệp lên S3 và khởi tạo bài học.
                </p>
              </div>

              {/* Lỗi Submit nếu có */}
              {submitError && (
                <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-200 space-y-2 text-xs">
                  <div className="flex items-center gap-2 font-bold text-rose-700 dark:text-rose-300">
                    <AlertCircle className="w-5 h-5 shrink-0" />
                    <span>Không thể đăng tải video:</span>
                  </div>
                  <p className="font-mono text-[11px] whitespace-pre-wrap">{submitError}</p>
                </div>
              )}

              {/* Card Tóm Tắt Toàn Bộ Dữ Liệu Sẽ Gửi */}
              <div className="p-5 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <FileVideo className="w-4 h-4 text-[#5B8267]" />
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                      Thông số yêu cầu POST /api/videos
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveStep(2)}
                    className="text-xs font-semibold text-[#5B8267] hover:underline"
                  >
                    Chỉnh sửa
                  </button>
                </div>

                <div className="space-y-3.5 text-xs">
                  <div>
                    <span className="text-slate-500 dark:text-slate-400 text-[11px] block font-semibold">
                      Tiêu đề video (title):
                    </span>
                    <p className="text-base font-extrabold text-slate-900 dark:text-white mt-0.5">
                      {title}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0e161e] border border-slate-100 dark:border-slate-800">
                      <span className="text-slate-500 dark:text-slate-400 text-[11px] block font-semibold">
                        Định danh URL (slug):
                      </span>
                      <span className="font-mono text-slate-900 dark:text-slate-200 font-bold block mt-0.5 truncate">
                        {`${userSlug || "curator"}/${videoSlug || toVideoSlug(title)}`}
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0e161e] border border-slate-100 dark:border-slate-800">
                      <span className="text-slate-500 dark:text-slate-400 text-[11px] block font-semibold">
                        Thời lượng (duration):
                      </span>
                      <span className="font-mono text-slate-900 dark:text-slate-200 font-bold block mt-0.5">
                        {formatToTimeSpan(duration)}
                      </span>
                    </div>
                  </div>

                  {description && (
                    <div>
                      <span className="text-slate-500 dark:text-slate-400 text-[11px] block font-semibold">
                        Mô tả (description):
                      </span>
                      <p className="text-slate-700 dark:text-slate-300 mt-0.5 whitespace-pre-wrap p-3 rounded-xl bg-slate-50 dark:bg-[#0e161e] border border-slate-100 dark:border-slate-800">
                        {description}
                      </p>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0e161e] border border-slate-100 dark:border-slate-800">
                      <span className="text-slate-500 dark:text-slate-400 text-[11px] block font-semibold">
                        Thể loại:
                      </span>
                      <p className="font-bold text-slate-900 dark:text-slate-200 mt-0.5 truncate">
                        {categories.find((c) => c.id === selectedCategoryId)?.name || "Chưa chọn"}
                      </p>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0e161e] border border-slate-100 dark:border-slate-800">
                      <span className="text-slate-500 dark:text-slate-400 text-[11px] block font-semibold">
                        Chuỗi Series:
                      </span>
                      <p className="font-bold text-slate-900 dark:text-slate-200 mt-0.5 truncate">
                        {seriesList.find((s) => s.id === selectedSeriesId)?.name || "Đứng độc lập"}
                      </p>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0e161e] border border-slate-100 dark:border-slate-800">
                      <span className="text-slate-500 dark:text-slate-400 text-[11px] block font-semibold">
                        Nguồn (sourceType):
                      </span>
                      <p className="font-bold text-[#5B8267] dark:text-[#7ba989] mt-0.5 truncate">
                        {sourceType}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Cam kết Curator */}
              <div className="p-4 rounded-2xl bg-[#5B8267]/10 border border-[#5B8267]/20 space-y-2 text-xs">
                <span className="font-bold text-[#5B8267] dark:text-[#7ba989] block">
                  Xác nhận thẩm quyền Curator:
                </span>
                <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                  Video này được cấp nhãn <strong>Curated</strong> và sẽ tự động xuất hiện trên thư viện tuyển chọn chính thức của Rakushu sau khi hoàn tất pipeline xử lý Bunsetsu.
                </p>
              </div>

              {/* Thanh tiến độ Upload S3 thời gian thực (CHỈ HIỂN THỊ KHI BẤM XÁC NHẬN) */}
              {isSubmitting && (
                <div className="p-5 rounded-2xl bg-white dark:bg-[#151f28] border border-[#5B8267]/40 shadow-md space-y-3 animate-in fade-in duration-200">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <Loader2 className="w-4 h-4 animate-spin text-[#5B8267] shrink-0" />
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                        {statusText || "Đang tải video lên kho lưu trữ S3..."}
                      </span>
                    </div>
                    <span className="text-xs font-mono font-bold text-[#5B8267] shrink-0">
                      {uploadProgress}%
                    </span>
                  </div>

                  <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-700 overflow-hidden shadow-inner">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-500 to-[#5B8267] transition-all duration-300 rounded-full"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                    <span>
                      {uploadedBytes > 0 && totalBytes > 0
                        ? `${formatBytes(uploadedBytes)} / ${formatBytes(totalBytes)}`
                        : "Đang khởi tạo kết nối..."}
                    </span>
                    <button
                      type="button"
                      onClick={handleCancelUpload}
                      className="text-rose-600 hover:text-rose-700 font-semibold cursor-pointer"
                    >
                      Hủy tải lên
                    </button>
                  </div>
                </div>
              )}

              {/* Nút Điều hướng & Submit cuối cùng */}
              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => setActiveStep(2)}
                  className="px-5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs hover:bg-slate-100 dark:hover:bg-slate-800 transition-all cursor-pointer disabled:opacity-50"
                >
                  ← Quay lại chỉnh sửa
                </button>

                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleConfirmAndUpload}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#5B8267] hover:bg-[#4a6b54] text-white font-bold text-xs sm:text-sm shadow-md transition-all active:scale-95 cursor-pointer disabled:opacity-60"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>{statusText || "Đang xử lý..."}</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>Xác nhận &amp; Đăng tải Video</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* CỘT PHẢI: XEM TRƯỚC THẺ BÀI HỌC CUỐI CÙNG */}
            <div className="lg:col-span-4 space-y-4 sticky top-6">
              <div className="bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
                <div className="aspect-video bg-slate-900 relative flex items-center justify-center overflow-hidden">
                  {thumbnailPreviewUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={thumbnailPreviewUrl}
                      alt="Thumbnail Final"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="text-center p-4 text-slate-400">
                      <ImageIcon className="w-8 h-8 mx-auto mb-1 stroke-1" />
                      <span className="text-xs">Chưa có ảnh bìa</span>
                    </div>
                  )}
                  <span className="absolute bottom-2 right-2 bg-black/75 text-white text-[10px] font-mono font-bold px-2 py-0.5 rounded">
                    {formatToTimeSpan(duration)}
                  </span>
                  <span className="absolute top-2 left-2 bg-[#5B8267] text-white text-[10px] font-bold px-2 py-0.5 rounded shadow">
                    {sourceType}
                  </span>
                </div>

                <div className="p-4 space-y-2">
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white line-clamp-2">
                    {title || "Tiêu đề video học liệu"}
                  </h4>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 space-y-1">
                    <p>
                      Thể loại:{" "}
                      <strong className="text-slate-800 dark:text-slate-200">
                        {categories.find((c) => c.id === selectedCategoryId)?.name || "Chưa chọn"}
                      </strong>
                    </p>
                    {selectedSeriesId && (
                      <p>
                        Chuỗi:{" "}
                        <strong className="text-slate-800 dark:text-slate-200">
                          {seriesList.find((s) => s.id === selectedSeriesId)?.name} (Tập {sortOrder})
                        </strong>
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
