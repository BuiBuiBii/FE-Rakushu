"use client";

import React from "react";
import { Layers, Loader2, CheckCircle2, XCircle } from "lucide-react";
import { VideoManagementStatsData, VideoProcessingStatus } from "@/types/video-management";

interface VideoManagementStatsProps {
  stats: VideoManagementStatsData;
  activeStatus: "all" | VideoProcessingStatus;
  onStatusSelect: (status: "all" | VideoProcessingStatus) => void;
}

export function VideoManagementStats({
  stats,
  activeStatus,
  onStatusSelect,
}: VideoManagementStatsProps) {
  const cards = [
    {
      id: "all" as const,
      label: "Tất cả video đã nhập",
      displayValue: `${stats.total}`,
      unit: "video",
      subtext: "Kho bài học cá nhân",
      icon: Layers,
      colorTheme: "default",
      activeRing: "border-[#5B8267] ring-2 ring-[#5B8267]/20 bg-emerald-50/40 dark:bg-emerald-950/20",
      iconBg: "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200",
    },
    {
      id: "processing" as const,
      label: "Đang tải lên",
      displayValue: `${stats.uploadingPercentage}%`,
      unit: `(${stats.processing} video)`,
      subtext: `${stats.processing}/${stats.total} video đang tải lên`,
      icon: Loader2,
      colorTheme: "blue",
      activeRing: "border-[#2E90D9] ring-2 ring-[#2E90D9]/20 bg-sky-50/50 dark:bg-sky-950/20",
      iconBg: "bg-[#2E90D9]/10 text-[#2E90D9]",
      hasPulse: stats.processing > 0,
      isPercentage: true,
      progressPercent: stats.uploadingPercentage,
    },
    {
      id: "completed" as const,
      label: "Đã hoàn tất",
      displayValue: `${stats.completed}`,
      unit: "video",
      subtext: "Sẵn sàng học Immersion",
      icon: CheckCircle2,
      colorTheme: "green",
      activeRing: "border-[#5B8267] ring-2 ring-[#5B8267]/20 bg-[#5B8267]/5 dark:bg-[#5B8267]/15",
      iconBg: "bg-[#5B8267]/10 text-[#5B8267]",
    },
    {
      id: "canceled" as const,
      label: "Đã hủy / Lỗi",
      displayValue: `${stats.canceled}`,
      unit: "video",
      subtext: "Cần tải lại hoặc xóa",
      icon: XCircle,
      colorTheme: "amber",
      activeRing: "border-[#E8A33D] ring-2 ring-[#E8A33D]/20 bg-amber-50/50 dark:bg-amber-950/20",
      iconBg: "bg-[#E8A33D]/10 text-[#E8A33D]",
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        const isActive = activeStatus === card.id;

        return (
          <button
            key={card.id}
            type="button"
            onClick={() => onStatusSelect(card.id)}
            className={`p-3.5 sm:p-4 rounded-2xl border text-left transition-all duration-200 relative overflow-hidden group active:scale-98 ${
              isActive
                ? `${card.activeRing} shadow-sm`
                : "bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 shadow-2xs"
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400 truncate">
                {card.label}
              </span>
              <div
                className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 ${card.iconBg}`}
              >
                <Icon
                  className={`w-4 h-4 ${card.hasPulse ? "animate-spin" : ""}`}
                />
              </div>
            </div>

            <div className="flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                {card.displayValue}
              </span>
              <span className="text-[11px] font-medium text-slate-400">{card.unit}</span>
            </div>

            {/* Mini progress bar if card represents percentage */}
            {card.isPercentage && (
              <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden mt-1.5 mb-0.5">
                <div
                  className="h-full rounded-full bg-[#2E90D9] transition-all duration-300"
                  style={{ width: `${card.progressPercent || 0}%` }}
                />
              </div>
            )}

            <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 truncate">
              {card.subtext}
            </p>

            {/* Active bottom accent bar */}
            {isActive && (
              <div
                className={`absolute bottom-0 left-0 right-0 h-1 ${
                  card.id === "completed"
                    ? "bg-[#5B8267]"
                    : card.id === "processing"
                    ? "bg-[#2E90D9]"
                    : card.id === "canceled"
                    ? "bg-[#E8A33D]"
                    : "bg-slate-700"
                }`}
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
