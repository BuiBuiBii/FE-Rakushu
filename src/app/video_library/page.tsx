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
import { DiscoveryTab, VideoItem, VideoSection as VideoSectionType } from "@/types/discovery";
import { profileApi, videoApi } from "@/api";
import { LearnerProfileResponse } from "@/types/profile";

export default function VideoDiscoveryPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<DiscoveryTab>("library");
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Lấy dữ liệu người dùng thực tế sau khi đăng nhập
  const [userData, setUserData] = useState<{
    name: string;
    level: string;
    avatarUrl?: string;
  } | null>(null);
  // Danh sách video của học viên đã được curator phê duyệt
  const [approvedLearnerVideos, setApprovedLearnerVideos] = useState<VideoItem[]>([]);
  // Trạng thái tải dữ liệu
  const [isLoading, setIsLoading] = useState<boolean>(true);
  // Toast thông báo từ điều hướng (ví dụ: đã tạo profile)
  const [toastMessage, setToastMessage] = useState<string | null>(null);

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

  useEffect(() => {
    let isMounted = true;

    const initializeData = async () => {
      let roleCode = "";
      try {
        const res = await profileApi.getProfile<LearnerProfileResponse>();
        if (isMounted && res) {
          setUserData({
            name: res.fullName || "",
            level: (res.profile?.level?.code as string) || "N5",
            avatarUrl: res.profile?.avatar,
          });
          roleCode = (
            res.role?.code ||
            res.role?.name ||
            (typeof res.role === "string" ? res.role : "") ||
            ""
          ).toLowerCase();
        }
      } catch (err) {
        // Fallback nhẹ nếu chưa đăng nhập hoặc mạng lag
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }

      // Tải danh sách video đã duyệt
      try {
        let items: any[] = [];
        // 1. Luôn ưu tiên endpoint công khai/curated cho tất cả người dùng (Learner & Anonymous)
        try {
          const curatedRes = await videoApi.getCuratedVideos({ pageSize: 20 });
          if (curatedRes?.items?.length) {
            items = curatedRes.items;
          }
        } catch (e) {
          console.warn("getCuratedVideos failed:", e);
        }

        // 2. Nếu là Learner: lấy thêm video của chính mình đã được duyệt qua /api/videos/me
        if (roleCode === "learner") {
          try {
            const myRes = await videoApi.getMyVideos({ pageSize: 20 });
            if (myRes?.items?.length) {
              const approvedFromMine = myRes.items.filter((v) => {
                const s = (v.status || "").toLowerCase();
                return ["approved", "published", "completed", "ready"].includes(s);
              });
              const existingIds = new Set(items.map((i) => i.id));
              for (const item of approvedFromMine) {
                if (!existingIds.has(item.id)) {
                  items.unshift(item);
                  existingIds.add(item.id);
                }
              }
            }
          } catch (e) {
            console.warn("getMyVideos for video_library failed:", e);
          }
        }

        // 3. CHỈ gọi getAllVideos (/api/videos) nếu người dùng có vai trò Curator hoặc Admin
        if (roleCode === "curator" || roleCode === "admin") {
          try {
            const allRes = await videoApi.getAllVideos({ pageSize: 50 });
            if (allRes?.items?.length) {
              const approvedFromAll = allRes.items.filter((v) => {
                const s = (v.status || "").toLowerCase();
                return ["approved", "published", "completed", "ready"].includes(s);
              });
              const existingIds = new Set(items.map((i) => i.id));
              for (const item of approvedFromAll) {
                if (!existingIds.has(item.id)) {
                  items.unshift(item);
                  existingIds.add(item.id);
                }
              }
            }
          } catch (e) {
            console.warn("getAllVideos for video_library failed:", e);
          }
        }

        if (!isMounted) return;

        const mapped: VideoItem[] = items.map((item) => {
          const thumbAsset = item.mediaAssets?.find(
            (a: any) =>
              a.mediaType?.toLowerCase() === "thumbnail" ||
              a.contentType?.toLowerCase().startsWith("image/")
          );
          const rawThumb = thumbAsset?.storageKey || item.series?.thumbnailKey || "";
          let thumbnail = "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?q=80&w=400&auto=format&fit=crop";
          if (rawThumb.startsWith("http://") || rawThumb.startsWith("https://")) {
            thumbnail = rawThumb;
          }

          return {
            id: item.id,
            title: item.title,
            duration: item.duration || "05:00",
            tag: item.contentCategory?.name || "Học viên",
            tagTheme: "green",
            thumbnail,
            seriesName: item.series?.name,
            sourceType: item.sourceType,
            description: item.description,
          };
        });

        setApprovedLearnerVideos(mapped);
      } catch (err) {
        console.warn("Lỗi khi tải video đã duyệt vào Thư viện video:", err);
      }
    };

    initializeData();
    return () => {
      isMounted = false;
    };
  }, []);

  // Filter sections and videos based on search query and category
  const filteredSections = useMemo(() => {
    const allSections: VideoSectionType[] = [];

    if (approvedLearnerVideos.length > 0) {
      allSections.push({
        id: "learner-curated",
        title: "Video Học Viên Đã Phê Duyệt",
        iconType: "media",
        accentColor: "green",
        videos: approvedLearnerVideos,
      });
    }

    allSections.push(...DISCOVERY_SECTIONS);

    return allSections.map((section) => {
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
    }).filter((section) => section.videos.length > 0);
  }, [searchQuery, activeCategory, approvedLearnerVideos]);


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
            isLoading={isLoading}
            heroVideo={HERO_VIDEO_DATA}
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
        isLoading={isLoading}
        recommendedVideos={HERO_RECOMMENDED_VIDEOS}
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
        {isLoading ? (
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