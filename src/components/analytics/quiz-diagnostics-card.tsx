"use client";

import React, { useMemo, useState, useRef, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  HelpCircle,
  BookOpen,
  Languages,
  FileText,
  Keyboard,
  PenLine,
  Video,
  Headphones,
  CheckCircle2,
  Clock,
  BarChart3,
  ShieldCheck,
  ArrowRight,
  ChevronDown,
} from "lucide-react";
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
import { learnerAnalyticsService } from "@/services/learner-analytics.service";
import { DEFAULT_ANALYTICS_TIMEZONE } from "@/lib/analytics-formatters";
import { QuestionTypeWordEvidence } from "@/types/quiz-evidence";
import { cn } from "@/lib/utils";

interface QuizDiagnosticsCardProps {
  quizSummary: QuizSummaryDto;
  byQuestionType: QuestionTypeDiagnosticDto[];
  bestPerformingSkill?: string;
  periodDays?: number;
}

interface QuestionTypeMetadata {
  icon: React.ComponentType<{ className?: string }>;
  shortLabel: string;
  formatDesc: string;
  skillTested: string;
  pedagogicalInsight: string;
  recommendation: string;
}

const QUESTION_TYPE_METADATA: Record<QuizQuestionTypeCode, QuestionTypeMetadata> = {
  WORD_TO_MEANING: {
    icon: BookOpen,
    shortLabel: "Từ→Nghĩa",
    formatDesc: "Chọn nghĩa tiếng Việt của từ vựng",
    skillTested: "Truy xuất ngữ nghĩa từ vựng tiếng Nhật sang tiếng Việt",
    pedagogicalInsight: "Kỹ năng nền tảng kiểm tra độ ghi nhớ từ vựng tức thời và liên kết ngữ nghĩa.",
    recommendation: "Duy trì tần suất ôn tập flashcard đúng chu kỳ SM-2 để củng cố trí nhớ dài hạn.",
  },
  KANJI_TO_READING: {
    icon: Languages,
    shortLabel: "Kanji→Đọc",
    formatDesc: "Chọn cách đọc Hiragana của chữ Hán",
    skillTested: "Nhận diện mặt chữ Hán và liên kết cách đọc Hiragana",
    pedagogicalInsight: "Đánh giá mức độ nắm vững âm On/Kun và các biến âm đặc biệt của chữ Hán.",
    recommendation: "Chú ý các từ ghép Kanji đồng âm và ghi nhớ cách đọc theo ngữ cảnh thực tế.",
  },
  READING_TO_KANJI: {
    icon: PenLine,
    shortLabel: "Đọc→Kanji",
    formatDesc: "Chọn chữ Hán đúng từ cách đọc",
    skillTested: "Phân biệt chữ Hán đồng âm khác nghĩa và độ chính xác tự hình",
    pedagogicalInsight: "Rèn luyện khả năng liên tưởng từ âm thanh sang chữ viết chữ Hán trong văn cảnh cụ thể.",
    recommendation: "Ôn tập theo bộ thủ và phân biệt các chữ Hán có cấu tạo tương tự nhau.",
  },
  TYPE_READING: {
    icon: Keyboard,
    shortLabel: "Gõ đọc",
    formatDesc: "Gõ cách đọc Hiragana của từ",
    skillTested: "Ghi nhớ chủ động và độ chính xác phát âm",
    pedagogicalInsight: "Dạng bài khó nhất trong nhóm nhận diện từ vì đòi hỏi trí nhớ chủ động tuyệt đối mà không có gợi ý trắc nghiệm.",
    recommendation: "Chú ý trường âm (ou/uu), âm ngắt (tsu nhỏ) và âm ghép khi gõ.",
  },
  TEXT_CLOZE: {
    icon: FileText,
    shortLabel: "Điền câu",
    formatDesc: "Điền từ vào chỗ trống trong câu",
    skillTested: "Vận dụng ngữ pháp, kết hợp từ và ngữ cảnh",
    pedagogicalInsight: "Đánh giá khả năng hiểu nghĩa câu trọn vẹn và chọn từ đúng sắc thái ngữ dụng.",
    recommendation: "Đọc kỹ câu văn trước và sau chỗ trống để xác định từ loại và trợ từ tương ứng.",
  },
  VIDEO_CLOZE: {
    icon: Video,
    shortLabel: "Video Cloze",
    formatDesc: "Điền từ qua video hội thoại thực tế",
    skillTested: "Kết hợp nghe hiểu video và nhận diện từ vựng theo tốc độ nói tự nhiên",
    pedagogicalInsight: "Kỹ năng cao cấp mô phỏng phản xạ giao tiếp thực chiến trong môi trường đa phương tiện.",
    recommendation: "Nghe bắt từ khóa chính và quan sát biểu cảm nhân vật trong video.",
  },
  AUDIO_DICTATION: {
    icon: Headphones,
    shortLabel: "Nghe chép",
    formatDesc: "Nghe audio câu thoại và gõ lại",
    skillTested: "Nghe phân biệt âm vị, ngữ điệu và tốc độ gõ phím",
    pedagogicalInsight: "Đo lường năng lực thính giác ngôn ngữ và chuyển đổi trực tiếp từ âm thanh sang chữ viết.",
    recommendation: "Luyện nghe lặp lại nhiều lần và chú ý ngữ điệu lên xuống của câu thoại.",
  },
};

