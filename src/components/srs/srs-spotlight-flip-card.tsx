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
  Trash2,
  TrendingUp,
  Video,
  Volume2,
  Lock,
} from "lucide-react";
import { SavedSrsWord } from "@/types/srs";
import { SavedItemScheduleDto } from "@/types/srs-api";
import { srsApi } from "@/api/srs.api";
import { evaluateWordDueStatus, isSrsWordUnavailable } from "@/lib/srs-mapper";
import { buildTimelineFromBackendSchedule } from "@/lib/srs-word-history";
import { formatVideoLessonTitle } from "@/services/video-thumbnail-service";
import { markSrsInternalNavigation } from "@/lib/srs-page-size-cache";
import { SrsRetentionChart } from "./srs-retention-chart";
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
  isMandatory?: boolean;
  isSelectionFull?: boolean;
  onToggleSelect: (id: string) => void;
  onPreviewVideo: (word: SavedSrsWord) => void;
  onFlipChange?: (flipped: boolean) => void;
  onDeleteWord?: (word: SavedSrsWord) => void;
}

export const SrsSpotlightFlipCard: React.FC<SrsSpotlightFlipCardProps> = ({
  item,
  isSelected,
  isMandatory = false,
  isSelectionFull = false,
  onToggleSelect,
  onPreviewVideo,
  onFlipChange,
  onDeleteWord,
}) => {
  const [isFlipped, setIsFlipped] = useState(false);
  const [chartMetric, setChartMetric] = useState<ChartMetric>("interval");
  const [scheduleData, setScheduleData] = useState<SavedItemScheduleDto | null>(null);
  const [hasFetchedSchedule, setHasFetchedSchedule] = useState(false);
  const [isLoadingSchedule, setIsLoadingSchedule] = useState(false);
  const [scheduleError, setScheduleError] = useState<string | null>(null);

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

  const isUnavailable = isSrsWordUnavailable(item);
  const isSelectionBlocked =
    isSelectionFull && !isSelected && !isMandatory;
  const unavailableLabel = item.isRevoked ? "Đã ngừng sử dụng" : "Đang tạm ẩn";
  const unavailableReason = item.isRevoked
    ? "Ý nghĩa từ vựng này đã ngừng sử dụng. Hãy xóa thẻ khỏi sổ tay SRS."
    : "Từ vựng này hiện đang tạm ẩn. Tạm thời không thể chọn ôn tập.";

  const effectiveStatusBadge = isUnavailable ? (
    <span
      className={cn(
        "inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border whitespace-nowrap shrink-0",
        item.isRevoked
          ? "bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800"
          : "bg-slate-200/90 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700"
      )}
      title={unavailableReason}
    >
      <AlertTriangle className="w-3 h-3 shrink-0" />
      <span>{unavailableLabel}</span>
    </span>
  ) : (
    statusBadge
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
        score = Math.max(1, ev.newIntervalDays || 1);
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
            isUnavailable
              ? "border-slate-300/90 dark:border-slate-700 bg-slate-100/75 dark:bg-slate-900/60 opacity-80"
              : isSelected
              ? "!border-[#5B8267] dark:!border-[#7da78c] bg-[#5B8267]/5 dark:bg-[#5B8267]/20 shadow-xs"
              : borderTheme,
            isFlipped ? "pointer-events-none" : "pointer-events-auto"
          )}
        >
          {/* Hàng Đỉnh: Ô Checkbox chọn từ (trái) + Badge hạn ôn (phải) */}
          <div className="flex items-center justify-between gap-2 shrink-0">
            <button
              type="button"
              disabled={isUnavailable}
              onClick={(e) => {
                e.stopPropagation();
                if (!isUnavailable) onToggleSelect(item.id);
              }}
              className={cn(
                "inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg border transition-all group/chk",
                isUnavailable
                  ? "bg-slate-100 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500 opacity-70 cursor-not-allowed"
                  : isMandatory
                    ? "bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 font-bold shadow-2xs cursor-not-allowed"
                    : isSelectionBlocked
                      ? "bg-slate-100 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500 opacity-70 cursor-not-allowed"
                      : isSelected
                        ? "bg-[#5B8267]/15 dark:bg-[#5B8267]/25 border-[#5B8267]/60 dark:border-[#7da78c]/65 text-[#5B8267] dark:text-[#b5dec0] font-bold shadow-2xs cursor-pointer"
                        : "bg-white/80 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-[#5B8267] cursor-pointer"
              )}
              title={
                isUnavailable
                  ? unavailableReason
                  : isMandatory
                    ? "Từ quá hạn bắt buộc ôn - không thể bỏ chọn"
                    : isSelectionBlocked
                      ? "Phiên ôn đã đủ số từ tối đa"
                      : isSelected
                        ? "Bỏ chọn từ này"
                        : "Bấm vào ô này để chọn ôn từ vựng"
              }
            >
              <span
                className={cn(
                  "w-3.5 h-3.5 rounded flex items-center justify-center transition-colors shrink-0",
                  isMandatory
                    ? "bg-rose-600 text-white"
                    : !isUnavailable && isSelected
                      ? "bg-[#5B8267] text-white"
                      : isSelectionBlocked
                        ? "border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 opacity-60"
                        : "border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 group-hover/chk:border-[#5B8267]"
                )}
              >
                {isMandatory ? (
                  <Lock className="w-2.5 h-2.5 stroke-[2.5]" />
                ) : (
                  !isUnavailable && isSelected && <Check className="w-2.5 h-2.5 stroke-[3]" />
                )}
              </span>
              <span className="text-[11px] font-semibold">
                {isUnavailable
                  ? "Tạm khóa ôn"
                  : isMandatory
                    ? "Bắt buộc ôn"
                    : isSelectionBlocked
                      ? "Đã đủ chỗ"
                      : isSelected
                        ? "Đã chọn ôn"
                        : "Chọn để ôn"}
              </span>
            </button>

            <div className="flex items-center gap-1 shrink-0">
              {typeof item.recentEncounterCount === "number" && item.recentEncounterCount > 0 && (
                <span
                  className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[9.5px] font-bold bg-[#f3f7f4] dark:bg-[#5B8267]/25 text-[#395342] dark:text-[#b5dec0] border border-[#c7dccd] dark:border-[#7da78c]/50 whitespace-nowrap shrink-0"
                  title={
                    item.recentEncounterCount >= 3
                      ? `Đã nghe ${item.recentEncounterCount} lần trong video 7 ngày qua — Hệ thống tự động củng cố/dời lịch ôn SRS`
                      : `Đã nghe ${item.recentEncounterCount} lần trong video 7 ngày qua`
                  }
                >
                  <span>🎧 {item.recentEncounterCount}x</span>
                </span>
              )}
              {effectiveStatusBadge}
            </div>
          </div>

          {/* Thân Ngang: Kanji + Reading + Loa + Nghĩa + Video bài học (Trái) | Video Thumbnail 16:9 lớn (Phải) */}
          <div className="flex-1 min-h-0 flex items-center justify-between gap-3.5">
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="space-y-0.5">
                {showReading && (
                  <p className="text-xs font-semibold font-japanese text-[#5B8267] dark:text-[#a3c4ad] truncate">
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
                    className="w-7 h-7 rounded-lg bg-[#5B8267]/12 hover:bg-[#5B8267] text-[#5B8267] hover:text-white dark:bg-[#5B8267]/25 dark:text-[#b5dec0] dark:ring-1 dark:ring-[#7da78c]/45 dark:hover:bg-[#5B8267] dark:hover:text-white flex items-center justify-center transition-all shrink-0 cursor-pointer"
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
                className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-[#5B8267]/10 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#b5dec0] border border-[#5B8267]/25 dark:border-[#7da78c]/45 whitespace-nowrap shrink-0"
                title={`Số lần làm đúng liên tiếp: ${item.sm2State?.repetitions ?? 0} • Số lần làm sai: ${item.sm2State?.lapses ?? 0}`}
              >
                <span>Đúng liên tiếp: {item.sm2State?.repetitions ?? 0}</span>
                <span className="opacity-40">•</span>
                <span>Sai: {item.sm2State?.lapses ?? 0}</span>
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {isUnavailable && onDeleteWord && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteWord(item);
                  }}
                  className="inline-flex items-center justify-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-950/70 text-rose-600 dark:text-rose-300 border border-rose-200 dark:border-rose-800/70 text-[10.5px] font-bold transition-colors cursor-pointer shadow-2xs shrink-0"
                  title="Xóa thẻ từ vựng này khỏi sổ tay SRS"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Xóa</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleFlipToChart}
                className="inline-flex items-center justify-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 hover:bg-[#5B8267]/10 dark:hover:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#a3c4ad] border border-[#5B8267]/40 dark:border-[#7da78c]/50 text-[10.5px] font-bold transition-all cursor-pointer shadow-2xs active:scale-95 shrink-0"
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
            "absolute inset-0 w-full h-full min-w-0 rounded-2xl border-2 border-[#5B8267]/50 dark:border-[#7da78c]/65 bg-white dark:bg-slate-900 p-3 flex flex-col justify-between gap-2 overflow-hidden shadow-sm cursor-pointer select-none",
            isFlipped ? "pointer-events-auto" : "pointer-events-none"
          )}
        >
          {/* Header mặt sau: Từ vựng + 3 tab metric + Nút Chi tiết */}
          <div className="flex items-center justify-between gap-1.5 shrink-0 flex-wrap">
            <div className="flex items-center gap-1.5 min-w-0">
              <div className="w-6 h-6 rounded-lg bg-[#5B8267]/15 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#a3c4ad] flex items-center justify-center shrink-0">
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
                      ? "bg-white dark:bg-slate-900 text-[#5B8267] dark:text-[#a3c4ad] shadow-2xs font-extrabold"
                      : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                  )}
                  title="Mốc ôn lại sau mỗi lượt làm Quiz/Flashcard (ngày)"
                >
                  Mốc ôn
                </button>
                <button
                  type="button"
                  onClick={() => setChartMetric("quality")}
                  className={cn(
                    "px-2 py-0.5 rounded-md transition-all cursor-pointer",
                    chartMetric === "quality"
                      ? "bg-white dark:bg-slate-900 text-[#5B8267] dark:text-[#a3c4ad] shadow-2xs font-extrabold"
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
                      ? "bg-white dark:bg-slate-900 text-[#5B8267] dark:text-[#a3c4ad] shadow-2xs font-extrabold"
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
            ) : (
              <SrsRetentionChart
                points={graphPoints}
                metric={chartMetric}
                compact
                chartId={`spotlight-${item.id}`}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
