"use client";

import React, { useState, useMemo, useCallback } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  Check,
  Clock,
  Flame,
  Play,
  TrendingUp,
  Video,
  Volume2,
} from "lucide-react";
import { SavedSrsWord } from "@/types/srs";
import { SavedItemScheduleDto } from "@/types/srs-api";
import { srsApi } from "@/api/srs.api";
import { evaluateWordDueStatus } from "@/lib/srs-mapper";
import { buildTimelineFromBackendSchedule } from "@/lib/srs-word-history";
import { formatVideoLessonTitle } from "@/services/video-thumbnail-service";
import { markSrsInternalNavigation } from "@/lib/srs-page-size-cache";
import { cn } from "@/lib/utils";

type ChartMetric = "interval" | "quality" | "repetition";

function formatShortDate(dateStr: string): string {
  try {
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return dateStr;
    const now = new Date();
    const isToday =
      d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth() &&
      d.getDate() === now.getDate();
    const hh = String(d.getHours()).padStart(2, "0");
    const mm = String(d.getMinutes()).padStart(2, "0");
    if (isToday) return `Hôm nay, ${hh}:${mm}`;
    const dd = String(d.getDate()).padStart(2, "0");
    const mo = String(d.getMonth() + 1).padStart(2, "0");
    return `${dd}/${mo} ${hh}:${mm}`;
  } catch {
    return dateStr;
  }
}

interface SrsSpotlightFlipCardProps {
  item: SavedSrsWord;
  isSelected: boolean;
  onToggleSelect: (id: string) => void;
  onPreviewVideo: (word: SavedSrsWord) => void;
  onFlipChange?: (flipped: boolean) => void;
}

