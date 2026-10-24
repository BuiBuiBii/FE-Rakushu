"use client";

import React, { useMemo, useState, useEffect } from "react";
import { HeaderSearch } from "@/components/video/header-search";
import { NavTabs } from "@/components/video/nav-tabs";
import { StreakBanner } from "@/components/video/streak-banner";
import { SrsReviewCard } from "@/components/video/srs-review-card";
import { CategoryFilterBar } from "@/components/video/category-filter-bar";
import { VideoSection, VideoSectionSkeleton } from "@/components/video/video-section";
import { HeroFeaturedSection } from "@/components/video/hero-featured-section";
import {
  CATEGORY_FILTERS,
  DISCOVERY_SECTIONS,
  DETAILED_STREAK_DATA,
  RECENT_SAVED_ITEMS,
  HERO_VIDEO_DATA,
  HERO_RECOMMENDED_VIDEOS,
} from "@/services/discovery-data";
import { useRouter } from "next/navigation";
import {
  DiscoveryTab,
  VideoItem,
  VideoSection as VideoSectionType,
  HeroVideoData,
} from "@/types/discovery";
import { profileApi, videoApi } from "@/api";
import { LearnerProfileResponse } from "@/types/profile";
import { LearnerVideoItem, GetLearnerVideosParams } from "@/types/video-api";

