"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { AlertCircle } from "lucide-react";
import { MaterialsHeader } from "@/components/admin/materials/materials-header";
import { MaterialsKpiRow } from "@/components/admin/materials/materials-kpi-row";
import { MaterialsChartsSection } from "@/components/admin/materials/materials-charts-section";
import { videoApi, contentCategoryApi } from "@/api";
import { adminAnalyticsApi } from "@/api/admin-analytics.api";
import { AdminMaterialsAnalyticsDto } from "@/types/admin-dashboard";
import { LearnerVideoItem } from "@/types/video-api";
import { ContentCategoryResponse } from "@/types/content-category";
import {
  computeMacroResourceKpis,
  MacroResourceKpis,
} from "@/services/admin-materials.service";
import toast from "react-hot-toast";

export default function AdminMaterialsPage() {
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Server-aggregated analytics (primary source of truth)
  const [materialsAnalytics, setMaterialsAnalytics] =
    useState<AdminMaterialsAnalyticsDto | null>(null);

  // Video & category lists kept for interactive chart drill-down modal & preview
  const [videos, setVideos] = useState<LearnerVideoItem[]>([]);
  const [categoriesList, setCategoriesList] = useState<ContentCategoryResponse[]>([]);
  const hasLoadedRef = useRef<boolean>(false);

  const fetchAllMaterialsData = useCallback(async (showToast = false) => {
    if (!hasLoadedRef.current) {
      setIsLoading(true);
    } else {
      setIsRefreshing(true);
    }
    setError(null);

    try {
      const [analyticsRes, videosRes, categoriesRes] = await Promise.allSettled([
        adminAnalyticsApi.getMaterialsAnalytics(7),
        videoApi.getAllVideos({ pageSize: 100 }),
        contentCategoryApi.getAll(),
      ]);

      const hasAnalytics =
        analyticsRes.status === "fulfilled" && Boolean(analyticsRes.value);
      const hasVideos = videosRes.status === "fulfilled";

      // 1. Primary server-aggregated Admin Materials Analytics
      if (hasAnalytics) {
        setMaterialsAnalytics(analyticsRes.value);
      } else {
        console.warn(
          "Could not fetch admin materials analytics:",
          analyticsRes.status === "rejected" ? analyticsRes.reason : "empty response"
        );
      }

      // 2. Videos (for drill-down modal & preview)
      if (hasVideos) {
        const vData: any = videosRes.value;
        if (Array.isArray(vData?.items)) {
          setVideos(vData.items);
        } else if (Array.isArray(vData?.data?.items)) {
          setVideos(vData.data.items);
        } else if (Array.isArray(vData)) {
          setVideos(vData);
        } else {
          setVideos([]);
        }
      } else {
        console.warn("Could not fetch videos:", videosRes.reason);
      }

      // 3. Content Categories (for total categories metadata)
      if (categoriesRes.status === "fulfilled") {
        const cData: any = categoriesRes.value;
        if (Array.isArray(cData)) {
          setCategoriesList(cData);
        } else if (Array.isArray(cData?.items)) {
          setCategoriesList(cData.items);
        } else if (Array.isArray(cData?.data)) {
          setCategoriesList(cData.data);
        } else {
          setCategoriesList([]);
        }
      } else {
        console.warn("Could not fetch categories:", categoriesRes.reason);
      }

      if (!hasAnalytics && !hasVideos) {
        setError(
          "Không thể tải dữ liệu quản trị học liệu từ máy chủ. Vui lòng thử lại."
        );
      } else {
        hasLoadedRef.current = true;
        if (showToast) {
          toast.success("Đã làm mới dữ liệu học liệu toàn sàn.");
        }
      }
    } catch (err: any) {
      console.error("Lỗi khi tải dữ liệu học liệu:", err);
      setError("Không thể tải toàn bộ dữ liệu quản trị học liệu từ máy chủ. Vui lòng thử lại.");
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchAllMaterialsData();
  }, [fetchAllMaterialsData]);

  // Fallback KPIs only when dedicated backend endpoint is unreachable
  const fallbackKpis: MacroResourceKpis | null = useMemo(() => {
    if (materialsAnalytics) return null;
    return computeMacroResourceKpis(videos, []);
  }, [materialsAnalytics, videos]);

  return (
    <div className="space-y-6 pb-12 animate-fadeIn max-w-[1400px] mx-auto">
      {/* HEADER */}
      <MaterialsHeader
        onRefresh={() => fetchAllMaterialsData(true)}
        isRefreshing={isLoading || isRefreshing}
      />

      {/* ERROR BANNER */}
      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-rose-800 dark:text-rose-200 text-xs flex items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => fetchAllMaterialsData(true)}
            className="px-3 py-1 rounded-xl bg-white dark:bg-slate-900 border border-rose-300 dark:border-rose-800 hover:bg-rose-100 font-semibold transition-colors shrink-0 cursor-pointer"
          >
            Thử lại
          </button>
        </div>
      )}

      {/* HÀNG 1 & 2: Ẩn số 0 giả nếu mất kết nối ngay lần tải đầu chưa có dữ liệu */}
      {!(!isLoading && error && !materialsAnalytics && videos.length === 0) && (
        <>
          {/* HÀNG 1: HÀNG 4 THẺ KPI TÀI NGUYÊN & DUNG LƯỢNG HỌC LIỆU */}
          <MaterialsKpiRow
            analyticsKpis={materialsAnalytics?.kpis ?? null}
            kpis={fallbackKpis}
            isLoading={isLoading}
          />

          {/* HÀNG 2 & 3: LƯỚI 4 KHỐI BIỂU ĐỒ THỐNG KÊ (GRID 2x2 CÂN ĐỐI) */}
          <MaterialsChartsSection
            materialsAnalytics={materialsAnalytics}
            categoriesList={categoriesList}
            videos={videos}
            kpis={fallbackKpis}
            isLoading={isLoading}
          />
        </>
      )}
    </div>
  );
}
