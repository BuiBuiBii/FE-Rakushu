"use client";

import React, { useMemo } from "react";
import { AlertTriangle, HelpCircle } from "lucide-react";
import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  XAxis,
  YAxis,
} from "recharts";
import {
  QuestionTypeDiagnosticDto,
  QuizQuestionTypeCode,
  QuizSummaryDto,
} from "@/types/learner-analytics";
import { ChartConfig, ChartContainer, ChartTooltip } from "@/components/ui/chart";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

interface QuizDiagnosticsCardProps {
  quizSummary: QuizSummaryDto;
  byQuestionType: QuestionTypeDiagnosticDto[];
}

const SHORT_QUESTION_LABELS: Record<QuizQuestionTypeCode, string> = {
  WORD_TO_MEANING: "Từ→Nghĩa",
  KANJI_TO_READING: "Kanji→Đọc",
  READING_TO_KANJI: "Đọc→Kanji",
  TYPE_READING: "Gõ Kana",
  TEXT_CLOZE: "Điền câu",
  VIDEO_CLOZE: "Video",
  AUDIO_DICTATION: "Chính tả",
};

const diagnosticsChartConfig: ChartConfig = {
  accuracyRate: {
    label: "Tỷ lệ đúng (%)",
    color: "#5B8267",
  },
  avgTimeSpentSeconds: {
    label: "TB thực tế (giây)",
    color: "#2E90D9",
  },
  expectedDurationSeconds: {
    label: "Thời gian chuẩn (giây)",
    color: "#94A3B8",
  },
};

interface DiagnosticChartRow extends QuestionTypeDiagnosticDto {
  shortLabel: string;
  isLowAccuracy: boolean;
  isOverTime: boolean;
  hasWarning: boolean;
}

function QuizDiagnosticTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload: DiagnosticChartRow }>;
}) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;

  return (
    <div className="min-w-[215px] rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm px-3.5 py-2.5 text-xs shadow-lg space-y-1.5">
      <div className="border-b border-slate-100 dark:border-slate-800 pb-1.5">
        <p className="font-bold text-[#2D3436] dark:text-slate-100">
          {row.questionTypeName}
        </p>
        <p className="text-[10px] font-mono text-slate-400">
          {row.questionTypeCode} · {row.answeredCount} câu đã làm
        </p>
      </div>

      <div className="space-y-1 tabular-nums">
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-500 dark:text-slate-400">Tỷ lệ đúng</span>
          <span
            className={
              row.isLowAccuracy
                ? "font-bold text-rose-600 dark:text-rose-400"
                : "font-bold text-[#5B8267] dark:text-emerald-400"
            }
          >
            {row.accuracyRate.toFixed(1)}%
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-500 dark:text-slate-400">Thời gian TB</span>
          <span
            className={
              row.isOverTime
                ? "font-bold text-rose-600 dark:text-rose-400"
                : "font-bold text-[#2E90D9] dark:text-sky-400"
            }
          >
            {row.avgTimeSpentSeconds.toFixed(1)}s
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-500 dark:text-slate-400">Thời gian chuẩn</span>
          <span className="font-semibold text-slate-700 dark:text-slate-200">
            {row.expectedDurationSeconds}s
          </span>
        </div>
      </div>

      {row.hasWarning && (
        <div className="pt-1.5 border-t border-rose-100 dark:border-rose-900/60 text-[11px] font-semibold text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          <span>
            {row.isLowAccuracy && row.isOverTime
              ? "Dưới 70% & vượt thời gian chuẩn"
              : row.isLowAccuracy
              ? "Độ chính xác dưới 70%"
              : "Vượt thời gian chuẩn"}
          </span>
        </div>
      )}
    </div>
  );
}

