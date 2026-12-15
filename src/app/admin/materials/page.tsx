"use client";

import { useEffect, useState } from "react";
import { AlertCircle } from "lucide-react";
import { MaterialsHeader } from "@/components/admin/materials/materials-header";
import { MaterialsKpiRow } from "@/components/admin/materials/materials-kpi-row";
import { MaterialsChartsSection } from "@/components/admin/materials/materials-charts-section";
import { adminAnalyticsApi } from "@/api/admin-analytics.api";

const loadAnalytics = (signal: AbortSignal) => adminAnalyticsApi.getMaterialsAnalytics(7, signal);

// Keep optional metrics independent so slow or unavailable logs cannot hide the charts.
function useMaterialsRequest<T>(load: (signal: AbortSignal) => Promise<T>, revision: number) {
  const [result, setResult] = useState<{ revision: number; data: T | null }>();
  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal).then(
      data => {
        if (!controller.signal.aborted) setResult({ revision, data });
      },
      () => {
        if (!controller.signal.aborted) setResult({ revision, data: null });
      }
    );
    return () => controller.abort();
  }, [load, revision]);

  return result?.revision === revision ? result.data : undefined;
}

export default function AdminMaterialsPage() {
  const [revision, setRevision] = useState(0);
  const refresh = () => setRevision(current => current + 1);
  const analytics = useMaterialsRequest(loadAnalytics, revision);
  const categoryCount = useMaterialsRequest(adminAnalyticsApi.getCategoryCount, revision);
  const transcription = useMaterialsRequest(adminAnalyticsApi.getVideoTranscriptionStats, revision);
  const loading = analytics === undefined || categoryCount === undefined || transcription === undefined;
  const unavailable = [
    categoryCount === null && "tổng số chuyên ngành",
    transcription === null && "thống kê tạo phụ đề",
  ].filter(Boolean);
  const error = analytics === null
    ? "Không tải được số liệu kho học liệu hoặc dữ liệu không hợp lệ."
    : unavailable.length ? `Không tải được ${unavailable.join(" và ")}.` : null;

  return (
    <div className="space-y-6 pb-12 animate-fadeIn max-w-[1400px] mx-auto">
      <MaterialsHeader onRefresh={refresh} isRefreshing={loading} />
      {error && (
        <div role="alert" className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-rose-800 dark:text-rose-200 text-xs flex items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={refresh}
            className="px-3 py-1 rounded-xl bg-white dark:bg-[#151f28] border border-rose-300 dark:border-rose-800 hover:bg-rose-100 font-semibold transition-colors shrink-0 cursor-pointer"
          >
            Thử lại
          </button>
        </div>
      )}
      {analytics !== null && (
        <>
          <MaterialsKpiRow analyticsKpis={analytics?.kpis} transcription={transcription} />
          {analytics ? (
            <MaterialsChartsSection materialsAnalytics={analytics} categoryCount={categoryCount} />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5" role="status">
              <span className="sr-only">Đang tải thống kê kho học liệu</span>
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="h-80 rounded-3xl bg-white dark:bg-[#151f28] animate-pulse" />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
