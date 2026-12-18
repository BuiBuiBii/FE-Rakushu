"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
import {
  storageApi,
  videoApi,
  contentCategoryApi,
  seriesApi,
  profileApi,
} from "@/api";
import { ContentCategoryResponse } from "@/types/content-category";
import { SeriesResponse } from "@/types/series";
import { CreateVideoRequest } from "@/types/video-api";
import { toSlug, cleanInputSlug } from "@/lib/slug";
import { parseApiError } from "@/lib/api-error";
import { cn } from "@/lib/utils";
import { showTopToast } from "@/lib/toast-helper";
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
  type YouTubeOEmbedMetadata,
} from "@/lib/youtube";
import {
  YouTubePreviewPlayer,
  type YouTubePreviewPlayerHandle,
} from "@/components/upload/youtube-preview-player";
import {
  DURATION_EXCEEDED_TOAST,
  extractVideoDurationInfo,
  fetchMaxUploadDurationMinutes,
  isDurationExceededApiError,
  parseTimeSpanToSeconds,
  secondsToClockString,
} from "@/components/upload";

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



function getCategoryColor(category?: ContentCategoryResponse | null): string {
  if (!category) return "#5B8267";
  if (category.themeColor && category.themeColor.trim()) return category.themeColor.trim();
  if (category.badgeColor && category.badgeColor.trim()) return category.badgeColor.trim();

  const palette = [
    "#5B8267",
    "#2E90D9",
    "#E8A33D",
    "#E86A92",
    "#7C3AED",
    "#E11D48",
    "#10B981",
    "#0D9488",
    "#475569",
  ];
  const str = category.code || category.name || category.id || "";
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  return palette[Math.abs(hash) % palette.length];
}