const diagnosticsChartConfig: ChartConfig = {
  accuracyRate: {
    label: "Tỷ lệ đúng (%)",
    color: "#5B8267",
  },
  avgTimeSpentSeconds: {
    label: "TB thực tế (giây)",
    color: "#6366F1",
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
    <div className="min-w-[220px] rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-white/95 dark:bg-[#0e161e]/95 backdrop-blur-sm px-3.5 py-2.5 text-xs shadow-lg space-y-1.5">
      <div className="border-b border-slate-100 dark:border-slate-800 pb-1.5">
        <p className="font-bold text-[#2D3436] dark:text-slate-100">
          {row.questionTypeName}
        </p>
        <p className="text-[10px] text-slate-400">
          {row.answeredCount} câu đã làm · Chuẩn {row.expectedDurationSeconds}s/câu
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
          <span className="text-slate-500 dark:text-slate-400">Thời gian TB thực tế</span>
          <span
            className={
              row.isOverTime
                ? "font-bold text-rose-600 dark:text-rose-400"
                : "font-bold text-[#6366F1] dark:text-indigo-400"
            }
          >
            {row.avgTimeSpentSeconds.toFixed(1)}s
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-500 dark:text-slate-400">Chuẩn đề bài</span>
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
  bestPerformingSkill,
  periodDays = 30,
}: QuizDiagnosticsCardProps) {
  // Chuẩn hóa dữ liệu 7 dạng câu hỏi (ưu tiên cờ performanceTier & isOverTime từ Backend)
  const chartData: DiagnosticChartRow[] = useMemo(
    () =>
      byQuestionType.map((item) => {
        const tier = (item.performanceTier || "").toUpperCase();
        const isLowAccuracy =
          tier === "WEAK" || (!tier && item.accuracyRate < 70);
        const isOverTime =
          typeof item.isOverTime === "boolean"
            ? item.isOverTime
            : item.avgTimeSpentSeconds > item.expectedDurationSeconds;
        const meta =
          QUESTION_TYPE_METADATA[
            item.questionTypeCode as keyof typeof QUESTION_TYPE_METADATA
          ];
        return {
          ...item,
          shortLabel: meta?.shortLabel || item.questionTypeCode,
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

  // Dạng câu hỏi đang chọn hoặc hover
  const defaultSelectedCode = useMemo(() => {
    return flaggedItems[0]?.questionTypeCode || chartData[0]?.questionTypeCode || "WORD_TO_MEANING";
  }, [flaggedItems, chartData]);

  const [selectedTypeCode, setSelectedTypeCode] = useState<string | null>(null);
  const [topLimit, setTopLimit] = useState<5 | 10 | 20>(5);
  const [topWrongWordsOverride, setTopWrongWordsOverride] = useState<QuestionTypeWordEvidence[] | null>(null);
  const [isLoadingTopWords, setIsLoadingTopWords] = useState(false);
  const [topWordsPreviewFallback, setTopWordsPreviewFallback] = useState(false);
  const topWordsSeqRef = useRef<number>(0);
  const topWordsAbortRef = useRef<AbortController | null>(null);
  const lastClickTimeRef = useRef<{ code: string; time: number }>({ code: "", time: 0 });

  // Xử lý toggle chọn dạng câu hỏi (chống double-trigger do event bubbling giữa Bar & Chart container trong cùng 350ms)
  const handleToggleType = (code: string) => {
    const now = Date.now();
    if (lastClickTimeRef.current.code === code && now - lastClickTimeRef.current.time < 350) {
      return;
    }
    lastClickTimeRef.current = { code, time: now };
    setSelectedTypeCode((prev) => (prev === code ? null : code));
  };

  // Thẻ 2 bên phải CHỈ thay đổi khi người dùng CLICK chọn dạng câu hỏi (không đổi khi hover, bấm lại để hủy chọn)
  const activeItem = useMemo(() => {
    if (selectedTypeCode) {
      return chartData.find((d) => d.questionTypeCode === selectedTypeCode) || chartData[0];
    }
    return chartData.find((d) => d.questionTypeCode === defaultSelectedCode) || chartData[0];
  }, [chartData, selectedTypeCode, defaultSelectedCode]);

  const fetchTopWrongWords = useCallback(
    async (questionTypeCode: string, limit: 5 | 10 | 20) => {
      topWordsAbortRef.current?.abort();
      if (limit <= 5) {
        setTopWrongWordsOverride(null);
        setTopWordsPreviewFallback(false);
        setIsLoadingTopWords(false);
        return;
      }

      const controller = new AbortController();
      topWordsAbortRef.current = controller;
      const seq = ++topWordsSeqRef.current;
      setIsLoadingTopWords(true);
      setTopWordsPreviewFallback(false);

      try {
        const res = await learnerAnalyticsService.getQuizDiagnostics({
          days: periodDays,
          questionTypeCode,
          limit,
          timeZone: DEFAULT_ANALYTICS_TIMEZONE,
          signal: controller.signal,
        });
        if (seq !== topWordsSeqRef.current) return;
        const list = res.topWrongWords ?? res.selectedTypeWords?.filter((w) => w.wrongCount > 0).slice(0, limit) ?? [];
        setTopWrongWordsOverride(list);
      } catch (err: any) {
        if (err?.name === "CanceledError" || err?.code === "ERR_CANCELED") {
          return;
        }
        if (seq !== topWordsSeqRef.current) return;
        setTopWrongWordsOverride(null);
        setTopWordsPreviewFallback(true);
      } finally {
        if (seq === topWordsSeqRef.current) {
          setIsLoadingTopWords(false);
        }
      }
    },
    [periodDays]
  );

  useEffect(() => {
    if (!activeItem?.questionTypeCode) return;
    fetchTopWrongWords(activeItem.questionTypeCode, topLimit);
    return () => {
      topWordsAbortRef.current?.abort();
    };
  }, [activeItem?.questionTypeCode, topLimit, fetchTopWrongWords]);

  const displayedWrongWords = useMemo(() => {
    if (topLimit > 5 && topWrongWordsOverride) {
      return topWrongWordsOverride;
    }
    return activeItem?.weakWords ?? [];
  }, [topLimit, topWrongWordsOverride, activeItem?.weakWords]);

  const activeMeta =
    QUESTION_TYPE_METADATA[
      activeItem?.questionTypeCode as keyof typeof QUESTION_TYPE_METADATA
    ] ?? {
      icon: HelpCircle,
      shortLabel: activeItem?.questionTypeCode || "Quiz",
      formatDesc: activeItem?.questionTypeName || "Phân tích dạng câu hỏi",
      skillTested: "Đo lường độ chính xác và tốc độ phản xạ",
      pedagogicalInsight: "Dữ liệu tổng hợp từ các bài luyện Quiz thực tế.",
      recommendation: "Tiếp tục luyện tập đều đặn để cải thiện độ chính xác.",
      };
  const ActiveIcon = activeMeta.icon;

  const srsMode = quizSummary.byMode.find((m) => m.mode === "SrsReview");
  const practiceMode = quizSummary.byMode.find((m) => m.mode === "PracticeAll");

  // Tính chênh lệch thời gian so với chuẩn
  const timeDelta = (activeItem?.avgTimeSpentSeconds ?? 0) - (activeItem?.expectedDurationSeconds ?? 1);
  const isFasterThanStandard = timeDelta <= 0;

  // Xếp hạng 7 dạng câu hỏi theo độ chính xác (ưu tiên bestPerformingSkill từ Backend)
  const rankedItems = useMemo(
    () => [...chartData].sort((a, b) => b.accuracyRate - a.accuracyRate),
    [chartData]
  );
  const bestSkill = useMemo(() => {
    if (bestPerformingSkill) {
      const matched = chartData.find(
        (d) =>
          d.questionTypeName === bestPerformingSkill ||
          d.questionTypeCode === bestPerformingSkill
      );
      if (matched) return matched;
    }
    return rankedItems[0];
  }, [bestPerformingSkill, chartData, rankedItems]);
  const weakestSkill = rankedItems[rankedItems.length - 1];

  if (!activeItem) {
    return (
      <section className="rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-xs flex flex-col items-center justify-center text-center gap-3 min-h-[260px]">
        <HelpCircle className="w-8 h-8 text-slate-300 dark:text-slate-600" />
        <div className="space-y-1 max-w-md">
          <h2 className="text-base font-bold text-[#2D3436] dark:text-slate-100">
            Chưa có dữ liệu chẩn đoán Quiz
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Hoàn thành bài kiểm tra SRS Quiz đầu tiên để xem phân tích 7 dạng câu hỏi và từ vựng hay sai.
          </p>
        </div>
        <Link
          href="/srs"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5B8267] hover:bg-[#476852] text-white text-xs font-bold transition-colors"
        >
          <span>Luyện Quiz ngay</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </section>
    );
  }

  const getAccuracyColor = (rate: number) => {
    if (rate >= 90) return "#10B981"; // Rất tốt (Xanh lục Emerald)
    if (rate >= 80) return "#0284C7"; // Khá (Xanh dương Sky)
    if (rate >= 70) return "#E8A33D"; // Trung bình (Vàng cam Amber)
    return "#E11D48";                 // Yếu (Đỏ Rose)
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
      {/* THẺ 1: CỘT TRÁI (7 phần) - Biểu đồ trực quan 7 dạng câu hỏi */}
      <section className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-xs flex flex-col justify-between gap-3.5">
        <div className="space-y-3">
          {/* Header Thẻ 1: Tên thẻ và mô tả chức năng rõ ràng */}
          <div className="flex flex-wrap items-start justify-between gap-2.5 pb-2.5 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-base font-bold text-[#2D3436] dark:text-slate-100 flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-[#5B8267]" />
                <span>Hiệu suất Quiz theo 7 dạng câu hỏi</span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                So sánh tỷ lệ đúng (%) và thời gian phản hồi thực tế với chuẩn đề bài
              </p>
            </div>
          </div>

          {/* Thanh 3 chỉ số Tóm tắt (Mini Stat Strip) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200/80 dark:divide-slate-800 rounded-xl bg-[#F8FAFC] dark:bg-[#0e161e]/70 border border-slate-200/70 dark:border-slate-800 p-2.5 text-xs tabular-nums">
            {/* 1. Tổng lượt làm Quiz */}
            <div className="sm:pr-3.5 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-1 h-4">
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block truncate">
                    Tổng lượt làm Quiz
                  </span>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button type="button" className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 shrink-0">
                        <HelpCircle className="w-3 h-3" />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p className="font-semibold">Tổng lượt làm Quiz</p>
                      <p className="text-[11px] text-slate-300 mt-0.5">
                        Tổng hợp số bài quiz đã hoàn thành trong khoảng thời gian đã chọn, bao gồm bài ôn tập SRS và luyện tập tự do.
                      </p>
                    </TooltipContent>
                  </Tooltip>
                </div>
                <div className="flex items-baseline gap-1 mt-1">
                  <span className="text-xl font-black font-mono text-[#5B8267] dark:text-emerald-400 tabular-nums">
                    {quizSummary.totalCompletedAttempts}
                  </span>
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    bài làm
                  </span>
                </div>
              </div>
              <span className="text-[10.5px] text-slate-400 dark:text-slate-500 block mt-1 truncate">
                {typeof quizSummary.totalAnsweredQuestions === "number" && quizSummary.totalAnsweredQuestions > 0
                  ? `Đã làm ${quizSummary.totalAnsweredQuestions} câu hỏi`
                  : "Gồm kiểm tra & ôn tập"}
              </span>
            </div>

            {/* 2. Điểm trung bình Quiz */}
            <div className="pt-2 sm:pt-0 sm:px-3.5 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-1 h-4">
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block truncate">
                    Điểm trung bình Quiz
                  </span>
                </div>
                <div className="flex items-baseline gap-0.5 mt-1">
                  <span className="text-xl font-black font-mono text-[#5B8267] dark:text-emerald-400 tabular-nums">
                    {quizSummary.totalCompletedAttempts > 0
                      ? quizSummary.averageScore.toFixed(1)
                      : "—"}
                  </span>
                  {quizSummary.totalCompletedAttempts > 0 && (
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      %
                    </span>
                  )}
                </div>
              </div>
              <span className="text-[10.5px] text-slate-400 dark:text-slate-500 block mt-1 truncate">
                SRS:{" "}
                {srsMode && srsMode.completedCount > 0
                  ? `${srsMode.averageScore.toFixed(1)}%`
                  : "—"}
                {" · "}Tự do:{" "}
                {practiceMode && practiceMode.completedCount > 0
                  ? `${practiceMode.averageScore.toFixed(1)}%`
                  : "—"}
              </span>
            </div>

            {/* 3. Kỹ năng xuất sắc nhất ⭐ */}
            <div
              onClick={() => bestSkill && handleToggleType(bestSkill.questionTypeCode)}
              className={cn(
                "pt-2 sm:pt-0 sm:pl-3.5 cursor-pointer group transition-colors flex flex-col justify-between rounded-lg sm:rounded-none",
                selectedTypeCode === bestSkill?.questionTypeCode && "bg-[#5B8267]/10 dark:bg-[#5B8267]/25"
              )}
              title="Bấm để xem chi tiết kỹ năng này"
            >
              <div>
                <div className="flex items-center gap-1 h-4">
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block truncate group-hover:text-slate-700 dark:group-hover:text-slate-200">
                    Kỹ năng xuất sắc nhất ⭐
                  </span>
                </div>
                <div className="flex items-baseline gap-1.5 mt-1 min-w-0">
                  <span className="text-xl font-black font-mono text-[#5B8267] dark:text-emerald-400 tabular-nums shrink-0">
                    {bestSkill ? `${bestSkill.accuracyRate.toFixed(1)}%` : "—"}
                  </span>
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200 truncate">
                    {bestSkill?.questionTypeName || "—"}
                  </span>
                </div>
              </div>
              <span className="text-[10.5px] text-slate-400 dark:text-slate-500 block mt-1 truncate">
                Phản xạ {bestSkill ? `${bestSkill.avgTimeSpentSeconds.toFixed(1)}s` : "—"} · Chuẩn {bestSkill?.expectedDurationSeconds ?? 15}s
              </span>
            </div>
          </div>

          {/* Legend biểu đồ 4 màu chuẩn đồng bộ với Bảng chi tiết */}
          <div className="flex flex-wrap items-center gap-x-2.5 sm:gap-x-3 gap-y-1 text-[10.5px] sm:text-[11px] font-semibold text-slate-500 dark:text-slate-400 pt-1">
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#10B981]" />
              Rất tốt (≥ 90%)
            </span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#0284C7]" />
              Khá (80 - 89%)
            </span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#E8A33D]" />
              TB (70 - 79%)
            </span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#E11D48]" />
              Yếu (&lt; 70%)
            </span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="w-3.5 h-0.5 bg-[#6366F1] rounded-full" />
              Thời gian TB (s)
            </span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="w-3.5 h-0 border-t-2 border-dashed border-slate-400" />
              Chuẩn đề bài (s)
            </span>
          </div>

          {/* Composed Bar + Line Chart */}
          <ChartContainer config={diagnosticsChartConfig} className="h-[260px] sm:h-[270px] w-full">
            <ComposedChart
              data={chartData}
              margin={{ top: 8, right: 6, left: -16, bottom: 14 }}
              onClick={(state) => {
                const payload = state?.activePayload?.[0]?.payload as QuestionTypeDiagnosticDto | undefined;
                if (payload?.questionTypeCode) {
                  handleToggleType(payload.questionTypeCode);
                }
              }}
            >
              <CartesianGrid vertical={false} strokeDasharray="3 3" className="stroke-slate-300 dark:stroke-slate-700" />
              <XAxis
                dataKey="shortLabel"
                tickLine={false}
                axisLine={false}
                interval={0}
                height={42}
                tick={(props: any) => {
                  const { x, y, payload } = props;
                  const item = chartData.find((d) => d.shortLabel === payload?.value);
                  const isSelected = item && selectedTypeCode === item.questionTypeCode;
                  const isDefaultActive = !selectedTypeCode && item?.questionTypeCode === defaultSelectedCode;
                  return (
                    <g
                      transform={`translate(${x},${y})`}
                      className="cursor-pointer"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (item) {
                          handleToggleType(item.questionTypeCode);
                        }
                      }}
                    >
                      <text
                        x={0}
                        y={0}
                        dy={11}
                        textAnchor="end"
                        transform="rotate(-18)"
                        className={cn(
                          "text-[11px] select-none transition-colors",
                          isSelected
                            ? "fill-[#5B8267] dark:fill-[#a3c4ad] font-bold"
                            : isDefaultActive
                            ? "fill-slate-800 dark:fill-slate-200 font-semibold"
                            : "fill-slate-500 dark:fill-slate-400 hover:fill-slate-800 dark:hover:fill-slate-200"
                        )}
                      >
                        {payload?.value}
                      </text>
                    </g>
                  );
                }}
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
                maxBarSize={30}
                onClick={(data) => {
                  const payload = (data as any)?.payload || data;
                  if (payload?.questionTypeCode) {
                    handleToggleType(payload.questionTypeCode);
                  }
                }}
                className="cursor-pointer"
              >
                {chartData.map((entry) => {
                  const isSelected = entry.questionTypeCode === selectedTypeCode;
                  const isDimmed = selectedTypeCode !== null && !isSelected;
                  const barColor = getAccuracyColor(entry.accuracyRate);
                  return (
                    <Cell
                      key={entry.questionTypeCode}
                      fill={barColor}
                      opacity={isDimmed ? 0.35 : 1}
                      stroke={isSelected ? "#1E293B" : "transparent"}
                      strokeWidth={isSelected ? 2.5 : 0}
                      className={cn(
                        "transition-all duration-200 cursor-pointer",
                        isSelected && "stroke-slate-900 dark:stroke-white"
                      )}
                    />
                  );
                })}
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
                stroke="#6366F1"
                strokeWidth={2.25}
                dot={(props) => {
                  const { cx, cy, payload } = props as {
                    cx?: number;
                    cy?: number;
                    payload?: DiagnosticChartRow;
                  };
                  if (typeof cx !== "number" || typeof cy !== "number") return <g key="empty" />;
                  const isOver = Boolean(payload?.isOverTime);
                  const isSelected = payload?.questionTypeCode === selectedTypeCode;
                  return (
                    <circle
                      key={payload?.questionTypeCode}
                      cx={cx}
                      cy={cy}
                      r={isSelected ? 5.5 : isOver ? 4 : 3}
                      fill={isOver ? "#E11D48" : "#6366F1"}
                      stroke="#FFFFFF"
                      strokeWidth={isSelected ? 2 : 1.5}
                    />
                  );
                }}
                activeDot={{ r: 5 }}
              />
            </ComposedChart>
          </ChartContainer>
        </div>


      </section>

      {/* THẺ 2: CỘT PHẢI (5 phần) - Dữ liệu chứng minh & Phân tích chuyên sâu */}
      <section className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-xs flex flex-col justify-between gap-3.5">
        <div className="space-y-3 sm:space-y-3.5">
          {/* Header Thẻ 2: Dropdown Chọn dạng câu hỏi (Filter) + Mô tả chuẩn + Huy hiệu trạng thái */}
          <div className="flex items-start justify-between gap-3 pb-2.5 border-b border-slate-100 dark:border-slate-800">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-[#5B8267]/10 dark:bg-[#5B8267]/20 flex items-center justify-center shrink-0">
                  <ActiveIcon className="w-4 h-4 text-[#5B8267] dark:text-[#a3c4ad]" />
                </div>

                {/* Dropdown Lọc 7 dạng câu hỏi (Phương án A) */}
                <div className="relative inline-flex items-center group max-w-[calc(100%-36px)]">
                  <select
                    id="filter-quiz-question-type"
                    value={activeItem.questionTypeCode}
                    onChange={(e) => setSelectedTypeCode(e.target.value)}
                    className="appearance-none bg-slate-50 hover:bg-slate-100 dark:bg-slate-800/60 dark:hover:bg-slate-800 border border-slate-200/90 hover:border-[#5B8267]/50 dark:border-slate-700/80 pl-2.5 pr-8 py-1 rounded-xl text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 transition-all truncate shadow-2xs"
                    title="Bấm để chọn và lọc dạng câu hỏi khác"
                  >
                    {chartData.map((item) => (
                      <option
                        key={item.questionTypeCode}
                        value={item.questionTypeCode}
                        className="bg-white dark:bg-[#151f28] text-slate-800 dark:text-slate-100 py-1.5 text-xs font-semibold"
                      >
                        {item.questionTypeName}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#5B8267] dark:group-hover:text-emerald-400 absolute right-2.5 pointer-events-none transition-colors" />
                </div>
              </div>

              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed pl-9">
                {activeMeta.formatDesc} · Chuẩn {activeItem.expectedDurationSeconds}s/câu
              </p>
            </div>

            <span
              className={cn(
                "px-2 py-0.5 rounded-full text-[10.5px] font-bold shrink-0 mt-0.5",
                activeItem.hasWarning
                  ? "bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900/60"
                  : "bg-[#f3f7f4] dark:bg-[#5B8267]/25 text-[#395342] dark:text-[#b5dec0] border border-[#5B8267]/25 dark:border-[#7da78c]/50"
              )}
            >
              {activeItem.hasWarning ? "Cần rèn luyện" : "Đạt chuẩn"}
            </span>
          </div>

          {/* 2 Khối Dữ Liệu Chứng Minh Thực Tế: Thu nhỏ nằm ngang nhau */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {/* Thẻ 1: Tỷ lệ đúng thực tế */}
            <div className="p-2 sm:p-2.5 rounded-xl bg-[#5B8267]/10 dark:bg-[#5B8267]/20 border border-[#5B8267]/20 dark:border-[#7da78c]/40 flex flex-col justify-between gap-1">
              <div>
                <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                  <span className="flex items-center gap-1.5 min-w-0">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#5B8267] dark:text-[#a3c4ad] shrink-0" />
                    <span className="truncate">Tỷ lệ đúng thực tế</span>
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 font-normal shrink-0">
                    {activeItem.answeredCount} câu đã làm
                  </span>
                </div>

                <div className="flex items-baseline gap-1 mt-0.5">
                  <span
                    className={cn(
                      "text-lg sm:text-xl font-bold tabular-nums tracking-tight",
                      activeItem.accuracyRate >= 90
                        ? "text-[#5B8267] dark:text-[#a3c4ad]"
                        : activeItem.accuracyRate >= 80
                        ? "text-sky-600 dark:text-sky-400"
                        : activeItem.accuracyRate >= 70
                        ? "text-amber-600 dark:text-amber-400"
                        : "text-rose-600 dark:text-rose-400"
                    )}
                  >
                    {activeItem.accuracyRate.toFixed(1)}%
                  </span>
                </div>
              </div>

              <div className="space-y-0.5">
                <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all duration-300",
                      activeItem.accuracyRate >= 90
                        ? "bg-[#10B981]"
                        : activeItem.accuracyRate >= 80
                        ? "bg-[#0284C7]"
                        : activeItem.accuracyRate >= 70
                        ? "bg-[#E8A33D]"
                        : "bg-[#E11D48]"
                    )}
                    style={{ width: `${Math.min(100, activeItem.accuracyRate)}%` }}
                  />
                </div>
                <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                  {activeItem.accuracyRate >= 90
                    ? "Rất tốt (≥ 90%)"
                    : activeItem.accuracyRate >= 80
                    ? "Khá (80 - 89.9%)"
                    : activeItem.accuracyRate >= 70
                    ? "Trung bình (70 - 79.9%)"
                    : "Yếu (< 70% / Cần rèn luyện)"}
                </p>
              </div>
            </div>

            {/* Thẻ 2: Tốc độ phản xạ vs Chuẩn đề thi */}
            <div className="p-2 sm:p-2.5 rounded-xl bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-200/60 dark:border-indigo-900/40 flex flex-col justify-between gap-1">
              <div>
                <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                  <span className="flex items-center gap-1.5 min-w-0">
                    <Clock className="w-3.5 h-3.5 text-[#6366F1] dark:text-indigo-400 shrink-0" />
                    <span className="truncate">Tốc độ phản xạ TB</span>
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 font-normal shrink-0">
                    Chuẩn: {activeItem.expectedDurationSeconds}s/câu
                  </span>
                </div>

                <div className="flex items-baseline gap-1 mt-0.5">
                  <span
                    className={cn(
                      "text-lg sm:text-xl font-bold tabular-nums tracking-tight",
                      activeItem.isOverTime
                        ? "text-rose-600 dark:text-rose-400"
                        : "text-[#6366F1] dark:text-indigo-400"
                    )}
                  >
                    {activeItem.avgTimeSpentSeconds.toFixed(1)}s
                  </span>
                  <span className="text-[11px] text-slate-400">thực tế</span>
                </div>
              </div>

              <div className="flex items-center justify-between text-[10px]">
                <span
                  className={cn(
                    "font-bold px-1.5 py-0.5 rounded-xs",
                    isFasterThanStandard
                      ? "bg-[#e2ede5] dark:bg-[#5B8267]/25 text-[#395342] dark:text-[#b5dec0]"
                      : "bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300"
                  )}
                >
                  {isFasterThanStandard
                    ? `Nhanh hơn ${Math.abs(timeDelta).toFixed(1)}s`
                    : `Chậm hơn ${timeDelta.toFixed(1)}s`}
                </span>
                <span className="text-slate-400 font-medium">
                  {isFasterThanStandard ? "Phản xạ tối ưu" : "Vượt thời gian"}
                </span>
              </div>
            </div>
          </div>

          {/* Khối Top từ hay làm sai */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-200">
              <span className="flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                <span>Top từ hay làm sai</span>
              </span>

              {/* Sổ chọn lọc 5 / 10 / 20 */}
              <div className="flex items-center gap-1.5 text-[11px] font-normal text-slate-500 dark:text-slate-400">
                <span>Hiển thị:</span>
                <select
                  value={topLimit}
                  onChange={(e) => setTopLimit(Number(e.target.value) as 5 | 10 | 20)}
                  className="px-2 py-0.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111923] text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer focus:outline-none focus:ring-1 focus:ring-[#5B8267]"
                >
                  <option value={5}>Top 5</option>
                  <option value={10}>Top 10</option>
                  <option value={20}>Top 20</option>
                </select>
              </div>
            </div>

            {topWordsPreviewFallback && (
              <div className="px-2.5 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/50 text-[11px] text-amber-800 dark:text-amber-300 flex items-center justify-between gap-2">
                <span>Chỉ tải được bản xem trước (Top 5)</span>
                <button
                  type="button"
                  onClick={() => fetchTopWrongWords(activeItem.questionTypeCode, topLimit)}
                  className="font-bold underline cursor-pointer shrink-0"
                >
                  Thử lại
                </button>
              </div>
            )}

            <div className="space-y-1 max-h-[220px] overflow-y-auto pr-1">
              {isLoadingTopWords ? (
                <div className="py-4 text-center text-xs text-slate-400 animate-pulse">
                  Đang tải danh sách Top {topLimit}...
                </div>
              ) : displayedWrongWords.length === 0 ? (
                <div className="py-5 px-3 rounded-lg bg-slate-50/80 dark:bg-[#0e161e]/50 border border-dashed border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500 dark:text-slate-400">
                  Chưa ghi nhận lỗi sai nổi bật ở dạng câu hỏi này.
                </div>
              ) : (
                displayedWrongWords.slice(0, topLimit).map((item, idx) => (
                  <Link
                    key={`${activeItem.questionTypeCode}-${item.savedItemId || idx}`}
                    href={item.savedItemId ? `/srs/detail/${item.savedItemId}` : "/srs"}
                    className="py-1.5 px-2.5 rounded-lg bg-slate-50/90 dark:bg-[#0e161e]/60 border border-slate-200/80 dark:border-slate-800 hover:border-[#5B8267]/50 transition-colors flex items-center justify-between gap-2.5 group"
                  >
                    {/* Số thứ tự & Từ vựng */}
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={cn(
                          "w-4 h-4 rounded-full flex items-center justify-center text-[9.5px] font-extrabold shrink-0",
                          idx === 0
                            ? "bg-rose-500/20 text-rose-700 dark:text-rose-300"
                            : idx === 1
                            ? "bg-amber-500/20 text-amber-700 dark:text-amber-300"
                            : idx === 2
                            ? "bg-orange-500/15 text-orange-700 dark:text-orange-300"
                            : "bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300"
                        )}
                      >
                        {idx + 1}
                      </span>

                      <div className="min-w-0">
                        <div className="flex items-baseline gap-1.5 flex-wrap">
                          <span className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white group-hover:text-[#5B8267] dark:group-hover:text-[#a3c4ad] font-japanese leading-tight">
                            {(item as any).word || item.expression || "—"}
                          </span>
                          {item.reading && (
                            <span className="text-[11px] text-slate-400 font-japanese leading-tight">
                              ({item.reading})
                            </span>
                          )}
                        </div>
                        <p className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
                          {item.meaning}
                        </p>
                      </div>
                    </div>

                    {/* Badge số lần sai */}
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0 tabular-nums bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200/70 dark:border-rose-900/50">
                      {"statsTag" in item && item.statsTag ? item.statsTag : `${item.wrongCount} lần sai`}
                    </span>
                  </Link>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Nút xem chi tiết hiệu suất Quiz */}
        <Link
          href={`/statistics/quiz?days=${periodDays}&type=${encodeURIComponent(activeItem.questionTypeCode)}`}
          className="w-full py-2 px-3.5 rounded-xl font-bold text-xs bg-slate-100 hover:bg-slate-200/80 dark:bg-slate-800/80 dark:hover:bg-slate-700 text-[#2D3436] dark:text-slate-100 border border-slate-200/80 dark:border-slate-700/80 transition-all flex items-center justify-center gap-1.5 group shadow-xs shrink-0 mt-auto cursor-pointer"
        >
          <span>Chi tiết Hiệu suất Quiz theo 7 dạng câu hỏi</span>
          <ArrowRight className="w-3.5 h-3.5 text-[#5B8267] dark:text-[#a3c4ad] group-hover:translate-x-0.5 transition-transform" />
        </Link>
      </section>
    </div>
  );
}