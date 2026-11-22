"use client";

import React, { useMemo, useState, useRef } from "react";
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
        statsTag: "Sai 3 lần",
        issueNote: "Dễ nhầm lẫn với nghĩa 'kỳ lạ / phức tạp' trong ngữ cảnh giao tiếp xã giao.",
      },
      {
        word: "遠慮",
        reading: "えんりょ",
        meaning: "khách khí, ngại ngần",
        statsTag: "Sai 2 lần",
        issueNote: "Dễ nhầm với 'từ chối' hoặc 'cách ly' khi đứng một mình.",
      },
      {
        word: "油断",
        reading: "ゆだん",
        meaning: "lơ là, bất cẩn",
        statsTag: "Sai 2 lần",
        issueNote: "Dễ nhầm sang nghĩa 'tiết kiệm / bền bỉ' do suy diễn từ mặt chữ Hán.",
      },
      {
        word: "適当",
        reading: "てきとう",
        meaning: "thích hợp / qua loa",
        statsTag: "Sai 2 lần",
        issueNote: "Dễ nhầm giữa 2 nghĩa: vừa là 'thích hợp', vừa là 'qua loa / đối phó'.",
      },
      {
        word: "曖昧",
        reading: "あいまい",
        meaning: "mơ hồ, mập mờ",
        statsTag: "Sai 1 lần",
        issueNote: "Dễ nhầm với nghĩa 'bối rối / khó hiểu' thay vì nghĩa chuẩn là 'không rõ ràng'.",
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
        statsTag: "Sai 3 lần",
        issueNote: "Hay chọn nhầm âm đọc 'ていれい' thay vì âm chuẩn 'ていねい'.",
      },
      {
        word: "市場",
        reading: "いちば",
        meaning: "chợ truyền thống",
        statsTag: "Sai 2 lần",
        issueNote: "Nhầm giữa âm Kun (いちば - chợ dân sinh) và âm On (しじょう - thị trường).",
      },
      {
        word: "重複",
        reading: "ちょうふく",
        meaning: "trùng lặp, lặp lại",
        statsTag: "Sai 2 lần",
        issueNote: "Nhầm âm đọc chuẩn 'ちょうふく' với cách đọc quen miệng 'じゅうふく'.",
      },
      {
        word: "雨傘",
        reading: "あまがさ",
        meaning: "chiếc ô đi mưa",
        statsTag: "Sai 1 lần",
        issueNote: "Nhầm biến âm Rendaku giữa 'あまがさ' và 'あめかさ'.",
      },
      {
        word: "素顔",
        reading: "すがお",
        meaning: "mặt mộc, con người thật",
        statsTag: "Sai 1 lần",
        issueNote: "Nhầm âm On 'そがん' thay vì cách đọc Kun đặc biệt 'すがお'.",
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
        statsTag: "Sai 3 lần",
        issueNote: "Chọn nhầm chữ Hán đồng âm rất phổ biến '交渉' (giao thiệp, đàm phán).",
      },
      {
        word: "機関",
        reading: "きかん",
        meaning: "cơ quan, tổ chức",
        statsTag: "Sai 2 lần",
        issueNote: "Dễ nhầm với các chữ Hán đồng âm '期間' (kỳ hạn) hoặc '器官' (khí quan).",
      },
      {
        word: "対象",
        reading: "たいしょう",
        meaning: "đối tượng",
        statsTag: "Sai 2 lần",
        issueNote: "Chọn nhầm chữ Hán đồng âm '対照' (đối chiếu) hoặc '対称' (đối xứng).",
      },
      {
        word: "移動",
        reading: "いどう",
        meaning: "di chuyển, chuyển động",
        statsTag: "Sai 2 lần",
        issueNote: "Chọn nhầm chữ Hán đồng âm '異動' (thay đổi nhân sự).",
      },
      {
        word: "関心",
        reading: "かんしん",
        meaning: "quan tâm, để ý",
        statsTag: "Sai 1 lần",
        issueNote: "Dễ chọn nhầm chữ Hán đồng âm '感心' (khâm phục, ngưỡng mộ).",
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
        statsTag: "Sai 3 lần",
        issueNote: "Gõ sai âm ghép Romaji (syukudai thay vì shukudai) hoặc thiếu trường âm.",
      },
      {
        word: "切手",
        reading: "きって",
        meaning: "tem thư",
        statsTag: "Sai 2 lần",
        issueNote: "Gõ thiếu phụ âm kép của âm ngắt (nhập 'kite' thay vì 'kitte').",
      },
      {
        word: "旅行",
        reading: "りょこう",
        meaning: "du lịch, chuyến đi",
        statsTag: "Sai 2 lần",
        issueNote: "Quên gõ trường âm 'う' ở cuối từ (nhập 'ryoko' thay vì 'ryokou').",
      },
      {
        word: "案内",
        reading: "あんない",
        meaning: "hướng dẫn, chỉ dẫn",
        statsTag: "Sai 2 lần",
        issueNote: "Gõ thiếu chữ 'n' kép cho âm 'ん' trước nguyên âm (annai).",
      },
      {
        word: "東京",
        reading: "とうきょう",
        meaning: "Tokyo",
        statsTag: "Sai 1 lần",
        issueNote: "Gõ thiếu trường âm 'う' ở cả 2 âm tiết (nhập 'tokyo' thay vì 'toukyou').",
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
        statsTag: "Sai 3 lần",
        issueNote: "Nhầm lẫn với cấu trúc '〜にとって' (đứng trên góc độ/lập trường của ai đó).",
      },
      {
        word: "〜わけにはいかない",
        reading: "〜わけにはいかない",
        meaning: "không thể (về mặt đạo lý)",
        statsTag: "Sai 2 lần",
        issueNote: "Dễ nhầm sang '〜はずがない' (chắc chắn không thể) trong câu tình huống.",
      },
      {
        word: "〜に伴って",
        reading: "〜にともなって",
        meaning: "cùng với, đi kèm",
        statsTag: "Sai 2 lần",
        issueNote: "Nhầm với cấu trúc '〜に従って' (biến đổi kéo theo tỉ lệ thuận).",
      },
      {
        word: "〜にかけては",
        reading: "〜にかけては",
        meaning: "riêng về mặt / nếu nói về",
        statsTag: "Sai 1 lần",
        issueNote: "Dễ nhầm sang cấu trúc chỉ phạm vi '〜から〜にかけて'.",
      },
      {
        word: "〜をはじめ",
        reading: "〜をはじめ",
        meaning: "trước tiên phải kể đến",
        statsTag: "Sai 1 lần",
        issueNote: "Dễ nhầm sang cấu trúc bắt đầu '〜を契機に / 〜を皮切りに'.",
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
        statsTag: "Sai 3 lần",
        issueNote: "Diễn viên nói lướt nhanh trong phân đoạn hội thoại, dẫn đến bắt sót âm đầu.",
      },
      {
        word: "やっぱり",
        reading: "やっぱり",
        meaning: "quả nhiên là",
        statsTag: "Sai 2 lần",
        issueNote: "Nuốt âm ngắt 'っ' khi nhân vật nói với ngữ điệu suồng sã trong Anime.",
      },
      {
        word: "とりあえず",
        reading: "とりあえず",
        meaning: "trước mắt, tạm thời",
        statsTag: "Sai 2 lần",
        issueNote: "Nhầm lẫn với 'とりあえずは' do ngữ điệu hạ giọng cuối câu của nhân vật.",
      },
      {
        word: "さすがに",
        reading: "さすがに",
        meaning: "quả thực là / đúng là",
        statsTag: "Sai 1 lần",
        issueNote: "Nhân vật nói lướt nhanh âm 'す' trong cảnh phim kịch tính.",
      },
      {
        word: "まさか",
        reading: "まさか",
        meaning: "chẳng lẽ nào / không đời nào",
        statsTag: "Sai 1 lần",
        issueNote: "Nhân vật thốt lên với ngữ điệu bất ngờ, nuốt âm cuối 'か'.",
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
        word: "雨",
        reading: "あめ",
        meaning: "cơn mưa",
        statsTag: "Sai 3 lần",
        issueNote: "Nhầm cao độ Pitch Accent (Cao → Thấp) với từ '飴' (Kẹo - Thấp → Cao).",
      },
      {
        word: "箸",
        reading: "はし",
        meaning: "đôi đũa",
        statsTag: "Sai 2 lần",
        issueNote: "Nhầm lẫn ngữ điệu thanh điệu với từ '橋' (Cây cầu) và '端' (Rìa mép).",
      },
      {
        word: "今",
        reading: "いま",
        meaning: "bây giờ, hiện tại",
        statsTag: "Sai 2 lần",
        issueNote: "Dễ nghe nhầm sang '居間' (phòng khách) trong ngữ cảnh câu dài có tiếng ồn.",
      },
      {
        word: "橋",
        reading: "はし",
        meaning: "cây cầu",
        statsTag: "Sai 1 lần",
        issueNote: "Nhầm cao độ Pitch Accent (Thấp → Cao) với từ '箸' (Đôi đũa).",
      },
      {
        word: "牡蠣",
        reading: "かき",
        meaning: "con hàu",
        statsTag: "Sai 1 lần",
        issueNote: "Nhầm trọng âm Pitch Accent với '柿' (quả hồng) và '夏期' (kỳ nghỉ hè).",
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
}: QuizDiagnosticsCardProps) {
  // Chuẩn hóa dữ liệu 7 dạng câu hỏi
  const chartData: DiagnosticChartRow[] = useMemo(
    () =>
      byQuestionType.map((item) => {
        const isLowAccuracy = item.accuracyRate < 70;
        const isOverTime = item.avgTimeSpentSeconds > item.expectedDurationSeconds;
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
      weakWords: [],
    };
  const ActiveIcon = activeMeta.icon;

  const srsMode = quizSummary.byMode.find((m) => m.mode === "SrsReview");
  const practiceMode = quizSummary.byMode.find((m) => m.mode === "PracticeAll");

  // Tính chênh lệch thời gian so với chuẩn
  const timeDelta = (activeItem?.avgTimeSpentSeconds ?? 0) - (activeItem?.expectedDurationSeconds ?? 1);
  const isFasterThanStandard = timeDelta <= 0;

  // Xếp hạng 7 dạng câu hỏi theo độ chính xác
  const rankedItems = useMemo(
    () => [...chartData].sort((a, b) => b.accuracyRate - a.accuracyRate),
    [chartData]
  );
  const bestSkill = rankedItems[0];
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

  const overallAccuracyRate = useMemo(() => {
    const totalAns = chartData.reduce((acc, curr) => acc + curr.answeredCount, 0);
    if (!totalAns) return quizSummary.averageScore;
    const weighted = chartData.reduce((acc, curr) => acc + curr.accuracyRate * curr.answeredCount, 0);
    return Number((weighted / totalAns).toFixed(1));
  }, [chartData, quizSummary.averageScore]);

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
          <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200/80 dark:divide-slate-800 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800 p-2.5 text-xs tabular-nums">
            {/* 1. Tỷ lệ đúng của Quiz */}
            <div className="sm:pr-3.5 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-1">
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block truncate">
                    Tỷ lệ đúng của Quiz
                  </span>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button type="button" className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 shrink-0">
                        <HelpCircle className="w-3 h-3" />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p className="font-semibold">Tỷ lệ đúng của Quiz</p>
                      <p className="text-[11px] text-slate-300 mt-0.5">
                        Tổng hợp từ tất cả các bài quiz ở phần làm kiểm tra, bài ôn tập và các phiên quiz đã nộp bài.
                      </p>
                    </TooltipContent>
                  </Tooltip>
                </div>
                <div className="flex items-baseline gap-1 mt-0.5">
                  <span className="font-extrabold text-base text-[#5B8267] dark:text-emerald-400">
                    {overallAccuracyRate}%
                  </span>
                  <span className="text-[10px] text-slate-400">
                    ({quizSummary.totalAnsweredQuestions ?? quizSummary.totalCompletedAttempts} câu)
                  </span>
                </div>
              </div>
              <span className="text-[10px] text-slate-400 block mt-0.5 truncate">
                Gồm kiểm tra & ôn tập đã nộp
              </span>
            </div>

            {/* 2. Kỹ năng mạnh nhất (Best Skill) */}
            <div
              onClick={() => bestSkill && handleToggleType(bestSkill.questionTypeCode)}
              className={cn(
                "pt-2 sm:pt-0 sm:px-3.5 cursor-pointer group transition-colors flex flex-col justify-between rounded-lg sm:rounded-none",
                selectedTypeCode === bestSkill?.questionTypeCode && "bg-[#5B8267]/10 dark:bg-emerald-950/30"
              )}
              title="Bấm để xem chi tiết kỹ năng này"
            >
              <div>
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block truncate group-hover:text-slate-700 dark:group-hover:text-slate-200">
                  Kỹ năng mạnh nhất ⭐
                </span>
                <div className="flex items-baseline gap-1 mt-0.5">
                  <span className="font-extrabold text-xs text-[#2D3436] dark:text-white truncate">
                    {bestSkill?.questionTypeName || "—"}
                  </span>
                </div>
              </div>
              <span className="text-[10.5px] text-[#5B8267] dark:text-emerald-400 font-semibold block mt-0.5">
                Đúng {bestSkill ? `${bestSkill.accuracyRate.toFixed(1)}%` : "—"} · Phản xạ {bestSkill ? `${bestSkill.avgTimeSpentSeconds.toFixed(1)}s` : "—"}
              </span>
            </div>

            {/* 3. Kỹ năng cần cải thiện (Weakest Skill) */}
            <div
              onClick={() => weakestSkill && handleToggleType(weakestSkill.questionTypeCode)}
              className={cn(
                "pt-2.5 sm:pt-0 sm:pl-4 cursor-pointer group transition-colors flex flex-col justify-between rounded-lg sm:rounded-none",
                selectedTypeCode === weakestSkill?.questionTypeCode && "bg-rose-50 dark:bg-rose-950/30"
              )}
              title="Bấm để xem chi tiết kỹ năng này"
            >
              <div>
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block truncate group-hover:text-slate-700 dark:group-hover:text-slate-200">
                  Cần cải thiện ⚠️
                </span>
                <div className="flex items-baseline gap-1 mt-0.5">
                  <span className="font-extrabold text-xs text-rose-600 dark:text-rose-400 truncate">
                    {weakestSkill?.questionTypeName || "—"}
                  </span>
                </div>
              </div>
              <span className="text-[10.5px] text-rose-600 dark:text-rose-400 font-semibold block mt-0.5">
                Đúng {weakestSkill ? `${weakestSkill.accuracyRate.toFixed(1)}%` : "—"} · Phản xạ {weakestSkill ? `${weakestSkill.avgTimeSpentSeconds.toFixed(1)}s / ${weakestSkill.expectedDurationSeconds}s` : "—"}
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
                            ? "fill-[#5B8267] dark:fill-emerald-400 font-bold"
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

        {/* Actionable Diagnostic Callout dưới chân Thẻ 1 */}
        {flaggedItems.length > 0 && (
          <div className="rounded-xl bg-rose-50/80 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-900/60 px-3 py-2 flex items-center gap-2 text-xs text-rose-800 dark:text-rose-200 leading-relaxed flex-wrap">
            <span className="inline-flex items-center gap-1.5 font-bold shrink-0">
              <AlertTriangle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0" />
              <span>Cần cải thiện:</span>
            </span>
            <div className="inline-flex flex-wrap items-center gap-1.5">
              {flaggedItems.map((item) => {
                const isCurrent = selectedTypeCode === item.questionTypeCode;
                return (
                  <button
                    key={item.questionTypeCode}
                    type="button"
                    onClick={() => handleToggleType(item.questionTypeCode)}
                    className={cn(
                      "px-2 py-0.5 rounded-md text-[11px] font-semibold transition-all cursor-pointer inline-flex items-center gap-1",
                      isCurrent
                        ? "bg-rose-600 text-white shadow-xs"
                        : "bg-rose-100 hover:bg-rose-200/80 dark:bg-rose-900/50 dark:hover:bg-rose-800/60 text-rose-800 dark:text-rose-200 border border-rose-300/70 dark:border-rose-800"
                    )}
                  >
                    <span>{item.questionTypeName}</span>
                    <span className="text-[10px] opacity-80">({item.accuracyRate.toFixed(0)}%)</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* THẺ 2: CỘT PHẢI (5 phần) - Dữ liệu chứng minh & Phân tích chuyên sâu */}
      <section className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-xs flex flex-col justify-between gap-3.5">
        <div className="space-y-3 sm:space-y-3.5">
          {/* Header Thẻ 2: Tên dạng bài đang chọn + Mô tả chuẩn + Huy hiệu trạng thái */}
          <div className="flex items-start justify-between gap-3 pb-2.5 border-b border-slate-100 dark:border-slate-800">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <ActiveIcon className="w-5 h-5 text-[#5B8267] dark:text-emerald-400 shrink-0" />
                <h3 className="text-base font-bold text-[#2D3436] dark:text-slate-100 truncate">
                  {activeItem.questionTypeName}
                </h3>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                {activeMeta.formatDesc} · Chuẩn {activeItem.expectedDurationSeconds}s/câu
              </p>
            </div>

            <span
              className={cn(
                "px-2 py-0.5 rounded-full text-[10.5px] font-bold shrink-0",
                activeItem.hasWarning
                  ? "bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900/60"
                  : "bg-emerald-50 dark:bg-emerald-950/60 text-[#476852] dark:text-emerald-300 border border-[#5B8267]/25"
              )}
            >
              {activeItem.hasWarning ? "Cần rèn luyện" : "Đạt chuẩn"}
            </span>
          </div>

          {/* 2 Khối Dữ Liệu Chứng Minh Thực Tế: Thu nhỏ nằm ngang nhau */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {/* Thẻ 1: Tỷ lệ đúng thực tế */}
            <div className="p-2 sm:p-2.5 rounded-xl bg-[#5B8267]/10 dark:bg-[#5B8267]/20 border border-[#5B8267]/20 flex flex-col justify-between gap-1">
              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200">
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#5B8267] dark:text-emerald-400" />
                    <span>Tỷ lệ đúng thực tế</span>
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 font-normal">
                    {activeItem.answeredCount} câu đã làm
                  </span>
                </div>

                <div className="flex items-baseline gap-1 mt-0.5">
                  <span
                    className={cn(
                      "text-lg sm:text-xl font-bold tabular-nums tracking-tight",
                      activeItem.accuracyRate >= 90
                        ? "text-emerald-600 dark:text-emerald-400"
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
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200">
                  <span className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#6366F1] dark:text-indigo-400" />
                    <span>Tốc độ phản xạ TB</span>
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 font-normal">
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

          {/* Khối Top 5 từ hay làm sai */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-200">
              <span className="flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                <span>Top 5 từ hay làm sai</span>
              </span>
            </div>

            <div className="space-y-1">
              {(activeItem.weakWords ?? []).length === 0 ? (
                <div className="py-5 px-3 rounded-lg bg-slate-50/80 dark:bg-slate-900/50 border border-dashed border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500 dark:text-slate-400">
                  Chưa ghi nhận lỗi sai nổi bật ở dạng câu hỏi này.
                </div>
              ) : (
                (activeItem.weakWords ?? []).slice(0, 5).map((item, idx) => (
                  <Link
                    key={`${activeItem.questionTypeCode}-${item.savedItemId || idx}`}
                    href={item.savedItemId ? `/srs/detail/${item.savedItemId}` : "/srs"}
                    className="py-1.5 px-2.5 rounded-lg bg-slate-50/90 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 hover:border-[#5B8267]/50 transition-colors flex items-center justify-between gap-2.5 group"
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
                          <span className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white group-hover:text-[#5B8267] dark:group-hover:text-emerald-400 font-japanese leading-tight">
                            {item.expression}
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
                      {item.statsTag}
                    </span>
                  </Link>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Nút xem chi tiết hiệu suất Quiz */}
        <Link
          href="/statistics/quiz"
          className="w-full py-2 px-3.5 rounded-xl font-bold text-xs bg-slate-100 hover:bg-slate-200/80 dark:bg-slate-800/80 dark:hover:bg-slate-700 text-[#2D3436] dark:text-slate-100 border border-slate-200/80 dark:border-slate-700/80 transition-all flex items-center justify-center gap-1.5 group shadow-xs shrink-0 mt-auto cursor-pointer"
        >
          <span>Chi tiết Hiệu suất Quiz theo 7 dạng câu hỏi</span>
          <ArrowRight className="w-3.5 h-3.5 text-[#5B8267] dark:text-emerald-400 group-hover:translate-x-0.5 transition-transform" />
        </Link>
      </section>
    </div>
  );
}