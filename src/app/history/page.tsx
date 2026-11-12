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
  formatTimeSeconds,
} from "@/services/watch-history-service";
import { HistoryStatsOverview } from "@/components/history/history-stats-overview";
import { HistoryTimelineBar } from "@/components/history/history-timeline-bar";
import { HistoryLearningUnitsModal } from "@/components/history/history-learning-units-modal";
import { cn } from "@/lib/utils";

export default function WatchHistoryPage() {
  const [historyItems, setHistoryItems] = useState<WatchedVideoHistoryItem[]>([]);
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

  // 1. Tải danh sách lịch sử
  const loadHistory = () => {
    setIsLoading(true);
    const data = watchHistoryService.getAll();
    setHistoryItems(data);
    setIsLoading(false);
  };

  useEffect(() => {
    loadHistory();
  }, []);

  // 2. Khôi phục dữ liệu mẫu (Reset to Mock)
  const handleResetMock = () => {
    const defaultData = watchHistoryService.resetToDefaultMock();
    setHistoryItems(defaultData);
    showToast("Đã khôi phục dữ liệu mẫu lịch sử xem theo triết lý 'Xem đến đâu - Chạm từ đến đó'!");
  };

  // 3. Xóa một video khỏi lịch sử
  const handleDeleteItem = (videoId: string, title: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm(`Bạn có chắc chắn muốn xóa "${title}" khỏi lịch sử xem không?`)) {
      return;
    }
    watchHistoryService.deleteItem(videoId);
    setHistoryItems((prev) => prev.filter((item) => item.videoId !== videoId));
    showToast(`Đã xóa video "${title}" khỏi lịch sử!`);
  };

  // 4. Xóa toàn bộ lịch sử
  const handleClearAllHistory = () => {
    watchHistoryService.clearAll();
    setHistoryItems([]);
    setConfirmClearAll(false);
    showToast("Đã xóa sạch toàn bộ lịch sử xem video!");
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
          showToast(isSaved ? "Đã lưu từ vựng vào Flashcard SRS!" : "Đã hủy lưu từ vựng khỏi Flashcard.");
          loadHistory();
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