export function QuizDiagnosticsCard({
  quizSummary,
  byQuestionType,
}: QuizDiagnosticsCardProps) {
  const chartData: DiagnosticChartRow[] = useMemo(
    () =>
      byQuestionType.map((item) => {
        const isLowAccuracy = item.accuracyRate < 70;
        const isOverTime = item.avgTimeSpentSeconds > item.expectedDurationSeconds;
        return {
          ...item,
          shortLabel: SHORT_QUESTION_LABELS[item.questionTypeCode] || item.questionTypeCode,
          isLowAccuracy,
          isOverTime,
          hasWarning: isLowAccuracy || isOverTime,
        };
      }),
    [byQuestionType]
  );

  const flaggedItems = useMemo(
    () => chartData.filter((d) => d.hasWarning),
    [chartData]
  );

  const srsMode = quizSummary.byMode.find((m) => m.mode === "SrsReview");
  const practiceMode = quizSummary.byMode.find((m) => m.mode === "PracticeAll");

  return (
    <section className="rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 flex flex-col justify-between gap-5 h-full">
      <div className="space-y-5">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[#2D3436] dark:text-slate-100">
              Hiệu suất Quiz theo 7 dạng câu hỏi
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              So sánh tỷ lệ đúng (%) và thời gian phản hồi thực tế với chuẩn đề bài
            </p>
          </div>
          <div className="text-right tabular-nums">
            <span className="text-xs text-slate-400 block">Điểm TB</span>
            <span className="text-lg font-extrabold text-[#5B8267] dark:text-emerald-400 leading-tight">
              {quizSummary.averageScore.toFixed(1)}
            </span>
          </div>
        </div>

        {/* Mode Summary Strip - Việt hóa rõ nghĩa, thân thiện với người học */}
        <div className="grid grid-cols-3 gap-2.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800 p-3 text-xs tabular-nums">
          <div>
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block">
              Tổng lượt làm bài
            </span>
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="font-extrabold text-base text-[#2D3436] dark:text-white">
                {quizSummary.totalCompletedAttempts}
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">bài thi</span>
            </div>
            <span className="text-[10px] text-slate-400 block mt-0.5">
              Đã hoàn thành
            </span>
          </div>

          <div className="border-l border-slate-200/80 dark:border-slate-800 pl-3">
            <div className="flex items-center gap-1">
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block truncate">
                Ôn từ đến hạn (SRS)
              </span>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button type="button" className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300">
                    <HelpCircle className="w-3 h-3" />
                  </button>
                </TooltipTrigger>
                <TooltipContent>
                  <p className="font-semibold">Chế độ Ôn tập SRS (Spaced Repetition)</p>
                  <p className="text-[11px] text-slate-300 mt-0.5">
                    Hệ thống chỉ chọn các từ vựng đã đến hạn ôn lại hôm nay. Kết quả làm bài sẽ cập nhật chu kỳ giãn cách nhớ (thuật toán SM-2).
                  </p>
                </TooltipContent>
              </Tooltip>
            </div>
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="font-extrabold text-base text-[#5B8267] dark:text-emerald-400">
                {srsMode ? `${srsMode.averageScore.toFixed(1)}đ` : "—"}
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">điểm TB</span>
            </div>
            <span className="text-[10px] text-slate-400 block mt-0.5">
              Từ {srsMode?.completedCount ?? 0} bài đã làm
            </span>
          </div>

          <div className="border-l border-slate-200/80 dark:border-slate-800 pl-3">
            <div className="flex items-center gap-1">
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block truncate">
                Luyện tập tự do
              </span>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button type="button" className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300">
                    <HelpCircle className="w-3 h-3" />
                  </button>
                </TooltipTrigger>
                <TooltipContent>
                  <p className="font-semibold">Chế độ Luyện tập tự do (Practice All)</p>
                  <p className="text-[11px] text-slate-300 mt-0.5">
                    Tự do ôn tập tất cả các từ trong sổ tay bất kỳ lúc nào để củng cố phản xạ mà không làm thay đổi lịch hẹn ôn của thuật toán.
                  </p>
                </TooltipContent>
              </Tooltip>
            </div>
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="font-extrabold text-base text-[#2E90D9] dark:text-sky-400">
                {practiceMode ? `${practiceMode.averageScore.toFixed(1)}đ` : "—"}
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">điểm TB</span>
            </div>
            <span className="text-[10px] text-slate-400 block mt-0.5">
              Từ {practiceMode?.completedCount ?? 0} bài đã làm
            </span>
          </div>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#5B8267]" />
            Đúng ≥ 70%
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-rose-500" />
            Cảnh báo (&lt;70% / chậm)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3.5 h-0.5 bg-[#2E90D9] rounded-full" />
            Thời gian TB (s)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3.5 h-0 border-t-2 border-dashed border-slate-400" />
            Chuẩn (s)
          </span>
        </div>

        {/* Composed Bar + Line Chart */}
        <ChartContainer config={diagnosticsChartConfig} className="h-[250px] w-full">
          <ComposedChart
            data={chartData}
            margin={{ top: 10, right: 4, left: -16, bottom: 16 }}
          >
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            <XAxis
              dataKey="shortLabel"
              tickLine={false}
              axisLine={false}
              interval={0}
              angle={-18}
              textAnchor="end"
              height={46}
              tick={{ fontSize: 10.5 }}
            />
            <YAxis
              yAxisId="accuracy"
              domain={[0, 100]}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v) => `${v}%`}
              tick={{ fontSize: 11 }}
            />
            <YAxis
              yAxisId="time"
              orientation="right"
              domain={[0, 60]}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v) => `${v}s`}
              tick={{ fontSize: 11 }}
              width={34}
            />
            <ChartTooltip content={<QuizDiagnosticTooltip />} />

            <Bar
              yAxisId="accuracy"
              dataKey="accuracyRate"
              radius={[6, 6, 0, 0]}
              maxBarSize={26}
            >
              {chartData.map((entry) => (
                <Cell
                  key={entry.questionTypeCode}
                  fill={entry.hasWarning ? "#E11D48" : "#5B8267"}
                />
              ))}
            </Bar>

            <Line
              yAxisId="time"
              type="monotone"
              dataKey="expectedDurationSeconds"
              stroke="#94A3B8"
              strokeWidth={1.75}
              strokeDasharray="4 4"
              dot={{ r: 2.5, fill: "#94A3B8", strokeWidth: 0 }}
              activeDot={{ r: 4 }}
            />

            <Line
              yAxisId="time"
              type="monotone"
              dataKey="avgTimeSpentSeconds"
              stroke="#2E90D9"
              strokeWidth={2.25}
              dot={(props) => {
                const { cx, cy, payload } = props as {
                  cx?: number;
                  cy?: number;
                  payload?: DiagnosticChartRow;
                };
                if (typeof cx !== "number" || typeof cy !== "number") return <g key="empty" />;
                const isOver = Boolean(payload?.isOverTime);
                return (
                  <circle
                    key={payload?.questionTypeCode}
                    cx={cx}
                    cy={cy}
                    r={isOver ? 4.5 : 3.5}
                    fill={isOver ? "#E11D48" : "#2E90D9"}
                    stroke="#FFFFFF"
                    strokeWidth={1.5}
                  />
                );
              }}
              activeDot={{ r: 5 }}
            />
          </ComposedChart>
        </ChartContainer>
      </div>

      {/* Actionable Diagnostic Callout */}
      {flaggedItems.length > 0 && (
        <div className="rounded-xl bg-rose-50/80 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-900/60 px-3.5 py-2.5 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
          <div className="text-xs text-rose-800 dark:text-rose-200 leading-relaxed">
            <span className="font-bold">Cần cải thiện: </span>
            {flaggedItems.map((item, idx) => (
              <span key={item.questionTypeCode}>
                <strong className="font-semibold">{item.questionTypeName}</strong> (
                {item.accuracyRate.toFixed(0)}% · {item.avgTimeSpentSeconds.toFixed(1)}s/
                {item.expectedDurationSeconds}s)
                {idx < flaggedItems.length - 1 ? ", " : ""}
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
