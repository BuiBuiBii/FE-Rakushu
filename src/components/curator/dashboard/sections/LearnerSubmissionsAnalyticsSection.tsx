"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import {
  GraduationCap,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  AlertTriangle,
  Inbox,
  Layers,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Cell,
} from "recharts";
import { CuratorLearnerActivityAnalyticsDto } from "@/types/curator-dashboard";
import { cn } from "@/lib/utils";

interface LearnerSubmissionsAnalyticsSectionProps {
  analytics?: CuratorLearnerActivityAnalyticsDto | null;
  periodDays: number;
}

const JLPT_FILTER_OPTIONS = ["ALL", "N5", "N4", "N3", "N2", "N1"] as const;

function formatJlptLevelLabel(code?: string | null): string {
  const upper = (code || "UNKNOWN").toUpperCase();
  if (upper === "ALL") return "Tất cả";
  if (upper === "UNKNOWN") return "Chưa phân cấp";
  return upper;
}

const QUESTION_TYPE_LABELS: Record<string, string> = {
  WORD_TO_MEANING: "Từ vựng → Nghĩa",
  KANJI_TO_READING: "Hán tự → Cách đọc",
  READING_TO_KANJI: "Cách đọc → Hán tự",
  TYPE_READING: "Gõ cách phát âm",
  TEXT_CLOZE: "Điền từ vào câu",
  VIDEO_CLOZE: "Điền từ qua video",
  AUDIO_DICTATION: "Nghe chính tả",
};

const JLPT_BADGE_STYLES: Record<string, string> = {
  N5: "bg-sky-50 text-sky-700 border-sky-200/80 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800/70",
  N4: "bg-violet-50 text-violet-700 border-violet-200/80 dark:bg-violet-950/50 dark:text-violet-300 dark:border-violet-800/70",
  N3: "bg-[#5B8267]/12 text-[#3d654a] border-[#5B8267]/25 dark:bg-[#5B8267]/25 dark:text-[#b5dec0] dark:border-[#7da78c]/50",
  N2: "bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/70",
  N1: "bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/70",
};

function getQuestionTypeLabel(code?: string | null, fallbackName?: string | null): string {
  if (!code) return fallbackName || "Trắc nghiệm";
  const upper = code.toUpperCase();
  return QUESTION_TYPE_LABELS[upper] || fallbackName || code;
}

function getAccuracyBarColor(accuracy: number, answeredCount: number): string {
  if (answeredCount === 0) return "#94A3B8";
  if (accuracy >= 80) return "#6b9678";
  if (accuracy >= 65) return "#F59E0B";
  return "#F43F5E";
}

