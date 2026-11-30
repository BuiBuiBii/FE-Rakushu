"use client";

import React, { useState, useEffect, useCallback, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Compass, Video } from "lucide-react";
import { contentCategoryApi } from "@/api/content-category.api";
import { videoApi } from "@/api/video.api";
import {
  ContentCategoryDto,
  VideoDetailDto,
  getCategoryVietnameseName,
} from "@/types/category-videos";
import { CategorySidebar } from "@/components/videos/categories/CategorySidebar";
import { CategoryVideoList } from "@/components/videos/categories/CategoryVideoList";

// Danh mục mẫu mặc định hỗ trợ đồng bộ hoàn hảo với Dashboard
const DEFAULT_FALLBACK_CATEGORIES: ContentCategoryDto[] = [
  {
    id: "it-software",
    name: "IT & Phát triển phần mềm",
    japaneseName: "IT・ソフトウェア開発",
    code: "IT",
    slug: "it-software",
    description: "Video bài giảng chuyên ngành công nghệ thông tin, lập trình và quy trình dự án phần mềm.",
  },
  {
    id: "business-meeting",
    name: "Họp hành & Đàm phán",
    japaneseName: "ビジネス商談・会議",
    code: "BUSINESS",
    slug: "business-meeting",
    description: "Hội thoại đàm phán doanh nghiệp, quy tắc email Keigo và văn hóa công sở Nhật Bản.",
  },
  {
    id: "office-communication",
    name: "Giao tiếp công sở (Business)",
    japaneseName: "オフィス・社内コミュニケーション",
    code: "OFFICE",
    slug: "office-communication",
    description: "Kỹ năng báo cáo HORENSO, giao tiếp với cấp trên, đồng nghiệp và đối tác.",
  },
  {
    id: "daily-life",
    name: "Đời sống & Sinh hoạt Nhật Bản",
    japaneseName: "日本の日常生活・会話",
    code: "DAILY",
    slug: "daily-life",
    description: "Giao tiếp tình huống hàng ngày tại siêu thị, nhà ga, bệnh viện và đời sống Nhật Bản.",
  },
  {
    id: "learning-development",
    name: "Học tập & Phát triển",
    japaneseName: "学習・スキルアップ",
    code: "LEARNING",
    slug: "learning-development",
    description: "Video nâng cao kỹ năng nghe hiểu và ngữ pháp tiếng Nhật thực chiến.",
  },
  {
    id: "culture-society",
    name: "Văn hóa & Xã hội",
    japaneseName: "日本文化・社会",
    code: "CULTURE",
    slug: "culture-society",
    description: "Khám phá phong tục tập quán, lễ hội và lịch sử phong phú của Nhật Bản.",
  },
];

/**
 * Thuật toán so khớp thông minh giúp tìm đúng thể loại từ URL query param,
 * hỗ trợ so khớp linh hoạt theo ID, slug, code, tên tiếng Việt và từ khóa ngữ nghĩa.
 */
