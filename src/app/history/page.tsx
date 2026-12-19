"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  History,
  Home,
  Search,
  Sparkles,
  ChevronRight,
  Layers,
  SlidersHorizontal,
  Bookmark,
  Check,
  BookOpen,
  X,
} from "lucide-react";
import {
  watchHistoryService,
  WatchedVideoHistoryItem,
} from "@/services/watch-history-service";
import { videoTrackingApi } from "@/api/video-tracking.api";
import { srsApi } from "@/api/srs.api";
import type {
  EncounteredCoverageItemDto,
  KrashenVideoRecommendationDto,
  VocabularyCoverageOverviewDto,
} from "@/types/video-tracking";
import { HistoryStatsOverview } from "@/components/history/history-stats-overview";
import { HistoryLearningUnitsModal } from "@/components/history/history-learning-units-modal";
import { WatchedVideoHistoryRow } from "@/components/history/watched-video-history-row";
import { mapDtoToHistoryItem } from "@/lib/watch-history-mapper";
import { cn } from "@/lib/utils";
import { showTopToast } from "@/lib/toast-helper";
import { getApiErrorMessage } from "@/lib/api-error";
import {
  formatKnownRatioLabel,
  formatNewWordsLabel,
  getDifficultyMeta,
} from "@/lib/recommendation-labels";

