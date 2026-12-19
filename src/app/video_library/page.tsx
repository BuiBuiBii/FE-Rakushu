"use client";

import React, { useMemo, useState, useEffect, useRef } from "react";
import { HeaderSearch } from "@/components/video/header-search";
import { ScheduledShadowingCard } from "@/components/video/scheduled-shadowing-card";
import { SrsReviewCard } from "@/components/video/srs-review-card";
import { CategoryFilterBar } from "@/components/video/category-filter-bar";
import { VideoSection, VideoSectionSkeleton } from "@/components/video/video-section";
import { HeroFeaturedSection } from "@/components/video/hero-featured-section";
import { useRouter } from "next/navigation";
import {
  CategoryFilter,
  DiscoveryTab,
  VideoItem,
  VideoSection as VideoSectionType,
  HeroVideoData,
} from "@/types/discovery";
import { profileApi, videoApi, contentCategoryApi, seriesApi, videoTrackingApi } from "@/api";
import { LearnerProfileResponse } from "@/types/profile";
import { LearnerVideoItem, GetLearnerVideosParams } from "@/types/video-api";
import { KrashenVideoRecommendationDto } from "@/types/video-tracking";
import {
  buildDiverseFallbackVideos,
  getVideoLibraryRecommendationTitle,
} from "@/lib/recommendation-labels";
import { showTopToast } from "@/lib/toast-helper";