function findBestMatchingCategory(
  cats: ContentCategoryDto[],
  targetId?: string | null,
  targetName?: string | null
): ContentCategoryDto | null {
  if (!cats || cats.length === 0) return null;

  const idQuery = (targetId || "").trim().toLowerCase();
  const nameQuery = (targetName || "").trim().toLowerCase();

  if (!idQuery && !nameQuery) return null;

  // 1. Khớp chính xác theo ID
  if (idQuery) {
    const byId = cats.find((c) => c.id.toLowerCase() === idQuery);
    if (byId) return byId;
  }

  // 2. Khớp theo slug hoặc code
  if (idQuery) {
    const bySlugOrCode = cats.find(
      (c) =>
        (c.slug && c.slug.toLowerCase() === idQuery) ||
        (c.code && c.code.toLowerCase() === idQuery)
    );
    if (bySlugOrCode) return bySlugOrCode;
  }

  // 3. Khớp chính xác theo name / vietnameseName
  for (const cat of cats) {
    const vnName = getCategoryVietnameseName(cat.name, cat.slug).toLowerCase();
    const rawName = (cat.name || "").toLowerCase();

    if (nameQuery && (vnName === nameQuery || rawName === nameQuery)) {
      return cat;
    }
    if (idQuery && (vnName === idQuery || rawName === idQuery)) {
      return cat;
    }
  }

  // 4. Khớp ngữ nghĩa theo từ khóa (Semantic fuzzy matching)
  const combined = `${idQuery} ${nameQuery}`.toLowerCase();

  // Nhóm IT & Phần mềm
  if (
    combined.includes("it") ||
    combined.includes("software") ||
    combined.includes("phần mềm") ||
    combined.includes("lập trình")
  ) {
    const match = cats.find((c) => {
      const s = `${c.name} ${c.slug || ""} ${c.code || ""} ${getCategoryVietnameseName(c.name, c.slug)}`.toLowerCase();
      return s.includes("it") || s.includes("software") || s.includes("phần mềm") || s.includes("learning");
    });
    if (match) return match;
  }

  // Nhóm Họp hành & Đàm phán
  if (
    combined.includes("meeting") ||
    combined.includes("họp") ||
    combined.includes("đàm phán") ||
    combined.includes("business-meeting") ||
    combined.includes("kinh doanh")
  ) {
    const match = cats.find((c) => {
      const s = `${c.name} ${c.slug || ""} ${c.code || ""} ${getCategoryVietnameseName(c.name, c.slug)}`.toLowerCase();
      return (
        s.includes("meeting") ||
        s.includes("họp") ||
        s.includes("đàm phán") ||
        s.includes("business") ||
        s.includes("thương mại") ||
        s.includes("kinh doanh")
      );
    });
    if (match) return match;
  }

  // Nhóm Giao tiếp công sở
  if (
    combined.includes("office") ||
    combined.includes("công sở") ||
    combined.includes("communication") ||
    combined.includes("giao tiếp")
  ) {
    const match = cats.find((c) => {
      const s = `${c.name} ${c.slug || ""} ${c.code || ""} ${getCategoryVietnameseName(c.name, c.slug)}`.toLowerCase();
      return (
        s.includes("office") ||
        s.includes("công sở") ||
        s.includes("communication") ||
        s.includes("giao tiếp") ||
        s.includes("business")
      );
    });
    if (match) return match;
  }

  // Nhóm Đời sống & Sinh hoạt
  if (
    combined.includes("daily") ||
    combined.includes("life") ||
    combined.includes("đời sống") ||
    combined.includes("sinh hoạt") ||
    combined.includes("hàng ngày")
  ) {
    const match = cats.find((c) => {
      const s = `${c.name} ${c.slug || ""} ${c.code || ""} ${getCategoryVietnameseName(c.name, c.slug)}`.toLowerCase();
      return (
        s.includes("daily") ||
        s.includes("life") ||
        s.includes("đời sống") ||
        s.includes("sinh hoạt") ||
        s.includes("vlog") ||
        s.includes("du lịch") ||
        s.includes("travel") ||
        s.includes("văn hóa")
      );
    });
    if (match) return match;
  }

  return null;
}

function CategoryVideosBrowserContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialCategoryId = searchParams.get("contentCategoryId") || "";
  const initialCategoryName = searchParams.get("categoryName") || "";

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

  // 1. Tải danh sách thể loại từ Live API GET /api/content-categories với fallback thông minh
  const fetchCategories = useCallback(async () => {
    setIsCategoriesLoading(true);
    try {
      const data = await contentCategoryApi.getAll();
      let mapped: ContentCategoryDto[] = [];
      if (Array.isArray(data) && data.length > 0) {
        mapped = data.map((c: any) => ({
          id: c.id,
          name: c.name || "Chủ đề",
          japaneseName: c.japaneseName || "",
          description: c.description || "",
          code: c.code || "",
          slug: c.slug || "",
          themeColor: c.themeColor,
          badgeColor: c.badgeColor,
        }));
      } else {
        mapped = DEFAULT_FALLBACK_CATEGORIES;
      }
      setCategories(mapped);

      // So khớp thể loại mục tiêu dựa trên ID và Tên truyền từ Dashboard
      const targetMatch = findBestMatchingCategory(mapped, initialCategoryId, initialCategoryName);
      if (targetMatch) {
        setSelectedCategoryId(targetMatch.id);
      } else if (mapped.length > 0) {
        setSelectedCategoryId(mapped[0].id);
      }
    } catch (err) {
      console.warn("Lỗi khi tải danh sách thể loại từ /api/content-categories, sử dụng danh mục dự phòng:", err);
      setCategories(DEFAULT_FALLBACK_CATEGORIES);
      const targetMatch = findBestMatchingCategory(DEFAULT_FALLBACK_CATEGORIES, initialCategoryId, initialCategoryName);
      if (targetMatch) {
        setSelectedCategoryId(targetMatch.id);
      } else {
        setSelectedCategoryId(DEFAULT_FALLBACK_CATEGORIES[0].id);
      }
    } finally {
      setIsCategoriesLoading(false);
    }
  }, [initialCategoryId, initialCategoryName]);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  // Tự động chuyển đổi thể loại khi URL query param thay đổi (ví dụ khi người dùng bấm từ trang khác tới)
  useEffect(() => {
    if (categories.length === 0) return;
    const catIdParam = searchParams.get("contentCategoryId") || "";
    const catNameParam = searchParams.get("categoryName") || "";
    if (catIdParam || catNameParam) {
      const matched = findBestMatchingCategory(categories, catIdParam, catNameParam);
      if (matched && matched.id !== selectedCategoryId) {
        setSelectedCategoryId(matched.id);
        setPageNumber(1);
        setSearchKey("");
      }
    }
  }, [searchParams, categories, selectedCategoryId]);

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
        // Map sang kiểu dữ liệu VideoDetailDto
        const mappedVideos: VideoDetailDto[] = response.items.map((item: any) => ({
          id: item.id,
          title: item.title || "Bài giảng tiếng Nhật",
          description: item.description || "",
          duration: item.duration || "00:00",
          contentCategory: {
            id: item.contentCategory?.id || selectedCategoryId,
            name: item.contentCategory?.name || "Chủ đề",
            japaneseName: item.contentCategory?.japaneseName || "",
            description: item.contentCategory?.description,
            code: item.contentCategory?.code || "",
            slug: item.contentCategory?.slug || "",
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
        }));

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
    <div className="w-full h-full max-h-full flex flex-col space-y-2.5 pb-1 pt-0 text-[#2D3436] dark:text-slate-100 min-h-0 overflow-hidden">
      {/* Navigation Breadcrumb & Header */}
      <div className="space-y-2 shrink-0">
        <nav aria-label="Breadcrumb" className="py-0 shrink-0">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <Link
              href="/statistics"
              className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-colors group font-semibold"
            >
              <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform text-[#5B8267]" />
              <span>Quay lại Thống kê</span>
            </Link>
            <span className="text-slate-300 dark:text-slate-700">/</span>
            <span className="font-bold text-slate-900 dark:text-white">
              Khám phá Video theo Thể loại
            </span>
          </div>
        </nav>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-[#F8FAFC] flex items-center gap-2">
            <span className="p-1.5 rounded-xl bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-400 border border-[#5B8267]/20">
              <Compass className="w-4 h-4" />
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
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch flex-1 min-h-0 overflow-hidden">
        {/* CỘT TRÁI (4/12 CỘT): DANH SÁCH THỂ LOẠI (CATEGORIES SIDEBAR) */}
        <div className="lg:col-span-4 h-full max-h-full min-h-0 overflow-hidden">
          <CategorySidebar
            categories={categories}
            selectedCategoryId={selectedCategoryId}
            onSelectCategory={handleSelectCategory}
            isLoading={isCategoriesLoading}
          />
        </div>

        {/* CỘT PHẢI (8/12 CỘT): DANH SÁCH VIDEO CỦA THỂ LOẠI ĐƯỢC CHỌN */}
        <div className="lg:col-span-8 h-full max-h-full min-h-0 overflow-hidden">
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
