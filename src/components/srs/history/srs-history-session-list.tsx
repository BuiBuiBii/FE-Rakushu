"use client";

import React from "react";
import {
  ArrowRight,
  ChevronRight,
  Clock,
  Loader2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type {
  FlashcardSessionSummaryDto,
  QuizAttemptSummaryDto,
  SrsSessionStatus,
} from "@/types/srs-api";

export interface SessionStatusVisual {
  label: string;
  dotClass: string;
  badgeClass: string;
}

export function getCompactStatusVisual(
  status?: SrsSessionStatus | string | null
): SessionStatusVisual {
  switch (status) {
    case "Completed":
      return {
        label: "Hoàn thành",
        dotClass: "bg-[#5B8267] dark:bg-[#a3c4ad]",
        badgeClass:
          "bg-[#f3f7f4] text-[#395342] border-[#c7dccd] dark:bg-[#5B8267]/20 dark:text-[#b5dec0] dark:border-[#7da78c]/45",
      };
    case "InProgress":
      return {
        label: "Đang làm",
        dotClass: "bg-blue-500 dark:bg-blue-400",
        badgeClass:
          "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/45 dark:text-blue-300 dark:border-blue-800/70",
      };
    case "Expired":
      return {
        label: "Hết hạn",
        dotClass: "bg-amber-500 dark:bg-amber-400",
        badgeClass:
          "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/45 dark:text-amber-300 dark:border-amber-800/70",
      };
    case "Canceled":
      return {
        label: "Đã hủy",
        dotClass: "bg-rose-500 dark:bg-rose-400",
        badgeClass:
          "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/45 dark:text-rose-300 dark:border-rose-800/70",
      };
    default:
      return {
        label: status || "Không rõ",
        dotClass: "bg-slate-400",
        badgeClass:
          "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
      };
  }
}

function getScoreBadgeClasses(score: number): {
  pill: string;
  bar: string;
} {
  if (score >= 80) {
    return {
      pill: "bg-[#5B8267]/12 dark:bg-[#5B8267]/25 text-[#35533F] dark:text-[#b5dec0] border-[#5B8267]/25 dark:border-[#7da78c]/50",
      bar: "bg-[#5B8267] dark:bg-[#84b291]",
    };
  }
  if (score >= 50) {
    return {
      pill: "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200/90 dark:border-amber-800/60",
      bar: "bg-amber-500",
    };
  }
  return {
    pill: "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200/90 dark:border-rose-800/60",
    bar: "bg-rose-500",
  };
}

function formatShortDateTime(iso?: string | null): string {
  if (!iso) return "--";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "--";
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const min = String(d.getMinutes()).padStart(2, "0");
  return `${dd}/${mm} · ${hh}:${min}`;
}

function formatFullDateTime(iso?: string | null): string {
  if (!iso) return "--";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "--";
  return d.toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatSessionTimelineText({
  status,
  createdAt,
  completedAt,
  expiresAt,
}: {
  status?: SrsSessionStatus | string | null;
  createdAt?: string | null;
  completedAt?: string | null;
  expiresAt?: string | null;
}): string {
  const startText = createdAt ? `Bắt đầu ${formatFullDateTime(createdAt)}` : null;

  if (status === "Completed") {
    if (startText && completedAt) {
      return `${startText} · Hoàn thành ${formatFullDateTime(completedAt)}`;
    }
    if (completedAt) {
      return `Hoàn thành lúc ${formatFullDateTime(completedAt)}`;
    }
    return startText || "--";
  }

  if (status === "Expired") {
    const expiredTime = expiresAt || completedAt;
    if (startText && expiredTime) {
      return `${startText} · Hết hạn lúc ${formatFullDateTime(expiredTime)}`;
    }
    if (expiredTime) {
      return `Hết hạn lúc ${formatFullDateTime(expiredTime)}`;
    }
    return startText || "Phiên đã hết hạn";
  }

  if (status === "Canceled") {
    if (startText && completedAt) {
      return `${startText} · Đã hủy lúc ${formatFullDateTime(completedAt)}`;
    }
    if (completedAt) {
      return `Đã hủy lúc ${formatFullDateTime(completedAt)}`;
    }
    return startText ? `${startText} · Phiên đã bị hủy` : "Phiên đã bị hủy";
  }

  if (startText && expiresAt) {
    return `${startText} · Hạn làm đến ${formatFullDateTime(expiresAt)}`;
  }
  return startText || "--";
}

function formatCompactDuration(
  startIso?: string | null,
  endIso?: string | null
): string | null {
  if (!startIso || !endIso) return null;
  const start = new Date(startIso).getTime();
  const end = new Date(endIso).getTime();
  if (Number.isNaN(start) || Number.isNaN(end)) return null;
  const diffSec = Math.round((end - start) / 1000);
  if (diffSec < 0 || diffSec > 86400) return null;
  if (diffSec < 60) return "<1p";
  if (diffSec < 3600) return `${Math.round(diffSec / 60)}p`;
  const hours = Math.floor(diffSec / 3600);
  const mins = Math.round((diffSec % 3600) / 60);
  return mins > 0 ? `${hours}g ${mins}p` : `${hours}g`;
}

export function SrsHistorySessionSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
      {Array.from({ length: Math.min(rows, 8) }).map((_, idx) => (
        <div
          key={idx}
          className="px-4 sm:px-5 py-3.5 grid grid-cols-12 items-center gap-3 animate-pulse"
        >
          <div className="col-span-3 md:col-span-2">
            <div className="h-8 w-16 rounded-xl bg-slate-200/80 dark:bg-slate-800" />
          </div>
          <div className="col-span-9 md:col-span-3 flex items-center gap-2">
            <div className="h-5 w-20 rounded-full bg-slate-200/80 dark:bg-slate-800" />
            <div className="h-5 w-16 rounded-md bg-slate-100 dark:bg-slate-800/70" />
          </div>
          <div className="col-span-7 md:col-span-3 space-y-1.5">
            <div className="h-3.5 w-24 rounded bg-slate-200/80 dark:bg-slate-800" />
            <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800/70" />
          </div>
          <div className="col-span-5 md:col-span-2">
            <div className="h-3.5 w-24 rounded bg-slate-100 dark:bg-slate-800/70" />
          </div>
          <div className="hidden md:flex md:col-span-2 justify-end">
            <div className="h-7 w-20 rounded-lg bg-slate-200/80 dark:bg-slate-800" />
          </div>
        </div>
      ))}
    </div>
  );
}

