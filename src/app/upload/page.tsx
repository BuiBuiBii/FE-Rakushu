"use client";

import React, { useState, useEffect, useRef, useMemo, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Copy,
  Check,
  CheckCircle2,
  AlertCircle,
  Loader2,
  RotateCcw,
  FileVideo,
  Sparkles,
  Upload,
  Image as ImageIcon,
  Clock,
  ShieldCheck,
  Lock,
  ChevronRight,
  Send,
  Link2,
  Hash,
  Sliders,
  Tag,
  FolderKanban,
  X,
  ExternalLink,
  Layers,
  Play,
  Pause,
  Camera,
  Volume2,
  VolumeX,
  ChevronDown,
} from "lucide-react";
import { LogoIcon } from "@/components/ui/logo";
import { storageApi, videoApi, profileApi, getAccessToken, seriesApi } from "@/api";
import { ContentCategoryItem } from "@/types/profile";
import { CreateVideoRequest } from "@/types/video-api";
import { SeriesResponse } from "@/types/series";
import { cn } from "@/lib/utils";
import { toSlug, cleanInputSlug, generateVideoSlug } from "@/lib/slug";

function formatBytes(bytes: number, decimals = 1): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}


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
    // mm:ss -> hh:mm:ss (Ví dụ: 03:49 -> 00:03:49)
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

function parseApiError(err: any): string {
  if (!err) return "Đã xảy ra lỗi không xác định.";

  const response = err.response;
  if (!response) {
    return err.message || "Không thể kết nối đến máy chủ. Vui lòng kiểm tra lại kết nối mạng!";
  }

  const status = response.status;
  const statusText = response.statusText || "";
  const data = response.data;

  const header = `[HTTP ${status}${statusText ? ` - ${statusText}` : ""}]`;

  if (!data) {
    return `${header}: Máy chủ không trả về thông điệp chi tiết.`;
  }

  if (typeof data === "string" && data.trim()) {
    return `${header}: ${data.trim()}`;
  }

  if (Array.isArray(data)) {
    const list = data.map((item) => {
      if (typeof item === "string") return `• ${item}`;
      if (item && typeof item === "object") {
        return `• ${item.description || item.message || item.error || JSON.stringify(item)}`;
      }
      return `• ${String(item)}`;
    });
    return `${header} Chi tiết các lỗi:\n\n${list.join("\n")}`;
  }

  if (typeof data === "object") {
    // 1. Kiểm tra ASP.NET ValidationProblemDetails (errors dictionary: { Field: ["error 1", "error 2"] })
    if (data.errors) {
      if (typeof data.errors === "object" && !Array.isArray(data.errors)) {
        const errorLines: string[] = [];
        for (const [field, msgs] of Object.entries(data.errors)) {
          if (Array.isArray(msgs)) {
            errorLines.push(`• Trường '${field}': ${msgs.join("; ")}`);
          } else if (typeof msgs === "string") {
            errorLines.push(`• Trường '${field}': ${msgs}`);
          } else {
            errorLines.push(`• Trường '${field}': ${JSON.stringify(msgs)}`);
          }
        }
        if (errorLines.length > 0) {
          const titleMsg = data.title || "Dữ liệu gửi lên máy chủ không hợp lệ:";
          return `${header}: ${titleMsg}\n\n${errorLines.join("\n")}`;
        }
      } else if (Array.isArray(data.errors)) {
        const errorLines = data.errors.map((msg: any) => `• ${typeof msg === "string" ? msg : JSON.stringify(msg)}`);
        return `${header}: ${data.title || "Dữ liệu không hợp lệ:"}\n\n${errorLines.join("\n")}`;
      }
    }

    // 2. detail / message / title
    const mainMsg = data.detail || data.message || data.title;
    if (mainMsg && typeof mainMsg === "string") {
      const otherKeys = Object.keys(data).filter(
        (k) => !["type", "status", "traceId", "detail", "message", "title"].includes(k)
      );
      if (otherKeys.length > 0) {
        const extra = otherKeys.map((k) => `• ${k}: ${JSON.stringify(data[k])}`).join("\n");
        return `${header}: ${mainMsg}\n\nChi tiết:\n${extra}`;
      }
      return `${header}: ${mainMsg}`;
    }

    try {
      return `${header}:\n${JSON.stringify(data, null, 2)}`;
    } catch {
      // ignore
    }
  }

  return `${header}: Yêu cầu không hợp lệ (Bad Request).`;
}

const FALLBACK_CATEGORIES: ContentCategoryItem[] = [
  { id: "e1e2d832-8495-46aa-a39c-535dbe1c9001", code: "ENTERTAINMENT", name: "Anime & Giải trí", japaneseName: "アニメ・娯楽", themeColor: "#E8A33D" },
  { id: "e1e2d832-8495-46aa-a39c-535dbe1c9002", code: "LEARNING", name: "Học tập & Tin tức NHK", japaneseName: "学習・NHKニュース", themeColor: "#2E90D9" },
  { id: "e1e2d832-8495-46aa-a39c-535dbe1c9003", code: "TRAVEL", name: "Du lịch & Đời sống Nhật", japaneseName: "旅行・生活", themeColor: "#10B981" },
  { id: "e1e2d832-8495-46aa-a39c-535dbe1c9004", code: "BUSINESS", name: "Kinh doanh & Công việc", japaneseName: "ビジネス・仕事", themeColor: "#5B8267" },
  { id: "e1e2d832-8495-46aa-a39c-535dbe1c9005", code: "CULTURE", name: "Văn hóa & Lịch sử Nhật Bản", japaneseName: "伝統文化・歴史", themeColor: "#E86A92" },
  { id: "e1e2d832-8495-46aa-a39c-535dbe1c9006", code: "DAILY", name: "Giao tiếp đời sống hàng ngày", japaneseName: "日常会話", themeColor: "#7C3AED" },
];

/**
 * Lấy mã màu thể loại nội dung theo thiết lập của Curator (themeColor / badgeColor)
 * Kèm bảng màu dự phòng hài hòa nếu thể loại chưa gán màu
 */
const getCategoryColor = (category?: ContentCategoryItem | null): string => {
  if (!category) return "#5B8267";
  if (category.themeColor && category.themeColor.trim()) return category.themeColor.trim();
  if (category.badgeColor && category.badgeColor.trim()) return category.badgeColor.trim();

  const palette = [
    "#5B8267", // Matcha (Xanh lá trà)
    "#2E90D9", // Aoi (Xanh da trời)
    "#E8A33D", // Yamabuki (Vàng mật ong)
    "#E86A92", // Sakura (Hồng hoa anh đào)
    "#7C3AED", // Kikyou (Tím hoa chuông)
    "#E11D48", // Akane (Đỏ thắm)
    "#10B981", // Moegi (Xanh lục bảo)
    "#0D9488", // Asagi (Xanh ngọc)
    "#475569", // Sumiiro (Xám than)
  ];
  const str = category.code || category.name || category.id || "";
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  return palette[Math.abs(hash) % palette.length];
};

