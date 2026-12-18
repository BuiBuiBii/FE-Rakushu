"use client";

import React, { useState, useEffect, useRef, useMemo, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Upload,
  Link as LinkIcon,
  FileVideo,
  Play,
  Camera,
  Tag,
  Clock,
  Layers,
  Lock,
  Check,
  X,
  AlertCircle,
  Loader2,
  Send,
  ExternalLink,
  RotateCcw,
  Image as ImageIcon,
  CheckCircle2,
  ChevronDown,
  ShieldCheck,
  Film,
  Youtube,
} from "lucide-react";
import { storageApi, videoApi, profileApi, getAccessToken, seriesApi } from "@/api";
import { ContentCategoryItem } from "@/types/profile";
import { CreateVideoRequest } from "@/types/video-api";
import { SeriesResponse } from "@/types/series";
import { cn } from "@/lib/utils";
import { showTopToast } from "@/lib/toast-helper";
import { toSlug, cleanInputSlug } from "@/lib/slug";
import {
  captureUploadPreviewFrame,
  ensurePositiveDurationTimeSpan,
  extractYouTubeVideoId,
  fetchYouTubeDurationSeconds,
  fetchYouTubeOEmbedMetadata,
  fetchYouTubeThumbnailAsFile,
  getYouTubeThumbnailUrl,
  isPositiveTimeSpan,
  normalizeYouTubeWatchUrl,
  secondsToTimeSpanString,
  YouTubeOEmbedMetadata,
} from "@/lib/youtube";
import {
  YouTubePreviewPlayer,
  type YouTubePreviewPlayerHandle,
} from "@/components/upload/youtube-preview-player";
import {
  DURATION_EXCEEDED_TOAST,
  SOURCE_TYPES,
  FALLBACK_CATEGORIES,
  extractVideoDurationInfo,
  fetchMaxUploadDurationMinutes,
  getCategoryColor,
  formatBytes,
  formatToTimeSpan,
  isDurationExceededApiError,
  parseApiError,
  parseTimeSpanToSeconds,
  secondsToClockString,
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



function UploadContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Kiểu tải lên: "upload" (tệp từ máy) hoặc "youtube" (import link YouTube)
  const [sourceMode, setSourceMode] = useState<"upload" | "youtube">("upload");
  const [youtubeMeta, setYoutubeMeta] = useState<YouTubeOEmbedMetadata | null>(null);
  const [isFetchingYoutubeMeta, setIsFetchingYoutubeMeta] = useState<boolean>(false);
  const autoFilledYoutubeTitleRef = useRef<string>("");

  // Video file & S3 metadata
  const [videoKey, setVideoKey] = useState<string>("");
  const [fileName, setFileName] = useState<string>("");
  const [fileSize, setFileSize] = useState<number>(0);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  // Upload states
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
  const [exactVideoDurationSeconds, setExactVideoDurationSeconds] = useState<number>(0);
  const [maxUploadDurationMinutes, setMaxUploadDurationMinutes] = useState<number | null>(null);
  const exactVideoDurationSecondsRef = useRef<number>(0);
  const maxUploadDurationMinutesRef = useRef<number | null>(null);
  const fileSelectionSeqRef = useRef<number>(0);
  const rejectedYoutubeIdRef = useRef<string>("");

  useEffect(() => {
    maxUploadDurationMinutesRef.current = maxUploadDurationMinutes;
  }, [maxUploadDurationMinutes]);
  const [contentCategoryId, setContentCategoryId] = useState<string>("");
  const [seriesId, setSeriesId] = useState<string>("");
  const [sortOrder, setSortOrder] = useState<number>(1);
  const [hasManualSortOrder, setHasManualSortOrder] = useState<boolean>(false);
  const [sourceType, setSourceType] = useState<string>("UploadedByLearner");
  const [userRole, setUserRole] = useState<string>("");
  const [sourceUrl, setSourceUrl] = useState<string>("");
  const [thumbnailKey, setThumbnailKey] = useState<string>("");
  const [thumbnailPreviewUrl, setThumbnailPreviewUrl] = useState<string>("");
  const [selectedThumbnailFile, setSelectedThumbnailFile] = useState<File | null>(null);
  const [isUploadingThumbnail, setIsUploadingThumbnail] = useState<boolean>(false);

  // Categories list from API
  const [categories, setCategories] = useState<ContentCategoryItem[]>([]);
  const [isLoadingCategories, setIsLoadingCategories] = useState<boolean>(false);

  // Series list from API for Learner
  const [mySeries, setMySeries] = useState<SeriesResponse[]>([]);
  const [isLoadingSeries, setIsLoadingSeries] = useState<boolean>(false);

  // Danh sách slug & thứ tự bài đã tồn tại để kiểm tra trùng lặp real-time
  const [existingFullSlugs, setExistingFullSlugs] = useState<Set<string>>(() => new Set());
  const [existingMyShortSlugs, setExistingMyShortSlugs] = useState<Set<string>>(() => new Set());
  const [seriesSortOrdersMap, setSeriesSortOrdersMap] = useState<Map<string, Set<number>>>(
    () => new Map()
  );
  const [standaloneSortOrders, setStandaloneSortOrders] = useState<Set<number>>(() => new Set());
  const [selectedSeriesSortOrders, setSelectedSeriesSortOrders] = useState<Set<number>>(
    () => new Set()
  );

  // Submit state
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [formFieldErrors, setFormFieldErrors] = useState<Record<string, string>>({});

  // Video preview player states
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string>("");
  const [videoPlaybackError, setVideoPlaybackError] = useState<boolean>(false);
  const videoPlayerRef = useRef<HTMLVideoElement | null>(null);
  const ytPreviewRef = useRef<YouTubePreviewPlayerHandle | null>(null);
  const [isCapturingThumbnail, setIsCapturingThumbnail] = useState<boolean>(false);

  // Dropdown categories & series
  const [isCategoryDropdownOpen, setIsCategoryDropdownOpen] = useState<boolean>(false);
  const categoryDropdownRef = useRef<HTMLDivElement | null>(null);
  const [isSeriesDropdownOpen, setIsSeriesDropdownOpen] = useState<boolean>(false);
  const seriesDropdownRef = useRef<HTMLDivElement | null>(null);

  // Series đang được chọn
  const selectedSeries = useMemo(() => {
    return mySeries.find((s) => s.id === seriesId) || undefined;
  }, [mySeries, seriesId]);

  // Thể loại đang được chọn & mã màu
  const selectedCategory = useMemo(() => {
    return categories.find((c) => c.id === contentCategoryId) || undefined;
  }, [categories, contentCategoryId]);

  const selectedCategoryColor = useMemo(() => {
    return selectedCategory ? getCategoryColor(selectedCategory) : "#5B8267";
  }, [selectedCategory]);

  // Trạng thái chỉ đọc (Read-only) khi đang tải lên hoặc xác nhận
  const isReadOnly = isSubmitting || isUploading || isCompleted;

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
    showTopToast(msg);
  };

  const getMaxAllowedDurationSeconds = () => {
    const limitMinutes = maxUploadDurationMinutesRef.current;
    return limitMinutes != null && limitMinutes > 0 ? limitMinutes * 60 : 0;
  };

  const handleDurationExceeded = () => {
    showTopToast(DURATION_EXCEEDED_TOAST, "error");
    setSubmitError(DURATION_EXCEEDED_TOAST);
    setFormFieldErrors((prev) => ({
      ...prev,
      duration: DURATION_EXCEEDED_TOAST,
    }));
    setStatusText("");
  };

  const rejectOversizedLocalFile = () => {
    setSelectedFile(null);
    setFileName("");
    setFileSize(0);
    setVideoKey("");
    setVideoPreviewUrl("");
    setDuration("00:00:00");
    exactVideoDurationSecondsRef.current = 0;
    setExactVideoDurationSeconds(0);
    setUploadError(null);
    setIsCompleted(false);
    setFormFieldErrors((prev) => ({
      ...prev,
      video: DURATION_EXCEEDED_TOAST,
      duration: "",
    }));
    showTopToast(DURATION_EXCEEDED_TOAST, "error");
  };

  const rejectOversizedYoutube = (blockedVideoId: string) => {
    if (!blockedVideoId) return;
    if (rejectedYoutubeIdRef.current !== blockedVideoId) {
      rejectedYoutubeIdRef.current = blockedVideoId;
      showTopToast(DURATION_EXCEEDED_TOAST, "error");
    }
    setSourceUrl("");
    setYoutubeMeta(null);
    setIsFetchingYoutubeMeta(false);
    setDuration("00:00:00");
    exactVideoDurationSecondsRef.current = 0;
    setExactVideoDurationSeconds(0);
    const autoTitle = autoFilledYoutubeTitleRef.current;
    if (autoTitle) {
      setTitle((prevTitle) => (prevTitle === autoTitle ? "" : prevTitle));
      if (!isSlugEditedManuallyRef.current) {
        setVideoSlug("");
      }
      autoFilledYoutubeTitleRef.current = "";
    }
    if (!selectedThumbnailFileRef.current && !thumbnailKeyRef.current) {
      setThumbnailPreviewUrl("");
    }
    setFormFieldErrors((prev) => ({
      ...prev,
      sourceUrl: DURATION_EXCEEDED_TOAST,
      duration: "",
    }));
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

  // Load cấu hình thời lượng tối đa upload video (Operation_MaxDurationUploadInMinutes)
  useEffect(() => {
    let isMounted = true;
    fetchMaxUploadDurationMinutes().then((minutes) => {
      if (isMounted) {
        setMaxUploadDurationMinutes(minutes);
      }
    });
    return () => {
      isMounted = false;
    };
  }, []);

  // Tải danh sách Series của tôi từ API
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

  // Tải profile người dùng để lấy userSlug cố định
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
        console.warn("Không thể tải thông tin profile:", err);
      }
    };

    fetchUserProfile();
    return () => {
      isMounted = false;
    };
  }, []);

  // Tải danh sách slug & thứ tự bài hiện có để phát hiện trùng lặp ngay khi nhập
  useEffect(() => {
    let isMounted = true;

    const loadExistingVideoMetadata = async () => {
      try {
        const fullSet = new Set<string>();
        const shortSet = new Set<string>();
        const seriesMap = new Map<string, Set<number>>();
        const standaloneSet = new Set<number>();

        const collectMyVideo = (v: {
          slug?: string | null;
          sortOrder?: number | null;
          series?: { id?: string | null } | null;
        }) => {
          const normalized = (v.slug || "").trim().toLowerCase();
          if (normalized) {
            fullSet.add(normalized);
            const tail = normalized.includes("/") ? normalized.split("/").pop() || "" : normalized;
            if (tail) shortSet.add(tail);
          }

          if (typeof v.sortOrder === "number" && Number.isInteger(v.sortOrder) && v.sortOrder > 0) {
            const vSeriesId = v.series?.id?.trim();
            if (vSeriesId) {
              const set = seriesMap.get(vSeriesId) ?? new Set<number>();
              set.add(v.sortOrder);
              seriesMap.set(vSeriesId, set);
            } else {
              standaloneSet.add(v.sortOrder);
            }
          }
        };

        const firstMyPage = await videoApi.getMyVideos({ pageNumber: 1, pageSize: 100 }).catch(() => null);
        if (firstMyPage?.items) {
          firstMyPage.items.forEach(collectMyVideo);
          const maxPages = Math.min(firstMyPage.totalPages || 1, 5);
          if (maxPages > 1) {
            const extraPages = await Promise.all(
              Array.from({ length: maxPages - 1 }, (_, i) =>
                videoApi.getMyVideos({ pageNumber: i + 2, pageSize: 100 }).catch(() => null)
              )
            );
            extraPages.forEach((p) => {
              p?.items?.forEach(collectMyVideo);
            });
          }
        }

        const curatedPage = await videoApi.getCuratedVideos({ pageNumber: 1, pageSize: 100 }).catch(() => null);
        curatedPage?.items?.forEach((v) => {
          const normalized = (v.slug || "").trim().toLowerCase();
          if (normalized) fullSet.add(normalized);
        });

        if (isMounted) {
          setExistingFullSlugs(fullSet);
          setExistingMyShortSlugs(shortSet);
          setSeriesSortOrdersMap(seriesMap);
          setStandaloneSortOrders(standaloneSet);
        }
      } catch {
        // Bỏ qua nhẹ nếu chưa lấy được danh sách; backend vẫn kiểm tra khi submit
      }
    };

    loadExistingVideoMetadata();
    return () => {
      isMounted = false;
    };
  }, []);

  // Tải riêng danh sách thứ tự bài của series đang chọn để đảm bảo chính xác ngay cả khi series có nhiều video
  useEffect(() => {
    const trimmedSeriesId = seriesId.trim();
    if (!trimmedSeriesId) {
      setSelectedSeriesSortOrders(new Set());
      return;
    }

    let isMounted = true;
    videoApi
      .getMyVideos({ seriesId: trimmedSeriesId, pageNumber: 1, pageSize: 100 })
      .then((res) => {
        if (!isMounted || !res?.items) return;
        const orders = new Set<number>();
        res.items.forEach((v) => {
          if (typeof v.sortOrder === "number" && Number.isInteger(v.sortOrder) && v.sortOrder > 0) {
            orders.add(v.sortOrder);
          }
        });
        setSelectedSeriesSortOrders(orders);
      })
      .catch(() => {});

    return () => {
      isMounted = false;
    };
  }, [seriesId]);

  // Cleanup abort controller khi rời trang
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  // Xử lý query params nếu có videoKey sẵn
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

  const youtubeVideoId = useMemo(
    () => (sourceMode === "youtube" ? extractYouTubeVideoId(sourceUrl) : null),
    [sourceMode, sourceUrl]
  );

  const selectedThumbnailFileRef = useRef<File | null>(null);
  const thumbnailKeyRef = useRef<string>("");
  const isSlugEditedManuallyRef = useRef<boolean>(false);

  useEffect(() => {
    selectedThumbnailFileRef.current = selectedThumbnailFile;
    thumbnailKeyRef.current = thumbnailKey;
    isSlugEditedManuallyRef.current = isSlugEditedManually;
  }, [selectedThumbnailFile, thumbnailKey, isSlugEditedManually]);

  // Chỉ reset thời lượng về 00:00:00 khi chuyển chế độ YouTube hoặc đổi video YouTube khác
  useEffect(() => {
    if (sourceMode === "youtube") {
      setDuration("00:00:00");
      exactVideoDurationSecondsRef.current = 0;
      setExactVideoDurationSeconds(0);
      setFormFieldErrors((prev) => ({ ...prev, duration: "" }));
    }
  }, [sourceMode, youtubeVideoId]);

  // Tự động lấy thông tin YouTube (tiêu đề, kênh, thumbnail, thời lượng) khi dán link YouTube
  useEffect(() => {
    if (!youtubeVideoId) {
      setYoutubeMeta(null);
      setIsFetchingYoutubeMeta(false);
      return;
    }

    const canonicalUrl = normalizeYouTubeWatchUrl(youtubeVideoId);
    const ytThumbUrl = getYouTubeThumbnailUrl(youtubeVideoId);
    if (!selectedThumbnailFileRef.current && !thumbnailKeyRef.current) {
      setThumbnailPreviewUrl(ytThumbUrl);
      setFormFieldErrors((prev) => ({ ...prev, thumbnail: "" }));
    }

    const controller = new AbortController();
    let isBlockedByDuration = false;
    setIsFetchingYoutubeMeta(true);

    fetchYouTubeDurationSeconds(youtubeVideoId, controller.signal).then((sec) => {
      if (controller.signal.aborted || sec <= 0) return;
      const maxAllowedSeconds = getMaxAllowedDurationSeconds();
      if (maxAllowedSeconds > 0 && sec > maxAllowedSeconds) {
        isBlockedByDuration = true;
        controller.abort();
        rejectOversizedYoutube(youtubeVideoId);
        return;
      }
      exactVideoDurationSecondsRef.current = sec;
      setExactVideoDurationSeconds(sec);
      setDuration((prev) =>
        isPositiveTimeSpan(prev) ? prev : secondsToTimeSpanString(sec)
      );
      setFormFieldErrors((prev) => ({ ...prev, duration: "" }));
    });

    fetchYouTubeOEmbedMetadata(canonicalUrl, controller.signal)
      .then((meta) => {
        if (
          controller.signal.aborted ||
          isBlockedByDuration ||
          rejectedYoutubeIdRef.current === youtubeVideoId
        ) {
          return;
        }
        setYoutubeMeta(meta);
        const metaTitle = meta?.title?.trim();
        if (metaTitle) {
          setTitle((prevTitle) => {
            const shouldAutoFill =
              !prevTitle.trim() ||
              prevTitle === autoFilledYoutubeTitleRef.current;
            if (!shouldAutoFill) return prevTitle;
            autoFilledYoutubeTitleRef.current = metaTitle;
            if (!isSlugEditedManuallyRef.current) {
              setVideoSlug(toSlug(metaTitle));
            }
            setFormFieldErrors((prev) => ({ ...prev, title: "", slug: "" }));
            return metaTitle;
          });
        }
        if (
          meta?.thumbnailUrl &&
          !selectedThumbnailFileRef.current &&
          !thumbnailKeyRef.current
        ) {
          setThumbnailPreviewUrl(meta.thumbnailUrl);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsFetchingYoutubeMeta(false);
        }
      });

    return () => controller.abort();
  }, [youtubeVideoId]);

  // Tạo URL xem trước video từ selectedFile
  useEffect(() => {
    if (sourceMode === "upload" && selectedFile) {
      const url = URL.createObjectURL(selectedFile);
      setVideoPreviewUrl(url);
      setVideoPlaybackError(false);
      return () => {
        URL.revokeObjectURL(url);
      };
    }

    setVideoPreviewUrl("");
  }, [sourceMode, selectedFile]);

  // Chụp khung hình video làm thumbnail (hỗ trợ cả tệp video tải lên lẫn video YouTube đang phát)
  const handleCaptureFrame = async () => {
    if (!youtubeVideoId && !videoPlayerRef.current) return;
    if (isCapturingThumbnail) return;
    setIsCapturingThumbnail(true);
    try {
      if (youtubeVideoId) {
        ytPreviewRef.current?.pause();
      }
      const captured = await captureUploadPreviewFrame({
        youtubeVideoId,
        currentTimeSeconds: ytPreviewRef.current?.getCurrentTime() ?? 0,
        durationSeconds: ytPreviewRef.current?.getDuration() ?? 0,
        videoEl: videoPlayerRef.current,
      });
      if (!captured) {
        if (youtubeVideoId) {
          showToast("Không thể trích xuất khung hình YouTube lúc này. Vui lòng thử lại!");
        }
        return;
      }
      setSelectedThumbnailFile(captured.file);
      setThumbnailPreviewUrl(captured.previewUrl);
      setThumbnailKey("");
      setFormFieldErrors((prev) => ({ ...prev, thumbnail: "" }));
      showToast(
        youtubeVideoId
          ? "Đã trích xuất khung hình video YouTube làm ảnh bìa!"
          : "Đã trích xuất khung hình video làm ảnh bìa!"
      );
    } catch (err) {
      console.warn("Lỗi khi chụp khung hình:", err);
    } finally {
      setIsCapturingThumbnail(false);
    }
  };

  const handleSelectVideoFile = async (file: File) => {
    if (!file.type.startsWith("video/") && !/\.(mp4|mkv|mov|webm|avi)$/i.test(file.name)) {
      setUploadError("Vui lòng chọn định dạng video hợp lệ (MP4, MKV, MOV, WEBM).");
      return;
    }

    if (!file.size || file.size <= 0) {
      setSelectedFile(null);
      setFileName(file.name);
      setFileSize(0);
      setVideoKey("");
      setUploadError("Tệp video bị lỗi hoặc có dung lượng bằng 0 byte.");
      return;
    }

    const selectionSeq = ++fileSelectionSeqRef.current;
    const { timeSpan, seconds } = await extractVideoDurationInfo(file);
    if (selectionSeq !== fileSelectionSeqRef.current) return;

    const maxAllowedSeconds = getMaxAllowedDurationSeconds();
    if (maxAllowedSeconds > 0 && seconds > maxAllowedSeconds) {
      rejectOversizedLocalFile();
      return;
    }

    setSelectedFile(file);
    setFileName(file.name);
    setFileSize(file.size);
    setVideoKey("");
    setUploadError(null);
    setIsCompleted(false);
    exactVideoDurationSecondsRef.current = seconds > 0 ? seconds : 0;
    setExactVideoDurationSeconds(seconds > 0 ? seconds : 0);
    setDuration(
      timeSpan && timeSpan !== "00:00:00" && timeSpan !== "00:00"
        ? timeSpan
        : "00:00:00"
    );

    if (!title) {
      const cleanTitle = file.name.replace(/\.[^/.]+$/, "");
      setTitle(cleanTitle);
      if (!isSlugEditedManually) {
        setVideoSlug(toSlug(cleanTitle));
      }
    }

    setFormFieldErrors((prev) => ({ ...prev, video: "", duration: "" }));
    showToast("Đã chọn video bài học!");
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
      throw new Error("Tệp video bị lỗi hoặc có dung lượng bằng 0 byte.");
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsUploading(true);
    setIsCompleted(false);
    setUploadError(null);
    setUploadProgress(0);
    setUploadedBytes(0);
    setTotalBytes(file.size);
    setStatusText("Đang khởi tạo phiên tải (Multipart)...");

    const result = await storageApi.smartUploadFile(file, {
      concurrency: 4,
      signal: controller.signal,
      onProgress: (percent, uploaded, total) => {
        setUploadProgress(percent);
        setUploadedBytes(uploaded);
        setTotalBytes(total);
        setStatusText(
          percent === 100
            ? "Đang hoàn tất ghép tệp trên máy chủ..."
            : `Đang tải video lên S3 (${percent}%)...`
        );
      },
    });

    setStatusText("Tải tệp video lên S3 thành công!");
    setVideoKey(result.key);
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

  const effectiveVideoSlug = useMemo(
    () => (videoSlug.trim() || toSlug(title)).toLowerCase(),
    [videoSlug, title]
  );

  const effectiveFullSlug = useMemo(() => {
    const currentUserSlug = (userSlug || toSlug(userFullName) || "user").toLowerCase();
    return effectiveVideoSlug ? `${currentUserSlug}/${effectiveVideoSlug}` : "";
  }, [userSlug, userFullName, effectiveVideoSlug]);

  const isDuplicateSlug = useMemo(() => {
    if (!effectiveVideoSlug) return false;
    return (
      existingMyShortSlugs.has(effectiveVideoSlug) ||
      (Boolean(effectiveFullSlug) && existingFullSlugs.has(effectiveFullSlug))
    );
  }, [effectiveVideoSlug, effectiveFullSlug, existingMyShortSlugs, existingFullSlugs]);

  // Kiểm tra trùng thứ tự bài tách biệt theo Series hoặc Video lẻ
  const activeUsedSortOrders = useMemo(() => {
    const trimmedSeriesId = seriesId.trim();
    if (trimmedSeriesId) {
      const merged = new Set<number>(seriesSortOrdersMap.get(trimmedSeriesId) ?? []);
      selectedSeriesSortOrders.forEach((n) => merged.add(n));
      return merged;
    }
    return standaloneSortOrders;
  }, [seriesId, seriesSortOrdersMap, selectedSeriesSortOrders, standaloneSortOrders]);

  const suggestedSortOrder = useMemo(() => {
    let candidate = 1;
    while (activeUsedSortOrders.has(candidate)) {
      candidate += 1;
    }
    return candidate;
  }, [activeUsedSortOrders]);

  useEffect(() => {
    if (!hasManualSortOrder) {
      setSortOrder(suggestedSortOrder);
    }
  }, [suggestedSortOrder, hasManualSortOrder]);

  const isDuplicateSortOrder = useMemo(() => {
    const sortNum = Number(sortOrder);
    if (isNaN(sortNum) || sortNum <= 0 || !Number.isInteger(sortNum)) return false;
    return activeUsedSortOrders.has(sortNum);
  }, [sortOrder, activeUsedSortOrders]);

  const sortOrderDuplicateMessage = useMemo(() => {
    if (!isDuplicateSortOrder) return "";
    const sortNum = Number(sortOrder);
    return seriesId.trim()
      ? `Thứ tự bài ${sortNum} đã có trong chuỗi bài này. Vui lòng chọn thứ tự khác (gợi ý: ${suggestedSortOrder}).`
      : `Thứ tự bài ${sortNum} đã có trong danh sách video lẻ của bạn. Vui lòng chọn thứ tự khác (gợi ý: ${suggestedSortOrder}).`;
  }, [isDuplicateSortOrder, sortOrder, seriesId, suggestedSortOrder]);

  const formValidation = useMemo<{
    isValid: boolean;
    firstError: string;
    fieldErrors: Record<string, string>;
  }>(() => {
    const errs: string[] = [];
    const fieldErrors: Record<string, string> = {};

    if (sourceMode === "upload") {
      if (!selectedFile && !videoKey) {
        errs.push("Vui lòng chọn hoặc kéo thả tệp video từ máy.");
        fieldErrors.video = "Vui lòng chọn tệp video.";
      } else if (selectedFile && (!selectedFile.size || selectedFile.size <= 0)) {
        errs.push("Tệp video bị lỗi hoặc có dung lượng 0 byte.");
        fieldErrors.video = "Tệp video không hợp lệ.";
      }
    } else {
      if (!sourceUrl || !sourceUrl.trim()) {
        errs.push("Vui lòng dán đường dẫn video YouTube.");
        fieldErrors.sourceUrl = "Vui lòng dán đường dẫn video YouTube.";
      } else if (!youtubeVideoId) {
        errs.push(
          "Đường dẫn YouTube không hợp lệ (hỗ trợ youtube.com/watch?v=... hoặc youtu.be/...)."
        );
        fieldErrors.sourceUrl =
          "Liên kết YouTube không hợp lệ. Vui lòng kiểm tra lại.";
      }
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

    const currentVideoSlug = effectiveVideoSlug;
    if (!currentVideoSlug) {
      errs.push("Đường dẫn slug không được để trống.");
      fieldErrors.slug = "Đường dẫn slug là bắt buộc.";
    } else if (!/^[a-z0-9-]+$/.test(currentVideoSlug)) {
      errs.push("Slug chỉ được chứa chữ thường không dấu (a-z), chữ số (0-9) và dấu gạch nối (-).");
      fieldErrors.slug = "Chỉ dùng chữ thường, số và dấu gạch nối (-).";
    } else if (isDuplicateSlug) {
      errs.push("Đường dẫn (slug) này đã tồn tại. Vui lòng nhập tên/slug khác không bị trùng.");
      fieldErrors.slug = "Đường dẫn (slug) bị trùng với video đã có. Vui lòng đổi slug khác.";
    }

    if (!contentCategoryId || !contentCategoryId.trim()) {
      errs.push("Vui lòng chọn thể loại nội dung cho video.");
      fieldErrors.category = "Vui lòng chọn thể loại nội dung.";
    }

    if (!description || !description.trim()) {
      errs.push("Cung cấp tóm tắt mô tả nội dung video để phục vụ chức năng Hỏi Đáp với AI.");
      fieldErrors.description = "Cung cấp tóm tắt mô tả nội dung video để phục vụ chức năng Hỏi Đáp với AI.";
    }

    if (!thumbnailKey && !selectedThumbnailFile && !youtubeVideoId) {
      errs.push("Vui lòng tải ảnh bìa hoặc bấm 'Lấy ảnh bìa' trên video xem trước.");
      fieldErrors.thumbnail = "Ảnh bìa là bắt buộc.";
    }

    const sortNum = Number(sortOrder);
    if (isNaN(sortNum) || sortNum <= 0 || !Number.isInteger(sortNum)) {
      errs.push("Thứ tự sắp xếp phải là số nguyên lớn hơn 0 (bắt đầu từ 1 trở lên).");
      fieldErrors.sortOrder = "Thứ tự phải lớn hơn 0 (từ 1 trở lên).";
    } else if (isDuplicateSortOrder) {
      errs.push(sortOrderDuplicateMessage);
      fieldErrors.sortOrder = sortOrderDuplicateMessage;
    }

    const maxAllowedSeconds =
      maxUploadDurationMinutes != null && maxUploadDurationMinutes > 0
        ? maxUploadDurationMinutes * 60
        : 0;
    const currentDurationSeconds =
      exactVideoDurationSeconds > 0
        ? exactVideoDurationSeconds
        : parseTimeSpanToSeconds(formatToTimeSpan(duration));
    if (maxAllowedSeconds > 0 && currentDurationSeconds > maxAllowedSeconds) {
      errs.push(DURATION_EXCEEDED_TOAST);
      fieldErrors.duration = DURATION_EXCEEDED_TOAST;
    }

    return {
      isValid: errs.length === 0,
      fieldErrors,
      firstError: errs[0] || "",
    };
  }, [
    sourceMode,
    selectedFile,
    videoKey,
    sourceUrl,
    youtubeVideoId,
    title,
    effectiveVideoSlug,
    isDuplicateSlug,
    contentCategoryId,
    description,
    thumbnailKey,
    selectedThumbnailFile,
    sortOrder,
    isDuplicateSortOrder,
    sortOrderDuplicateMessage,
    duration,
    exactVideoDurationSeconds,
    maxUploadDurationMinutes,
  ]);

  const handleSubmitVideo = async () => {
    if (!formValidation.isValid) {
      setFormFieldErrors(formValidation.fieldErrors);
      setSubmitError(formValidation.firstError);
      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
      return;
    }

    setIsSubmitting(true);
    setIsCompleted(false);
    setSubmitError(null);
    setUploadError(null);

    let activeVideoKey = videoKey;
    let activeThumbnailKey = thumbnailKey;

    try {
      let resolvedDuration = formatToTimeSpan(duration);
      let resolvedSeconds = exactVideoDurationSecondsRef.current;

      if (sourceMode === "upload" && selectedFile) {
        const playerDuration = Number(videoPlayerRef.current?.duration || 0);
        if (Number.isFinite(playerDuration) && playerDuration > 0) {
          resolvedSeconds = Math.max(resolvedSeconds, playerDuration);
          if (!isPositiveTimeSpan(resolvedDuration)) {
            resolvedDuration = secondsToClockString(playerDuration);
            setDuration(resolvedDuration);
          }
        }
        if (!isPositiveTimeSpan(resolvedDuration) || resolvedSeconds <= 0) {
          const info = await extractVideoDurationInfo(selectedFile);
          if (info.seconds > 0) {
            resolvedSeconds = info.seconds;
            exactVideoDurationSecondsRef.current = info.seconds;
          }
          if (!isPositiveTimeSpan(resolvedDuration) && isPositiveTimeSpan(info.timeSpan)) {
            resolvedDuration = info.timeSpan;
            setDuration(resolvedDuration);
          }
        }
      } else if (sourceMode === "youtube" || youtubeVideoId) {
        const previewDuration = Number(ytPreviewRef.current?.getDuration() || 0);
        if (Number.isFinite(previewDuration) && previewDuration > 0) {
          resolvedSeconds = Math.max(resolvedSeconds, previewDuration);
          if (!isPositiveTimeSpan(resolvedDuration)) {
            resolvedDuration = secondsToTimeSpanString(previewDuration);
            setDuration(resolvedDuration);
          }
        }
      }

      if (!isPositiveTimeSpan(resolvedDuration)) {
        if (sourceMode === "youtube" || youtubeVideoId) {
          setStatusText("Đang lấy thời lượng video YouTube...");
        }
        const fetchedDuration = await ensurePositiveDurationTimeSpan({
          formattedDuration: resolvedDuration,
          youtubeVideoId,
          isYoutubeMode: sourceMode === "youtube" || Boolean(youtubeVideoId),
        });
        if (!fetchedDuration) {
          throw new Error(
            "Không lấy được thời lượng video lớn hơn 0 giây. Vui lòng đợi video xem trước tải xong hoặc nhập thời lượng thủ công."
          );
        }
        resolvedDuration = fetchedDuration;
        setDuration(fetchedDuration);
      }

      const maxAllowedSeconds =
        maxUploadDurationMinutes != null && maxUploadDurationMinutes > 0
          ? maxUploadDurationMinutes * 60
          : 0;
      const effectiveDurationSeconds =
        resolvedSeconds > 0 ? resolvedSeconds : parseTimeSpanToSeconds(resolvedDuration);

      if (maxAllowedSeconds > 0 && effectiveDurationSeconds > maxAllowedSeconds) {
        handleDurationExceeded();
        return;
      }

      // 1. Upload thumbnail lên S3 nếu có file ảnh mới, hoặc tự lấy thumbnail YouTube nếu import YouTube
      if (selectedThumbnailFile && !activeThumbnailKey) {
        setStatusText("Đang tải ảnh bìa lên S3...");
        activeThumbnailKey = await performUploadThumbnailFile(selectedThumbnailFile);
      } else if (!activeThumbnailKey && youtubeVideoId) {
        setStatusText("Đang lấy ảnh bìa từ YouTube...");
        const ytThumbFile = await fetchYouTubeThumbnailAsFile(youtubeVideoId);
        if (ytThumbFile) {
          try {
            activeThumbnailKey = await performUploadThumbnailFile(ytThumbFile);
          } catch {
            // Backend có thể tự xử lý thumbnail từ URL YouTube nếu upload thất bại
          }
        }
      }

      // 2. Upload video lên S3 nếu là tệp máy tính và chưa upload
      if (sourceMode === "upload" && !activeVideoKey && selectedFile) {
        activeVideoKey = await performUploadVideoFile(selectedFile);
      }

      if (sourceMode === "upload" && !activeVideoKey) {
        throw new Error("Không lấy được khóa lưu trữ (storage key) của video sau khi tải lên.");
      }

      setStatusText("Đang tạo video bài học và gửi kiểm duyệt...");
      const formattedDuration = resolvedDuration;
      const finalThumbnailKey = (activeThumbnailKey && activeThumbnailKey.trim()) || activeVideoKey || "";
      const cleanDescription = description.trim();
      const currentVideoSlug = (videoSlug.trim() || toSlug(title)).toLowerCase();
      const currentUserSlug = (userSlug || toSlug(userFullName) || "user").toLowerCase();
      const cleanSlug = `${currentUserSlug}/${currentVideoSlug}`;

      const guidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
      const validSeriesId = seriesId.trim() && guidRegex.test(seriesId.trim()) ? seriesId.trim() : undefined;
      const finalCategoryId = contentCategoryId.trim() && guidRegex.test(contentCategoryId.trim())
        ? contentCategoryId.trim()
        : (contentCategoryId.trim() || (categories.length > 0 ? categories[0].id : FALLBACK_CATEGORIES[0].id));

      const finalSourceType = sourceMode === "upload" ? "UploadedByLearner" : "ImportedFromExternal";
      const resolvedSourceUrl =
        sourceMode !== "upload"
          ? youtubeVideoId
            ? normalizeYouTubeWatchUrl(youtubeVideoId)
            : sourceUrl.trim()
          : undefined;

      const payload: CreateVideoRequest = {
        title: title.trim(),
        slug: cleanSlug,
        description: cleanDescription,
        duration: formattedDuration,
        contentCategoryId: finalCategoryId,
        seriesId: validSeriesId,
        sortOrder: Number(sortOrder) || 1,
        sourceType: finalSourceType,
        sourceUrl: resolvedSourceUrl,
        storageKeyOfVideo: activeVideoKey || undefined,
        storageKeyOfThumbnail: finalThumbnailKey || undefined,
      };

      await videoApi.createVideo(payload);

      setIsCompleted(true);
      setStatusText("Video đã đăng lên thành công!");
      showToast("Video đã đăng lên thành công!");

      setTimeout(() => {
        router.push("/my-videos");
      }, 1000);
    } catch (err: any) {
      setIsCompleted(false);

      if (err?.name === "AbortError" || abortControllerRef.current?.signal.aborted) {
        setUploadError("Bạn đã hủy phiên tải lên video.");
        setStatusText("Đã hủy tải lên.");
      } else {
        console.error("Lỗi khi tải video hoặc gọi POST /api/videos:", err);
        if (isDurationExceededApiError(err)) {
          handleDurationExceeded();
          return;
        }
        const detailedErrorMsg = parseApiError(err);
        const rawErrText = JSON.stringify(err?.response?.data || err?.message || "").toLowerCase();
        if (
          rawErrText.includes("slug") ||
          rawErrText.includes("video.already_exists") ||
          (err?.response?.status === 409 && rawErrText.includes("already"))
        ) {
          setFormFieldErrors((prev) => ({
            ...prev,
            slug: "Đường dẫn (slug) này đã tồn tại trong hệ thống. Vui lòng đổi slug khác.",
          }));
        }
        setSubmitError(detailedErrorMsg);
        setStatusText("Đăng tải thất bại. Vui lòng kiểm tra lại thông tin.");
      }
    } finally {
      setIsSubmitting(false);
      setIsUploading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] dark:bg-[#0b131a] text-slate-900 dark:text-slate-100 font-sans pb-16">
      {/* Hidden file inputs */}
      <input
        ref={fileInputRef}
        type="file"
        accept="video/*"
        className="hidden"
        onChange={handleFileChange}
      />
      <input
        ref={thumbnailInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleThumbnailChange}
      />

      {/* ── 1. Top Bar Header ── */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#151f28]/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
        <div className="w-full px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/my-videos"
              className="w-9 h-9 rounded-full flex items-center justify-center text-slate-500 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
              title="Quay lại Danh sách Video"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>

            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white truncate tracking-tight">
                {title || (fileName ? `Tệp: ${fileName}` : "Nhập video bài học mới")}
              </h1>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                Chọn nguồn nạp, hoàn thiện thông tin bài học và xác nhận gửi kiểm định trực tiếp.
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* ── 2. Unified Compact Form Content ── */}
      <main className="w-full px-4 sm:px-6 lg:px-8 pt-6">
        {/* Banner Lỗi Submit (nếu có) */}
        {submitError && (
          <div className="mb-5 p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-rose-800 dark:text-rose-200 text-xs flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-500 mt-0.5" />
            <div className="space-y-0.5 flex-1">
              <strong className="font-bold">Chưa thể gửi video kiểm duyệt:</strong>
              <p>{submitError}</p>
            </div>
            <button
              type="button"
              onClick={() => setSubmitError(null)}
              className="text-rose-500 hover:text-rose-700"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* ── CỘT TRÁI: Nhập liệu thông tin video ── */}
          <fieldset
            disabled={isReadOnly}
            className={cn(
              "lg:col-span-7 xl:col-span-8 space-y-5 transition-all border-0 p-0 m-0 min-w-0",
              isReadOnly && "pointer-events-none opacity-85 select-none"
            )}
          >
            {/* 1. Chọn kiểu tải lên (Upload Method) */}
            <div className="bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200/90 dark:border-slate-800 p-4 sm:p-5 shadow-xs space-y-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <Film className="w-4 h-4 text-[#5B8267]" />
                  <span>Kiểu tải lên video</span>
                  <span className="text-rose-500 font-extrabold">*</span>
                </span>
                <span className="text-[11px] text-slate-400">
                  {sourceMode === "upload"
                    ? "Tải tệp từ thiết bị"
                    : "Import nhanh từ YouTube"}
                </span>
              </div>

              {/* Segmented control: Tải tệp vs Link YouTube */}
              <div className="grid grid-cols-2 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl gap-1">
                <button
                  type="button"
                  disabled={isReadOnly}
                  onClick={() => {
                    if (isReadOnly) return;
                    setSourceMode("upload");
                    setSourceType("UploadedByLearner");
                    if (selectedFile) {
                      exactVideoDurationSecondsRef.current = 0;
                      setExactVideoDurationSeconds(0);
                      extractVideoDurationInfo(selectedFile).then(({ timeSpan, seconds }) => {
                        const maxAllowedSeconds = getMaxAllowedDurationSeconds();
                        if (maxAllowedSeconds > 0 && seconds > maxAllowedSeconds) {
                          rejectOversizedLocalFile();
                          return;
                        }
                        if (seconds > 0) {
                          exactVideoDurationSecondsRef.current = seconds;
                          setExactVideoDurationSeconds(seconds);
                        }
                        if (timeSpan && timeSpan !== "00:00:00" && timeSpan !== "00:00") {
                          setDuration(timeSpan);
                        }
                      });
                    } else {
                      exactVideoDurationSecondsRef.current = 0;
                      setExactVideoDurationSeconds(0);
                    }
                  }}
                  className={cn(
                    "flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer disabled:cursor-not-allowed",
                    sourceMode === "upload"
                      ? "bg-white dark:bg-[#1c2630] text-slate-900 dark:text-white shadow-xs"
                      : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                  )}
                >
                  <FileVideo className="w-4 h-4 text-[#5B8267] shrink-0" />
                  <span className="truncate">Tệp từ máy</span>
                </button>

                <button
                  type="button"
                  disabled={isReadOnly}
                  onClick={() => {
                    if (isReadOnly) return;
                    setSourceMode("youtube");
                    setSourceType("ImportedFromExternal");
                    setFormFieldErrors((prev) => ({
                      ...prev,
                      video: "",
                      sourceUrl: "",
                    }));
                  }}
                  className={cn(
                    "flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer disabled:cursor-not-allowed",
                    sourceMode === "youtube"
                      ? "bg-white dark:bg-[#1c2630] text-slate-900 dark:text-white shadow-xs"
                      : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                  )}
                >
                  <Youtube className="w-4 h-4 text-rose-500 shrink-0" />
                  <span className="truncate">Link YouTube</span>
                </button>
              </div>

              {/* Vùng chọn file hoặc nhập URL */}
              {sourceMode === "upload" ? (
                <div>
                  {!selectedFile && !videoKey ? (
                    <div
                      onDragOver={isReadOnly ? undefined : handleDragOver}
                      onDragLeave={isReadOnly ? undefined : handleDragLeave}
                      onDrop={isReadOnly ? undefined : handleDrop}
                      onClick={() => {
                        if (!isReadOnly) fileInputRef.current?.click();
                      }}
                      className={cn(
                        "rounded-xl border-2 border-dashed p-6 text-center cursor-pointer transition-all flex flex-col items-center justify-center space-y-2",
                        isReadOnly && "pointer-events-none opacity-60 cursor-not-allowed",
                        formFieldErrors.video
                          ? "border-rose-400 bg-rose-50/20"
                          : isDragging
                            ? "border-[#5B8267] bg-[#5B8267]/10 scale-[0.99]"
                            : "border-slate-300 dark:border-slate-700 hover:border-[#5B8267] bg-slate-50/60 dark:bg-slate-800/40 hover:bg-slate-50 dark:hover:bg-slate-800/80"
                      )}
                    >
                      <div className="w-10 h-10 rounded-full bg-[#5B8267]/15 flex items-center justify-center text-[#5B8267]">
                        <Upload className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                          Kéo &amp; thả video vào đây, hoặc <span className="text-[#5B8267] underline">Chọn tệp từ máy</span>
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-[#5B8267]/15 flex items-center justify-center text-[#5B8267] shrink-0">
                          <FileVideo className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {fileName || selectedFile?.name || "Video đã chọn"}
                          </p>
                          <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-0.5">
                            {fileSize > 0 && <span>{formatBytes(fileSize)}</span>}
                            <span>•</span>
                            <span>{duration || "00:00:00"}</span>
                            <span>•</span>
                            <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Đã sẵn sàng</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          disabled={isReadOnly}
                          onClick={() => {
                            if (!isReadOnly) fileInputRef.current?.click();
                          }}
                          className="px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 text-slate-700 dark:text-slate-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          Đổi tệp
                        </button>
                        <button
                          type="button"
                          disabled={isReadOnly}
                          onClick={() => {
                            if (isReadOnly) return;
                            setSelectedFile(null);
                            setFileName("");
                            setFileSize(0);
                            setVideoKey("");
                            setDuration("00:00:00");
                            exactVideoDurationSecondsRef.current = 0;
                            setExactVideoDurationSeconds(0);
                            setFormFieldErrors((prev) => ({
                              ...prev,
                              video: "",
                              duration: "",
                            }));
                          }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                          title="Gỡ video"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}

                  {formFieldErrors.video && (
                    <span className="text-[11px] font-semibold text-rose-600 flex items-center gap-1 mt-1.5">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{formFieldErrors.video}</span>
                    </span>
                  )}
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="relative">
                    <Youtube className="w-4 h-4 text-rose-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="url"
                      value={sourceUrl}
                      disabled={isReadOnly}
                      readOnly={isReadOnly}
                      onChange={(e) => {
                        rejectedYoutubeIdRef.current = "";
                        setSourceUrl(e.target.value);
                        setFormFieldErrors((prev) => ({ ...prev, sourceUrl: "" }));
                      }}
                      placeholder="Dán link YouTube (vd: https://www.youtube.com/watch?v=dQw4w9WgXcQ hoặc https://youtu.be/...)"
                      className={cn(
                        "w-full pl-9 pr-3 py-2.5 rounded-xl border text-xs bg-slate-50 dark:bg-[#0e161e] text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-[#5B8267] disabled:cursor-not-allowed disabled:opacity-75",
                        formFieldErrors.sourceUrl
                          ? "border-rose-400 ring-1 ring-rose-400/20"
                          : "border-slate-200 dark:border-slate-700"
                      )}
                    />
                  </div>

                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Hỗ trợ link <span className="font-mono">youtube.com/watch?v=...</span>,{" "}
                    <span className="font-mono">youtu.be/...</span>, Shorts và Embed. Hệ thống sẽ tự động lấy tiêu đề và ảnh bìa YouTube.
                  </p>

                  {youtubeVideoId && (
                    <div className="flex items-center gap-3 p-3 rounded-xl bg-rose-50/70 dark:bg-rose-950/20 border border-rose-200/80 dark:border-rose-900/50">
                      <img
                        src={youtubeMeta?.thumbnailUrl || getYouTubeThumbnailUrl(youtubeVideoId)}
                        alt={youtubeMeta?.title || "YouTube thumbnail"}
                        className="w-24 aspect-video rounded-lg object-cover shrink-0 bg-slate-900 border border-rose-200/60 dark:border-rose-900/50"
                      />
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center gap-1.5 text-[11px] font-bold text-rose-600 dark:text-rose-400">
                          <Youtube className="w-3.5 h-3.5 shrink-0" />
                          <span>Đã nhận diện video YouTube</span>
                          {isFetchingYoutubeMeta && <Loader2 className="w-3 h-3 animate-spin" />}
                        </div>
                        <p className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                          {youtubeMeta?.title || `Video ID: ${youtubeVideoId}`}
                        </p>
                        {youtubeMeta?.authorName && (
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            Kênh: {youtubeMeta.authorName}
                          </p>
                        )}
                      </div>
                    </div>
                  )}

                  {formFieldErrors.sourceUrl && (
                    <span className="text-[11px] font-semibold text-rose-600 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{formFieldErrors.sourceUrl}</span>
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* 2. Thông tin bài học (Video Info) */}
            <div className="bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200/90 dark:border-slate-800 p-4 sm:p-5 shadow-xs space-y-4">
              {/* Tiêu đề video */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <label className="font-bold text-slate-800 dark:text-slate-200">
                    Tiêu đề video bài học <span className="text-rose-500 font-extrabold">*</span>
                  </label>
                  <span className="text-[11px] font-mono text-slate-400">
                    {title.length}/150
                  </span>
                </div>
                <input
                  type="text"
                  maxLength={150}
                  value={title}
                  readOnly={isReadOnly}
                  disabled={isReadOnly}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  placeholder="Ví dụ: Đàm thoại tiếng Nhật đời sống hằng ngày - Bài 1"
                  className={cn(
                    "w-full px-3 py-2 text-xs sm:text-sm rounded-xl border bg-slate-50 dark:bg-[#0e161e] text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-[#5B8267]",
                    formFieldErrors.title
                      ? "border-rose-400 ring-1 ring-rose-400/20"
                      : "border-slate-200 dark:border-slate-700",
                    isReadOnly && "opacity-75 cursor-not-allowed"
                  )}
                />
                {formFieldErrors.title && (
                  <span className="text-[11px] font-semibold text-rose-600 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{formFieldErrors.title}</span>
                  </span>
                )}
              </div>

              {/* Đường dẫn Slug */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <label className="font-semibold text-slate-700 dark:text-slate-300">
                    Đường dẫn bài học
                  </label>
                  <button
                    type="button"
                    disabled={isReadOnly}
                    onClick={() => {
                      if (isReadOnly) return;
                      setIsSlugEditedManually(false);
                      setVideoSlug(toSlug(title));
                      setFormFieldErrors((prev) => ({ ...prev, slug: "" }));
                    }}
                    className={cn(
                      "text-[11px] text-[#5B8267] dark:text-[#7ba989] font-semibold hover:underline",
                      isReadOnly && "opacity-50 cursor-not-allowed pointer-events-none"
                    )}
                  >
                    Tự động tạo
                  </button>
                </div>
                <div
                  className={cn(
                    "flex items-center gap-1.5 bg-slate-50 dark:bg-[#0e161e] px-3 py-1.5 rounded-xl border text-xs transition-all",
                    formFieldErrors.slug || isDuplicateSlug
                      ? "border-rose-400 ring-1 ring-rose-400/20"
                      : "border-slate-200 dark:border-slate-700"
                  )}
                >
                  <span className="text-slate-400 font-mono select-none whitespace-nowrap">
                    rakushu.jp/video/
                  </span>
                  <span className="font-mono text-slate-500 bg-slate-200 dark:bg-slate-800 px-1.5 py-0.5 rounded select-none">
                    {userSlug || "user"}
                  </span>
                  <span className="text-slate-400 font-mono select-none">/</span>
                  <input
                    type="text"
                    value={videoSlug}
                    readOnly={isReadOnly}
                    disabled={isReadOnly}
                    onChange={(e) => {
                      if (isReadOnly) return;
                      setIsSlugEditedManually(true);
                      setVideoSlug(cleanInputSlug(e.target.value));
                      setFormFieldErrors((prev) => ({ ...prev, slug: "" }));
                    }}
                    placeholder="ten-video-slug"
                    className={cn(
                      "flex-1 bg-transparent font-mono text-slate-800 dark:text-slate-200 focus:outline-none",
                      isReadOnly && "cursor-not-allowed text-slate-500"
                    )}
                  />
                </div>
                {(formFieldErrors.slug || isDuplicateSlug) && (
                  <span className="text-[11px] font-semibold text-rose-600 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {formFieldErrors.slug ||
                        "Đường dẫn (slug) này bị trùng với video đã có. Vui lòng đổi slug khác."}
                    </span>
                  </span>
                )}
              </div>

              {/* 2 Cột: Thể loại nội dung & Thời lượng */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
                {/* Thể loại */}
                <div className="sm:col-span-8 space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <label className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1">
                      <Tag className="w-3.5 h-3.5 text-[#5B8267]" />
                      <span>Thể loại nội dung</span>
                      <span className="text-rose-500 font-extrabold">*</span>
                    </label>
                    {isLoadingCategories && (
                      <span className="text-[10px] text-slate-400 flex items-center gap-1 font-mono">
                        <Loader2 className="w-3 h-3 animate-spin" /> Đang tải...
                      </span>
                    )}
                  </div>

                  <div className="relative" ref={categoryDropdownRef}>
                    <button
                      type="button"
                      disabled={isReadOnly}
                      onClick={() => {
                        if (!isReadOnly) setIsCategoryDropdownOpen((prev) => !prev);
                      }}
                      className={cn(
                        "w-full rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none transition-all flex items-center justify-between gap-2 text-left border cursor-pointer",
                        formFieldErrors.category
                          ? "border-rose-400 bg-rose-50/20"
                          : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-800 dark:text-slate-200",
                        isReadOnly && "opacity-75 cursor-not-allowed"
                      )}
                    >
                      {selectedCategory ? (
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: selectedCategoryColor }}
                          />
                          <span className="truncate">{selectedCategory.name}</span>
                          {selectedCategory.japaneseName && (
                            <span className="text-[11px] text-slate-400 truncate">
                              ({selectedCategory.japaneseName})
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-400">-- Chọn thể loại --</span>
                      )}
                      <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                    </button>

                    {isCategoryDropdownOpen && (
                      <div className="absolute top-full left-0 right-0 mt-1 z-40 bg-white dark:bg-[#151f28] rounded-xl shadow-xl border border-slate-200 dark:border-slate-700 p-1.5 space-y-0.5 max-h-56 overflow-y-auto">
                        {categories.map((c) => {
                          const isSel = c.id === contentCategoryId;
                          const color = getCategoryColor(c);
                          return (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => {
                                setContentCategoryId(c.id);
                                setIsCategoryDropdownOpen(false);
                                setFormFieldErrors((prev) => ({ ...prev, category: "" }));
                              }}
                              className={cn(
                                "w-full px-2.5 py-1.5 rounded-lg text-left text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer",
                                isSel
                                  ? "bg-[#5B8267]/15 text-[#5B8267] font-bold"
                                  : "hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300"
                              )}
                            >
                              <div className="flex items-center gap-2 truncate">
                                <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: color }} />
                                <span className="truncate">{c.name}</span>
                                {c.japaneseName && (
                                  <span className="text-[10px] text-slate-400">({c.japaneseName})</span>
                                )}
                              </div>
                              {isSel && <Check className="w-3.5 h-3.5 text-[#5B8267]" />}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                  {formFieldErrors.category && (
                    <span className="text-[11px] font-semibold text-rose-600 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{formFieldErrors.category}</span>
                    </span>
                  )}
                </div>

                {/* Thời lượng */}
                <div className="sm:col-span-4 space-y-1">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-[#5B8267]" />
                    <span>Thời lượng</span>
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={duration}
                      readOnly={sourceMode === "upload" || sourceMode === "youtube" || isReadOnly}
                      disabled={isReadOnly}
                      onChange={(e) => {
                        if (sourceMode === "youtube" || sourceMode === "upload") return;
                        setDuration(e.target.value);
                      }}
                      placeholder="00:00:00"
                      className={cn(
                        "w-full px-3 py-2 text-xs font-mono font-bold rounded-xl border text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#5B8267]",
                        formFieldErrors.duration
                          ? "border-rose-400 ring-1 ring-rose-400/20"
                          : "border-slate-200 dark:border-slate-700",
                        sourceMode === "upload" || sourceMode === "youtube" || isReadOnly
                          ? "bg-slate-100 dark:bg-slate-800/80 cursor-not-allowed pr-9"
                          : "bg-slate-50 dark:bg-[#0e161e]"
                      )}
                    />
                    {(sourceMode === "upload" || sourceMode === "youtube") && (
                      <Lock className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    )}
                  </div>
                  {formFieldErrors.duration && (
                    <span className="text-[11px] font-semibold text-rose-600 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{formFieldErrors.duration}</span>
                    </span>
                  )}
                </div>
              </div>

              {/* 2 Cột: Chuỗi bài học (Series) & Thứ tự (Sort Order) */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
                {/* Series */}
                <div className="sm:col-span-8 space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <label className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                      <Layers className="w-3.5 h-3.5 text-[#5B8267]" />
                      <span>Chuỗi bài</span>
                    </label>
                    <Link
                      href="/my-series"
                      target="_blank"
                      className="text-[11px] text-[#5B8267] dark:text-[#7ba989] hover:underline font-semibold inline-flex items-center gap-0.5"
                    >
                      <span>Quản lý series</span>
                      <ExternalLink className="w-2.5 h-2.5" />
                    </Link>
                  </div>

                  <div className="relative" ref={seriesDropdownRef}>
                    <button
                      type="button"
                      disabled={isReadOnly}
                      onClick={() => {
                        if (!isReadOnly) setIsSeriesDropdownOpen((prev) => !prev);
                      }}
                      className={cn(
                        "w-full rounded-xl px-3 py-2 text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-800 dark:text-slate-200 flex items-center justify-between gap-2 text-left cursor-pointer",
                        isReadOnly && "opacity-75 cursor-not-allowed"
                      )}
                    >
                      {selectedSeries ? (
                        <div className="flex items-center gap-2 min-w-0">
                          <Layers className="w-3.5 h-3.5 text-[#5B8267] shrink-0" />
                          <span className="truncate">{selectedSeries.name}</span>
                        </div>
                      ) : (
                        <span className="text-slate-400">-- Video lẻ (Không thuộc chuỗi) --</span>
                      )}
                      <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                    </button>

                    {isSeriesDropdownOpen && (
                      <div className="absolute top-full left-0 right-0 mt-1 z-40 bg-white dark:bg-[#151f28] rounded-xl shadow-xl border border-slate-200 dark:border-slate-700 p-1.5 space-y-0.5 max-h-56 overflow-y-auto">
                        <button
                          type="button"
                          onClick={() => {
                            setSeriesId("");
                            setHasManualSortOrder(false);
                            setIsSeriesDropdownOpen(false);
                            setFormFieldErrors((prev) => ({ ...prev, sortOrder: "" }));
                          }}
                          className={cn(
                            "w-full px-2.5 py-1.5 rounded-lg text-left text-xs flex items-center justify-between transition-colors cursor-pointer",
                            !seriesId
                              ? "bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-bold"
                              : "hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300"
                          )}
                        >
                          <span>-- Video lẻ (Không thuộc chuỗi) --</span>
                          {!seriesId && <Check className="w-3.5 h-3.5" />}
                        </button>
                        {mySeries.map((s) => {
                          const isSel = s.id === seriesId;
                          return (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() => {
                                setSeriesId(s.id);
                                setHasManualSortOrder(false);
                                setIsSeriesDropdownOpen(false);
                                setFormFieldErrors((prev) => ({ ...prev, sortOrder: "" }));
                              }}
                              className={cn(
                                "w-full px-2.5 py-1.5 rounded-lg text-left text-xs flex items-center justify-between transition-colors cursor-pointer",
                                isSel
                                  ? "bg-[#5B8267]/15 text-[#5B8267] font-bold"
                                  : "hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300"
                              )}
                            >
                              <span className="truncate">{s.name}</span>
                              {isSel && <Check className="w-3.5 h-3.5 text-[#5B8267]" />}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {/* Thứ tự */}
                <div className="sm:col-span-4 space-y-1">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center justify-between gap-2">
                    <span>Thứ tự bài</span>
                    {(formFieldErrors.sortOrder || isDuplicateSortOrder) ? (
                      <button
                        type="button"
                        disabled={isReadOnly}
                        onClick={() => {
                          if (isReadOnly) return;
                          setSortOrder(suggestedSortOrder);
                          setHasManualSortOrder(false);
                          setFormFieldErrors((prev) => ({ ...prev, sortOrder: "" }));
                        }}
                        className="text-[10.5px] text-[#5B8267] dark:text-[#7ba989] font-semibold hover:underline cursor-pointer"
                      >
                        Dùng số {suggestedSortOrder}
                      </button>
                    ) : (
                      <span className="text-[10px] text-slate-400 font-mono">Bắt đầu từ 1</span>
                    )}
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={sortOrder}
                    readOnly={isReadOnly}
                    disabled={isReadOnly}
                    onChange={(e) => {
                      if (isReadOnly) return;
                      const val = parseInt(e.target.value, 10);
                      setHasManualSortOrder(true);
                      setSortOrder(isNaN(val) ? 1 : Math.max(1, val));
                      setFormFieldErrors((prev) => ({ ...prev, sortOrder: "" }));
                    }}
                    className={cn(
                      "w-full px-3 py-2 text-xs font-mono font-bold rounded-xl border bg-slate-50 dark:bg-[#0e161e] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]",
                      formFieldErrors.sortOrder || isDuplicateSortOrder
                        ? "border-rose-400 ring-1 ring-rose-400/20"
                        : "border-slate-200 dark:border-slate-700",
                      isReadOnly && "opacity-75 cursor-not-allowed"
                    )}
                  />
                  {(formFieldErrors.sortOrder || isDuplicateSortOrder) && (
                    <span className="text-[11px] font-semibold text-rose-600 flex items-start gap-1 leading-snug">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span>{formFieldErrors.sortOrder || sortOrderDuplicateMessage}</span>
                    </span>
                  )}
                </div>
              </div>

              {/* Tóm tắt nội dung video */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                  Tóm tắt nội dung video <span className="text-rose-500 font-extrabold">*</span>
                </label>
                <div className="flex items-start gap-2 px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200/90 dark:border-amber-800/50 text-[11px] font-medium text-amber-800 dark:text-amber-300 leading-relaxed">
                  <AlertCircle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <span>
                    <strong className="font-semibold">Lưu ý:</strong> Cung cấp tóm tắt, mô tả nội dung video để phục vụ chức năng Hỏi Đáp với AI.
                  </span>
                </div>
                <textarea
                  rows={3}
                  value={description}
                  readOnly={isReadOnly}
                  disabled={isReadOnly}
                  required
                  onChange={(e) => {
                    if (isReadOnly) return;
                    const val = e.target.value;
                    setDescription(val);
                    setFormFieldErrors((prev) => ({
                      ...prev,
                      description: val.trim()
                        ? ""
                        : prev.description
                          ? "Cung cấp tóm tắt mô tả nội dung video để phục vụ chức năng Hỏi Đáp với AI."
                          : "",
                    }));
                  }}
                  onBlur={(e) => {
                    if (isReadOnly) return;
                    if (!e.target.value.trim()) {
                      setFormFieldErrors((prev) => ({
                        ...prev,
                        description:
                          "Cung cấp tóm tắt mô tả nội dung video để phục vụ chức năng Hỏi Đáp với AI.",
                      }));
                    }
                  }}
                  placeholder="Giới thiệu nội dung trọng tâm, các mẫu câu hoặc từ vựng đáng chú ý..."
                  className={cn(
                    "w-full px-3 py-2 text-xs sm:text-sm rounded-xl border bg-slate-50 dark:bg-[#0e161e] text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-[#5B8267] resize-none leading-relaxed",
                    formFieldErrors.description
                      ? "border-rose-400 ring-1 ring-rose-400/20"
                      : "border-slate-200 dark:border-slate-700",
                    isReadOnly && "opacity-75 cursor-not-allowed"
                  )}
                />
                {formFieldErrors.description && (
                  <span className="text-[11px] font-semibold text-rose-600 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{formFieldErrors.description}</span>
                  </span>
                )}
              </div>
            </div>

            {/* 3. Ảnh bìa (Thumbnail) */}
            <div className="bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200/90 dark:border-slate-800 p-4 sm:p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <ImageIcon className="w-4 h-4 text-[#5B8267]" />
                  <span>Ảnh bìa</span>
                  <span className="text-rose-500 font-extrabold">*</span>
                </span>
                {(thumbnailKey || selectedThumbnailFile || thumbnailPreviewUrl) && !isReadOnly && (
                  <button
                    type="button"
                    onClick={() => {
                      if (isReadOnly) return;
                      setThumbnailKey("");
                      setSelectedThumbnailFile(null);
                      setThumbnailPreviewUrl("");
                    }}
                    className="text-[11px] text-rose-500 hover:text-rose-600 font-semibold flex items-center gap-1"
                  >
                    <X className="w-3 h-3" />
                    <span>Gỡ ảnh</span>
                  </button>
                )}
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-4">
                {/* Thumbnail Preview box */}
                <div
                  onClick={() => {
                    if (!isReadOnly) thumbnailInputRef.current?.click();
                  }}
                  className={cn(
                    "w-full sm:w-48 aspect-video rounded-xl border-2 border-dashed flex items-center justify-center overflow-hidden shrink-0 transition-all group relative",
                    isReadOnly ? "cursor-not-allowed opacity-80" : "cursor-pointer",
                    thumbnailPreviewUrl
                      ? "border-[#5B8267]/50 dark:border-[#7da78c]/65 bg-black/5"
                      : "border-slate-300 dark:border-slate-700 hover:border-[#5B8267] bg-slate-50 dark:bg-slate-800/40"
                  )}
                >
                  {thumbnailPreviewUrl ? (
                    <>
                      <img
                        src={thumbnailPreviewUrl}
                        alt="Thumbnail preview"
                        className="w-full h-full object-cover"
                      />
                      {!isReadOnly && (
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                          <span className="px-2 py-1 rounded bg-white text-[10px] font-bold text-slate-800 shadow">
                            Đổi ảnh
                          </span>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="text-center p-3">
                      <ImageIcon className="w-6 h-6 text-slate-400 mx-auto mb-1 group-hover:text-[#5B8267] transition-colors" />
                      <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
                        Chọn ảnh từ máy
                      </span>
                    </div>
                  )}
                </div>

                {/* Helpful tips */}
                <div className="text-xs space-y-1.5 flex-1">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={isReadOnly}
                      onClick={() => {
                        if (!isReadOnly) thumbnailInputRef.current?.click();
                      }}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 font-semibold text-slate-700 dark:text-slate-200 text-xs transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Tải ảnh từ thiết bị
                    </button>
                    {(videoPreviewUrl || youtubeVideoId) && (
                      <button
                        type="button"
                        disabled={isReadOnly || isCapturingThumbnail}
                        onClick={() => {
                          if (!isReadOnly) handleCaptureFrame();
                        }}
                        className="px-3 py-1.5 rounded-lg border border-[#5B8267]/40 bg-[#5B8267]/10 hover:bg-[#5B8267]/20 font-semibold text-[#5B8267] dark:text-[#7ba989] text-xs transition-colors flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                      >
                        {isCapturingThumbnail ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Camera className="w-3.5 h-3.5" />
                        )}
                        <span>Lấy từ video phát</span>
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    Khuyến nghị tỉ lệ 16:9 (1280x720). Bạn cũng có thể mở video bên phải và bấm nút camera để chụp khung hình trực tiếp.
                  </p>
                  {formFieldErrors.thumbnail && (
                    <span className="text-[11px] font-semibold text-rose-600 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{formFieldErrors.thumbnail}</span>
                    </span>
                  )}
                </div>
              </div>
            </div>
          </fieldset>

          {/* ── CỘT PHẢI: Xem trước video & Khung xác nhận ── */}
          <div className="lg:col-span-5 xl:col-span-4 sticky top-20 space-y-4">
            {/* 1. Video Preview Player */}
            <div className="bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200/90 dark:border-slate-800 overflow-hidden shadow-xs">
              <div className="flex items-center justify-between px-3.5 py-2.5 bg-slate-50 dark:bg-[#0e161e] border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
                  <Play className="w-3.5 h-3.5 fill-[#5B8267] text-[#5B8267]" />
                  <span>Xem trước video</span>
                </div>
                {((videoPreviewUrl && !videoPlaybackError) || youtubeVideoId) && (
                  <button
                    type="button"
                    disabled={isReadOnly || isCapturingThumbnail}
                    onClick={() => {
                      if (!isReadOnly) handleCaptureFrame();
                    }}
                    className={cn(
                      "inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[10px] font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 transition-colors",
                      isReadOnly || isCapturingThumbnail
                        ? "opacity-50 cursor-not-allowed pointer-events-none"
                        : "cursor-pointer"
                    )}
                    title="Chụp khung hình hiện tại làm ảnh bìa"
                  >
                    {isCapturingThumbnail ? (
                      <Loader2 className="w-3 h-3 text-[#5B8267] animate-spin" />
                    ) : (
                      <Camera className="w-3 h-3 text-[#5B8267]" />
                    )}
                    <span>Lấy ảnh bìa</span>
                  </button>
                )}
              </div>

              <div className="aspect-video w-full bg-slate-950 relative flex items-center justify-center">
                {youtubeVideoId ? (
                  <YouTubePreviewPlayer
                    videoId={youtubeVideoId}
                    title={youtubeMeta?.title || title}
                    thumbnailUrl={thumbnailPreviewUrl || youtubeMeta?.thumbnailUrl}
                    controllerRef={ytPreviewRef}
                    onDurationDetected={(dur) => {
                      if (dur > 0) {
                        const maxAllowedSeconds = getMaxAllowedDurationSeconds();
                        if (maxAllowedSeconds > 0 && dur > maxAllowedSeconds) {
                          rejectOversizedYoutube(youtubeVideoId);
                          return;
                        }
                        exactVideoDurationSecondsRef.current = dur;
                        setExactVideoDurationSeconds(dur);
                        setDuration(secondsToTimeSpanString(dur));
                        setFormFieldErrors((prev) => ({ ...prev, duration: "" }));
                      }
                    }}
                  />
                ) : videoPreviewUrl ? (
                  videoPlaybackError ? (
                    <div className="p-4 text-center text-xs text-slate-400 space-y-1">
                      <AlertCircle className="w-6 h-6 text-amber-500 mx-auto" />
                      <p>Không thể phát bản xem trước định dạng này.</p>
                    </div>
                  ) : (
                    <video
                      ref={videoPlayerRef}
                      src={videoPreviewUrl}
                      controls
                      playsInline
                      onLoadedMetadata={(e) => {
                        const dur = Number(e.currentTarget.duration || 0);
                        if (!Number.isFinite(dur) || dur <= 0) return;
                        const maxAllowedSeconds = getMaxAllowedDurationSeconds();
                        if (maxAllowedSeconds > 0 && dur > maxAllowedSeconds) {
                          rejectOversizedLocalFile();
                          return;
                        }
                        exactVideoDurationSecondsRef.current = dur;
                        setExactVideoDurationSeconds(dur);
                        setDuration(secondsToClockString(dur));
                      }}
                      onError={() => setVideoPlaybackError(true)}
                      className="w-full h-full object-contain"
                    />
                  )
                ) : (
                  <div className="p-6 text-center text-xs text-slate-500 space-y-2">
                    <Film className="w-8 h-8 text-slate-600 mx-auto opacity-40" />
                    <p className="font-medium text-slate-400">Chưa có video để xem trước</p>
                    <p className="text-[11px] text-slate-500">
                      {sourceMode === "upload"
                        ? "Chọn tệp ở bên trái để xem video trực tiếp tại đây."
                        : "Dán link YouTube ở bên trái để xem trước."}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* 2. Khung Tóm tắt & Xác nhận (Summary & Action Card) */}
            <div className="bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200/90 dark:border-slate-800 p-4 sm:p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#5B8267]" />
                  <span className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                    Tóm tắt thông tin video
                  </span>
                </div>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20">
                  Chờ kiểm định
                </span>
              </div>

              {/* Thông tin tóm tắt */}
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                  <span>Nguồn tải:</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {sourceMode === "upload" ? "Tệp tải lên máy tính" : "Import từ YouTube"}
                  </span>
                </div>

                <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                  <span>Thể loại:</span>
                  {selectedCategory ? (
                    <span
                      className="px-2 py-0.5 rounded-md text-[11px] font-bold text-white shadow-2xs"
                      style={{ backgroundColor: selectedCategoryColor }}
                    >
                      {selectedCategory.name}
                    </span>
                  ) : (
                    <span className="text-slate-400 italic">Chưa chọn</span>
                  )}
                </div>

                <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                  <span>Chuỗi bài:</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[160px]">
                    {selectedSeries?.name || "Video lẻ"}
                  </span>
                </div>

                <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                  <span>Thời lượng:</span>
                  <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                    {duration}
                  </span>
                </div>

                <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                  <span>Người nạp:</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {userFullName || userSlug || "Learner"}
                  </span>
                </div>
              </div>

              {/* Progress bar khi đang upload */}
              {isUploading && (
                <div className="space-y-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-[#5B8267] flex items-center gap-1.5">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>{statusText || "Đang tải video..."}</span>
                    </span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white">
                      {uploadProgress}%
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                    <div
                      className="h-full bg-[#5B8267] transition-all duration-200"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                  {totalBytes > 0 && (
                    <div className="text-[10px] font-mono text-slate-400 text-right">
                      {formatBytes(uploadedBytes)} / {formatBytes(totalBytes)}
                    </div>
                  )}
                </div>
              )}

              {/* Nút Submit chính */}
              <div className="space-y-2 pt-2">
                <button
                  type="button"
                  onClick={handleSubmitVideo}
                  disabled={isSubmitting || isUploading || isCompleted || !formValidation.isValid}
                  title={!formValidation.isValid ? formValidation.firstError : undefined}
                  className="w-full py-3 px-4 rounded-xl bg-[#5B8267] hover:bg-[#4a6b54] text-white text-xs sm:text-sm font-bold shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-[#5B8267] cursor-pointer active:scale-[0.99]"
                >
                  {isSubmitting || isUploading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>{statusText || "Đang xử lý..."}</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>Xác nhận &amp; Gửi kiểm duyệt</span>
                    </>
                  )}
                </button>

                {!formValidation.isValid && !isSubmitting && !isUploading && !isCompleted && (
                  <p className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 flex items-start gap-1.5 px-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>{formValidation.firstError}</span>
                  </p>
                )}

                {isUploading && (
                  <button
                    type="button"
                    onClick={handleCancelUpload}
                    className="w-full py-1.5 text-xs text-rose-500 hover:text-rose-600 font-semibold transition-colors"
                  >
                    Hủy tải lên
                  </button>
                )}

                <p className="text-[11px] text-slate-400 text-center leading-relaxed pt-1">
                  {sourceMode === "youtube"
                    ? "Video YouTube sẽ trải qua quy trình Importing → Moderating → Pending. Nếu nội dung không hợp lệ sẽ tự động chuyển sang Rejected."
                    : "Video tải lên sẽ ở trạng thái Moderating để kiểm duyệt nội dung trước khi chuyển sang Pending. Nếu không hợp lệ sẽ tự động chuyển sang Rejected."}
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function UploadPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f8fafc] dark:bg-[#0b131a] flex items-center justify-center text-slate-400 text-xs">
          Đang tải trang nạp video...
        </div>
      }
    >
      <UploadContent />
    </Suspense>
  );
}