interface QuizHistoryRowListProps {
  items: QuizAttemptSummaryDto[];
  onResume: (attemptId: string) => void;
  onOpenDetail: (item: QuizAttemptSummaryDto) => void;
}

export function QuizHistoryRowList({
  items,
  onResume,
  onOpenDetail,
}: QuizHistoryRowListProps) {
  return (
    <div>
      {/* Column Header (Desktop) */}
      <div className="hidden md:grid md:grid-cols-12 items-center gap-4 px-5 py-2.5 bg-slate-50/80 dark:bg-slate-800/40 border-b border-slate-100 dark:border-slate-800/80 text-[10.5px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 select-none">
        <div className="col-span-2">Kết quả</div>
        <div className="col-span-3">Trạng thái & Chế độ</div>
        <div className="col-span-3">Tiến độ</div>
        <div className="col-span-2">Thời gian</div>
        <div className="col-span-2 text-right">Thao tác</div>
      </div>

      {/* Rows */}
      <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
        {items.map((item) => {
          const status = getCompactStatusVisual(item.status);
          const isCompleted = item.status === "Completed";
          const isExpired = item.status === "Expired";
          const isInProgress = item.status === "InProgress";
          const isCanceled = item.status === "Canceled";
          const isPracticeOnly =
            item.mode === "PracticeAll" || item.mode === "Cramming";

          const progressPct =
            item.totalItems > 0
              ? Math.round((item.answeredItems / item.totalItems) * 100)
              : 0;
          const hasGradedScore =
            (isCompleted || (isExpired && item.answeredItems > 0)) &&
            item.score != null;
          const roundedScore = hasGradedScore ? Math.round(item.score!) : null;
          const scoreStyle =
            roundedScore != null ? getScoreBadgeClasses(roundedScore) : null;

          const duration =
            isCompleted && item.completedAt
              ? formatCompactDuration(item.createdAt, item.completedAt)
              : null;
          const timeTooltip = formatSessionTimelineText({
            status: item.status,
            createdAt: item.createdAt,
            completedAt: item.completedAt,
            expiresAt: item.expiresAt,
          });

          const barWidth = Math.min(
            100,
            Math.max(0, roundedScore != null ? roundedScore : progressPct)
          );

          const handleRowClick = () => {
            if (isInProgress) {
              onResume(item.id);
            } else {
              onOpenDetail(item);
            }
          };

          return (
            <div
              key={item.id}
              role="button"
              tabIndex={0}
              onClick={handleRowClick}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  handleRowClick();
                }
              }}
              className={cn(
                "group relative px-4 sm:px-5 py-3.5 grid grid-cols-12 items-center gap-x-3 gap-y-2 md:gap-4 transition-colors duration-150 cursor-pointer hover:bg-slate-50/90 dark:hover:bg-slate-800/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#5B8267]/50",
                isInProgress &&
                  "bg-blue-50/25 dark:bg-blue-950/10 before:absolute before:inset-y-2 before:left-0 before:w-1 before:rounded-r-full before:bg-blue-500"
              )}
            >
              {/* Col 1: Score / Progress Metric */}
              <div className="col-span-4 md:col-span-2 flex items-center">
                {roundedScore != null && scoreStyle ? (
                  <span
                    className={cn(
                      "inline-flex items-center justify-center min-w-[60px] px-2.5 py-1.5 rounded-xl border text-sm font-black font-mono tabular-nums leading-none",
                      scoreStyle.pill
                    )}
                  >
                    {roundedScore}%
                  </span>
                ) : isInProgress ? (
                  <span className="inline-flex items-center justify-center min-w-[60px] px-2.5 py-1.5 rounded-xl border border-blue-200 dark:border-blue-800/70 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 text-xs font-black font-mono tabular-nums leading-none">
                    {item.answeredItems}/{item.totalItems}
                  </span>
                ) : (
                  <span className="inline-flex items-center justify-center min-w-[60px] px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-100/80 dark:bg-slate-800/70 text-slate-400 dark:text-slate-500 text-sm font-black font-mono leading-none">
                    —
                  </span>
                )}
              </div>

              {/* Col 2: Status + Mode + AI evaluating chip */}
              <div className="col-span-8 md:col-span-3 flex items-center justify-end md:justify-start gap-1.5 flex-wrap min-w-0">
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-bold border whitespace-nowrap",
                    status.badgeClass
                  )}
                >
                  <span
                    className={cn("w-1.5 h-1.5 rounded-full shrink-0", status.dotClass)}
                  />
                  <span>{status.label}</span>
                </span>

                <span
                  className={cn(
                    "px-2 py-0.5 rounded-md text-[10.5px] font-semibold border whitespace-nowrap",
                    isPracticeOnly
                      ? "bg-indigo-50/80 text-indigo-700 border-indigo-200/80 dark:bg-indigo-950/35 dark:text-indigo-300 dark:border-indigo-800/60"
                      : "bg-slate-100/90 text-slate-600 border-slate-200/80 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700/80"
                  )}
                >
                  {isPracticeOnly ? "Ôn tập" : "Kiểm tra"}
                </span>

                {isCompleted && !item.isEvaluated && (
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800 whitespace-nowrap">
                    <Loader2 className="w-2.5 h-2.5 animate-spin" />
                    <span>AI chấm</span>
                  </span>
                )}
              </div>

              {/* Col 3: Compact Metric + Slim Bar */}
              <div className="col-span-7 md:col-span-3 space-y-1.5 min-w-0">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-slate-800 dark:text-slate-100 tabular-nums truncate">
                    {hasGradedScore
                      ? `${item.correctItems ?? 0}/${item.totalItems} đúng`
                      : `${item.answeredItems}/${item.totalItems} câu`}
                  </span>
                  {hasGradedScore && item.answeredItems < item.totalItems && (
                    <span
                      className="text-[10.5px] font-medium text-slate-400 dark:text-slate-500 tabular-nums shrink-0"
                      title={`Đã trả lời ${item.answeredItems}/${item.totalItems} câu (bỏ trống ${Math.max(0, item.totalItems - item.answeredItems)} câu)`}
                    >
                      Đã làm {item.answeredItems}/{item.totalItems} câu
                    </span>
                  )}
                </div>
                <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all",
                      scoreStyle
                        ? scoreStyle.bar
                        : isInProgress
                        ? "bg-blue-500"
                        : isCanceled
                        ? "bg-slate-300 dark:bg-slate-600"
                        : "bg-slate-400"
                    )}
                    style={{ width: `${barWidth}%` }}
                  />
                </div>
              </div>

              {/* Col 4: Single-line Compact Time + Duration */}
              <div
                className="col-span-5 md:col-span-2 flex items-center justify-end md:justify-start gap-1.5 text-[11.5px] text-slate-500 dark:text-slate-400 tabular-nums min-w-0"
                title={timeTooltip}
              >
                <Clock className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0 hidden sm:block" />
                <span className="truncate">
                  {formatShortDateTime(item.createdAt)}
                  {duration ? (
                    <span className="text-slate-400 dark:text-slate-500">
                      {" "}
                      · {duration}
                    </span>
                  ) : null}
                </span>
              </div>

              {/* Col 5: Action */}
              <div className="col-span-12 md:col-span-2 flex items-center justify-end pt-1 md:pt-0">
                {isInProgress ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onResume(item.id);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-[#5B8267] hover:bg-[#4a6b54] text-white shadow-2xs transition-colors cursor-pointer"
                  >
                    <span>Làm tiếp</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 dark:text-slate-400 group-hover:text-[#5B8267] dark:group-hover:text-[#b5dec0] transition-colors">
                    <span>Chi tiết</span>
                    <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface FlashcardHistoryRowListProps {
  items: FlashcardSessionSummaryDto[];
  onResume: (sessionId: string) => void;
  onOpenDetail: (item: FlashcardSessionSummaryDto) => void;
}

export function FlashcardHistoryRowList({
  items,
  onResume,
  onOpenDetail,
}: FlashcardHistoryRowListProps) {
  return (
    <div>
      {/* Column Header (Desktop) */}
      <div className="hidden md:grid md:grid-cols-12 items-center gap-4 px-5 py-2.5 bg-slate-50/80 dark:bg-slate-800/40 border-b border-slate-100 dark:border-slate-800/80 text-[10.5px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 select-none">
        <div className="col-span-2">Hoàn thành</div>
        <div className="col-span-3">Trạng thái</div>
        <div className="col-span-3">Số thẻ đã ôn</div>
        <div className="col-span-2">Thời gian</div>
        <div className="col-span-2 text-right">Thao tác</div>
      </div>

      {/* Rows */}
      <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
        {items.map((item) => {
          const status = getCompactStatusVisual(item.status);
          const isCompleted = item.status === "Completed";
          const isInProgress = item.status === "InProgress";
          const isCanceled = item.status === "Canceled";

          const progressPct =
            item.totalItems > 0
              ? Math.round((item.completedItems / item.totalItems) * 100)
              : 0;

          const duration =
            isCompleted && item.completedAt
              ? formatCompactDuration(item.createdAt, item.completedAt)
              : null;
          const timeTooltip = formatSessionTimelineText({
            status: item.status,
            createdAt: item.createdAt,
            completedAt: item.completedAt,
            expiresAt: item.expiresAt,
          });

          const handleRowClick = () => {
            if (isInProgress) {
              onResume(item.id);
            } else {
              onOpenDetail(item);
            }
          };

          return (
            <div
              key={item.id}
              role="button"
              tabIndex={0}
              onClick={handleRowClick}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  handleRowClick();
                }
              }}
              className={cn(
                "group relative px-4 sm:px-5 py-3.5 grid grid-cols-12 items-center gap-x-3 gap-y-2 md:gap-4 transition-colors duration-150 cursor-pointer hover:bg-slate-50/90 dark:hover:bg-slate-800/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#5B8267]/50",
                isInProgress &&
                  "bg-blue-50/25 dark:bg-blue-950/10 before:absolute before:inset-y-2 before:left-0 before:w-1 before:rounded-r-full before:bg-blue-500"
              )}
            >
              {/* Col 1: Completion Metric */}
              <div className="col-span-4 md:col-span-2 flex items-center">
                {isCompleted ? (
                  <span className="inline-flex items-center justify-center min-w-[60px] px-2.5 py-1.5 rounded-xl border border-[#5B8267]/25 dark:border-[#7da78c]/50 bg-[#5B8267]/12 dark:bg-[#5B8267]/25 text-[#35533F] dark:text-[#b5dec0] text-sm font-black font-mono tabular-nums leading-none">
                    {progressPct}%
                  </span>
                ) : isInProgress ? (
                  <span className="inline-flex items-center justify-center min-w-[60px] px-2.5 py-1.5 rounded-xl border border-blue-200 dark:border-blue-800/70 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 text-xs font-black font-mono tabular-nums leading-none">
                    {item.completedItems}/{item.totalItems}
                  </span>
                ) : isCanceled && item.completedItems === 0 ? (
                  <span className="inline-flex items-center justify-center min-w-[60px] px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-100/80 dark:bg-slate-800/70 text-slate-400 dark:text-slate-500 text-sm font-black font-mono leading-none">
                    —
                  </span>
                ) : (
                  <span className="inline-flex items-center justify-center min-w-[60px] px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-100/80 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 text-sm font-black font-mono tabular-nums leading-none">
                    {progressPct}%
                  </span>
                )}
              </div>

              {/* Col 2: Status (Không lặp nhãn "Flashcard" thừa) */}
              <div className="col-span-8 md:col-span-3 flex items-center justify-end md:justify-start">
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border whitespace-nowrap",
                    status.badgeClass
                  )}
                >
                  <span
                    className={cn("w-1.5 h-1.5 rounded-full shrink-0", status.dotClass)}
                  />
                  <span>{status.label}</span>
                </span>
              </div>

              {/* Col 3: Cards Progress */}
              <div className="col-span-7 md:col-span-3 space-y-1.5 min-w-0">
                <div className="text-xs font-bold text-slate-800 dark:text-slate-100 tabular-nums truncate">
                  {item.completedItems}/{item.totalItems} thẻ
                </div>
                <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all",
                      isCompleted
                        ? "bg-[#5B8267] dark:bg-[#84b291]"
                        : isInProgress
                        ? "bg-blue-500"
                        : isCanceled
                        ? "bg-slate-300 dark:bg-slate-600"
                        : "bg-amber-500"
                    )}
                    style={{
                      width: `${Math.min(100, Math.max(0, progressPct))}%`,
                    }}
                  />
                </div>
              </div>

              {/* Col 4: Single-line Compact Time + Duration */}
              <div
                className="col-span-5 md:col-span-2 flex items-center justify-end md:justify-start gap-1.5 text-[11.5px] text-slate-500 dark:text-slate-400 tabular-nums min-w-0"
                title={timeTooltip}
              >
                <Clock className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0 hidden sm:block" />
                <span className="truncate">
                  {formatShortDateTime(item.createdAt)}
                  {duration ? (
                    <span className="text-slate-400 dark:text-slate-500">
                      {" "}
                      · {duration}
                    </span>
                  ) : null}
                </span>
              </div>

              {/* Col 5: Action */}
              <div className="col-span-12 md:col-span-2 flex items-center justify-end pt-1 md:pt-0">
                {isInProgress ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onResume(item.id);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-[#5B8267] hover:bg-[#4a6b54] text-white shadow-2xs transition-colors cursor-pointer"
                  >
                    <span>Làm tiếp</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 dark:text-slate-400 group-hover:text-[#5B8267] dark:group-hover:text-[#b5dec0] transition-colors">
                    <span>Chi tiết</span>
                    <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
