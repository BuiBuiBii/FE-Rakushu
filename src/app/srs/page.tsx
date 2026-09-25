"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BrainCircuit,
  BookOpen,
  Flame,
  Search,
  AlertTriangle,
  Layers,
  BarChart3,
  X,
  CheckCircle2,
  ListFilter,
} from "lucide-react";
import { MOCK_SAVED_SRS_WORDS } from "@/services/srs-data";
import { SavedSrsWord } from "@/types/srs";
import { SrsWordListRow } from "@/components/srs/selection/srs-word-list-row";
import { SrsModeSelectionStep } from "@/components/srs/selection/srs-mode-selection-step";

type FilterTab = "due" | "all" | "weak" | "recent";

export default function SrsSelectionPage() {
  const [words, setWords] = useState<SavedSrsWord[]>(MOCK_SAVED_SRS_WORDS);
  const [activeTab, setActiveTab] = useState<FilterTab>("due");
  const [searchQuery, setSearchQuery] = useState("");
  const [currentStep, setCurrentStep] = useState<1 | 2>(1);

  // Pre-select due words by default so user can launch with 1 click
  const [selectedWordIds, setSelectedWordIds] = useState<string[]>(() => {
    return MOCK_SAVED_SRS_WORDS.filter((w) => w.isDue).map((w) => w.id);
  });

  // Calculate statistics
  const stats = useMemo(() => {
    const total = words.length;
    const dueCount = words.filter((w) => w.isDue).length;
    const weakCount = words.filter((w) => w.sm2State.retentionScore < 60).length;
    const avgRetention = Math.round(
      words.reduce((acc, curr) => acc + curr.sm2State.retentionScore, 0) / (total || 1)
    );

    return { total, dueCount, weakCount, avgRetention };
  }, [words]);

  // Filter words according to active tab and search query
  const filteredWords = useMemo(() => {
    let result = words;

    // Filter by tab
    if (activeTab === "due") {
      result = result.filter((w) => w.isDue);
    } else if (activeTab === "weak") {
      result = result.filter((w) => w.sm2State.retentionScore < 60);
    } else if (activeTab === "recent") {
      result = result.slice(0, 6);
    }

    // Filter by search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (w) =>
          w.word.toLowerCase().includes(q) ||
          w.reading.toLowerCase().includes(q) ||
          w.romaji.toLowerCase().includes(q) ||
          w.meaning.toLowerCase().includes(q)
      );
    }

    return result;
  }, [words, activeTab, searchQuery]);

  // Selected word objects
  const selectedWords = useMemo(() => {
    return words.filter((w) => selectedWordIds.includes(w.id));
  }, [words, selectedWordIds]);

  // Toggle single selection
  const handleToggleSelect = (id: string) => {
    setSelectedWordIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Quick preset: Select all currently filtered words
  const handleSelectFiltered = () => {
    const filteredIds = filteredWords.map((w) => w.id);
    setSelectedWordIds((prev) => Array.from(new Set([...prev, ...filteredIds])));
  };

  // Quick preset: Select due words only
  const handleSelectDueWords = () => {
    const dueIds = words.filter((w) => w.isDue).map((w) => w.id);
    setSelectedWordIds(dueIds);
  };

  // Deselect all
  const handleDeselectAll = () => {
    setSelectedWordIds([]);
  };

  // Proceed to Step 2
  const handleProceedToStep2 = () => {
    if (selectedWordIds.length === 0) return;
    setCurrentStep(2);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <div className="min-h-screen pb-16 pt-4 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto space-y-6">
      {/* 1. Header Navigation & Step Indicator */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200/80 dark:border-slate-800 pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Link
              href="/video_library"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Kho Video</span>
            </Link>
            <span className="text-slate-300 dark:text-slate-700">/</span>
            <span className="text-xs font-bold text-[#5B8267] dark:text-emerald-400">
              Trung tâm Ôn tập SRS
            </span>
          </div>

          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <span>Thiết lập phiên ôn tập Spaced Repetition (SM-2)</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            Hệ thống tính toán từ vựng đến hạn ôn tập dựa trên mức độ ghi nhớ cá nhân của bạn.
          </p>
        </div>

        {/* Step Progress Pills */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setCurrentStep(1)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              currentStep === 1
                ? "bg-[#5B8267] text-white shadow-xs"
                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
            }`}
          >
            <span>1. Chọn từ vựng ({selectedWordIds.length})</span>
          </button>
          <span className="text-slate-300 dark:text-slate-700">→</span>
          <button
            type="button"
            disabled={selectedWordIds.length === 0}
            onClick={() => setCurrentStep(2)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all disabled:opacity-40 disabled:pointer-events-none ${
              currentStep === 2
                ? "bg-[#5B8267] text-white shadow-xs"
                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
            }`}
          >
            <span>2. Chọn hình thức học</span>
          </button>
        </div>
      </div>

      {/* 2. Step 1: Word List View & Selection */}
      {currentStep === 1 && (
        <div className="space-y-6 animate-fadeIn">
          {/* Overview Stats Banner */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
            {/* Stat 1: Retention Rate */}
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xs space-y-1.5">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Độ nhớ trung bình</span>
                <BarChart3 className="w-4 h-4 text-[#5B8267]" />
              </div>
              <p className="text-2xl font-black text-slate-900 dark:text-white">
                {stats.avgRetention}%
              </p>
              <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#5B8267] rounded-full"
                  style={{ width: `${stats.avgRetention}%` }}
                />
              </div>
            </div>

            {/* Stat 2: Due Today */}
            <div className="p-4 rounded-2xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-900/50 shadow-2xs space-y-1.5">
              <div className="flex items-center justify-between text-xs text-amber-700 dark:text-amber-400 font-semibold">
                <span>Cần ôn hôm nay</span>
                <Flame className="w-4 h-4 fill-amber-500 text-amber-500" />
              </div>
              <p className="text-2xl font-black text-amber-900 dark:text-amber-200">
                {stats.dueCount} <span className="text-xs font-medium">từ vựng</span>
              </p>
              <p className="text-[11px] text-amber-700 dark:text-amber-400 font-medium">
                Thuật toán SM-2 khuyến nghị
              </p>
            </div>

            {/* Stat 3: Weak Memory */}
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xs space-y-1.5">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Trí nhớ suy giảm (&lt;60%)</span>
                <AlertTriangle className="w-4 h-4 text-rose-500" />
              </div>
              <p className="text-2xl font-black text-rose-600 dark:text-rose-400">
                {stats.weakCount} <span className="text-xs font-medium text-slate-500">từ</span>
              </p>
              <p className="text-[11px] text-slate-400">Cần củng cố phản xạ</p>
            </div>

            {/* Stat 4: Total Saved */}
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xs space-y-1.5">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Tổng từ đã lưu</span>
                <Layers className="w-4 h-4 text-slate-500" />
              </div>
              <p className="text-2xl font-black text-slate-900 dark:text-white">
                {stats.total} <span className="text-xs font-medium text-slate-500">từ</span>
              </p>
              <p className="text-[11px] text-slate-400">Từ Video &amp; Hỏi đáp AI</p>
            </div>
          </div>

          {/* Search, Filter & Quick Selection Toolbar */}
          <div className="sticky top-2 z-20 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4 shadow-sm space-y-3">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              {/* Filter Tabs */}
              <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-1 md:pb-0">
                <button
                  type="button"
                  onClick={() => setActiveTab("due")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
                    activeTab === "due"
                      ? "bg-[#5B8267] text-white shadow-xs"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
                  }`}
                >
                  🔥 Đến hạn ôn tập ({stats.dueCount})
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab("all")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
                    activeTab === "all"
                      ? "bg-[#5B8267] text-white shadow-xs"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
                  }`}
                >
                  Tất cả từ đã lưu ({stats.total})
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab("weak")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
                    activeTab === "weak"
                      ? "bg-[#5B8267] text-white shadow-xs"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
                  }`}
                >
                  ⚠️ Trí nhớ suy giảm ({stats.weakCount})
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab("recent")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
                    activeTab === "recent"
                      ? "bg-[#5B8267] text-white shadow-xs"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
                  }`}
                >
                  ✨ Mới lưu gần đây
                </button>
              </div>

              {/* Search Box */}
              <div className="relative w-full md:w-64">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm Romaji, Hán tự..."
                  className="w-full pl-8 pr-7 py-1.5 text-xs rounded-xl bg-slate-50 dark:bg-slate-800/80 text-slate-800 dark:text-slate-200 placeholder-slate-400 border border-slate-200 dark:border-slate-700 focus:border-[#5B8267] focus:outline-none"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery("")}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Quick Presets & Selection Counter */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={handleSelectDueWords}
                  className="px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 font-bold border border-amber-200 hover:bg-amber-100 transition-colors"
                >
                  ✓ Chọn từ đến hạn ôn ({stats.dueCount})
                </button>
                <button
                  type="button"
                  onClick={handleSelectFiltered}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold hover:bg-slate-200 transition-colors"
                >
                  Chọn tất cả ({filteredWords.length})
                </button>
                <button
                  type="button"
                  onClick={handleDeselectAll}
                  className="px-2 py-1 text-slate-500 hover:text-slate-800 dark:hover:text-white"
                >
                  Bỏ chọn tất cả
                </button>
              </div>

              <div className="flex items-center gap-3">
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  Đã chọn: <strong className="text-[#5B8267] font-black">{selectedWordIds.length}</strong> / {words.length} từ
                </span>

                <button
                  type="button"
                  disabled={selectedWordIds.length === 0}
                  onClick={handleProceedToStep2}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl font-bold text-xs text-white bg-[#5B8267] hover:bg-[#4a6b54] shadow-sm disabled:opacity-50 disabled:pointer-events-none transition-all cursor-pointer"
                >
                  <span>Tiếp tục: Chọn hình thức học</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Clean List View Container */}
          {filteredWords.length === 0 ? (
            <div className="text-center py-16 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl space-y-2">
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                Không tìm thấy từ vựng nào phù hợp
              </p>
              <p className="text-xs text-slate-400">
                Hãy thử chuyển sang tab khác hoặc xóa bớt từ khóa tìm kiếm.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center justify-between px-2 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                <span>Danh sách từ vựng ({filteredWords.length})</span>
                <span className="hidden lg:inline">Nguồn trích dẫn</span>
                <span>Trạng thái ôn tập</span>
              </div>

              <div className="space-y-1.5">
                {filteredWords.map((word, idx) => (
                  <SrsWordListRow
                    key={word.id}
                    word={word}
                    index={idx}
                    isSelected={selectedWordIds.includes(word.id)}
                    onToggleSelect={handleToggleSelect}
                  />
                ))}
              </div>

              {/* Bottom Action Footer */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xs mt-4">
                <div className="flex items-center gap-3">
                  <span className="w-9 h-9 rounded-xl bg-[#5B8267]/15 text-[#5B8267] font-black text-sm flex items-center justify-center shrink-0">
                    {selectedWordIds.length}
                  </span>
                  <div>
                    <p className="text-sm font-bold text-slate-800 dark:text-white">
                      {selectedWordIds.length > 0
                        ? `Đã chọn ${selectedWordIds.length} / ${words.length} từ vựng để ôn tập`
                        : "Tích chọn các từ muốn học ở danh sách trên"}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Nhấn tiếp tục để chọn học qua Flashcard lặp video hay Quiz trắc nghiệm SM-2.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={selectedWordIds.length === 0}
                  onClick={handleProceedToStep2}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl font-bold text-xs sm:text-sm text-white bg-[#5B8267] hover:bg-[#4a6b54] shadow-md shadow-[#5B8267]/25 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none transition-all cursor-pointer"
                >
                  <span>Tiếp tục: Chọn hình thức học</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 3. Step 2: Mode Selection (Flashcard vs Quiz) */}
      {currentStep === 2 && (
        <SrsModeSelectionStep
          selectedWords={selectedWords}
          onBackToWordSelection={() => setCurrentStep(1)}
        />
      )}
    </div>
  );
}
