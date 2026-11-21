"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Mic,
  Sparkles,
  UserCheck,
  TrendingUp,
  Clock,
  ShieldCheck,
  Activity,
  Waves,
  HelpCircle,
  Volume2,
} from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  XAxis,
  YAxis,
} from "recharts";
import {
  LearnerShadowingProgressDto,
  ShadowingScoreTrendPointDto,
} from "@/types/learner-analytics";
import { ChartConfig, ChartContainer, ChartTooltip } from "@/components/ui/chart";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

interface ShadowingProgressCardProps {
  shadowing: LearnerShadowingProgressDto;
  /** Preview switch exposed when USE_MOCK_DATA === true to test both populated and 0-row DB states */
  showMockToggle?: boolean;
  isEmptyPreview?: boolean;
  onToggleEmptyPreview?: (empty: boolean) => void;
}

const shadowingChartConfig: ChartConfig = {
  overallScore: {
    label: "Tổng điểm",
    color: "#5B8267",
  },
  accuracyScore: {
    label: "Độ chính xác",
    color: "#2E90D9",
  },
  pitchSimilarityScore: {
    label: "Ngữ điệu Pitch",
    color: "#E8A33D",
  },
};

interface ShadowingWeakWord {
  word: string;
  reading?: string;
  meaning: string;
  statsTag: string;
}

const SHADOWING_WEAK_WORDS_MAP: Record<string, ShadowingWeakWord[]> = {
  "sh-01": [
    { word: "ホットコーヒー", reading: "ほっとこーひー", meaning: "cà phê nóng", statsTag: "Lệch Pitch 62đ" },
    { word: "少々お待ちください", reading: "しょうしょう", meaning: "xin vui lòng chờ", statsTag: "Nuốt âm 65đ" },
    { word: "お会計", reading: "おかいけい", meaning: "thanh toán", statsTag: "Lệch Mora 68đ" },
    { word: "かしこまりました", reading: "かしこまりました", meaning: "tôi đã hiểu", statsTag: "Lệch Pitch 71đ" },
  ],
  "sh-02": [
    { word: "天気予報", reading: "てんきよほう", meaning: "dự báo thời tiết", statsTag: "Lệch Pitch 64đ" },
    { word: "降水確率", reading: "こうすいかくりつ", meaning: "xác suất có mưa", statsTag: "Lệch Mora 67đ" },
    { word: "一時的", reading: "いちじてき", meaning: "nhất thời, tạm thời", statsTag: "Nuốt âm 70đ" },
    { word: "気温上昇", reading: "きおんじょうしょう", meaning: "nhiệt độ tăng", statsTag: "Sai trọng âm 72đ" },
  ],
  "sh-03": [
    { word: "キックオフ", reading: "きっくおふ", meaning: "khởi động dự án", statsTag: "Lệch Mora 68đ" },
    { word: "進捗状況", reading: "しんちょくじょうきょう", meaning: "tình hình tiến độ", statsTag: "Lệch Pitch 71đ" },
    { word: "ご担当者", reading: "ごたんとうしゃ", meaning: "người phụ trách", statsTag: "Nuốt âm 74đ" },
    { word: "打ち合わせ", reading: "うちあわせ", meaning: "cuộc họp trao đổi", statsTag: "Lệch Pitch 75đ" },
  ],
  "sh-04": [
    { word: "改札口", reading: "かいさつぐち", meaning: "cửa soát vé", statsTag: "Lệch Pitch 70đ" },
    { word: "乗り換え", reading: "のりかえ", meaning: "chuyển tàu / xe", statsTag: "Lệch Mora 72đ" },
    { word: "突き当たり", reading: "つきあたり", meaning: "cuối đường", statsTag: "Nuốt âm 74đ" },
    { word: "徒歩", reading: "とほ", meaning: "đi bộ", statsTag: "Lệch Pitch 76đ" },
  ],
  "sh-05": [
    { word: "お世話になっております", reading: "おせわになっております", meaning: "cảm ơn vì luôn được giúp đỡ", statsTag: "Nuốt âm 73đ" },
    { word: "よろしくお願い申し上げます", reading: "よろしくおねがいもうしあげます", meaning: "rất mong nhận được sự giúp đỡ", statsTag: "Lệch Pitch 75đ" },
    { word: "恐れ入りますが", reading: "おそれいりますが", meaning: "thật xin lỗi nhưng mà", statsTag: "Lệch Mora 77đ" },
    { word: "失礼いたします", reading: "しつれいいたします", meaning: "tôi xin phép", statsTag: "Lệch Pitch 78đ" },
  ],
  "sh-06": [
    { word: "少々お待ち願えますでしょうか", reading: "しょうしょうおまちねがえますでしょうか", meaning: "xin phiền quý khách chờ máy", statsTag: "Nuốt âm 76đ" },
    { word: "折り返しご連絡いたします", reading: "おりかえしごれんらくいたします", meaning: "tôi sẽ gọi lại sau", statsTag: "Lệch Pitch 78đ" },
    { word: "伝言を承りましょうか", reading: "でんごんをうけたまわりましょうか", meaning: "tôi có thể ghi lại lời nhắn không", statsTag: "Lệch Mora 79đ" },
    { word: "ご都合のよろしい時間", reading: "ごつごうのよろしいじかん", meaning: "thời gian thuận tiện của quý vị", statsTag: "Lệch Pitch 81đ" },
  ],
  "sh-07": [
    { word: "リフレッシュ", reading: "りふれっしゅ", meaning: "thư giãn, làm mới", statsTag: "Lệch Mora 78đ" },
    { word: "予定を立てる", reading: "よていをたてる", meaning: "lên kế hoạch", statsTag: "Lệch Pitch 80đ" },
    { word: "楽しみにしています", reading: "たのしみにしています", meaning: "rất mong đợi", statsTag: "Nuốt âm 82đ" },
    { word: "美術館巡り", reading: "びじゅつかんめぐり", meaning: "dạo quanh bảo tàng mỹ thuật", statsTag: "Lệch Pitch 83đ" },
  ],
};

