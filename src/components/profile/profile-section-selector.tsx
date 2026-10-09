"use client";

import React from "react";
import {
  Layers,
  TrendingUp,
  Clock,
  Sparkles,
  PlayCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type ProfileSectionId = "all" | "level" | "daily" | "interests" | "videos";

interface ProfileSectionSelectorProps {
  activeSection: ProfileSectionId;
  onSectionChange: (section: ProfileSectionId) => void;
  isEditing?: boolean;
}

interface SectionTab {
  id: ProfileSectionId;
  label: string;
  subLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  accentColor: string;
  badge?: string;
}

const SECTIONS: SectionTab[] = [
  {
    id: "level",
    label: "Trình độ JLPT (N5 → N1)",
    subLabel: "Biểu đồ cấp độ",
    icon: TrendingUp,
    accentColor: "sky",
    badge: "N2",
  },
  {
    id: "daily",
    label: "Phiên học hôm nay (Daily Session)",
    subLabel: "60 phút • 3 phiên",
    icon: Clock,
    accentColor: "emerald",
    badge: "Mới",
  },
  {
    id: "interests",
    label: "Sở thích nội dung",
    subLabel: "#1, #2, #3 Thể loại",
    icon: Sparkles,
    accentColor: "amber",
  },
  {
    id: "videos",
    label: "Lịch sử video",
    subLabel: "Đã xem gần đây",
    icon: PlayCircle,
    accentColor: "indigo",
  },
  {
    id: "all",
    label: "Tất cả thông tin",
    subLabel: "Xem trọn bộ hồ sơ",
    icon: Layers,
    accentColor: "slate",
  },
];

export const ProfileSectionSelector: React.FC<ProfileSectionSelectorProps> = ({
  activeSection,
  onSectionChange,
  isEditing = false,
}) => {
  return (
    <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-2xl border-2 border-slate-200 dark:border-slate-800 p-2 shadow-xs transition-all">
      <div className="flex items-center justify-between px-2 pt-1 pb-2">
        <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-[#5B8267] animate-pulse" />
          <span>
            {isEditing
              ? "Chế độ chỉnh sửa: Bấm chọn mục thông tin để xem hoặc sửa"
              : "Chọn thông tin bạn muốn xem:"}
          </span>
        </span>
        <span className="text-[11px] text-slate-400 dark:text-slate-500 font-medium hidden sm:inline">
          Bấm vào tên để xem riêng từng mục
        </span>
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
        {SECTIONS.map((sec) => {
          const isActive = activeSection === sec.id;
          const Icon = sec.icon;

          return (
            <button
              key={sec.id}
              type="button"
              onClick={() => onSectionChange(sec.id)}
              className={cn(
                "group relative shrink-0 flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer border select-none",
                isActive
                  ? "bg-[#5B8267] text-white border-[#5B8267] shadow-sm shadow-[#5B8267]/30 scale-[1.02]"
                  : "bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-750 hover:bg-slate-100 dark:hover:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
              )}
            >
              <Icon
                className={cn(
                  "w-4 h-4 transition-transform group-hover:scale-110",
                  isActive ? "text-white" : "text-slate-500 dark:text-slate-400"
                )}
              />
              <div className="text-left">
                <span className="block leading-tight">{sec.label}</span>
              </div>

              {sec.badge && (
                <span
                  className={cn(
                    "text-[10px] font-extrabold px-1.5 py-0.5 rounded-md leading-none ml-0.5 transition-colors",
                    isActive
                      ? "bg-white/20 text-white"
                      : "bg-[#E8A33D]/15 text-[#9A5C05] dark:text-[#E8A33D]"
                  )}
                >
                  {sec.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
