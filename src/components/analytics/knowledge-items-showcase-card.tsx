"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  BookOpen,
  Loader2,
  X,
  ArrowRight,
} from "lucide-react";
import { srsApi } from "@/api/srs.api";
import { AnalyticsPeriodDays, KnowledgeUnitType } from "@/types/learner-analytics";
import { SrsItemDto } from "@/types/srs-api";

interface KnowledgeItemsShowcaseCardProps {
  periodDays: AnalyticsPeriodDays;
  selectedLevel: string | "ALL";
  selectedType: KnowledgeUnitType | "ALL";
  selectedMastery?: "ALL" | "MASTERED" | "LEARNING";
  onSelectMastery: (mastery: "ALL" | "MASTERED" | "LEARNING") => void;
  onResetFilters: () => void;
}

const TYPE_NAMES: Record<KnowledgeUnitType, string> = {
  Word: "Từ vựng",
  Collocation: "Cụm từ",
  Grammar: "Ngữ pháp",
  Terminology: "Thuật ngữ",
  ProperNoun: "Danh từ riêng",
};

export function KnowledgeItemsShowcaseCard({
  periodDays,
  selectedLevel,
  selectedType,
  selectedMastery = "ALL",
  onSelectMastery,
  onResetFilters,
}: KnowledgeItemsShowcaseCardProps) {
  const query = new URLSearchParams({ days: String(periodDays) });
  if (selectedLevel !== "ALL") query.set("level", selectedLevel);
  if (selectedType !== "ALL") query.set("type", selectedType);
  if (selectedMastery !== "ALL") query.set("mastery", selectedMastery);

  const [top5Items, setTop5Items] = useState<SrsItemDto[]>([]);
  const [isLoadingItems, setIsLoadingItems] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadTopItems() {
      setIsLoadingItems(true);
      setLoadError(null);
      try {
        const items = await srsApi.getSavedItems({
          filter: "all",
          level: selectedLevel !== "ALL" ? selectedLevel : undefined,
          knowledgeType: selectedType !== "ALL" ? selectedType : undefined,
          status:
            selectedMastery === "MASTERED"
              ? "Mastered"
              : selectedMastery === "LEARNING"
              ? "Saved"
              : undefined,
          sortBy: "interval",
          sortOrder: "desc",
          page: 1,
          pageSize: 5,
        });

        if (!cancelled) {
          setTop5Items(items.slice(0, 5));
        }
      } catch (err) {
        if (!cancelled) {
          console.error("Failed to fetch top saved knowledge items:", err);
          setTop5Items([]);
          setLoadError("Không thể tải danh sách thẻ kiến thức.");
        }
      } finally {
        if (!cancelled) {
          setIsLoadingItems(false);
        }
      }
    }

    loadTopItems();
    return () => {
      cancelled = true;
    };
  }, [selectedLevel, selectedType, selectedMastery]);

  const hasFilter =
    selectedLevel !== "ALL" ||
    selectedType !== "ALL" ||
    selectedMastery !== "ALL";

  return (
    <section className="rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-5 flex flex-col justify-between gap-3.5 h-full">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 shrink-0">
        <div>
          <h2 className="text-base font-bold text-[#2D3436] dark:text-slate-100 flex items-center gap-2">
            5 thẻ có chu kỳ ôn dài nhất
            {(selectedLevel !== "ALL" || selectedType !== "ALL") && (
              <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-[#5B8267]/15 dark:bg-[#5B8267]/25 text-[#476852] dark:text-[#b5dec0]">
                {selectedLevel !== "ALL" ? selectedLevel : ""}
                {selectedLevel !== "ALL" && selectedType !== "ALL" ? " · " : ""}
                {selectedType !== "ALL" ? TYPE_NAMES[selectedType] : ""}
              </span>
            )}
          </h2>
          <select
            aria-label="Lọc thẻ theo mức độ thành thạo"
            value={selectedMastery}
            onChange={(event) => onSelectMastery(event.target.value as typeof selectedMastery)}
            className="mt-1 rounded-lg border border-slate-200 bg-transparent px-2 py-1 text-xs dark:border-slate-700 dark:bg-[#111923]"
          >
            <option value="ALL">Tất cả thẻ đã lưu</option>
            <option value="MASTERED">Thành thạo</option>
            <option value="LEARNING">Chưa thành thạo</option>
          </select>
        </div>

        {hasFilter && (
          <button
            type="button"
            onClick={onResetFilters}
            className="text-[11px] font-bold text-[#5B8267] dark:text-[#a3c4ad] hover:underline flex items-center gap-1 shrink-0"
            title="Đặt lại bộ lọc"
          >
            <X className="w-3 h-3" />
            <span>Tất cả</span>
          </button>
        )}
      </div>

      {/* Top 5 Cards Container - cố định chiều cao 62px mỗi thẻ để dù còn 4, 3 hay 2 thẻ cũng không bị phình to */}
      <div className="flex-1 flex flex-col gap-2 min-h-0 justify-start">
        {isLoadingItems ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-6 space-y-2 rounded-xl bg-slate-50/50 dark:bg-[#0e161e]/30 border border-slate-200/70 dark:border-slate-800">
            <Loader2 className="w-6 h-6 text-[#5B8267] animate-spin" />
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Đang tải dữ liệu thẻ kiến thức...
            </p>
          </div>
        ) : loadError ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-6 space-y-2 rounded-xl bg-rose-50/40 dark:bg-rose-950/20 border border-dashed border-rose-200 dark:border-rose-800/60">
            <BookOpen className="w-7 h-7 text-rose-400" />
            <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
              {loadError}
            </p>
          </div>
        ) : top5Items.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-6 space-y-2 rounded-xl bg-slate-50/50 dark:bg-[#0e161e]/30 border border-dashed border-slate-200 dark:border-slate-800">
            <BookOpen className="w-8 h-8 text-slate-300 dark:text-slate-600" />
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Chưa có đơn vị kiến thức nào ở danh mục này
            </p>
            {hasFilter && (
              <button
                type="button"
                onClick={onResetFilters}
                className="text-[11px] font-bold text-[#5B8267] dark:text-[#a3c4ad] hover:underline cursor-pointer"
              >
                Xem tất cả cấp độ
              </button>
            )}
          </div>
        ) : (
          top5Items.map((item, idx) => {
            const intervalDays = item.intervalDays ?? 0;
            const isMastered =
              typeof item.isMastered === "boolean"
                ? item.isMastered
                : intervalDays >= 21;
            const typeLabel = item.knowledgeType
              ? TYPE_NAMES[item.knowledgeType as KnowledgeUnitType] || item.knowledgeType
              : "Kiến thức";

            return (
              <Link
                key={item.id}
                href={`/srs/detail/${item.id}`}
                className="h-[62px] shrink-0 px-3 py-2 rounded-xl bg-slate-50/80 dark:bg-[#0e161e]/60 border border-slate-200/70 dark:border-slate-800 hover:border-[#5B8267]/40 dark:hover:border-[#5B8267]/50 transition-colors flex items-center justify-between gap-3 group"
              >
                {/* Rank & Word info */}
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center text-[10.5px] font-extrabold shrink-0 ${
                      idx === 0
                        ? "bg-amber-500/20 text-amber-700 dark:text-amber-300"
                        : idx === 1
                        ? "bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200"
                        : idx === 2
                        ? "bg-amber-700/15 text-amber-800 dark:text-amber-400"
                        : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                    }`}
                  >
                    {idx + 1}
                  </span>

                  <div className="min-w-0">
                    <div className="flex items-baseline gap-1.5 flex-wrap">
                      <span className="text-sm font-bold text-[#2D3436] dark:text-white group-hover:text-[#5B8267] dark:group-hover:text-[#a3c4ad] transition-colors leading-tight">
                        {item.expression}
                      </span>
                      {item.reading && item.reading !== item.expression && (
                        <span className="text-xs font-medium text-slate-400 font-sans leading-tight">
                          「{item.reading}」
                        </span>
                      )}
                    </div>
                    <p className="text-[11.5px] text-slate-600 dark:text-slate-300 line-clamp-1 mt-0.5">
                      {item.meaning}
                    </p>
                  </div>
                </div>

                {/* Badges & SRS Retention */}
                <div className="flex flex-col items-end gap-1 shrink-0 tabular-nums">
                  <div className="flex items-center gap-1">
                    {item.jlptLevel && (
                      <span className="px-1.5 py-0.5 rounded text-[9.5px] font-bold bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                        {item.jlptLevel}
                      </span>
                    )}
                    <span className="px-1.5 py-0.5 rounded text-[9.5px] font-medium bg-slate-100 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400">
                      {typeLabel}
                    </span>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 text-[10.5px] font-bold ${
                      isMastered
                        ? "text-[#5B8267] dark:text-[#a3c4ad]"
                        : "text-amber-600 dark:text-amber-400"
                    }`}
                  >
                    {isMastered ? (
                      <CheckCircle2 className="w-3 h-3 shrink-0" />
                    ) : (
                      <Clock className="w-3 h-3 shrink-0" />
                    )}
                    <span>
                      {isMastered ? "Thành thạo" : intervalDays >= 7 ? "Mới quen" : "Đang ôn"} · {intervalDays}d
                    </span>
                  </span>
                </div>
              </Link>
            );
          })
        )}
      </div>

      {/* Nút đi vào detail xem thống kê tổng của phân độ phủ kiến thức */}
      <Link
        href={`/statistics/coverage?${query}`}
        className="w-full py-2.5 px-4 rounded-xl font-bold text-xs bg-slate-100 hover:bg-slate-200/80 dark:bg-slate-800/80 dark:hover:bg-slate-700 text-[#2D3436] dark:text-slate-100 border border-slate-200/80 dark:border-slate-700/80 transition-all flex items-center justify-center gap-2 group shadow-xs shrink-0 mt-auto"
      >
        <span>Xem thống kê chi tiết độ phủ kiến thức</span>
        <ArrowRight className="w-3.5 h-3.5 text-[#5B8267] dark:text-[#a3c4ad] group-hover:translate-x-0.5 transition-transform" />
      </Link>
    </section>
  );
}