const SOURCE_TYPES = [
  { value: "UploadedByLearner", label: "Tải lên trực tiếp bởi học viên (UploadedByLearner)" },
  { value: "ImportedFromExternal", label: "Nhập từ nguồn bên ngoài (ImportedFromExternal - YouTube, URL...)" },
  { value: "Curated", label: "Nội dung tuyển chọn (Curated)" },
];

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

  // Form states mapping theo đúng schema POST /api/videos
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
  const [isMuted, setIsMuted] = useState<boolean>(true);
  const videoPlayerRef = useRef<HTMLVideoElement | null>(null);
  const previewFileInputRef = useRef<HTMLInputElement | null>(null);

  // Copy state & toast
  const [copiedKey, setCopiedKey] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Active wizard step: 1: Tải file lên, 2: Điền thông tin video, 3: Xác nhận & Gửi kiểm duyệt
  const [activeStep, setActiveStep] = useState<1 | 2 | 3>(1);

  // Dropdown thể loại tùy chỉnh có màu sắc curator
  const [isCategoryDropdownOpen, setIsCategoryDropdownOpen] = useState<boolean>(false);
  const categoryDropdownRef = useRef<HTMLDivElement | null>(null);

  // Dropdown Series tùy chỉnh tương tự thể loại nội dung
  const [isSeriesDropdownOpen, setIsSeriesDropdownOpen] = useState<boolean>(false);
  const seriesDropdownRef = useRef<HTMLDivElement | null>(null);

  // Series đang được chọn
  const selectedSeries = useMemo(() => {
    return mySeries.find((s) => s.id === seriesId) || null;
  }, [mySeries, seriesId]);

  // Thể loại đang được chọn & mã màu curator
  const selectedCategory = useMemo(() => {
    return categories.find((c) => c.id === contentCategoryId) || null;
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

  // Nếu là learner (hoặc chưa phải curator / admin) thì không hiện mục Curated
  const isCuratorOrAdmin = userRole.includes("curator") || userRole.includes("admin");
  const availableSourceTypes = isCuratorOrAdmin
    ? SOURCE_TYPES
    : SOURCE_TYPES.filter((st) => st.value !== "Curated");

  // Nếu người dùng là learner nhưng sourceType đang để Curated thì tự chuyển về UploadedByLearner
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

  // Tự động sinh videoSlug khi title thay đổi nếu người dùng chưa sửa slug thủ công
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

  // Tự động tạo URL xem trước video từ selectedFile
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

  const handleTogglePlay = () => {
    if (!videoPlayerRef.current) return;
    if (videoPlayerRef.current.paused) {
      videoPlayerRef.current.play().catch((err) => {
        console.warn("Không thể tự động phát video:", err);
      });
    } else {
      videoPlayerRef.current.pause();
    }
  };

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
        showToast("Đã trích xuất khung hình video làm ảnh bìa!");
      }, "image/jpeg", 0.92);
    } catch (err) {
      console.warn("Lỗi khi chụp khung hình:", err);
    }
  };

  // 1. Khi chọn hoặc kéo thả tệp video ở bước 1:
  // CHỈ lưu trữ tệp, đọc metadata (tên, dung lượng, thời lượng, tiêu đề),
  // KHÔNG gọi presignUrl hay multipart upload tại đây!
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
    setVideoKey(""); // Chưa upload S3
    setUploadError(null);
    setIsCompleted(false);

    const cleanTitle = file.name.replace(/\.[^/.]+$/, "");
    setTitle(cleanTitle);
    setVideoSlug(toSlug(cleanTitle));

    // Đo thời lượng video cục bộ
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

  // Tải ảnh bìa lên S3 (Chỉ chạy khi ấn xác nhận ở bước 3)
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

  // Tải video lên S3 qua Presigned URL & Multipart (Chỉ chạy khi ấn xác nhận ở bước 3)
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
      // Đặt lại lỗi và mở lại hộp thoại chọn tệp tại Bước 1 (không nhảy sang Bước 3)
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

  const handleCopyKey = () => {
    if (!videoKey) return;
    navigator.clipboard.writeText(videoKey);
    setCopiedKey(true);
    showToast("Đã sao chép mã khóa S3 vào bộ nhớ tạm!");
    setTimeout(() => setCopiedKey(false), 2000);
  };

  // Kiểm tra tính hợp lệ của toàn bộ thông tin bài học trước khi chuyển bước hoặc tải S3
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

  // Chuyển sang Bước 3: BẮT BUỘC ĐIỀN ĐỦ THÔNG TIN MỚI ĐƯỢC CHUYỂN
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

  // Submit API POST /api/videos:
  // CHỈ TẠI ĐÂY (khi vào bước 3 và ấn xác nhận), presigned URL và multipart upload mới chạy!
  const handleSubmitVideo = async () => {
    // 0. VALIDATE TOÀN BỘ DỮ LIỆU ĐẦU VÀO TRƯỚC KHI TẢI LÊN S3
    // Tuyệt đối không cho phép Multipart upload S3 chạy nếu còn thiếu hoặc sai trường thông tin!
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
      // 1. Tải thumbnail lên S3 nếu người dùng đã chọn ảnh bìa mới
      if (selectedThumbnailFile && !activeThumbnailKey) {
        setStatusText("Đang tải ảnh bìa lên S3...");
        activeThumbnailKey = await performUploadThumbnailFile(selectedThumbnailFile);
      }

      // 2. Tải video lên S3 qua Presigned URL / Multipart nếu chưa upload
      if (!activeVideoKey && selectedFile) {
        activeVideoKey = await performUploadVideoFile(selectedFile);
      }

      if (!activeVideoKey) {
        throw new Error("Không lấy được khóa lưu trữ (storage key) của video sau khi tải lên.");
      }

      // 3. Chuẩn hóa và làm sạch dữ liệu trước khi gửi để tránh lỗi 400 Bad Request
      setStatusText("Đang tạo video bài học và gửi kiểm duyệt...");
      const formattedDuration = formatToTimeSpan(duration);
      const finalThumbnailKey = (activeThumbnailKey && activeThumbnailKey.trim()) || activeVideoKey;
      const cleanDescription = description.trim() || title.trim();
      const currentVideoSlug = (videoSlug.trim() || toSlug(title)).toLowerCase();
      const currentUserSlug = (userSlug || toSlug(userFullName) || "user").toLowerCase();
      const cleanSlug = `${currentUserSlug}/${currentVideoSlug}`;

      // Xác thực GUID cho seriesId và contentCategoryId nếu có
      const guidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
      const validSeriesId = seriesId.trim() && guidRegex.test(seriesId.trim()) ? seriesId.trim() : undefined;
      const finalCategoryId = contentCategoryId.trim() && guidRegex.test(contentCategoryId.trim())
        ? contentCategoryId.trim()
        : (contentCategoryId.trim() || (categories.length > 0 ? categories[0].id : FALLBACK_CATEGORIES[0].id));

      // Chuẩn hóa sourceType theo đúng enum backend VideoSource:
      // Curated = 1, UploadedByLearner = 2, ImportedFromExternal = 3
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

      console.log("Submitting CreateVideoRequest payload:", payload);

      await videoApi.createVideo(payload);

      // CHỈ KHI API TẠO BÀI HỌC THÀNH CÔNG THÌ MỚI ĐÁNH DẤU COMPLETE!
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
      // Đảm bảo không để trạng thái complete nếu gặp lỗi!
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

  return (
    <div className={cn("min-h-screen bg-[#f8fafc] text-slate-900 font-sans flex flex-col", activeStep > 1 && "pb-16")}>
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-2xl text-xs font-bold flex items-center gap-2 animate-in fade-in slide-in-from-bottom-2 duration-200">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* 1. Sticky Header Bar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 sm:px-8 lg:px-10 py-3.5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/my-videos"
            className="p-1.5 rounded-full hover:bg-slate-100 text-slate-500 hover:text-slate-900 transition-colors shrink-0"
            title="Quay lại danh sách video"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>

          <div className="w-7 h-7 shrink-0">
            <LogoIcon className="w-full h-full" />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight truncate">
                {activeStep === 1
                  ? "Tải video lên"
                  : title || fileName}
              </h1>
            </div>
            <p className="text-[11px] text-slate-500 truncate hidden sm:block">
              {activeStep === 1
                ? "Tải lên tệp video bài học tiếng Nhật của bạn"
                : `Tệp: ${fileName} • ${fileSize > 0 ? formatBytes(fileSize) : "Sẵn sàng"}`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {activeStep > 1 && (
            <button
              type="button"
              onClick={() => {
                showToast("Đã lưu bản nháp thông tin video vào bộ nhớ tạm!");
              }}
              className="px-3.5 py-1.5 rounded-full border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-all cursor-pointer"
            >
              Lưu nháp
            </button>
          )}

          {activeStep === 1 ? (
            selectedFile || videoKey ? (
              <button
                type="button"
                onClick={() => setActiveStep(2)}
                className="inline-flex items-center gap-1.5 px-5 py-1.5 rounded-full bg-[#5B8267] text-white text-xs font-bold hover:bg-[#4a6b54] transition-all shadow-xs active:scale-95 cursor-pointer"
              >
                <span>Tiếp tục</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            ) : null
          ) : activeStep === 2 ? (
            <button
              type="button"
              onClick={handleProceedToStep3}
              className="inline-flex items-center gap-1.5 px-5 py-1.5 rounded-full bg-[#5B8267] text-white text-xs font-bold hover:bg-[#4a6b54] transition-all shadow-xs active:scale-95 cursor-pointer"
            >
              <span>Tiếp theo</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleSubmitVideo}
              className="inline-flex items-center gap-1.5 px-5 py-1.5 rounded-full bg-[#5B8267] text-white text-xs font-bold hover:bg-[#4a6b54] transition-all shadow-xs active:scale-95 cursor-pointer disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>{uploadProgress > 0 && uploadProgress < 100 ? `Đang tải (${uploadProgress}%)...` : "Đang gửi..."}</span>
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" />
                  <span>Gửi kiểm duyệt</span>
                </>
              )}
            </button>
          )}
        </div>
      </header>

      {/* 2. Stepper Tabs (3 Bước kéo dài và cân bằng đối xứng) */}
      <div className="bg-white border-b border-slate-200 px-4 sm:px-8 lg:px-10 shrink-0">
        <div className="w-full flex items-center gap-2 sm:gap-4 text-xs font-bold py-2.5">
          {/* BƯỚC 1: TẢI VIDEO LÊN */}
          <button
            type="button"
            onClick={() => setActiveStep(1)}
            className={cn(
              "flex-1 flex items-center justify-center gap-2 sm:gap-2.5 py-2 px-2 sm:px-4 rounded-xl border-b-2 transition-all cursor-pointer text-center",
              activeStep === 1
                ? "border-[#5B8267] text-[#5B8267] bg-[#5B8267]/5 font-extrabold"
                : activeStep > 1
                  ? "border-emerald-500/60 text-slate-700 hover:bg-slate-50"
                  : "border-transparent text-slate-400 hover:text-slate-600 hover:bg-slate-50"
            )}
          >
            <span
              className={cn(
                "w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-mono shrink-0",
                activeStep === 1
                  ? "bg-[#5B8267] text-white font-bold shadow-xs"
                  : activeStep > 1
                    ? "bg-emerald-500 text-white"
                    : "bg-slate-100 text-slate-500"
              )}
            >
              {activeStep > 1 ? <Check className="w-3 h-3 stroke-[3]" /> : "1"}
            </span>
            <span className="truncate">1. Chọn video</span>
          </button>

          <ChevronRight className="w-4 h-4 text-slate-300 shrink-0 hidden sm:block" />

          {/* BƯỚC 2: ĐIỀN THÔNG TIN VIDEO */}
          <button
            type="button"
            onClick={() => {
              if (!selectedFile && !videoKey) {
                showToast("Vui lòng chọn tệp video trước.");
                return;
              }
              setActiveStep(2);
            }}
            className={cn(
              "flex-1 flex items-center justify-center gap-2 sm:gap-2.5 py-2 px-2 sm:px-4 rounded-xl border-b-2 transition-all cursor-pointer text-center",
              activeStep === 2
                ? "border-[#5B8267] text-[#5B8267] bg-[#5B8267]/5 font-extrabold"
                : activeStep > 2
                  ? "border-emerald-500/60 text-slate-700 hover:bg-slate-50"
                  : "border-transparent text-slate-400 hover:text-slate-600 hover:bg-slate-50"
            )}
          >
            <span
              className={cn(
                "w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-mono shrink-0",
                activeStep === 2
                  ? "bg-[#5B8267] text-white font-bold shadow-xs"
                  : activeStep > 2
                    ? "bg-emerald-500 text-white"
                    : "bg-slate-100 text-slate-500"
              )}
            >
              {activeStep > 2 ? <Check className="w-3 h-3 stroke-[3]" /> : "2"}
            </span>
            <span className="truncate">2. Điền thông tin video</span>
          </button>

          <ChevronRight className="w-4 h-4 text-slate-300 shrink-0 hidden sm:block" />

          {/* BƯỚC 3: XÁC NHẬN VÀ GỬI VIDEO KIỂM DUYỆT */}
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
              "flex-1 flex items-center justify-center gap-2 sm:gap-2.5 py-2 px-2 sm:px-4 rounded-xl border-b-2 transition-all cursor-pointer text-center",
              activeStep === 3
                ? "border-[#5B8267] text-[#5B8267] bg-[#5B8267]/5 font-extrabold"
                : "border-transparent text-slate-400 hover:text-slate-600 hover:bg-slate-50"
            )}
          >
            <span
              className={cn(
                "w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-mono shrink-0",
                activeStep === 3
                  ? "bg-[#5B8267] text-white font-bold shadow-xs"
                  : "bg-slate-100 text-slate-500"
              )}
            >
              3
            </span>
            <span className="truncate">3. Xác nhận &amp; Gửi video kiểm duyệt</span>
          </button>
        </div>
      </div>

      {/* 3. Main Content Area */}
      <main className={cn(
        "w-full px-4 sm:px-8 lg:px-10 flex-1 flex flex-col",
        activeStep === 1 ? "py-4 sm:py-6 justify-center" : "pt-6 pb-16"
      )}>
        {activeStep === 1 ? (
          /* ======================================================== */
          /* BƯỚC 1: TRANG TẢI VIDEO LÊN */
          /* ======================================================== */
          <div className="w-full max-w-5xl mx-auto my-auto animate-fadeIn">
            <input
              ref={fileInputRef}
              type="file"
              accept="video/*"
              className="hidden"
              onChange={handleFileChange}
            />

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
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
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
                        {!isCompleted && (
                          <div className="pt-1">
                            <button
                              type="button"
                              onClick={handleCancelUpload}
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
                            onClick={handleRetryUpload}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition-colors cursor-pointer shadow-xs"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Thử lại</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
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
                            className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-100 transition-colors cursor-pointer"
                          >
                            Chọn video khác
                          </button>
                        </div>
                      </div>
                    ) : selectedFile ? (
                      /* Trạng thái đã chọn tệp: sẵn sàng chuyển sang bước 2 */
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
                            onClick={() => setActiveStep(2)}
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#5B8267] hover:bg-[#4a6b54] text-white text-xs font-bold shadow-md transition-all active:scale-95 cursor-pointer"
                          >
                            <span>Tiếp tục điền thông tin</span>
                            <ChevronRight className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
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
                          onClick={() => fileInputRef.current?.click()}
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
        ) : (
          /* ======================================================== */
          /* BƯỚC 2 & 3: FORM ĐIỀN THÔNG TIN ĐẦY ĐỦ CHO POST /api/videos */
          /* ======================================================== */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 xl:gap-10 items-start">
            {/* CỘT TRÁI: FORM ĐIỀN THÔNG TIN */}
            <div className="lg:col-span-7 xl:col-span-8 space-y-6">
              {activeStep === 2 ? (
                <>
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                        Bước 2: Điền thông tin video
                      </h2>
                      <p className="text-xs text-slate-500 mt-1">
                        Điền đầy đủ các thông tin của video theo chuẩn hệ thống Rakushu trước khi gửi kiểm duyệt.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setActiveStep(1)}
                      className="text-xs text-slate-500 hover:text-slate-900 inline-flex items-center gap-1 font-semibold p-1.5 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Đổi tệp video khác</span>
                    </button>
                  </div>

                  {/* 1. Tiêu đề video (title - bắt buộc) */}
                  <div
                    className={cn(
                      "space-y-1.5 p-4 rounded-2xl bg-white border transition-all shadow-xs",
                      formFieldErrors.title
                        ? "border-rose-400 ring-2 ring-rose-400/20 bg-rose-50/10"
                        : "border-slate-200 focus-within:border-[#5B8267] focus-within:ring-2 focus-within:ring-[#5B8267]/20"
                    )}
                  >
                    <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                      <span className="flex items-center gap-1.5">
                        <span>Tiêu đề video</span>
                        <span className="text-rose-500 font-extrabold">*</span>
                      </span>
                      <span className="font-mono text-[11px] text-slate-400">
                        {title.length}/150
                      </span>
                    </div>
                    <input
                      type="text"
                      maxLength={150}
                      value={title}
                      onChange={(e) => handleTitleChange(e.target.value)}
                      placeholder="Thêm tiêu đề mô tả nội dung video của bạn..."
                      className="w-full bg-transparent text-sm sm:text-base font-semibold text-slate-900 focus:outline-none placeholder:text-slate-400"
                    />
                    {formFieldErrors.title ? (
                      <span className="text-[11px] font-semibold text-rose-600 flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{formFieldErrors.title}</span>
                      </span>
                    ) : (
                      <span className="text-[11px] text-slate-500 block">
                        Tiêu đề rõ ràng giúp học viên dễ dàng tìm thấy và bắt đầu học tập.
                      </span>
                    )}
                  </div>

                  {/* 2. Đường dẫn định danh (slug) */}
                  <div
                    className={cn(
                      "space-y-1.5 p-4 rounded-2xl bg-white border transition-all shadow-xs",
                      formFieldErrors.slug
                        ? "border-rose-400 ring-2 ring-rose-400/20 bg-rose-50/10"
                        : "border-slate-200 focus-within:border-[#5B8267] focus-within:ring-2 focus-within:ring-[#5B8267]/20"
                    )}
                  >
                    <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                      <span className="flex items-center gap-1.5">
                        <Link2 className="w-3.5 h-3.5 text-slate-500" />
                        <span>Đường dẫn slug (URL identifier)</span>
                        <span className="text-rose-500 font-extrabold">*</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setIsSlugEditedManually(false);
                          setVideoSlug(toSlug(title));
                          setFormFieldErrors((prev) => ({ ...prev, slug: "" }));
                        }}
                        className="text-[11px] text-[#5B8267] hover:underline font-semibold"
                      >
                        Tự động sinh từ tiêu đề
                      </button>
                    </div>
                    <div className="flex items-center gap-1.5 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200">
                      <span className="text-xs text-slate-400 font-mono select-none whitespace-nowrap">
                        rakushu.jp/video/
                      </span>
                      {/* Tên người dùng làm xám, không thể sửa, mặc định lấy full name của user */}
                      <span
                        className="inline-flex items-center text-xs font-mono font-medium text-slate-500 bg-slate-200/80 px-2 py-0.5 rounded border border-slate-300/70 select-none cursor-not-allowed whitespace-nowrap"
                        title="Tên người dùng cố định theo họ tên tài khoản của bạn"
                      >
                        {userSlug || "user"}
                      </span>
                      <span className="text-xs text-slate-400 font-mono select-none font-bold">
                        /
                      </span>
                      <input
                        type="text"
                        value={videoSlug}
                        onChange={(e) => {
                          setIsSlugEditedManually(true);
                          setVideoSlug(cleanInputSlug(e.target.value));
                          setFormFieldErrors((prev) => ({ ...prev, slug: "" }));
                        }}
                        onBlur={() => {
                          setVideoSlug((prev) => prev.replace(/-+$/g, ""));
                        }}
                        placeholder="ten-video-slug"
                        className="w-full bg-transparent text-xs font-mono font-medium text-slate-800 focus:outline-none placeholder:text-slate-400"
                      />
                    </div>
                    {formFieldErrors.slug ? (
                      <span className="text-[11px] font-semibold text-rose-600 flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{formFieldErrors.slug}</span>
                      </span>
                    ) : (
                      <span className="text-[11px] text-slate-400 block">
                        Tên người dùng được cố định để tránh trùng lặp. Bạn chỉ cần tùy chỉnh đường dẫn cho video bài học.
                      </span>
                    )}
                  </div>

                  {/* 3. Mô tả video (description) */}
                  <div className="space-y-1.5 p-4 rounded-2xl bg-white border border-slate-200 focus-within:border-[#5B8267] focus-within:ring-2 focus-within:ring-[#5B8267]/20 transition-all shadow-xs">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                      <span>Mô tả video</span>
                      <span className="font-mono text-[11px] text-slate-400">
                        {description.length}/5000
                      </span>
                    </div>
                    <textarea
                      rows={4}
                      maxLength={5000}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Giới thiệu nội dung video, từ vựng trọng tâm, điểm ngữ pháp hoặc bối cảnh giao tiếp trong bài..."
                      className="w-full bg-transparent text-xs sm:text-sm text-slate-900 focus:outline-none placeholder:text-slate-400 resize-none leading-relaxed"
                    />
                  </div>

                  {/* 4. Thể loại nội dung (contentCategoryId) & Thời lượng (duration) */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                    {/* Thể loại */}
                    <div
                      style={
                        selectedCategory
                          ? {
                              borderColor: `${selectedCategoryColor}40`,
                            }
                          : undefined
                      }
                      className={cn(
                        "sm:col-span-8 space-y-1.5 p-4 rounded-2xl bg-white border shadow-xs transition-all",
                        formFieldErrors.category
                          ? "border-rose-400 ring-2 ring-rose-400/20 bg-rose-50/10"
                          : "border-slate-200"
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                          <Tag
                            className="w-3.5 h-3.5 transition-colors"
                            style={{ color: selectedCategory ? selectedCategoryColor : "#5B8267" }}
                          />
                          <span>Thể loại nội dung</span>
                          <span className="text-rose-500 font-extrabold">*</span>
                        </span>
                        {isLoadingCategories && (
                          <span className="text-[10px] text-slate-400 flex items-center gap-1 font-mono">
                            <Loader2 className="w-3 h-3 animate-spin" /> Đang tải...
                          </span>
                        )}
                      </div>

                      {/* Dropdown thể loại cover màu sắc theo category */}
                      <div className="relative" ref={categoryDropdownRef}>
                        <button
                          type="button"
                          onClick={() => setIsCategoryDropdownOpen((prev) => !prev)}
                          style={
                            selectedCategory
                              ? {
                                  backgroundColor: `${selectedCategoryColor}18`,
                                  borderColor: `${selectedCategoryColor}60`,
                                  boxShadow: isCategoryDropdownOpen
                                    ? `0 0 0 3px ${selectedCategoryColor}30`
                                    : `0 2px 8px ${selectedCategoryColor}15`,
                                }
                              : undefined
                          }
                          className={cn(
                            "w-full rounded-xl px-3.5 py-2.5 text-xs font-semibold focus:outline-none transition-all duration-300 flex items-center justify-between gap-2 text-left cursor-pointer border",
                            selectedCategory
                              ? "hover:brightness-95"
                              : "bg-slate-50 hover:bg-slate-100/70 border-slate-200 text-slate-800",
                            isCategoryDropdownOpen && !selectedCategory && "ring-2 ring-slate-400 ring-offset-1"
                          )}
                        >
                          {selectedCategory ? (
                            <div className="flex items-center gap-2 min-w-0 flex-1">
                              {/* Badge cover màu sắc thể loại */}
                              <span
                                className="px-2.5 py-1 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 shadow-xs shrink-0"
                                style={{
                                  backgroundColor: selectedCategoryColor,
                                  color: "#ffffff",
                                }}
                              >
                                <Tag className="w-3 h-3" />
                                <span>{selectedCategory.name}</span>
                              </span>

                              {selectedCategory.japaneseName && (
                                <span
                                  className="text-[11px] font-semibold truncate px-2 py-0.5 rounded-md"
                                  style={{
                                    backgroundColor: `${selectedCategoryColor}22`,
                                    color: selectedCategoryColor,
                                  }}
                                >
                                  ({selectedCategory.japaneseName})
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="text-slate-400 font-normal">-- Chọn thể loại nội dung --</span>
                          )}
                          <ChevronDown
                            className={cn(
                              "w-4 h-4 transition-transform duration-200 shrink-0",
                              isCategoryDropdownOpen && "rotate-180"
                            )}
                            style={{ color: selectedCategory ? selectedCategoryColor : "#94a3b8" }}
                          />
                        </button>

                        {isCategoryDropdownOpen && (
                          <div className="absolute top-full left-0 right-0 mt-1.5 z-40 bg-white rounded-2xl shadow-xl border border-slate-200/90 p-1.5 space-y-1 max-h-64 overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
                            {categories.map((c) => {
                              const color = getCategoryColor(c);
                              const isSelected = c.id === contentCategoryId;

                              return (
                                <button
                                  key={c.id}
                                  type="button"
                                  onClick={() => {
                                    setContentCategoryId(c.id);
                                    setIsCategoryDropdownOpen(false);
                                    setFormFieldErrors((prev) => ({ ...prev, category: "" }));
                                  }}
                                  style={
                                    isSelected
                                      ? {
                                          backgroundColor: `${color}18`,
                                          borderColor: `${color}40`,
                                        }
                                      : undefined
                                  }
                                  className={cn(
                                    "w-full px-3 py-2.5 rounded-xl text-left text-xs flex items-center justify-between gap-2.5 transition-all cursor-pointer group border",
                                    isSelected
                                      ? "font-bold shadow-xs"
                                      : "border-transparent text-slate-700"
                                  )}
                                  onMouseEnter={(e) => {
                                    if (!isSelected) {
                                      (e.currentTarget as HTMLElement).style.backgroundColor = `${color}12`;
                                      (e.currentTarget as HTMLElement).style.borderColor = `${color}30`;
                                    }
                                  }}
                                  onMouseLeave={(e) => {
                                    if (!isSelected) {
                                      (e.currentTarget as HTMLElement).style.backgroundColor = "transparent";
                                      (e.currentTarget as HTMLElement).style.borderColor = "transparent";
                                    }
                                  }}
                                >
                                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                    <span
                                      className="w-3.5 h-3.5 rounded-full shrink-0 ring-2 ring-white shadow-xs transition-transform group-hover:scale-110"
                                      style={{ backgroundColor: color }}
                                    />
                                    <span
                                      className="truncate font-semibold"
                                      style={isSelected ? { color } : undefined}
                                    >
                                      {c.name}
                                    </span>
                                    {c.japaneseName && (
                                      <span
                                        className="text-[11px] truncate px-1.5 py-0.5 rounded font-medium"
                                        style={
                                          isSelected
                                            ? { backgroundColor: `${color}25`, color }
                                            : { color: "#64748b" }
                                        }
                                      >
                                        ({c.japaneseName})
                                      </span>
                                    )}
                                  </div>

                                  {isSelected && (
                                    <span
                                      className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 shadow-xs"
                                      style={{ backgroundColor: color, color: "#ffffff" }}
                                    >
                                      <Check className="w-3 h-3 stroke-[3]" />
                                    </span>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {formFieldErrors.category ? (
                        <span className="text-[11px] font-semibold text-rose-600 flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>{formFieldErrors.category}</span>
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-400 block">
                          Chọn danh mục phù hợp để xuất hiện trong thư viện đề xuất.
                        </span>
                      )}
                    </div>

                    {/* Thời lượng video (Khóa không cho chỉnh sửa, tự động đo từ file video) */}
                    <div className="sm:col-span-4 space-y-1.5 p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-[#5B8267]" />
                          <span>Thời lượng</span>
                        </span>
                        <span className="text-[10px] font-semibold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full flex items-center gap-1">
                          <Lock className="w-2.5 h-2.5 text-slate-400" />
                          Cố định
                        </span>
                      </div>
                      <div className="relative">
                        <input
                          type="text"
                          value={duration}
                          readOnly
                          tabIndex={-1}
                          title="Thời lượng được tự động nhận diện từ tệp video tải lên và không thể chỉnh sửa."
                          placeholder="00:00:00"
                          className="w-full bg-slate-100/90 border border-slate-200 rounded-xl pl-3 pr-8 py-2 text-xs font-mono font-bold text-slate-700 cursor-not-allowed select-none focus:outline-none"
                        />
                        <div className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
                          <Lock className="w-3.5 h-3.5" />
                        </div>
                      </div>
                      <span className="text-[10px] text-slate-400 block truncate">
                        Tự động đọc từ file video tải lên (hh:mm:ss)
                      </span>
                    </div>
                  </div>

                  {/* 5. Ảnh bìa video (Thumbnail - storageKeyOfThumbnail) */}
                  <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-3 shadow-xs">
                    <input
                      ref={thumbnailInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleThumbnailChange}
                    />

                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                          <ImageIcon className="w-3.5 h-3.5 text-[#5B8267]" />
                          <span>Hình thu nhỏ (Thumbnail)</span>
                        </span>
                        <span className="text-[11px] text-slate-500 block mt-0.5">
                          Tải lên ảnh bìa bắt mắt để thu hút người học nhấn vào bài học của bạn.
                        </span>
                      </div>

                      {(thumbnailKey || selectedThumbnailFile || thumbnailPreviewUrl) && (
                        <button
                          type="button"
                          onClick={() => {
                            setThumbnailKey("");
                            setSelectedThumbnailFile(null);
                            setThumbnailPreviewUrl("");
                          }}
                          className="text-[11px] text-rose-500 hover:text-rose-700 flex items-center gap-1 font-semibold cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                          <span>Gỡ ảnh bìa</span>
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                      {/* Box upload */}
                      <div
                        onClick={() => {
                          if (!isUploadingThumbnail) {
                            thumbnailInputRef.current?.click();
                          }
                        }}
                        className={cn(
                          "aspect-video rounded-xl border-2 border-dashed flex flex-col items-center justify-center p-4 transition-all cursor-pointer text-center",
                          thumbnailKey || selectedThumbnailFile
                            ? "border-[#5B8267]/40 bg-[#5B8267]/5"
                            : "border-slate-300 hover:border-slate-400 bg-slate-50 hover:bg-slate-100/70"
                        )}
                      >
                        {isUploadingThumbnail ? (
                          <div className="flex flex-col items-center gap-2">
                            <Loader2 className="w-6 h-6 animate-spin text-[#5B8267]" />
                            <span className="text-xs font-bold text-slate-600">Đang tải ảnh lên S3...</span>
                          </div>
                        ) : thumbnailPreviewUrl ? (
                          <div className="relative w-full h-full rounded-lg overflow-hidden flex items-center justify-center">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={thumbnailPreviewUrl}
                              alt="Thumbnail preview"
                              className="w-full h-full object-cover rounded-lg"
                            />
                            <div className="absolute inset-0 bg-black/40 opacity-0 hover:opacity-100 flex items-center justify-center transition-opacity rounded-lg">
                              <span className="px-3 py-1.5 rounded-lg bg-white/90 text-slate-900 text-xs font-bold shadow-md">
                                Đổi ảnh khác
                              </span>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className="w-10 h-10 rounded-full bg-white shadow-2xs flex items-center justify-center text-slate-500 mb-2">
                              <Upload className="w-5 h-5 text-[#5B8267]" />
                            </div>
                            <span className="text-xs font-bold text-slate-800">
                              Chọn ảnh bìa từ máy
                            </span>
                            <span className="text-[10px] text-slate-400 mt-0.5">
                              Định dạng JPG, PNG, WEBP (Tỉ lệ 16:9)
                            </span>
                          </>
                        )}
                      </div>

                      {/* Thông tin trạng thái ảnh bìa */}
                      <div className="flex flex-col justify-center space-y-2 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs">
                        <span className="font-bold text-slate-700 text-[11px] uppercase tracking-wider">
                          Trạng thái ảnh bìa:
                        </span>
                        {thumbnailKey || selectedThumbnailFile ? (
                          <div className="space-y-1.5">
                            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[11px]">
                              <Check className="w-3.5 h-3.5 stroke-[3]" />
                              <span>{thumbnailKey ? "Ảnh bìa đã tải lên" : "Ảnh bìa đã chọn"}</span>
                            </div>
                            <p className="text-[11px] text-slate-500">
                              Hình ảnh này sẽ được dùng làm ảnh đại diện cho bài học trên thư viện video.
                            </p>
                          </div>
                        ) : (
                          <p className="text-[11px] text-slate-500 leading-relaxed">
                            Chưa chọn ảnh bìa riêng. Hệ thống sẽ tự động trích xuất ảnh mặc định từ video của bạn.
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* 6. Nguồn video (sourceType) */}
                  <div className="space-y-1.5 p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
                    <span className="text-xs font-bold text-slate-800 block">
                      Nguồn video (Source Type)
                    </span>
                    <select
                      value={sourceType}
                      onChange={(e) => setSourceType(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/20 cursor-pointer"
                    >
                      {availableSourceTypes.map((st) => (
                        <option key={st.value} value={st.value}>
                          {st.label}
                        </option>
                      ))}
                    </select>
                    <span className="text-[10px] text-slate-400 block">
                      Định danh phân loại nguồn cấp của nội dung bài học.
                    </span>
                  </div>

                  {/* 7. Cài đặt bổ sung (Thứ tự hiển thị & Series ID) */}
                  <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-3 shadow-xs">
                    <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <Sliders className="w-3.5 h-3.5 text-[#5B8267]" />
                      <span>Cài đặt bổ sung (Tùy chọn)</span>
                    </span>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <label className="text-[11px] font-semibold text-slate-600 flex items-center gap-1.5">
                            <Layers className="w-3.5 h-3.5 text-[#5B8267]" />
                            <span>Chuỗi bài giảng (Series)</span>
                          </label>
                          <div className="flex items-center gap-2">
                            {isLoadingSeries && (
                              <span className="text-[10px] text-slate-400 flex items-center gap-1 font-mono">
                                <Loader2 className="w-3 h-3 animate-spin" /> Đang tải...
                              </span>
                            )}
                            <Link
                              href="/my-series"
                              target="_blank"
                              className="text-[10px] text-[#5B8267] hover:underline font-bold inline-flex items-center gap-0.5"
                            >
                              <span>Quản lý series</span>
                              <ExternalLink className="w-2.5 h-2.5" />
                            </Link>
                          </div>
                        </div>

                        {/* Dropdown Series phong cách cover giống Thể loại nội dung */}
                        <div className="relative" ref={seriesDropdownRef}>
                          <button
                            type="button"
                            onClick={() => setIsSeriesDropdownOpen((prev) => !prev)}
                            style={
                              selectedSeries
                                ? {
                                    backgroundColor: "#5B826718",
                                    borderColor: "#5B826760",
                                    boxShadow: isSeriesDropdownOpen
                                      ? "0 0 0 3px #5B826730"
                                      : "0 2px 8px #5B826715",
                                  }
                                : undefined
                            }
                            className={cn(
                              "w-full rounded-xl px-3.5 py-2.5 text-xs font-semibold focus:outline-none transition-all duration-300 flex items-center justify-between gap-2 text-left cursor-pointer border",
                              selectedSeries
                                ? "hover:brightness-95"
                                : "bg-slate-50 hover:bg-slate-100/70 border-slate-200 text-slate-800",
                              isSeriesDropdownOpen && !selectedSeries && "ring-2 ring-slate-400 ring-offset-1"
                            )}
                          >
                            {selectedSeries ? (
                              <div className="flex items-center gap-2 min-w-0 flex-1">
                                {/* Badge cover màu sắc series */}
                                <span
                                  className="px-2.5 py-1 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 shadow-xs shrink-0 bg-[#5B8267] text-white"
                                >
                                  <Layers className="w-3 h-3" />
                                  <span className="truncate max-w-[120px] sm:max-w-[160px]">{selectedSeries.name}</span>
                                </span>

                                {selectedSeries.japaneseName && (
                                  <span
                                    className="text-[11px] font-semibold truncate px-2 py-0.5 rounded-md bg-[#5B8267]/15 text-[#5B8267]"
                                  >
                                    ({selectedSeries.japaneseName})
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span className="text-slate-500 font-normal truncate">-- Không thuộc chuỗi bài (Video lẻ) --</span>
                            )}
                            <ChevronDown
                              className={cn(
                                "w-4 h-4 transition-transform duration-200 shrink-0",
                                isSeriesDropdownOpen && "rotate-180"
                              )}
                              style={{ color: selectedSeries ? "#5B8267" : "#94a3b8" }}
                            />
                          </button>

                          {isSeriesDropdownOpen && (
                            <div className="absolute top-full left-0 right-0 mt-1.5 z-40 bg-white rounded-2xl shadow-xl border border-slate-200/90 p-1.5 space-y-1 max-h-64 overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
                              {/* Tùy chọn 0: Video lẻ */}
                              <button
                                type="button"
                                onClick={() => {
                                  setSeriesId("");
                                  setIsSeriesDropdownOpen(false);
                                }}
                                className={cn(
                                  "w-full rounded-xl px-3 py-2 text-xs font-semibold flex items-center justify-between gap-2 text-left transition-colors cursor-pointer border border-transparent",
                                  !seriesId
                                    ? "bg-slate-100 text-slate-900 font-bold border-slate-200 shadow-2xs"
                                    : "hover:bg-slate-50 text-slate-700"
                                )}
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="w-2 h-2 rounded-full bg-slate-400 shrink-0" />
                                  <span className="truncate">-- Không thuộc chuỗi bài (Video lẻ) --</span>
                                </div>
                                {!seriesId && <Check className="w-3.5 h-3.5 text-slate-700 shrink-0" />}
                              </button>

                              {/* Danh sách các series */}
                              {mySeries.map((s) => {
                                const isSelected = s.id === seriesId;
                                return (
                                  <button
                                    key={s.id}
                                    type="button"
                                    onClick={() => {
                                      setSeriesId(s.id);
                                      setIsSeriesDropdownOpen(false);
                                    }}
                                    style={
                                      isSelected
                                        ? {
                                            backgroundColor: "#5B826718",
                                            borderColor: "#5B826740",
                                          }
                                        : undefined
                                    }
                                    className={cn(
                                      "w-full rounded-xl px-3 py-2 text-xs font-semibold flex items-center justify-between gap-2 text-left transition-colors cursor-pointer border border-transparent",
                                      isSelected
                                        ? "shadow-2xs text-[#5B8267]"
                                        : "hover:bg-slate-50 text-slate-700"
                                    )}
                                  >
                                    <div className="flex items-center gap-2 min-w-0 flex-1">
                                      <span
                                        className="px-2 py-0.5 rounded-md text-[11px] font-bold inline-flex items-center gap-1 shadow-2xs shrink-0"
                                        style={{
                                          backgroundColor: isSelected ? "#5B8267" : "#5B826720",
                                          color: isSelected ? "#ffffff" : "#5B8267",
                                        }}
                                      >
                                        <Layers className="w-3 h-3" />
                                        <span className="truncate max-w-[130px] sm:max-w-[170px]">{s.name}</span>
                                      </span>

                                      {s.japaneseName && (
                                        <span className="text-[11px] font-japanese font-medium text-slate-500 truncate">
                                          ({s.japaneseName})
                                        </span>
                                      )}
                                    </div>

                                    {isSelected && (
                                      <Check className="w-3.5 h-3.5 text-[#5B8267] stroke-[2.5] shrink-0" />
                                    )}
                                  </button>
                                );
                              })}

                              {mySeries.length === 0 && !isLoadingSeries && (
                                <div className="p-3 text-center text-xs text-slate-400">
                                  Chưa có chuỗi bài nào. Bạn có thể bấm &quot;Quản lý series&quot; để tạo mới.
                                </div>
                              )}
                            </div>
                          )}
                        </div>

                        {seriesId && !mySeries.some((s) => s.id === seriesId) && (
                          <input
                            type="text"
                            value={seriesId}
                            onChange={(e) => setSeriesId(e.target.value)}
                            placeholder="Hoặc nhập mã UUID chuỗi bài khác"
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-[11px] font-mono text-slate-600 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/20 mt-1"
                          />
                        )}
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <label className="text-[11px] font-semibold text-slate-600 block">
                            Thứ tự sắp xếp trong chuỗi (Sort Order) <span className="text-rose-500 font-extrabold">*</span>
                          </label>
                          <span className="text-[10px] text-slate-400 font-medium">Bắt đầu từ 1</span>
                        </div>
                        <input
                          type="number"
                          min={1}
                          value={sortOrder}
                          onChange={(e) => {
                            const val = e.target.value === "" ? 0 : parseInt(e.target.value, 10);
                            setSortOrder(isNaN(val) ? 0 : val);
                            if (!isNaN(val) && val > 0) {
                              setFormFieldErrors((prev) => ({ ...prev, sortOrder: "" }));
                            }
                          }}
                          className={cn(
                            "w-full bg-slate-50 border rounded-xl px-3 py-2 text-xs font-mono font-bold text-slate-800 focus:outline-none focus:ring-2 transition-all",
                            formFieldErrors.sortOrder
                              ? "border-rose-400 ring-2 ring-rose-400/20 bg-rose-50/10"
                              : "border-slate-200 focus:ring-[#5B8267]/20"
                          )}
                        />
                        {formFieldErrors.sortOrder ? (
                          <span className="text-[11px] font-semibold text-rose-600 flex items-center gap-1 mt-1">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>{formFieldErrors.sortOrder}</span>
                          </span>
                        ) : (
                          <span className="text-[10px] text-slate-400 block">
                            Quy định thứ tự bài học trong chuỗi hoặc danh sách phát (phải &gt; 0, không được để số 0).
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* 8. Tùy chọn trích xuất phụ đề AI */}
                  <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-2 shadow-xs">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-[#5B8267]" />
                        <span className="text-xs font-bold text-slate-800">
                          Tự động nhận diện phụ đề AI &amp; Furigana
                        </span>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={enableAiSubtitles}
                          onChange={(e) => setEnableAiSubtitles(e.target.checked)}
                          className="sr-only peer"
                        />
                        <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#5B8267]"></div>
                      </label>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Bật tính năng Whisper AI để tự động tạo phụ đề tiếng Nhật, phân giải Kanji sang Furigana hỗ trợ học viên tương tác tra từ vựng.
                    </p>
                  </div>

                  {/* Nút điều hướng bước 2 */}
                  <div className="flex items-center justify-between pt-3">
                    <button
                      type="button"
                      onClick={() => setActiveStep(1)}
                      className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs hover:bg-slate-100 transition-all cursor-pointer"
                    >
                      ← Quay lại bước tải tệp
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
                </>
              ) : (
                /* ======================================================== */
                /* BƯỚC 3: XÁC NHẬN & GỬI VIDEO KIỂM DUYỆT (Gọi POST /api/videos) */
                /* ======================================================== */
                <div className="space-y-6 animate-fadeIn">
                  <div>
                    <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                      Bước 3: Xác nhận &amp; Gửi video kiểm duyệt
                    </h2>
                    <p className="text-xs text-slate-500 mt-1">
                      Kiểm tra lại toàn bộ thông số kỹ thuật và nội dung bài học trước khi gửi đến đội ngũ kiểm duyệt.
                    </p>
                  </div>

                  {submitError && (
                    <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 space-y-2 text-xs">
                      <div className="flex items-center gap-2 font-bold text-rose-700">
                        <AlertCircle className="w-5 h-5 shrink-0" />
                        <span>Không thể gửi video (Lỗi từ máy chủ):</span>
                      </div>
                      <div className="p-3 bg-white/90 rounded-xl border border-rose-200 text-rose-950 font-mono text-[11px] whitespace-pre-wrap leading-relaxed overflow-x-auto shadow-inner">
                        {submitError}
                      </div>
                      <p className="text-[11px] text-rose-600 italic">
                        💡 Vui lòng quay lại bước 2 để điều chỉnh các trường thông tin được liệt kê ở trên rồi thử lại.
                      </p>
                    </div>
                  )}

                  {/* Card tóm tắt video */}
                  <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-4">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                      <div className="flex items-center gap-2">
                        <FileVideo className="w-4 h-4 text-[#5B8267]" />
                        <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                          Thông tin chi tiết yêu cầu POST /api/videos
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
                        <span className="text-slate-500 text-[11px] block font-semibold">Tiêu đề video (title):</span>
                        <p className="text-base font-extrabold text-slate-900 mt-0.5">{title}</p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                          <span className="text-slate-500 text-[11px] block font-semibold">Định danh URL (slug):</span>
                          <span className="font-mono text-slate-900 font-bold block mt-0.5 truncate">
                            {`${userSlug || toSlug(userFullName) || "user"}/${videoSlug || toSlug(title)}`}
                          </span>
                        </div>

                        <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                          <span className="text-slate-500 text-[11px] block font-semibold">Thời lượng (duration):</span>
                          <span className="font-mono text-slate-900 font-bold block mt-0.5">
                            {formatToTimeSpan(duration)}
                          </span>
                        </div>
                      </div>

                      {description && (
                        <div>
                          <span className="text-slate-500 text-[11px] block font-semibold">Mô tả (description):</span>
                          <p className="text-slate-700 mt-0.5 whitespace-pre-wrap leading-relaxed p-3 rounded-xl bg-slate-50 border border-slate-100">
                            {description}
                          </p>
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                          <span className="text-slate-500 text-[11px] block font-semibold">Thể loại:</span>
                          <div className="mt-1 flex items-center gap-2 truncate">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0 shadow-xs ring-1 ring-white"
                              style={{ backgroundColor: getCategoryColor(selectedCategory) }}
                            />
                            <p className="font-bold text-slate-900 text-xs truncate">
                              {selectedCategory?.name || contentCategoryId || "Mặc định"}
                            </p>
                          </div>
                        </div>

                        <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                          <span className="text-slate-500 text-[11px] block font-semibold">Nguồn (sourceType):</span>
                          <p className="font-bold text-slate-900 mt-0.5 truncate">
                            {SOURCE_TYPES.find((s) => s.value === sourceType)?.label || sourceType}
                          </p>
                        </div>

                        <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                          <span className="text-slate-500 text-[11px] block font-semibold">Thứ tự (sortOrder):</span>
                          <p className="font-bold text-slate-900 mt-0.5 font-mono">
                            {sortOrder}
                          </p>
                        </div>
                      </div>


                      {/* Trạng thái tệp & hình ảnh */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                        <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                          <span className="text-slate-500 text-[11px] font-semibold">Tệp video bài học:</span>
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-bold text-xs">
                            <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                            <span>{videoKey ? "Đã lưu trên S3" : "Sẵn sàng tải lên S3"}</span>
                          </span>
                        </div>

                        <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                          <span className="text-slate-500 text-[11px] font-semibold">Ảnh bìa đại diện:</span>
                          <span className="font-bold text-slate-800 text-xs">
                            {thumbnailKey || selectedThumbnailFile ? "Ảnh bìa tùy chỉnh" : "Trích xuất từ video"}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Card cam kết kiểm định */}
                  <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-3.5">
                    <span className="text-xs font-bold text-slate-800 uppercase tracking-wider block">
                      Quy chuẩn kiểm định Rakushu
                    </span>

                    <div className="space-y-2.5 text-xs text-slate-600">
                      <div className="flex items-start gap-2.5">
                        <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                          <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                        </div>
                        <p>Tệp video và thông tin bài học sẽ được tải lên máy chủ bảo mật và đưa vào pipeline xử lý bài học.</p>
                      </div>

                      <div className="flex items-start gap-2.5">
                        <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                          <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                        </div>
                        <p>Nội dung phù hợp cho việc học tiếng Nhật, không vi phạm bản quyền hay quy tắc cộng đồng.</p>
                      </div>

                      <div className="flex items-start gap-2.5">
                        <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                          <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                        </div>
                        <p>Sau khi gửi, Curator sẽ kiểm tra nội dung và phê duyệt hiển thị trên thư viện video của Rakushu.</p>
                      </div>
                    </div>
                  </div>

                  {/* Progress bar thời gian thực khi đang tải lên qua presigned URL / multipart */}
                  {isSubmitting && (
                    <div className="p-4 sm:p-5 rounded-2xl bg-white border border-[#5B8267]/40 shadow-md space-y-3 animate-in fade-in duration-200">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Loader2 className="w-4 h-4 animate-spin text-[#5B8267] shrink-0" />
                          <span className="text-xs font-bold text-slate-800 truncate">
                            {statusText || "Đang xử lý tải video lên máy chủ..."}
                          </span>
                        </div>
                        <span className="text-xs font-mono font-bold text-[#5B8267] shrink-0">
                          {uploadProgress}%
                        </span>
                      </div>

                      <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden shadow-inner">
                        <div
                          className="h-full bg-gradient-to-r from-emerald-500 to-[#5B8267] transition-all duration-300 rounded-full"
                          style={{ width: `${uploadProgress}%` }}
                        />
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-slate-500">
                        <span>
                          {uploadedBytes > 0 && totalBytes > 0
                            ? `${formatBytes(uploadedBytes)} / ${formatBytes(totalBytes)}`
                            : "Khởi tạo kết nối..."}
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

                  {/* Nút hành động ở bước 3 */}
                  <div className="flex items-center justify-between gap-3 pt-2">
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => setActiveStep(2)}
                      className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs hover:bg-slate-100 transition-all cursor-pointer disabled:opacity-50"
                    >
                      ← Quay lại chỉnh sửa
                    </button>

                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={handleSubmitVideo}
                      className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#5B8267] text-white font-bold text-xs hover:bg-[#4a6b54] transition-all shadow-md active:scale-95 cursor-pointer disabled:opacity-60"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>
                            {uploadProgress > 0 && uploadProgress < 100
                              ? `Đang tải lên S3 (${uploadProgress}%)...`
                              : statusText || "Đang xử lý..."}
                          </span>
                        </>
                      ) : (
                        <>
                          <Send className="w-4 h-4" />
                          <span>Xác nhận &amp; Tải lên gửi kiểm duyệt</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* CỘT PHẢI: Card Preview Video (Dính theo scroll) */}
            <div className="lg:col-span-5 xl:col-span-4 sticky top-24 space-y-4">
              <input
                ref={previewFileInputRef}
                type="file"
                accept="video/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    handleSelectVideoFile(file);
                    showToast("Đã tải video vào trình phát xem trước!");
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
                      onClick={handleCaptureFrame}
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
                    /* Khi chưa có videoPreviewUrl (ví dụ reload hoặc từ URL) */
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
