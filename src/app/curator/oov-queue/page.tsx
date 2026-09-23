"use client";

import React, { useState } from "react";
import { RefreshCw, Sparkles, Filter, ListChecks } from "lucide-react";
import { OovKpiCards } from "@/components/curator/oov-kpi-cards";
import { INITIAL_OOV_METRICS } from "@/services/curator-mock-data";

export default function OovQueuePage() {
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
    }, 600);
  };

  return (
    <div className="space-y-6">
      {/* Page Header (Japanese Typography & Clean Minimalism) */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-2 border-b border-slate-200/60 dark:border-slate-800/60">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#5B8267] dark:text-[#7da78c]">
            <span className="font-japanese tracking-normal">「新語・スラング審査キュー」</span>
            <span className="text-slate-300 dark:text-slate-700">•</span>
            <span>Flow 4: OOV Adaptation</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-1">
            Hàng đợi duyệt từ mới &amp; Tiếng lóng
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-3xl">
            Thẩm định và chuẩn hóa các ứng viên từ vựng ngoài từ điển (Out-of-Vocabulary) do Whisper và GiNZA phát hiện trong video trước khi nạp vào Knowledge Base.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131c24] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-all min-h-[44px] shadow-sm disabled:opacity-60"
            title="Làm mới hàng đợi từ mới"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin text-[#5B8267]" : ""}`} />
            <span>{isRefreshing ? "Đang đồng bộ..." : "Đồng bộ hàng đợi"}</span>
          </button>

          <div className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#5B8267]/10 dark:bg-[#5B8267]/20 border border-[#5B8267]/20 text-[#5B8267] dark:text-[#a3c4ad] text-xs font-semibold min-h-[44px]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI Auto-Detect Active</span>
          </div>
        </div>
      </div>

      {/* Phần 1: KPI Stats Overview */}
      <OovKpiCards metrics={INITIAL_OOV_METRICS} />

      {/* Khung báo hiệu các phần tiếp theo sẽ làm */}
      <div className="p-6 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700/80 bg-slate-50/50 dark:bg-[#0e161e]/40 text-center space-y-3">
        <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7da78c]">
          <ListChecks className="w-5 h-5" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
            [Phần 0 &amp; Phần 1 Đã Hoàn Thành]
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
            Khung phân hệ Curator, Header và các thẻ KPI đã sẵn sàng. Bạn có thể kiểm tra trực tiếp và phản hồi để tôi tiếp tục triển khai <strong>Phần 2 (Bộ lọc, Tìm kiếm &amp; Thao tác hàng loạt)</strong> và <strong>Phần 3 (Bảng danh sách hàng đợi)</strong>.
          </p>
        </div>
      </div>
    </div>
  );
}
