"use client";

import React, { useState, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import {
  X,
  Volume2,
  TrendingUp,
  TrendingDown,
  BrainCircuit,
  BookOpen,
  Video,
  Clock,
  Sparkles,
  Flame,
  CheckCircle2,
  Play,
  RotateCcw,
  Activity,
  Calendar,
} from "lucide-react";
import { SavedSrsWord } from "@/types/srs";
import {
  buildWordVariationTimeline,
  SrsWordHistoryEvent,
} from "@/lib/srs-word-history";
import { formatVideoLessonTitle } from "@/services/video-thumbnail-service";

interface SrsWordDetailModalProps {
  isOpen: boolean;
  word: SavedSrsWord | null;
  onClose: () => void;
  onPreviewVideo?: (word: SavedSrsWord) => void;
  onPracticeFlashcard?: (word: SavedSrsWord) => void;
  onPracticeQuiz?: (word: SavedSrsWord) => void;
}

function formatHistoryDate(dateStr: string): string {
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    const now = new Date();
    const isToday =
      d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth() &&
      d.getDate() === now.getDate();
    const hh = String(d.getHours()).padStart(2, "0");
    const mm = String(d.getMinutes()).padStart(2, "0");
    if (isToday) {
      return `Hôm nay, ${hh}:${mm}`;
    }
    const dd = String(d.getDate()).padStart(2, "0");
    const mo = String(d.getMonth() + 1).padStart(2, "0");
    const yyyy = d.getFullYear();
    return `${dd}/${mo}/${yyyy} ${hh}:${mm}`;
  } catch {
    return dateStr;
  }
}

