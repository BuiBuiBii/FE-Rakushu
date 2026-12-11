"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Flame, ArrowRight, CalendarDays, Loader2, CheckCircle2 } from "lucide-react";
import { srsApi } from "@/api/srs.api";
import { cn } from "@/lib/utils";
import { SrsItemDto } from "@/types/srs-api";

export interface SrsDueWordItem {
  id: string;
  expression: string;
  reading: string;
  meaning: string;
  level: string;
  dueTag: string;
  priorityType: "overdue" | "today" | "leech" | "learning";
  overdueDays?: number;
}

/**
 * Thuật toán sắp xếp ưu tiên ôn tập SRS chuẩn:
 * 1. QUÁ HẠN (overdue) xếp trên cùng (quá hạn nhiều ngày hơn xếp trước).
 * 2. TỚI HẠN (today / tới hạn ngày đó) xếp tiếp theo.
 * 3. LEECH / LEARNING xếp cuối.
 */
export function sortDueWords(items: SrsDueWordItem[]): SrsDueWordItem[] {
  return [...items].sort((a, b) => {
    const aIsOverdue = a.priorityType === "overdue";
    const bIsOverdue = b.priorityType === "overdue";

    if (aIsOverdue && !bIsOverdue) return -1;
    if (!aIsOverdue && bIsOverdue) return 1;

    if (aIsOverdue && bIsOverdue) {
      return (b.overdueDays ?? 1) - (a.overdueDays ?? 1);
    }

    const aIsToday = a.priorityType === "today";
    const bIsToday = b.priorityType === "today";

    if (aIsToday && !bIsToday) return -1;
    if (!aIsToday && bIsToday) return 1;

    const aIsLeech = a.priorityType === "leech";
    const bIsLeech = b.priorityType === "leech";

    if (aIsLeech && !bIsLeech) return -1;
    if (!aIsLeech && bIsLeech) return 1;

    return 0;
  });
}

function formatDayLabel(dayIndex: number, isoDate?: string): string {
  if (dayIndex === 0) return "Hôm nay";
  if (dayIndex === 1) return "Ngày mai";
  if (!isoDate) return `Ngày +${dayIndex}`;
  const parts = isoDate.split("-");
  if (parts.length === 3) return `${parts[2]}/${parts[1]}`;
  return isoDate;
}

function mapSavedItemToDueWord(item: SrsItemDto, selectedForecastIndex: number): SrsDueWordItem {
  const now = new Date();
  const localTodayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const msPerDay = 86_400_000;

  let priorityType: SrsDueWordItem["priorityType"] = "today";
  let overdueDays = 0;
  let dueTag = selectedForecastIndex === 0 ? "Tới hạn hôm nay" : "Đến hạn ôn";

  if (item.dueAt) {
    const dueDate = new Date(item.dueAt);
    if (!Number.isNaN(dueDate.getTime())) {
      const dueDayStart = new Date(
        dueDate.getFullYear(),
        dueDate.getMonth(),
        dueDate.getDate()
      ).getTime();
      const diffDays = Math.round((localTodayStart - dueDayStart) / msPerDay);

      if (diffDays > 0) {
        priorityType = "overdue";
        overdueDays = diffDays;
        dueTag = `Quá hạn ${diffDays} ngày`;
      } else if (diffDays === 0) {
        priorityType = "today";
        dueTag = "Tới hạn hôm nay";
      } else {
        priorityType = "today";
        const dd = String(dueDate.getDate()).padStart(2, "0");
        const mm = String(dueDate.getMonth() + 1).padStart(2, "0");
        dueTag = `Lịch ${dd}/${mm}`;
      }
    }
  }

  return {
    id: item.id,
    expression: item.expression,
    reading: item.reading || "",
    meaning: item.meaning || "",
    level: item.jlptLevel || "",
    dueTag,
    priorityType,
    overdueDays,
  };
}

interface SrsTopDueWordsCardProps {
  words?: SrsDueWordItem[];
  totalDueCount?: number;
  selectedForecastDate?: string;
  selectedForecastIndex?: number;
  hideCta?: boolean;
  showDateSubheader?: boolean;
  badgePrefix?: string;
  compactRows?: boolean;
  refreshKey?: number;
  className?: string;
}