export function LearnerSubmissionsAnalyticsSection({
  analytics,
  periodDays,
}: LearnerSubmissionsAnalyticsSectionProps) {
  const [isMounted, setIsMounted] = useState<boolean>(false);
  const [selectedLevel, setSelectedLevel] = useState<string>("ALL");

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const safeData: CuratorLearnerActivityAnalyticsDto = analytics ?? {
    completedQuizAttempts: 0,
    totalAnsweredItems: 0,
    totalWrongItems: 0,
    avgQuizAccuracyPercent: 0,
    activeQuizLearnersCount: 0,
    totalHighErrorQuestionsCount: 0,
    levelBreakdown: ["N5", "N4", "N3", "N2", "N1"].map((levelCode) => ({
      levelCode,
      answeredCount: 0,
      correctCount: 0,
      accuracyPercent: 0,
      learnersCount: 0,
    })),
    levelErrorCounts: ["N5", "N4", "N3", "N2", "N1"].map((levelCode) => ({
      levelCode,
      questionCount: 0,
    })),
    highErrorQuestions: [],
  };

  const levelErrorCountMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of safeData.levelErrorCounts ?? []) {
      map.set(item.levelCode.toUpperCase(), item.questionCount);
    }
    return map;
  }, [safeData.levelErrorCounts]);

  const levelChartData = useMemo(() => {
    return (safeData.levelBreakdown ?? []).map((item) => ({
      levelCode: item.levelCode,
      answeredCount: item.answeredCount,
      correctCount: item.correctCount,
      wrongCount: Math.max(0, item.answeredCount - item.correctCount),
      accuracyPercent: item.accuracyPercent,
      learnersCount: item.learnersCount,
      color: getAccuracyBarColor(item.accuracyPercent, item.answeredCount),
    }));
  }, [safeData.levelBreakdown]);

  const visibleLevelFilters = useMemo(() => {
    const hasUnknown =
      (levelErrorCountMap.get("UNKNOWN") ?? 0) > 0 ||
      levelChartData.some((item) => item.levelCode.toUpperCase() === "UNKNOWN") ||
      selectedLevel === "UNKNOWN";
    return hasUnknown ? [...JLPT_FILTER_OPTIONS, "UNKNOWN"] : [...JLPT_FILTER_OPTIONS];
  }, [levelErrorCountMap, levelChartData, selectedLevel]);

  const filteredHighErrorQuestions = useMemo(() => {
    const all = safeData.highErrorQuestions ?? [];
    const scoped =
      selectedLevel === "ALL"
        ? all
        : all.filter(
            (q) => (q.jlptLevel || "UNKNOWN").toUpperCase() === selectedLevel.toUpperCase()
          );
    return scoped.slice(0, 4);
  }, [safeData.highErrorQuestions, selectedLevel]);

  const totalFilteredCount = useMemo(() => {
    if (selectedLevel === "ALL") {
      return safeData.totalHighErrorQuestionsCount ?? (safeData.highErrorQuestions?.length ?? 0);
    }
    const exactFromMap = levelErrorCountMap.get(selectedLevel.toUpperCase());
    if (typeof exactFromMap === "number") {
      return exactFromMap;
    }
    return (safeData.highErrorQuestions ?? []).filter(
      (q) => (q.jlptLevel || "UNKNOWN").toUpperCase() === selectedLevel.toUpperCase()
    ).length;
  }, [
    selectedLevel,
    safeData.totalHighErrorQuestionsCount,
    safeData.highErrorQuestions,
    levelErrorCountMap,
  ]);

  const drillDownHref = useMemo(() => {
    const params = new URLSearchParams();
    params.set("days", String(periodDays));
    if (selectedLevel !== "ALL") {
      params.set("level", selectedLevel);
    }
    return `/curator/dashboard/high-error-questions?${params.toString()}`;
  }, [periodDays, selectedLevel]);

  return (
    <div className="space-y-2.5">
      {/* Tiêu đề Phần 5: Không mô tả phụ */}
      <div className="flex items-center justify-between gap-2 pb-0.5">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#5B8267]/12 dark:bg-[#5B8267]/25 border border-transparent dark:border-[#7da78c]/45 text-[#5B8267] dark:text-[#b5dec0] flex items-center justify-center font-bold shrink-0">
            <GraduationCap className="w-4.5 h-4.5" />
          </div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight">
            Thống kê bài làm Quiz của học viên theo Level
          </h2>
        </div>
      </div>

      {/* 2 THẺ TÁCH RỜI: TRÁI 60% + PHẢI 40% */}
      <div className="grid grid-cols-1 lg:grid-cols-10 gap-3.5 sm:gap-4 items-stretch">
        {/* THẺ TRÁI (60%): 4 KPI QUIZ + BIỂU ĐỒ TỶ LỆ ĐÚNG THEO LEVEL N5-N1 */}
        <section className="lg:col-span-6 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-2xs flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800/80 flex-wrap">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-[#5B8267] dark:text-[#b5dec0] shrink-0" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                  Hiệu suất làm bài theo cấp độ JLPT
                </h3>
              </div>
              <span className="text-xs font-mono font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-full">
                {safeData.activeQuizLearnersCount} học viên ({periodDays}n)
              </span>
            </div>

            {/* 1. Bốn KPI chuyên sâu cho Quiz */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
              <div className="p-2.5 sm:p-3 rounded-xl bg-slate-50 dark:bg-[#0e161e]/60 border border-slate-200/60 dark:border-slate-800/60">
                <span className="text-xs text-slate-500 dark:text-slate-400 block font-medium">
                  Lượt làm Quiz
                </span>
                <span className="text-xl font-black font-mono text-[#5B8267] dark:text-[#b5dec0] block my-0.5 tabular-nums">
                  {safeData.completedQuizAttempts}
                </span>
                <span className="text-[11px] text-slate-400 tabular-nums">
                  {safeData.activeQuizLearnersCount} học viên
                </span>
              </div>

              <div className="p-2.5 sm:p-3 rounded-xl bg-slate-50 dark:bg-[#0e161e]/60 border border-slate-200/60 dark:border-slate-800/60">
                <span className="text-xs text-slate-500 dark:text-slate-400 block font-medium">
                  Tổng lượt trả lời
                </span>
                <span className="text-xl font-black font-mono text-sky-600 dark:text-sky-400 block my-0.5 tabular-nums">
                  {safeData.totalAnsweredItems}
                </span>
                <span className="text-[11px] text-slate-400 tabular-nums">
                  {safeData.totalWrongItems} lượt sai
                </span>
              </div>

              <div className="p-2.5 sm:p-3 rounded-xl bg-slate-50 dark:bg-[#0e161e]/60 border border-slate-200/60 dark:border-slate-800/60">
                <span className="text-xs text-slate-500 dark:text-slate-400 block font-medium">
                  Tỷ lệ đúng TB
                </span>
                <span className="text-xl font-black font-mono text-[#5B8267] dark:text-[#b5dec0] block my-0.5 tabular-nums">
                  {safeData.totalAnsweredItems > 0 ? `${safeData.avgQuizAccuracyPercent}%` : "—"}
                </span>
                <span className="text-[11px] text-slate-400">
                  Trong {periodDays} ngày
                </span>
              </div>

              <div className="p-2.5 sm:p-3 rounded-xl bg-slate-50 dark:bg-[#0e161e]/60 border border-slate-200/60 dark:border-slate-800/60">
                <span className="text-xs text-slate-500 dark:text-slate-400 block font-medium">
                  Câu hay làm sai
                </span>
                <span className="text-xl font-black font-mono text-rose-600 dark:text-rose-400 block my-0.5 tabular-nums">
                  {safeData.totalHighErrorQuestionsCount}
                </span>
                <span className="text-[11px] text-slate-400">
                  câu có lượt sai
                </span>
              </div>
            </div>

            {/* 2. BIỂU ĐỒ TỶ LỆ ĐÚNG QUIZ THEO LEVEL N5 -> N1 */}
            <div className="p-3.5 rounded-xl bg-slate-50/80 dark:bg-[#0e161e]/60 border border-slate-200/60 dark:border-slate-800/60 space-y-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-[#5B8267] dark:text-[#b5dec0] shrink-0" />
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    Tỷ lệ trả lời đúng theo cấp độ JLPT (N5 → N1)
                  </span>
                </div>
                <div className="flex items-center gap-2.5 text-[10.5px]">
                  <span className="inline-flex items-center gap-1 text-[#5B8267] dark:text-[#b5dec0] font-medium">
                    <span className="w-2 h-2 rounded-full bg-[#6b9678]" />
                    <span>≥ 80%</span>
                  </span>
                  <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-medium">
                    <span className="w-2 h-2 rounded-full bg-amber-500" />
                    <span>65–79%</span>
                  </span>
                  <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 font-medium">
                    <span className="w-2 h-2 rounded-full bg-rose-500" />
                    <span>&lt; 65%</span>
                  </span>
                </div>
              </div>

              <div className="w-full h-44 sm:h-48 pt-1">
                {!isMounted ? (
                  <div className="w-full h-full bg-slate-100 dark:bg-slate-800/40 rounded-lg animate-pulse" />
                ) : safeData.totalAnsweredItems === 0 ? (
                  <div className="h-full w-full flex flex-col items-center justify-center text-center rounded-xl border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-[#0e161e]/30 px-4">
                    <Inbox className="w-7 h-7 text-slate-300 dark:text-slate-600 mb-2" />
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Chưa có dữ liệu làm bài Quiz trong {periodDays} ngày qua
                    </p>
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={levelChartData}
                      margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="#94A3B8"
                        opacity={0.15}
                        vertical={false}
                      />
                      <XAxis
                        dataKey="levelCode"
                        stroke="#94A3B8"
                        fontSize={11}
                        fontWeight={700}
                        tickLine={false}
                        axisLine={{ stroke: "#94A3B8", opacity: 0.2 }}
                        tickFormatter={(v) => (String(v).toUpperCase() === "UNKNOWN" ? "Khác" : String(v))}
                      />
                      <YAxis
                        stroke="#94A3B8"
                        fontSize={10}
                        tickLine={false}
                        axisLine={{ stroke: "#94A3B8", opacity: 0.2 }}
                        domain={[0, 100]}
                        tickFormatter={(v) => `${v}%`}
                        width={42}
                      />
                      <RechartsTooltip
                        cursor={{ fill: "rgba(148, 163, 184, 0.08)" }}
                        content={({ active, payload }) => {
                          if (active && payload && payload.length) {
                            const item = payload[0].payload;
                            const isUnknown = String(item.levelCode).toUpperCase() === "UNKNOWN";
                            return (
                              <div className="rounded-xl bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 p-2.5 shadow-lg text-xs space-y-1 z-50">
                                <div className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-200 border-b border-slate-100 dark:border-slate-800 pb-1">
                                  <span
                                    className="w-2.5 h-2.5 rounded-full"
                                    style={{ backgroundColor: item.color }}
                                  />
                                  <span>{isUnknown ? "Chưa phân cấp JLPT" : `Cấp độ ${item.levelCode}`}</span>
                                </div>
                                <div className="flex items-center justify-between gap-4 text-slate-600 dark:text-slate-400">
                                  <span>Tỷ lệ đúng:</span>
                                  <span className="font-mono font-bold text-slate-900 dark:text-white">
                                    {item.answeredCount > 0 ? `${item.accuracyPercent}%` : "Chưa có dữ liệu"}
                                  </span>
                                </div>
                                <div className="flex items-center justify-between gap-4 text-slate-600 dark:text-slate-400">
                                  <span>Lượt trả lời:</span>
                                  <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                                    {item.correctCount}/{item.answeredCount} đúng
                                  </span>
                                </div>
                                <div className="flex items-center justify-between gap-4 text-slate-600 dark:text-slate-400">
                                  <span>Học viên:</span>
                                  <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                                    {item.learnersCount} người
                                  </span>
                                </div>
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                      <Bar
                        dataKey="accuracyPercent"
                        radius={[6, 6, 0, 0]}
                        maxBarSize={44}
                        className="cursor-pointer"
                        onClick={(entry) => {
                          const typed = entry as unknown as {
                            levelCode?: string;
                            payload?: { levelCode?: string };
                          };
                          const code = (typed?.levelCode ?? typed?.payload?.levelCode)?.toUpperCase();
                          if (code) {
                            setSelectedLevel((prev) => (prev === code ? "ALL" : code));
                          }
                        }}
                      >
                        {levelChartData.map((entry, idx) => (
                          <Cell
                            key={`cell-${idx}`}
                            fill={entry.color}
                            opacity={
                              selectedLevel === "ALL" ||
                              selectedLevel === entry.levelCode.toUpperCase()
                                ? 1
                                : 0.35
                            }
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* THẺ PHẢI (40%): TOP CÂU HỎI HỌC VIÊN HAY LÀM SAI (CÓ BỘ LỌC LEVEL N5-N1) */}
        <section className="lg:col-span-4 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-2xs flex flex-col justify-between space-y-3">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800/80">
              <div className="flex items-center gap-2 min-w-0">
                <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider truncate">
                  Câu hỏi hay làm sai
                </h3>
              </div>
              <span className="text-xs font-mono text-slate-500 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full shrink-0">
                {totalFilteredCount} câu
              </span>
            </div>

            {/* Bộ lọc Level JLPT */}
            <div className="flex items-center gap-1 flex-wrap">
              {visibleLevelFilters.map((lvl) => {
                const active = selectedLevel === lvl;

                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setSelectedLevel(lvl)}
                    className={cn(
                      "px-2.5 py-0.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer border",
                      active
                        ? "bg-[#5B8267] text-white border-[#5B8267]"
                        : "bg-slate-50 dark:bg-[#0e161e]/60 text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-slate-800 hover:border-[#5B8267]/60"
                    )}
                  >
                    {formatJlptLevelLabel(lvl)}
                  </button>
                );
              })}
            </div>

            {filteredHighErrorQuestions.length === 0 ? (
              <div className="py-10 flex flex-col items-center justify-center text-center p-3">
                <div className="w-9 h-9 rounded-full bg-[#5B8267]/12 dark:bg-[#5B8267]/25 border border-transparent dark:border-[#7da78c]/45 flex items-center justify-center text-[#5B8267] dark:text-[#b5dec0] mb-2">
                  <Inbox className="w-4.5 h-4.5" />
                </div>
                <p className="text-xs font-bold text-slate-600 dark:text-slate-400">
                  {selectedLevel === "ALL"
                    ? "Chưa ghi nhận câu hỏi sai nổi bật"
                    : `Không có câu hỏi ${formatJlptLevelLabel(selectedLevel)} hay làm sai`}
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {filteredHighErrorQuestions.map((q) => {
                  const lvlCode = (q.jlptLevel || "UNKNOWN").toUpperCase();
                  const lvlCls =
                    JLPT_BADGE_STYLES[lvlCode] ||
                    "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700";

                  return (
                    <div
                      key={q.bankQuestionId}
                      className="rounded-xl border p-2.5 transition-all text-xs flex flex-col justify-between gap-1.5 bg-rose-50/20 dark:bg-rose-950/15 border-rose-200/70 dark:border-rose-900/40"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className={cn(
                              "px-1.5 py-0.5 rounded-md text-[10px] font-extrabold border shrink-0",
                              lvlCls
                            )}
                          >
                            {formatJlptLevelLabel(lvlCode)}
                          </span>
                          <span className="font-bold text-slate-800 dark:text-slate-200 text-xs truncate">
                            {q.promptText || q.knowledgeUnitExpression || "Câu hỏi trắc nghiệm"}
                          </span>
                        </div>

                        <Link
                          href={`/curator/question-bank/${q.bankQuestionId}?returnTo=${encodeURIComponent(
                            periodDays === 30
                              ? "/curator/dashboard"
                              : `/curator/dashboard?days=${periodDays}`
                          )}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#5B8267] hover:bg-[#476852] text-white font-bold text-[11px] shadow-2xs transition-colors shrink-0"
                        >
                          <span>Kiểm tra</span>
                          <ArrowRight className="w-3 h-3" />
                        </Link>
                      </div>

                      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 truncate">
                            {getQuestionTypeLabel(q.questionTypeCode, q.questionTypeName)}
                          </span>
                          {q.knowledgeUnitExpression && (
                            <span className="font-japanese leading-[2] text-[11px] text-[#5B8267] dark:text-[#b5dec0] font-semibold truncate">
                              {q.knowledgeUnitExpression}
                            </span>
                          )}
                        </div>
                        <span className="font-mono font-bold text-rose-600 dark:text-rose-400 shrink-0 tabular-nums">
                          Sai {q.wrongAnswers}/{q.totalAnswers} ({q.errorRatePercent}%)
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80">
            <Link
              href={drillDownHref}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-[#5B8267] hover:bg-[#476852] text-white text-xs font-bold transition-all shadow-2xs cursor-pointer"
            >
              <span>
                {selectedLevel === "ALL"
                  ? totalFilteredCount > 0
                    ? `Xem tất cả câu sai (${totalFilteredCount} câu)`
                    : "Xem danh sách câu hỏi sai"
                  : totalFilteredCount > 0
                    ? `Xem tất cả câu sai ${formatJlptLevelLabel(selectedLevel)} (${totalFilteredCount} câu)`
                    : `Xem danh sách câu sai ${formatJlptLevelLabel(selectedLevel)}`}
              </span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
