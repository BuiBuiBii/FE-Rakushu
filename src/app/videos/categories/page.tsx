"use client";

import React, { useState, useEffect, useCallback, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Compass, Video } from "lucide-react";
import { contentCategoryApi } from "@/api/content-category.api";
import { videoApi } from "@/api/video.api";
import { ContentCategoryDto, VideoDetailDto } from "@/types/category-videos";
import { CategorySidebar } from "@/components/videos/categories/CategorySidebar";
import { CategoryVideoList } from "@/components/videos/categories/CategoryVideoList";

interface CategoryLocalization {
  name: string;
  japaneseName: string;
  icon?: string;
  isMinor?: boolean;
}

/**
 * Bảng dịch chuẩn tiếng Việt và phân loại Thể loại theo yêu cầu nghiệp vụ
 * - 2 Chủ đề chính nhiều từ/bài học nhất: Học tập & Phát triển, Kinh doanh & Tài chính
 * - Các chủ đề khác (nhóm Khác): Giải trí, Văn hóa, Sức khỏe, Khoa học, Du lịch
 */
const CATEGORY_LOCALIZATION_MAP: Record<string, CategoryLocalization> = {
  // 1. Learning & Development / 学習と開発 -> Học tập & Phát triển (Chủ đề chính 1)
  "learning & development": {
    name: "Học tập & Phát triển",
    japaneseName: "学習と開発",
    icon: "📚",
    isMinor: false,
  },
  "learning-development": {
    name: "Học tập & Phát triển",
    japaneseName: "学習と開発",
    icon: "📚",
    isMinor: false,
  },

  // 2. Business & Finance / ビジネスとファイナンス -> Kinh doanh & Tài chính (Chủ đề chính 2)
  "business & finance": {
    name: "Kinh doanh & Tài chính",
    japaneseName: "ビジネスとファイナンス",
    icon: "💼",
    isMinor: false,
  },
  "business-finance": {
    name: "Kinh doanh & Tài chính",
    japaneseName: "ビジネスとファイナンス",
    icon: "💼",
    isMinor: false,
  },

  // 3. Entertainment & Media / エンターテイメントとメディア -> Giải trí & Truyền thông (Chủ đề khác)
  "entertainment & media": {
    name: "Giải trí & Truyền thông",
    japaneseName: "エンターテイメントとメディア",
    icon: "🎬",
    isMinor: true,
  },
  "entertainment-media": {
    name: "Giải trí & Truyền thông",
    japaneseName: "エンターテイメントとメディア",
    icon: "🎬",
    isMinor: true,
  },

  // 4. Culture & Society / 文化と社会 -> Văn hóa & Xã hội (Chủ đề khác)
  "culture & society": {
    name: "Văn hóa & Xã hội",
    japaneseName: "文化と社会",
    icon: "⛩️",
    isMinor: true,
  },
  "culture-society": {
    name: "Văn hóa & Xã hội",
    japaneseName: "文化と社会",
    icon: "⛩️",
    isMinor: true,
  },

  // 5. Health & Wellness / 健康とウェルネス -> Sức khỏe & Đời sống (Ít video -> Khác)
  "health & wellness": {
    name: "Sức khỏe & Đời sống",
    japaneseName: "健康とウェルネス",
    icon: "🌿",
    isMinor: true,
  },
  "health-wellness": {
    name: "Sức khỏe & Đời sống",
    japaneseName: "健康とウェルネス",
    icon: "🌿",
    isMinor: true,
  },

  // 6. Science & Nature / 科学と自然 -> Khoa học & Tự nhiên (Ít video -> Khác)
  "science & nature": {
    name: "Khoa học & Tự nhiên",
    japaneseName: "科学と自然",
    icon: "🔬",
    isMinor: true,
  },
  "science-nature": {
    name: "Khoa học & Tự nhiên",
    japaneseName: "科学と自然",
    icon: "🔬",
    isMinor: true,
  },

  // 7. Travel & Tourism / 旅行と観光 -> Du lịch & Khám phá (Ít video -> Khác)
  "travel & tourism": {
    name: "Du lịch & Khám phá",
    japaneseName: "旅行と観光",
    icon: "✈️",
    isMinor: true,
  },
  "travel-tourism": {
    name: "Du lịch & Khám phá",
    japaneseName: "旅行と観光",
    icon: "✈️",
    isMinor: true,
  },
};