export default function WatchHistoryPage() {
  const [historyItems, setHistoryItems] = useState<WatchedVideoHistoryItem[]>([]);
  const [recommendations, setRecommendations] = useState<KrashenVideoRecommendationDto[]>([]);
  const [recMeta, setRecMeta] = useState<{
    hasEnoughLearningData: boolean;
    knownVocabularyCount: number;
    minimumKnownVocabularyCount: number;
    canCalculateScore: boolean;
  }>({
    hasEnoughLearningData: false,
    knownVocabularyCount: 0,
    minimumKnownVocabularyCount: 20,
    canCalculateScore: false,
  });
  const [recError, setRecError] = useState<boolean>(false);
  const [coverageOverview, setCoverageOverview] = useState<VocabularyCoverageOverviewDto | null>(null);
  const [savingMeaningIds, setSavingMeaningIds] = useState<Record<string, boolean>>({});
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [activeTab, setActiveTab] = useState<"all" | "in_progress" | "high_progress" | "completed">("all");
  const [sortBy, setSortBy] = useState<"recent" | "coverage" | "units">("recent");

  // Modal State
  const [selectedVideo, setSelectedVideo] = useState<WatchedVideoHistoryItem | null>(null);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);

  // JLPT N5-N1 Filter State (lọc danh sách từ đã chạm qua video khớp Chạm: X)
  const [selectedJlptLevel, setSelectedJlptLevel] = useState<string | null>(null);
  const [savedMeaningOverrides, setSavedMeaningOverrides] = useState<
    Record<string, { isSaved: boolean; savedItemId?: string | null }>
  >({});

  // Toast
  const showToast = (msg: string) => {
    showTopToast(msg);
  };

  // 1. Tải danh sách lịch sử & dữ liệu Adaptive Immersion từ Backend API
  const loadHistory = async (silent = false) => {
    if (!silent) setIsLoading(true);
    try {
      const [historyRes, recommendationsRes, coverageRes] = await Promise.allSettled([
        videoTrackingApi.getWatchHistory(),
        videoTrackingApi.getVideoRecommendations({ mode: "ability", limit: 4 }),
        videoTrackingApi.getVocabularyCoverage(),
      ]);

      if (historyRes.status === "fulfilled" && Array.isArray(historyRes.value)) {
        const mapped = historyRes.value.map(mapDtoToHistoryItem);
        setHistoryItems(mapped);
        setSelectedVideo((curr) =>
          curr ? mapped.find((m) => m.videoId === curr.videoId) ?? curr : curr
        );
      } else if (!silent) {
        setHistoryItems([]);
      }

      if (recommendationsRes.status === "fulfilled") {
        setRecError(false);
        setRecommendations(recommendationsRes.value.items || []);
        setRecMeta({
          hasEnoughLearningData: recommendationsRes.value.hasEnoughLearningData,
          knownVocabularyCount: recommendationsRes.value.knownVocabularyCount,
          minimumKnownVocabularyCount: recommendationsRes.value.minimumKnownVocabularyCount,
          canCalculateScore: recommendationsRes.value.canCalculateScore,
        });
      } else {
        setRecError(true);
      }

      if (coverageRes.status === "fulfilled") {
        setCoverageOverview(coverageRes.value);
        setSavedMeaningOverrides({});
      }
    } catch {
      setHistoryItems([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadHistory();
  }, []);

  // Danh sách từ đã chạm theo từng cấp độ JLPT (ưu tiên coverageOverview.encounteredItems để khớp 100% Chạm: X)
  const encounteredItemsByLevel = useMemo(() => {
    const map: Record<string, EncounteredCoverageItemDto[]> = {};

    if (Array.isArray(coverageOverview?.encounteredItems)) {
      for (const item of coverageOverview.encounteredItems) {
        const levelKey = (item.jlptLevel || "").toUpperCase();
        if (!levelKey) continue;
        const override = savedMeaningOverrides[item.knowledgeMeaningId];
        const isSavedToSrs = override !== undefined ? override.isSaved : item.isSavedToSrs;
        const savedItemId =
          override !== undefined ? override.savedItemId ?? null : item.savedItemId ?? null;
        if (!map[levelKey]) map[levelKey] = [];
        map[levelKey].push({
          ...item,
          isSavedToSrs,
          savedItemId,
        });
      }
      return map;
    }

    // Fallback khi BE chưa trả về encounteredItems: gộp duy nhất các từ đã chạm từ historyItems
    const dedup = new Map<string, EncounteredCoverageItemDto & { _videos: Set<string> }>();
    for (const video of historyItems) {
      for (const u of video.learningUnits || []) {
        if (!u.isEncountered) continue;
        const levelKey = (u.jlptLevel || "N3").toUpperCase();
        const unitKey = `${levelKey}::${u.expression}::${u.reading || ""}`;
        const meaningId = u.knowledgeMeaningId || u.id;
        const override = savedMeaningOverrides[meaningId];
        const isSaved = override !== undefined ? override.isSaved : Boolean(u.isSavedToFlashcard);
        const savedId =
          override !== undefined ? override.savedItemId ?? null : u.savedItemId ?? null;
        const existing = dedup.get(unitKey);

        if (!existing) {
          dedup.set(unitKey, {
            knowledgeUnitId: unitKey,
            knowledgeMeaningId: meaningId,
            expression: u.expression,
            reading: u.reading ?? null,
            meaning: u.meaningVi,
            jlptLevel: levelKey,
            totalEncounterCount: Math.max(1, u.encounterCount || 1),
            distinctVideoCount: 1,
            isSavedToSrs: isSaved,
            savedItemId: savedId,
            latestVideoId: video.videoId,
            latestVideoTitle: video.title,
            latestTimestampSeconds: u.startTime,
            _videos: new Set([video.videoId]),
          });
        } else {
          existing.totalEncounterCount += Math.max(1, u.encounterCount || 1);
          existing._videos.add(video.videoId);
          existing.distinctVideoCount = existing._videos.size;
          if (isSaved && !existing.isSavedToSrs) {
            existing.isSavedToSrs = true;
            existing.savedItemId = savedId;
            existing.knowledgeMeaningId = meaningId;
          }
        }
      }
    }

    dedup.forEach(({ _videos: _, ...item }) => {
      if (!map[item.jlptLevel]) map[item.jlptLevel] = [];
      map[item.jlptLevel].push(item);
    });

    Object.keys(map).forEach((lvl) => {
      map[lvl].sort(
        (a, b) =>
          b.totalEncounterCount - a.totalEncounterCount ||
          a.expression.localeCompare(b.expression)
      );
    });

    return map;
  }, [coverageOverview, historyItems, savedMeaningOverrides]);

  const allEncounteredItems = useMemo(() => {
    return Object.values(encounteredItemsByLevel)
      .flat()
      .sort(
        (a, b) =>
          b.totalEncounterCount - a.totalEncounterCount ||
          a.expression.localeCompare(b.expression)
      );
  }, [encounteredItemsByLevel]);

  const visibleEncounteredItems = useMemo(() => {
    if (!selectedJlptLevel) return allEncounteredItems;
    return encounteredItemsByLevel[selectedJlptLevel.toUpperCase()] ?? [];
  }, [selectedJlptLevel, encounteredItemsByLevel, allEncounteredItems]);

  // 2. Xóa một video khỏi lịch sử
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

    // Đồng bộ lại Độ phủ JLPT, Danh sách từ đã chạm và Gợi ý video ngay lập tức sau khi xóa
    Promise.allSettled([
      videoTrackingApi.getVocabularyCoverage(),
      videoTrackingApi.getVideoRecommendations({ mode: "ability", limit: 4 }),
    ]).then(([coverageRes, recRes]) => {
      if (coverageRes.status === "fulfilled") {
        setCoverageOverview(coverageRes.value);
        setSavedMeaningOverrides({});
      }
      if (recRes.status === "fulfilled") {
        setRecError(false);
        setRecommendations(recRes.value.items || []);
        setRecMeta({
          hasEnoughLearningData: recRes.value.hasEnoughLearningData,
          knownVocabularyCount: recRes.value.knownVocabularyCount,
          minimumKnownVocabularyCount: recRes.value.minimumKnownVocabularyCount,
          canCalculateScore: recRes.value.canCalculateScore,
        });
      } else {
        setRecError(true);
      }
    });
  };

  // Toggle Lưu / Gỡ một từ vựng đã chạm với Sổ tay SRS (thống nhất cùng hành vi với modal Xem từ vựng & trang Xem video)
  const handleToggleEncounteredSrs = async (word: EncounteredCoverageItemDto) => {
    const meaningId = word.knowledgeMeaningId;
    if (!meaningId || savingMeaningIds[meaningId]) return;

    setSavingMeaningIds((prev) => ({ ...prev, [meaningId]: true }));
    try {
      if (!word.isSavedToSrs) {
        const savedItemId = await srsApi.saveSavedItem({ meaningId });
        setSavedMeaningOverrides((prev) => ({
          ...prev,
          [meaningId]: { isSaved: true, savedItemId: savedItemId || null },
        }));
        setHistoryItems((prev) =>
          prev.map((video) => ({
            ...video,
            learningUnits: video.learningUnits.map((u) =>
              u.knowledgeMeaningId === meaningId
                ? { ...u, isSavedToFlashcard: true, savedItemId: savedItemId || u.savedItemId }
                : u
            ),
          }))
        );
        showToast(`Đã lưu "${word.expression}" vào sổ tay SRS!`);
      } else {
        let targetSavedItemId = word.savedItemId ?? null;
        if (!targetSavedItemId) {
          const savedList = await srsApi.getSavedItems({ pageSize: 500 });
          const matched = savedList.find(
            (s) =>
              s.meaningId === meaningId ||
              s.knowledgeMeaningId === meaningId ||
              s.expression === word.expression
          );
          targetSavedItemId = matched?.id ?? null;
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

        setSavedMeaningOverrides((prev) => ({
          ...prev,
          [meaningId]: { isSaved: false, savedItemId: null },
        }));
        setHistoryItems((prev) =>
          prev.map((video) => ({
            ...video,
            learningUnits: video.learningUnits.map((u) =>
              u.knowledgeMeaningId === meaningId
                ? { ...u, isSavedToFlashcard: false, savedItemId: undefined }
                : u
            ),
          }))
        );
        showToast(`Đã gỡ "${word.expression}" khỏi sổ tay SRS.`);
      }

      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("srs_saved_items_changed"));
      }
      Promise.allSettled([
        videoTrackingApi.getVocabularyCoverage(),
        videoTrackingApi.getVideoRecommendations({ mode: "ability", limit: 4 }),
      ]).then(([covRes, recRes]) => {
        if (covRes.status === "fulfilled") {
          setCoverageOverview(covRes.value);
          setSavedMeaningOverrides({});
        }
        if (recRes.status === "fulfilled") {
          setRecError(false);
          setRecommendations(recRes.value.items || []);
          setRecMeta({
            hasEnoughLearningData: recRes.value.hasEnoughLearningData,
            knownVocabularyCount: recRes.value.knownVocabularyCount,
            minimumKnownVocabularyCount: recRes.value.minimumKnownVocabularyCount,
            canCalculateScore: recRes.value.canCalculateScore,
          });
        }
      });
    } catch (err: unknown) {
      showTopToast(
        getApiErrorMessage(
          err,
          word.isSavedToSrs
            ? `Không thể gỡ "${word.expression}" khỏi SRS. Vui lòng thử lại.`
            : `Không thể lưu "${word.expression}" vào SRS. Vui lòng thử lại.`
        ),
        "error"
      );
    } finally {
      setSavingMeaningIds((prev) => ({ ...prev, [meaningId]: false }));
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
        // Tab lọc mức độ hoàn thành (đồng bộ mốc >= 90% với BE isCompleted)
        if (activeTab === "in_progress" && item.watchCoveragePercent >= 80) return false;
        if (activeTab === "high_progress" && (item.watchCoveragePercent < 80 || item.watchCoveragePercent >= 90))
          return false;
        if (activeTab === "completed" && item.watchCoveragePercent < 90) return false;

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
      {/* ── 1. Breadcrumb Navigation ── */}
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 pt-1"
      >
        <Link
          href="/video_library"
          className="flex items-center gap-1 hover:text-[#5B8267] dark:hover:text-[#88be96] transition-colors font-medium"
        >
          <Home className="w-3.5 h-3.5 shrink-0" />
          <span>Kho video</span>
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        <span className="font-semibold text-[#5B8267] dark:text-[#88be96]">
          Lịch sử đã xem
        </span>
      </nav>

      {/* ── 2. Top Stats Overview (4 Cards) ── */}
      <HistoryStatsOverview items={historyItems} />

      {/* ── 2B. Adaptive Immersion Intelligence ── */}
      {(coverageOverview || recommendations.length > 0) && (
        <div className="space-y-4">
          {/* Case 4: Tách rõ 2 khối riêng biệt — 5 cấp độ JLPT (trái) & 4 mức độ sâu tiếp xúc (phải) */}
          {coverageOverview && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
              {/* Khối 1 (5 items): Độ phủ từ vựng theo cấp độ JLPT N5–N1 (bấm để lọc danh sách đã chạm bên dưới) */}
              <div className="xl:col-span-7 rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#121924] p-4 sm:p-5 shadow-xs flex flex-col justify-between gap-3.5">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#5B8267] shrink-0" />
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                      Độ phủ từ vựng JLPT (N5–N1)
                    </h2>
                  </div>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Bấm N5–N1 để lọc danh sách từ đã chạm
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  {coverageOverview.levelCoverages.map((lvl) => {
                    const isSelected = selectedJlptLevel === lvl.levelCode;
                    return (
                      <button
                        key={lvl.levelCode}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() =>
                          setSelectedJlptLevel((prev) =>
                            prev === lvl.levelCode ? null : lvl.levelCode
                          )
                        }
                        title={`Bấm để lọc ${lvl.encounteredUnitsCount} từ ${lvl.levelCode} đã chạm qua video`}
                        className={cn(
                          "p-3 rounded-2xl border text-left space-y-1.5 transition-all cursor-pointer",
                          isSelected
                            ? "bg-[#5B8267]/15 dark:bg-[#5B8267]/20 border-[#5B8267] ring-1 ring-[#5B8267]/40 shadow-xs"
                            : "bg-slate-50 dark:bg-[#0d141d] border-slate-200/70 dark:border-slate-800 hover:border-[#5B8267]/60 hover:bg-[#5B8267]/5 dark:hover:bg-[#5B8267]/10"
                        )}
                      >
                        <div className="flex items-center justify-between">
                          <span
                            className={cn(
                              "text-xs font-extrabold",
                              isSelected
                                ? "text-[#5B8267] dark:text-[#b5dec0]"
                                : "text-slate-800 dark:text-slate-100"
                            )}
                          >
                            {lvl.levelCode}
                          </span>
                          <span className="text-xs font-bold text-[#5B8267] dark:text-[#7ba989] tabular-nums">
                            {lvl.coveragePercent}%
                          </span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                          <div
                            className="h-full bg-[#5B8267] rounded-full transition-all"
                            style={{ width: `${Math.min(100, lvl.coveragePercent)}%` }}
                          />
                        </div>
                        <div className="text-[10.5px] text-slate-500 dark:text-slate-400 tabular-nums">
                          Chạm: {lvl.encounteredUnitsCount}/{lvl.totalUnitsCount}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Khối 2 (4 items): Độ sâu tiếp xúc & trạng thái SRS */}
              <div className="xl:col-span-5 rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#121924] p-4 sm:p-5 shadow-xs flex flex-col justify-between gap-3.5">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex items-center gap-2">
                    <Layers className="w-4 h-4 text-sky-500 shrink-0" />
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                      Độ sâu tiếp xúc từ vựng
                    </h2>
                  </div>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Theo tần suất nghe &amp; SRS
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 flex-1">
                  <div className="p-3 rounded-2xl bg-slate-50 dark:bg-[#0d141d] border border-slate-200/70 dark:border-slate-800 flex flex-col justify-between gap-2">
                    <div className="text-[10.5px] font-medium text-slate-500 dark:text-slate-400 leading-snug">
                      Nghe 1–2 lần
                    </div>
                    <div className="text-lg font-extrabold text-slate-800 dark:text-white tabular-nums">
                      {coverageOverview.exposureBuckets.justHeardOnceCount}
                    </div>
                  </div>
                  <div className="p-3 rounded-2xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-900/40 flex flex-col justify-between gap-2">
                    <div className="text-[10.5px] font-medium text-amber-700 dark:text-amber-300 leading-snug">
                      Quen (&ge;3 lần, chưa lưu)
                    </div>
                    <div className="text-lg font-extrabold text-amber-700 dark:text-amber-300 tabular-nums">
                      {coverageOverview.exposureBuckets.highFrequencyUnsavedCount}
                    </div>
                  </div>
                  <div className="p-3 rounded-2xl bg-sky-50/70 dark:bg-sky-950/20 border border-sky-200/60 dark:border-sky-900/40 flex flex-col justify-between gap-2">
                    <div className="text-[10.5px] font-medium text-sky-700 dark:text-sky-300 leading-snug">
                      Đang ôn SRS
                    </div>
                    <div className="text-lg font-extrabold text-sky-700 dark:text-sky-300 tabular-nums">
                      {coverageOverview.exposureBuckets.activeInSrsCount}
                    </div>
                  </div>
                  <div className="p-3 rounded-2xl bg-[#f3f7f4]/80 dark:bg-[#5B8267]/20 border border-[#c7dccd]/70 dark:border-[#7da78c]/40 flex flex-col justify-between gap-2">
                    <div className="text-[10.5px] font-medium text-[#395342] dark:text-[#b5dec0] leading-snug">
                      Đã làm chủ
                    </div>
                    <div className="text-lg font-extrabold text-[#395342] dark:text-[#b5dec0] tabular-nums">
                      {coverageOverview.exposureBuckets.masteredCount}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Hàng 2 cột cân xứng: Trái — Danh sách từ đã chạm khớp bộ lọc N5–N1 | Phải — Gợi ý video theo năng lực */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Cột trái: Danh sách từ vựng đã chạm qua video (lọc trực tiếp theo N5..N1) */}
            {coverageOverview && (() => {
              const savedCount = visibleEncounteredItems.filter((w) => w.isSavedToSrs).length;
              const unsavedCount = visibleEncounteredItems.length - savedCount;

              return (
                <div
                  className={cn(
                    "rounded-3xl border bg-white dark:bg-[#121924] p-5 shadow-xs space-y-3 transition-colors",
                    selectedJlptLevel
                      ? "border-[#5B8267]/50"
                      : "border-slate-200/90 dark:border-slate-800"
                  )}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <BookOpen className="w-4 h-4 text-[#5B8267] shrink-0" />
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                          {selectedJlptLevel
                            ? `Từ vựng ${selectedJlptLevel} đã chạm qua video`
                            : "Từ vựng đã chạm qua video"}
                        </h3>
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#5B8267]/15 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#b5dec0] dark:border dark:border-[#7da78c]/45 tabular-nums">
                          {visibleEncounteredItems.length} từ
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                        Đã lưu SRS:{" "}
                        <strong className="text-[#5B8267] dark:text-[#b5dec0]">{savedCount}</strong>{" "}
                        · Chưa lưu:{" "}
                        <strong className="text-slate-700 dark:text-slate-200">{unsavedCount}</strong>
                      </p>
                    </div>

                    {selectedJlptLevel && (
                      <button
                        type="button"
                        onClick={() => setSelectedJlptLevel(null)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer shrink-0"
                      >
                        <X className="w-3 h-3" />
                        <span>Tất cả ({allEncounteredItems.length})</span>
                      </button>
                    )}
                  </div>

                  {visibleEncounteredItems.length === 0 ? (
                    <div className="py-8 px-4 rounded-2xl bg-slate-50 dark:bg-[#0d141d] border border-dashed border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500 dark:text-slate-400">
                      {selectedJlptLevel ? (
                        <>
                          Bạn chưa chạm từ vựng{" "}
                          <strong className="text-slate-700 dark:text-slate-200">
                            {selectedJlptLevel}
                          </strong>{" "}
                          nào trong các video đã xem.
                        </>
                      ) : (
                        "Bạn chưa chạm từ vựng nào qua video. Hãy bắt đầu xem bài học để ghi nhận."
                      )}
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                      {visibleEncounteredItems.map((word) => {
                        const isSaving = !!savingMeaningIds[word.knowledgeMeaningId];
                        return (
                          <div
                            key={`${word.knowledgeUnitId}-${word.knowledgeMeaningId}`}
                            className="p-3 rounded-2xl bg-slate-50 dark:bg-[#0d141d] border border-slate-200/70 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                          >
                            <div className="space-y-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                {word.isSavedToSrs && word.savedItemId ? (
                                  <Link
                                    href={`/srs/detail/${word.savedItemId}`}
                                    title="Xem chi tiết thẻ trong sổ tay SRS"
                                    className="font-bold text-sm text-slate-900 dark:text-white hover:text-[#5B8267] dark:hover:text-[#a3c4ad] transition-colors"
                                  >
                                    {word.expression}
                                  </Link>
                                ) : (
                                  <span className="font-bold text-sm text-slate-900 dark:text-white">
                                    {word.expression}
                                  </span>
                                )}
                                {word.reading && word.reading !== word.expression && (
                                  <span className="text-xs text-slate-500">({word.reading})</span>
                                )}
                                <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989]">
                                  {word.jlptLevel}
                                </span>
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/10 text-amber-700 dark:text-amber-300 tabular-nums">
                                  Gặp {word.totalEncounterCount} lần
                                  {word.distinctVideoCount > 1 ? ` • ${word.distinctVideoCount} video` : ""}
                                </span>
                              </div>
                              <p className="text-xs text-slate-700 dark:text-slate-300 font-medium line-clamp-1">
                                {word.meaning}
                              </p>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              {word.latestVideoId && (
                                <Link
                                  href={`/watch/${word.latestVideoId}?t=${Math.floor(word.latestTimestampSeconds || 0)}`}
                                  className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:border-[#5B8267] transition-colors"
                                  title={
                                    word.latestVideoTitle
                                      ? `Mở lại tại video "${word.latestVideoTitle}"`
                                      : "Mở video tại đúng giây xuất hiện từ này"
                                  }
                                >
                                  ▶ Nghe lại
                                </Link>
                              )}

                              <button
                                type="button"
                                disabled={isSaving}
                                onClick={() => handleToggleEncounteredSrs(word)}
                                title={
                                  word.isSavedToSrs
                                    ? "Đã lưu vào SRS — Bấm để gỡ khỏi sổ tay SRS"
                                    : "Lưu vào sổ tay SRS để ôn tập ngắt quãng"
                                }
                                className={cn(
                                  "inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition-all cursor-pointer border disabled:opacity-50",
                                  word.isSavedToSrs
                                    ? "bg-[#5B8267] hover:bg-rose-600 text-white border-[#5B8267] hover:border-rose-600 shadow-xs"
                                    : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-[#5B8267] hover:text-[#5B8267] dark:hover:border-[#7da78c] dark:hover:text-[#b5dec0]"
                                )}
                              >
                                <Bookmark
                                  className={cn("w-3 h-3", word.isSavedToSrs && "fill-current")}
                                />
                                <span>
                                  {isSaving
                                    ? word.isSavedToSrs
                                      ? "Đang gỡ..."
                                      : "Đang lưu..."
                                    : word.isSavedToSrs
                                    ? "Đã lưu SRS"
                                    : "Lưu SRS"}
                                </span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Case 3: Krashen i+1 Recommended Next Videos */}
            <div className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#121924] p-5 shadow-xs space-y-3 flex flex-col justify-between">
              <div className="space-y-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-[#5B8267] dark:text-[#a3c4ad]" />
                    <span>Gợi ý video theo năng lực hiện tại</span>
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Độ hiểu tối ưu giúp bạn nghe hiểu tự nhiên mà không bị quá tải tra từ điển
                  </p>
                </div>

                {recError ? (
                  <div className="py-8 px-4 rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/25 flex flex-col items-center justify-center text-center space-y-2.5">
                    <p className="text-xs font-bold text-rose-700 dark:text-rose-300">
                      Không thể tải gợi ý video theo năng lực
                    </p>
                    <p className="text-[11px] text-rose-600/80 dark:text-rose-400/80 max-w-sm">
                      Đã xảy ra lỗi khi kết nối máy chủ. Vui lòng thử tải lại.
                    </p>
                    <button
                      type="button"
                      onClick={() => void loadHistory(true)}
                      className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-colors cursor-pointer"
                    >
                      Thử lại
                    </button>
                  </div>
                ) : recommendations.length > 0 ? (
                  <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                    {recommendations.map((rec) => {
                      const diffMeta = getDifficultyMeta(rec.difficultyLabel);
                      return (
                        <div
                          key={rec.videoId}
                          title={rec.recommendationReason}
                          className="p-3 rounded-2xl bg-slate-50 dark:bg-[#0d141d] border border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-3"
                        >
                          <div className="space-y-1 min-w-0 text-left">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {rec.comprehensibilityScore != null && (
                                <span className="px-2 py-0.5 rounded-md text-[10.5px] font-bold bg-[#5B8267]/15 text-[#395342] dark:text-[#b5dec0]">
                                  Phù hợp {rec.comprehensibilityScore}%
                                </span>
                              )}
                              {rec.difficultyLabel && (
                                <span
                                  className={cn(
                                    "px-2 py-0.5 rounded-md text-[10.5px] font-semibold border",
                                    diffMeta.pillClass
                                  )}
                                >
                                  {diffMeta.label}
                                </span>
                              )}
                              {rec.categoryName && (
                                <span className="px-2 py-0.5 rounded-md text-[10.5px] font-semibold bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                                  {rec.categoryName}
                                </span>
                              )}
                            </div>

                            <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                              {rec.title}
                            </p>

                            {rec.knownRatio != null && rec.newVocabularyCount != null && (
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                {formatKnownRatioLabel(rec.knownRatio)} ·{" "}
                                {formatNewWordsLabel(rec.newVocabularyCount)}
                              </p>
                            )}
                          </div>

                          <Link
                            href={`/watch/${rec.videoId}`}
                            className="px-3 py-1.5 rounded-xl bg-[#5B8267] hover:bg-[#4a6b54] text-white text-[11px] font-bold shrink-0 transition-colors"
                          >
                            ▶ Xem ngay
                          </Link>
                        </div>
                      );
                    })}
                  </div>
                ) : !recMeta.hasEnoughLearningData ? (
                  <div className="py-8 px-4 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0d141d]/60 flex flex-col items-center justify-center text-center space-y-2.5">
                    <div className="w-10 h-10 rounded-2xl bg-[#5B8267]/15 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#b5dec0] flex items-center justify-center">
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      Đang phân tích năng lực của bạn
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 max-w-sm leading-relaxed">
                      Hệ thống đã ghi nhận {recMeta.knownVocabularyCount}/{recMeta.minimumKnownVocabularyCount} từ vựng quen thuộc. Hãy tiếp tục xem video hoặc ôn tập flashcard để nhận gợi ý phù hợp với năng lực của bạn.
                    </p>
                    <div className="w-full max-w-xs h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-[#5B8267] transition-all duration-300"
                        style={{
                          width: `${Math.min(
                            100,
                            Math.round(
                              (recMeta.knownVocabularyCount /
                                Math.max(1, recMeta.minimumKnownVocabularyCount)) *
                                100
                            )
                          )}%`,
                        }}
                      />
                    </div>
                    <Link
                      href="/video_library"
                      className="mt-1 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#5B8267] hover:bg-[#4a6b54] text-white text-xs font-bold transition-colors"
                    >
                      <span>Khám phá Kho video</span>
                    </Link>
                  </div>
                ) : (
                  <div className="py-8 px-4 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0d141d]/60 flex flex-col items-center justify-center text-center space-y-2.5">
                    <div className="w-10 h-10 rounded-2xl bg-slate-200/70 dark:bg-slate-800 text-slate-500 dark:text-slate-400 flex items-center justify-center">
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      Hiện chưa có video tuyển chọn phù hợp với năng lực của bạn
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 max-w-sm leading-relaxed">
                      Hệ thống đã ghi nhận đủ dữ liệu học tập ({recMeta.knownVocabularyCount} từ quen thuộc) nhưng hiện chưa tìm thấy video tuyển chọn có từ vựng trùng khớp để tính gợi ý.
                    </p>
                    <Link
                      href="/video_library"
                      className="mt-1 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#5B8267] hover:bg-[#4a6b54] text-white text-xs font-bold transition-colors"
                    >
                      <span>Khám phá Kho video</span>
                    </Link>
                  </div>
                )}
              </div>
            </div>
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
            Gần hoàn tất (80–89%)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("completed")}
            className={cn(
              "px-3.5 py-2 rounded-xl transition-all cursor-pointer whitespace-nowrap",
              activeTab === "completed"
                ? "bg-white dark:bg-[#27372e] text-[#5B8267] dark:text-[#b5dec0] dark:ring-1 dark:ring-[#7da78c]/45 shadow-xs font-bold"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
            )}
          >
            Đã hoàn thành (≥90%)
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
      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#121924] p-4 sm:p-5 flex flex-col lg:flex-row gap-5 animate-pulse"
            >
              <div className="w-full lg:w-72 aspect-video rounded-2xl bg-slate-200 dark:bg-slate-800 shrink-0" />
              <div className="flex-1 space-y-3 py-1">
                <div className="h-3.5 w-48 rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-5 w-3/4 rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-14 w-full rounded-2xl bg-slate-100 dark:bg-slate-800/70" />
                <div className="h-3.5 w-40 rounded bg-slate-200 dark:bg-slate-800" />
              </div>
              <div className="w-full lg:w-44 flex flex-row lg:flex-col justify-center gap-2.5 shrink-0">
                <div className="h-10 flex-1 lg:flex-none rounded-xl bg-slate-200 dark:bg-slate-800" />
                <div className="h-10 flex-1 lg:flex-none rounded-xl bg-slate-200 dark:bg-slate-800" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="p-12 rounded-3xl bg-white dark:bg-[#121924] border border-dashed border-slate-200 dark:border-slate-800 text-center space-y-3">
          <History className="w-12 h-12 text-slate-300 dark:text-slate-700 mx-auto" />
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">
            {searchQuery
              ? "Không tìm thấy video nào phù hợp"
              : "Chưa có video nào trong lịch sử đã xem"}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            {searchQuery
              ? "Hãy thử tìm kiếm bằng từ khóa khác hoặc xóa bộ lọc."
              : "Hãy bắt đầu phát một video bài học từ Kho Video để hệ thống ghi nhận tiến độ xem và từ vựng bạn đã tiếp cận."}
          </p>
          <div className="pt-2 flex items-center justify-center">
            <Link
              href="/video_library"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#5B8267] text-white text-xs font-bold hover:bg-[#4a6b54] transition-colors shadow-xs"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Khám phá Kho Video</span>
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredItems.map((item, idx) => (
            <WatchedVideoHistoryRow
              key={item.videoId}
              item={item}
              index={idx}
              onOpenUnitsModal={handleOpenUnitsModal}
              onDeleteItem={handleDeleteItem}
            />
          ))}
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
          setHistoryItems((prev) =>
            prev.map((video) =>
              video.videoId !== selectedVideo?.videoId
                ? video
                : {
                    ...video,
                    learningUnits: video.learningUnits.map((u) =>
                      u.id === unitId ? { ...u, isSavedToFlashcard: isSaved } : u
                    ),
                  }
            )
          );
          setSelectedVideo((prev) =>
            prev
              ? {
                  ...prev,
                  learningUnits: prev.learningUnits.map((u) =>
                    u.id === unitId ? { ...u, isSavedToFlashcard: isSaved } : u
                  ),
                }
              : prev
          );
          setSavedMeaningOverrides({});
          void loadHistory(true);
        }}
      />
    </div>
  );
}

