"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { AlertCircle } from "lucide-react";
import { MaterialsHeader } from "@/components/admin/materials/materials-header";
import { MaterialsKpiRow } from "@/components/admin/materials/materials-kpi-row";
import { MaterialsChartsSection } from "@/components/admin/materials/materials-charts-section";
import { videoApi, seriesApi, contentCategoryApi, processingJobLogApi } from "@/api";
import { LearnerVideoItem } from "@/types/video-api";
import { SeriesResponse } from "@/types/series";
import { ContentCategoryResponse } from "@/types/content-category";
import { ProcessingJobLogDetail } from "@/types/processing-job-log";
import {
  computeMacroResourceKpis,
  MacroResourceKpis,
} from "@/services/admin-materials.service";
import toast from "react-hot-toast";

export default function AdminMaterialsPage() {
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Raw data from backend APIs
  const [videos, setVideos] = useState<LearnerVideoItem[]>([]);
  const [seriesList, setSeriesList] = useState<SeriesResponse[]>([]);
  const [categoriesList, setCategoriesList] = useState<ContentCategoryResponse[]>([]);
  const [jobLogs, setJobLogs] = useState<ProcessingJobLogDetail[]>([]);

  // Fetch all 4 data sources in parallel
  const fetchAllMaterialsData = useCallback(async (showToast = false) => {
    if (!videos.length && !seriesList.length) {
      setIsLoading(true);
    }
    setError(null);

    try {
      const [videosRes, seriesRes, categoriesRes, logsRes] = await Promise.allSettled([
        videoApi.getAllVideos({ pageSize: 100 }),
        seriesApi.getAll({ pageSize: 50 }),
        contentCategoryApi.getAll(),
        processingJobLogApi.getProcessingJobLogs({ targetType: "Video" }),
      ]);

      // 1. Process Videos
      if (videosRes.status === "fulfilled") {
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

      // 2. Process Series
      if (seriesRes.status === "fulfilled") {
        const sData: any = seriesRes.value;
        if (Array.isArray(sData)) {
          setSeriesList(sData);
        } else if (Array.isArray(sData?.items)) {
          setSeriesList(sData.items);
        } else if (Array.isArray(sData?.data)) {
          setSeriesList(sData.data);
        } else {
          setSeriesList([]);
        }
      } else {
        console.warn("Could not fetch series:", seriesRes.reason);
      }

      // 3. Process Content Categories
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

      // 4. Process Processing Job Logs
      if (logsRes.status === "fulfilled") {
        const lData: any = logsRes.value;
        if (Array.isArray(lData)) {
          setJobLogs(lData);
        } else if (Array.isArray(lData?.items)) {
          setJobLogs(lData.items);
        } else if (Array.isArray(lData?.data)) {
          setJobLogs(lData.data);
        } else {
          setJobLogs([]);
        }
      } else {
        console.warn("Could not fetch processing logs:", logsRes.reason);
      }

      if (showToast) {
        toast.success("Đã làm mới dữ liệu học liệu toàn sàn.");
      }
    } catch (err: any) {
      console.error("Lỗi khi tải dữ liệu học liệu:", err);
      setError("Không thể tải toàn bộ dữ liệu quản trị học liệu từ máy chủ. Vui lòng thử lại.");
    } finally {
      setIsLoading(false);
    }
  }, [videos.length, seriesList.length]);

  useEffect(() => {
    fetchAllMaterialsData();
  }, [fetchAllMaterialsData]);

  // Compute macro KPIs from current real data
  const kpis: MacroResourceKpis = useMemo(() => {
    return computeMacroResourceKpis(videos, jobLogs);
  }, [videos, jobLogs]);

  return (
    <div className="space-y-6 pb-12 animate-fadeIn max-w-[1400px] mx-auto">
      {/* HEADER */}
      <MaterialsHeader />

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

      {/* HÀNG 1: HÀNG 4 THẺ KPI TÀI NGUYÊN & DUNG LƯỢNG HỌC LIỆU (GIỮ NGUYÊN) */}
      <MaterialsKpiRow kpis={kpis} isLoading={isLoading} />

      {/* HÀNG 2 & 3: LƯỚI 4 KHỐI BIỂU ĐỒ THỐNG KÊ (GRID 2x2 CÂN ĐỐI) */}
      <MaterialsChartsSection
        categoriesList={categoriesList}
        seriesList={seriesList}
        videos={videos}
        kpis={kpis}
        isLoading={isLoading}
      />
    </div>
  );
}
