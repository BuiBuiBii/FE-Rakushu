"use client";

import React, { useState, useEffect, useRef, useMemo, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Check } from "lucide-react";
import { storageApi, videoApi, profileApi, getAccessToken, seriesApi } from "@/api";
import { ContentCategoryItem } from "@/types/profile";
import { CreateVideoRequest } from "@/types/video-api";
import { SeriesResponse } from "@/types/series";
import { cn } from "@/lib/utils";
import { toSlug, cleanInputSlug } from "@/lib/slug";
import {
  UploadHeader,
  UploadStepper,
  UploadStepOne,
  UploadStepTwo,
  UploadStepThree,
  UploadVideoPreview,
  SOURCE_TYPES,
  FALLBACK_CATEGORIES,
  getCategoryColor,
  formatBytes,
  formatToTimeSpan,
  parseApiError,
} from "@/components/upload";

function decodeJwtPayload(token: string): Record<string, any> | null {
  try {
    const parts = token.split(".");
    if (parts.length < 2) return null;
    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
}

function getUserRoleFromToken(): string {
  try {
    const token = getAccessToken();
    if (!token) return "";
    const payload = decodeJwtPayload(token);
    if (!payload) return "";
    return (
      payload.role ||
      payload.Role ||
      payload["http://schemas.microsoft.com/ws/2008/06/identity/claims/role"] ||
      (Array.isArray(payload.roles) ? payload.roles[0] : "") ||
      ""
    ).toLowerCase();
  } catch {
    return "";
  }
}

function extractVideoDuration(file: File): Promise<string> {
  return new Promise((resolve) => {
    try {
      const video = document.createElement("video");
      video.preload = "metadata";
      video.onloadedmetadata = () => {
        window.URL.revokeObjectURL(video.src);
        const totalSecs = Math.round(video.duration);
        if (isNaN(totalSecs) || totalSecs <= 0) {
          resolve("00:00:00");
          return;
        }
        const hours = Math.floor(totalSecs / 3600);
        const mins = Math.floor((totalSecs % 3600) / 60);
        const secs = totalSecs % 60;
        resolve(
          `${hours.toString().padStart(2, "0")}:${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`
        );
      };
      video.onerror = () => resolve("00:00:00");
      video.src = URL.createObjectURL(file);
    } catch {
      resolve("00:00:00");
    }
  });
}

function UploadDetailsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Video file & S3 metadata
  const [videoKey, setVideoKey] = useState<string>("");
  const [fileName, setFileName] = useState<string>("video.mp4");
  const [fileSize, setFileSize] = useState<number>(0);

  // Upload states
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [uploadedBytes, setUploadedBytes] = useState<number>(0);
  const [totalBytes, setTotalBytes] = useState<number>(0);
  const [statusText, setStatusText] = useState<string>("");
  const [isCompleted, setIsCompleted] = useState<boolean>(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const thumbnailInputRef = useRef<HTMLInputElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Form states mapping theo schema POST /api/videos
  const [title, setTitle] = useState<string>("");
  const [videoSlug, setVideoSlug] = useState<string>("");
  const [isSlugEditedManually, setIsSlugEditedManually] = useState<boolean>(false);
  const [userFullName, setUserFullName] = useState<string>("");
  const [userSlug, setUserSlug] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [duration, setDuration] = useState<string>("00:00:00");
  const [contentCategoryId, setContentCategoryId] = useState<string>("");
  const [seriesId, setSeriesId] = useState<string>("");
  const [sortOrder, setSortOrder] = useState<number>(0);
  const [sourceType, setSourceType] = useState<string>("UploadedByLearner");
  const [userRole, setUserRole] = useState<string>("");
  const [sourceUrl, setSourceUrl] = useState<string>("");
  const [thumbnailKey, setThumbnailKey] = useState<string>("");
  const [thumbnailPreviewUrl, setThumbnailPreviewUrl] = useState<string>("");
  const [selectedThumbnailFile, setSelectedThumbnailFile] = useState<File | null>(null);
  const [isUploadingThumbnail, setIsUploadingThumbnail] = useState<boolean>(false);

  // Additional Learner features
  const [enableAiSubtitles, setEnableAiSubtitles] = useState<boolean>(true);

  // Categories list from API
  const [categories, setCategories] = useState<ContentCategoryItem[]>([]);
  const [isLoadingCategories, setIsLoadingCategories] = useState<boolean>(false);

  // Series list from API for Learner
  const [mySeries, setMySeries] = useState<SeriesResponse[]>([]);
  const [isLoadingSeries, setIsLoadingSeries] = useState<boolean>(false);

  // Submit state
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [formFieldErrors, setFormFieldErrors] = useState<Record<string, string>>({});

  // Video preview player states
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string>("");
  const [videoPlaybackError, setVideoPlaybackError] = useState<boolean>(false);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const videoPlayerRef = useRef<HTMLVideoElement | null>(null);
  const previewFileInputRef = useRef<HTMLInputElement | null>(null);

  // Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Active wizard step: 1: Tải file lên, 2: Điền thông tin video, 3: Xác nhận & Gửi kiểm duyệt
  const [activeStep, setActiveStep] = useState<1 | 2 | 3>(1);

  // Dropdown categories & series
  const [isCategoryDropdownOpen, setIsCategoryDropdownOpen] = useState<boolean>(false);
  const categoryDropdownRef = useRef<HTMLDivElement | null>(null);
  const [isSeriesDropdownOpen, setIsSeriesDropdownOpen] = useState<boolean>(false);
  const seriesDropdownRef = useRef<HTMLDivElement | null>(null);

  // Series đang được chọn
  const selectedSeries = useMemo(() => {
    return mySeries.find((s) => s.id === seriesId) || undefined;
  }, [mySeries, seriesId]);

  // Thể loại đang được chọn & mã màu curator
  const selectedCategory = useMemo(() => {
    return categories.find((c) => c.id === contentCategoryId) || undefined;
  }, [categories, contentCategoryId]);

  const selectedCategoryColor = useMemo(() => {
    return selectedCategory ? getCategoryColor(selectedCategory) : "#5B8267";
  }, [selectedCategory]);

  // Click outside để đóng category dropdown & series dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        categoryDropdownRef.current &&
        !categoryDropdownRef.current.contains(event.target as Node)
      ) {
        setIsCategoryDropdownOpen(false);
      }
      if (
        seriesDropdownRef.current &&
        !seriesDropdownRef.current.contains(event.target as Node)
      ) {
        setIsSeriesDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Load Content Categories từ API
  useEffect(() => {
    let isMounted = true;
    const loadCategories = async () => {
      setIsLoadingCategories(true);
      try {
        const data = await profileApi.getContentCategories();
        if (isMounted) {
          if (data && data.length > 0) {
            setCategories(data);
            setContentCategoryId((prev) => prev || data[0].id);
          } else {
            setCategories(FALLBACK_CATEGORIES);
            setContentCategoryId((prev) => prev || FALLBACK_CATEGORIES[0].id);
          }
        }
      } catch (err) {
        console.warn("Không thể tải danh mục từ API, chuyển sang fallback:", err);
        if (isMounted) {
          setCategories(FALLBACK_CATEGORIES);
          setContentCategoryId((prev) => prev || FALLBACK_CATEGORIES[0].id);
        }
      } finally {
        if (isMounted) setIsLoadingCategories(false);
      }
    };

    loadCategories();
    return () => {
      isMounted = false;
    };
  }, []);

  // Tải danh sách Series của tôi từ API để người học chọn nhanh
  useEffect(() => {
    let isMounted = true;
    const loadSeries = async () => {
      setIsLoadingSeries(true);
      try {
        const list = await seriesApi.getMySeries();
        if (isMounted && Array.isArray(list)) {
          setMySeries(list);
          const paramSeriesId = searchParams.get("seriesId");
          if (paramSeriesId) {
            setSeriesId(paramSeriesId);
          }
        }
      } catch (err) {
        console.warn("Không thể tải danh sách series của tôi:", err);
      } finally {
        if (isMounted) setIsLoadingSeries(false);
      }
    };

    loadSeries();
    return () => {
      isMounted = false;
    };
  }, [searchParams]);

  // Tải thông tin người dùng từ Profile API để lấy full name cố định và role
  useEffect(() => {
    let isMounted = true;
    const initialRole = getUserRoleFromToken();
    if (initialRole) {
      setUserRole(initialRole);
    }

    const fetchUserProfile = async () => {
      try {
        const res = await profileApi.getProfile<any>();
        if (!isMounted || !res) return;
        const name = res.fullName || res.name || (res.email ? res.email.split("@")[0] : "");
        if (name) {
          setUserFullName(name);
          setUserSlug(toSlug(name));
        }

        const detectedRole = (
          res.role?.code ||
          res.role?.name ||
          (typeof res.role === "string" ? res.role : "") ||
          initialRole ||
          ""
        ).toLowerCase();
        if (detectedRole) {
          setUserRole(detectedRole);
        }
      } catch (err) {
        console.warn("Không thể tải thông tin người dùng cho slug/role:", err);
      }
    };
    fetchUserProfile();
    return () => {
      isMounted = false;
    };
  }, []);

  // Phân quyền Curator / Learner
  const isCuratorOrAdmin = userRole.includes("curator") || userRole.includes("admin");
  const availableSourceTypes = isCuratorOrAdmin
    ? SOURCE_TYPES
    : SOURCE_TYPES.filter((st) => st.value !== "Curated");

  useEffect(() => {
    if (!isCuratorOrAdmin && sourceType === "Curated") {
      setSourceType("UploadedByLearner");
    }
  }, [isCuratorOrAdmin, sourceType]);

  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  // Xử lý query params
  useEffect(() => {
    const qKey = searchParams.get("key");
    const qName = searchParams.get("name");
    const qSize = searchParams.get("size");

    if (qKey) {
      setVideoKey(qKey);
      if (qName) {
        setFileName(qName);
        const cleanName = qName.replace(/\.[^/.]+$/, "");
        setTitle(cleanName);
        setVideoSlug(toSlug(cleanName));
      }
      if (qSize) setFileSize(parseInt(qSize, 10) || 0);
      setActiveStep(2);
    } else {
      setVideoKey("");
      setFileName("");
      setFileSize(0);
      setTitle("");
      setVideoSlug("");
      setDescription("");
      setDuration("00:00");
      setThumbnailKey("");
      setThumbnailPreviewUrl("");
      setSelectedFile(null);
      setIsUploading(false);
      setIsCompleted(false);
      setUploadError(null);
      if (typeof window !== "undefined") {
        sessionStorage.removeItem("rakushu_uploaded_video");
      }
      setActiveStep(1);
    }
  }, [searchParams]);

  const handleTitleChange = (val: string) => {
    setTitle(val);
    setFormFieldErrors((prev) => {
      if (!prev.title && !prev.slug) return prev;
      return { ...prev, title: "", slug: !isSlugEditedManually ? "" : prev.slug };
    });
    if (!isSlugEditedManually) {
      setVideoSlug(toSlug(val));
    }
  };

  // Tạo URL xem trước video từ selectedFile
  useEffect(() => {
    if (selectedFile) {
      const url = URL.createObjectURL(selectedFile);
      setVideoPreviewUrl(url);
      setVideoPlaybackError(false);
      setIsPlaying(false);
      return () => {
        URL.revokeObjectURL(url);
      };
    } else {
      setVideoPreviewUrl("");
    }
  }, [selectedFile]);

  const handleCaptureFrame = () => {
    if (!videoPlayerRef.current) return;
    const video = videoPlayerRef.current;
    try {
      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth || 1280;
      canvas.height = video.videoHeight || 720;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((blob) => {
        if (!blob) return;
        const file = new File([blob], `thumb-${Date.now()}.jpg`, { type: "image/jpeg" });
        setSelectedThumbnailFile(file);
        setThumbnailPreviewUrl(URL.createObjectURL(file));
        setThumbnailKey("");
        setFormFieldErrors((prev) => ({ ...prev, thumbnail: "" }));
        showToast("Đã trích xuất khung hình video làm ảnh bìa!");
      }, "image/jpeg", 0.92);
    } catch (err) {
      console.warn("Lỗi khi chụp khung hình:", err);
    }
  };

  const handleSelectVideoFile = (file: File) => {
    if (!file.type.startsWith("video/") && !/\.(mp4|mkv|mov|webm|avi)$/i.test(file.name)) {
      setUploadError("Vui lòng chọn định dạng video hợp lệ (MP4, MKV, MOV, WEBM).");
      return;
    }

    if (!file.size || file.size <= 0) {
      setSelectedFile(null);
      setFileName(file.name);
      setFileSize(0);
      setVideoKey("");
      setUploadError("Tệp video bị lỗi hoặc có dung lượng bằng 0 byte. Không thể gửi file lên!");
      return;
    }

    setSelectedFile(file);
    setFileName(file.name);
    setFileSize(file.size);
    setVideoKey("");
    setUploadError(null);
    setIsCompleted(false);

    const cleanTitle = file.name.replace(/\.[^/.]+$/, "");
    setTitle(cleanTitle);
    setVideoSlug(toSlug(cleanTitle));

    extractVideoDuration(file).then((dur) => {
      if (dur && dur !== "00:00:00" && dur !== "00:00") {
        setDuration(dur);
      }
    });

    showToast("Đã chọn video! Đang chuyển sang bước điền thông tin...");
    setTimeout(() => {
      setActiveStep(2);
    }, 400);
  };

  const performUploadThumbnailFile = async (file: File): Promise<string> => {
    if (!file || !file.size || file.size <= 0) {
      throw new Error("Tệp ảnh bìa bị lỗi hoặc có dung lượng bằng 0 byte.");
    }
    setIsUploadingThumbnail(true);
    setStatusText("Đang tải ảnh bìa lên S3...");
    try {
      const res = await storageApi.smartUploadFile(file);
      setThumbnailKey(res.key);
      return res.key;
    } finally {
      setIsUploadingThumbnail(false);
    }
  };

  const performUploadVideoFile = async (file: File): Promise<string> => {
    if (!file || !file.size || file.size <= 0) {
      throw new Error("Tệp video bị lỗi hoặc có dung lượng bằng 0 byte. Không thể gửi file lên!");
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsUploading(true);
    setIsCompleted(false);
    setUploadError(null);
    setUploadProgress(0);
    setUploadedBytes(0);
    setTotalBytes(file.size);
    setStatusText("Đang xin URL tải lên và khởi tạo phiên tải (Multipart)...");

    const result = await storageApi.smartUploadFile(file, {
      concurrency: 4,
      signal: controller.signal,
      onProgress: (percent, uploaded, total) => {
        setUploadProgress(percent);
        setUploadedBytes(uploaded);
        setTotalBytes(total);
        setStatusText(
          percent === 100
            ? "Đang hoàn tất ghép các phần trên máy chủ (Complete Multipart)..."
            : `Đang tải video lên S3 (${percent}%)...`
        );
      },
    });

    setStatusText("Tải tệp video lên S3 thành công!");
    setVideoKey(result.key);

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

    return result.key;
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleSelectVideoFile(file);
    }
    if (e.target) e.target.value = "";
  };

  const handleThumbnailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith("image/")) {
        setUploadError("Vui lòng chọn tệp hình ảnh hợp lệ (PNG, JPG, WEBP).");
        return;
      }
      if (!file.size || file.size <= 0) {
        setUploadError("Tệp ảnh bìa bị lỗi hoặc có dung lượng bằng 0 byte.");
        return;
      }
      setSelectedThumbnailFile(file);
      setThumbnailPreviewUrl(URL.createObjectURL(file));
      setThumbnailKey("");
      setFormFieldErrors((prev) => ({ ...prev, thumbnail: "" }));
      showToast("Đã chọn ảnh bìa!");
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
      handleSelectVideoFile(file);
    }
  };

  const handleCancelUpload = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    setIsUploading(false);
    setIsSubmitting(false);
    setIsCompleted(false);
    setUploadProgress(0);
    setStatusText("Đã hủy tải lên.");
    showToast("Đã hủy quá trình tải lên video.");
  };

  const handleRetryUpload = () => {
    if (activeStep === 3) {
      if (!selectedFile || !selectedFile.size || selectedFile.size <= 0) {
        setUploadError("Tệp video bị lỗi hoặc có dung lượng bằng 0 byte. Vui lòng chọn tệp video khác.");
        setActiveStep(1);
        return;
      }
      handleSubmitVideo();
    } else {
      setUploadError(null);
      setSubmitError(null);
      setSelectedFile(null);
      setFileName("");
      setFileSize(0);
      setVideoKey("");
      setActiveStep(1);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
        fileInputRef.current.click();
      }
    }
  };

  const validateForm = (): {
    isValid: boolean;
    firstError: string;
    errors: string[];
    fieldErrors: Record<string, string>;
  } => {
    const errs: string[] = [];
    const fieldErrors: Record<string, string> = {};

    if (!selectedFile && !videoKey) {
      errs.push("Chưa có tệp video. Vui lòng quay lại bước 1 để chọn video.");
      fieldErrors.video = "Vui lòng chọn tệp video.";
    } else if (selectedFile && (!selectedFile.size || selectedFile.size <= 0)) {
      errs.push("Tệp video bị lỗi hoặc có dung lượng bằng 0 byte. Không thể gửi file lên!");
      fieldErrors.video = "Tệp video bị lỗi hoặc có dung lượng bằng 0 byte.";
    }

    if (!title || !title.trim()) {
      errs.push("Tiêu đề video không được để trống.");
      fieldErrors.title = "Tiêu đề video là bắt buộc (từ 2 đến 150 ký tự).";
    } else if (title.trim().length < 2) {
      errs.push("Tiêu đề video phải có ít nhất 2 ký tự.");
      fieldErrors.title = "Tiêu đề video phải có ít nhất 2 ký tự.";
    } else if (title.trim().length > 150) {
      errs.push("Tiêu đề video không được vượt quá 150 ký tự.");
      fieldErrors.title = "Tiêu đề video không được vượt quá 150 ký tự.";
    }

    const currentVideoSlug = (videoSlug.trim() || toSlug(title)).toLowerCase();
    if (!currentVideoSlug) {
      errs.push("Đường dẫn slug (URL identifier) không được để trống.");
      fieldErrors.slug = "Đường dẫn slug là bắt buộc.";
    } else if (!/^[a-z0-9-]+$/.test(currentVideoSlug)) {
      errs.push("Slug chỉ được chứa chữ thường không dấu (a-z), chữ số (0-9) và dấu gạch nối (-).");
      fieldErrors.slug = "Slug chỉ được chứa chữ thường không dấu (a-z), chữ số (0-9) và dấu gạch nối (-).";
    }

    if (!contentCategoryId || !contentCategoryId.trim()) {
      errs.push("Vui lòng chọn thể loại nội dung cho video.");
      fieldErrors.category = "Vui lòng chọn thể loại nội dung cho video bài học.";
    }

    if (!thumbnailKey && !selectedThumbnailFile) {
      errs.push("Vui lòng tải lên ảnh bìa (Thumbnail) hoặc dùng nút 'Lấy ảnh bìa' trên video xem trước.");
      fieldErrors.thumbnail = "Ảnh bìa là bắt buộc. Vui lòng tải lên ảnh từ máy hoặc nhấn nút 'Lấy ảnh bìa' trên video xem trước.";
    }

    if (sourceUrl && sourceUrl.trim()) {
      try {
        new URL(sourceUrl.trim());
      } catch {
        errs.push("Đường dẫn nguồn không đúng định dạng URL hợp lệ.");
        fieldErrors.sourceUrl = "Đường dẫn nguồn không đúng định dạng URL.";
      }
    }

    const sortNum = Number(sortOrder);
    if (isNaN(sortNum) || sortNum <= 0 || !Number.isInteger(sortNum)) {
      errs.push("Thứ tự sắp xếp (Sort Order) phải là số nguyên lớn hơn 0 (bắt đầu từ số 1 trở lên). Không được để số 0.");
      fieldErrors.sortOrder = "Thứ tự sắp xếp phải lớn hơn 0 (từ 1 trở lên). Không được để số 0.";
    }

    return {
      isValid: errs.length === 0,
      errors: errs,
      fieldErrors,
      firstError: errs[0] || "",
    };
  };

  const handleProceedToStep3 = () => {
    const check = validateForm();
    if (!check.isValid) {
      setFormFieldErrors(check.fieldErrors);
      if (check.fieldErrors.video) {
        setUploadError(check.fieldErrors.video);
        setActiveStep(1);
      } else if (typeof window !== "undefined") {
        window.scrollTo({ top: 120, behavior: "smooth" });
      }
      return;
    }
    setFormFieldErrors({});
    setActiveStep(3);
  };

  const handleSubmitVideo = async () => {
    const check = validateForm();
    if (!check.isValid) {
      setFormFieldErrors(check.fieldErrors);
      setSubmitError(check.firstError);
      if (check.fieldErrors.video) {
        setUploadError(check.fieldErrors.video);
        setActiveStep(1);
      } else {
        setActiveStep(2);
        if (typeof window !== "undefined") {
          window.scrollTo({ top: 120, behavior: "smooth" });
        }
      }
      return;
    }

    if (selectedFile && (!selectedFile.size || selectedFile.size <= 0)) {
      setUploadError("Tệp video bị lỗi hoặc có dung lượng bằng 0 byte. Không thể gửi file lên!");
      setSubmitError("Tệp video bị lỗi (dung lượng 0 byte). Không thể gửi file lên!");
      setActiveStep(1);
      return;
    }

    setIsSubmitting(true);
    setIsCompleted(false);
    setSubmitError(null);
    setUploadError(null);

    let activeVideoKey = videoKey;
    let activeThumbnailKey = thumbnailKey;

    try {
      if (selectedThumbnailFile && !activeThumbnailKey) {
        setStatusText("Đang tải ảnh bìa lên S3...");
        activeThumbnailKey = await performUploadThumbnailFile(selectedThumbnailFile);
      }

      if (!activeVideoKey && selectedFile) {
        activeVideoKey = await performUploadVideoFile(selectedFile);
      }

      if (!activeVideoKey) {
        throw new Error("Không lấy được khóa lưu trữ (storage key) của video sau khi tải lên.");
      }

      setStatusText("Đang tạo video bài học và gửi kiểm duyệt...");
      const formattedDuration = formatToTimeSpan(duration);
      const finalThumbnailKey = (activeThumbnailKey && activeThumbnailKey.trim()) || activeVideoKey;
      const cleanDescription = description.trim() || title.trim();
      const currentVideoSlug = (videoSlug.trim() || toSlug(title)).toLowerCase();
      const currentUserSlug = (userSlug || toSlug(userFullName) || "user").toLowerCase();
      const cleanSlug = `${currentUserSlug}/${currentVideoSlug}`;

      const guidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
      const validSeriesId = seriesId.trim() && guidRegex.test(seriesId.trim()) ? seriesId.trim() : undefined;
      const finalCategoryId = contentCategoryId.trim() && guidRegex.test(contentCategoryId.trim())
        ? contentCategoryId.trim()
        : (contentCategoryId.trim() || (categories.length > 0 ? categories[0].id : FALLBACK_CATEGORIES[0].id));

      let finalSourceType = sourceType;
      if (!isCuratorOrAdmin && finalSourceType === "Curated") {
        finalSourceType = "UploadedByLearner";
      } else if (sourceType === "Upload" || sourceType === "upload" || !sourceType) {
        finalSourceType = "UploadedByLearner";
      } else if (
        sourceType === "YouTube" ||
        sourceType === "NHK" ||
        sourceType === "Podcast" ||
        sourceType === "Other" ||
        sourceType === "External" ||
        sourceType === "url"
      ) {
        finalSourceType = "ImportedFromExternal";
      }

      const payload: CreateVideoRequest = {
        title: title.trim(),
        slug: cleanSlug,
        description: cleanDescription,
        duration: formattedDuration,
        contentCategoryId: finalCategoryId,
        seriesId: validSeriesId,
        sortOrder: Number(sortOrder) || 0,
        sourceType: finalSourceType,
        sourceUrl: sourceUrl.trim() || undefined,
        storageKeyOfVideo: activeVideoKey,
        storageKeyOfThumbnail: finalThumbnailKey,
      };

      await videoApi.createVideo(payload);

      setIsCompleted(true);
      setStatusText("Hoàn tất đăng tải video!");
      showToast("🎉 Đăng tải và gửi video kiểm duyệt thành công!");

      if (typeof window !== "undefined") {
        sessionStorage.removeItem("rakushu_uploaded_video");
      }
      setTimeout(() => {
        router.push("/my-videos");
      }, 1200);
    } catch (err: any) {
      setIsCompleted(false);

      if (err?.name === "AbortError" || abortControllerRef.current?.signal.aborted) {
        setUploadError("Bạn đã hủy phiên tải lên video.");
        setStatusText("Đã hủy tải lên.");
      } else {
        console.error("Lỗi khi tải video hoặc gọi POST /api/videos:", err);
        const detailedErrorMsg = parseApiError(err);
        setSubmitError(detailedErrorMsg);
        setStatusText("Đăng tải thất bại. Vui lòng kiểm tra lại thông tin.");
      }
    } finally {
      setIsSubmitting(false);
      setIsUploading(false);
    }
  };

  const handleCopySlug = () => {
    const fullSlug = `${userSlug || toSlug(userFullName) || "user"}/${videoSlug || toSlug(title)}`;
    navigator.clipboard.writeText(fullSlug);
    showToast("Đã sao chép đường dẫn bài học!");
  };

  const handleSaveDraft = () => {
    showToast("Đã lưu bản nháp thông tin video vào bộ nhớ tạm!");
  };

  return (
    <div className={cn("min-h-screen bg-[#f8fafc] text-slate-900 font-sans flex flex-col", activeStep > 1 && "pb-16")}>
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-2xl text-xs font-bold flex items-center gap-2 animate-in fade-in slide-in-from-bottom-2 duration-200">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Hidden file input for Step 1 */}
      <input
        ref={fileInputRef}
        type="file"
        accept="video/*"
        className="hidden"
        onChange={handleFileChange}
      />

      {/* 1. Header component */}
      <UploadHeader
        title={title}
        fileName={fileName}
        fileSize={fileSize}
        onBack={() => router.push("/my-videos")}
      />

      {/* 2. Stepper component */}
      <div className="bg-white border-b border-slate-200 px-4 sm:px-8 lg:px-10 shrink-0">
        <UploadStepper
          activeStep={activeStep}
          selectedFile={selectedFile}
          videoKey={videoKey}
          onSelectStep={(st) => {
            if (st === 3) {
              handleProceedToStep3();
            } else {
              setActiveStep(st);
            }
          }}
        />
      </div>

      {/* 3. Main content area */}
      <main
        className={cn(
          "w-full px-4 sm:px-8 lg:px-10 flex-1 flex flex-col",
          activeStep === 1 ? "py-4 sm:py-6 justify-center" : "pt-6 pb-16"
        )}
      >
        {activeStep === 1 ? (
          <UploadStepOne
            selectedFile={selectedFile}
            fileName={fileName}
            fileSize={fileSize}
            isUploading={isUploading}
            uploadProgress={uploadProgress}
            uploadedBytes={uploadedBytes}
            totalBytes={totalBytes}
            statusText={statusText}
            uploadError={uploadError}
            isDragging={isDragging}
            isCompleted={isCompleted}
            fileInputRef={fileInputRef}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onSelectFileInput={() => fileInputRef.current?.click()}
            onProceedToStepTwo={() => setActiveStep(2)}
            onRetryUpload={handleRetryUpload}
            onResetFile={() => {
              setUploadError(null);
              setSubmitError(null);
              setSelectedFile(null);
              setFileName("");
              setFileSize(0);
              setVideoKey("");
              if (fileInputRef.current) {
                fileInputRef.current.value = "";
                fileInputRef.current.click();
              }
            }}
            onCancelUpload={handleCancelUpload}
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 xl:gap-10 items-start">
            {/* Cột trái: Form bước 2 hoặc xác nhận bước 3 */}
            <div className="w-full space-y-6">
              {activeStep === 2 ? (
                <UploadStepTwo
                  title={title}
                  onTitleChange={handleTitleChange}
                  videoSlug={videoSlug}
                  onSlugChange={(val) => {
                    setIsSlugEditedManually(true);
                    setVideoSlug(cleanInputSlug(val));
                    setFormFieldErrors((prev) => ({ ...prev, slug: "" }));
                  }}
                  onAutoGenerateSlug={() => {
                    setIsSlugEditedManually(false);
                    setVideoSlug(toSlug(title));
                    setFormFieldErrors((prev) => ({ ...prev, slug: "" }));
                  }}
                  userSlug={userSlug}
                  description={description}
                  onDescriptionChange={setDescription}
                  contentCategoryId={contentCategoryId}
                  onCategoryChange={(id) => {
                    setContentCategoryId(id);
                    setFormFieldErrors((prev) => ({ ...prev, category: "" }));
                  }}
                  selectedCategory={selectedCategory}
                  selectedCategoryColor={selectedCategoryColor}
                  categories={categories}
                  isLoadingCategories={isLoadingCategories}
                  isCategoryDropdownOpen={isCategoryDropdownOpen}
                  setIsCategoryDropdownOpen={setIsCategoryDropdownOpen}
                  categoryDropdownRef={categoryDropdownRef}
                  duration={duration}
                  thumbnailKey={thumbnailKey}
                  thumbnailPreviewUrl={thumbnailPreviewUrl}
                  selectedThumbnailFile={selectedThumbnailFile}
                  isUploadingThumbnail={isUploadingThumbnail}
                  thumbnailInputRef={thumbnailInputRef}
                  onThumbnailChange={handleThumbnailChange}
                  onRemoveThumbnail={() => {
                    setThumbnailKey("");
                    setSelectedThumbnailFile(null);
                    setThumbnailPreviewUrl("");
                    setFormFieldErrors((prev) => ({
                      ...prev,
                      thumbnail: "Ảnh bìa là bắt buộc. Vui lòng chọn ảnh từ máy hoặc nhấn 'Lấy ảnh bìa' trên video.",
                    }));
                  }}
                  sourceType={sourceType}
                  onSourceTypeChange={setSourceType}
                  availableSourceTypes={availableSourceTypes}
                  seriesId={seriesId}
                  onSeriesChange={setSeriesId}
                  selectedSeries={selectedSeries}
                  mySeries={mySeries}
                  isLoadingSeries={isLoadingSeries}
                  isSeriesDropdownOpen={isSeriesDropdownOpen}
                  setIsSeriesDropdownOpen={setIsSeriesDropdownOpen}
                  seriesDropdownRef={seriesDropdownRef}
                  sortOrder={sortOrder}
                  onSortOrderChange={(val) => {
                    setSortOrder(val);
                    if (val > 0) {
                      setFormFieldErrors((prev) => ({ ...prev, sortOrder: "" }));
                    }
                  }}
                  enableAiSubtitles={enableAiSubtitles}
                  onToggleAiSubtitles={setEnableAiSubtitles}
                  formFieldErrors={formFieldErrors}
                  onBackToStepOne={() => setActiveStep(1)}
                  onProceedToStepThree={handleProceedToStep3}
                />
              ) : (
                <UploadStepThree
                  title={title}
                  duration={duration}
                  description={description}
                  selectedCategory={selectedCategory}
                  selectedCategoryColor={selectedCategoryColor}
                  selectedSeries={selectedSeries}
                  sortOrder={sortOrder}
                  sourceType={sourceType}
                  availableSourceTypes={availableSourceTypes}
                  fileName={fileName}
                  fileSize={fileSize}
                  videoKey={videoKey}
                  thumbnailKey={thumbnailKey}
                  selectedThumbnailFile={selectedThumbnailFile}
                  thumbnailPreviewUrl={thumbnailPreviewUrl}
                  enableAiSubtitles={enableAiSubtitles}
                  userSlug={userSlug}
                  userFullName={userFullName}
                  videoSlug={videoSlug}
                  submitError={submitError}
                  isSubmitting={isSubmitting}
                  uploadProgress={uploadProgress}
                  uploadedBytes={uploadedBytes}
                  totalBytes={totalBytes}
                  statusText={statusText}
                  onBackToStepTwo={() => setActiveStep(2)}
                  onSubmit={handleSubmitVideo}
                  onCancelUpload={handleCancelUpload}
                  onCopySlug={handleCopySlug}
                />
              )}
            </div>

            {/* Cột phải: Video preview player */}
            <UploadVideoPreview
              videoPreviewUrl={videoPreviewUrl}
              videoPlaybackError={videoPlaybackError}
              setVideoPlaybackError={setVideoPlaybackError}
              thumbnailPreviewUrl={thumbnailPreviewUrl}
              thumbnailKey={thumbnailKey}
              duration={duration}
              fileName={fileName}
              fileSize={fileSize}
              title={title}
              videoKey={videoKey}
              isSubmitting={isSubmitting}
              isUploading={isUploading}
              uploadProgress={uploadProgress}
              isCompleted={isCompleted}
              submitError={submitError}
              videoPlayerRef={videoPlayerRef}
              previewFileInputRef={previewFileInputRef}
              onCaptureFrame={handleCaptureFrame}
              onSelectVideoFile={handleSelectVideoFile}
              setIsPlaying={setIsPlaying}
            />
          </div>
        )}
      </main>
    </div>
  );
}

export default function UploadPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center text-slate-400 text-xs">
          Đang tải trang chi tiết video...
        </div>
      }
    >
      <UploadDetailsContent />
    </Suspense>
  );
}