export default function VideoDiscoveryPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<DiscoveryTab>("library");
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
  const [contentCategories, setContentCategories] = useState<{ id: string; name: string }[]>([]);

  // Danh sách video tuyển chọn của Curator từ API
  const [curatedVideos, setCuratedVideos] = useState<VideoItem[]>([]);
  // Danh sách video do học viên tải lên đã được Curator duyệt thành công
  const [learnerVideos, setLearnerVideos] = useState<VideoItem[]>([]);
  // Trạng thái tải dữ liệu
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isVideoLoading, setIsVideoLoading] = useState<boolean>(true);
  // Toast thông báo từ điều hướng (ví dụ: đã tạo profile)
  const [toastMessage, setToastMessage] = useState<string | null>(null);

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
  const mapLearnerVideoToVideoItem = (item: LearnerVideoItem): VideoItem => {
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

    const st = String(item.sourceType ?? "").toLowerCase();
    const isLearner =
      st === "uploadedbylearner" ||
      st === "2" ||
      st.includes("learner") ||
      Boolean(item.learner && item.learner.id);

    return {
      id: item.id,
      title: item.title || "Video chưa đặt tiêu đề",
      duration: item.duration || "05:00",
      tag: item.contentCategory?.name || (isLearner ? "Học viên đóng góp" : "Curator Tuyển Chọn"),
      tagTheme: isLearner ? "blue" : "green",
      thumbnail,
      seriesName: item.series?.name,
      sourceType: item.sourceType,
      description: item.description,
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
        setToastMessage(notice);
        sessionStorage.removeItem("rakushu_toast_notice");
        const timer = setTimeout(() => {
          setToastMessage(null);
        }, 4000);
        return () => clearTimeout(timer);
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
          profileApi.getContentCategories(),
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
              categoriesRes.value.map((c: any) => ({ id: c.id, name: c.name }))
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

        // Gọi đồng thời cả 2 nguồn API:
        // 1. getCuratedVideos: danh sách video tuyển chọn tiêu chuẩn (Anonymous/Public)
        // 2. getMyVideos: video do học viên tải lên (lấy các video cá nhân đã được duyệt)
        const [curatedRes, myRes] = await Promise.allSettled([
          videoApi.getCuratedVideos(params),
          videoApi.getMyVideos(params),
        ]);

        if (!isMounted) return;

        const videoMap = new Map<string, LearnerVideoItem>();

        // Thu thập từ getCuratedVideos (mặc định đã sẵn sàng)
        if (curatedRes.status === "fulfilled" && curatedRes.value && Array.isArray(curatedRes.value.items)) {
          curatedRes.value.items.forEach((item) => {
            if (item && item.id) {
              videoMap.set(item.id, item);
            }
          });
        }

        // Thu thập từ getMyVideos (chỉ lấy video của học viên đã được duyệt Ready / Approved)
        if (myRes.status === "fulfilled" && myRes.value && Array.isArray(myRes.value.items)) {
          myRes.value.items.forEach((item) => {
            if (item && item.id && isVideoReady(item)) {
              videoMap.set(item.id, item);
            }
          });
        }

        const allItems = Array.from(videoMap.values());
        const curatedList: VideoItem[] = [];
        const learnerList: VideoItem[] = [];

        for (const item of allItems) {
          const mapped = mapLearnerVideoToVideoItem(item);
          const st = String(item.sourceType ?? "").toLowerCase();
          const isLearner =
            st === "uploadedbylearner" ||
            st === "2" ||
            st.includes("learner") ||
            Boolean(item.learner && item.learner.id);

          if (isLearner) {
            learnerList.push(mapped);
          } else {
            curatedList.push(mapped);
          }
        }

        setCuratedVideos(curatedList);
        setLearnerVideos(learnerList);
      } catch (err) {
        console.warn("Lỗi khi tải danh sách video thư viện từ API:", err);
        if (isMounted) {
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

  // Toàn bộ video sẵn sàng cho hiển thị nổi bật và đề xuất
  const allAvailableVideos = useMemo(() => {
    return [...learnerVideos, ...curatedVideos];
  }, [learnerVideos, curatedVideos]);

  // Video nổi bật (Hero Video) lấy từ video đầu tiên có sẵn
  const dynamicHeroVideo: HeroVideoData = useMemo(() => {
    if (allAvailableVideos.length > 0) {
      const first = allAvailableVideos[0];
      return {
        id: first.id,
        title: first.title,
        japaneseTitle: first.seriesName || first.title,
        description:
          first.description ||
          "Video chất lượng cao được tuyển chọn và kiểm duyệt bởi đội ngũ Curator Rakushu với phụ đề chuẩn Furigana và phân tích ngữ pháp.",
        tag: first.tag,
        duration: first.duration || "05:00",
        thumbnail: first.thumbnail,
        subtitles: [
          { surface: first.title.slice(0, 4) || "日本語", reading: "にほんご", isHighlighted: true },
          { surface: " を ", isHighlighted: false },
          { surface: "楽しく", reading: "たのしく", isHighlighted: false },
          { surface: "学ぼう", reading: "まなぼう", isHighlighted: true },
        ],
        subtitleTranslation: "Cùng học tiếng Nhật hiệu quả qua video tương tác và phụ đề song ngữ.",
        currentTimestamp: "00:00",
      };
    }
    return HERO_VIDEO_DATA;
  }, [allAvailableVideos]);

  // Video đề xuất bên dưới lấy từ các video tiếp theo
  const dynamicRecommendedVideos: VideoItem[] = useMemo(() => {
    if (allAvailableVideos.length > 1) {
      return allAvailableVideos.slice(1, 4);
    }
    return HERO_RECOMMENDED_VIDEOS;
  }, [allAvailableVideos]);

  // Nhóm các phần hiển thị: luôn đặt mục Video Học Viên Đóng Góp và Tuyển Chọn Từ Curator lên đầu
  const filteredSections = useMemo(() => {
    const allSections: VideoSectionType[] = [];

    // 1. Video Đóng Góp Từ Học Viên (Đã được duyệt bởi Curator)
    if (learnerVideos.length > 0) {
      allSections.push({
        id: "learner-contributed",
        title: "Video Đóng Góp Từ Học Viên",
        iconType: "playlist",
        accentColor: "blue",
        videos: learnerVideos,
      });
    }

    // 2. Video Tuyển Chọn Từ Curator
    if (curatedVideos.length > 0) {
      allSections.push({
        id: "curator-curated",
        title: "Video Tuyển Chọn Từ Curator",
        iconType: "media",
        accentColor: "green",
        videos: curatedVideos,
      });
    }

    // 3. Các mục khám phá theo chủ đề mặc định
    allSections.push(...DISCOVERY_SECTIONS);

    return allSections
      .map((section) => {
        const filteredVideos = section.videos.filter((video) => {
          const matchesQuery =
            searchQuery.trim() === "" ||
            video.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
            video.tag.toLowerCase().includes(searchQuery.toLowerCase()) ||
            Boolean(video.seriesName && video.seriesName.toLowerCase().includes(searchQuery.toLowerCase())) ||
            Boolean(video.description && video.description.toLowerCase().includes(searchQuery.toLowerCase()));

          const matchesCategory =
            activeCategory === "all" ||
            video.tag.toLowerCase().includes(activeCategory.toLowerCase()) ||
            (activeCategory === "beginner" && section.id === "beginner") ||
            (activeCategory === "podcast" && video.tag === "Podcast");

          const matchesTab =
            activeTab === "library" ||
            (activeTab === "explore" && section.id !== "learner-contributed") ||
            (activeTab === "shorts" && isShortDuration(video.duration));

          return matchesQuery && matchesCategory && matchesTab;
        });

        return {
          ...section,
          videos: filteredVideos,
        };
      })
      .filter((section) => section.videos.length > 0);
  }, [searchQuery, activeCategory, activeTab, curatedVideos, learnerVideos]);

  return (
    <div className="space-y-6 pb-16">
      {/* 1. Header: Notifications + User Account Pill */}
      <HeaderSearch
        isLoading={isLoading}
        userName={userData?.name}
        userLevel={userData?.level}
        avatarUrl={userData?.avatarUrl}
      />

      {/* 2. Top Bento Grid: Hero Video (Trái) + SRS Review & Streak Banner (Phải) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Cột trái: Hero Video Card */}
        <div className="lg:col-span-7 xl:col-span-7 2xl:col-span-7 flex">
          <HeroFeaturedSection
            part="hero"
            isLoading={isLoading || isVideoLoading}
            heroVideo={dynamicHeroVideo}
          />
        </div>

        {/* Cột phải: SRS Review (trên) & Streak Banner (dưới) */}
        <div className="lg:col-span-5 xl:col-span-5 2xl:col-span-5 flex flex-col gap-5 justify-between">
          <div className="flex-1 flex">
            <SrsReviewCard isLoading={isLoading} items={RECENT_SAVED_ITEMS} />
          </div>
          <div className="flex-1 flex">
            <StreakBanner isLoading={isLoading} data={DETAILED_STREAK_DATA} />
          </div>
        </div>
      </div>

      {/* 3. Video đề xuất dựa trên sở thích của bạn (Nằm dưới Bento Grid) */}
      <HeroFeaturedSection
        part="recommended"
        isLoading={isLoading || isVideoLoading}
        recommendedVideos={dynamicRecommendedVideos}
      />

      {/* 5. Category Filter Chips (Bên trái) & 3 Sub-tabs Thư viện/Khám phá/Shorts (Bên phải, nằm ở trên) */}
      <CategoryFilterBar
        isLoading={isLoading}
        categories={CATEGORY_FILTERS}
        activeCategoryId={activeCategory}
        onSelectCategory={setActiveCategory}
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />

      {/* 6. Thanh search kéo dài (Bên trái dưới góc tab thể loại) & Nút Import Video (Bên phải ở dưới) */}
      <NavTabs
        isLoading={isLoading}
        searchQuery={searchQuery}
        onSearch={setSearchQuery}
        onImportClick={() => router.push("/upload")}
      />

      {/* 7. Discovery Sections (Nhập môn, Ngữ pháp & Đọc, Nghe & Media, Playlist) */}
      <div className="space-y-10 pt-2">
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

      {/* Toast thông báo */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-2xl bg-slate-900 text-white text-xs font-semibold shadow-2xl border border-slate-700 animate-in fade-in slide-in-from-bottom-2 duration-200 flex items-center gap-2.5">
          <span className="w-2 h-2 rounded-full bg-[#5B8267] animate-ping" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}