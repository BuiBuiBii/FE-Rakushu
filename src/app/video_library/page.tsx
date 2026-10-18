"use client";

import React, { useMemo, useState, useEffect } from "react";
import { HeaderSearch } from "@/components/video/header-search";
import { NavTabs } from "@/components/video/nav-tabs";
import { ImportVideoModal } from "@/components/video/import-video-modal";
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
import { DiscoveryTab } from "@/types/discovery";
import { profileApi } from "@/api";
import { LearnerProfileResponse } from "@/types/profile";

export default function VideoDiscoveryPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<DiscoveryTab>("library");
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [isImportModalOpen, setIsImportModalOpen] = useState<boolean>(false);

  // Lấy dữ liệu người dùng thực tế sau khi đăng nhập
  const [userData, setUserData] = useState<{
    name: string;
    level: string;
    avatarUrl?: string;
  } | null>(null);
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
    const fetchUserData = async () => {
      try {
        const res = await profileApi.getProfile<LearnerProfileResponse>();
        if (!isMounted || !res) return;
        setUserData({
          name: res.fullName || "",
          level: (res.profile?.level?.code as string) || "N5",
          avatarUrl: res.profile?.avatar,
        });
      } catch (err) {
        // Fallback nhẹ nếu chưa đăng nhập hoặc mạng lag
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    fetchUserData();
    return () => {
      isMounted = false;
    };
  }, []);

  // Filter sections and videos based on search query and category
  const filteredSections = useMemo(() => {
    return DISCOVERY_SECTIONS.map((section) => {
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
  }, [searchQuery, activeCategory]);

  const handleImportSubmit = (data: {
    type: "url" | "upload";
    value: string;
    file?: File;
    files?: File[];
    key?: string;
    keys?: string[];
    category?: string;
    description?: string;
  }) => {
    // Navigate to imported videos management to monitor Whisper AI processing
    router.push("/my-videos");
  };

  return (
    <div className="space-y-6 pb-16">
      {/* 1. Header: Notifications + User Account Pill */}
      <HeaderSearch
        isLoading={isLoading}
        userName={userData?.name}
        userLevel={userData?.level}
        avatarUrl={userData?.avatarUrl}
      />

      {/* 3. Streak Banner & SRS Review Card (Nằm ở trên) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 xl:col-span-7 flex">
          <StreakBanner isLoading={isLoading} data={DETAILED_STREAK_DATA} />
        </div>
        <div className="lg:col-span-5 xl:col-span-5 flex">
          <SrsReviewCard isLoading={isLoading} items={RECENT_SAVED_ITEMS} />
        </div>
      </div>

      {/* 4. Hero Section (Nằm ở giữa: Khung video hiện phụ đề tiếng Nhật + 3 video card chuẩn thư viện) */}
      <HeroFeaturedSection
        isLoading={isLoading}
        heroVideo={HERO_VIDEO_DATA}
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
        onImportClick={() => setIsImportModalOpen(true)}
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
          <div className="py-16 text-center text-slate-400 bg-white rounded-2xl border border-slate-200">
            <p className="text-base font-semibold">Không tìm thấy video phù hợp</p>
            <p className="text-xs text-slate-400 mt-1">
              Thử tìm kiếm với từ khóa hoặc danh mục khác.
            </p>
          </div>
        )}
      </div>

      {/* 6. Import Video Modal with Blurry Backdrop */}
      <ImportVideoModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onSubmit={handleImportSubmit}
      />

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