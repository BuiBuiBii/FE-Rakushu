"use client";

import React, { useMemo, useState } from "react";
import {
  BarChart3,
  BookOpen,
  Languages,
  FileText,
  Keyboard,
  PenLine,
  Video,
  Headphones,
  Check,
  ChevronRight,
  MousePointerClick,
} from "lucide-react";
import {
  QuestionTypeSummary,
  QuestionTypeWordEvidence,
} from "@/types/quiz-evidence";
import { QuizEvidenceWordTable } from "./QuizEvidenceWordTable";
import { cn } from "@/lib/utils";

const QUESTION_TYPE_ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  WORD_TO_MEANING: BookOpen,
  KANJI_TO_READING: Languages,
  TYPE_READING: Keyboard,
  READING_TO_KANJI: FileText,
  TEXT_CLOZE: PenLine,
  VIDEO_CLOZE: Video,
  AUDIO_DICTATION: Headphones,
};

interface QuizQuestionTypeAnalyticsProps {
  typesOverview: QuestionTypeSummary[];
  wordsByType: Record<string, QuestionTypeWordEvidence[]>;
  initialTypeCode?: string | null;
  defaultWeakestTypeCode?: string | null;
}

export function QuizQuestionTypeAnalytics({
  typesOverview,
  wordsByType,
  initialTypeCode,
  defaultWeakestTypeCode,
}: QuizQuestionTypeAnalyticsProps) {
  // Ưu tiên defaultSelectedWeakestTypeId / isWeakest do Backend tính sẵn
  const weakestType = useMemo(() => {
    if (defaultWeakestTypeCode) {
      const fromServer = typesOverview.find(
        (t) => t.code.toUpperCase() === defaultWeakestTypeCode.toUpperCase()
      );
      if (fromServer) return fromServer;
    }
    const explicit = typesOverview.find((t) => t.isWeakest);
    if (explicit) return explicit;
    return [...typesOverview].sort((a, b) => a.accuracyRate - b.accuracyRate)[0];
  }, [typesOverview, defaultWeakestTypeCode]);

  // State dạng câu hỏi người dùng tự chọn (nếu chưa chọn tay thì tự theo ?type= hoặc dạng yếu nhất của kỳ hiện tại)
  const [userSelectedCode, setUserSelectedCode] = useState<string | null>(null);

  const selectedTypeCode = useMemo(() => {
    if (
      userSelectedCode &&
      typesOverview.some((t) => t.code === userSelectedCode)
    ) {
      return userSelectedCode;
    }
    if (initialTypeCode) {
      const matched = typesOverview.find(
        (t) => t.code.toUpperCase() === initialTypeCode.toUpperCase()
      );
      if (matched) return matched.code;
    }
    return weakestType?.code || typesOverview[0]?.code || "WORD_TO_MEANING";
  }, [userSelectedCode, initialTypeCode, typesOverview, weakestType]);

  // Tìm index (1-based) và thông tin của dạng đang chọn
  const activeIndex = useMemo(() => {
    const idx = typesOverview.findIndex((t) => t.code === selectedTypeCode);
    return idx >= 0 ? idx + 1 : 7;
  }, [typesOverview, selectedTypeCode]);

  const activeType = useMemo(() => {
    return (
      typesOverview.find((t) => t.code === selectedTypeCode) ||
      typesOverview[0] ||
      weakestType
    );
  }, [typesOverview, selectedTypeCode, weakestType]);

  // Lấy danh sách từ vựng chứng minh của dạng đang chọn
  const activeWords = useMemo(() => {
    return wordsByType[selectedTypeCode] || [];
  }, [wordsByType, selectedTypeCode]);

  const resolvePerformanceTier = (item: QuestionTypeSummary): "EXCELLENT" | "GOOD" | "AVERAGE" | "WEAK" => {
    const tier = (item.performanceTier || "").toUpperCase();
    if (tier === "EXCELLENT" || tier === "GOOD" || tier === "AVERAGE" || tier === "WEAK") {
      return tier;
    }
    if (item.accuracyRate >= 90) return "EXCELLENT";
    if (item.accuracyRate >= 80) return "GOOD";
    if (item.accuracyRate >= 70) return "AVERAGE";
    return "WEAK";
  };

  // Hàm hiển thị 4 trạng thái tương ứng performanceTier từ Backend:
  // 🟢 EXCELLENT (≥ 90%) | 🔵 GOOD (80 - 89.9%) | 🟡 AVERAGE (70 - 79.9%) | 🔴 WEAK (< 70% hoặc dạng yếu nhất)
  const getStatusBadge = (item: QuestionTypeSummary) => {
    if (item.totalAnswered === 0) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700 shadow-2xs">
          <span>⚪</span>
          <span>Chưa luyện</span>
        </span>
      );
    }
    const tier = resolvePerformanceTier(item);
    if (item.isWeakest || tier === "WEAK") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-100 dark:bg-rose-950/80 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-900 shadow-2xs">
          <span>🔴</span>
          <span>Yếu</span>
        </span>
      );
    }
    if (tier === "EXCELLENT") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-900/60 shadow-2xs">
          <span>🟢</span>
          <span>Rất tốt</span>
        </span>
      );
    }
    if (tier === "GOOD") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-sky-100 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300 border border-sky-200/70 dark:border-sky-900/60 shadow-2xs">
          <span>🔵</span>
          <span>Khá</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-200/70 dark:border-amber-900/60 shadow-2xs">
        <span>🟡</span>
        <span>Trung bình</span>
      </span>
    );
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-10 gap-5 items-stretch flex-1 min-h-0 h-full max-h-full lg:grid-rows-[1fr]">
      {/* ========================================================================= */}
      {/* BẢNG TỔNG HỢP 7 DẠNG CÂU HỎI (TỶ LỆ 6/10 - 60% FIT VỚI ĐÁY TRANG) */}
      {/* ========================================================================= */}
      <section className="lg:col-span-6 rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-xs flex flex-col h-full min-h-0 max-h-full overflow-hidden space-y-3">
        {/* Header Khối 1 */}
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-[#5B8267] dark:text-emerald-400 shrink-0" />
              <h2 className="text-sm sm:text-base font-bold text-[#2D3436] dark:text-slate-100 tracking-tight">
                BẢNG TỔNG HỢP 7 DẠNG CÂU HỎI
              </h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              So sánh tổng số câu, độ chính xác và phản xạ thời gian của cả 7 dạng câu hỏi
            </p>
          </div>
        </div>

        {/* Bảng 7 dạng câu hỏi - Cố định 100% kích thước không co giãn */}
        <div className="overflow-x-auto flex-1 flex flex-col min-h-0 -mx-4 sm:mx-0">
          <table className="w-full text-left text-xs border-collapse flex-1 h-full table-fixed">
            <thead className="shrink-0">
              <tr className="border-b border-slate-200/80 dark:border-slate-800 text-[11px] font-bold text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-[#0e161e]/60 uppercase tracking-wider">
                <th className="py-2.5 px-3 font-semibold w-[34%] min-w-[170px]">Dạng câu hỏi</th>
                <th className="py-2.5 px-3 font-semibold text-center w-[13%]">Đã làm</th>
                <th className="py-2.5 px-3 font-semibold text-center w-[16%]">Tỷ lệ đúng</th>
                <th className="py-2.5 px-3 font-semibold text-center w-[19%]">Thời gian TB</th>
                <th className="py-2.5 px-3 font-semibold text-center w-[18%]">
                  Đánh giá
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 h-full">
              {typesOverview.map((item) => {
                const isSelected = item.code === selectedTypeCode;
                const Icon = QUESTION_TYPE_ICON_MAP[item.code] || BookOpen;
                const isOverTime =
                  typeof item.isOverTime === "boolean"
                    ? item.isOverTime
                    : item.avgTimeSpentSeconds > item.expectedDurationSeconds;

                return (
                  <tr
                    key={item.code}
                    onClick={() => setUserSelectedCode(item.code)}
                    className={cn(
                      "group cursor-pointer select-none transition-all h-[14.28%]",
                      isSelected
                        ? "bg-slate-50 dark:bg-[#0e161e]/80 ring-2 ring-inset ring-[#5B8267] font-semibold"
                        : "hover:bg-slate-50/90 dark:hover:bg-slate-900/50",
                      item.isWeakest && !isSelected && "bg-rose-50/30 dark:bg-rose-950/15"
                    )}
                  >
                    {/* Cột 1: Dạng câu hỏi */}
                    <td className="py-2 sm:py-2.5 px-3 align-middle overflow-hidden">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={cn(
                            "w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors text-xs font-bold",
                            isSelected
                              ? "bg-[#5B8267]/15 text-[#5B8267] dark:bg-emerald-950/60 dark:text-emerald-400"
                              : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                          )}
                        >
                          <Icon className="w-3.5 h-3.5" />
                        </div>
                        <span className="font-bold text-slate-900 dark:text-white text-xs sm:text-sm truncate">
                          {item.name}
                        </span>
                      </div>
                    </td>

                    {/* Cột 2: Đã làm */}
                    <td className="py-2 sm:py-2.5 px-3 text-center tabular-nums whitespace-nowrap align-middle">
                      <span className="font-bold text-slate-800 dark:text-slate-200 text-xs sm:text-sm">
                        {item.totalAnswered}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400 text-[11px] ml-0.5">câu</span>
                    </td>

                    {/* Cột 3: Tỷ lệ đúng (%) */}
                    <td className="py-2 sm:py-2.5 px-3 text-center tabular-nums whitespace-nowrap align-middle">
                      {item.totalAnswered <= 0 ? (
                        <span className="font-bold text-xs sm:text-sm text-slate-400">
                          —
                        </span>
                      ) : (
                        <span
                          className={cn(
                            "font-bold text-xs sm:text-sm",
                            item.accuracyRate >= 90
                              ? "text-emerald-600 dark:text-emerald-400"
                              : item.accuracyRate >= 80
                              ? "text-sky-600 dark:text-sky-400"
                              : item.accuracyRate >= 70
                              ? "text-amber-600 dark:text-amber-400"
                              : "text-rose-600 dark:text-rose-400"
                          )}
                        >
                          {item.accuracyRate.toFixed(1)}%
                        </span>
                      )}
                    </td>

                    {/* Cột 4: Thời gian TB */}
                    <td className="py-2 sm:py-2.5 px-3 text-center tabular-nums whitespace-nowrap align-middle">
                      {item.totalAnswered <= 0 ? (
                        <span className="font-bold text-xs sm:text-sm text-slate-400">
                          —
                        </span>
                      ) : (
                        <>
                          <span
                            className={cn(
                              "font-bold text-xs sm:text-sm",
                              isOverTime
                                ? "text-rose-600 dark:text-rose-400"
                                : "text-slate-800 dark:text-slate-200"
                            )}
                          >
                            {item.avgTimeSpentSeconds.toFixed(1)}s
                          </span>
                          <span className="text-slate-400 text-[10px] sm:text-[11px] ml-1">
                            / {item.expectedDurationSeconds}s
                          </span>
                        </>
                      )}
                    </td>

                    {/* Cột 5: Đánh giá trạng thái */}
                    <td className="py-2 sm:py-2.5 px-3 text-center whitespace-nowrap align-middle">
                      {getStatusBadge(item)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* BẢNG CÁC TỪ VỰNG DẠNG THẺ CON (TỶ LỆ 4/10 - 40% FIT VỚI ĐÁY TRANG) */}
      {/* ========================================================================= */}
      <div className="lg:col-span-4 w-full h-full min-h-0 max-h-full flex flex-col overflow-hidden">
        <QuizEvidenceWordTable
          selectedTypeIndex={activeIndex}
          selectedTypeName={activeType?.name || selectedTypeCode}
          selectedTypeCode={activeType?.code || selectedTypeCode}
          words={activeWords}
        />
      </div>
    </div>
  );
}