const DEFAULT_SHADOWING_WEAK_WORDS: ShadowingWeakWord[] = [
  { word: "発音練習", reading: "はつおんれんしゅう", meaning: "luyện tập phát âm", statsTag: "Lệch Pitch 65đ" },
  { word: "抑揚", reading: "よくよう", meaning: "ngữ điệu lên xuống", statsTag: "Nuốt âm 68đ" },
  { word: "高低アクセント", reading: "こうていあくせんと", meaning: "trọng âm cao thấp", statsTag: "Lệch Mora 70đ" },
  { word: "自然なスピード", reading: "しぜんなすぴーど", meaning: "tốc độ tự nhiên", statsTag: "Lệch Pitch 73đ" },
];

function formatRecordedDuration(totalSeconds: number): string {
  if (totalSeconds <= 0) return "0 phút";
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  if (mins === 0) return `${secs} giây`;
  if (secs === 0) return `${mins} phút`;
  return `${mins}p ${secs}s`;
}

function formatShortTimestamp(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  return `${dd}/${mm}`;
}

function formatFullTimestamp(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, "0");
  const min = String(d.getMinutes()).padStart(2, "0");
  return `${hh}:${min} · ${dd}/${mm}/${yyyy}`;
}

function ShadowingTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload: ShadowingScoreTrendPointDto & { shortDate: string } }>;
}) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  const isCurator = row.assessmentType === "CuratorReevaluation";

  return (
    <div className="max-w-[270px] rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm px-3.5 py-2.5 text-xs shadow-lg space-y-2">
      <div className="space-y-1 border-b border-slate-100 dark:border-slate-800 pb-1.5">
        <p className="font-japanese font-bold text-[#2D3436] dark:text-slate-100 leading-snug">
          {row.materialName}
        </p>
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] text-slate-400 tabular-nums">
            {formatShortTimestamp(row.completedAt)}
          </span>
          <span
            className={cn(
              "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border",
              isCurator
                ? "bg-sky-50 dark:bg-sky-950/60 text-[#2E90D9] dark:text-sky-300 border-sky-200/70 dark:border-sky-800/60"
                : "bg-emerald-50 dark:bg-emerald-950/60 text-[#476852] dark:text-emerald-300 border-[#5B8267]/25"
            )}
          >
            {isCurator ? (
              <>
                <UserCheck className="w-3 h-3" />
                Curator chấm lại
              </>
            ) : (
              <>
                <Sparkles className="w-3 h-3" />
                Automated
              </>
            )}
          </span>
        </div>
      </div>

      <div className="space-y-1 tabular-nums">
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
            <span className="w-2 h-2 rounded-full bg-[#5B8267]" />
            Tổng điểm
          </span>
          <span className="font-bold text-[#2D3436] dark:text-white">
            {row.overallScore.toFixed(1)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
            <span className="w-2 h-2 rounded-full bg-[#2E90D9]" />
            Độ chính xác
          </span>
          <span className="font-bold text-[#2D3436] dark:text-white">
            {row.accuracyScore.toFixed(1)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
            <span className="w-2 h-2 rounded-full bg-[#E8A33D]" />
            Ngữ điệu Pitch
          </span>
          <span className="font-bold text-[#2D3436] dark:text-white">
            {row.pitchSimilarityScore.toFixed(1)}
          </span>
        </div>
      </div>
    </div>
  );
}

