"use client";

import React, { useMemo, useState } from "react";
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
import { cn } from "@/lib/utils";

interface QuizDiagnosticsCardProps {
  quizSummary: QuizSummaryDto;
  byQuestionType: QuestionTypeDiagnosticDto[];
}

interface WeakWordExample {
  word: string;
  reading?: string;
  meaning: string;
  statsTag: string;
  isSlow?: boolean;
  issueNote: string;
}

interface QuestionTypeMetadata {
  icon: React.ComponentType<{ className?: string }>;
  shortLabel: string;
  formatDesc: string;
  skillTested: string;
  pedagogicalInsight: string;
  recommendation: string;
  weakWords: WeakWordExample[];
}

const QUESTION_TYPE_METADATA: Record<QuizQuestionTypeCode, QuestionTypeMetadata> = {
  WORD_TO_MEANING: {
    icon: BookOpen,
    shortLabel: "Từ→Nghĩa",
    formatDesc: "Chọn nghĩa tiếng Việt của từ vựng",
    skillTested: "Truy xuất ngữ nghĩa từ vựng tiếng Nhật sang tiếng Việt",
    pedagogicalInsight: "Kỹ năng nền tảng kiểm tra độ ghi nhớ từ vựng tức thời và liên kết ngữ nghĩa.",
    recommendation: "Duy trì tần suất ôn tập flashcard đúng chu kỳ SM-2 để củng cố trí nhớ dài hạn.",
    weakWords: [
      {
        word: "微妙",
        reading: "びみょう",
        meaning: "tinh tế, khó nói",
        statsTag: "Sai 2/3 lần",
        issueNote: "Dễ nhầm lẫn với nghĩa 'kỳ lạ' trong ngữ cảnh giao tiếp xã giao.",
      },
      {
        word: "遠慮",
        reading: "えんりょ",
        meaning: "khách khí, ngại ngần",
        statsTag: "Sai 1 lần",
        issueNote: "Dễ nhầm với 'từ chối' hoặc 'cách ly' khi đứng một mình.",
      },
    ],
  },
  KANJI_TO_READING: {
    icon: Languages,
    shortLabel: "Kanji→Đọc",
    formatDesc: "Chọn cách đọc Hiragana của chữ Hán",
    skillTested: "Nhận diện mặt chữ Hán và liên kết cách đọc Hiragana (Furigana)",
    pedagogicalInsight: "Đánh giá mức độ nắm vững âm On/Kun và các biến âm đặc biệt (Rendaku) của chữ Hán.",
    recommendation: "Chú ý các từ ghép Kanji đồng âm và ghi nhớ cách đọc theo ngữ cảnh thực tế.",
    weakWords: [
      {
        word: "丁寧",
        reading: "ていねい",
        meaning: "lịch sự, cẩn thận",
        statsTag: "Sai 2/3 lần",
        issueNote: "Hay chọn nhầm âm đọc 'ていれい' thay vì âm chuẩn 'ていねい'.",
      },
      {
        word: "市場",
        reading: "いちば",
        meaning: "chợ truyền thống",
        statsTag: "Sai 1 lần",
        issueNote: "Dễ nhầm giữa âm Kun (いちば - chợ dân sinh) và âm On (しじょう - thị trường).",
      },
    ],
  },
  READING_TO_KANJI: {
    icon: FileText,
    shortLabel: "Đọc→Kanji",
    formatDesc: "Chọn chữ Hán đúng theo cách đọc",
    skillTested: "Phản xạ chuyển đổi âm đọc sang chữ Hán chính xác trong ngữ cảnh",
    pedagogicalInsight: "Dạng câu hỏi dễ nhầm lẫn do hiện tượng đồng âm khác nghĩa (Homophone) rất phổ biến trong tiếng Nhật.",
    recommendation: "Quan sát kỹ ngữ cảnh câu xung quanh để phân biệt chính xác chữ Hán đúng.",
    weakWords: [
      {
        word: "考証",
        reading: "こうしょう",
        meaning: "khảo chứng, kiểm chứng",
        statsTag: "Sai 2 lần",
        issueNote: "Chọn nhầm chữ Hán đồng âm rất phổ biến '交渉' (giao thiệp, đàm phán).",
      },
      {
        word: "機関",
        reading: "きかん",
        meaning: "cơ quan, tổ chức",
        statsTag: "Sai 1 lần",
        issueNote: "Dễ nhầm với các chữ Hán đồng âm '期間' (kỳ hạn) hoặc '器官' (khí quan).",
      },
    ],
  },
  TYPE_READING: {
    icon: Keyboard,
    shortLabel: "Gõ Kana",
    formatDesc: "Gõ âm đọc Hiragana từ bàn phím",
    skillTested: "Phản xạ gõ bàn phím tiếng Nhật (Romaji → Hiragana)",
    pedagogicalInsight: "Rèn luyện trí nhớ vận động (motor memory), loại bỏ hoàn toàn hiện tượng đoán mò trắc nghiệm.",
    recommendation: "Luyện gõ từ vựng thường xuyên để tăng tốc độ phản hồi đạt dưới chuẩn quy định.",
    weakWords: [
      {
        word: "宿題",
        reading: "しゅくだい",
        meaning: "bài tập về nhà",
        statsTag: "Mất 24.2s (Chậm)",
        isSlow: true,
        issueNote: "Phản xạ gõ Romaji âm ghép (syu/shu) còn ngập ngừng trên bàn phím.",
      },
      {
        word: "切手",
        reading: "きって",
        meaning: "tem thư",
        statsTag: "Mất 19.5s (Chậm)",
        isSlow: true,
        issueNote: "Ngập ngừng khi thao tác gõ phụ âm kép thể hiện âm ngắt (kitte).",
      },
    ],
  },
  TEXT_CLOZE: {
    icon: PenLine,
    shortLabel: "Điền câu",
    formatDesc: "Điền từ đúng vào chỗ trống của câu",
    skillTested: "Vận dụng từ vựng và ngữ pháp chính xác vào ngữ cảnh câu hoàn chỉnh",
    pedagogicalInsight: "Đo lường năng lực hiểu cấu trúc câu, trợ từ và sự kết hợp tự nhiên (collocation).",
    recommendation: "Đọc to toàn bộ câu mẫu và chú ý trợ từ đi kèm thay vì chỉ nhìn vào vị trí ô trống.",
    weakWords: [
      {
        word: "〜に対して",
        reading: "〜にたいして",
        meaning: "đối với / trái lại",
        statsTag: "Sai 2 lần",
        issueNote: "Nhầm lẫn với cấu trúc '〜にとって' (đứng trên góc độ/lập trường của ai đó).",
      },
      {
        word: "〜わけにはいかない",
        reading: "〜わけにはいかない",
        meaning: "không thể (về mặt đạo lý)",
        statsTag: "Sai 1 lần",
        issueNote: "Dễ nhầm sang '〜はずがない' (chắc chắn không thể) trong câu tình huống.",
      },
    ],
  },
  VIDEO_CLOZE: {
    icon: Video,
    shortLabel: "Video",
    formatDesc: "Nghe hội thoại video và điền từ",
    skillTested: "Khớp từ vựng theo video khẩu hình, giọng nói bản xứ và phụ đề",
    pedagogicalInsight: "Mô phỏng giao tiếp thực tế nơi từ vựng xuất hiện tự nhiên với tốc độ nói bản ngữ.",
    recommendation: "Xem lại video trích đoạn 1-2 lần để bắt trọn khẩu hình miệng và âm điệu câu thoại.",
    weakWords: [
      {
        word: "なるほど",
        reading: "なるほど",
        meaning: "hóa ra là vậy",
        statsTag: "Sai 2 lần",
        issueNote: "Diễn viên nói lướt nhanh trong phân đoạn hội thoại, dẫn đến bắt sót âm đầu.",
      },
      {
        word: "やっぱり",
        reading: "やっぱり",
        meaning: "quả nhiên là",
        statsTag: "Sai 1 lần",
        issueNote: "Nuốt âm ngắt 'っ' khi nhân vật nói với ngữ điệu suồng sã trong Anime.",
      },
    ],
  },
  AUDIO_DICTATION: {
    icon: Headphones,
    shortLabel: "Chính tả",
    formatDesc: "Nghe phát âm và chép chính tả câu",
    skillTested: "Phản xạ âm vị, nhận diện từ trong chuỗi lời thoại và chép chính tả",
    pedagogicalInsight: "Dạng bài thử thách cao nhất, đòi hỏi tai nghe nhạy bén với nuốt âm, nối âm và ngữ điệu Pitch.",
    recommendation: "Tập trung lắng nghe điểm nhấn trọng âm và bật phụ đề sau khi nghe để đối chiếu.",
    weakWords: [
      {
        word: "雨 (あめ)",
        reading: "あめ (Cao → Thấp)",
        meaning: "cơn mưa",
        statsTag: "Sai 2 lần",
        issueNote: "Nhầm cao độ Pitch Accent với từ '飴' (Kẹo - Thấp → Cao).",
      },
      {
        word: "箸 (はし)",
        reading: "はし (Cao → Thấp)",
        meaning: "đôi đũa",
        statsTag: "Sai 1 lần",
        issueNote: "Nhầm lẫn ngữ điệu thanh điệu với từ '橋' (Cây cầu) và '端' (Rìa mép).",
      },
    ],
  },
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
    <div className="min-w-[220px] rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm px-3.5 py-2.5 text-xs shadow-lg space-y-1.5">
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
                : "font-bold text-[#2E90D9] dark:text-sky-400"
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
}: QuizDiagnosticsCardProps) {
  // Chuẩn hóa dữ liệu 7 dạng câu hỏi
  const chartData: DiagnosticChartRow[] = useMemo(
    () =>
      byQuestionType.map((item) => {
        const isLowAccuracy = item.accuracyRate < 70;
        const isOverTime = item.avgTimeSpentSeconds > item.expectedDurationSeconds;
        const meta = QUESTION_TYPE_METADATA[item.questionTypeCode];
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

  const [selectedTypeCode, setSelectedTypeCode] = useState<QuizQuestionTypeCode>(defaultSelectedCode);

  // Thẻ 2 bên phải CHỈ thay đổi khi người dùng CLICK chọn dạng câu hỏi (không đổi khi hover)
  const activeItem = useMemo(() => {
    return chartData.find((d) => d.questionTypeCode === selectedTypeCode) || chartData[0];
  }, [chartData, selectedTypeCode]);

  const activeMeta = QUESTION_TYPE_METADATA[activeItem.questionTypeCode];
  const ActiveIcon = activeMeta.icon;

  const srsMode = quizSummary.byMode.find((m) => m.mode === "SrsReview");
  const practiceMode = quizSummary.byMode.find((m) => m.mode === "PracticeAll");

  // Tính chênh lệch thời gian so với chuẩn
  const timeDelta = activeItem.avgTimeSpentSeconds - activeItem.expectedDurationSeconds;
  const isFasterThanStandard = timeDelta <= 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
      {/* THẺ 1: CỘT TRÁI (7 phần) - Biểu đồ trực quan 7 dạng câu hỏi */}
      <section className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-xs flex flex-col justify-between gap-4">
        <div className="space-y-4">
          {/* Header Thẻ 1: Tên thẻ và mô tả chức năng rõ ràng */}
          <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-base font-bold text-[#2D3436] dark:text-slate-100 flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-[#5B8267]" />
                <span>Hiệu suất Quiz theo 7 dạng câu hỏi</span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                So sánh tỷ lệ đúng (%) và thời gian phản hồi thực tế với chuẩn đề bài
              </p>
            </div>
            <div className="text-right tabular-nums">
              <span className="text-xs text-slate-400 block">Điểm TB toàn bộ</span>
              <span className="text-xl font-extrabold text-[#5B8267] dark:text-emerald-400 leading-tight">
                {quizSummary.averageScore.toFixed(1)}
              </span>
            </div>
          </div>

          {/* 3 Mode Summary Chips */}
          <div className="grid grid-cols-3 gap-2.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800 p-3 text-xs tabular-nums">
            <div>
              <div className="flex items-center gap-1">
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block">
                  Tổng câu làm bài
                </span>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button type="button" className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300">
                      <HelpCircle className="w-3 h-3" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p className="font-semibold">Tổng số câu hỏi đã làm</p>
                    <p className="text-[11px] text-slate-300 mt-0.5">
                      Đếm tất cả các câu đã trả lời (bao gồm câu trong bài nộp sớm và câu đã làm trước khi hết giờ; không tính bài đã hủy).
                    </p>
                  </TooltipContent>
                </Tooltip>
              </div>
              <div className="flex items-baseline gap-1 mt-0.5">
                <span className="font-extrabold text-base text-[#2D3436] dark:text-white">
                  {quizSummary.totalCompletedAttempts}
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">câu</span>
              </div>
              <span className="text-[10px] text-slate-400 block mt-0.5">
                Đã hoàn tất
              </span>
            </div>

            <div className="border-l border-slate-200/80 dark:border-slate-800 pl-3">
              <div className="flex items-center gap-1">
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block truncate">
                  Kiểm tra
                </span>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button type="button" className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300">
                      <HelpCircle className="w-3 h-3" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p className="font-semibold">Chế độ Kiểm tra (SrsReview)</p>
                    <p className="text-[11px] text-slate-300 mt-0.5">
                      Kiểm tra các từ đến hạn ôn. Kết quả làm bài sẽ tính điểm và cập nhật chu kỳ giãn cách nhớ (thuật toán SM-2).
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
                Từ {srsMode?.completedCount ?? 0} câu đã làm
              </span>
            </div>

            <div className="border-l border-slate-200/80 dark:border-slate-800 pl-3">
              <div className="flex items-center gap-1">
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block truncate">
                  Ôn tập
                </span>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button type="button" className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300">
                      <HelpCircle className="w-3 h-3" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p className="font-semibold">Chế độ Ôn tập tự do (PracticeAll / Cramming)</p>
                    <p className="text-[11px] text-slate-300 mt-0.5">
                      Luyện tập củng cố từ vựng tự do, không làm thay đổi lịch hẹn ôn tập định kỳ của thuật toán SM-2.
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
                Từ {practiceMode?.completedCount ?? 0} câu đã làm
              </span>
            </div>
          </div>

          {/* Legend biểu đồ */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400 pt-1">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#5B8267]" />
                Đúng ≥ 70%
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#E11D48]" />
                Cảnh báo (&lt;70% / chậm)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 h-0.5 bg-[#2E90D9] rounded-full" />
                Thời gian TB (s)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 h-0 border-t-2 border-dashed border-slate-400" />
                Chuẩn đề bài (s)
              </span>
            </div>
            <span className="text-[10px] text-slate-400 hidden sm:inline-block">
              Bấm vào cột để chọn dạng
            </span>
          </div>

          {/* Composed Bar + Line Chart */}
          <ChartContainer config={diagnosticsChartConfig} className="h-[270px] w-full">
            <ComposedChart
              data={chartData}
              margin={{ top: 12, right: 6, left: -16, bottom: 20 }}
            >
              <CartesianGrid vertical={false} strokeDasharray="3 3" opacity={0.4} />
              <XAxis
                dataKey="shortLabel"
                tickLine={false}
                axisLine={false}
                interval={0}
                angle={-18}
                textAnchor="end"
                height={48}
                tick={{ fontSize: 11 }}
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
                    setSelectedTypeCode(payload.questionTypeCode);
                  }
                }}
                className="cursor-pointer"
              >
                {chartData.map((entry) => {
                  const isSelected = entry.questionTypeCode === selectedTypeCode;
                  return (
                    <Cell
                      key={entry.questionTypeCode}
                      fill={entry.hasWarning ? "#E11D48" : "#5B8267"}
                      opacity={isSelected ? 1 : 0.6}
                      stroke={isSelected ? (entry.hasWarning ? "#BE123C" : "#3D5A45") : "transparent"}
                      strokeWidth={isSelected ? 2.5 : 0}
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
                  const isSelected = payload?.questionTypeCode === selectedTypeCode;
                  return (
                    <circle
                      key={payload?.questionTypeCode}
                      cx={cx}
                      cy={cy}
                      r={isSelected ? 5.5 : isOver ? 4 : 3}
                      fill={isOver ? "#E11D48" : "#2E90D9"}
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

        {/* Actionable Diagnostic Callout dưới chân Thẻ 1 */}
        {flaggedItems.length > 0 && (
          <div className="rounded-xl bg-rose-50/80 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-900/60 px-3.5 py-2.5 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            <div className="text-xs text-rose-800 dark:text-rose-200 leading-relaxed">
              <span className="font-bold">Cần cải thiện: </span>
              {flaggedItems.map((item, idx) => (
                <button
                  key={item.questionTypeCode}
                  type="button"
                  onClick={() => setSelectedTypeCode(item.questionTypeCode)}
                  className="cursor-pointer hover:underline text-left inline"
                >
                  <strong className="font-semibold underline decoration-dotted">{item.questionTypeName}</strong> (
                  {item.accuracyRate.toFixed(0)}% · {item.avgTimeSpentSeconds.toFixed(1)}s/
                  {item.expectedDurationSeconds}s)
                  {idx < flaggedItems.length - 1 ? ", " : ""}
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* THẺ 2: CỘT PHẢI (5 phần) - Dữ liệu chứng minh & Phân tích chuyên sâu */}
      <section className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-xs flex flex-col gap-5">
        <div className="space-y-5">
          {/* Header Thẻ 2: Tên dạng bài đang chọn + Mô tả chuẩn + Huy hiệu trạng thái */}
          <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <ActiveIcon className="w-5 h-5 text-[#5B8267] dark:text-emerald-400 shrink-0" />
                <h3 className="text-base font-bold text-[#2D3436] dark:text-slate-100 truncate">
                  {activeItem.questionTypeName}
                </h3>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                {activeMeta.formatDesc} · Chuẩn {activeItem.expectedDurationSeconds}s/câu
              </p>
            </div>

            <span
              className={cn(
                "px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0",
                activeItem.hasWarning
                  ? "bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900/60"
                  : "bg-emerald-50 dark:bg-emerald-950/60 text-[#476852] dark:text-emerald-300 border border-[#5B8267]/25"
              )}
            >
              {activeItem.hasWarning ? "Cần rèn luyện" : "Đạt chuẩn"}
            </span>
          </div>

          {/* 2 Khối Dữ Liệu Chứng Minh Thực Tế: Thu nhỏ nằm ngang nhau */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Thẻ 1: Tỷ lệ đúng thực tế */}
            <div className="p-3.5 rounded-xl bg-[#5B8267]/10 dark:bg-[#5B8267]/20 border border-[#5B8267]/20 flex flex-col justify-between gap-2.5">
              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200">
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-[#5B8267] dark:text-emerald-400" />
                    <span>Tỷ lệ đúng thực tế</span>
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 font-normal">
                    {activeItem.answeredCount} câu đã làm
                  </span>
                </div>

                <div className="flex items-baseline gap-1 mt-1.5">
                  <span
                    className={cn(
                      "text-2xl sm:text-3xl font-black tabular-nums tracking-tight",
                      activeItem.isLowAccuracy
                        ? "text-rose-600 dark:text-rose-400"
                        : "text-[#5B8267] dark:text-emerald-400"
                    )}
                  >
                    {activeItem.accuracyRate.toFixed(1)}%
                  </span>
                </div>
              </div>

              <div className="space-y-1">
                <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all duration-300",
                      activeItem.isLowAccuracy ? "bg-rose-500" : "bg-[#5B8267]"
                    )}
                    style={{ width: `${Math.min(100, activeItem.accuracyRate)}%` }}
                  />
                </div>
                <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                  {activeItem.accuracyRate >= 85
                    ? "Rất xuất sắc (≥ 85%)"
                    : activeItem.accuracyRate >= 70
                    ? "Ổn định (Đạt chuẩn ≥ 70%)"
                    : "Dưới ngưỡng chuẩn 70%"}
                </p>
              </div>
            </div>

            {/* Thẻ 2: Tốc độ phản xạ vs Chuẩn đề thi */}
            <div className="p-3.5 rounded-xl bg-blue-50/60 dark:bg-blue-950/30 border border-blue-200/60 dark:border-blue-900/40 flex flex-col justify-between gap-2.5">
              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200">
                  <span className="flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-[#2E90D9] dark:text-sky-400" />
                    <span>Tốc độ phản xạ TB</span>
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 font-normal">
                    Chuẩn: {activeItem.expectedDurationSeconds}s/câu
                  </span>
                </div>

                <div className="flex items-baseline gap-1.5 mt-1.5">
                  <span
                    className={cn(
                      "text-2xl sm:text-3xl font-black tabular-nums tracking-tight",
                      activeItem.isOverTime
                        ? "text-rose-600 dark:text-rose-400"
                        : "text-[#2E90D9] dark:text-sky-400"
                    )}
                  >
                    {activeItem.avgTimeSpentSeconds.toFixed(1)}s
                  </span>
                  <span className="text-xs text-slate-400">thực tế</span>
                </div>
              </div>

              <div className="flex items-center justify-between text-[10px]">
                <span
                  className={cn(
                    "font-bold px-1.5 py-0.5 rounded-sm",
                    isFasterThanStandard
                      ? "bg-emerald-100 dark:bg-emerald-950/60 text-[#476852] dark:text-emerald-300"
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

          {/* Khối Hướng 1: Top từ vựng hay gặp lỗi cần củng cố */}
          <div className="space-y-2.5 pt-1">
            <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-200">
              <span className="flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span>Từ vựng hay gặp lỗi cần củng cố</span>
              </span>
              <span className="text-[10px] font-normal text-slate-400">
                Chứng minh từ {activeItem.answeredCount} câu đã làm
              </span>
            </div>

            <div className="space-y-2">
              {activeMeta.weakWords.map((item, idx) => (
                <div
                  key={`${activeItem.questionTypeCode}-${idx}`}
                  className="p-2.5 rounded-xl bg-slate-50/90 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 space-y-1 hover:border-[#5B8267]/40 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-baseline gap-1.5 min-w-0">
                      <span className="font-bold text-sm text-slate-900 dark:text-white font-japanese">
                        {item.word}
                      </span>
                      {item.reading && (
                        <span className="text-xs text-slate-400 font-japanese">
                          ({item.reading})
                        </span>
                      )}
                      <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        · {item.meaning}
                      </span>
                    </div>

                    <span
                      className={cn(
                        "px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0 tabular-nums",
                        item.isSlow
                          ? "bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200/70 dark:border-amber-900/50"
                          : "bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200/70 dark:border-rose-900/50"
                      )}
                    >
                      {item.statsTag}
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                    {item.issueNote}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}