function resolveCategoryLocalization(
  rawName?: string,
  rawCode?: string,
  rawSlug?: string
): CategoryLocalization | undefined {
  const keysToTry = [
    rawName?.toLowerCase().trim(),
    rawCode?.toLowerCase().trim(),
    rawSlug?.toLowerCase().trim(),
  ].filter(Boolean) as string[];

  for (const k of keysToTry) {
    if (CATEGORY_LOCALIZATION_MAP[k]) {
      return CATEGORY_LOCALIZATION_MAP[k];
    }
  }
  return undefined;
}

function CategoryVideosBrowserContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialCategoryId = searchParams.get("contentCategoryId") || "";

  // Danh sách thể loại
  const [categories, setCategories] = useState<ContentCategoryDto[]>([]);
  const [isCategoriesLoading, setIsCategoriesLoading] = useState<boolean>(true);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(initialCategoryId);

  // Danh sách video bài giảng của thể loại được chọn
  const [videos, setVideos] = useState<VideoDetailDto[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [pageNumber, setPageNumber] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [hasPreviousPage, setHasPreviousPage] = useState<boolean>(false);
  const [hasNextPage, setNextPage] = useState<boolean>(false);
  const [searchKey, setSearchKey] = useState<string>("");
  const [isVideosLoading, setIsVideosLoading] = useState<boolean>(true);
  const [videosError, setVideosError] = useState<string | null>(null);

  // 1. Tải danh sách thể loại từ Live API GET /api/content-categories
  const fetchCategories = useCallback(async () => {
    setIsCategoriesLoading(true);
    try {
      const data = await contentCategoryApi.getAll();
      if (Array.isArray(data)) {
        const mapped: ContentCategoryDto[] = data.map((c: any) => {
          const loc = resolveCategoryLocalization(c.name, c.code, c.slug);
          return {
            id: c.id,
            name: loc?.name || c.name || "Chủ đề",
            japaneseName: loc?.japaneseName || c.japaneseName || "",
            description: c.description || "",
            code: c.code || "",
            slug: c.slug || "",
            themeColor: c.themeColor,
            badgeColor: c.badgeColor,
            icon: loc?.icon,
            isMinor: loc?.isMinor ?? false,
          };
        });
        setCategories(mapped);

        // Nếu chưa chọn thể loại hoặc thể loại ban đầu không có trong danh sách -> chọn mục đầu tiên
        if (!initialCategoryId && mapped.length > 0) {
          setSelectedCategoryId(mapped[0].id);
        } else if (initialCategoryId && mapped.some((c) => c.id === initialCategoryId)) {
          setSelectedCategoryId(initialCategoryId);
        } else if (mapped.length > 0) {
          setSelectedCategoryId(mapped[0].id);
        }
      }
    } catch (err) {
      console.error("Lỗi khi tải danh sách thể loại từ /api/content-categories:", err);
    } finally {
      setIsCategoriesLoading(false);
    }
  }, [initialCategoryId]);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  // 2. Tải danh sách video bài giảng theo thể loại từ Live API GET /api/videos/curated
  const fetchVideos = useCallback(async () => {
    if (!selectedCategoryId) return;

    setIsVideosLoading(true);
    setVideosError(null);

    try {
      const response = await videoApi.getCuratedVideos({
        contentCategoryId: selectedCategoryId,
        pageNumber,
        pageSize: 10,
        searchKey: searchKey.trim() !== "" ? searchKey.trim() : undefined,
      });

      if (response && Array.isArray(response.items)) {
        // Map sang kiểu dữ liệu VideoDetailDto kèm bản dịch thể loại
        const mappedVideos: VideoDetailDto[] = response.items.map((item: any) => {
          const catLoc = resolveCategoryLocalization(
            item.contentCategory?.name,
            item.contentCategory?.code,
            item.contentCategory?.slug
          );

          return {
            id: item.id,
            title: item.title || "Bài giảng tiếng Nhật",
            description: item.description || "",
            duration: item.duration || "00:00",
            contentCategory: {
              id: item.contentCategory?.id || selectedCategoryId,
              name: catLoc?.name || item.contentCategory?.name || "Chủ đề",
              japaneseName: catLoc?.japaneseName || item.contentCategory?.japaneseName || "",
              description: item.contentCategory?.description,
              code: item.contentCategory?.code || "",
              slug: item.contentCategory?.slug || "",
              icon: catLoc?.icon,
              isMinor: catLoc?.isMinor ?? false,
            },
            series: item.series
              ? {
                  id: item.series.id,
                  title: item.series.name || item.series.title || "Chuỗi bài giảng",
                  description: item.series.description,
                }
              : undefined,
            status: item.status || "Ready",
            mediaAssets: item.mediaAssets || [],
          };
        });

        setVideos(mappedVideos);
        setTotalCount(response.totalCount || mappedVideos.length);
        setTotalPages(response.totalPages || 1);
        setHasPreviousPage(Boolean(response.hasPreviousPage));
        setNextPage(Boolean(response.hasNextPage));
      } else {
        setVideos([]);
        setTotalCount(0);
        setTotalPages(1);
        setHasPreviousPage(false);
        setNextPage(false);
      }
    } catch (err: any) {
      console.error("Lỗi khi tải danh sách video bài giảng theo thể loại:", err);
      setVideosError("Không thể tải danh sách video từ máy chủ. Vui lòng thử lại sau.");
      setVideos([]);
      setTotalCount(0);
    } finally {
      setIsVideosLoading(false);
    }
  }, [selectedCategoryId, pageNumber, searchKey]);

  useEffect(() => {
    fetchVideos();
  }, [fetchVideos]);

  // Xử lý khi người dùng chọn thể loại khác ở Sidebar
  const handleSelectCategory = (categoryId: string) => {
    if (categoryId === selectedCategoryId) return;
    setSelectedCategoryId(categoryId);
    setPageNumber(1);
    setSearchKey("");

    // Đồng bộ URL query param ?contentCategoryId=...
    router.replace(`/videos/categories?contentCategoryId=${categoryId}`, { scroll: false });
  };

  // Thể loại hiện đang chọn
  const activeCategory = categories.find((c) => c.id === selectedCategoryId) || null;

  return (
    <div className="w-full h-full flex flex-col space-y-3 pb-1 pt-1 text-[#2D3436] dark:text-slate-100 min-h-0 overflow-hidden">
      {/* Navigation Breadcrumb & Header */}
      <div className="space-y-1.5 shrink-0">
        <Link
          href="/statistics"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#5B8267] dark:hover:text-emerald-400 transition-colors py-0.5"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Quay lại Dashboard thống kê</span>
        </Link>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-[#F8FAFC] flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-400 border border-[#5B8267]/20">
              <Compass className="w-5 h-5" />
            </span>
            <span>Khám phá Video bài giảng theo Thể loại</span>
          </h1>

          <Link
            href="/video_library"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1E293B] hover:border-[#5B8267] text-slate-700 dark:text-slate-300 transition-all shadow-2xs"
          >
            <Video className="w-3.5 h-3.5 text-[#5B8267] dark:text-emerald-400" />
            <span>Kho video tổng hợp</span>
          </Link>
        </div>
      </div>

      {/* Bố cục Master-Detail: 2 Cột (Trái 4/12 Cột + Phải 8/12 Cột) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-stretch flex-1 min-h-0 overflow-hidden">
        {/* CỘT TRÁI (4/12 CỘT): DANH SÁCH THỂ LOẠI (CATEGORIES SIDEBAR) */}
        <div className="lg:col-span-4 h-full min-h-0 overflow-hidden">
          <CategorySidebar
            categories={categories}
            selectedCategoryId={selectedCategoryId}
            onSelectCategory={handleSelectCategory}
            isLoading={isCategoriesLoading}
          />
        </div>

        {/* CỘT PHẢI (8/12 CỘT): DANH SÁCH VIDEO CỦA THỂ LOẠI ĐƯỢC CHỌN */}
        <div className="lg:col-span-8 h-full min-h-0 overflow-hidden">
          <CategoryVideoList
            category={activeCategory}
            videos={videos}
            totalCount={totalCount}
            pageNumber={pageNumber}
            totalPages={totalPages}
            hasPreviousPage={hasPreviousPage}
            hasNextPage={hasNextPage}
            onPageChange={setPageNumber}
            searchKey={searchKey}
            onSearchChange={(k) => {
              setSearchKey(k);
              setPageNumber(1);
            }}
            isLoading={isVideosLoading}
            error={videosError}
            onRetry={fetchVideos}
          />
        </div>
      </div>
    </div>
  );
}

export default function CategoryVideosBrowserPage() {
  return (
    <Suspense
      fallback={
        <div className="w-full min-h-[400px] flex items-center justify-center">
          <div className="animate-pulse text-xs text-slate-400">
            Đang tải dữ liệu thể loại video...
          </div>
        </div>
      }
    >
      <CategoryVideosBrowserContent />
    </Suspense>
  );
}