export function SrsWordDetailModal({
  isOpen,
  word,
  onClose,
  onPreviewVideo,
  onPracticeFlashcard,
  onPracticeQuiz,
}: SrsWordDetailModalProps) {
  const [isMounted, setIsMounted] = useState(false);
  const [activePointIndex, setActivePointIndex] = useState<number | null>(null);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Đóng modal khi bấm phím Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  // Xây dựng dòng thời gian biến thiên của từ vựng
  const variation = useMemo(() => {
    if (!word) {
      return {
        events: [],
        latestDelta: 0,
        latestSource: null,
        latestReasonShort: "",
      };
    }
    return buildWordVariationTimeline(word);
  }, [word]);

  // Chuẩn bị dữ liệu cho biểu đồ đường (sắp xếp từ quá khứ đến hiện tại)
  const graphPoints = useMemo(() => {
    if (!word) return [];
    const list = [...variation.events].reverse();
    if (list.length === 0) {
      const initScore = word.sm2State?.retentionScore ?? 20;
      return [
        {
          id: "init",
          score: initScore,
          label: "Khởi tạo",
          source: "saved",
          date: word.savedDate || "Hôm nay",
          note: "Lưu từ vựng ban đầu từ video bài học",
          delta: 0,
        },
      ];
    }
    return list.map((ev, idx) => ({
      id: ev.id,
      score: ev.newRetention,
      label:
        ev.source === "quiz"
          ? "Quiz"
          : ev.source === "flashcard"
          ? "Flashcard"
          : "Lưu từ",
      source: ev.source,
      date: formatHistoryDate(ev.timestamp),
      note: ev.detailNote || ev.actionLabel,
      delta: ev.deltaRetention,
    }));
  }, [word, variation.events]);

  if (!isOpen || !word || !isMounted) return null;

  const reps = word.sm2State?.repetitions ?? 0;
  const intervalDays =
    typeof word.sm2State?.intervalDays === "number"
      ? word.sm2State.intervalDays
      : reps >= 3
      ? 6
      : 1;
  const easeFactor = word.sm2State?.easeFactor ?? 2.5;
  const retentionScore = word.sm2State?.retentionScore ?? 20;
  const isLeech =
    word.tags?.includes("Cần củng cố") ||
    easeFactor <= 1.3 ||
    word.dueStatus === "overdue";
  const lessonInfo = formatVideoLessonTitle(word.videoTitle);

  const handleSpeak = () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(word.word);
      u.lang = "ja-JP";
      u.rate = 0.85;
      window.speechSynthesis.speak(u);
    }
  };

  // Tính tọa độ SVG cho biểu đồ đường
  const svgWidth = 600;
  const svgHeight = 200;
  const paddingX = 40;
  const paddingTop = 25;
  const paddingBottom = 35;
  const plotWidth = svgWidth - paddingX * 2;
  const plotHeight = svgHeight - paddingTop - paddingBottom;

  const pointsCount = Math.max(1, graphPoints.length);
  const coords = graphPoints.map((pt, idx) => {
    const x =
      pointsCount === 1
        ? svgWidth / 2
        : paddingX + (idx / (pointsCount - 1)) * plotWidth;
    // Score từ 0% đến 100%
    const normalizedScore = Math.max(0, Math.min(100, pt.score));
    const y = paddingTop + plotHeight - (normalizedScore / 100) * plotHeight;
    return { ...pt, x, y };
  });

  // Đường Path SVG
  const pathD =
    coords.length === 1
      ? `M ${paddingX} ${coords[0].y} L ${svgWidth - paddingX} ${coords[0].y}`
      : coords.reduce((acc, pt, i) => {
          if (i === 0) return `M ${pt.x} ${pt.y}`;
          // Đường cong mượt mà Bezier
          const prev = coords[i - 1];
          const cx1 = prev.x + (pt.x - prev.x) / 2;
          const cy1 = prev.y;
          const cx2 = prev.x + (pt.x - prev.x) / 2;
          const cy2 = pt.y;
          return `${acc} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${pt.x} ${pt.y}`;
        }, "");

  // Vùng diện tích Gradient đổ bóng phía dưới đường line
  const areaD =
    coords.length === 1
      ? `M ${paddingX} ${coords[0].y} L ${svgWidth - paddingX} ${coords[0].y} L ${
          svgWidth - paddingX
        } ${paddingTop + plotHeight} L ${paddingX} ${
          paddingTop + plotHeight
        } Z`
      : `${pathD} L ${coords[coords.length - 1].x} ${
          paddingTop + plotHeight
        } L ${coords[0].x} ${paddingTop + plotHeight} Z`;

  // Mốc ngưỡng 80% (ngưỡng bền vững)
  const threshold80Y = paddingTop + plotHeight - (80 / 100) * plotHeight;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="word-detail-title"
      className="fixed inset-0 z-[9999] w-screen h-screen flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
    >
      {/* Backdrop mờ phía sau */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
        onClick={onClose}
      />

      {/* Thân Modal Card */}
      <div className="relative w-full max-w-3xl bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-2xl flex flex-col max-h-[92vh] overflow-hidden z-10 animate-in zoom-in-95 duration-200">
        {/* Header Modal: Từ vựng + Nghĩa + Nút đóng */}
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200/80 dark:border-slate-800/80 flex items-center justify-between bg-slate-50/70 dark:bg-slate-900/60 shrink-0">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-400 flex items-center justify-center shrink-0 shadow-xs">
              <Activity className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2
                  id="word-detail-title"
                  className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight truncate"
                >
                  {word.word}
                </h2>
                <button
                  type="button"
                  onClick={handleSpeak}
                  className="w-7 h-7 rounded-lg bg-[#5B8267]/12 hover:bg-[#5B8267] text-[#5B8267] hover:text-white dark:bg-emerald-500/20 dark:text-emerald-400 dark:hover:bg-emerald-600 dark:hover:text-white flex items-center justify-center transition-all cursor-pointer shrink-0"
                  title="Nghe phát âm tiếng Nhật"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
                {isLeech ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] font-bold bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
                    <Flame className="w-3 h-3 fill-current" />
                    Cần củng cố gấp
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                    <CheckCircle2 className="w-3 h-3" />
                    {word.dueText || "Đang ôn tập"}
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-medium truncate mt-0.5">
                {word.meaning}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng chi tiết"
            className="w-9 h-9 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Nội dung cuộn chính */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1 scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-slate-800">
          {/* 4 Thẻ Chỉ Số SM-2 Tóm Tắt */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="p-3 rounded-2xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 space-y-1">
              <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                Độ nhớ hiện tại
              </span>
              <div className="flex items-baseline gap-1.5">
                <span className="text-xl font-black font-mono text-slate-900 dark:text-white">
                  {retentionScore}%
                </span>
                {variation.latestDelta > 0 ? (
                  <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                    +{variation.latestDelta}%
                  </span>
                ) : variation.latestDelta < 0 ? (
                  <span className="text-[11px] font-bold text-rose-600 dark:text-rose-400">
                    {variation.latestDelta}%
                  </span>
                ) : null}
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 space-y-1">
              <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                Chu kỳ ôn tập
              </span>
              <div className="flex items-baseline gap-1">
                <span className="text-xl font-black font-mono text-slate-900 dark:text-white">
                  {intervalDays}
                </span>
                <span className="text-xs font-medium text-slate-500">ngày</span>
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 space-y-1">
              <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                Tiến độ nhớ vững
              </span>
              <div className="flex items-baseline gap-1">
                <span className="text-xl font-black font-mono text-slate-900 dark:text-white">
                  {reps}/3
                </span>
                <span className="text-xs font-medium text-slate-500">lần đúng</span>
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 space-y-1">
              <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                Hệ số ghi nhớ (EF)
              </span>
              <div className="flex items-baseline gap-1">
                <span className="text-xl font-black font-mono text-[#5B8267] dark:text-emerald-400">
                  {easeFactor.toFixed(2)}
                </span>
                <span className="text-[10px] text-slate-400">(SM-2)</span>
              </div>
            </div>
          </div>

          {/* ══════════════════════════════════════════════════════════════════
              PHẦN 1: BIỂU ĐỒ GRAPH BIẾN THIÊN ĐỘ NHỚ (RETENTION LINE CHART)
              ══════════════════════════════════════════════════════════════════ */}
          <div className="p-4 sm:p-5 rounded-3xl bg-slate-50/90 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-lg bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-400 flex items-center justify-center">
                  <TrendingUp className="w-3.5 h-3.5" />
                </div>
                <div>
                  <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-slate-100">
                    Đường cong biến thiên độ nhớ (Retention Curve)
                  </h3>
                  <p className="text-[10.5px] text-slate-400">
                    Mô hình ghi nhớ Ebbinghaus kết hợp thuật toán lặp ngắt quãng SM-2
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 text-[10px] font-semibold text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-0.5 bg-emerald-500 rounded" />
                  <span>Đạt mốc vững bền (≥80%)</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-[#5B8267]" />
                  <span>Mốc ghi nhận</span>
                </span>
              </div>
            </div>

            {/* Khung Biểu Đồ SVG Responsive */}
            <div className="relative w-full h-[200px] bg-white dark:bg-slate-900/90 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-2 overflow-hidden shadow-2xs">
              <svg
                viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                className="w-full h-full overflow-visible"
                preserveAspectRatio="none"
              >
                <defs>
                  <linearGradient id="retention-grad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#5B8267" stopOpacity="0.35" />
                    <stop offset="100%" stopColor="#5B8267" stopOpacity="0.02" />
                  </linearGradient>
                </defs>

                {/* Đường lưới ngang: 100%, 80%, 50%, 20%, 0% */}
                {[100, 80, 50, 20, 0].map((val) => {
                  const y = paddingTop + plotHeight - (val / 100) * plotHeight;
                  const isThreshold = val === 80;
                  return (
                    <g key={`grid-${val}`}>
                      <line
                        x1={paddingX}
                        y1={y}
                        x2={svgWidth - paddingX}
                        y2={y}
                        stroke={isThreshold ? "#10b981" : "#e2e8f0"}
                        strokeDasharray={isThreshold ? "4 3" : "2 2"}
                        strokeWidth={isThreshold ? 1.2 : 0.75}
                        className={
                          isThreshold
                            ? "opacity-60"
                            : "opacity-40 dark:opacity-15"
                        }
                      />
                      <text
                        x={paddingX - 8}
                        y={y + 3}
                        textAnchor="end"
                        fontSize="9"
                        fill={isThreshold ? "#059669" : "#94a3b8"}
                        fontWeight={isThreshold ? "bold" : "normal"}
                        fontFamily="monospace"
                      >
                        {val}%
                      </text>
                    </g>
                  );
                })}

                {/* Vùng Gradient bên dưới đường line */}
                <path d={areaD} fill="url(#retention-grad)" />

                {/* Đường cong Line Chart chính */}
                <path
                  d={pathD}
                  fill="none"
                  stroke="#5B8267"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {/* Các điểm nút (Data Points) */}
                {coords.map((pt, idx) => {
                  const isHovered = activePointIndex === idx;
                  const isPos = pt.delta >= 0;
                  const pointColor =
                    pt.source === "quiz"
                      ? "#5B8267"
                      : pt.source === "flashcard"
                      ? "#0284c7"
                      : "#6366f1";

                  return (
                    <g
                      key={`point-${pt.id}-${idx}`}
                      className="cursor-pointer group"
                      onMouseEnter={() => setActivePointIndex(idx)}
                      onMouseLeave={() => setActivePointIndex(null)}
                    >
                      {/* Vòng tròn hào quang khi hover */}
                      {isHovered && (
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r="9"
                          fill={pointColor}
                          opacity="0.2"
                          className="animate-ping"
                        />
                      )}

                      {/* Điểm nút chính */}
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={isHovered ? "5.5" : "4"}
                        fill={pointColor}
                        stroke="#ffffff"
                        strokeWidth="2"
                        className="transition-all"
                      />

                      {/* Nhãn điểm % ngay trên đầu */}
                      <text
                        x={pt.x}
                        y={pt.y - 8}
                        textAnchor="middle"
                        fontSize="9.5"
                        fontFamily="monospace"
                        fontWeight="bold"
                        fill={isHovered ? "#5B8267" : "#334155"}
                        className="dark:fill-slate-200 select-none"
                      >
                        {pt.score}%
                      </text>

                      {/* Nhãn nguồn bên dưới trục X */}
                      <text
                        x={pt.x}
                        y={svgHeight - 12}
                        textAnchor="middle"
                        fontSize="8.5"
                        fontWeight="600"
                        fill="#64748b"
                        className="select-none"
                      >
                        {pt.label}
                      </text>
                    </g>
                  );
                })}
              </svg>

              {/* Tooltip khi hover vào điểm trên biểu đồ */}
              {activePointIndex !== null && coords[activePointIndex] && (
                <div
                  className="absolute pointer-events-none z-20 px-2.5 py-1.5 rounded-xl bg-slate-900/95 text-white text-[10.5px] shadow-lg backdrop-blur-xs space-y-0.5 border border-slate-700 animate-in fade-in duration-150"
                  style={{
                    left: `${Math.min(
                      80,
                      Math.max(
                        10,
                        (coords[activePointIndex].x / svgWidth) * 100
                      )
                    )}%`,
                    top: "10px",
                    transform: "translateX(-50%)",
                  }}
                >
                  <div className="flex items-center gap-1.5 font-bold">
                    <span>{coords[activePointIndex].label}</span>
                    <span className="font-mono text-emerald-400">
                      {coords[activePointIndex].score}%
                    </span>
                    {coords[activePointIndex].delta !== 0 && (
                      <span
                        className={
                          coords[activePointIndex].delta > 0
                            ? "text-emerald-300"
                            : "text-rose-300"
                        }
                      >
                        ({coords[activePointIndex].delta > 0 ? "+" : ""}
                        {coords[activePointIndex].delta}%)
                      </span>
                    )}
                  </div>
                  <p className="text-[9.5px] text-slate-300 line-clamp-1">
                    {coords[activePointIndex].note}
                  </p>
                  <p className="text-[8.5px] text-slate-400 font-mono">
                    {coords[activePointIndex].date}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* ══════════════════════════════════════════════════════════════════
              PHẦN 2: BẢNG LỊCH SỬ BIẾN THIÊN CHI TIẾT ("và bên dưới detail")
              ══════════════════════════════════════════════════════════════════ */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <span>Lịch sử các phiên ôn tập</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-500 border border-slate-200 dark:border-slate-700">
                  {variation.events.length} mốc ghi nhận
                </span>
              </h3>
            </div>

            {variation.events.length === 0 ? (
              <div className="p-6 rounded-2xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 text-center text-slate-400 space-y-1">
                <Clock className="w-6 h-6 mx-auto mb-1 text-slate-300 dark:text-slate-600" />
                <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
                  Từ vựng mới lưu từ Video bài học
                </p>
                <p className="text-[11px]">
                  Hoàn thành phiên Flashcard hoặc Quiz để thuật toán ghi nhận mốc biến thiên đầu tiên.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {variation.events.map((ev, idx) => {
                  const isQuiz = ev.source === "quiz";
                  const isFlashcard = ev.source === "flashcard";
                  const isSaved = ev.source === "saved";

                  return (
                    <div
                      key={ev.id || `ev-${idx}`}
                      className="p-3 sm:p-3.5 rounded-2xl bg-slate-50/90 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 hover:border-[#5B8267]/40 transition-colors"
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <div
                          className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 shadow-2xs mt-0.5 ${
                            isQuiz
                              ? "bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-400"
                              : isFlashcard
                              ? "bg-sky-500/15 text-sky-600 dark:text-sky-400"
                              : "bg-indigo-500/15 text-indigo-600 dark:text-indigo-400"
                          }`}
                        >
                          {isQuiz ? (
                            <BrainCircuit className="w-4 h-4" />
                          ) : isFlashcard ? (
                            <BookOpen className="w-4 h-4" />
                          ) : (
                            <Video className="w-4 h-4" />
                          )}
                        </div>

                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                              {ev.actionLabel ||
                                (isQuiz
                                  ? "Bài kiểm tra Quiz"
                                  : isFlashcard
                                  ? "Ôn Flashcard"
                                  : "Khởi tạo từ Video")}
                            </span>
                            <span className="text-[10px] text-slate-400 font-mono">
                              {formatHistoryDate(ev.timestamp)}
                            </span>
                          </div>
                          <p className="text-[11.5px] text-slate-600 dark:text-slate-300 leading-snug">
                            {ev.detailNote}
                          </p>
                        </div>
                      </div>

                      {/* Điểm số & Delta thay đổi */}
                      <div className="flex items-center gap-2 sm:flex-col sm:items-end shrink-0 pl-10 sm:pl-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-mono font-bold text-slate-400">
                            Độ nhớ:
                          </span>
                          <span className="text-sm font-mono font-black text-slate-800 dark:text-slate-100">
                            {ev.newRetention}%
                          </span>
                        </div>

                        {isSaved ? (
                          <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400 text-[10px] bg-indigo-50 dark:bg-indigo-950/60 px-2 py-0.5 rounded border border-indigo-200/60 dark:border-indigo-800/60">
                            Khởi tạo {ev.newRetention}%
                          </span>
                        ) : ev.deltaRetention >= 0 ? (
                          <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 text-[10px] bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-200/60 dark:border-emerald-800/60">
                            ▲ +{ev.deltaRetention}%
                          </span>
                        ) : (
                          <span className="font-mono font-bold text-rose-600 dark:text-rose-400 text-[10px] bg-rose-50 dark:bg-rose-950/60 px-2 py-0.5 rounded border border-rose-200/60 dark:border-rose-800/60">
                            ▼ {ev.deltaRetention}%
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer Modal: Các nút hành động */}
        <div className="px-5 sm:px-6 py-3.5 border-t border-slate-200/80 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-900/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shrink-0">
          <div className="flex items-center gap-2 text-xs text-slate-500 truncate">
            <Video className="w-3.5 h-3.5 text-[#5B8267] shrink-0" />
            <span className="truncate">{lessonInfo.displayTitle}</span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onPreviewVideo && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onPreviewVideo(word);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-bold transition-all shadow-2xs active:scale-95 cursor-pointer"
              >
                <Play className="w-3 h-3 fill-current" />
                <span>Xem video</span>
              </button>
            )}

            {onPracticeFlashcard && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onPracticeFlashcard(word);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 hover:bg-sky-50 dark:hover:bg-sky-950/40 text-sky-700 dark:text-sky-300 border border-slate-200 dark:border-slate-700 text-xs font-bold transition-all shadow-2xs active:scale-95 cursor-pointer"
              >
                <BookOpen className="w-3 h-3 text-sky-500" />
                <span>Ôn Flashcard</span>
              </button>
            )}

            {onPracticeQuiz && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onPracticeQuiz(word);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#5B8267] hover:bg-[#4a6b54] text-white text-xs font-bold transition-all shadow-xs active:scale-95 cursor-pointer"
              >
                <BrainCircuit className="w-3.5 h-3.5" />
                <span>Làm bài Quiz</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
