"use client";

import React, { useState, useMemo, useEffect } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  X,
  BookOpen,
  CheckCircle2,
  Clock,
  Search,
  Sparkles,
  Bookmark,
  ExternalLink,
  Layers,
  Play,
  Filter,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import {
  WatchedVideoHistoryItem,
  HistoryLearningUnit,
  formatTimeSeconds,
  watchHistoryService,
} from "@/services/watch-history-service";
import {
  groupWatchHistoryLearningUnits,
  matchesHistoryUnitSearch,
} from "@/lib/watch-history-dedup";
import { srsApi } from "@/api/srs.api";
import { cn } from "@/lib/utils";
import toast from "react-hot-toast";
import { getApiErrorMessage } from "@/lib/api-error";

interface HistoryLearningUnitsModalProps {
  video: WatchedVideoHistoryItem | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdateFlashcard?: (unitId: string, isSaved: boolean) => void;
}

export function HistoryLearningUnitsModal({
  video,
  isOpen,
  onClose,
  onUpdateFlashcard,
}: HistoryLearningUnitsModalProps) {
  const [isMounted, setIsMounted] = useState(false);
  const [activeFilter, setActiveFilter] = useState<"all" | "encountered" | "not_encountered">("all");
  const [selectedJlpt, setSelectedJlpt] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [localUnits, setLocalUnits] = useState<HistoryLearningUnit[]>([]);
  const [togglingKeys, setTogglingKeys] = useState<Record<string, boolean>>({});
  const [expandedUnitIds, setExpandedUnitIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (video) {
      setLocalUnits(groupWatchHistoryLearningUnits(video.learningUnits || []));
    }
  }, [video]);

  useEffect(() => {
    setExpandedUnitIds({});
  }, [video?.videoId]);

  // Lọc danh sách theo Tab, JLPT và Tìm kiếm
  const filteredUnits = useMemo(() => {
    return localUnits.filter((u) => {
      // 1. Lọc theo trạng thái chạm
      if (activeFilter === "encountered" && !u.isEncountered) return false;
      if (activeFilter === "not_encountered" && u.isEncountered) return false;

      // 2. Lọc theo JLPT
      if (selectedJlpt !== "all" && u.jlptLevel !== selectedJlpt) return false;

      // 3. Tìm kiếm theo từ, cách đọc, nghĩa
      if (searchQuery.trim() && !matchesHistoryUnitSearch(u, searchQuery)) {
        return false;
      }

      return true;
    });
  }, [localUnits, activeFilter, selectedJlpt, searchQuery]);

  const encounteredCount = useMemo(
    () => localUnits.filter((u) => u.isEncountered).length,
    [localUnits]
  );
  const notEncounteredCount = localUnits.length - encounteredCount;

  // Xử lý lưu / gỡ lưu SRS (Spaced Repetition System) — thống nhất với trang Xem video & Lịch sử
  const handleToggleFlashcard = async (unit: HistoryLearningUnit, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!video) return;

    const toggleKey = unit.knowledgeMeaningId || unit.id;
    if (togglingKeys[toggleKey]) return;

    const prevSavedState = Boolean(unit.isSavedToFlashcard);
    const prevSavedItemId = unit.savedItemId;
    const nextSavedState = !prevSavedState;

    setTogglingKeys((prev) => ({ ...prev, [toggleKey]: true }));

    // Cập nhật tức thì trên UI cho tất cả các câu thoại cùng từ vựng gốc (knowledgeMeaningId)
    const applyState = (isSaved: boolean, savedId?: string) => {
      setLocalUnits((prev) =>
        prev.map((item) => {
          const isSameMeaning =
            unit.knowledgeMeaningId && item.knowledgeMeaningId
              ? item.knowledgeMeaningId === unit.knowledgeMeaningId
              : item.id === unit.id;
          return isSameMeaning
            ? { ...item, isSavedToFlashcard: isSaved, savedItemId: savedId }
            : item;
        })
      );
    };

    applyState(nextSavedState, prevSavedItemId);

    try {
      if (nextSavedState) {
        if (unit.knowledgeMeaningId) {
          const createdId = await srsApi.saveSavedItem({ meaningId: unit.knowledgeMeaningId });
          applyState(true, createdId || prevSavedItemId);
        }
      } else {
        let targetSavedItemId = unit.savedItemId;
        if (!targetSavedItemId) {
          const savedList = await srsApi.getSavedItems({ pageSize: 500 });
          const matched = savedList.find(
            (s) =>
              (unit.knowledgeMeaningId &&
                (s.meaningId === unit.knowledgeMeaningId ||
                  s.knowledgeMeaningId === unit.knowledgeMeaningId)) ||
              s.expression === unit.expression
          );
          targetSavedItemId = matched?.id;
        }
        if (targetSavedItemId) {
          try {
            await srsApi.deleteSavedItem(targetSavedItemId);
          } catch (err: any) {
            if (err?.response?.status !== 404) {
              throw err;
            }
          }
        }
        applyState(false, undefined);
      }

      watchHistoryService.toggleFlashcard(video.videoId, unit.id);
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("srs_saved_items_changed"));
      }
      if (onUpdateFlashcard) {
        onUpdateFlashcard(unit.id, nextSavedState);
      }
    } catch (err: unknown) {
      // Rollback về trạng thái cũ nếu API thất bại và hiển thị lý do rõ ràng
      applyState(prevSavedState, prevSavedItemId);
      toast.error(
        getApiErrorMessage(
          err,
          nextSavedState
            ? `Không thể lưu "${unit.expression}" vào SRS. Vui lòng thử lại.`
            : `Không thể gỡ "${unit.expression}" khỏi SRS. Vui lòng thử lại.`
        ),
        { duration: 4500 }
      );
    } finally {
      setTogglingKeys((prev) => ({ ...prev, [toggleKey]: false }));
    }
  };

  if (!isOpen || !video || !isMounted) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[99999] w-screen h-screen flex items-center justify-center p-3 sm:p-5 overflow-hidden"
    >
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/70 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
      />

      {/* Modal Dialog */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 w-full max-w-4xl max-h-[92vh] flex flex-col rounded-3xl bg-white dark:bg-[#121922] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200"
      >
        {/* ── Modal Header ── */}
        <div className="px-5 py-4 sm:px-6 sm:py-5 border-b border-slate-100 dark:border-slate-800 flex items-start justify-between gap-4 bg-slate-50/70 dark:bg-[#0e141b]/70">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap text-xs">
              <span className="inline-flex items-center gap-1 font-bold text-[#5B8267] dark:text-[#7ba989]">
                <BookOpen className="w-4 h-4" />
                <span>Tiến độ tiếp thu từ vựng &amp; ngữ pháp</span>
              </span>
              <span className="text-slate-400">•</span>
              <span className="text-slate-500 font-mono text-[11px]">
                {formatTimeSeconds(video.effectiveWatchDuration)} / {video.durationFormatted} ({video.watchCoveragePercent}% thời lượng)
              </span>
            </div>

            <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white truncate">
              {video.title}
            </h3>

            <p className="text-xs text-slate-500 dark:text-slate-400">
              Nguyên tắc: Chỉ ghi nhận từ vựng là <strong>&ldquo;Đã gặp&rdquo;</strong> khi bạn đã thực sự phát video qua câu thoại chứa từ đó.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
            title="Đóng modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* ── Filter Bar & Metrics ── */}
        <div className="px-5 py-3 sm:px-6 border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-[#121922] space-y-3">
          {/* Top row: Status Tabs + Counters */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center bg-slate-100 dark:bg-slate-800/80 p-0.5 rounded-xl text-xs font-semibold">
              <button
                type="button"
                onClick={() => setActiveFilter("all")}
                className={cn(
                  "px-3 py-1.5 rounded-lg transition-all cursor-pointer",
                  activeFilter === "all"
                    ? "bg-white dark:bg-[#1a2533] text-slate-900 dark:text-white shadow-xs font-bold"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
                )}
              >
                Tất cả ({localUnits.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveFilter("encountered")}
                className={cn(
                  "px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer",
                  activeFilter === "encountered"
                    ? "bg-white dark:bg-[#1a2533] text-[#5B8267] dark:text-[#7ba989] shadow-xs font-bold"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
                )}
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-[#5B8267]" />
                <span>Đã chạm ({encounteredCount})</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveFilter("not_encountered")}
                className={cn(
                  "px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer",
                  activeFilter === "not_encountered"
                    ? "bg-white dark:bg-[#1a2533] text-amber-600 dark:text-amber-400 shadow-xs font-bold"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
                )}
              >
                <Clock className="w-3.5 h-3.5 text-amber-500" />
                <span>Chưa chạm ({notEncounteredCount})</span>
              </button>
            </div>

            {/* Quick summary absorption badge */}
            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-500 dark:text-slate-400">Tỷ lệ chạm:</span>
              <span className="px-2.5 py-0.5 rounded-full font-bold bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] border border-[#5B8267]/30">
                {video.absorptionRatePercent}% ({encounteredCount}/{localUnits.length})
              </span>
            </div>
          </div>

          {/* Bottom row: Search & JLPT Level Select */}
          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm từ vựng, cách đọc hoặc bản dịch..."
                className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none focus:border-[#5B8267]"
              />
            </div>

            {/* JLPT Filter Chips */}
            <div className="flex items-center gap-1 text-xs">
              {["all", "N5", "N4", "N3", "N2", "N1"].map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setSelectedJlpt(lvl)}
                  className={cn(
                    "px-2.5 py-1 rounded-lg font-bold text-[11px] transition-all cursor-pointer border",
                    selectedJlpt === lvl
                      ? "bg-[#5B8267] text-white border-[#5B8267]"
                      : "bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-[#5B8267]"
                  )}
                >
                  {lvl === "all" ? "Tất cả cấp" : lvl}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* ── LearningUnits List ── */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-2.5 bg-slate-50/40 dark:bg-[#0b1016]">
          {filteredUnits.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400 space-y-2">
              <BookOpen className="w-8 h-8 text-slate-300 dark:text-slate-700 mx-auto" />
              <p className="font-semibold text-slate-600 dark:text-slate-300">
                Không tìm thấy từ vựng nào phù hợp
              </p>
              <p className="text-[11px]">
                Hãy thử đổi từ khóa tìm kiếm hoặc chọn bộ lọc &ldquo;Tất cả&rdquo;.
              </p>
            </div>
          ) : (
            filteredUnits.map((unit) => {
              const isEncountered = unit.isEncountered;
              const occurrences =
                unit.occurrences && unit.occurrences.length > 0 ? unit.occurrences : [];
              const occurrenceCount = unit.occurrenceCount ?? (occurrences.length || 1);
              const encounteredOccurrenceCount =
                unit.encounteredOccurrenceCount ??
                (occurrences.length > 0
                  ? occurrences.filter((occ) => occ.isEncountered).length
                  : isEncountered
                    ? 1
                    : 0);
              const isExpanded = !!expandedUnitIds[unit.id];

              return (
                <div
                  key={unit.id}
                  className={cn(
                    "p-3.5 rounded-2xl border transition-all grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_auto] items-start sm:items-center gap-3",
                    isEncountered
                      ? "bg-white dark:bg-[#141d27] border-slate-200/90 dark:border-slate-800 shadow-2xs hover:border-[#5B8267]/50"
                      : "bg-slate-100/60 dark:bg-slate-900/40 border-slate-200/60 dark:border-slate-800/60 opacity-80"
                  )}
                >
                  {/* Left: Expression & Details */}
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      {unit.isSavedToFlashcard && unit.savedItemId ? (
                        <Link
                          href={`/srs/detail/${unit.savedItemId}`}
                          title="Xem chi tiết thẻ trong sổ tay SRS"
                          className="font-japanese font-bold text-base text-slate-900 dark:text-white hover:text-[#5B8267] dark:hover:text-emerald-400 transition-colors"
                        >
                          {unit.expression}
                        </Link>
                      ) : (
                        <span className="font-japanese font-bold text-base text-slate-900 dark:text-white">
                          {unit.expression}
                        </span>
                      )}
                      {unit.reading && unit.reading !== unit.expression && (
                        <span className="font-japanese text-xs text-[#5B8267] dark:text-[#7ba989] font-medium">
                          【{unit.reading}】
                        </span>
                      )}
                      <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] border border-[#5B8267]/20">
                        {unit.jlptLevel}
                      </span>
                      {unit.pos && (
                        <span className="px-1.5 py-0.2 rounded text-[10px] text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800">
                          {unit.pos}
                        </span>
                      )}
                      <span className="text-[11px] font-mono text-slate-400">
                        {occurrenceCount > 1 ? "Mốc đầu:" : "Mốc:"}{" "}
                        {formatTimeSeconds(unit.startTime)} → {formatTimeSeconds(unit.endTime)}
                      </span>
                      {occurrenceCount > 1 && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedUnitIds((prev) => ({
                                ...prev,
                                [unit.id]: !prev[unit.id],
                              }))
                            }
                            aria-expanded={isExpanded}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/70 hover:bg-amber-100 dark:hover:bg-amber-900/40 transition-colors cursor-pointer"
                          >
                            <span>Xuất hiện {occurrenceCount} lần</span>
                            {isExpanded ? (
                              <ChevronUp className="w-3 h-3" />
                            ) : (
                              <ChevronDown className="w-3 h-3" />
                            )}
                          </button>
                          <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                            Đã chạm {encounteredOccurrenceCount}/{occurrenceCount} vị trí
                          </span>
                        </>
                      )}
                    </div>

                    <p className="text-xs sm:text-[13px] text-slate-700 dark:text-slate-200 font-medium">
                      🇻🇳 {unit.meaningVi}
                    </p>

                    {unit.cueText && (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 italic font-japanese truncate max-w-xl">
                        &ldquo;{unit.cueText}&rdquo;
                      </p>
                    )}
                  </div>

                  {isExpanded && occurrenceCount > 1 && occurrences.length > 0 && (
                    <div className="order-3 sm:order-none sm:col-span-2 sm:row-start-2 pt-2.5 border-t border-slate-200/70 dark:border-slate-700/60 space-y-1.5">
                      <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        Chi tiết {occurrenceCount} lần xuất hiện trong video
                      </p>
                      <div className="space-y-1.5">
                        {occurrences.map((occ, idx) => (
                          <div
                            key={occ.learningUnitId || `${unit.id}-occ-${idx}`}
                            className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white/80 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-700/60 text-xs"
                          >
                            <div className="flex-1 min-w-0 space-y-0.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                                  #{idx + 1}
                                </span>
                                <span className="text-[11px] font-mono text-slate-600 dark:text-slate-300">
                                  {formatTimeSeconds(occ.startTime)} → {formatTimeSeconds(occ.endTime)}
                                </span>
                                <span
                                  className={cn(
                                    "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold",
                                    occ.isEncountered
                                      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                      : "bg-slate-200/70 dark:bg-slate-700/70 text-slate-600 dark:text-slate-300"
                                  )}
                                >
                                  {occ.isEncountered
                                    ? `Đã chạm${occ.encounterCount > 1 ? ` (${occ.encounterCount}x)` : ""}`
                                    : "Chưa chạm"}
                                </span>
                              </div>
                              {occ.cueText && (
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 italic font-japanese truncate">
                                  &ldquo;{occ.cueText}&rdquo;
                                </p>
                              )}
                            </div>
                            <Link
                              href={`/watch/${video.videoId}?t=${Math.floor(occ.startTime)}`}
                              onClick={onClose}
                              className="inline-flex items-center gap-1 self-end sm:self-center shrink-0 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-emerald-500 hover:text-white text-[11px] font-semibold text-slate-700 dark:text-slate-200 transition-colors"
                            >
                              <Play className="w-3 h-3" />
                              Xem vị trí
                            </Link>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Right: Encounter Badge & Action */}
                  <div className="order-2 sm:order-none sm:col-start-2 sm:row-start-1 flex items-center gap-2 justify-self-end sm:self-center shrink-0">
                    {/* Status Badge */}
                    {isEncountered ? (
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-bold border transition-colors",
                          (unit.encounterCount ?? 1) > 1
                            ? "bg-emerald-500/15 text-emerald-800 dark:text-emerald-200 border-emerald-500/40 shadow-xs"
                            : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30"
                        )}
                        title={
                          (unit.encounterCount ?? 1) > 1
                            ? `Đã nghe lặp lại câu thoại chứa từ này ${unit.encounterCount} lần`
                            : "Đã tiếp xúc 1 lần khi xem qua câu thoại"
                        }
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                        <span>
                          {(unit.encounterCount ?? 1) > 1
                            ? `Đã chạm (${unit.encounterCount} lần)`
                            : "Đã chạm (1 lần)"}
                        </span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-bold bg-slate-200/80 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        <span>Chưa xem đến</span>
                      </span>
                    )}

                    {/* SRS Toggle Button (đồng bộ với trang Lịch sử & Xem video) */}
                    {(() => {
                      const isToggling = Boolean(togglingKeys[unit.knowledgeMeaningId || unit.id]);
                      return (
                        <button
                          type="button"
                          disabled={isToggling}
                          onClick={(e) => handleToggleFlashcard(unit, e)}
                          className={cn(
                            "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border disabled:opacity-50",
                            unit.isSavedToFlashcard
                              ? "bg-[#5B8267] hover:bg-rose-600 text-white border-[#5B8267] hover:border-rose-600 shadow-xs"
                              : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-[#5B8267] hover:text-[#5B8267] dark:hover:text-emerald-400"
                          )}
                          title={
                            unit.isSavedToFlashcard
                              ? "Đã lưu vào SRS — Bấm để gỡ khỏi sổ tay SRS"
                              : "Lưu vào sổ tay SRS để ôn tập ngắt quãng"
                          }
                        >
                          <Bookmark className={cn("w-3.5 h-3.5", unit.isSavedToFlashcard && "fill-current")} />
                          <span className="hidden sm:inline">
                            {isToggling
                              ? unit.isSavedToFlashcard
                                ? "Đang gỡ..."
                                : "Đang lưu..."
                              : unit.isSavedToFlashcard
                              ? "Đã lưu SRS"
                              : "Lưu SRS"}
                          </span>
                        </button>
                      );
                    })()}

                    {/* Quick jump to watch at that timestamp */}
                    <Link
                      href={`/watch/${video.videoId}?t=${Math.floor(unit.startTime)}`}
                      className="p-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-[#5B8267] hover:border-[#5B8267] transition-colors"
                      title={`Phát video tại mốc ${formatTimeSeconds(unit.startTime)}`}
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                    </Link>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* ── Modal Footer ── */}
        <div className="p-4 sm:p-5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0e141b]/70 flex items-center justify-between gap-4">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Hiển thị {filteredUnits.length} / {localUnits.length} đơn vị học tập
          </span>

          <div className="flex items-center gap-2">
            {video.watchCoveragePercent >= 90 ? (
              <Link
                href={`/watch/${video.videoId}`}
                title="Video đã hoàn thành — bấm để xem lại từ đầu"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-emerald-300/80 dark:border-emerald-700/70 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100/80 dark:hover:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 text-xs font-bold transition-all shadow-2xs cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>Đã hoàn thành</span>
              </Link>
            ) : (
              <Link
                href={`/watch/${video.videoId}?t=${Math.floor(video.lastPosition || 0)}`}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#5B8267] hover:bg-[#4a6b54] text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Học tiếp tại {formatTimeSeconds(video.lastPosition || 0)}</span>
              </Link>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Đóng
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

