"use client";

import React, { useState, useEffect } from "react";
import { JLPTLevel } from "@/types/profile";
import { CheckCircle2, TrendingUp, Sparkles, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface LevelMilestone {
  level: JLPTLevel;
  label: string;
  subLabel: string;
  heightPercent: number; // For the ascending bar chart step (e.g., 28% -> 100%)
  kanjiCount: number;
  vocabCount: number;
  requiredHours: number;
  status: "completed" | "current" | "upcoming";
  completionPercent: number;
}

interface TargetLevelBarChartProps {
  currentLevel?: JLPTLevel;
  onSelectCurrentLevel?: (level: JLPTLevel) => void;
  currentTargetLevel?: JLPTLevel;
  onSelectTargetLevel?: (level: JLPTLevel) => void;
  isEditing?: boolean;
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

const DEFAULT_MILESTONES: LevelMilestone[] = [
  {
    level: "N5",
    label: "Sơ cấp 1",
    subLabel: "Nhập môn Hiragana/Katakana & giao tiếp cơ bản",
    heightPercent: 24,
    kanjiCount: 103,
    vocabCount: 800,
    requiredHours: 150,
    status: "completed",
    completionPercent: 100,
  },
  {
    level: "N4",
    label: "Sơ cấp 2",
    subLabel: "Hội thoại hàng ngày & cấu trúc ngữ pháp thông dụng",
    heightPercent: 38,
    kanjiCount: 284,
    vocabCount: 1500,
    requiredHours: 300,
    status: "completed",
    completionPercent: 100,
  },
  {
    level: "N3",
    label: "Trung cấp 1",
    subLabel: "Hiểu tin tức, video ngắn & đàm thoại tự nhiên",
    heightPercent: 54,
    kanjiCount: 650,
    vocabCount: 3750,
    requiredHours: 450,
    status: "completed",
    completionPercent: 82,
  },
  {
    level: "N2",
    label: "Trung cấp 2",
    subLabel: "Xem anime, thời sự không phụ đề & làm việc tại Nhật",
    heightPercent: 72,
    kanjiCount: 1000,
    vocabCount: 6000,
    requiredHours: 600,
    status: "current",
    completionPercent: 54,
  },
  {
    level: "N1",
    label: "Cao cấp",
    subLabel: "Thông thạo toàn diện như người bản xứ & đọc báo chuyên ngành",
    heightPercent: 100,
    kanjiCount: 2000,
    vocabCount: 10000,
    requiredHours: 900,
    status: "upcoming",
    completionPercent: 15,
  },
];

export const TargetLevelBarChart: React.FC<TargetLevelBarChartProps> = ({
  currentLevel = "N2",
  currentTargetLevel,
  onSelectCurrentLevel,
  onSelectTargetLevel,
  isEditing = false,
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

  // Mark status dynamically based on activeCurrentLevel
  const milestones = DEFAULT_MILESTONES.map((item) => {
    let status: LevelMilestone["status"] = "upcoming";
    const levelOrder: JLPTLevel[] = ["N5", "N4", "N3", "N2", "N1"];
    const currentIdx = levelOrder.indexOf(activeCurrentLevel);
    const itemIdx = levelOrder.indexOf(item.level);

    if (item.level === activeCurrentLevel) {
      status = "current";
    } else if (itemIdx < currentIdx) {
      status = "completed";
    } else {
      status = "upcoming";
    }

    return {
      ...item,
      status,
    };
  });

  const selectedData =
    milestones.find((m) => m.level === (activeHoverLevel || activeCurrentLevel)) ||
    milestones.find((m) => m.level === activeCurrentLevel)!;

  const currentLevelConfig = LEVEL_COLORS[activeCurrentLevel];
  const selectedLevelConfig = LEVEL_COLORS[selectedData.level];

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-slate-300 dark:border-slate-800 p-6 md:p-7 shadow-sm transition-all hover:shadow-md">
      {/* 1. Header Section of Bar Chart: Current Level (N5 -> N1) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5 flex-wrap">
            <div
              className="w-8 h-8 rounded-xl flex items-center justify-center font-bold shadow-sm"
              style={{
                backgroundColor: currentLevelConfig.lightHex,
                color: currentLevelConfig.darkHex,
              }}
            >
              <TrendingUp className="w-4 h-4" />
            </div>
            <h3 className="text-base md:text-lg font-black tracking-tight text-slate-900 dark:text-white uppercase">
              Trình độ hiện tại (N5 → N1)
            </h3>
            <span
              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold border"
              style={{
                backgroundColor: currentLevelConfig.lightHex,
                borderColor: currentLevelConfig.hex,
                color: currentLevelConfig.darkHex,
              }}
            >
              <Sparkles className="w-3 h-3" /> Hiện tại: {activeCurrentLevel}
            </span>
            {isEditing && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                Chế độ chỉnh sửa: Bấm chọn cột để đổi cấp độ
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 pl-10.5">
            {isEditing
              ? "Bấm vào bất kỳ cột nào trên biểu đồ để thay đổi trình độ JLPT hiện tại của bạn"
              : "Đánh giá trình độ tiếng Nhật JLPT hiện tại theo bảng màu chuẩn cấp độ"}
          </p>
        </div>

        {/* Quick Legend: Chuẩn màu N5 -> N1 theo bảng CEFR */}
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 text-xs font-bold self-start sm:self-auto">
          {(["N5", "N4", "N3", "N2", "N1"] as JLPTLevel[]).map((lvl) => {
            const cfg = LEVEL_COLORS[lvl];
            const isCurr = lvl === activeCurrentLevel;
            return (
              <div
                key={lvl}
                className={cn(
                  "flex items-center gap-1.5 px-2 py-0.5 rounded-md transition-all cursor-pointer",
                  isCurr ? "bg-slate-100 dark:bg-slate-800 shadow-2xs" : ""
                )}
                onClick={() => handleSelectLevel(lvl)}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0 shadow-2xs"
                  style={{ backgroundColor: cfg.hex }}
                />
                <span
                  className="text-[11px] font-extrabold"
                  style={{ color: cfg.darkHex }}
                >
                  {lvl}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. Main Bar Chart Area (Ascending Bars N5 -> N1) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
        {/* The 5 Ascending Bars Layout */}
        <div className="lg:col-span-8 flex flex-col justify-end pt-8 pb-2">
          {/* Chart Canvas & Axes Area */}
          <div className="relative pt-12 pb-0">
            {/* Background Grid Lines aligned with bar canvas */}
            <div className="absolute inset-x-3 md:inset-x-6 top-12 bottom-0 flex flex-col justify-between pointer-events-none opacity-20 dark:opacity-10 pb-0">
              <div className="border-b border-dashed border-slate-400 w-full flex justify-end text-[10px] text-slate-400 font-mono pr-1">
                100% (N1)
              </div>
              <div className="border-b border-dashed border-slate-400 w-full flex justify-end text-[10px] text-slate-400 font-mono pr-1">
                75% (N2)
              </div>
              <div className="border-b border-dashed border-slate-400 w-full flex justify-end text-[10px] text-slate-400 font-mono pr-1">
                50% (N3)
              </div>
              <div className="border-b border-dashed border-slate-400 w-full flex justify-end text-[10px] text-slate-400 font-mono pr-1">
                25% (N4)
              </div>
            </div>

            {/* Bars Canvas: sitting directly on the horizontal axis line */}
            <div className="relative h-56 md:h-64 w-full flex items-end justify-between gap-3 md:gap-5 px-3 md:px-6 border-b-2 border-slate-300 dark:border-slate-700">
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
                    {/* The Physical Bar: Tô trọn vẹn màu theo trình độ (Hồng, Vàng, Xanh lá, Xanh dương, Tím) */}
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
                        "w-full max-w-[56px] rounded-t-xl relative flex flex-col justify-end",
                        isHovered && "ring-4 scale-102 -translate-y-1",
                        isCurrent && "border-2",
                        isCompleted && "border shadow-sm",
                        !isCompleted && !isCurrent && "border-2 border-dashed"
                      )}
                    >
                      {/* Floating Badge & Percentage Tag: anchored right above the bar */}
                      <div className="absolute bottom-[calc(100%+6px)] inset-x-0 flex flex-col items-center pointer-events-none">
                        {isCurrent && (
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
                        )}

                        <span
                          className={cn(
                            "text-[10px] md:text-xs font-bold whitespace-nowrap transition-all",
                            isCurrent ? "font-black scale-110" : ""
                          )}
                          style={{
                            color:
                              isCurrent || isCompleted
                                ? levelCfg.darkHex
                                : levelCfg.hex,
                          }}
                        >
                          {m.completionPercent}%
                        </span>
                      </div>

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
            <div className="w-full flex items-start justify-between gap-3 md:gap-5 px-3 md:px-6 pt-3">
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

        {/* 3. Detail Milestone Card (Right side of bar chart) */}
        <div className="lg:col-span-4 bg-slate-50 dark:bg-slate-800/60 rounded-2xl p-5 border border-slate-200 dark:border-slate-700 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-700">
            <div className="flex items-center gap-2">
              <span
                className="px-2.5 py-1 rounded-lg font-black text-sm shadow-2xs"
                style={{
                  backgroundColor: selectedLevelConfig.hex,
                  color: selectedData.level === "N4" ? "#1e293b" : "#ffffff",
                }}
              >
                {selectedData.level}
              </span>
              <div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white leading-tight">
                  {selectedData.label}
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {selectedData.level === activeCurrentLevel
                    ? "Trình độ hiện tại"
                    : "Cấp độ lộ trình"}
                </p>
              </div>
            </div>

            {selectedData.level === activeCurrentLevel && (
              <span
                className="text-[10px] font-bold px-2 py-0.5 rounded-full border"
                style={{
                  backgroundColor: selectedLevelConfig.lightHex,
                  borderColor: selectedLevelConfig.hex,
                  color: selectedLevelConfig.darkHex,
                }}
              >
                Đang ở cấp độ này
              </span>
            )}
          </div>

          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed italic">
            &ldquo;{selectedData.subLabel}&rdquo;
          </p>

          {/* Quick Metrics */}
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <div className="bg-white dark:bg-slate-900/90 rounded-xl p-2.5 border border-slate-200/80 dark:border-slate-700/60">
              <span className="text-[10px] text-slate-400 block font-medium">
                Hán tự (Kanji)
              </span>
              <span className="text-sm font-black text-slate-800 dark:text-white">
                ~{selectedData.kanjiCount.toLocaleString()} chữ
              </span>
            </div>

            <div className="bg-white dark:bg-slate-900/90 rounded-xl p-2.5 border border-slate-200/80 dark:border-slate-700/60">
              <span className="text-[10px] text-slate-400 block font-medium">
                Từ vựng
              </span>
              <span className="text-sm font-black text-slate-800 dark:text-white">
                ~{selectedData.vocabCount.toLocaleString()} từ
              </span>
            </div>

            <div className="bg-white dark:bg-slate-900/90 rounded-xl p-2.5 border border-slate-200/80 dark:border-slate-700/60">
              <span className="text-[10px] text-slate-400 block font-medium">
                Thời gian khuyến nghị
              </span>
              <span className="text-sm font-black text-slate-800 dark:text-white">
                ~{selectedData.requiredHours} giờ
              </span>
            </div>

            <div className="bg-white dark:bg-slate-900/90 rounded-xl p-2.5 border border-slate-200/80 dark:border-slate-700/60">
              <span className="text-[10px] text-slate-400 block font-medium">
                Tiến độ hiện tại
              </span>
              <span
                className="text-sm font-black"
                style={{ color: selectedLevelConfig.darkHex }}
              >
                {selectedData.completionPercent}%
              </span>
            </div>
          </div>

          {/* Action indicator - only active when isEditing */}
          {isEditing && selectedData.level !== activeCurrentLevel && (
            <button
              type="button"
              onClick={() => handleSelectLevel(selectedData.level)}
              className="w-full mt-2 py-2 px-3 rounded-xl border-2 text-xs font-black transition-all flex items-center justify-center gap-1.5 shadow-sm hover:shadow active:scale-98 cursor-pointer"
              style={{
                borderColor: selectedLevelConfig.hex,
                backgroundColor: selectedLevelConfig.lightHex,
              }}
            >
              <Sparkles
                className="w-3.5 h-3.5"
                style={{ color: selectedLevelConfig.darkHex }}
              />
              <span style={{ color: selectedLevelConfig.darkHex }}>
                Đặt {selectedData.level} làm trình độ hiện tại
              </span>
              <ChevronRight
                className="w-3 h-3 ml-auto opacity-70"
                style={{ color: selectedLevelConfig.darkHex }}
              />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