export default function CuratorUploadVideoPage() {
  const router = useRouter();

  // Kiểu tải lên: chỉ hỗ trợ tải tệp từ máy (ẩn import link YouTube)
  const [sourceMode] = useState<"upload" | "youtube">("upload");
  const [youtubeMeta, setYoutubeMeta] = useState<YouTubeOEmbedMetadata | null>(null);
  const [isFetchingYoutubeMeta, setIsFetchingYoutubeMeta] = useState<boolean>(false);
  const autoFilledYoutubeTitleRef = useRef<string>("");

  // Video file & S3 metadata
  const [videoKey, setVideoKey] = useState<string>("");
  const [fileName, setFileName] = useState<string>("");
  const [fileSize, setFileSize] = useState<number>(0);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  // Upload progress states
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [uploadedBytes, setUploadedBytes] = useState<number>(0);
  const [totalBytes, setTotalBytes] = useState<number>(0);
  const [statusText, setStatusText] = useState<string>("");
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
  const [userSlug, setUserSlug] = useState<string>("curator");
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
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("");
  const [selectedSeriesId, setSelectedSeriesId] = useState<string>("");
  const [sortOrder, setSortOrder] = useState<number>(1);
  const [hasManualSortOrder, setHasManualSortOrder] = useState<boolean>(false);
  const [sourceType, setSourceType] = useState<string>("Curated");
  const [sourceUrl, setSourceUrl] = useState<string>("");
  const [thumbnailKey, setThumbnailKey] = useState<string>("");
  const [thumbnailPreviewUrl, setThumbnailPreviewUrl] = useState<string>("");
  const [selectedThumbnailFile, setSelectedThumbnailFile] = useState<File | null>(null);
  const [isUploadingThumbnail, setIsUploadingThumbnail] = useState<boolean>(false);

  // Metadata: Categories & Series
  const [categories, setCategories] = useState<ContentCategoryResponse[]>([]);
  const [seriesList, setSeriesList] = useState<SeriesResponse[]>([]);
  const [isLoadingMetadata, setIsLoadingMetadata] = useState<boolean>(true);

  // Tập slug & thứ tự bài đã tồn tại để kiểm tra trùng thời gian thực
  const [existingFullSlugs, setExistingFullSlugs] = useState<Set<string>>(() => new Set());
  const [existingMyVideosSlugs, setExistingMyVideosSlugs] = useState<Set<string>>(() => new Set());
  const [seriesSortOrdersMap, setSeriesSortOrdersMap] = useState<Map<string, Set<number>>>(() => new Map());
  const [standaloneSortOrders, setStandaloneSortOrders] = useState<Set<number>>(() => new Set());
  const [selectedSeriesSortOrders, setSelectedSeriesSortOrders] = useState<Set<number>>(() => new Set());

  // Submit states
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [formFieldErrors, setFormFieldErrors] = useState<Record<string, string>>({});
  const isReadOnly = isSubmitting || isUploading;

  // Video preview player states
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string>("");
  const [videoPlaybackError, setVideoPlaybackError] = useState<boolean>(false);
  const videoPlayerRef = useRef<HTMLVideoElement | null>(null);
  const ytPreviewRef = useRef<YouTubePreviewPlayerHandle | null>(null);
  const [isCapturingThumbnail, setIsCapturingThumbnail] = useState<boolean>(false);

  // Dropdowns state
  const [isCategoryDropdownOpen, setIsCategoryDropdownOpen] = useState<boolean>(false);
  const categoryDropdownRef = useRef<HTMLDivElement | null>(null);
  const [isSeriesDropdownOpen, setIsSeriesDropdownOpen] = useState<boolean>(false);
  const seriesDropdownRef = useRef<HTMLDivElement | null>(null);

  // Series đang được chọn
  const selectedSeries = useMemo(() => {
    return seriesList.find((s) => s.id === selectedSeriesId) || undefined;
  }, [seriesList, selectedSeriesId]);

  // Thể loại đang được chọn
  const selectedCategory = useMemo(() => {
    return categories.find((c) => c.id === selectedCategoryId) || undefined;
  }, [categories, selectedCategoryId]);

  const selectedCategoryColor = useMemo(() => {
    return selectedCategory ? getCategoryColor(selectedCategory) : "#5B8267";
  }, [selectedCategory]);

  // Click outside dropdowns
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

  // 1. Tải Categories & Series từ API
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
        console.warn("Không thể tải metadata cho curator upload:", err);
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
          setUserFullName(name);
          setUserSlug(toSlug(name) || "curator");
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

  // 2b. Tải danh sách video hiện có để kiểm tra trùng slug & trùng thứ tự bài theo Series/Video lẻ
  useEffect(() => {
    let isMounted = true;
    const fetchPaginatedVideos = async (
      fetcher: (params: { pageNumber: number; pageSize: number }) => Promise<any>
    ) => {
      const collected: any[] = [];
      const pageSize = 100;
      const maxPages = 5;
      for (let page = 1; page <= maxPages; page += 1) {
        const res = await fetcher({ pageNumber: page, pageSize });
        const items = Array.isArray(res?.items) ? res.items : [];
        collected.push(...items);
        const totalPages = typeof res?.totalPages === "number" ? res.totalPages : 1;
        if (items.length < pageSize || page >= totalPages) break;
      }
      return collected;
    };

    const fetchExistingVideos = async () => {
      try {
        const [allRes, myRes, curatedRes] = await Promise.allSettled([
          fetchPaginatedVideos((p) => videoApi.getAllVideos(p)),
          fetchPaginatedVideos((p) => videoApi.getMyVideos(p)),
          fetchPaginatedVideos((p) => videoApi.getCuratedVideos(p)),
        ]);

        if (!isMounted) return;

        const fullSlugs = new Set<string>();
        const mySlugs = new Set<string>();
        const seriesOrders = new Map<string, Set<number>>();
        const standaloneOrders = new Set<number>();

        const collectItems = (
          items: any[],
          trackAsMine = false
        ) => {
          for (const item of items) {
            const rawSlug = (item?.slug || "").trim().toLowerCase();
            if (rawSlug) {
              fullSlugs.add(rawSlug);
              if (trackAsMine) {
                mySlugs.add(rawSlug);
              }
            }
            const order = Number(item?.sortOrder);
            if (Number.isInteger(order) && order > 0) {
              const sId = item?.series?.id || item?.seriesId || "";
              if (sId) {
                let set = seriesOrders.get(sId);
                if (!set) {
                  set = new Set<number>();
                  seriesOrders.set(sId, set);
                }
                set.add(order);
              } else {
                standaloneOrders.add(order);
              }
            }
          }
        };

        if (allRes.status === "fulfilled") collectItems(allRes.value, false);
        if (curatedRes.status === "fulfilled") collectItems(curatedRes.value, false);
        if (myRes.status === "fulfilled") collectItems(myRes.value, true);

        setExistingFullSlugs(fullSlugs);
        setExistingMyVideosSlugs(mySlugs);
        setSeriesSortOrdersMap(seriesOrders);
        setStandaloneSortOrders(standaloneOrders);
      } catch (err) {
        console.warn("Không thể tải danh sách video để kiểm tra trùng lặp:", err);
      }
    };

    fetchExistingVideos();
    return () => {
      isMounted = false;
    };
  }, []);

  // 2c. Tải riêng danh sách thứ tự bài khi Curator chọn một Series cụ thể
  useEffect(() => {
    if (!selectedSeriesId) {
      setSelectedSeriesSortOrders(new Set());
      return;
    }

    let isMounted = true;
    const fetchSeriesVideos = async () => {
      try {
        const [allRes, myRes, curatedRes] = await Promise.allSettled([
          videoApi.getAllVideos({ seriesId: selectedSeriesId, pageNumber: 1, pageSize: 100 }),
          videoApi.getMyVideos({ seriesId: selectedSeriesId, pageNumber: 1, pageSize: 100 }),
          videoApi.getCuratedVideos({ seriesId: selectedSeriesId, pageNumber: 1, pageSize: 100 }),
        ]);

        if (!isMounted) return;

        const orders = new Set<number>();
        const collect = (res: PromiseSettledResult<any>) => {
          if (res.status !== "fulfilled" || !Array.isArray(res.value?.items)) return;
          for (const item of res.value.items) {
            const itemSeriesId = item?.series?.id || item?.seriesId || "";
            if ((item?.series !== undefined || item?.seriesId !== undefined) && itemSeriesId !== selectedSeriesId) {
              continue;
            }
            const order = Number(item?.sortOrder);
            if (Number.isInteger(order) && order > 0) {
              orders.add(order);
            }
          }
        };

        collect(allRes);
        collect(myRes);
        collect(curatedRes);
        setSelectedSeriesSortOrders(orders);
      } catch {
        // Bỏ qua nếu API lỗi tạm thời; đã có seriesSortOrdersMap dự phòng
      }
    };

    fetchSeriesVideos();
    return () => {
      isMounted = false;
    };
  }, [selectedSeriesId]);

  // 3. Cleanup abort controller
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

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

  const youtubeVideoId = useMemo(() => {
    if (sourceMode !== "youtube") return null;
    return extractYouTubeVideoId(sourceUrl);
  }, [sourceMode, sourceUrl]);

  // 4. Tạo URL xem trước video từ selectedFile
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

  // 4b. Tự động lấy thông tin YouTube (tiêu đề, tác giả, thumbnail, thời lượng) khi nhập link YouTube
  useEffect(() => {
    if (!youtubeVideoId) {
      setYoutubeMeta(null);
      setIsFetchingYoutubeMeta(false);
      return;
    }

    const fallbackThumb = getYouTubeThumbnailUrl(youtubeVideoId);
    setThumbnailPreviewUrl((prev) =>
      !selectedThumbnailFileRef.current && !thumbnailKeyRef.current
        ? fallbackThumb
        : prev || fallbackThumb
    );
    setFormFieldErrors((prev) => ({ ...prev, thumbnail: "" }));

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

    fetchYouTubeOEmbedMetadata(normalizeYouTubeWatchUrl(youtubeVideoId), controller.signal)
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
            if (!prevTitle.trim() || prevTitle === autoFilledYoutubeTitleRef.current) {
              autoFilledYoutubeTitleRef.current = metaTitle;
              if (!isSlugEditedManuallyRef.current) {
                setVideoSlug(toSlug(metaTitle));
              }
              setFormFieldErrors((prev) => ({ ...prev, title: "", slug: "" }));
              return metaTitle;
            }
            return prevTitle;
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

    return () => {
      controller.abort();
    };
  }, [youtubeVideoId]);

  // 5. Chụp khung hình video làm thumbnail (hỗ trợ cả tệp video tải lên lẫn video YouTube đang phát)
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
          ? "📸 Đã trích xuất khung hình video YouTube làm ảnh bìa!"
          : "📸 Đã trích xuất khung hình video làm ảnh bìa!"
      );
    } catch (err) {
      console.warn("Lỗi khi chụp khung hình:", err);
    } finally {
      setIsCapturingThumbnail(false);
    }
  };

  // 6. Xử lý khi chọn File Video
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
      setUploadError("Tệp video bị lỗi hoặc có dung lượng 0 byte.");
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
    exactVideoDurationSecondsRef.current = seconds > 0 ? seconds : 0;
    setExactVideoDurationSeconds(seconds > 0 ? seconds : 0);
    setDuration(
      timeSpan && timeSpan !== "00:00:00" && timeSpan !== "00:00"
        ? timeSpan
        : "00:00:00"
    );

    if (!title) {
      const cleanTitle = file.name.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " ");
      setTitle(cleanTitle);
      if (!isSlugEditedManually) {
        setVideoSlug(toSlug(cleanTitle));
      }
    }

    setFormFieldErrors((prev) => ({ ...prev, video: "", duration: "" }));
    showToast("Đã chọn video học liệu!");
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
    setUploadProgress(0);
    setStatusText("Đã hủy tải lên.");
    showToast("Đã hủy quá trình tải lên video.");
  };

  // Kiểm tra trùng Slug & Thứ tự bài (tách riêng theo Series vs Video lẻ) theo thời gian thực
  const effectiveUserSlug = useMemo(
    () => (userSlug || toSlug(userFullName) || "curator").toLowerCase(),
    [userSlug, userFullName]
  );

  const effectiveVideoSlug = useMemo(
    () => (videoSlug.trim() || toSlug(title)).toLowerCase(),
    [videoSlug, title]
  );

  const effectiveFullSlug = useMemo(
    () => (effectiveVideoSlug ? `${effectiveUserSlug}/${effectiveVideoSlug}` : ""),
    [effectiveUserSlug, effectiveVideoSlug]
  );

  const isDuplicateSlug = useMemo(() => {
    if (!effectiveVideoSlug) return false;
    if (existingFullSlugs.has(effectiveFullSlug) || existingFullSlugs.has(effectiveVideoSlug)) {
      return true;
    }
    return Array.from(existingMyVideosSlugs).some((mySlug) => {
      const tail = mySlug.includes("/") ? (mySlug.split("/").pop() || "") : mySlug;
      return tail === effectiveVideoSlug;
    });
  }, [effectiveVideoSlug, effectiveFullSlug, existingFullSlugs, existingMyVideosSlugs]);

  const activeUsedSortOrders = useMemo(() => {
    if (selectedSeriesId) {
      const merged = new Set<number>(seriesSortOrdersMap.get(selectedSeriesId) || []);
      selectedSeriesSortOrders.forEach((order) => {
        merged.add(order);
      });
      return merged;
    }
    return standaloneSortOrders;
  }, [selectedSeriesId, seriesSortOrdersMap, selectedSeriesSortOrders, standaloneSortOrders]);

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
    if (!Number.isInteger(sortNum) || sortNum <= 0) return false;
    return activeUsedSortOrders.has(sortNum);
  }, [sortOrder, activeUsedSortOrders]);

  const sortOrderDuplicateMessage = useMemo(() => {
    if (!isDuplicateSortOrder) return "";
    if (selectedSeriesId) {
      return `Chuỗi "${selectedSeries?.name || "đã chọn"}" đã có video ở thứ tự ${sortOrder}. Vui lòng chọn số khác.`;
    }
    return `Video lẻ hiện đã có bài ở thứ tự ${sortOrder}. Vui lòng chọn số khác.`;
  }, [isDuplicateSortOrder, selectedSeriesId, selectedSeries?.name, sortOrder]);

  const formValidation = useMemo((): {
    isValid: boolean;
    firstError: string;
    fieldErrors: Record<string, string>;
  } => {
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
        errs.push("Vui lòng nhập liên kết video YouTube.");
        fieldErrors.sourceUrl = "Vui lòng dán link YouTube (youtube.com hoặc youtu.be).";
      } else if (!extractYouTubeVideoId(sourceUrl.trim())) {
        errs.push("Liên kết YouTube không hợp lệ. Vui lòng kiểm tra lại URL.");
        fieldErrors.sourceUrl = "Link YouTube không hợp lệ (ví dụ: https://www.youtube.com/watch?v=...).";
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

    if (!effectiveVideoSlug) {
      errs.push("Đường dẫn slug không được để trống.");
      fieldErrors.slug = "Đường dẫn slug là bắt buộc.";
    } else if (!/^[a-z0-9-]+$/.test(effectiveVideoSlug)) {
      errs.push("Slug chỉ được chứa chữ thường không dấu (a-z), chữ số (0-9) và dấu gạch nối (-).");
      fieldErrors.slug = "Chỉ dùng chữ thường, số và dấu gạch nối (-).";
    } else if (isDuplicateSlug) {
      errs.push("Đường dẫn (slug) bị trùng với video đã có. Vui lòng đổi slug khác.");
      fieldErrors.slug = "Đường dẫn (slug) bị trùng với video đã có. Vui lòng đổi slug khác.";
    }

    if (!selectedCategoryId || !selectedCategoryId.trim()) {
      errs.push("Vui lòng chọn thể loại nội dung cho video.");
      fieldErrors.category = "Vui lòng chọn thể loại nội dung.";
    }

    if (!description || !description.trim()) {
      errs.push("Cung cấp tóm tắt mô tả nội dung video để phục vụ chức năng Hỏi Đáp với AI.");
      fieldErrors.description = "Cung cấp tóm tắt mô tả nội dung video để phục vụ chức năng Hỏi Đáp với AI.";
    }

    const hasAutoYoutubeThumbnail = Boolean(youtubeVideoId);
    if (!thumbnailKey && !selectedThumbnailFile && !hasAutoYoutubeThumbnail) {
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
    title,
    effectiveVideoSlug,
    isDuplicateSlug,
    selectedCategoryId,
    description,
    youtubeVideoId,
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
            setExactVideoDurationSeconds(info.seconds);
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

      const maxAllowedSeconds = getMaxAllowedDurationSeconds();
      const effectiveDurationSeconds =
        resolvedSeconds > 0 ? resolvedSeconds : parseTimeSpanToSeconds(resolvedDuration);

      if (maxAllowedSeconds > 0 && effectiveDurationSeconds > maxAllowedSeconds) {
        handleDurationExceeded();
        return;
      }

      // 1. Upload thumbnail lên S3 nếu có file ảnh mới hoặc tự tải thumbnail từ YouTube
      if (selectedThumbnailFile && !activeThumbnailKey) {
        setStatusText("Đang tải ảnh bìa lên S3...");
        activeThumbnailKey = await performUploadThumbnailFile(selectedThumbnailFile);
      } else if (!activeThumbnailKey && youtubeVideoId) {
        setStatusText("Đang lấy ảnh bìa từ YouTube...");
        try {
          const ytThumbFile = await fetchYouTubeThumbnailAsFile(youtubeVideoId);
          if (ytThumbFile) {
            setStatusText("Đang tải ảnh bìa YouTube lên S3...");
            activeThumbnailKey = await performUploadThumbnailFile(ytThumbFile);
          }
        } catch (thumbErr) {
          console.warn("Không thể tự động tải ảnh bìa YouTube lên S3, hệ thống sẽ tiếp tục import:", thumbErr);
        }
      }

      // 2. Upload video lên S3 nếu là tệp máy tính và chưa upload
      if (sourceMode === "upload" && !activeVideoKey && selectedFile) {
        activeVideoKey = await performUploadVideoFile(selectedFile);
      }

      if (sourceMode === "upload" && !activeVideoKey) {
        throw new Error("Không lấy được khóa lưu trữ (storage key) của video sau khi tải lên.");
      }

      setStatusText(
        sourceMode === "youtube" || youtubeVideoId
          ? "Đang import video YouTube tuyển chọn vào hệ thống..."
          : "Đang tạo video học liệu tuyển chọn trong hệ thống..."
      );
      const formattedDuration = resolvedDuration;
      const finalThumbnailKey = (activeThumbnailKey && activeThumbnailKey.trim()) || activeVideoKey || "";
      const cleanDescription = description.trim();
      const cleanSlug = effectiveFullSlug || `${effectiveUserSlug}/${effectiveVideoSlug}`;

      const guidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
      const validSeriesId = selectedSeriesId.trim() && guidRegex.test(selectedSeriesId.trim()) ? selectedSeriesId.trim() : undefined;
      const finalCategoryId = selectedCategoryId.trim() && guidRegex.test(selectedCategoryId.trim())
        ? selectedCategoryId.trim()
        : (selectedCategoryId.trim() || (categories.length > 0 ? categories[0].id : undefined));

      const normalizedSourceUrl = youtubeVideoId
        ? normalizeYouTubeWatchUrl(youtubeVideoId)
        : sourceMode !== "upload"
        ? sourceUrl.trim()
        : undefined;
      const effectiveSourceType =
        sourceMode === "upload" ? sourceType || "Curated" : "ImportedFromExternal";

      const payload: CreateVideoRequest = {
        title: title.trim(),
        slug: cleanSlug,
        description: cleanDescription,
        duration: formattedDuration,
        contentCategoryId: finalCategoryId,
        seriesId: validSeriesId,
        sortOrder: Number(sortOrder) || 1,
        sourceType: effectiveSourceType,
        sourceUrl: normalizedSourceUrl,
        storageKeyOfVideo: activeVideoKey || undefined,
        storageKeyOfThumbnail: finalThumbnailKey || undefined,
      };

      await videoApi.createVideo(payload);

      setStatusText("Video đã đăng lên thành công!");
      showToast("Video đã đăng lên thành công!");

      setTimeout(() => {
        router.push("/curator/videos");
      }, 1000);
    } catch (err: any) {
      if (err?.name === "AbortError" || abortControllerRef.current?.signal.aborted) {
        setUploadError("Bạn đã hủy phiên tải lên video.");
        setStatusText("Đã hủy tải lên.");
      } else {
        console.error("Lỗi khi tải hoặc tạo video tuyển chọn:", err);
        if (isDurationExceededApiError(err)) {
          handleDurationExceeded();
          return;
        }
        const detailedErrorMsg = parseApiError(err);
        const lowerErr = detailedErrorMsg.toLowerCase();
        if (lowerErr.includes("slug") || lowerErr.includes("đường dẫn")) {
          setFormFieldErrors((prev) => ({
            ...prev,
            slug: detailedErrorMsg,
          }));
        } else if (lowerErr.includes("thứ tự") || lowerErr.includes("sortorder") || lowerErr.includes("sort_order")) {
          setFormFieldErrors((prev) => ({
            ...prev,
            sortOrder: detailedErrorMsg,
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
              href="/curator/videos"
              className="w-9 h-9 rounded-full flex items-center justify-center text-slate-500 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
              title="Quay lại Danh sách Video"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>

            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white truncate tracking-tight">
                {title || (fileName ? `Tệp: ${fileName}` : "Đăng tải video tuyển chọn mới")}
              </h1>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                Chọn nguồn nạp, hoàn thiện thông tin học liệu và xác nhận đăng tải trực tiếp.
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* ── 2. Unified Compact Form Content (Single-Page Layout) ── */}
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
            {/* 1. Chọn tệp video tải lên */}
            <div className="bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200/90 dark:border-slate-800 p-4 sm:p-5 shadow-xs space-y-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <Film className="w-4 h-4 text-[#5B8267]" />
                  <span>Tải video lên</span>
                  <span className="text-rose-500 font-extrabold">*</span>
                </span>
                <span className="text-[11px] text-slate-400">
                  Tải tệp từ thiết bị
                </span>
              </div>

              {/* Vùng chọn file */}
              <div>
                {!selectedFile && !videoKey ? (
                    <div
                      onDragOver={handleDragOver}
                      onDragLeave={handleDragLeave}
                      onDrop={handleDrop}
                      onClick={() => {
                        if (!isReadOnly) fileInputRef.current?.click();
                      }}
                      className={cn(
                        "rounded-xl border-2 border-dashed p-6 text-center transition-all flex flex-col items-center justify-center space-y-2",
                        isReadOnly ? "cursor-not-allowed opacity-75" : "cursor-pointer",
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
                            <span className="text-[#3d654a] dark:text-[#b5dec0] font-semibold">Đã sẵn sàng</span>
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
            </div>

            {/* 2. Thông tin bài học (Video Info) */}
            <div className="bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200/90 dark:border-slate-800 p-4 sm:p-5 shadow-xs space-y-4">
              {/* Tiêu đề video */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <label className="font-bold text-slate-800 dark:text-slate-200">
                    Tiêu đề video tuyển chọn <span className="text-rose-500 font-extrabold">*</span>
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
                  placeholder="Ví dụ: Hội thoại công sở - Bài học về Kính ngữ trong họp dự án"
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
                    Đường dẫn bài học (Slug)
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
                    "flex items-center gap-1.5 bg-slate-50 dark:bg-[#0e161e] px-3 py-1.5 rounded-xl border text-xs transition-colors",
                    isDuplicateSlug || formFieldErrors.slug
                      ? "border-rose-400 ring-1 ring-rose-400/20"
                      : "border-slate-200 dark:border-slate-700"
                  )}
                >
                  <span className="text-slate-400 font-mono select-none whitespace-nowrap">
                    rakushu.jp/video/
                  </span>
                  <span className="font-mono text-slate-500 bg-slate-200 dark:bg-slate-800 px-1.5 py-0.5 rounded select-none">
                    {userSlug || "curator"}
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
                        "Đường dẫn (slug) bị trùng với video đã có. Vui lòng đổi slug khác."}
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
                    {isLoadingMetadata && (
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
                          const isSel = c.id === selectedCategoryId;
                          const color = getCategoryColor(c);
                          return (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => {
                                setSelectedCategoryId(c.id);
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
                      <span>Chuỗi bài (Series)</span>
                    </label>
                    <Link
                      href="/curator/series"
                      target="_blank"
                      className="text-[11px] text-[#5B8267] dark:text-[#b5dec0] hover:underline font-semibold inline-flex items-center gap-0.5"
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
                            setSelectedSeriesId("");
                            setHasManualSortOrder(false);
                            setIsSeriesDropdownOpen(false);
                            setFormFieldErrors((prev) => ({ ...prev, sortOrder: "" }));
                          }}
                          className={cn(
                            "w-full px-2.5 py-1.5 rounded-lg text-left text-xs flex items-center justify-between transition-colors cursor-pointer",
                            !selectedSeriesId
                              ? "bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-bold"
                              : "hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300"
                          )}
                        >
                          <span>-- Video lẻ (Không thuộc chuỗi) --</span>
                          {!selectedSeriesId && <Check className="w-3.5 h-3.5" />}
                        </button>
                        {seriesList.map((s) => {
                          const isSel = s.id === selectedSeriesId;
                          return (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() => {
                                setSelectedSeriesId(s.id);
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
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center justify-between gap-1">
                    <span>Thứ tự bài</span>
                    {isDuplicateSortOrder ? (
                      <button
                        type="button"
                        disabled={isReadOnly}
                        onClick={() => {
                          if (isReadOnly) return;
                          setSortOrder(suggestedSortOrder);
                          setHasManualSortOrder(false);
                          setFormFieldErrors((prev) => ({ ...prev, sortOrder: "" }));
                        }}
                        className="text-[10px] font-semibold text-[#5B8267] dark:text-[#7ba989] hover:underline cursor-pointer disabled:opacity-50"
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
                      isDuplicateSortOrder || formFieldErrors.sortOrder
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
                  placeholder="Giới thiệu bối cảnh, trọng tâm từ vựng và ngữ pháp của video tuyển chọn này..."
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
                  <span>Ảnh bìa (Thumbnail)</span>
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
                      ? "border-[#5B8267]/50 dark:border-[#7da78c]/60 bg-black/5"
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
                        className="px-3 py-1.5 rounded-lg border border-[#5B8267]/40 dark:border-[#7da78c]/45 bg-[#5B8267]/10 dark:bg-[#5B8267]/25 hover:bg-[#5B8267]/20 dark:hover:bg-[#5B8267]/35 font-semibold text-[#5B8267] dark:text-[#b5dec0] text-xs transition-colors flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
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
                        if (maxAllowedSeconds > 0 && dur > maxAllowedSeconds && youtubeVideoId) {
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
                    Tóm tắt nạp video
                  </span>
                </div>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#5B8267]/12 dark:bg-[#5B8267]/25 text-[#3d654a] dark:text-[#b5dec0] border border-[#5B8267]/25 dark:border-[#7da78c]/45">
                  Curated (Tuyển chọn)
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
                  <span>Người đăng:</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {userFullName || userSlug || "Curator"}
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
                  disabled={isSubmitting || isUploading || !formValidation.isValid}
                  className={cn(
                    "w-full py-3 px-4 rounded-xl bg-[#5B8267] text-white text-xs sm:text-sm font-bold shadow-md transition-all flex items-center justify-center gap-2",
                    isSubmitting || isUploading || !formValidation.isValid
                      ? "opacity-55 cursor-not-allowed"
                      : "hover:bg-[#4a6b54] hover:shadow-lg cursor-pointer active:scale-[0.99]"
                  )}
                >
                  {isSubmitting || isUploading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>{statusText || "Đang xử lý..."}</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>Xác nhận &amp; Đăng tải</span>
                    </>
                  )}
                </button>

                {!isSubmitting && !isUploading && !formValidation.isValid && formValidation.firstError && (
                  <p className="text-[11px] font-medium text-rose-500 flex items-start gap-1.5 leading-snug pt-0.5">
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
                  Video tuyển chọn sẽ được phát hành trực tiếp vào hệ thống học tập Rakushu.
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