export const SrsSpotlightFlipCard: React.FC<SrsSpotlightFlipCardProps> = ({
  item,
  isSelected,
  onToggleSelect,
  onPreviewVideo,
  onFlipChange,
}) => {
  const [isFlipped, setIsFlipped] = useState(false);
  const [chartMetric, setChartMetric] = useState<ChartMetric>("interval");
  const [scheduleData, setScheduleData] = useState<SavedItemScheduleDto | null>(null);
  const [hasFetchedSchedule, setHasFetchedSchedule] = useState(false);
  const [isLoadingSchedule, setIsLoadingSchedule] = useState(false);
  const [scheduleError, setScheduleError] = useState<string | null>(null);
  const [activePointIndex, setActivePointIndex] = useState<number | null>(null);

  const loadSchedule = useCallback(async () => {
    setIsLoadingSchedule(true);
    setScheduleError(null);
    try {
      const data = await srsApi.getSavedItemSchedule(item.id);
      setScheduleData(data);
      setHasFetchedSchedule(true);
    } catch {
      setScheduleError("Không tải được lịch sử ôn tập từ máy chủ.");
    } finally {
      setIsLoadingSchedule(false);
    }
  }, [item.id]);

  const handleFlipToChart = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setIsFlipped(true);
    onFlipChange?.(true);
    if (!hasFetchedSchedule && !isLoadingSchedule) {
      loadSchedule();
    }
  };

  const handleFlipToFront = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setIsFlipped(false);
    onFlipChange?.(false);
    setActivePointIndex(null);
  };

  const dueEval = evaluateWordDueStatus(item);
  const isOverdue = dueEval.isOverdue;
  const isDueToday = dueEval.isDueToday;
  const lessonTitle = formatVideoLessonTitle(item.videoTitle).displayTitle;

  const borderTheme = isOverdue
    ? "border-rose-300 dark:border-rose-800/80 bg-rose-50/20 dark:bg-rose-950/10"
    : isDueToday
    ? "border-amber-300 dark:border-amber-800/80 bg-amber-50/20 dark:bg-amber-950/10"
    : "border-sky-200/90 dark:border-sky-800/70 bg-sky-50/15 dark:bg-sky-950/10";

  const statusBadge = isOverdue ? (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 whitespace-nowrap shrink-0">
      <AlertTriangle className="w-3 h-3 text-rose-500" />
      <span>{dueEval.dueText}</span>
    </span>
  ) : isDueToday ? (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 whitespace-nowrap shrink-0">
      <Flame className="w-3 h-3 fill-amber-500 text-amber-500" />
      <span>Tới hạn</span>
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-sky-100/80 dark:bg-sky-950/60 text-[#2E90D9] dark:text-sky-300 border border-sky-200 dark:border-sky-800 whitespace-nowrap shrink-0">
      <Clock className="w-3 h-3 text-[#2E90D9] dark:text-sky-400" />
      <span>{dueEval.dueText}</span>
    </span>
  );

  // Xây dựng dữ liệu biểu đồ đường giống hệt trang Chi tiết (/srs/detail/[id]) từ BE schedule
  const graphPoints = useMemo(() => {
    if (!scheduleData) return [];
    const variation = buildTimelineFromBackendSchedule(item, scheduleData);
    const list = [...variation.events].reverse();
    if (list.length === 0) return [];

    return list.map((ev, idx) => {
      let score = 0;
      let displayValue = "";
      if (chartMetric === "interval") {
        score = ev.newIntervalDays;
        displayValue = `${score}d`;
      } else if (chartMetric === "repetition") {
        score = ev.repetitions ?? 0;
        displayValue = `${score} lần`;
      } else {
        score = ev.quality ?? (ev.isPositive ? 4 : 1);
        displayValue =
          score >= 5
            ? "Xuất sắc"
            : score === 4
            ? "Nhớ tốt"
            : score === 3
            ? "Do dự"
            : "Quên";
      }

      return {
        id: ev.id,
        score,
        displayValue,
        label:
          ev.source === "quiz"
            ? `Quiz #${ev.reviewNumber ?? idx + 1}`
            : ev.source === "flashcard"
            ? `Thẻ #${ev.reviewNumber ?? idx + 1}`
            : `Lần #${ev.reviewNumber ?? idx + 1}`,
        source: ev.source,
        date: formatShortDate(ev.timestamp),
      };
    });
  }, [item, scheduleData, chartMetric]);

  // Tọa độ SVG cho biểu đồ mặt sau (tận dụng trọn chiều cao thẻ đơn ~185px)
  const svgWidth = 440;
  const svgHeight = 168;
  const paddingX = 44;
  const paddingTop = 22;
  const paddingBottom = 26;
  const plotWidth = svgWidth - paddingX * 2;
  const plotHeight = svgHeight - paddingTop - paddingBottom;

  const { coords, pathD, areaD, minVal, valRange, unitLabel, gridValues } = useMemo(() => {
    const pointsCount = Math.max(1, graphPoints.length);
    let minV = 0;
    let maxV = 5;
    let unit = "";
    let grids: number[] = [5, 4, 3, 1];

    if (chartMetric === "quality") {
      minV = 1;
      maxV = 5;
      unit = "";
      grids = [5, 4, 3, 1];
    } else if (chartMetric === "repetition") {
      minV = 0;
      const maxRep = Math.max(1, ...graphPoints.map((p) => p.score));
      const ceiling = Math.max(4, maxRep <= 4 ? 4 : Math.ceil(maxRep * 1.25));
      maxV = ceiling;
      unit = " lần";
      grids = Array.from(
        new Set([
          ceiling,
          Math.round(ceiling * 0.75),
          Math.round(ceiling * 0.5),
          Math.round(ceiling * 0.25),
          0,
        ])
      ).sort((a, b) => b - a);
    } else {
      minV = 0;
      const maxDay = Math.max(1, ...graphPoints.map((p) => p.score));
      const ceiling =
        maxDay <= 6
          ? 7
          : maxDay <= 14
          ? 16
          : maxDay <= 25
          ? 30
          : Math.ceil(maxDay * 1.2);
      const step = ceiling / 4;
      maxV = ceiling;
      unit = "d";
      grids = Array.from(
        new Set([
          Math.round(ceiling),
          Math.round(step * 3),
          Math.round(step * 2),
          Math.round(step * 1),
          0,
        ])
      ).sort((a, b) => b - a);
    }

    const range = Math.max(0.001, maxV - minV);
    const pts = graphPoints.map((pt, idx) => {
      const x =
        pointsCount === 1
          ? svgWidth / 2
          : paddingX + (idx / (pointsCount - 1)) * plotWidth;
      const clampedScore = Math.max(minV, Math.min(maxV, pt.score));
      const ratio = (clampedScore - minV) / range;
      const y = paddingTop + plotHeight - ratio * plotHeight;
      return { ...pt, x, y };
    });

    const pD =
      pts.length === 0
        ? ""
        : pts.length === 1
        ? `M ${paddingX} ${pts[0].y} L ${svgWidth - paddingX} ${pts[0].y}`
        : pts.reduce((acc, pt, i) => {
            if (i === 0) return `M ${pt.x} ${pt.y}`;
            const prev = pts[i - 1];
            const cx1 = prev.x + (pt.x - prev.x) / 2;
            const cy1 = prev.y;
            const cx2 = prev.x + (pt.x - prev.x) / 2;
            const cy2 = pt.y;
            return `${acc} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${pt.x} ${pt.y}`;
          }, "");

    const aD =
      pts.length === 0
        ? ""
        : pts.length === 1
        ? `M ${paddingX} ${pts[0].y} L ${svgWidth - paddingX} ${pts[0].y} L ${
            svgWidth - paddingX
          } ${paddingTop + plotHeight} L ${paddingX} ${paddingTop + plotHeight} Z`
        : `${pD} L ${pts[pts.length - 1].x} ${paddingTop + plotHeight} L ${pts[0].x} ${
            paddingTop + plotHeight
          } Z`;

    return {
      coords: pts,
      pathD: pD,
      areaD: aD,
      minVal: minV,
      valRange: range,
      unitLabel: unit,
      gridValues: grids,
    };
  }, [graphPoints, chartMetric, plotWidth, plotHeight]);

  const gradId = `spotlight-chart-grad-${item.id.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const showReading = Boolean(item.reading && item.reading !== item.word);

  return (
    <div className="relative min-w-0 h-full min-h-[210px]" style={{ perspective: "1000px" }}>
      <div
        className="relative w-full h-full transition-transform duration-500 ease-out"
        style={{
          transformStyle: "preserve-3d",
          transform: isFlipped ? "rotateY(180deg)" : "rotateY(0deg)",
        }}
      >
        {/* ═══════════════ MẶT TRƯỚC: THẺ SPOTLIGHT 1 TỪ TRỌNG TÂM ═══════════════ */}
        <div
          onClick={handleFlipToChart}
          title="Bấm vào thẻ để lật xem biểu đồ"
          style={{ backfaceVisibility: "hidden" }}
          className={cn(
            "relative w-full h-full min-w-0 rounded-2xl border-2 p-3.5 sm:p-4 flex flex-col justify-between gap-3 transition-all cursor-pointer shadow-2xs hover:shadow-md group overflow-hidden select-none",
            isSelected
              ? "!border-[#5B8267] dark:!border-emerald-500 bg-[#5B8267]/5 dark:bg-emerald-950/20 shadow-xs"
              : borderTheme,
            isFlipped ? "pointer-events-none" : "pointer-events-auto"
          )}
        >
          {/* Hàng Đỉnh: Ô Checkbox chọn từ (trái) + Badge hạn ôn (phải) */}
          <div className="flex items-center justify-between gap-2 shrink-0">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleSelect(item.id);
              }}
              className={cn(
                "inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg border transition-all cursor-pointer group/chk",
                isSelected
                  ? "bg-[#5B8267]/15 border-[#5B8267]/60 text-[#5B8267] dark:text-emerald-400 font-bold shadow-2xs"
                  : "bg-white/80 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-[#5B8267]"
              )}
              title={isSelected ? "Bỏ chọn từ này" : "Bấm vào ô này để chọn ôn từ vựng"}
            >
              <span
                className={cn(
                  "w-3.5 h-3.5 rounded flex items-center justify-center transition-colors shrink-0",
                  isSelected
                    ? "bg-[#5B8267] text-white"
                    : "border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 group-hover/chk:border-[#5B8267]"
                )}
              >
                {isSelected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
              </span>
              <span className="text-[11px] font-semibold">
                {isSelected ? "Đã chọn ôn" : "Chọn để ôn"}
              </span>
            </button>

            {statusBadge}
          </div>

          {/* Thân Ngang: Kanji + Reading + Loa + Nghĩa + Video bài học (Trái) | Video Thumbnail 16:9 lớn (Phải) */}
          <div className="flex-1 min-h-0 flex items-center justify-between gap-3.5">
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="space-y-0.5">
                {showReading && (
                  <p className="text-xs font-semibold font-japanese text-[#5B8267] dark:text-emerald-400 truncate">
                    {item.reading}
                  </p>
                )}
                <div className="flex items-center gap-2">
                  <h3
                    className="text-2xl sm:text-[26px] font-black font-japanese text-slate-900 dark:text-white leading-tight truncate"
                    title={item.word}
                  >
                    {item.word}
                  </h3>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (typeof window !== "undefined" && "speechSynthesis" in window) {
                        window.speechSynthesis.cancel();
                        const u = new SpeechSynthesisUtterance(item.word);
                        u.lang = "ja-JP";
                        u.rate = 0.85;
                        window.speechSynthesis.speak(u);
                      }
                    }}
                    className="w-7 h-7 rounded-lg bg-[#5B8267]/12 hover:bg-[#5B8267] text-[#5B8267] hover:text-white dark:bg-emerald-500/20 dark:text-emerald-400 dark:hover:bg-emerald-600 dark:hover:text-white flex items-center justify-center transition-all shrink-0 cursor-pointer"
                    title="Nghe phát âm"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <p
                className="text-xs sm:text-[13px] text-slate-700 dark:text-slate-200 font-semibold line-clamp-2 leading-snug"
                title={item.meaning}
              >
                {item.meaning}
              </p>

              {lessonTitle && lessonTitle !== "Từ vựng SRS" && (
                <p
                  className="inline-flex items-center gap-1 text-[10.5px] text-slate-500 dark:text-slate-400 truncate max-w-full"
                  title={lessonTitle}
                >
                  <Video className="w-3 h-3 text-[#5B8267] shrink-0" />
                  <span className="truncate">{lessonTitle}</span>
                </p>
              )}
            </div>

            {/* Video Thumbnail 16:9 nổi bật với nút xem trực tiếp */}
            <div
              onClick={(e) => {
                e.stopPropagation();
                onPreviewVideo(item);
              }}
              className="relative w-32 sm:w-40 xl:w-44 aspect-video rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200/90 dark:border-slate-700/80 shrink-0 group/vid cursor-pointer shadow-xs hover:border-[#5B8267] transition-all"
              title={`Xem video bài học: ${lessonTitle}`}
            >
              {item.videoThumbnail ? (
                <img
                  src={item.videoThumbnail}
                  alt=""
                  className="w-full h-full object-cover group-hover/vid:scale-105 transition-transform"
                  onError={(e) => {
                    (e.target as HTMLElement).style.display = "none";
                  }}
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-slate-200 dark:bg-slate-800">
                  <Video className="w-5 h-5 text-slate-400" />
                </div>
              )}
              <div className="absolute inset-0 bg-black/20 group-hover/vid:bg-black/10 transition-colors flex items-center justify-center">
                <div className="w-8 h-8 rounded-full bg-white/95 dark:bg-slate-900/95 group-hover/vid:bg-[#5B8267] text-slate-800 dark:text-slate-100 group-hover/vid:text-white flex items-center justify-center shadow-sm transition-all group-hover/vid:scale-110">
                  <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                </div>
              </div>
              <div className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/75 text-[9.5px] font-mono font-bold text-white backdrop-blur-2xs">
                {item.timestamp || "00:00"}
              </div>
            </div>
          </div>

          {/* Hàng Đáy: Đúng liên tiếp & Sai (trái) + Nút Lật Biểu đồ & Chi tiết (phải) */}
          <div className="pt-2 border-t border-slate-200/60 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0">
            <div className="min-w-0 flex items-center gap-1.5 flex-wrap">
              <span
                className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-[#5B8267]/10 dark:bg-emerald-500/15 text-[#5B8267] dark:text-emerald-400 border border-[#5B8267]/25 whitespace-nowrap shrink-0"
                title={`Số lần làm đúng liên tiếp: ${item.sm2State?.repetitions ?? 0} • Số lần làm sai: ${item.sm2State?.lapses ?? 0}`}
              >
                <span>Đúng liên tiếp: {item.sm2State?.repetitions ?? 0}</span>
                <span className="opacity-40">•</span>
                <span>Sai: {item.sm2State?.lapses ?? 0}</span>
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleFlipToChart}
                className="inline-flex items-center justify-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 hover:bg-[#5B8267]/10 text-[#5B8267] dark:text-emerald-400 border border-[#5B8267]/40 text-[10.5px] font-bold transition-all cursor-pointer shadow-2xs active:scale-95 shrink-0"
                title="Lật thẻ xem biểu đồ tiến trình ghi nhớ"
              >
                <TrendingUp className="w-3 h-3" />
                <span>Biểu đồ</span>
              </button>

              <Link
                href={`/srs/detail/${item.id}`}
                onClick={(e) => {
                  e.stopPropagation();
                  markSrsInternalNavigation();
                }}
                className="inline-flex items-center justify-center gap-1 px-3 py-1 rounded-lg bg-[#5B8267] hover:bg-[#4a6b54] text-white text-[10.5px] font-bold transition-all cursor-pointer shadow-2xs active:scale-95 shrink-0"
                title="Mở trang chi tiết: Biểu đồ biến thiên & Video bài học"
              >
                <Activity className="w-3 h-3" />
                <span>Chi tiết ➔</span>
              </Link>
            </div>
          </div>
        </div>

        {/* ═══════════════ MẶT SAU: BIỂU ĐỒ TIẾN TRÌNH GHI NHỚ (COPY TỪ CHI TIẾT) ═══════════════ */}
        <div
          onClick={handleFlipToFront}
          title="Bấm vào thẻ để lật lại mặt trước"
          style={{
            backfaceVisibility: "hidden",
            transform: "rotateY(180deg)",
          }}
          className={cn(
            "absolute inset-0 w-full h-full min-w-0 rounded-2xl border-2 border-[#5B8267]/50 dark:border-emerald-700/80 bg-white dark:bg-slate-900 p-3 flex flex-col justify-between gap-2 overflow-hidden shadow-sm cursor-pointer select-none",
            isFlipped ? "pointer-events-auto" : "pointer-events-none"
          )}
        >
          {/* Header mặt sau: Từ vựng + 3 tab metric + Nút Chi tiết */}
          <div className="flex items-center justify-between gap-1.5 shrink-0 flex-wrap">
            <div className="flex items-center gap-1.5 min-w-0">
              <div className="w-6 h-6 rounded-lg bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-400 flex items-center justify-center shrink-0">
                <TrendingUp className="w-3.5 h-3.5" />
              </div>
              <span
                className="text-xs sm:text-sm font-black font-japanese text-slate-900 dark:text-white truncate"
                title={`Tiến trình ghi nhớ: ${item.word}`}
              >
                {item.word}
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <div
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-0.5 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 text-[9.5px] font-bold"
              >
                <button
                  type="button"
                  onClick={() => setChartMetric("interval")}
                  className={cn(
                    "px-2 py-0.5 rounded-md transition-all cursor-pointer",
                    chartMetric === "interval"
                      ? "bg-white dark:bg-slate-900 text-[#5B8267] dark:text-emerald-400 shadow-2xs font-extrabold"
                      : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                  )}
                  title="Khoảng cách ôn (ngày)"
                >
                  Ngày
                </button>
                <button
                  type="button"
                  onClick={() => setChartMetric("quality")}
                  className={cn(
                    "px-2 py-0.5 rounded-md transition-all cursor-pointer",
                    chartMetric === "quality"
                      ? "bg-white dark:bg-slate-900 text-[#5B8267] dark:text-emerald-400 shadow-2xs font-extrabold"
                      : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                  )}
                  title="Đánh giá chất lượng"
                >
                  Chất lượng
                </button>
                <button
                  type="button"
                  onClick={() => setChartMetric("repetition")}
                  className={cn(
                    "px-2 py-0.5 rounded-md transition-all cursor-pointer",
                    chartMetric === "repetition"
                      ? "bg-white dark:bg-slate-900 text-[#5B8267] dark:text-emerald-400 shadow-2xs font-extrabold"
                      : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                  )}
                  title="Độ nhớ liên tiếp"
                >
                  Liên tiếp
                </button>
              </div>

              <Link
                href={`/srs/detail/${item.id}`}
                onClick={(e) => {
                  e.stopPropagation();
                  markSrsInternalNavigation();
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#5B8267] hover:bg-[#4a6b54] text-white text-[10px] font-bold transition-all shadow-2xs active:scale-95 shrink-0 cursor-pointer"
                title="Mở toàn bộ trang chi tiết từ vựng và video"
              >
                <Activity className="w-3 h-3" />
                <span>Chi tiết ➔</span>
              </Link>
            </div>
          </div>

          {/* Khung Biểu Đồ SVG (Copy từ /srs/detail/[id]) */}
          <div className="relative flex-1 min-h-0 w-full bg-slate-50/80 dark:bg-slate-950/60 rounded-xl border border-slate-200/80 dark:border-slate-800 p-1.5 overflow-hidden">
            {isLoadingSchedule ? (
              <div className="w-full h-full flex flex-col justify-between p-2 gap-2">
                <div className="w-2/3 h-3 rounded bg-slate-200/80 dark:bg-slate-800 animate-pulse" />
                <div className="flex-1 w-full rounded-lg bg-slate-200/80 dark:bg-slate-800 animate-pulse" />
              </div>
            ) : scheduleError ? (
              <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-center px-3">
                <span className="text-xs text-rose-600 dark:text-rose-400 font-semibold">
                  {scheduleError}
                </span>
                <button
                  type="button"
                  onClick={loadSchedule}
                  className="px-3 py-1 rounded-lg bg-[#5B8267] text-white text-[10.5px] font-bold hover:bg-[#4a6b54] cursor-pointer"
                >
                  Thử lại
                </button>
              </div>
            ) : coords.length === 0 ? (
              <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 text-center px-4 text-slate-400">
                <TrendingUp className="w-6 h-6 text-slate-300 dark:text-slate-600" />
                <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  Chưa có dữ liệu biến thiên
                </p>
                <p className="text-[10.5px] text-slate-400 max-w-xs">
                  Hãy làm bài Quiz hoặc ôn Flashcard để hệ thống bắt đầu ghi nhận lịch sử SM-2.
                </p>
              </div>
            ) : (
              <>
                <svg
                  viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                  className="w-full h-full overflow-visible"
                  preserveAspectRatio="none"
                  onMouseLeave={() => setActivePointIndex(null)}
                >
                  <defs>
                    <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#5B8267" stopOpacity="0.35" />
                      <stop offset="100%" stopColor="#5B8267" stopOpacity="0.02" />
                    </linearGradient>
                  </defs>

                  {/* Đường lưới ngang */}
                  {gridValues.map((val) => {
                    const ratio = (val - minVal) / valRange;
                    const y = paddingTop + plotHeight - ratio * plotHeight;
                    const isBenchmark =
                      chartMetric === "interval"
                        ? val >= 21
                        : chartMetric === "quality"
                        ? val >= 4
                        : val >= 3;
                    return (
                      <g key={`grid-${val}`}>
                        <line
                          x1={paddingX}
                          y1={y}
                          x2={svgWidth - paddingX}
                          y2={y}
                          stroke={isBenchmark ? "#10b981" : "#cbd5e1"}
                          strokeDasharray={isBenchmark ? "4 3" : "2 2"}
                          strokeWidth={isBenchmark ? 1.3 : 0.75}
                          className={isBenchmark ? "opacity-75" : "opacity-45 dark:opacity-20"}
                        />
                        <text
                          x={paddingX - 6}
                          y={y + 3}
                          textAnchor="end"
                          fontSize="8.5"
                          fill={isBenchmark ? "#059669" : "#94a3b8"}
                          fontWeight={isBenchmark ? "bold" : "normal"}
                        >
                          {chartMetric === "quality"
                            ? val >= 5
                              ? "Xuất sắc"
                              : val === 4
                              ? "Nhớ tốt"
                              : val === 3
                              ? "Do dự"
                              : "Quên"
                            : `${val}${unitLabel}`}
                        </text>
                      </g>
                    );
                  })}

                  {/* Vùng Gradient bên dưới đường line */}
                  <path d={areaD} fill={`url(#${gradId})`} />

                  {/* Đường cong Line Chart chính */}
                  <path
                    d={pathD}
                    fill="none"
                    stroke="#5B8267"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />

                  {/* Đường gióng dọc khi rê chuột vào mốc */}
                  {activePointIndex !== null && coords[activePointIndex] && (
                    <line
                      x1={coords[activePointIndex].x}
                      y1={paddingTop}
                      x2={coords[activePointIndex].x}
                      y2={paddingTop + plotHeight}
                      stroke="#5B8267"
                      strokeDasharray="3 3"
                      strokeWidth="1.2"
                      className="opacity-75 dark:opacity-85 pointer-events-none"
                    />
                  )}

                  {/* Các điểm dữ liệu */}
                  {coords.map((pt, idx) => {
                    const isHovered = activePointIndex === idx;
                    const pointColor =
                      pt.source === "quiz"
                        ? "#5B8267"
                        : pt.source === "flashcard"
                        ? "#2E90D9"
                        : "#64748b";

                    return (
                      <g
                        key={`pt-${pt.id}-${idx}`}
                        className="pointer-events-none"
                      >
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={isHovered ? "5.5" : "3.8"}
                          fill={pointColor}
                          stroke="#ffffff"
                          strokeWidth={isHovered ? "2.2" : "1.8"}
                          className="transition-all duration-150"
                        />

                        {(coords.length <= 8 || isHovered || idx === coords.length - 1) && (
                          <text
                            x={pt.x}
                            y={Math.max(11, pt.y - 7)}
                            textAnchor="middle"
                            fontSize="9"
                            fontFamily="monospace"
                            fontWeight="bold"
                            fill={isHovered ? "#5B8267" : "#334155"}
                            className="dark:fill-slate-200 select-none transition-colors duration-150"
                          >
                            {pt.displayValue}
                          </text>
                        )}

                        {(coords.length <= 7 || idx === 0 || idx === coords.length - 1 || isHovered) && (
                          <text
                            x={pt.x}
                            y={svgHeight - 8}
                            textAnchor="middle"
                            fontSize="8.5"
                            fontWeight="700"
                            fill={isHovered ? "#0f172a" : "#64748b"}
                            className="dark:fill-slate-300 select-none transition-colors duration-150"
                          >
                            {pt.label}
                          </text>
                        )}
                      </g>
                    );
                  })}

                  {/* Vùng cảm ứng theo cột rộng rãi để rê chuột lướt êm ái */}
                  {coords.map((pt, idx) => {
                    const pointsCount = coords.length;
                    const bandWidth =
                      pointsCount > 1 ? plotWidth / (pointsCount - 1) : plotWidth;
                    const bandX =
                      pointsCount > 1
                        ? idx === 0
                          ? 0
                          : pt.x - bandWidth / 2
                        : 0;
                    const actualWidth =
                      pointsCount > 1
                        ? idx === 0
                          ? paddingX + bandWidth / 2
                          : idx === pointsCount - 1
                          ? svgWidth - (pt.x - bandWidth / 2)
                          : bandWidth
                        : svgWidth;

                    return (
                      <rect
                        key={`hit-band-${idx}`}
                        x={bandX}
                        y={0}
                        width={actualWidth}
                        height={svgHeight}
                        fill="transparent"
                        className="cursor-crosshair"
                        onMouseEnter={() => setActivePointIndex(idx)}
                      />
                    );
                  })}
                </svg>

                {/* Tooltip khi hover vào điểm trên biểu đồ */}
                {activePointIndex !== null && coords[activePointIndex] && (
                  <div
                    className="absolute pointer-events-none z-20 px-2.5 py-1 rounded-lg bg-slate-900/95 dark:bg-slate-900/95 text-white text-[10px] shadow-lg border border-slate-700/80 backdrop-blur-xs whitespace-nowrap transition-all duration-150"
                    style={{
                      left: `${Math.min(
                        82,
                        Math.max(18, (coords[activePointIndex].x / svgWidth) * 100)
                      )}%`,
                      top: "6px",
                      transform: "translateX(-50%)",
                    }}
                  >
                    <span className="font-bold text-emerald-300">
                      {coords[activePointIndex].label}
                    </span>
                    <span className="mx-1.5 opacity-40">•</span>
                    <span className="font-mono font-bold">
                      {coords[activePointIndex].displayValue}
                    </span>
                    <span className="mx-1.5 opacity-40">•</span>
                    <span className="text-slate-300">{coords[activePointIndex].date}</span>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
