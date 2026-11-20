"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  History,
  Clock,
  BookOpen,
  CheckCircle2,
  Play,
  RotateCcw,
  Trash2,
  Search,
  Filter,
  Sparkles,
  Info,
  ChevronRight,
  Layers,
  ArrowRight,
  SlidersHorizontal,
  Bookmark,
  Check,
  AlertTriangle,
} from "lucide-react";
import {
  watchHistoryService,
  WatchedVideoHistoryItem,
  HistoryLearningUnit,
  formatTimeSeconds,
} from "@/services/watch-history-service";
import { videoTrackingApi } from "@/api/video-tracking.api";
import { srsApi } from "@/api/srs.api";
import type {
  WatchedVideoHistoryItemDto,
  EncounteredVocabularySuggestionDto,
  KrashenVideoRecommendationDto,
  VocabularyCoverageOverviewDto,
} from "@/types/video-tracking";
import { HistoryStatsOverview } from "@/components/history/history-stats-overview";
import { HistoryTimelineBar } from "@/components/history/history-timeline-bar";
import { HistoryLearningUnitsModal } from "@/components/history/history-learning-units-modal";
import { cn } from "@/lib/utils";

function formatRelativeWatchedTime(isoDate: string): string {
  try {
    const dt = new Date(isoDate);
    if (isNaN(dt.getTime())) return "Gần đây";
    const diffMinutes = Math.max(1, Math.floor((Date.now() - dt.getTime()) / 60000));
    if (diffMinutes < 60) return `${diffMinutes} phút trước`;
    const diffHours = Math.floor(diffMinutes / 60);
    if (diffHours < 24) return `${diffHours} giờ trước`;
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays} ngày trước`;
  } catch {
    return "Gần đây";
  }
}

function mapDtoToHistoryItem(dto: WatchedVideoHistoryItemDto): WatchedVideoHistoryItem {
  const validLevels = ["N5", "N4", "N3", "N2", "N1"] as const;
  return {
    videoId: dto.videoId,
    slug: dto.slug ?? undefined,
    title: dto.title,
    japaneseTitle: dto.japaneseTitle ?? undefined,
    thumbnail:
      dto.thumbnail ||
      "https://images.unsplash.com/photo-1542051841857-5f90071e7989?w=640&auto=format&fit=crop&q=80",
    duration: dto.duration,
    durationFormatted: dto.durationFormatted,
    seriesId: dto.seriesId ?? undefined,
    seriesTitle: dto.seriesTitle ?? undefined,
    categoryName: dto.categoryName ?? undefined,
    lastWatchedAt: dto.lastWatchedAt,
    lastWatchedAtFormatted: formatRelativeWatchedTime(dto.lastWatchedAt),
    lastPosition: dto.lastPosition,
    watchedIntervals: (dto.watchedIntervals || []).map((pair) => ({
      start: Number(pair[0] ?? 0),
      end: Number(pair[1] ?? 0),
    })),
    effectiveWatchDuration: dto.effectiveWatchDuration,
    watchCoveragePercent: dto.watchCoveragePercent,
    totalLearningUnitsCount: dto.totalLearningUnitsCount,
    encounteredUnitsCount: dto.encounteredUnitsCount,
    absorptionRatePercent: dto.absorptionRatePercent,
    learningUnits: (dto.learningUnits || []).map((u): HistoryLearningUnit => {
      const normalizedJlpt = validLevels.includes(u.jlptLevel as any)
        ? (u.jlptLevel as "N5" | "N4" | "N3" | "N2" | "N1")
        : "N4";
      return {
        id: u.id,
        knowledgeMeaningId: u.knowledgeMeaningId,
        savedItemId: u.savedItemId ?? undefined,
        expression: u.expression,
        reading: u.reading ?? undefined,
        meaningVi: u.meaningVi,
        jlptLevel: normalizedJlpt,
        pos: u.pos ?? undefined,
        startTime: u.startTime,
        endTime: u.endTime,
        cueText: u.cueText,
        isEncountered: u.isEncountered,
        encounterCount: u.encounterCount,
        rawPlaybackCount: u.rawPlaybackCount,
        isSavedToFlashcard: u.isSavedToFlashcard,
      };
    }),
  };
}

export default function WatchHistoryPage() {
  const [historyItems, setHistoryItems] = useState<WatchedVideoHistoryItem[]>([]);
  const [suggestions, setSuggestions] = useState<EncounteredVocabularySuggestionDto[]>([]);
  const [recommendations, setRecommendations] = useState<KrashenVideoRecommendationDto[]>([]);
  const [coverageOverview, setCoverageOverview] = useState<VocabularyCoverageOverviewDto | null>(null);
  const [savingMeaningIds, setSavingMeaningIds] = useState<Record<string, boolean>>({});
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [activeTab, setActiveTab] = useState<"all" | "in_progress" | "high_progress" | "completed">("all");
  const [sortBy, setSortBy] = useState<"recent" | "coverage" | "units">("recent");

  // Modal State
  const [selectedVideo, setSelectedVideo] = useState<WatchedVideoHistoryItem | null>(null);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);

  // Toast / Confirm State
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState<boolean>(false);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  // 1. Tải danh sách lịch sử & dữ liệu Adaptive Immersion (Cases 1, 3, 4) từ Backend API
  const loadHistory = async () => {
    setIsLoading(true);
    try {
      const [historyRes, suggestionsRes, recommendationsRes, coverageRes] = await Promise.allSettled([
        videoTrackingApi.getWatchHistory(),
        videoTrackingApi.getVocabularySuggestions(8),
        videoTrackingApi.getVideoRecommendations({ limit: 4 }),
        videoTrackingApi.getVocabularyCoverage(),
      ]);

      if (historyRes.status === "fulfilled" && Array.isArray(historyRes.value) && historyRes.value.length > 0) {
        setHistoryItems(historyRes.value.map(mapDtoToHistoryItem));
      } else {
        setHistoryItems(watchHistoryService.getAll());
      }

      if (suggestionsRes.status === "fulfilled") {
        setSuggestions(suggestionsRes.value || []);
      }

      if (recommendationsRes.status === "fulfilled") {
        setRecommendations(recommendationsRes.value || []);
      }

      if (coverageRes.status === "fulfilled") {
        setCoverageOverview(coverageRes.value);
      }
    } catch {
      const data = watchHistoryService.getAll();
      setHistoryItems(data);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadHistory();
  }, []);

  // 2. Khôi phục dữ liệu mẫu (Reset to Mock)
  const handleResetMock = () => {
    const defaultData = watchHistoryService.resetToDefaultMock();
    setHistoryItems(defaultData);
    showToast("Đã khôi phục dữ liệu mẫu lịch sử xem theo triết lý 'Xem đến đâu - Chạm từ đến đó'!");
  };

  // 3. Xóa một video khỏi lịch sử
  const handleDeleteItem = async (videoId: string, title: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm(`Bạn có chắc chắn muốn xóa "${title}" khỏi lịch sử xem không?`)) {
      return;
    }
    try {
      await videoTrackingApi.deleteVideoWatchHistory(videoId);
    } catch {
      // Fallback local
    }
    watchHistoryService.deleteItem(videoId);
    setHistoryItems((prev) => prev.filter((item) => item.videoId !== videoId));
    showToast(`Đã xóa video "${title}" khỏi lịch sử!`);
  };

  // 4. Xóa toàn bộ lịch sử
  const handleClearAllHistory = async () => {
    try {
      await videoTrackingApi.clearAllWatchHistory();
    } catch {
      // Fallback local
    }
    watchHistoryService.clearAll();
    setHistoryItems([]);
    setConfirmClearAll(false);
    showToast("Đã xóa sạch toàn bộ lịch sử xem video!");
  };

  // Lưu từ vựng gợi ý (Case 1) vào Flashcard SRS
  const handleSaveSuggestedVocabulary = async (item: EncounteredVocabularySuggestionDto) => {
    setSavingMeaningIds((prev) => ({ ...prev, [item.knowledgeMeaningId]: true }));
    try {
      await srsApi.saveSavedItem({ meaningId: item.knowledgeMeaningId });
      setSuggestions((prev) =>
        prev.filter((s) => s.knowledgeMeaningId !== item.knowledgeMeaningId)
      );
      showToast(`Đã thêm "${item.expression}" vào bộ thẻ SRS!`);
    } catch {
      showToast(`Không thể lưu "${item.expression}" (có thể đã có trong SRS).`);
    } finally {
      setSavingMeaningIds((prev) => ({ ...prev, [item.knowledgeMeaningId]: false }));
    }
  };

  // 5. Mở modal kiểm tra danh sách từ vựng đã chạm
  const handleOpenUnitsModal = (video: WatchedVideoHistoryItem) => {
    setSelectedVideo(video);
    setIsModalOpen(true);
  };

  // 6. Lọc và sắp xếp danh sách
  const filteredItems = useMemo(() => {
    return historyItems
      .filter((item) => {
        // Tab lọc mức độ hoàn thành
        if (activeTab === "in_progress" && item.watchCoveragePercent >= 80) return false;
        if (activeTab === "high_progress" && (item.watchCoveragePercent < 80 || item.watchCoveragePercent >= 100))
          return false;
        if (activeTab === "completed" && item.watchCoveragePercent < 100) return false;

        // Tìm kiếm
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase().trim();
          const matchTitle = item.title?.toLowerCase().includes(q);
          const matchJa = item.japaneseTitle?.toLowerCase().includes(q);
          const matchSeries = item.seriesTitle?.toLowerCase().includes(q);
          const matchCat = item.categoryName?.toLowerCase().includes(q);
          if (!matchTitle && !matchJa && !matchSeries && !matchCat) return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === "coverage") {
          return b.watchCoveragePercent - a.watchCoveragePercent;
        }
        if (sortBy === "units") {
          return b.encounteredUnitsCount - a.encounteredUnitsCount;
        }
        // recent
        return new Date(b.lastWatchedAt).getTime() - new Date(a.lastWatchedAt).getTime();
      });
  }, [historyItems, activeTab, searchQuery, sortBy]);

  return (
    <div className="w-full space-y-6 pb-20 select-none">
      {/* ── Toast Notification ── */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-[9999] flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-2xl bg-[#5B8267] text-white text-xs font-semibold animate-in fade-in slide-in-from-bottom-2 border border-white/20">
          <Check className="w-4 h-4 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* ── 1. Page Header ── */}
      <div className="relative rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#121924] p-5 sm:p-6 shadow-sm overflow-hidden">
        {/* Decorative background glow */}
        <div className="absolute -top-24 -right-24 w-80 h-80 rounded-full bg-[#5B8267]/10 dark:bg-[#5B8267]/5 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Lịch sử bài học &amp; Tiến độ từ vựng
            </h1>
          </div>

          {/* Quick actions: Reset Mock & Clear All */}
          <div className="flex items-center gap-2.5 flex-wrap shrink-0">
            <button
              type="button"
              onClick={handleResetMock}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shadow-2xs cursor-pointer"
              title="Khôi phục các kịch bản mẫu: Xem lướt bỏ dở, tua nhảy cóc, xem hoàn tất..."
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#5B8267]" />
              <span>Khôi phục dữ liệu mẫu</span>
            </button>

            {historyItems.length > 0 && (
              <button
                type="button"
                onClick={() => setConfirmClearAll(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-500 hover:text-red-600 hover:border-red-300 dark:hover:border-red-900 text-xs font-semibold transition-colors shadow-2xs cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Xóa toàn bộ</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ── 2. Top Stats Overview (4 Cards) ── */}
      <HistoryStatsOverview items={historyItems} />

      {/* ── 2B. Adaptive Immersion Intelligence (Cases 4, 1, 3) ── */}
      {(coverageOverview || suggestions.length > 0 || recommendations.length > 0) && (
        <div className="space-y-4">
          {/* Case 4: Real Immersion Vocabulary Coverage & Exposure Depth */}
          {coverageOverview && (
            <div className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#121924] p-5 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#5B8267]" />
                  <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                    Độ phủ từ vựng thực tế qua Immersion (JLPT N5–N1 &amp; Độ sâu tiếp xúc)
                  </h2>
                </div>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Tính trên kho từ vựng xuất hiện trong toàn bộ video đã biên tập
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                {/* JLPT N5-N1 Coverage Progress Bars */}
                <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  {coverageOverview.levelCoverages.map((lvl) => (
                    <div
                      key={lvl.levelCode}
                      className="p-3 rounded-2xl bg-slate-50 dark:bg-[#0d141d] border border-slate-200/70 dark:border-slate-800 space-y-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
                          {lvl.levelCode}
                        </span>
                        <span className="text-xs font-bold text-[#5B8267] dark:text-[#7ba989]">
                          {lvl.coveragePercent}%
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-[#5B8267] rounded-full transition-all"
                          style={{ width: `${Math.min(100, lvl.coveragePercent)}%` }}
                        />
                      </div>
                      <div className="text-[10.5px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
                        <span>Chạm: {lvl.encounteredUnitsCount}/{lvl.totalUnitsCount}</span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* 4 Exposure Depth Buckets */}
                <div className="lg:col-span-5 grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div className="p-2.5 rounded-2xl bg-slate-50 dark:bg-[#0d141d] border border-slate-200/70 dark:border-slate-800">
                    <div className="text-[10.5px] text-slate-500">Nghe 1–2 lần</div>
                    <div className="text-base font-extrabold text-slate-800 dark:text-white">
                      {coverageOverview.exposureBuckets.justHeardOnceCount}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-2xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-900/40">
                    <div className="text-[10.5px] text-amber-700 dark:text-amber-300">Quen (&ge;3 lần, chưa lưu)</div>
                    <div className="text-base font-extrabold text-amber-700 dark:text-amber-300">
                      {coverageOverview.exposureBuckets.highFrequencyUnsavedCount}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-2xl bg-sky-50/70 dark:bg-sky-950/20 border border-sky-200/60 dark:border-sky-900/40">
                    <div className="text-[10.5px] text-sky-700 dark:text-sky-300">Đang ôn SRS</div>
                    <div className="text-base font-extrabold text-sky-700 dark:text-sky-300">
                      {coverageOverview.exposureBuckets.activeInSrsCount}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200/60 dark:border-emerald-900/40">
                    <div className="text-[10.5px] text-emerald-700 dark:text-emerald-300">Đã làm chủ</div>
                    <div className="text-base font-extrabold text-emerald-700 dark:text-emerald-300">
                      {coverageOverview.exposureBuckets.masteredCount}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Case 1 & Case 3 Side-by-Side Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Case 1: Selective Encountered Vocabulary Suggestions */}
            {suggestions.length > 0 && (
              <div className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#121924] p-5 shadow-xs space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <Bookmark className="w-4 h-4 text-[#5B8267]" />
                      <span>Gợi ý từ vựng đáng lưu vào SRS</span>
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Từ vựng bạn đã nghe ở nhiều video nhưng chưa thêm vào SRS
                    </p>
                  </div>
                </div>

                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {suggestions.map((sug) => {
                    const firstSource = sug.encounterSources?.[0];
                    const isSaving = !!savingMeaningIds[sug.knowledgeMeaningId];
                    return (
                      <div
                        key={sug.knowledgeMeaningId}
                        className="p-3 rounded-2xl bg-slate-50 dark:bg-[#0d141d] border border-slate-200/70 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-sm text-slate-900 dark:text-white">
                              {sug.expression}
                            </span>
                            {sug.reading && (
                              <span className="text-xs text-slate-500">({sug.reading})</span>
                            )}
                            {sug.jlptLevel && (
                              <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989]">
                                {sug.jlptLevel}
                              </span>
                            )}
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/10 text-amber-700 dark:text-amber-300">
                              Gặp {sug.totalEncounterCount} lần • {sug.distinctVideoCount} video
                            </span>
                          </div>
                          <p className="text-xs text-slate-700 dark:text-slate-300 font-medium">
                            {sug.meaning}
                          </p>
                          {firstSource && (
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                              Ngữ cảnh: &ldquo;{firstSource.sentence}&rdquo; ({firstSource.videoTitle})
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {firstSource && (
                            <Link
                              href={`/watch/${firstSource.videoId}?t=${Math.floor(firstSource.timestampSeconds || 0)}`}
                              className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:border-[#5B8267] transition-colors"
                              title="Mở video tại đúng giây xuất hiện câu thoại này"
                            >
                              ▶ Nghe lại
                            </Link>
                          )}
                          <button
                            type="button"
                            disabled={isSaving}
                            onClick={() => handleSaveSuggestedVocabulary(sug)}
                            className="px-2.5 py-1.5 rounded-xl bg-[#5B8267] hover:bg-[#4a6b54] disabled:opacity-50 text-white text-[11px] font-bold transition-colors cursor-pointer"
                          >
                            {isSaving ? "Đang lưu..." : "+ Lưu SRS"}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Case 3: Krashen i+1 Recommended Next Videos */}
            {recommendations.length > 0 && (
              <div className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#121924] p-5 shadow-xs space-y-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-emerald-500" />
                    <span>Gợi ý video theo năng lực hiện tại</span>
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Độ hiểu tối ưu giúp bạn nghe hiểu tự nhiên mà không bị quá tải tra từ điển
                  </p>
                </div>

                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {recommendations.map((rec) => (
                    <div
                      key={rec.videoId}
                      className="p-3 rounded-2xl bg-slate-50 dark:bg-[#0d141d] border border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className={cn(
                              "px-2 py-0.5 rounded-full text-[10px] font-bold",
                              rec.difficultyLabel === "Ideal"
                                ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30"
                                : "bg-sky-500/15 text-sky-700 dark:text-sky-300"
                            )}
                          >
                            Đã biết {Math.round(rec.knownRatio * 100)}% từ vựng
                          </span>
                          <span className="px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-[#5B8267]/10 text-[#5B8267] dark:text-[#7ba989]">
                            Phù hợp: {rec.comprehensibilityScore}%
                          </span>
                          {rec.categoryName && (
                            <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                              {rec.categoryName}
                            </span>
                          )}
                          <span className="text-[11px] text-slate-500">
                            ({rec.knownVocabularyCount}/{rec.totalVocabularyCount} từ • +{rec.newVocabularyCount} từ mới)
                          </span>
                        </div>
                        <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {rec.title}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {rec.recommendationReason}
                        </p>
                      </div>

                      <Link
                        href={`/watch/${rec.videoId}`}
                        className="px-3 py-1.5 rounded-xl bg-[#5B8267] hover:bg-[#4a6b54] text-white text-[11px] font-bold shrink-0 transition-colors"
                      >
                        ▶ Xem ngay
                      </Link>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── 3. Filter Bar & Controls ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {/* Status Tabs */}
        <div className="flex items-center bg-slate-100 dark:bg-slate-800/80 p-0.5 rounded-2xl text-xs font-semibold overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setActiveTab("all")}
            className={cn(
              "px-3.5 py-2 rounded-xl transition-all cursor-pointer whitespace-nowrap",
              activeTab === "all"
                ? "bg-white dark:bg-[#1a2533] text-slate-900 dark:text-white shadow-xs font-bold"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
            )}
          >
            Tất cả ({historyItems.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("in_progress")}
            className={cn(
              "px-3.5 py-2 rounded-xl transition-all cursor-pointer whitespace-nowrap",
              activeTab === "in_progress"
                ? "bg-white dark:bg-[#1a2533] text-slate-900 dark:text-white shadow-xs font-bold"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
            )}
          >
            Xem dở / Bỏ dở (&lt;80%)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("high_progress")}
            className={cn(
              "px-3.5 py-2 rounded-xl transition-all cursor-pointer whitespace-nowrap",
              activeTab === "high_progress"
                ? "bg-white dark:bg-[#1a2533] text-[#5B8267] dark:text-[#7ba989] shadow-xs font-bold"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
            )}
          >
            Gần hoàn tất (&gt;80%)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("completed")}
            className={cn(
              "px-3.5 py-2 rounded-xl transition-all cursor-pointer whitespace-nowrap",
              activeTab === "completed"
                ? "bg-white dark:bg-[#1a2533] text-emerald-600 dark:text-emerald-400 shadow-xs font-bold"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
            )}
          >
            Hoàn tất 100%
          </button>
        </div>

        {/* Search & Sort */}
        <div className="flex items-center gap-2.5">
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm theo tên bài học, series..."
              className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121924] text-xs text-slate-800 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none focus:border-[#5B8267]"
            />
          </div>

          <div className="flex items-center gap-1.5 text-xs text-slate-500 shrink-0">
            <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121924] text-slate-700 dark:text-slate-200 font-semibold text-xs focus:outline-none focus:border-[#5B8267] cursor-pointer"
            >
              <option value="recent">Gần đây nhất</option>
              <option value="coverage">Thời lượng xem cao nhất</option>
              <option value="units">Nhiều từ vựng chạm nhất</option>
            </select>
          </div>
        </div>
      </div>

      {/* ── 4. Danh sách Video đã xem (Watched Video Cards) ── */}
      {filteredItems.length === 0 ? (
        <div className="p-12 rounded-3xl bg-white dark:bg-[#121924] border border-dashed border-slate-200 dark:border-slate-800 text-center space-y-3">
          <History className="w-12 h-12 text-slate-300 dark:text-slate-700 mx-auto" />
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">
            {searchQuery
              ? "Không tìm thấy video nào phù hợp"
              : "Chưa có video nào trong lịch sử học tập"}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            {searchQuery
              ? "Hãy thử tìm kiếm bằng từ khóa khác hoặc xóa bộ lọc."
              : "Hãy bắt đầu phát một video bài học từ Kho Video, hoặc bấm nút 'Khôi phục dữ liệu mẫu' để trải nghiệm các kịch bản thực tế."}
          </p>
          <div className="pt-2 flex items-center justify-center gap-3">
            <Link
              href="/video_library"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#5B8267] text-white text-xs font-bold hover:bg-[#4a6b54] transition-colors shadow-xs"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Khám phá Kho Video</span>
            </Link>
            <button
              type="button"
              onClick={handleResetMock}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#5B8267]" />
              <span>Khôi phục dữ liệu mẫu</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredItems.map((item, idx) => {
            const isCompleted = item.watchCoveragePercent >= 100;

            return (
              <div
                key={item.videoId}
                className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#121924] p-4 sm:p-5 shadow-xs hover:shadow-md hover:border-[#5B8267]/40 transition-all flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-5 group"
              >
                {/* ── Left: Video Thumbnail with Duration badge ── */}
                <div className="relative w-full lg:w-72 aspect-video rounded-2xl overflow-hidden bg-slate-900 shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.thumbnail}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent pointer-events-none" />

                  {/* Badges on thumbnail */}
                  <div className="absolute top-2 left-2">
                    <span className="px-2 py-0.5 rounded-md bg-black/60 backdrop-blur-md text-white text-[10px] font-bold">
                      Tập #{idx + 1}
                    </span>
                  </div>

                  <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-black/80 font-mono text-[10px] text-white backdrop-blur-xs font-bold">
                    {item.durationFormatted}
                  </div>

                  {/* Coverage Pill on bottom left */}
                  <div className="absolute bottom-2 left-2">
                    <span
                      className={cn(
                        "px-2 py-0.5 rounded-md text-[10px] font-bold backdrop-blur-xs shadow-xs",
                        isCompleted
                          ? "bg-emerald-600 text-white"
                          : item.watchCoveragePercent >= 80
                          ? "bg-[#5B8267] text-white"
                          : "bg-slate-900/90 text-amber-300 border border-amber-500/30"
                      )}
                    >
                      {isCompleted ? "Đã xem 100%" : `Đã phát ${item.watchCoveragePercent}%`}
                    </span>
                  </div>
                </div>

                {/* ── Middle: Metadata & Visual Timeline Heatmap ── */}
                <div className="flex-1 min-w-0 space-y-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap text-xs text-slate-400">
                      {item.seriesTitle && (
                        <span className="font-semibold text-[#5B8267] dark:text-[#7ba989] truncate max-w-[200px]">
                          {item.seriesTitle}
                        </span>
                      )}
                      {item.categoryName && (
                        <>
                          <span>•</span>
                          <span className="px-2 py-0.2 rounded-full text-[10px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                            {item.categoryName}
                          </span>
                        </>
                      )}
                      <span>•</span>
                      <span className="font-mono text-[11px] text-slate-500">
                        {item.lastWatchedAtFormatted}
                      </span>
                    </div>

                    <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white line-clamp-2 leading-snug group-hover:text-[#5B8267] transition-colors">
                      {item.title}
                    </h3>

                    {item.japaneseTitle && (
                      <p className="text-xs font-japanese text-slate-500 dark:text-slate-400 truncate">
                        {item.japaneseTitle}
                      </p>
                    )}
                  </div>

                  {/* ── Visual Timeline Heatmap (Continuous Playback Intervals) ── */}
                  <div className="p-3 rounded-2xl bg-slate-50 dark:bg-[#0c131b] border border-slate-200/70 dark:border-slate-800 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-700 dark:text-slate-200 text-[11.5px] flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#5B8267]" />
                        <span>Dải thời gian phát thực tế:</span>
                      </span>
                      <span className="font-mono text-[11px] text-slate-500">
                        {formatTimeSeconds(item.effectiveWatchDuration)} / {item.durationFormatted}
                      </span>
                    </div>

                    {/* Timeline component */}
                    <HistoryTimelineBar
                      duration={item.duration}
                      intervals={item.watchedIntervals}
                      learningUnits={item.learningUnits}
                      onSelectUnit={() => handleOpenUnitsModal(item)}
                    />
                  </div>

                  {/* Numerical Chips */}
                  <div className="flex items-center gap-3 flex-wrap text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200">
                      <BookOpen className="w-3.5 h-3.5 text-emerald-500" />
                      <span>
                        Từ vựng đã chạm:{" "}
                        <strong className="text-emerald-600 dark:text-emerald-400">
                          {item.encounteredUnitsCount} / {item.totalLearningUnitsCount}
                        </strong>{" "}
                        ({item.absorptionRatePercent}%)
                      </span>
                    </span>
                  </div>
                </div>

                {/* ── Right: Action Buttons ── */}
                <div className="flex flex-row lg:flex-col items-center lg:items-end justify-between lg:justify-center gap-2.5 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-100 dark:border-slate-800 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleOpenUnitsModal(item)}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#5B8267]/30 hover:border-[#5B8267] bg-[#5B8267]/10 hover:bg-[#5B8267]/20 text-[#5B8267] dark:text-[#7ba989] text-xs font-bold transition-all shadow-2xs cursor-pointer w-full sm:w-auto"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Xem từ vựng ({item.encounteredUnitsCount}/{item.totalLearningUnitsCount})</span>
                  </button>

                  <Link
                    href={`/watch/${item.videoId}?t=${Math.floor(item.lastPosition || 0)}`}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#5B8267] hover:bg-[#4a6b54] text-white text-xs font-bold transition-all shadow-xs cursor-pointer w-full sm:w-auto"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Học tiếp ({formatTimeSeconds(item.lastPosition || 0)})</span>
                  </Link>

                  <button
                    type="button"
                    onClick={(e) => handleDeleteItem(item.videoId, item.title, e)}
                    className="p-2 rounded-xl text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
                    title="Xóa video này khỏi lịch sử xem"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── 5. Modal Chi Tiết Từ Vựng & Ngữ Pháp Đã Chạm ── */}
      <HistoryLearningUnitsModal
        video={selectedVideo}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onUpdateFlashcard={(unitId, isSaved) => {
          showToast(
            isSaved
              ? "Đã lưu từ vựng vào SRS để ôn tập ngắt quãng!"
              : "Đã xóa từ vựng khỏi danh sách ôn tập SRS."
          );
          void loadHistory();
        }}
      />

      {/* ── 6. Modal Xác Nhận Xóa Toàn Bộ Lịch Sử ── */}
      {confirmClearAll && (
        <div className="fixed inset-0 z-[9999] w-screen h-screen flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setConfirmClearAll(false)}
          />
          <div className="relative z-10 w-full max-w-md bg-white dark:bg-[#151f28] rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-4 animate-in zoom-in-95 duration-200">
            <div className="w-12 h-12 rounded-2xl bg-red-500/10 text-red-600 flex items-center justify-center">
              <Trash2 className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Xác nhận xóa toàn bộ lịch sử xem?
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Thao tác này sẽ xóa sạch các dải thời gian phát thực tế và tiến độ chạm từ vựng của tất cả các video. Bạn có thể khôi phục lại dữ liệu mẫu bất cứ lúc nào.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmClearAll(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 transition-colors"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={handleClearAllHistory}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-red-600 text-white hover:bg-red-700 transition-colors shadow-xs"
              >
                Xóa tất cả
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