export function ShadowingProgressCard({
  shadowing,
  showMockToggle = false,
  isEmptyPreview = false,
  onToggleEmptyPreview,
}: ShadowingProgressCardProps) {
  const trendData = useMemo(
    () =>
      shadowing.scoreTrend.map((pt) => ({
        ...pt,
        shortDate: formatShortTimestamp(pt.completedAt),
      })),
    [shadowing.scoreTrend]
  );

  const isEmpty = shadowing.assessedAttempts === 0;

  // State chọn hoặc hover vào một phiên luyện nói
  const defaultSelectedId = useMemo(() => {
    return trendData[trendData.length - 1]?.attemptId || "";
  }, [trendData]);

  const [selectedAttemptId, setSelectedAttemptId] = useState<string>(defaultSelectedId);

  // Thẻ 2 bên phải CHỈ thay đổi khi người dùng CLICK chọn phiên luyện nói trên biểu đồ (không đổi khi hover)
  const activeAttemptId = selectedAttemptId || defaultSelectedId;
  const activeItem = useMemo(() => {
    return trendData.find((d) => d.attemptId === activeAttemptId) || trendData[trendData.length - 1] || null;
  }, [trendData, activeAttemptId]);

  // Bóc tách tên tiếng Nhật và phần dịch nghĩa tiếng Việt nếu tiêu đề có ngoặc đơn
  const { jpTitle, viSubtitle } = useMemo(() => {
    if (!activeItem?.materialName) return { jpTitle: "", viSubtitle: null };
    const match = activeItem.materialName.match(/^([^(]+)(?:\s*\((.+)\))?$/);
    return {
      jpTitle: match ? match[1].trim() : activeItem.materialName,
      viSubtitle: match && match[2] ? match[2].trim() : null,
    };
  }, [activeItem]);

  const isCurator = activeItem?.assessmentType === "CuratorReevaluation";

  // Phân tích tương quan giữa Độ chính xác và Ngữ điệu Pitch
  const pitchDelta = activeItem ? activeItem.pitchSimilarityScore - activeItem.accuracyScore : 0;

  // Top 4 từ / âm tiết cần cải thiện phát âm theo từng phiên
  const weakPronunciationWords = useMemo(() => {
    if (!activeItem?.attemptId) return DEFAULT_SHADOWING_WEAK_WORDS;
    return SHADOWING_WEAK_WORDS_MAP[activeItem.attemptId] || DEFAULT_SHADOWING_WEAK_WORDS;
  }, [activeItem?.attemptId]);

  // Trạng thái trống (0 dòng dữ liệu)
  if (isEmpty) {
    return (
      <section className="rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-xs flex flex-col gap-5">
        <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="text-base font-bold text-[#2D3436] dark:text-slate-100 flex items-center gap-2">
              <Mic className="w-5 h-5 text-[#5B8267]" />
              <span>Tiến độ Shadowing & Luyện phát âm</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Theo dõi điểm phát âm tổng thể, độ chính xác và tương đồng ngữ điệu Pitch
            </p>
          </div>

          {showMockToggle && onToggleEmptyPreview && (
            <div
              role="group"
              aria-label="Chuyển đổi trạng thái mẫu Shadowing"
              className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700 text-[11px]"
            >
              <button
                type="button"
                onClick={() => onToggleEmptyPreview(false)}
                className="px-2.5 py-1 rounded-md font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
              >
                Có dữ liệu
              </button>
              <button
                type="button"
                onClick={() => onToggleEmptyPreview(true)}
                className="px-2.5 py-1 rounded-md font-semibold bg-white dark:bg-slate-900 text-[#5B8267] dark:text-emerald-400 shadow-xs cursor-pointer"
              >
                Trống (0 dòng)
              </button>
            </div>
          )}
        </div>

        <div className="flex-1 flex flex-col items-center justify-center text-center py-12 px-4 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/50 border border-dashed border-slate-200 dark:border-slate-800">
          <div className="w-12 h-12 rounded-full bg-[#5B8267]/10 dark:bg-emerald-950/60 flex items-center justify-center mb-3.5">
            <Mic className="w-5 h-5 text-[#5B8267] dark:text-emerald-400" />
          </div>
          <h3 className="text-sm font-bold text-[#2D3436] dark:text-slate-100">
            Chưa có phiên Shadowing nào được chấm điểm
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 max-w-sm leading-relaxed">
            Hoàn thành lượt luyện nói đầu tiên để theo dõi xu hướng tổng điểm, độ chính xác phát âm và ngữ điệu Pitch theo thời gian.
          </p>
          <Link
            href="/shadowing"
            className="mt-5 inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-xl bg-[#5B8267] hover:bg-[#476852] text-white text-xs font-bold transition-colors cursor-pointer"
          >
            <span>Khám phá phiên Shadowing</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </section>
    );
  }

  // Trạng thái có dữ liệu: Tách thành 2 THẺ RIÊNG BIỆT đặt cạnh nhau
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
      {/* THẺ 1: CỘT TRÁI (7 phần) - Biểu đồ xu hướng 3 trục phát âm */}
      <section className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-xs flex flex-col justify-between gap-4">
        <div className="space-y-4">
          {/* Header Thẻ 1 */}
          <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-base font-bold text-[#2D3436] dark:text-slate-100 flex items-center gap-2">
                <Mic className="w-5 h-5 text-[#5B8267]" />
                <span>Tiến độ Shadowing & Luyện phát âm</span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Theo dõi xu hướng 3 trục: Tổng điểm, Độ chính xác & Ngữ điệu Pitch
              </p>
            </div>

            {showMockToggle && onToggleEmptyPreview && (
              <div
                role="group"
                aria-label="Chuyển đổi trạng thái mẫu Shadowing"
                className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700 text-[11px]"
              >
                <button
                  type="button"
                  onClick={() => onToggleEmptyPreview(false)}
                  className={cn(
                    "px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer",
                    !isEmptyPreview
                      ? "bg-white dark:bg-slate-900 text-[#5B8267] dark:text-emerald-400 shadow-xs"
                      : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                  )}
                >
                  Có dữ liệu
                </button>
                <button
                  type="button"
                  onClick={() => onToggleEmptyPreview(true)}
                  className={cn(
                    "px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer",
                    isEmptyPreview
                      ? "bg-white dark:bg-slate-900 text-[#5B8267] dark:text-emerald-400 shadow-xs"
                      : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                  )}
                >
                  Trống (0 dòng)
                </button>
              </div>
            )}
          </div>

          {/* 3 Mini KPIs Strip */}
          <div className="grid grid-cols-3 gap-2.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800 p-3 text-xs tabular-nums">
            <div>
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block">
                Lượt đã chấm
              </span>
              <div className="flex items-baseline gap-1 mt-0.5">
                <span className="font-extrabold text-base text-[#2D3436] dark:text-white">
                  {shadowing.assessedAttempts}
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  / {shadowing.totalAttempts} lượt
                </span>
              </div>
              <span className="text-[10px] text-slate-400 block mt-0.5">
                Tỷ lệ hoàn tất {Math.round((shadowing.assessedAttempts / Math.max(1, shadowing.totalAttempts)) * 100)}%
              </span>
            </div>

            <div className="border-l border-slate-200/80 dark:border-slate-800 pl-3">
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block truncate">
                Tổng thời gian luyện tập
              </span>
              <div className="mt-0.5">
                <span className="font-extrabold text-base text-[#5B8267] dark:text-emerald-400">
                  {formatRecordedDuration(shadowing.totalRecordedSeconds)}
                </span>
              </div>
              <span className="text-[10px] text-slate-400 block mt-0.5">
                Thời lượng nói thực tế
              </span>
            </div>

            <div className="border-l border-slate-200/80 dark:border-slate-800 pl-3">
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block truncate">
                Tỷ lệ bỏ qua
              </span>
              <div className="flex items-baseline gap-1 mt-0.5">
                <span className="font-extrabold text-base text-[#2E90D9] dark:text-sky-400">
                  {shadowing.skipRate.toFixed(1)}%
                </span>
              </div>
              <span className="text-[10px] text-slate-400 block mt-0.5">
                {shadowing.skippedLinesCount}/{shadowing.totalLinesSubmitted} câu thoại
              </span>
            </div>
          </div>

          {/* Legend 3 trục phát âm */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 pt-1">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#5B8267]" />
              Tổng điểm{" "}
              <strong className="tabular-nums text-[#2D3436] dark:text-white">
                ({shadowing.averageOverallScore?.toFixed(1) ?? "—"})
              </strong>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#2E90D9]" />
              Độ chính xác{" "}
              <strong className="tabular-nums text-[#2D3436] dark:text-white">
                ({shadowing.averageAccuracyScore?.toFixed(1) ?? "—"})
              </strong>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#E8A33D]" />
              Ngữ điệu Pitch{" "}
              <strong className="tabular-nums text-[#2D3436] dark:text-white">
                ({shadowing.averagePitchSimilarityScore?.toFixed(1) ?? "—"})
              </strong>
            </span>
          </div>

          {/* Multi-Line Chart: 3 Lines có tương tác Click chọn phiên */}
          <ChartContainer config={shadowingChartConfig} className="h-[270px] w-full">
            <LineChart
              data={trendData}
              margin={{ top: 12, right: 12, left: -18, bottom: 6 }}
              onClick={(state) => {
                const payload = state?.activePayload?.[0]?.payload as (ShadowingScoreTrendPointDto & { shortDate: string }) | undefined;
                if (payload?.attemptId) {
                  setSelectedAttemptId(payload.attemptId);
                }
              }}
            >
              {/* Lưới tọa độ rõ nét: cả đường dóng ngang và dóng dọc */}
              <CartesianGrid
                strokeDasharray="4 4"
                vertical={true}
                className="stroke-slate-300 dark:stroke-slate-700"
              />
              <XAxis
                dataKey="shortDate"
                tickLine={{ stroke: "#94A3B8", strokeOpacity: 0.4 }}
                axisLine={{ stroke: "#94A3B8", strokeOpacity: 0.4 }}
                tick={{ fontSize: 11 }}
                dy={4}
              />
              <YAxis
                domain={[50, 100]}
                tickLine={{ stroke: "#94A3B8", strokeOpacity: 0.4 }}
                axisLine={{ stroke: "#94A3B8", strokeOpacity: 0.4 }}
                tick={{ fontSize: 11 }}
                tickFormatter={(v) => `${v}`}
              />

              {/* Đường chỉ mốc chuẩn 80 điểm */}
              <ReferenceLine
                y={80}
                stroke="#5B8267"
                strokeDasharray="5 5"
                strokeWidth={1.5}
                strokeOpacity={0.8}
                label={{
                  value: "Mốc chuẩn (80đ)",
                  position: "insideTopRight",
                  fill: "#5B8267",
                  fontSize: 10,
                  fontWeight: "bold",
                }}
              />

              {/* Đường chỉ dóng chuột (Cursor Guideline) khi rê chuột vào chart */}
              <ChartTooltip
                cursor={{
                  stroke: "#5B8267",
                  strokeWidth: 1.5,
                  strokeDasharray: "4 4",
                  strokeOpacity: 0.9,
                }}
                content={<ShadowingTooltip />}
              />

              {/* 1. Đường Tổng điểm (Matcha green) */}
              <Line
                type="monotone"
                dataKey="overallScore"
                name="Tổng điểm"
                stroke="#5B8267"
                strokeWidth={3}
                dot={(props) => {
                  const { cx, cy, payload } = props as {
                    cx?: number;
                    cy?: number;
                    payload?: ShadowingScoreTrendPointDto;
                  };
                  if (typeof cx !== "number" || typeof cy !== "number") return <g key="empty" />;
                  const isActive = payload?.attemptId === activeAttemptId;
                  return (
                    <circle
                      key={`overall-${payload?.attemptId}`}
                      cx={cx}
                      cy={cy}
                      r={isActive ? 6.5 : 4}
                      fill="#5B8267"
                      stroke="#FFFFFF"
                      strokeWidth={isActive ? 2.5 : 2}
                      className="cursor-pointer transition-all duration-200"
                    />
                  );
                }}
                activeDot={{ r: 7 }}
              />

              {/* 2. Đường Độ chính xác (Blue) */}
              <Line
                type="monotone"
                dataKey="accuracyScore"
                name="Độ chính xác"
                stroke="#2E90D9"
                strokeWidth={2.5}
                dot={(props) => {
                  const { cx, cy, payload } = props as {
                    cx?: number;
                    cy?: number;
                    payload?: ShadowingScoreTrendPointDto;
                  };
                  if (typeof cx !== "number" || typeof cy !== "number") return <g key="empty" />;
                  const isActive = payload?.attemptId === activeAttemptId;
                  return (
                    <circle
                      key={`acc-${payload?.attemptId}`}
                      cx={cx}
                      cy={cy}
                      r={isActive ? 6 : 3.5}
                      fill="#2E90D9"
                      stroke="#FFFFFF"
                      strokeWidth={isActive ? 2 : 1.5}
                      className="cursor-pointer transition-all duration-200"
                    />
                  );
                }}
                activeDot={{ r: 5.5 }}
              />

              {/* 3. Đường Ngữ điệu Pitch (Warm Amber) */}
              <Line
                type="monotone"
                dataKey="pitchSimilarityScore"
                name="Ngữ điệu Pitch"
                stroke="#E8A33D"
                strokeWidth={2.5}
                dot={(props) => {
                  const { cx, cy, payload } = props as {
                    cx?: number;
                    cy?: number;
                    payload?: ShadowingScoreTrendPointDto;
                  };
                  if (typeof cx !== "number" || typeof cy !== "number") return <g key="empty" />;
                  const isActive = payload?.attemptId === activeAttemptId;
                  return (
                    <circle
                      key={`pitch-${payload?.attemptId}`}
                      cx={cx}
                      cy={cy}
                      r={isActive ? 6 : 3.5}
                      fill="#E8A33D"
                      stroke="#FFFFFF"
                      strokeWidth={isActive ? 2 : 1.5}
                      className="cursor-pointer transition-all duration-200"
                    />
                  );
                }}
                activeDot={{ r: 5.5 }}
              />
            </LineChart>
          </ChartContainer>
        </div>

        {/* Dải tóm tắt phương thức thẩm định & Điều hướng nhanh */}
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-slate-400">Các phiên gần nhất:</span>
            {trendData.slice(-3).map((pt) => {
              const isCuratorItem = pt.assessmentType === "CuratorReevaluation";
              const isItemActive = pt.attemptId === activeAttemptId;
              return (
                <button
                  key={pt.attemptId}
                  type="button"
                  onClick={() => setSelectedAttemptId(pt.attemptId)}
                  className={cn(
                    "inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-semibold border transition-all cursor-pointer",
                    isItemActive
                      ? "ring-2 ring-[#5B8267]/40 shadow-xs"
                      : "opacity-85 hover:opacity-100",
                    isCuratorItem
                      ? "bg-sky-50 dark:bg-sky-950/50 text-[#2E90D9] dark:text-sky-300 border-sky-200/70 dark:border-sky-800/60"
                      : "bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-slate-700"
                  )}
                >
                  <span>{pt.shortDate}</span>
                  <span className="opacity-60">·</span>
                  <span>{isCuratorItem ? "Curator" : "AI Auto"}</span>
                </button>
              );
            })}
          </div>

          <Link
            href="/shadowing"
            className="font-bold text-[#5B8267] dark:text-emerald-400 hover:underline inline-flex items-center gap-1 shrink-0 cursor-pointer"
          >
            <span>Vào phòng Shadowing</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </section>

      {/* THẺ 2: CỘT PHẢI (5 phần) - Dữ liệu chứng minh & Phân tích phát âm */}
      {activeItem && (
        <section className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-xs flex flex-col justify-between gap-5">
          <div className="space-y-5">
            {/* Header Thẻ 2: Tên thẻ riêng biệt + Thời gian + Huy hiệu trạng thái */}
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Volume2 className="w-5 h-5 text-[#5B8267] dark:text-emerald-400 shrink-0" />
                  <h3 className="text-base font-bold text-[#2D3436] dark:text-slate-100">
                    Chi tiết phiên luyện nói
                  </h3>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed truncate">
                  <span className="font-semibold text-slate-700 dark:text-slate-200 font-japanese">{jpTitle}</span>
                  {viSubtitle && <span> ({viSubtitle})</span>}
                  <span className="text-slate-400"> · Hoàn thành: {formatFullTimestamp(activeItem.completedAt)}</span>
                </p>
              </div>

              <span
                className={cn(
                  "px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 border",
                  isCurator
                    ? "bg-sky-50 dark:bg-sky-950/60 text-[#2E90D9] dark:text-sky-300 border-sky-200/70 dark:border-sky-800/60"
                    : "bg-emerald-50 dark:bg-emerald-950/60 text-[#476852] dark:text-emerald-300 border-[#5B8267]/25"
                )}
              >
                {isCurator ? "Curator thẩm định" : "AI Automated"}
              </span>
            </div>

            {/* 2 Khối Dữ Liệu Chứng Minh Thực Tế: Thu nhỏ nằm ngang nhau */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {/* Thẻ 1: Tổng điểm phát âm */}
              <div className="p-2.5 rounded-xl bg-[#5B8267]/10 dark:bg-[#5B8267]/20 border border-[#5B8267]/20 flex flex-col justify-between gap-1.5">
                <div>
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200">
                    <span className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#5B8267] dark:text-emerald-400" />
                      <span>Tổng điểm phát âm</span>
                    </span>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 font-normal">
                      Thang 100đ
                    </span>
                  </div>

                  <div className="flex items-baseline gap-1 mt-1">
                    <span
                      className={cn(
                        "text-xl sm:text-2xl font-bold tabular-nums tracking-tight",
                        activeItem.overallScore >= 80
                          ? "text-[#5B8267] dark:text-emerald-400"
                          : "text-rose-600 dark:text-rose-400"
                      )}
                    >
                      {activeItem.overallScore.toFixed(1)}đ
                    </span>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                    <div
                      className={cn(
                        "h-full rounded-full transition-all duration-300",
                        activeItem.overallScore >= 80 ? "bg-[#5B8267]" : "bg-rose-500"
                      )}
                      style={{ width: `${Math.min(100, activeItem.overallScore)}%` }}
                    />
                  </div>
                  <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                    {activeItem.overallScore >= 85
                      ? "Rất xuất sắc"
                      : activeItem.overallScore >= 75
                      ? "Ổn định (Đạt chuẩn giao tiếp)"
                      : "Cần cải thiện ngữ điệu"}
                  </p>
                </div>
              </div>

              {/* Thẻ 2: Ngữ điệu Pitch & Độ chính xác */}
              <div className="p-2.5 rounded-xl bg-blue-50/60 dark:bg-blue-950/30 border border-blue-200/60 dark:border-blue-900/40 flex flex-col justify-between gap-1.5">
                <div>
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200">
                    <span className="flex items-center gap-1.5">
                      <Waves className="w-3.5 h-3.5 text-[#2E90D9] dark:text-sky-400" />
                      <span>Độ khớp cao độ Pitch</span>
                    </span>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 font-normal">
                      Chính xác: {activeItem.accuracyScore.toFixed(0)}đ
                    </span>
                  </div>

                  <div className="flex items-baseline gap-1 mt-1">
                    <span
                      className={cn(
                        "text-xl sm:text-2xl font-bold tabular-nums tracking-tight",
                        activeItem.pitchSimilarityScore >= 75
                          ? "text-[#2E90D9] dark:text-sky-400"
                          : "text-amber-600 dark:text-amber-400"
                      )}
                    >
                      {activeItem.pitchSimilarityScore.toFixed(1)}đ
                    </span>
                    <span className="text-xs text-slate-400">Pitch Accent</span>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[10px]">
                  <span
                    className={cn(
                      "font-bold px-1.5 py-0.5 rounded-sm",
                      pitchDelta >= 0
                        ? "bg-emerald-100 dark:bg-emerald-950/60 text-[#476852] dark:text-emerald-300"
                        : "bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300"
                    )}
                  >
                    {pitchDelta >= 0
                      ? `Pitch nhỉnh hơn +${pitchDelta.toFixed(1)}đ`
                      : `Lệch Pitch ${pitchDelta.toFixed(1)}đ`}
                  </span>
                  <span className="text-slate-400 font-medium">
                    {activeItem.pitchSimilarityScore >= 80 ? "Ngữ điệu chuẩn" : "Cần luyện Pitch"}
                  </span>
                </div>
              </div>
            </div>

            {/* Khối Top từ cần cải thiện phát âm */}
            <div className="space-y-2 pt-0.5">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-200">
                <span className="flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                  <span>Top từ cần cải thiện phát âm</span>
                </span>
              </div>

              <div className="space-y-1.5">
                {weakPronunciationWords.slice(0, 4).map((item, idx) => (
                  <div
                    key={`${activeItem.attemptId}-${idx}`}
                    className="p-2 rounded-xl bg-slate-50/90 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3"
                  >
                    {/* Số thứ tự & Từ vựng */}
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={cn(
                          "w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-extrabold shrink-0",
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
                          <span className="font-bold text-sm text-slate-900 dark:text-white font-japanese leading-tight">
                            {item.word}
                          </span>
                          {item.reading && (
                            <span className="text-xs text-slate-400 font-japanese leading-tight">
                              ({item.reading})
                            </span>
                          )}
                        </div>
                        <p className="text-[11.5px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {item.meaning}
                        </p>
                      </div>
                    </div>

                    {/* Badge lỗi phát âm */}
                    <span className="px-2 py-0.5 rounded-md text-[10.5px] font-bold shrink-0 tabular-nums bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200/70 dark:border-rose-900/50">
                      {item.statsTag}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Nút xem thống kê chi tiết tiến độ Shadowing & Luyện phát âm (giống phần trên của Quiz) */}
          <Link
            href="/analytics/shadowing"
            className="w-full py-2.5 px-4 rounded-xl font-bold text-xs bg-slate-100 hover:bg-slate-200/80 dark:bg-slate-800/80 dark:hover:bg-slate-700 text-[#2D3436] dark:text-slate-100 border border-slate-200/80 dark:border-slate-700/80 transition-all flex items-center justify-center gap-2 group shadow-xs shrink-0 mt-auto cursor-pointer"
          >
            <span>Xem thống kê chi tiết tiến độ Shadowing & Luyện phát âm</span>
            <ArrowRight className="w-3.5 h-3.5 text-[#5B8267] dark:text-emerald-400 group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </section>
      )}
    </div>
  );
}