export function SrsTopDueWordsCard({
  words,
  totalDueCount,
  selectedForecastDate,
  selectedForecastIndex = 0,
  hideCta = false,
  showDateSubheader = true,
  badgePrefix,
  compactRows = false,
  refreshKey = 0,
  className,
}: SrsTopDueWordsCardProps) {
  const [fetchedWords, setFetchedWords] = useState<SrsDueWordItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(!words || words.length === 0);

  useEffect(() => {
    if (words && words.length > 0) {
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    setIsLoading(true);

    srsApi
      .getSavedItems({
        filter: selectedForecastIndex === 0 ? "due" : undefined,
        dueDate: selectedForecastIndex > 0 ? selectedForecastDate : undefined,
        sortBy: "dueAt",
        sortOrder: "asc",
        page: 1,
        pageSize: 50,
      })
      .then((items) => {
        if (!cancelled) {
          const availableItems = items.filter(
            (item) => !item.isRevoked && item.isKnowledgeUnitActive !== false
          );
          const mapped = availableItems.map((item) =>
            mapSavedItemToDueWord(item, selectedForecastIndex)
          );
          setFetchedWords(sortDueWords(mapped));
        }
      })
      .catch((err) => {
        console.error("Failed to fetch top due SRS words:", err);
        if (!cancelled) {
          setFetchedWords([]);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [words, selectedForecastDate, selectedForecastIndex, refreshKey]);

  const displayWords = useMemo(() => {
    if (words && words.length > 0) {
      return sortDueWords(words);
    }
    return fetchedWords;
  }, [words, fetchedWords]);

  const currentDayLabel = formatDayLabel(selectedForecastIndex, selectedForecastDate);
  const badgeCount = typeof totalDueCount === "number" ? totalDueCount : displayWords.length;

  return (
    <div
      className={cn(
        compactRows ? "p-3.5 gap-2" : "p-4 sm:p-5 gap-4",
        "rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 h-full flex flex-col justify-between shadow-xs",
        className
      )}
    >
      <div className={cn(compactRows ? "space-y-2" : "space-y-3")}>
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Flame className="w-4 h-4 text-amber-600 dark:text-amber-400 fill-current shrink-0" />
            <h3 className="text-sm font-bold text-[#2D3436] dark:text-slate-100">
              Top 8 từ cần ôn tập
            </h3>
          </div>

          <span className="px-2.5 py-0.5 rounded-full text-[10.5px] font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300/70 dark:border-amber-800 shrink-0 tabular-nums">
            {badgePrefix ? `${badgePrefix} ${badgeCount} thẻ` : `${badgeCount} thẻ`}
          </span>
        </div>

        {/* Sub-header Day Tag */}
        {showDateSubheader && (
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            <CalendarDays className="w-3.5 h-3.5 text-[#5B8267] shrink-0" />
            <span>
              Danh sách ngày:{" "}
              <strong className="font-semibold text-slate-700 dark:text-slate-200">
                {currentDayLabel}
              </strong>
            </span>
          </div>
        )}

        {/* Content */}
        {isLoading ? (
          <div className="py-12 flex flex-col items-center justify-center gap-2 text-slate-400">
            <Loader2 className="w-5 h-5 animate-spin text-[#5B8267]" />
            <span className="text-xs">Đang tải danh sách từ cần ôn...</span>
          </div>
        ) : displayWords.length === 0 ? (
          <div className="py-10 px-4 rounded-xl bg-slate-50/70 dark:bg-[#0e161e]/40 border border-dashed border-slate-200 dark:border-slate-800 flex flex-col items-center justify-center text-center gap-2">
            <CheckCircle2 className="w-7 h-7 text-[#5B8267]/70" />
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Không có thẻ nào đến hạn vào {currentDayLabel.toLowerCase()}
            </p>
            <p className="text-[11px] text-slate-400">
              Tuyệt vời! Bạn đã hoàn thành các thẻ đến hạn hoặc hãy lưu thêm từ vựng mới từ video.
            </p>
          </div>
        ) : (
          <div
            className={cn(
              compactRows
                ? "grid grid-cols-1 sm:grid-cols-2 gap-1.5"
                : "space-y-2"
            )}
          >
            {displayWords.slice(0, 8).map((item, idx) => (
              <Link
                key={item.id || idx}
                href={`/srs/detail/${item.id}`}
                title={`Bấm để xem chi tiết "${item.expression}"`}
                className={cn(
                  compactRows ? "h-[38px] px-2.5" : "h-[54px] px-3",
                  "rounded-xl bg-slate-50/90 dark:bg-[#0e161e]/60 border border-slate-200/80 dark:border-slate-800 hover:border-amber-300 dark:hover:border-amber-700 hover:bg-amber-50/40 dark:hover:bg-amber-950/20 transition-all flex items-center justify-between gap-2 group cursor-pointer shadow-2xs min-w-0"
                )}
              >
                {/* Số thứ tự 1-8 & Từ vựng */}
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <span className="w-3.5 text-center text-[10.5px] font-bold font-mono text-slate-400 dark:text-slate-500 shrink-0">
                    {idx + 1}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-1 truncate leading-tight">
                      <span
                        className={cn(
                          compactRows ? "text-[12.5px]" : "text-sm",
                          "font-bold text-[#2D3436] dark:text-white group-hover:text-[#5B8267] dark:group-hover:text-emerald-400 transition-colors truncate"
                        )}
                      >
                        {item.expression}
                      </span>
                      {item.reading && item.reading !== item.expression && (
                        <span className="text-[10px] text-slate-400 dark:text-slate-500 truncate">
                          「{item.reading}」
                        </span>
                      )}
                    </div>
                    <p
                      className={cn(
                        compactRows ? "text-[10px] leading-tight mt-0.5" : "text-[11px] mt-0.5",
                        "text-slate-500 dark:text-slate-400 truncate"
                      )}
                    >
                      {item.meaning}
                    </p>
                  </div>
                </div>

                {/* Badge Quá hạn / Tới hạn */}
                <span
                  className={cn(
                    compactRows ? "px-1.5 py-0.5 text-[9.5px]" : "px-2 py-0.5 text-[10px]",
                    "rounded-md font-bold shrink-0 tabular-nums",
                    item.priorityType === "overdue"
                      ? "bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200/70 dark:border-rose-900/50"
                      : item.priorityType === "today"
                      ? "bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200 border border-amber-300/80 dark:border-amber-700"
                      : "bg-orange-100 dark:bg-orange-950/50 text-orange-700 dark:text-orange-300 border border-orange-200 dark:border-orange-800"
                  )}
                >
                  {item.dueTag}
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Footer & Nút CTA */}
      {!hideCta && (
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80">
          <Link
            href="/srs"
            className="w-full flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-[#5B8267] hover:bg-[#476852] text-white font-bold text-xs transition-colors shadow-xs shrink-0"
          >
            <span>Vào ôn ngay</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      )}
    </div>
  );
}
