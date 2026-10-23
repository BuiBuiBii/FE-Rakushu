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

  // Danh sách video tuyển chọn của Curator từ API GET /api/videos/curated
  const [curatedVideos, setCuratedVideos] = useState<VideoItem[]>([]);
  // Trạng thái tải dữ liệu
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isCuratedLoading, setIsCuratedLoading] = useState<boolean>(true);
  // Toast thông báo từ điều hướng (ví dụ: đã tạo profile)
  const [toastMessage, setToastMessage] = useState<string | null>(null);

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

  // Gọi API GET /api/videos/curated mỗi khi tìm kiếm hoặc đổi thể loại
  useEffect(() => {
    let isMounted = true;

    const fetchCuratedVideos = async () => {
      setIsCuratedLoading(true);
      try {
        const params: GetLearnerVideosParams = {
          pageNumber: 1,
          pageSize: 24,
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

        const data = await videoApi.getCuratedVideos(params);
        if (!isMounted) return;

        if (data && Array.isArray(data.items) && data.items.length > 0) {
          const mapped: VideoItem[] = data.items.map((item: LearnerVideoItem) => {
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

            return {
              id: item.id,
              title: item.title,
              duration: item.duration || "05:00",
              tag: item.contentCategory?.name || "Curator Tuyển Chọn",
              tagTheme: "green",
              thumbnail,
              seriesName: item.series?.name,
              sourceType: item.sourceType,
              description: item.description,
            };
          });

          setCuratedVideos(mapped);
        } else {
          setCuratedVideos([]);
        }
      } catch (err) {
        console.warn("Lỗi khi tải danh sách video curated từ API:", err);
        if (isMounted) setCuratedVideos([]);
      } finally {
        if (isMounted) setIsCuratedLoading(false);
      }
    };

    fetchCuratedVideos();
    return () => {
      isMounted = false;
    };
  }, [debouncedSearch, activeCategory, contentCategories]);

  // Video nổi bật (Hero Video) lấy từ video tuyển chọn đầu tiên của Curator
  const dynamicHeroVideo: HeroVideoData = useMemo(() => {
    if (curatedVideos.length > 0) {
      const first = curatedVideos[0];
      return {
        id: first.id,
        title: first.title,
        japaneseTitle: first.seriesName || first.title,
        description:
          first.description ||
          "Video chất lượng cao được tuyển chọn bởi đội ngũ Curator Rakushu với phụ đề chuẩn Furigana và phân tích ngữ pháp.",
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
  }, [curatedVideos]);

  // Video đề xuất bên dưới lấy từ các video tuyển chọn tiếp theo
  const dynamicRecommendedVideos: VideoItem[] = useMemo(() => {
    if (curatedVideos.length > 1) {
      return curatedVideos.slice(1, 4);
    }
    return HERO_RECOMMENDED_VIDEOS;
  }, [curatedVideos]);

  // Nhóm các phần hiển thị: luôn đặt mục "Video Tuyển Chọn Từ Curator" lên vị trí nổi bật nhất
  const filteredSections = useMemo(() => {
    const allSections: VideoSectionType[] = [];

    if (curatedVideos.length > 0) {
      allSections.push({
        id: "curator-curated",
        title: "Video Tuyển Chọn Từ Curator",
        iconType: "media",
        accentColor: "green",
        videos: curatedVideos,
      });
    }

    allSections.push(...DISCOVERY_SECTIONS);

    return allSections
      .map((section) => {
        const filteredVideos = section.videos.filter((video) => {
          const matchesQuery =
            searchQuery.trim() === "" ||
            video.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
            video.tag.toLowerCase().includes(searchQuery.toLowerCase()) ||
            Boolean(video.seriesName && video.seriesName.toLowerCase().includes(searchQuery.toLowerCase()));

          const matchesCategory =
            activeCategory === "all" ||
            video.tag.toLowerCase().includes(activeCategory.toLowerCase()) ||
            (activeCategory === "beginner" && section.id === "beginner") ||
            (activeCategory === "podcast" && video.tag === "Podcast");

          return matchesQuery && matchesCategory;
        });

        return {
          ...section,
          videos: filteredVideos,
        };
      })
      .filter((section) => section.videos.length > 0);
  }, [searchQuery, activeCategory, curatedVideos]);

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
            isLoading={isLoading || isCuratedLoading}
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
        isLoading={isLoading || isCuratedLoading}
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
        {isCuratedLoading && filteredSections.length === 0 ? (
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