export default function VideoDiscoveryPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<DiscoveryTab>("curated");
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [debouncedSearch, setDebouncedSearch] = useState<string>("");

  // Lấy dữ liệu người dùng thực tế sau khi đăng nhập
  const [userData, setUserData] = useState<{
    name: string;
    level: string;
    avatarUrl?: string;
  } | null>(null);

  // Danh mục nội dung từ Master Data để map category UUID
  const [contentCategories, setContentCategories] = useState<{ id: string; name: string; code?: string; japaneseName?: string }[]>([]);

  // Danh sách các nhóm Series của Curator từ API
  const [curatedSeriesGroups, setCuratedSeriesGroups] = useState<{
    seriesId: string;
    seriesSlug?: string;
    seriesName: string;
    videos: VideoItem[];
    totalEpisodes: number;
  }[]>([]);
  // Danh sách video tuyển chọn đơn lẻ (không thuộc series)
  const [standaloneCuratedVideos, setStandaloneCuratedVideos] = useState<VideoItem[]>([]);
  // Danh sách toàn bộ video tuyển chọn (để phục vụ hero video và tính toán)
  const [curatedVideos, setCuratedVideos] = useState<VideoItem[]>([]);
  // Danh sách video do học viên tải lên đã được Curator duyệt thành công
  const [learnerVideos, setLearnerVideos] = useState<VideoItem[]>([]);
  // Danh sách video đề xuất cá nhân hóa (Case 3: /api/tracking/video-recommendations)
  const [krashenRecommendations, setKrashenRecommendations] = useState<KrashenVideoRecommendationDto[]>([]);
  const [recommendationStrategy, setRecommendationStrategy] = useState<string>("interest");
  const [recApiFailed, setRecApiFailed] = useState<boolean>(false);
  const [isRecLoading, setIsRecLoading] = useState<boolean>(true);
  const recRequestSeqRef = useRef<number>(0);
  // Trạng thái tải dữ liệu
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isVideoLoading, setIsVideoLoading] = useState<boolean>(true);

  // Helper kiểm tra thời lượng video ngắn (<= 3 phút) cho tab Shorts
  const isShortDuration = (dur?: string): boolean => {
    if (!dur) return false;
    const parts = dur.split(":").map((p) => parseInt(p, 10) || 0);
    if (parts.length === 2) {
      return parts[0] <= 3;
    }
    if (parts.length === 3) {
      return parts[0] === 0 && parts[1] <= 3;
    }
    return false;
  };

  // Helper kiểm tra video đã đạt trạng thái sẵn sàng học tập (Ready / Approved)
  const isVideoReady = (item: LearnerVideoItem): boolean => {
    if (!item) return false;
    const statusStr = String(item.status ?? "").toLowerCase().trim();
    // Status 6 tương ứng với VideoStatus.Ready, hoặc các định danh ready, approved, completed, published
    if (statusStr === "6" || ["ready", "approved", "completed", "published"].includes(statusStr)) {
      return true;
    }
    // Nếu video từ curated endpoint hoặc có sourceType là curated mà status không bị Pending/Draft/Rejected
    const st = String(item.sourceType ?? "").toLowerCase();
    if (
      st === "curated" &&
      (!item.status || statusStr === "ready" || statusStr === "published" || statusStr === "6")
    ) {
      return true;
    }
    return false;
  };

  // Helper map LearnerVideoItem sang VideoItem của giao diện
  const mapLearnerVideoToVideoItem = (item: LearnerVideoItem, isMyVideo: boolean = false): VideoItem => {
    const thumbAsset = item.mediaAssets?.find(
      (a: any) =>
        a.mediaType?.toLowerCase() === "thumbnail" ||
        a.contentType?.toLowerCase().startsWith("image/")
    );
    const rawThumb = thumbAsset?.storageKey || item.series?.thumbnailKey || "";
    let thumbnail =
      "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?q=80&w=400&auto=format&fit=crop";
    if (rawThumb.startsWith("http://") || rawThumb.startsWith("https://")) {
      thumbnail = rawThumb;
    }

    const isCuratorVideo =
      !isMyVideo &&
      (item.sourceType?.toLowerCase() === "curated" ||
        !item.learner?.id ||
        Boolean(item.series?.id));

    const videoAsset = item.mediaAssets?.find(
      (a: any) =>
        a.mediaType?.toLowerCase() === "video" ||
        a.contentType?.toLowerCase().startsWith("video/")
    );
    let videoUrl = item.sourceUrl || "";
    if (!videoUrl && videoAsset?.storageKey) {
      const raw = videoAsset.storageKey;
      if (raw.startsWith("http://") || raw.startsWith("https://") || raw.startsWith("blob:")) {
        videoUrl = raw;
      } else {
        const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080";
        videoUrl = `${baseUrl}/${raw.replace(/^\/+/, "")}`;
      }
    }

    return {
      id: item.id,
      title: item.title || "Video chưa đặt tiêu đề",
      duration: item.duration || "05:00",
      tag: item.contentCategory?.name || (isMyVideo ? "Video của tôi" : "Video Tuyển Chọn"),
      tagTheme: isMyVideo ? "blue" : "green",
      thumbnail,
      videoUrl,
      seriesId: item.series?.id,
      seriesSlug: item.series?.slug,
      seriesName: item.series?.name,
      isCurator: isCuratorVideo,
      sourceType: item.sourceType,
      description: item.description,
      categoryId: item.contentCategory?.id,
    };
  };

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
    }, 350);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const notice = sessionStorage.getItem("rakushu_toast_notice");
      if (notice) {
        sessionStorage.removeItem("rakushu_toast_notice");
        showTopToast(notice);
      }
    }
  }, []);

  // Lấy thông tin người dùng và Master Data Categories
  useEffect(() => {
    let isMounted = true;

    const initializeUserAndCategories = async () => {
      try {
        const [profileRes, categoriesRes] = await Promise.allSettled([
          profileApi.getProfile<LearnerProfileResponse>(),
          contentCategoryApi.getAll(),
        ]);

        if (isMounted) {
          if (profileRes.status === "fulfilled" && profileRes.value) {
            const res = profileRes.value;
            setUserData({
              name: res.fullName || "",
              level: (res.profile?.level?.code as string) || "N5",
              avatarUrl: res.profile?.avatar,
            });
          }
          if (categoriesRes.status === "fulfilled" && Array.isArray(categoriesRes.value)) {
            setContentCategories(
              (categoriesRes.value as any[])
                .filter((c: any) => c.isActive !== false)
                .sort((a: any, b: any) => (a.displayOrder || 0) - (b.displayOrder || 0))
                .map((c: any) => ({
                  id: c.id,
                  name: c.name,
                  code: c.code,
                  japaneseName: c.japaneseName,
                }))
            );
          }
        }
      } catch (err) {
        // Fallback nhẹ nếu chưa đăng nhập hoặc mạng lag
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    initializeUserAndCategories();

    return () => {
      isMounted = false;
    };
  }, []);

  const heroVideoId = curatedVideos[0]?.id ?? "";

  // Tải đề xuất video sau khi đã xác định Hero Video để loại trừ Hero khỏi Recommendation (tránh race condition)
  useEffect(() => {
    if (isVideoLoading) return;

    const seq = ++recRequestSeqRef.current;
    let isMounted = true;
    setIsRecLoading(true);
    setRecApiFailed(false);

    videoTrackingApi
      .getVideoRecommendations({
        mode: "interest",
        limit: 12,
        excludeVideoId: heroVideoId || undefined,
      })
      .then((res) => {
        if (!isMounted || seq !== recRequestSeqRef.current) return;
        setKrashenRecommendations(res.items || []);
        setRecommendationStrategy(res.recommendationStrategy || "interest");
        setRecApiFailed(false);
      })
      .catch(() => {
        if (!isMounted || seq !== recRequestSeqRef.current) return;
        setKrashenRecommendations([]);
        setRecApiFailed(true);
      })
      .finally(() => {
        if (isMounted && seq === recRequestSeqRef.current) {
          setIsRecLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [isVideoLoading, heroVideoId]);

  // Gọi API lấy toàn bộ video (cả Tuyển chọn & Video học viên đã duyệt) mỗi khi tìm kiếm hoặc đổi thể loại
  useEffect(() => {
    let isMounted = true;

    const fetchAllLibraryVideos = async () => {
      setIsVideoLoading(true);
      try {
        const params: GetLearnerVideosParams = {
          pageNumber: 1,
          pageSize: 50,
        };

        if (debouncedSearch) {
          params.searchKey = debouncedSearch;
        }

        if (activeCategory !== "all") {
          const matched = contentCategories.find(
            (c) =>
              c.name.toLowerCase() === activeCategory.toLowerCase() ||
              c.id.toLowerCase() === activeCategory.toLowerCase()
          );
          if (matched) {
            params.contentCategoryId = matched.id;
          }
        }

        // Gọi đồng thời cả 3 nguồn API:
        // 1. getCuratedVideos: danh sách video tuyển chọn tiêu chuẩn (Anonymous/Public)
        // 2. getMyVideos: video do học viên tải lên (lấy các video cá nhân đã được duyệt)
        // 3. seriesApi.getAll: danh sách chuỗi bài học để kiểm tra trạng thái kích hoạt (isActive)
        const [curatedRes, myRes, seriesRes] = await Promise.allSettled([
          videoApi.getCuratedVideos(params),
          videoApi.getMyVideos(params),
          seriesApi.getAll(),
        ]);

        if (!isMounted) return;

        // Bảng tra cứu metadata và trạng thái kích hoạt (isActive) của các Series từ API
        const seriesActiveMap = new Map<string, boolean>();
        const seriesMetaMap = new Map<string, any>();
        if (seriesRes.status === "fulfilled" && Array.isArray(seriesRes.value)) {
          seriesRes.value.forEach((s) => {
            if (s && s.id) {
              const active = s.isActive !== false;
              seriesActiveMap.set(s.id, active);
              seriesMetaMap.set(s.id, s);
              if (s.slug) {
                seriesActiveMap.set(s.slug, active);
                seriesMetaMap.set(s.slug, s);
              }
              if (s.name) {
                seriesActiveMap.set(`name_${s.name.trim().toLowerCase()}`, active);
                seriesMetaMap.set(`name_${s.name.trim().toLowerCase()}`, s);
              }
            }
          });
        }

        // Helper kiểm tra một Series có đang hoạt động (isActive) hay không
        const isSeriesActive = (series: any): boolean => {
          if (!series) return true;
          // 1. Nếu trên object series có sẵn isActive === false -> Tạm ẩn
          if (series.isActive === false) return false;
          // 2. Tra cứu theo ID, slug hoặc tên trong seriesActiveMap
          if (series.id && seriesActiveMap.has(series.id)) {
            return seriesActiveMap.get(series.id) === true;
          }
          if (series.slug && seriesActiveMap.has(series.slug)) {
            return seriesActiveMap.get(series.slug) === true;
          }
          if (series.name) {
            const nameKey = `name_${series.name.trim().toLowerCase()}`;
            if (seriesActiveMap.has(nameKey)) {
              return seriesActiveMap.get(nameKey) === true;
            }
          }
          return series.isActive !== false;
        };

        // 1. Tách danh sách Video của tôi (các video cá nhân do học viên tải lên từ /api/videos/me)
        const myItems: LearnerVideoItem[] = [];
        if (myRes.status === "fulfilled" && myRes.value && Array.isArray(myRes.value.items)) {
          myRes.value.items.forEach((item) => {
            if (item && item.id && isVideoReady(item)) {
              myItems.push(item);
            }
          });
        }
        const myVideoIds = new Set(myItems.map((v) => v.id));
        const learnerList: VideoItem[] = myItems.map((it) => mapLearnerVideoToVideoItem(it, true));

        // 2. Tách danh sách Video Tuyển Chọn Từ Curator (từ /api/videos/curated)
        // Loại bỏ các video trùng với Video của tôi để 2 mục tách bạch, không bị gộp chung
        const curatedItems: LearnerVideoItem[] = [];
        if (curatedRes.status === "fulfilled" && curatedRes.value && Array.isArray(curatedRes.value.items)) {
          curatedRes.value.items.forEach((item) => {
            if (item && item.id && !myVideoIds.has(item.id)) {
              curatedItems.push(item);
            }
          });
        }

        // Tách các video theo từng Series riêng biệt của Curator
        interface CuratorSeriesAccumulator {
          series: any;
          items: LearnerVideoItem[];
        }

        const seriesGroupsMap = new Map<string, CuratorSeriesAccumulator>();
        const standaloneItems: LearnerVideoItem[] = [];

        curatedItems.forEach((item) => {
          // BẢO MẬT & NGHIỆP VỤ: Nếu video thuộc một Series đang bị TẠM ẨN (isActive = false)
          // -> Lập tức ẩn toàn bộ video này và chuỗi bài này khỏi giao diện của Learner
          if (item.series && !isSeriesActive(item.series)) {
            return;
          }

          const seriesKey =
            item.series?.id ||
            item.series?.slug ||
            (item.series?.name ? `name_${item.series.name}` : null);

          if (seriesKey) {
            if (!seriesGroupsMap.has(seriesKey)) {
              const meta =
                (item.series?.id && seriesMetaMap.get(item.series.id)) ||
                (item.series?.slug && seriesMetaMap.get(item.series.slug)) ||
                item.series;

              seriesGroupsMap.set(seriesKey, {
                series: { ...meta, ...item.series },
                items: [item],
              });
            } else {
              seriesGroupsMap.get(seriesKey)!.items.push(item);
            }
          } else {
            standaloneItems.push(item);
          }
        });

        // Sắp xếp các Series: Series cũ hơn lên trước, Series mới tạo sẽ tự động nằm ở DƯỚI
        const sortedSeriesGroups = Array.from(seriesGroupsMap.values()).sort((a, b) => {
          const orderA = typeof a.series?.displayOrder === "number" ? a.series.displayOrder : 999999;
          const orderB = typeof b.series?.displayOrder === "number" ? b.series.displayOrder : 999999;
          if (orderA !== orderB) return orderA - orderB;

          // So sánh theo thời gian tạo Series: series tạo trước lên trên, series mới tạo xuống dưới
          const timeA = a.series?.createdAt ? new Date(a.series.createdAt).getTime() : 0;
          const timeB = b.series?.createdAt ? new Date(b.series.createdAt).getTime() : 0;
          if (timeA && timeB && timeA !== timeB) return timeA - timeB;

          // Fallback: so sánh theo thời gian tạo video đầu tiên trong series
          const videoTimeA = Math.min(
            ...a.items.map((it: any) => (it.createdAt ? new Date(it.createdAt).getTime() : Infinity))
          );
          const videoTimeB = Math.min(
            ...b.items.map((it: any) => (it.createdAt ? new Date(it.createdAt).getTime() : Infinity))
          );
          if (isFinite(videoTimeA) && isFinite(videoTimeB) && videoTimeA !== videoTimeB) {
            return videoTimeA - videoTimeB;
          }

          return (a.series?.name || "").localeCompare(b.series?.name || "");
        });

        const seriesGroupsResult = sortedSeriesGroups
          .map((group) => {
            const sortedGroupItems = [...group.items].sort((a, b) => {
              if (typeof a.sortOrder === "number" && typeof b.sortOrder === "number") {
                return a.sortOrder - b.sortOrder;
              }
              return (a.title || "").localeCompare(b.title || "");
            });

            // Tối đa 8 video cho mỗi series được hiển thị trực tiếp bên ngoài
            const displayedGroupItems = sortedGroupItems.slice(0, 8);

            const seriesTitle =
              group.series?.name ||
              group.series?.japaneseName ||
              group.items[0]?.series?.name ||
              "Chuỗi bài học";

            let seriesThumbnail = "";
            if (
              group.series?.thumbnailKey &&
              (group.series.thumbnailKey.startsWith("http://") || group.series.thumbnailKey.startsWith("https://"))
            ) {
              seriesThumbnail = group.series.thumbnailKey;
            }

            const mappedVideos = displayedGroupItems.map((it) => {
              const videoItem = mapLearnerVideoToVideoItem(it, false);
              videoItem.seriesId = group.series?.id || it.series?.id;
              videoItem.seriesSlug = group.series?.slug || it.series?.slug;
              videoItem.seriesName = seriesTitle;
              videoItem.isCurator = true;
              videoItem.isSeriesGroup = false;

              if (
                seriesThumbnail &&
                (!videoItem.thumbnail || videoItem.thumbnail.includes("unsplash.com"))
              ) {
                videoItem.thumbnail = seriesThumbnail;
              }

              return videoItem;
            });

            return {
              seriesId: group.series?.id || group.items[0]?.series?.id || "",
              seriesSlug: group.series?.slug || group.items[0]?.series?.slug,
              seriesName: seriesTitle,
              videos: mappedVideos,
              totalEpisodes: group.items.length,
            };
          })
          .filter((g) => g.videos.length > 0);

        const standaloneResult: VideoItem[] = standaloneItems
          .map((it) => mapLearnerVideoToVideoItem(it, false))
          .filter((v): v is VideoItem => v !== null && Boolean(v.id));

        setCuratedSeriesGroups(seriesGroupsResult);
        setStandaloneCuratedVideos(standaloneResult);
        setCuratedVideos(
          seriesGroupsResult.flatMap((g) => g.videos).concat(standaloneResult)
        );
        setLearnerVideos(learnerList);
      } catch (err) {
        console.warn("Lỗi khi tải danh sách video thư viện từ API:", err);
        if (isMounted) {
          setCuratedSeriesGroups([]);
          setStandaloneCuratedVideos([]);
          setCuratedVideos([]);
          setLearnerVideos([]);
        }
      } finally {
        if (isMounted) setIsVideoLoading(false);
      }
    };

    fetchAllLibraryVideos();
    return () => {
      isMounted = false;
    };
  }, [debouncedSearch, activeCategory, contentCategories]);

  // Danh mục thật từ backend được ánh xạ sang CategoryFilter chips
  const dynamicCategoryFilters: CategoryFilter[] = useMemo(() => {
    const list: CategoryFilter[] = [
      { id: "all", label: "Toàn bộ", iconType: "all" },
    ];

    contentCategories.forEach((cat) => {
      const lower = (cat.name + " " + (cat.code || "")).toLowerCase();
      let iconType: CategoryFilter["iconType"] = "all";
      if (lower.includes("tech") || lower.includes("công nghệ") || lower.includes("it")) {
        iconType = "tech";
      } else if (lower.includes("ai") || lower.includes("trí tuệ")) {
        iconType = "ai";
      } else if (lower.includes("news") || lower.includes("tin tức") || lower.includes("thời sự")) {
        iconType = "news";
      } else if (lower.includes("podcast") || lower.includes("radio") || lower.includes("audio")) {
        iconType = "podcast";
      } else if (lower.includes("beginner") || lower.includes("nhập môn") || lower.includes("sơ cấp")) {
        iconType = "beginner";
      } else if (lower.includes("life") || lower.includes("đời sống") || lower.includes("cảm hứng") || lower.includes("văn hóa")) {
        iconType = "inspiration";
      }

      list.push({
        id: cat.id,
        label: cat.name,
        iconType,
      });
    });

    return list;
  }, [contentCategories]);

  // Toàn bộ video sẵn sàng cho hiển thị nổi bật và đề xuất
  const allAvailableVideos = useMemo(() => {
    return [...curatedVideos, ...learnerVideos];
  }, [curatedVideos, learnerVideos]);

  // Helper tạo HeroVideoData từ VideoItem
  const buildHeroData = (video: VideoItem, isCurator: boolean): HeroVideoData => {
    const videoWatchId = video.watchVideoId || video.id;
    const titleSnippet = (video.title || "日本語").slice(0, 4);

    return {
      id: videoWatchId,
      title: video.title,
      japaneseTitle: video.seriesName || (isCurator ? "Curator Tuyển Chọn" : "Video của tôi"),
      description:
        video.description ||
        (isCurator
          ? "Video chất lượng cao được tuyển chọn và kiểm duyệt bởi đội ngũ Curator Rakushu với phụ đề chuẩn Furigana và phân tích ngữ pháp."
          : "Video học tập cá nhân do bạn tải lên, đã được hệ thống AI xử lý phụ đề Furigana và đơn vị học tập tương tác."),
      tag: video.tag,
      duration: video.duration || "05:00",
      thumbnail: video.thumbnail,
      subtitles: [
        { surface: titleSnippet, reading: "にほんご", isHighlighted: true },
        { surface: " を ", isHighlighted: false },
        { surface: "楽しく", reading: "たのしく", isHighlighted: false },
        { surface: "学ぼう", reading: "まなぼう", isHighlighted: true },
      ],
      subtitleTranslation: isCurator
        ? "Cùng học tiếng Nhật hiệu quả qua video tương tác và phụ đề song ngữ."
        : "Học tập tương tác với phụ đề song ngữ và phân tích từ vựng AI.",
      currentTimestamp: "00:00",
      videoUrl: video.videoUrl || "",
      seriesId: video.seriesId,
      seriesSlug: video.seriesSlug,
      isCurator,
    };
  };

  // Video nổi bật (Hero Video) cập nhật ngay lập tức theo Tab:
  // - Khi ấn tab "curated" (Hiện video của curator) -> Hero section đổi sang video của Curator
  // - Khi ấn tab "my_videos" (Video của tôi) -> Hero section đổi sang video của Learner
  const dynamicHeroVideo: HeroVideoData = useMemo(() => {
    // 1. Khi đang chọn Tab "Video của tôi" (Learner)
    if (activeTab === "my_videos") {
      if (learnerVideos.length > 0) {
        return buildHeroData(learnerVideos[0], false);
      }
      return {
        id: "",
        title: "Video học tập của tôi",
        japaneseTitle: "マイビデオ • Video cá nhân",
        description:
          "Bạn chưa có video cá nhân nào trong kho. Hãy nhập video từ YouTube hoặc tải lên video của riêng bạn để AI phân tích phụ đề Furigana và tạo bài học tương tác!",
        tag: "Video của tôi",
        duration: "00:00",
        thumbnail:
          "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?q=80&w=1200&auto=format&fit=crop",
        subtitles: [
          { surface: "自分", reading: "じぶん", isHighlighted: true },
          { surface: "の", isHighlighted: false },
          { surface: "動画", reading: "どうが", isHighlighted: true },
          { surface: "で学ぼう", isHighlighted: false },
        ],
        subtitleTranslation: "Chuyển mọi video ưa thích thành bài học tiếng Nhật sống động.",
        currentTimestamp: "00:00",
      };
    }

    // 2. Mặc định hoặc khi chọn Tab "curated" (Hiện video của Curator)
    if (curatedVideos.length > 0) {
      return buildHeroData(curatedVideos[0], true);
    }

    if (allAvailableVideos.length > 0) {
      return buildHeroData(allAvailableVideos[0], allAvailableVideos[0].isCurator !== false);
    }

    return undefined as unknown as HeroVideoData;
  }, [activeTab, curatedVideos, learnerVideos, allAvailableVideos]);

  // Video đề xuất (mode=interest: discovery/interest/ability/hybrid), fallback đa dạng chỉ khi API lỗi
  const dynamicRecommendedVideos: VideoItem[] = useMemo(() => {
    if (!recApiFailed) {
      return krashenRecommendations
        .filter((rec) => rec.videoId !== heroVideoId)
        .map((rec) => {
          const matched = curatedVideos.find((v) => v.id === rec.videoId);
          return {
            id: rec.videoId,
            title: rec.title || matched?.title || "Video bài học",
            thumbnail:
              rec.thumbnailUrl ||
              matched?.thumbnail ||
              "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?q=80&w=400&auto=format&fit=crop",
            duration: rec.durationFormatted || matched?.duration || "03:00",
            tag: rec.categoryName || matched?.tag || "Video Tuyển Chọn",
            tagTheme: "green" as const,
            seriesId: matched?.seriesId,
            seriesSlug: matched?.seriesSlug,
            seriesName: rec.seriesTitle || matched?.seriesName,
            totalVocabularyCount: rec.totalVocabularyCount ?? null,
            knownWordsCount: rec.knownVocabularyCount ?? null,
            newWordsCount: rec.newVocabularyCount ?? null,
            knownRatio: rec.knownRatio ?? null,
            comprehensibilityScore: rec.comprehensibilityScore ?? null,
            difficultyLabel: rec.difficultyLabel ?? null,
            recommendationReason: rec.recommendationReason,
            isCompleted: rec.isCompleted,
            matchesUserInterest: rec.matchesUserInterest,
            isCurator: true,
            description: matched?.description || rec.recommendationReason,
          };
        });
    }

    return buildDiverseFallbackVideos(curatedVideos, heroVideoId, 12);
  }, [krashenRecommendations, curatedVideos, heroVideoId, recApiFailed]);

  const dynamicRecommendedTitle = useMemo(
    () => getVideoLibraryRecommendationTitle(recApiFailed ? "discovery" : recommendationStrategy),
    [recApiFailed, recommendationStrategy]
  );

  // Nhóm các phần hiển thị: Video Tuyển Chọn (theo từng Series) và Video của tôi
  const filteredSections = useMemo(() => {
    const allSections: VideoSectionType[] = [];

    // Đảm bảo chỉ hiển thị DUY NHẤT 1 lần tiêu đề "Video Tuyển Chọn" ở đầu toàn bộ phần Curator
    let hasShownCuratorTitle = false;

    // 1. Từng Series tuyển chọn riêng biệt của Curator
    curatedSeriesGroups.forEach((group, index) => {
      const showTitle = !hasShownCuratorTitle;
      if (showTitle) {
        hasShownCuratorTitle = true;
      }

      allSections.push({
        id: `curator-series-${group.seriesId || index}`,
        title: showTitle ? "Video Tuyển Chọn" : "",
        iconType: "media",
        accentColor: "green",
        seriesHref: `/series/${group.seriesId || group.seriesSlug}`,
        seriesName: group.seriesName,
        videos: group.videos,
      });
    });

    // 2. Video của Curator đứng độc lập (không thuộc series nào): KHÔNG lặp lại tiêu đề "Video Tuyển Chọn" nếu đã hiện ở trên
    if (standaloneCuratedVideos.length > 0) {
      const showTitle = !hasShownCuratorTitle;
      if (showTitle) {
        hasShownCuratorTitle = true;
      }

      allSections.push({
        id: "curator-standalone",
        title: showTitle ? "Video Tuyển Chọn" : "",
        iconType: "media",
        accentColor: "green",
        videos: standaloneCuratedVideos,
      });
    }

    // 3. Video của tôi (Học viên tự tải lên và đã được duyệt)
    if (learnerVideos.length > 0) {
      allSections.push({
        id: "my-videos",
        title: "Video của tôi",
        iconType: "playlist",
        accentColor: "blue",
        videos: learnerVideos,
      });
    }

    return allSections
      .map((section) => {
        const filteredVideos = section.videos.filter((video) => {
          const matchesQuery =
            searchQuery.trim() === "" ||
            video.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
            video.tag.toLowerCase().includes(searchQuery.toLowerCase()) ||
            Boolean(video.seriesName && video.seriesName.toLowerCase().includes(searchQuery.toLowerCase())) ||
            Boolean(video.description && video.description.toLowerCase().includes(searchQuery.toLowerCase())) ||
            Boolean(video.episodeTitles && video.episodeTitles.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase())));

          const matchesCategory =
            activeCategory === "all" ||
            Boolean(contentCategories.find((c) => c.id === activeCategory)?.name.toLowerCase() === video.tag.toLowerCase()) ||
            video.tag.toLowerCase().includes(activeCategory.toLowerCase()) ||
            (Boolean(video.categoryId && video.categoryId === activeCategory));

          const matchesTab =
            activeTab === "all" ||
            activeTab === "library" ||
            (activeTab === "curated" && section.id.startsWith("curator-")) ||
            (activeTab === "my_videos" && (section.id === "my-videos" || section.id === "learner-contributed"));

          return matchesQuery && matchesCategory && matchesTab;
        });

        return {
          ...section,
          videos: filteredVideos,
        };
      })
      .filter((section) => section.videos.length > 0);
  }, [searchQuery, activeCategory, activeTab, curatedSeriesGroups, standaloneCuratedVideos, learnerVideos]);

  return (
    <div className="space-y-6 pb-16 pt-1">
      {/* 1. Top Bento Grid: Hero Video (Trái) + SRS Review & Streak Banner (Phải) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Cột trái: Hero Video Card */}
        <div className="lg:col-span-7 xl:col-span-7 2xl:col-span-7 flex">
          <HeroFeaturedSection
            part="hero"
            isLoading={isLoading || isVideoLoading}
            heroVideo={dynamicHeroVideo}
          />
        </div>

        {/* Cột phải: SRS Review (trên) & Scheduled Shadowing Sessions (dưới) */}
        <div className="lg:col-span-5 xl:col-span-5 2xl:col-span-5 flex flex-col gap-5 justify-between">
          <div id="srs-widget-card" className="shrink-0 flex rounded-3xl transition-all">
            <SrsReviewCard isLoading={isLoading} />
          </div>
          <div className="flex-1 flex min-h-0">
            <ScheduledShadowingCard isLoading={isLoading} />
          </div>
        </div>
      </div>

      {/* 3. Đề xuất video (Discovery / Sở thích / Năng lực) */}
      <HeroFeaturedSection
        part="recommended"
        isLoading={isLoading || isVideoLoading || isRecLoading}
        recommendedVideos={dynamicRecommendedVideos}
        recommendedTitle={dynamicRecommendedTitle}
      />

      {/* 5. Toàn bộ Thanh điều khiển trên cùng 1 hàng: Tab thể loại (trái) + Tab Video Curator/Video của tôi + Thanh tìm kiếm + Nút Import video */}
      <CategoryFilterBar
        isLoading={isLoading}
        categories={dynamicCategoryFilters}
        activeCategoryId={activeCategory}
        onSelectCategory={setActiveCategory}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        searchQuery={searchQuery}
        onSearch={setSearchQuery}
        onImportClick={() => router.push("/upload")}
      />

      {/* 7. Discovery Sections (Nhập môn, Ngữ pháp & Đọc, Nghe & Media, Playlist) */}
      <div id="video-catalog-sections" className="space-y-10 pt-2">
        {isVideoLoading && filteredSections.length === 0 ? (
          <>
            <VideoSectionSkeleton />
            <VideoSectionSkeleton />
          </>
        ) : filteredSections.length > 0 ? (
          filteredSections.map((section) => (
            <VideoSection key={section.id} section={section} />
          ))
        ) : (
          <div className="py-16 text-center text-slate-400 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
            <p className="text-base font-semibold">Không tìm thấy video phù hợp</p>
            <p className="text-xs text-slate-400 mt-1">
              Thử tìm kiếm với từ khóa hoặc danh mục khác.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}