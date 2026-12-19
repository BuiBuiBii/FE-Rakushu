"use client";

import React, { useState, useEffect } from "react";
import { JLPTLevel } from "@/types/profile";
import {
  CheckCircle2,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface LevelMilestone {
  level: JLPTLevel;
  label: string;
  subLabel: string;
  heightPercent: number; // For the ascending bar chart step (e.g., 28% -> 100%)
  shadowingCount: number;
  vocabCount: number;
  requiredHours: number;
  status: "completed" | "current" | "upcoming";
  completionPercent: number;
}

interface TargetLevelBarChartProps {
  currentLevel?: JLPTLevel;
  totalImmersionHours?: number;
  totalVocabLearned?: number;
  totalShadowingCount?: number;
  onSelectCurrentLevel?: (level: JLPTLevel) => void;
  currentTargetLevel?: JLPTLevel;
  onSelectTargetLevel?: (level: JLPTLevel) => void;
  isEditing?: boolean;
  isLoading?: boolean;
}

export interface LevelColorConfig {
  hex: string;
  lightHex: string;
  darkHex: string;
  labelColor: string;
  name: string;
}

// Bảng màu chuẩn theo từng trình độ JLPT N5 -> N1 (tham chiếu từ bảng JLPT-CEFR chuẩn)
// N5: Hồng (A1) | N4: Vàng (A2) | N3: Xanh lá (B1) | N2: Xanh dương (B2) | N1: Tím (C1)
export const LEVEL_COLORS: Record<JLPTLevel, LevelColorConfig> = {
  N5: {
    hex: "#FB7185", // Pink / Rose (A1)
    lightHex: "rgba(251, 113, 133, 0.22)",
    darkHex: "#E11D48",
    labelColor: "#BE123C",
    name: "Hồng",
  },
  N4: {
    hex: "#FBBF24", // Yellow / Amber (A2)
    lightHex: "rgba(251, 191, 36, 0.22)",
    darkHex: "#D97706",
    labelColor: "#B45309",
    name: "Vàng",
  },
  N3: {
    hex: "#4ADE80", // Green (B1)
    lightHex: "rgba(74, 222, 128, 0.22)",
    darkHex: "#16A34A",
    labelColor: "#15803D",
    name: "Xanh lá",
  },
  N2: {
    hex: "#60A5FA", // Blue (B2)
    lightHex: "rgba(96, 165, 250, 0.22)",
    darkHex: "#2563EB",
    labelColor: "#1D4ED8",
    name: "Xanh dương",
  },
  N1: {
    hex: "#C084FC", // Purple (C1)
    lightHex: "rgba(192, 132, 252, 0.22)",
    darkHex: "#9333EA",
    labelColor: "#7E22CE",
    name: "Tím",
  },
};

const BASE_MILESTONES = [
  {
    level: "N5" as JLPTLevel,
    label: "Sơ cấp 1",
    subLabel: "Nhập môn Hiragana/Katakana & giao tiếp cơ bản",
    heightPercent: 24,
    shadowingCount: 15,
    vocabCount: 800,
    requiredHours: 150,
  },
  {
    level: "N4" as JLPTLevel,
    label: "Sơ cấp 2",
    subLabel: "Hội thoại hàng ngày & cấu trúc ngữ pháp thông dụng",
    heightPercent: 38,
    shadowingCount: 30,
    vocabCount: 1500,
    requiredHours: 300,
  },
  {
    level: "N3" as JLPTLevel,
    label: "Trung cấp 1",
    subLabel: "Hiểu tin tức, video ngắn & đàm thoại tự nhiên",
    heightPercent: 54,
    shadowingCount: 50,
    vocabCount: 3750,
    requiredHours: 450,
  },
  {
    level: "N2" as JLPTLevel,
    label: "Trung cấp 2",
    subLabel: "Xem anime, thời sự không phụ đề & làm việc tại Nhật",
    heightPercent: 72,
    shadowingCount: 80,
    vocabCount: 6000,
    requiredHours: 600,
  },
  {
    level: "N1" as JLPTLevel,
    label: "Cao cấp",
    subLabel: "Thông thạo toàn diện như người bản xứ & đọc báo chuyên ngành",
    heightPercent: 100,
    shadowingCount: 120,
    vocabCount: 10000,
    requiredHours: 900,
  },
];

export const TargetLevelBarChartSkeleton: React.FC = () => {
  return (
    <div className="h-full flex flex-col justify-between bg-white dark:bg-[#151f28] rounded-3xl border-2 border-slate-300 dark:border-slate-800 p-5 md:p-6 shadow-sm space-y-4 animate-pulse">
      {/* 1. Header Section Skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="h-6 w-28 bg-slate-200 dark:bg-slate-700 rounded-lg" />
          <div className="h-6 w-24 rounded-full bg-slate-200 dark:bg-slate-700" />
        </div>
      </div>

      {/* 2. Main Bar Chart Area Skeleton */}
      <div className="pt-1">
        {/* Bars */}
        <div className="w-full flex flex-col justify-end pt-4 pb-1">
          <div className="h-48 md:h-52 w-full flex items-end justify-between gap-3 md:gap-4 px-2 md:px-4 border-b-2 border-slate-300 dark:border-slate-700">
            {[28, 46, 64, 82, 100].map((h, i) => (
              <div key={i} className="flex-1 flex flex-col items-center justify-end h-full">
                <div
                  style={{ height: `${h}%` }}
                  className="w-full max-w-[60px] rounded-t-xl bg-slate-200 dark:bg-slate-700 mx-auto"
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export const TargetLevelBarChart: React.FC<TargetLevelBarChartProps> = ({
  currentLevel = "N2",
  totalImmersionHours = 348,
  totalVocabLearned = 3420,
  currentTargetLevel,
  onSelectCurrentLevel,
  onSelectTargetLevel,
  isEditing = false,
  isLoading = false,
}) => {
  const activeCurrentLevel = currentLevel || currentTargetLevel || "N2";
  const [activeHoverLevel, setActiveHoverLevel] = useState<JLPTLevel | null>(
    activeCurrentLevel
  );
  const [isChartLoaded, setIsChartLoaded] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsChartLoaded(true);
    }, 100);
    return () => clearTimeout(timer);
  }, []);

  if (isLoading) {
    return <TargetLevelBarChartSkeleton />;
  }

  const handleSelectLevel = (lvl: JLPTLevel) => {
    setActiveHoverLevel(lvl);
    if (isEditing) {
      if (onSelectCurrentLevel) {
        onSelectCurrentLevel(lvl);
      } else if (onSelectTargetLevel) {
        onSelectTargetLevel(lvl);
      }
    }
  };

  // Tính toán chính xác % tiến độ dựa trên số giờ học và số từ vựng tích lũy
  const milestones: LevelMilestone[] = BASE_MILESTONES.map((item) => {
    const levelOrder: JLPTLevel[] = ["N5", "N4", "N3", "N2", "N1"];
    const currentIdx = levelOrder.indexOf(activeCurrentLevel);
    const itemIdx = levelOrder.indexOf(item.level);

    let status: LevelMilestone["status"] = "upcoming";
    let completionPercent = 0;

    // Tỷ lệ hoàn thành giờ học & từ vựng theo mục tiêu của cấp độ này
    const hoursRatio = Math.min(1, totalImmersionHours / item.requiredHours);
    const vocabRatio = Math.min(1, totalVocabLearned / item.vocabCount);
    // Tính trung bình trọng số: 50% số giờ học + 50% số từ vựng đã nắm vững
    const calculatedPercent = Math.round((hoursRatio * 0.5 + vocabRatio * 0.5) * 100);

    if (itemIdx < currentIdx) {
      status = "completed";
      completionPercent = 100;
    } else if (item.level === activeCurrentLevel) {
      status = "current";
      // Trình độ hiện tại: hiển thị % chính xác theo tích lũy thực tế
      completionPercent = Math.min(99, Math.max(1, calculatedPercent));
    } else {
      status = "upcoming";
      completionPercent = Math.min(100, calculatedPercent);
    }

    return {
      ...item,
      status,
      completionPercent,
    };
  });

  const currentLevelConfig = LEVEL_COLORS[activeCurrentLevel];

  return (
    <div className="h-full flex flex-col justify-between bg-white dark:bg-[#151f28] rounded-3xl border-2 border-slate-300 dark:border-slate-800 p-5 md:p-6 shadow-sm transition-all hover:shadow-md space-y-4">
      {/* 1. Header Section: Tiêu đề + Trình độ hiện tại */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2.5 flex-wrap">
          <h3 className="text-base md:text-lg font-black tracking-tight text-slate-900 dark:text-white uppercase">
            Cấp độ JLPT
          </h3>
          <span
            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold border"
            style={{
              backgroundColor: currentLevelConfig.lightHex,
              borderColor: currentLevelConfig.hex,
              color: currentLevelConfig.darkHex,
            }}
          >
            Hiện tại: {activeCurrentLevel}
          </span>
          {isEditing && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
              Chế độ chỉnh sửa: Bấm chọn cột để đổi cấp độ
            </span>
          )}
        </div>
      </div>

      {/* 2. Main Bar Chart Area (Ascending Bars N5 -> N1) */}
      <div className="flex-1 flex flex-col justify-end">
        {/* The 5 Ascending Bars Layout */}
        <div className="w-full flex flex-col justify-end pt-2 pb-1">
          {/* Chart Canvas & Axes Area */}
          <div className="relative pt-8 pb-0">
            {/* Background Grid Lines aligned with bar canvas */}
            <div className="absolute inset-x-2 md:inset-x-4 top-8 bottom-0 flex flex-col justify-between pointer-events-none opacity-20 dark:opacity-10 pb-0">
              <div className="border-b border-dashed border-slate-400 w-full" />
              <div className="border-b border-dashed border-slate-400 w-full" />
              <div className="border-b border-dashed border-slate-400 w-full" />
              <div className="border-b border-dashed border-slate-400 w-full" />
            </div>

            {/* Bars Canvas: sitting directly on the horizontal axis line */}
            <div className="relative h-48 md:h-52 w-full flex items-end justify-between gap-3 md:gap-4 px-2 md:px-4 border-b-2 border-slate-300 dark:border-slate-700">
              {milestones.map((m, index) => {
                const isCurrent = m.level === activeCurrentLevel;
                const isHovered = activeHoverLevel === m.level;
                const isCompleted = m.status === "completed";
                const levelCfg = LEVEL_COLORS[m.level];

                return (
                  <div
                    key={m.level}
                    className="flex-1 flex flex-col items-center justify-end h-full relative group cursor-pointer"
                    onMouseEnter={() => setActiveHoverLevel(m.level)}
                    onClick={() => handleSelectLevel(m.level)}
                  >
                    {/* The Physical Bar */}
                    <div
                      style={{
                        height: isChartLoaded ? `${m.heightPercent}%` : "0%",
                        backgroundColor:
                          isCompleted || isCurrent
                            ? levelCfg.hex
                            : levelCfg.lightHex,
                        borderColor: levelCfg.darkHex,
                        boxShadow: isCurrent
                          ? `0 10px 25px -5px ${levelCfg.hex}70`
                          : undefined,
                        transition:
                          "height 0.9s cubic-bezier(0.16, 1, 0.3, 1), transform 0.25s ease, box-shadow 0.25s ease",
                        transitionDelay: `${index * 110}ms`,
                      }}
                      className={cn(
                        "w-full max-w-[60px] rounded-t-xl relative flex flex-col justify-end",
                        isHovered && "ring-4 scale-102 -translate-y-1",
                        isCurrent && "border-2",
                        isCompleted && "border shadow-sm",
                        !isCompleted && !isCurrent && "border-2 border-dashed"
                      )}
                    >
                      {/* Floating Badge: anchored right above the bar */}
                      {isCurrent && (
                        <div className="absolute bottom-[calc(100%+6px)] inset-x-0 flex flex-col items-center pointer-events-none">
                          <div className="mb-1 flex flex-col items-center animate-bounce duration-1000 z-20">
                            <div
                              className="text-white font-black text-[10px] md:text-xs px-2.5 py-0.5 rounded-full shadow-md whitespace-nowrap flex items-center gap-1 border"
                              style={{
                                backgroundColor: levelCfg.hex,
                                borderColor: levelCfg.darkHex,
                                color: m.level === "N4" ? "#1e293b" : "#ffffff",
                              }}
                            >
                              <Sparkles className="w-3 h-3" />
                              <span>Hiện tại</span>
                            </div>
                            <div
                              className="w-2 h-2 rotate-45 -mt-1"
                              style={{ backgroundColor: levelCfg.hex }}
                            />
                          </div>
                        </div>
                      )}

                      {/* Pattern sọc chéo màu sáng cho cột trình độ hiện tại */}
                      {isCurrent && (
                        <div
                          className="absolute inset-0 w-full h-full rounded-t-[10px] overflow-hidden pointer-events-none"
                          style={{
                            backgroundImage:
                              "repeating-linear-gradient(45deg, rgba(255,255,255,0.28), rgba(255,255,255,0.28) 4px, transparent 4px, transparent 11px)",
                          }}
                        />
                      )}

                      {/* Checkmark hoàn thành cho các cấp độ đã đạt */}
                      {isCompleted && (
                        <div className="absolute top-2 inset-x-0 flex justify-center opacity-90 pointer-events-none">
                          <CheckCircle2
                            className={cn(
                              "w-3.5 h-3.5",
                              m.level === "N4" ? "text-slate-900" : "text-white"
                            )}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* X-Axis Labels row below the chart baseline */}
            <div className="w-full flex items-start justify-between gap-3 md:gap-4 px-2 md:px-4 pt-2.5">
              {milestones.map((m) => {
                const isCurrent = m.level === activeCurrentLevel;
                const isHovered = activeHoverLevel === m.level;
                const levelCfg = LEVEL_COLORS[m.level];

                return (
                  <div
                    key={m.level}
                    className="flex-1 flex flex-col items-center cursor-pointer group"
                    onMouseEnter={() => setActiveHoverLevel(m.level)}
                    onClick={() => handleSelectLevel(m.level)}
                  >
                    <span
                      className={cn(
                        "text-xs md:text-sm font-black tracking-wide transition-colors",
                        isCurrent && "underline underline-offset-4 decoration-2"
                      )}
                      style={{
                        color:
                          isCurrent || isHovered
                            ? levelCfg.darkHex
                            : undefined,
                        textDecorationColor: isCurrent
                          ? levelCfg.darkHex
                          : undefined,
                      }}
                    >
                      {m.level}
                    </span>
                    <span className="text-[9px] text-slate-400 hidden sm:block">
                      {m.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
