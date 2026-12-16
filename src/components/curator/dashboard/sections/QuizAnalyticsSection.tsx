"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import {
  HelpCircle,
  ArrowUpRight,
  ArrowRight,
  Inbox,
  BarChart3,
  Clock,
  Sparkles,
} from "lucide-react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip as RechartsTooltip,
} from "recharts";
import { CuratorQuestionBankAnalyticsDto } from "@/types/curator-dashboard";

interface QuizAnalyticsSectionProps {
  analytics: CuratorQuestionBankAnalyticsDto;
  periodDays: number;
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

function getQuestionTypeLabel(code?: string | null, fallbackName?: string | null): string {
  if (!code) return fallbackName || "Trắc nghiệm";
  const upper = code.toUpperCase();
  return QUESTION_TYPE_LABELS[upper] || fallbackName || code;
}

function formatPercentValue(value: number): number {
  return Number(value.toFixed(1));
}

export function QuizAnalyticsSection({
  analytics,
  periodDays,
}: QuizAnalyticsSectionProps) {
  const [isMounted, setIsMounted] = useState<boolean>(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const mediaPercentage =
    analytics.totalQuestions > 0
      ? formatPercentValue((analytics.mediaCount / analytics.totalQuestions) * 100)
      : 0;

  const textOnlyPercentage =
    analytics.totalQuestions > 0
      ? formatPercentValue((analytics.textOnlyCount / analytics.totalQuestions) * 100)
      : 0;

  const pieData = useMemo(() => {
    const video = analytics.withVideoCount || 0;
    const audio = analytics.withAudioCount || 0;
    const image = analytics.withImageCount || 0;
    const textOnly = analytics.textOnlyCount || 0;
    const total = analytics.totalQuestions || video + audio + image + textOnly;

    if (total === 0) {
      return [];
    }

    return [
      {
        name: "Video",
        value: video,
        percent: formatPercentValue((video / total) * 100),
        color: "#8B5CF6",
      },
      {
        name: "Audio",
        value: audio,
        percent: formatPercentValue((audio / total) * 100),
        color: "#F59E0B",
      },
      ...(image > 0
        ? [
            {
              name: "Hình ảnh",
              value: image,
              percent: formatPercentValue((image / total) * 100),
              color: "#0284C7",
            },
          ]
        : []),
      {
        name: "Văn bản",
        value: textOnly,
        percent: formatPercentValue((textOnly / total) * 100),
        color: "#6b9678",
      },
    ].filter((item) => item.value > 0);
  }, [
    analytics.withVideoCount,
    analytics.withAudioCount,
    analytics.withImageCount,
    analytics.textOnlyCount,
    analytics.totalQuestions,
  ]);

  const typeBreakdown = useMemo(() => {
    const total = analytics.totalQuestions || 0;
    return (analytics.typeDistribution ?? [])
      .map((t) => ({
        code: t.code,
        label: getQuestionTypeLabel(t.code, t.name),
        count: t.totalCount,
        percent: total > 0 ? formatPercentValue((t.totalCount / total) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count);
  }, [analytics.typeDistribution, analytics.totalQuestions]);

  const recentDrafts = (analytics.recentDraftQuestions ?? []).slice(0, 4);
  const returnTo = periodDays === 30 ? "/curator/dashboard" : `/curator/dashboard?days=${periodDays}`;

  return (
    <div className="space-y-2.5">
      {/* Tiêu đề Phần 3 */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-0.5">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold shrink-0">
            <HelpCircle className="w-4.5 h-4.5" />
          </div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight">
            Ngân hàng Câu hỏi SRS
          </h2>
        </div>
      </div>

      {/* 2 THẺ TÁCH RỜI: TRÁI 60% + PHẢI 40% */}
      <div className="grid grid-cols-1 lg:grid-cols-10 gap-3.5 sm:gap-4 items-stretch">
        {/* THẺ TRÁI (60%) */}
        <section className="lg:col-span-6 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-2xs flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800/80 flex-wrap">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-[#5B8267] dark:text-[#b5dec0] shrink-0" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                  Tổng quan ngân hàng câu hỏi
                </h3>
              </div>
              <div className="flex items-center gap-2">
                {analytics.inactiveCount > 0 && (
                  <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-[#0e161e]/60 border border-slate-200/60 dark:border-slate-800 px-2 py-0.5 rounded-full">
                    Lưu trữ: {analytics.inactiveCount}
                  </span>
                )}
                <span className="text-xs font-mono font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-full">
                  Tổng: {analytics.totalQuestions} câu hỏi
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
              <div className="p-2.5 sm:p-3 rounded-xl bg-slate-50 dark:bg-[#0e161e]/60 border border-slate-200/60 dark:border-slate-800/60">
                <span className="text-xs text-slate-500 dark:text-slate-400 block font-medium">Đã xuất bản</span>
                <span className="text-xl font-black font-mono text-[#5B8267] dark:text-[#b5dec0] block my-0.5">
                  {analytics.publishedCount ?? "—"}
                </span>
                <span className="text-[11px] text-slate-400">
                  {analytics.periodReviewedCount ?? "—"} đã duyệt trong {periodDays} ngày
                </span>
              </div>
              <div className="p-2.5 sm:p-3 rounded-xl bg-slate-50 dark:bg-[#0e161e]/60 border border-slate-200/80 dark:border-slate-800">
                <span className="text-xs text-slate-500 dark:text-slate-400 block font-medium">Bản nháp</span>
                <span className="text-xl font-black font-mono text-amber-600 dark:text-amber-400 block my-0.5">
                  {analytics.draftCount ?? "—"}
                </span>
                <span className="text-[11px] text-slate-400">Chờ duyệt</span>
              </div>

              <div className="p-2.5 sm:p-3 rounded-xl bg-slate-50 dark:bg-[#0e161e]/60 border border-slate-200/60 dark:border-slate-800/60">
                <span className="text-xs text-slate-500 dark:text-slate-400 block font-medium">Đa phương thức</span>
                <span className="text-xl font-black font-mono text-purple-600 dark:text-purple-400 block my-0.5">
                  {analytics.mediaCount}
                </span>
                <span className="text-[11px] text-slate-400">
                  {analytics.withVideoCount} video · {analytics.withAudioCount} audio
                  {analytics.withImageCount > 0 && ` · ${analytics.withImageCount} ảnh`}
                </span>
              </div>

              <div className="p-2.5 sm:p-3 rounded-xl bg-slate-50 dark:bg-[#0e161e]/60 border border-slate-200/60 dark:border-slate-800/60">
                <span className="text-xs text-slate-500 dark:text-slate-400 block font-medium">Thuần văn bản</span>
                <span className="text-xl font-black font-mono text-[#5B8267] dark:text-[#b5dec0] block my-0.5">
                  {analytics.textOnlyCount}
                </span>
                <span className="text-[11px] text-slate-400">
                  {textOnlyPercentage}% tổng ngân hàng
                </span>
              </div>
            </div>

            {/* 2. DONUT CHART MEDIA VS VĂN BẢN & PHÂN BỔ 7 DẠNG CÂU HỎI */}
            <div className="p-3.5 rounded-xl bg-slate-50/80 dark:bg-[#0e161e]/60 border border-slate-200/60 dark:border-slate-800/60 space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#5B8267] dark:text-[#b5dec0] shrink-0" />
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    Đa phương thức &amp; phân bổ dạng câu hỏi
                  </span>
                </div>
                <div className="flex items-center gap-3 text-[11px]">
                  <span className="inline-flex items-center gap-1 text-purple-600 dark:text-purple-400 font-medium">
                    <span className="w-2 h-2 rounded-full bg-purple-500" />
                    <span>Video</span>
                  </span>
                  <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-medium">
                    <span className="w-2 h-2 rounded-full bg-amber-500" />
                    <span>Audio</span>
                  </span>
                  {analytics.withImageCount > 0 && (
                    <span className="inline-flex items-center gap-1 text-sky-600 dark:text-sky-400 font-medium">
                      <span className="w-2 h-2 rounded-full bg-[#0284C7]" />
                      <span>Hình ảnh</span>
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 text-[#5B8267] dark:text-[#b5dec0] font-medium">
                    <span className="w-2 h-2 rounded-full bg-[#6b9678]" />
                    <span>Văn bản</span>
                  </span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-4 pt-1">
                <div className="relative w-36 h-36 sm:w-40 sm:h-40 shrink-0 flex items-center justify-center mx-auto sm:mx-0">
                  {!isMounted ? (
                    <div className="w-full h-full rounded-full bg-slate-100 dark:bg-slate-800 animate-pulse" />
                  ) : pieData.length === 0 ? (
                    <div className="w-32 h-32 rounded-full border-4 border-dashed border-slate-200 dark:border-slate-700/80 flex flex-col items-center justify-center text-center px-3">
                      <span className="text-sm font-black font-mono text-slate-400 dark:text-slate-500">
                        0 câu
                      </span>
                      <span className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5 leading-tight">
                        Chưa có dữ liệu
                      </span>
                    </div>
                  ) : (
                    <>
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={pieData}
                            dataKey="value"
                            nameKey="name"
                            cx="50%"
                            cy="50%"
                            innerRadius={42}
                            outerRadius={62}
                            paddingAngle={pieData.length > 1 ? 3 : 0}
                            stroke="transparent"
                          >
                            {pieData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                          </Pie>
                          <RechartsTooltip
                            content={({ active, payload }) => {
                              if (active && payload && payload.length) {
                                const item = payload[0].payload;
                                return (
                                  <div className="rounded-xl bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 p-2.5 shadow-lg text-xs space-y-1 z-50">
                                    <div className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-200">
                                      <span
                                        className="w-2.5 h-2.5 rounded-full"
                                        style={{ backgroundColor: item.color }}
                                      />
                                      <span>{item.name}</span>
                                    </div>
                                    <div className="flex items-center justify-between gap-3 text-slate-600 dark:text-slate-400">
                                      <span>Số lượng:</span>
                                      <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                                        {item.value} câu
                                      </span>
                                    </div>
                                    <div className="flex items-center justify-between gap-3 text-slate-600 dark:text-slate-400">
                                      <span>Tỷ trọng:</span>
                                      <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                                        {item.percent}%
                                      </span>
                                    </div>
                                  </div>
                                );
                              }
                              return null;
                            }}
                          />
                        </PieChart>
                      </ResponsiveContainer>

                      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                        <span className="text-base sm:text-lg font-black font-mono text-slate-900 dark:text-white">
                          {mediaPercentage}%
                        </span>
                        <span className="text-[10px] text-slate-400 font-medium">
                          Đa phương thức
                        </span>
                      </div>
                    </>
                  )}
                </div>

                <div className="flex-1 w-full space-y-2 min-w-0">
                  <div className="flex items-center justify-between text-xs pb-1 border-b border-slate-200/60 dark:border-slate-800/60">
                    <span className="font-bold text-slate-700 dark:text-slate-300">
                      Phân bổ theo dạng câu hỏi ({analytics.totalQuestions})
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">{analytics.periodCreatedCount} câu mới trong {periodDays} ngày</span>
                  </div>

                  {typeBreakdown.length === 0 || !typeBreakdown.some((item) => item.count > 0) ? (
                    <p className="text-xs text-slate-400 italic py-2">
                      Chưa có câu hỏi nào trong ngân hàng đề.
                    </p>
                  ) : (
                    <div className="space-y-2 max-h-[145px] overflow-y-auto pr-1">
                      {typeBreakdown.map((item) => (
                        <div key={item.code} className="space-y-0.5">
                          <div className="flex items-center justify-between text-[11px] gap-2">
                            <span className="text-slate-700 dark:text-slate-300 truncate font-medium">
                              {item.label}
                            </span>
                            <span className="font-mono font-bold text-[#5B8267] dark:text-[#b5dec0] shrink-0">
                              {item.count} câu ({item.percent}%)
                            </span>
                          </div>
                          <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#5B8267] dark:bg-[#7da78c] rounded-full transition-all duration-500"
                              style={{
                                width: `${Math.max(
                                  item.count > 0 ? 4 : 0,
                                  Math.min(100, Number.isFinite(item.percent) ? item.percent : 0)
                                )}%`,
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Bản nháp mới nhất, không phụ thuộc khoảng thời gian */}
        <section className="lg:col-span-4 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-2xs flex flex-col justify-between space-y-3">
          <div className="space-y-3">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800/80">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#5B8267] dark:text-[#b5dec0] shrink-0" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                  Bản nháp mới nhất
                </h3>
              </div>
              <span className="text-xs font-mono text-slate-500 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full">
                {analytics.draftCount ?? "—"} bản nháp
              </span>
            </div>

            {recentDrafts.length === 0 ? (
              <div className="py-12 flex flex-col items-center justify-center text-center p-3">
                <div className="w-9 h-9 rounded-full bg-[#5B8267]/12 dark:bg-[#5B8267]/25 border border-transparent dark:border-[#7da78c]/45 flex items-center justify-center text-[#5B8267] dark:text-[#b5dec0] mb-2">
                  <Inbox className="w-4.5 h-4.5" />
                </div>
                <p className="text-xs font-bold text-slate-600 dark:text-slate-400">
                  {analytics.draftCount === 0 ? "Chưa có bản nháp chờ duyệt" : "Không tải được danh sách bản nháp"}
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {recentDrafts.map((q) => (
                  <div
                    key={q.id}
                    className="rounded-xl border p-2.5 transition-all text-xs flex flex-col justify-between gap-1.5 bg-slate-50/70 dark:bg-[#0e161e]/50 border-slate-200/80 dark:border-slate-800"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-800 dark:text-slate-200 text-xs truncate">
                        {q.promptText || q.knowledgeUnitExpression || "Câu hỏi chưa có nội dung"}
                      </span>

                      <Link
                        href={`/curator/question-bank/${q.id}?returnTo=${encodeURIComponent(returnTo)}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#5B8267] hover:bg-[#476852] text-white font-bold text-[11px] shadow-2xs transition-colors shrink-0"
                      >
                        <span>Chỉnh sửa</span>
                        <ArrowRight className="w-3 h-3" />
                      </Link>
                    </div>

                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                      <div className="flex items-center gap-1.5 min-w-0">
                        {q.jlptLevel && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-extrabold bg-[#5B8267]/15 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#b5dec0] border border-[#5B8267]/25 dark:border-[#7da78c]/45 shrink-0">
                            {q.jlptLevel}
                          </span>
                        )}
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 truncate">
                          {getQuestionTypeLabel(q.questionTypeCode, q.questionTypeName)}
                        </span>
                      </div>
                      {q.knowledgeUnitExpression && (
                        <span className="font-japanese leading-[2] text-[11px] text-[#5B8267] dark:text-[#b5dec0] font-semibold truncate max-w-[45%]">
                          {q.knowledgeUnitExpression}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80">
            <Link
              href="/curator/question-bank"
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-[#5B8267] hover:bg-[#476852] text-white text-xs font-bold transition-all shadow-2xs cursor-pointer"
            >
              <span>Mở Ngân hàng câu hỏi</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
