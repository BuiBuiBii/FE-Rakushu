"use client";

import React from "react";
import Link from "next/link";
import { ExternalLink, Layers, HelpCircle, Check, X, RotateCw, Clock } from "lucide-react";
import { QuestionTypeWordEvidence } from "@/types/quiz-evidence";
import { cn } from "@/lib/utils";

interface QuizEvidenceWordTableProps {
  selectedTypeIndex?: number;
  selectedTypeName: string;
  selectedTypeCode: string;
  words: QuestionTypeWordEvidence[];
  isLoading?: boolean;
}

export function QuizEvidenceWordTable({
  selectedTypeIndex,
  selectedTypeName,
  selectedTypeCode,
  words,
  isLoading = false,
}: QuizEvidenceWordTableProps) {
  // Sort các từ bị sai nhiều nhất lên đầu
  const sortedWords = React.useMemo(() => {
    return [...words].sort(
      (a, b) => b.wrongCount - a.wrongCount || b.avgTimeSeconds - a.avgTimeSeconds
    );
  }, [words]);

  const displayTitle = selectedTypeName;

  return (
    <section className="rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-xs flex flex-col h-full min-h-0 max-h-full overflow-hidden space-y-3">
      {/* Header Khối: Danh sách từ vựng */}
      <div className="shrink-0 pb-3 border-b border-slate-100 dark:border-slate-800 space-y-1">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#5B8267] dark:text-emerald-400 shrink-0" />
            <h3 className="text-sm sm:text-base font-bold text-[#2D3436] dark:text-slate-100 tracking-tight">
              BẢNG CÁC TỪ VỰNG
            </h3>
          </div>
          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full">
            {sortedWords.length} từ
          </span>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400 font-medium truncate">
          Dạng:{" "}
          <span className="font-bold text-[#5B8267] dark:text-emerald-400">
            {displayTitle}
          </span>
        </p>
      </div>

      {/* Loading Skeleton */}
      {isLoading ? (
        <div className="space-y-2.5 pt-1 flex-1 min-h-0 overflow-hidden">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-[98px] bg-slate-100 dark:bg-slate-800/60 rounded-xl animate-pulse"
            />
          ))}
        </div>
      ) : sortedWords.length === 0 ? (
        /* Empty State */
        <div className="py-12 text-center text-xs text-slate-400 flex flex-col items-center justify-center gap-2 flex-1 min-h-0">
          <div className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400">
            <HelpCircle className="w-4 h-4" />
          </div>
          <p className="font-semibold text-slate-600 dark:text-slate-300">
            Chưa có từ vựng nào được kiểm tra
          </p>
          <p className="text-[11px] text-slate-400">
            Làm bài Quiz để hệ thống tổng hợp từ vựng của dạng này.
          </p>
        </div>
      ) : (
        /* Danh sách mỗi từ vựng là 1 thẻ con CÙNG 1 KÍCH THƯỚC (Cuộn chuột khi nhiều từ) */
        <div className="space-y-2.5 pt-0.5 flex-1 min-h-0 overflow-y-auto pr-1.5 scrollbar-thin">
          {sortedWords.map((item, idx) => {
            const hasWrong = item.wrongCount > 0;
            return (
              <div
                key={item.savedItemId || `${item.expression}-${idx}`}
                className={cn(
                  "shrink-0 h-[98px] rounded-xl border p-3 transition-all text-xs flex flex-col justify-between",
                  hasWrong
                    ? "bg-rose-50/25 dark:bg-rose-950/20 border-rose-200/70 dark:border-rose-900/50 hover:border-rose-300"
                    : "bg-slate-50/60 dark:bg-slate-900/40 border-slate-200/70 dark:border-slate-800 hover:border-[#5B8267]/40"
                )}
              >
                {/* Dòng trên: Từ vựng + Cách đọc + Nghĩa + Nút xem chi tiết từ */}
                <div className="flex items-start justify-between gap-2.5">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-1.5 truncate">
                      <span className="font-japanese text-sm font-bold text-slate-900 dark:text-white leading-tight">
                        {item.expression}
                      </span>
                      {item.reading && (
                        <span className="font-japanese text-xs text-slate-500 dark:text-slate-400 truncate">
                          ({item.reading})
                        </span>
                      )}
                    </div>
                    <p
                      className="text-xs text-slate-600 dark:text-slate-300 font-medium mt-0.5 truncate"
                      title={item.meaning}
                    >
                      {item.meaning}
                    </p>
                  </div>

                  <Link
                    href={`/srs/detail/${item.savedItemId}`}
                    className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold bg-[#5B8267]/10 dark:bg-[#5B8267]/20 hover:bg-[#5B8267] text-[#5B8267] dark:text-emerald-400 hover:text-white transition-all shadow-2xs cursor-pointer"
                    title="Xem chi tiết thẻ từ vựng trong sổ học SRS"
                  >
                    <span>Chi tiết</span>
                    <ExternalLink className="w-3 h-3" />
                  </Link>
                </div>

                {/* Dòng dưới: Kết quả làm bài + Thống kê số lần gặp & tốc độ */}
                <div className="pt-2 border-t border-slate-200/60 dark:border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 gap-1.5">
                  <div className="shrink-0">
                    {hasWrong ? (
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded font-bold bg-rose-100 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300 border border-rose-200/70 dark:border-rose-900/60 text-[10px]">
                        ❌ Sai {item.wrongCount} / ✔ Đúng {item.correctCount}
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded font-bold bg-emerald-100 dark:bg-emerald-950/70 text-[#476852] dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-900/60 text-[10px]">
                        ✔ Đúng {item.correctCount} / ❌ Sai 0
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 sm:gap-2 text-[10px] tabular-nums font-medium shrink-0 ml-auto text-slate-500 dark:text-slate-400">
                    <span
                      className="inline-flex items-center gap-1"
                      title="Tổng số lần từ này xuất hiện trong các câu hỏi Quiz"
                    >
                      <RotateCw className="w-2.5 h-2.5 text-slate-400" />
                      <span>Đã làm: <strong className="font-bold text-slate-700 dark:text-slate-200">{item.totalTimesTested}</strong> lần</span>
                    </span>
                    <span className="text-slate-300 dark:text-slate-700">•</span>
                    <span
                      className="inline-flex items-center gap-1"
                      title="Thời gian phản xạ trung bình cho mỗi câu hỏi chứa từ này"
                    >
                      <Clock className="w-2.5 h-2.5 text-slate-400" />
                      <span>TB: <strong className="font-bold text-slate-700 dark:text-slate-200">{item.avgTimeSeconds.toFixed(1)}s</strong></span>
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
