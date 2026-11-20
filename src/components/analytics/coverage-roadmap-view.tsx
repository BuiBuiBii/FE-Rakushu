"use client";

import React, { useMemo } from "react";
import {
  SrsCoverageStatisticsDto,
  CoverageMatrixCellDto,
} from "@/types/srs-api";
import {
  CheckCircle2,
  Lock,
  Flame,
  ArrowRight,
  Filter,
  Sparkles,
  Compass,
  Trophy,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface CoverageRoadmapViewProps {
  coverageData: SrsCoverageStatisticsDto | null;
  selectedLevel: string;
  selectedType: string;
  onSelectLevelHeader: (level: string) => void;
  onSelectTypeHeader: (type: string) => void;
  onSelectCell: (level: string, type: string) => void;
  onResetFilter?: () => void;
}

const ROADMAP_STEPS: Array<{
  level: "N5" | "N4" | "N3" | "N2" | "N1";
  label: string;
  desc: string;
  recommendedThreshold: number;
}> = [
  {
    level: "N5",
    label: "N5 Nhập môn",
    desc: "Nền tảng từ vựng và ngữ pháp cơ bản",
    recommendedThreshold: 80,
  },
  {
    level: "N4",
    label: "N4 Sơ cấp",
    desc: "Hội thoại sinh hoạt thực tế hàng ngày",
    recommendedThreshold: 80,
  },
  {
    level: "N3",
    label: "N3 Trung cấp",
    desc: "Giao tiếp công việc & tình huống xã hội",
    recommendedThreshold: 80,
  },
  {
    level: "N2",
    label: "N2 Trung cao",
    desc: "Tin tức thương mại & văn bản chuyên nghiệp",
    recommendedThreshold: 80,
  },
  {
    level: "N1",
    label: "N1 Cao cấp",
    desc: "Văn bản hàn lâm, trừu tượng và chuyên sâu",
    recommendedThreshold: 80,
  },
];

export function CoverageRoadmapView({
  coverageData,
  selectedLevel,
  selectedType,
  onSelectLevelHeader,
  onSelectTypeHeader,
  onSelectCell,
  onResetFilter,
}: CoverageRoadmapViewProps) {
  // Thống kê từng cấp độ
  const roadmapStats = useMemo(() => {
    return ROADMAP_STEPS.map((step) => {
      const fromApi = coverageData?.byLevel?.find((l) => l.level === step.level);
      const cells = coverageData?.matrix?.filter((c) => c.jlptLevel === step.level) || [];
      const totalSaved = fromApi?.totalSaved ?? cells.reduce((sum, c) => sum + c.totalSaved, 0);
      const masteredCount = fromApi?.masteredCount ?? cells.reduce((sum, c) => sum + c.masteredCount, 0);
      const masteryRate = totalSaved > 0 ? Math.round((masteredCount / totalSaved) * 100) : 0;

      let status: "conquered" | "in_progress" | "locked" = "locked";
      if (totalSaved > 0 && masteryRate >= step.recommendedThreshold) {
        status = "conquered";
      } else if (totalSaved > 0) {
        status = "in_progress";
      }

      return {
        ...step,
        totalSaved,
        masteredCount,
        masteryRate,
        status,
        cells,
      };
    });
  }, [coverageData]);

  // Cấp độ gợi ý cần tập trung học tiếp theo
  const currentFocusStep = useMemo(() => {
    return (
      roadmapStats.find((s) => s.status === "in_progress") ||
      roadmapStats.find((s) => s.status === "locked") ||
      roadmapStats[0]
    );
  }, [roadmapStats]);

  const hasFilter = selectedLevel !== "ALL" || selectedType !== "ALL";

  return (
    <div className="space-y-4">
      {/* Thanh lọc */}
      {hasFilter && (
        <div className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-[#5B8267]/10 dark:bg-[#5B8267]/20 border border-[#5B8267]/30 text-xs">
          <div className="flex items-center gap-2 text-[#2D3436] dark:text-slate-200">
            <Filter className="w-3.5 h-3.5 text-[#5B8267]" />
            <span>
              Đang lọc danh sách: Cấp độ{" "}
              <strong className="text-[#5B8267] dark:text-emerald-400">
                {selectedLevel === "ALL" ? "Tất cả" : selectedLevel}
              </strong>
              {selectedType !== "ALL" && (
                <>
                  {" "}
                  • Phân loại:{" "}
                  <strong className="text-[#5B8267] dark:text-emerald-400">{selectedType}</strong>
                </>
              )}
            </span>
          </div>
          {onResetFilter && (
            <button
              type="button"
              onClick={onResetFilter}
              className="text-[11px] font-bold text-[#5B8267] dark:text-emerald-400 hover:underline cursor-pointer"
            >
              Xóa bộ lọc
            </button>
          )}
        </div>
      )}

      {/* Khung Roadmap Dòng Chảy */}
      <div className="rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs space-y-6">
        {/* Tiêu đề Roadmap */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Compass className="w-4 h-4 text-[#5B8267]" />
              <span>Lộ trình chinh phục 5 cấp độ JLPT</span>
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Học cuốn chiếu vững chắc từ N5 đến N1 qua hệ thống lặp lại ngắt quãng SM-2
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs font-semibold">
            <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-md border border-emerald-200 dark:border-emerald-800">
              <CheckCircle2 className="w-3 h-3" /> Đã chinh phục
            </span>
            <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded-md border border-amber-200 dark:border-amber-800">
              <Flame className="w-3 h-3" /> Đang học
            </span>
            <span className="inline-flex items-center gap-1 text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md">
              <Lock className="w-3 h-3" /> Chưa mở
            </span>
          </div>
        </div>

        {/* Dòng chảy Timeline 5 Mốc (Desktop: Ngang, Mobile: Dọc) */}
        <div className="relative">
          {/* Đường nối ngang (chỉ hiển thị trên lg+) */}
          <div className="hidden lg:block absolute top-7 left-12 right-12 h-1 bg-slate-200 dark:bg-slate-800 z-0">
            <div
              className="h-full bg-[#5B8267] transition-all duration-700"
              style={{
                width: `${
                  (roadmapStats.filter((s) => s.status === "conquered").length /
                    (ROADMAP_STEPS.length - 1)) *
                  100
                }%`,
              }}
            />
          </div>

          {/* 5 Cột Mốc Roadmap */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 relative z-10">
            {roadmapStats.map((step, idx) => {
              const isSelected = selectedLevel === step.level;

              return (
                <div
                  key={step.level}
                  onClick={() => onSelectLevelHeader(step.level)}
                  className={cn(
                    "rounded-2xl p-4 border transition-all duration-200 cursor-pointer flex flex-col justify-between",
                    isSelected
                      ? "bg-slate-50/90 dark:bg-slate-800/80 border-[#5B8267] ring-2 ring-[#5B8267]/20 shadow-md"
                      : "bg-white dark:bg-[#151f2b] border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 shadow-xs"
                  )}
                >
                  <div>
                    {/* Nút tròn mốc (Milestone Node Circle) */}
                    <div className="flex items-center justify-between pb-3">
                      <div
                        className={cn(
                          "w-12 h-12 rounded-2xl flex items-center justify-center font-black text-sm transition-all",
                          step.status === "conquered"
                            ? "bg-[#5B8267] text-white shadow-md shadow-[#5B8267]/30 ring-4 ring-[#5B8267]/20"
                            : step.status === "in_progress"
                            ? "bg-amber-500 text-white shadow-md shadow-amber-500/30 ring-4 ring-amber-500/20 animate-pulse"
                            : "bg-slate-100 dark:bg-slate-800 text-slate-400"
                        )}
                      >
                        {step.status === "conquered" ? (
                          <CheckCircle2 className="w-6 h-6" />
                        ) : step.status === "in_progress" ? (
                          <Flame className="w-6 h-6" />
                        ) : (
                          <Lock className="w-5 h-5" />
                        )}
                      </div>

                      {/* Huy hiệu trạng thái */}
                      <span
                        className={cn(
                          "px-2 py-0.5 rounded-full text-[10px] font-bold border",
                          step.status === "conquered"
                            ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30"
                            : step.status === "in_progress"
                            ? "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30"
                            : "bg-slate-100 dark:bg-slate-800 text-slate-400 border-slate-200 dark:border-slate-700"
                        )}
                      >
                        {step.status === "conquered"
                          ? "Hoàn thành"
                          : step.status === "in_progress"
                          ? "Đang học"
                          : "Chưa mở"}
                      </span>
                    </div>

                    {/* Thông tin mốc */}
                    <div className="space-y-1">
                      <div className="flex items-baseline gap-2">
                        <span className="text-base font-black text-slate-900 dark:text-white">
                          {step.level}
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold truncate">
                          {step.label.replace(step.level, "").trim()}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">
                        {step.desc}
                      </p>
                    </div>

                    {/* Chỉ số tiến độ */}
                    <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                      <div className="flex items-baseline justify-between text-xs font-bold">
                        <span className="text-[#2D3436] dark:text-white tabular-nums">
                          {step.masteryRate}%
                        </span>
                        <span className="text-slate-400 tabular-nums font-normal text-[11px]">
                          {step.masteredCount}/{step.totalSaved} từ
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 mt-1.5 overflow-hidden">
                        <div
                          className={cn(
                            "h-full rounded-full transition-all duration-500",
                            step.status === "conquered"
                              ? "bg-[#5B8267]"
                              : step.status === "in_progress"
                              ? "bg-amber-500"
                              : "bg-slate-300 dark:bg-slate-700"
                          )}
                          style={{ width: `${Math.min(100, step.masteryRate)}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Nút hành động */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectLevelHeader(step.level);
                    }}
                    className={cn(
                      "mt-4 w-full py-1.5 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer",
                      isSelected
                        ? "bg-[#5B8267] text-white"
                        : "bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
                    )}
                  >
                    <span>{isSelected ? "Đang chọn" : `Xem từ ${step.level}`}</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Khung gợi ý trọng tâm tiếp theo */}
        <div className="rounded-xl bg-gradient-to-r from-[#5B8267]/10 via-[#5B8267]/5 to-transparent border border-[#5B8267]/20 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#5B8267] text-white flex items-center justify-center shrink-0 shadow-sm">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-white">
                Trọng tâm ôn tập kế tiếp: Cấp độ{" "}
                <span className="text-[#5B8267] dark:text-emerald-400 font-black">
                  {currentFocusStep.level} ({currentFocusStep.label})
                </span>
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Bạn đã đạt {currentFocusStep.masteryRate}% độ thuộc. Hãy tiếp tục ôn luyện để nâng tỷ
                lệ thành thạo lên ≥ 80% và chinh phục mốc này!
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onSelectLevelHeader(currentFocusStep.level)}
            className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-[#5B8267] text-white hover:bg-[#4a6b54] transition-all cursor-pointer shadow-xs shrink-0 self-start sm:self-auto"
          >
            Lọc từ {currentFocusStep.level} ngay
          </button>
        </div>
      </div>
    </div>
  );
}
