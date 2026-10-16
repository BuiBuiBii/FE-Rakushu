"use client";

import React, { useState, useMemo, useCallback, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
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
  Sparkles,
  Clock,
  Video,
  Check,
  RotateCcw,
  PlayCircle,
  HelpCircle,
  ShieldCheck,
  Compass,
  ChevronDown,
} from "lucide-react";
import { MOCK_SAVED_SRS_WORDS } from "@/services/srs-data";
import { SavedSrsWord } from "@/types/srs";
import { SrsWordListRow } from "@/components/srs/selection/srs-word-list-row";

type FilterTab = "due" | "all" | "weak" | "recent" | "mastered";

// Helper: Remove Vietnamese tones and lowercase for accent-insensitive search
function normalizeSearchText(str: string): string {
  return str
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "d")
    .trim();
}

// Helper: Check if a word matches query across Kanji, Reading, Romaji, Meaning, Tags, and VideoTitle
function wordMatchesQuery(w: SavedSrsWord, rawQuery: string): boolean {
  if (!rawQuery.trim()) return true;
  const q = normalizeSearchText(rawQuery);
  const qRaw = rawQuery.toLowerCase().trim();

  // 1. Direct Japanese matches (Kanji, Furigana / Kana)
  if (w.word.toLowerCase().includes(qRaw) || w.reading.toLowerCase().includes(qRaw)) {
    return true;
  }

  // 2. Romaji match
  if (w.romaji.toLowerCase().includes(qRaw) || normalizeSearchText(w.romaji).includes(q)) {
    return true;
  }

  // 3. Vietnamese meaning (both with and without accents)
  if (
    w.meaning.toLowerCase().includes(qRaw) ||
    normalizeSearchText(w.meaning).includes(q)
  ) {
    return true;
  }

  // 4. Tags match (e.g. N5, N4, N3, N2, N1, Anime, Từ lóng, etc.)
  if (
    w.tags.some(
      (tag) =>
        tag.toLowerCase().includes(qRaw) || normalizeSearchText(tag).includes(q)
    )
  ) {
    return true;
  }

  // 5. Video title match (e.g. Jujutsu Kaisen, Frieren, etc.)
  if (
    w.videoTitle.toLowerCase().includes(qRaw) ||
    normalizeSearchText(w.videoTitle).includes(q)
  ) {
    return true;
  }

  return false;
}

export default function SrsUnifiedHubPage() {
  const router = useRouter();
  const [words, setWords] = useState<SavedSrsWord[]>(MOCK_SAVED_SRS_WORDS);
  const [activeTab, setActiveTab] = useState<FilterTab>("due");
  const [searchQuery, setSearchQuery] = useState("");
  const [isFlashcardExpanded, setIsFlashcardExpanded] = useState<boolean>(false);
  const [isQuizExpanded, setIsQuizExpanded] = useState<boolean>(false);
  const [isWordListExpanded, setIsWordListExpanded] = useState<boolean>(false);
  const flashcardCardRef = useRef<HTMLDivElement>(null);
  const quizCardRef = useRef<HTMLDivElement>(null);

  // Scroll any card smoothly into the exact vertical center of the scroll container (<main>)
  const scrollToCardCenter = useCallback((cardElement: HTMLElement | null) => {
    if (!cardElement) return;

    // 1. Locate the scroll container in AppShell (<main>)
    const mainContainer = cardElement.closest("main") || document.querySelector("main");
    if (mainContainer) {
      const cardRect = cardElement.getBoundingClientRect();
      const containerRect = mainContainer.getBoundingClientRect();
      const currentScroll = mainContainer.scrollTop;

      // Calculate where mainContainer.scrollTop needs to be so card is vertically centered in mainContainer:
      const cardCenterInContainer = (cardRect.top - containerRect.top) + (cardRect.height / 2);
      const targetScroll = currentScroll + cardCenterInContainer - (mainContainer.clientHeight / 2);

      mainContainer.scrollTo({
        top: Math.max(0, targetScroll),
        behavior: "smooth",
      });
    }

    // 2. Also execute standard scrollIntoView as fallback for window / document
    try {
      cardElement.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    } catch {
      // ignore
    }
  }, []);

  // Smoothly open Flashcard radial arena (closes Quiz radial if open)
  const handleOpenFlashcardRadial = useCallback(() => {
    setIsQuizExpanded(false);
    setIsFlashcardExpanded(true);
    scrollToCardCenter(flashcardCardRef.current);
    setTimeout(() => scrollToCardCenter(flashcardCardRef.current), 50);
    setTimeout(() => scrollToCardCenter(flashcardCardRef.current), 150);
  }, [scrollToCardCenter]);

  // Smoothly collapse Flashcard view back to overview
  const handleCloseFlashcardRadial = useCallback((e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setIsFlashcardExpanded(false);
    scrollToCardCenter(flashcardCardRef.current);
    setTimeout(() => scrollToCardCenter(flashcardCardRef.current), 50);
    setTimeout(() => scrollToCardCenter(flashcardCardRef.current), 150);
  }, [scrollToCardCenter]);

  // Smoothly open Quiz radial arena (closes Flashcard radial if open)
  const handleOpenQuizRadial = useCallback(() => {
    setIsFlashcardExpanded(false);
    setIsQuizExpanded(true);
    scrollToCardCenter(quizCardRef.current);
    setTimeout(() => scrollToCardCenter(quizCardRef.current), 50);
    setTimeout(() => scrollToCardCenter(quizCardRef.current), 150);
  }, [scrollToCardCenter]);

  // Smoothly collapse Quiz view back to overview
  const handleCloseQuizRadial = useCallback((e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setIsQuizExpanded(false);
    scrollToCardCenter(quizCardRef.current);
    setTimeout(() => scrollToCardCenter(quizCardRef.current), 50);
    setTimeout(() => scrollToCardCenter(quizCardRef.current), 150);
  }, [scrollToCardCenter]);

  // Ensure centering trigger when expanded state changes
  useEffect(() => {
    if (isFlashcardExpanded) {
      scrollToCardCenter(flashcardCardRef.current);
      const t1 = setTimeout(() => scrollToCardCenter(flashcardCardRef.current), 60);
      const t2 = setTimeout(() => scrollToCardCenter(flashcardCardRef.current), 200);
      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
      };
    }
  }, [isFlashcardExpanded, scrollToCardCenter]);

  useEffect(() => {
    if (isQuizExpanded) {
      scrollToCardCenter(quizCardRef.current);
      const t1 = setTimeout(() => scrollToCardCenter(quizCardRef.current), 60);
      const t2 = setTimeout(() => scrollToCardCenter(quizCardRef.current), 200);
      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
      };
    }
  }, [isQuizExpanded, scrollToCardCenter]);

  // Group words into the 6 specific status categories
  const statusGroups = useMemo(() => {
    const dueToday = words.filter((w) => w.dueStatus === "due_today");
    const overdue = words.filter((w) => w.dueStatus === "overdue");
    const weak = words.filter((w) => w.sm2State.retentionScore < 60);
    const learning = words.filter((w) => w.dueStatus === "learning");
    const mastered = words.filter(
      (w) => w.sm2State.retentionScore >= 85 || w.dueStatus === "solidified"
    );
    const recent = words.slice(0, 8);

    return {
      dueToday,
      overdue,
      weak,
      learning,
      mastered,
      recent,
      all: words,
    };
  }, [words]);

  // Handler to start flashcards for a specific group of words
  const handleStartFlashcardGroup = useCallback(
    (groupWords: SavedSrsWord[], statusKey?: string, statusTitle?: string) => {
      if (groupWords.length === 0) {
        router.push("/srs/flashcards");
        return;
      }
      const ids = groupWords.map((w) => w.id).join(",");
      const params = new URLSearchParams();
      params.set("words", ids);
      if (statusKey) params.set("status", statusKey);
      if (statusTitle) params.set("title", statusTitle);
      router.push(`/srs/flashcards?${params.toString()}`);
    },
    [router]
  );

  // Selected category group inside the expanded Quiz Card (No circles, direct 2 choices)
  const [selectedQuizGroupKey, setSelectedQuizGroupKey] = useState<string>("all");
  const [practiceFeedbackMode, setPracticeFeedbackMode] = useState<"instant" | "end">("instant");

  // Resolved word group based on selected category in Quiz
  const currentQuizGroup = useMemo(() => {
    switch (selectedQuizGroupKey) {
      case "dueToday":
        return { id: "dueToday", title: "Đến hạn", words: statusGroups.dueToday };
      case "overdue":
        return { id: "overdue", title: "Quá hạn", words: statusGroups.overdue };
      case "weak":
        return { id: "weak", title: "Trí nhớ yếu", words: statusGroups.weak };
      case "learning":
        return { id: "learning", title: "Đang học", words: statusGroups.learning };
      case "mastered":
        return { id: "mastered", title: "Đã thuộc", words: statusGroups.mastered };
      case "recent":
        return { id: "recent", title: "Mới lưu", words: statusGroups.recent };
      case "all":
      default:
        return { id: "all", title: "Tất cả từ vựng", words: statusGroups.all };
    }
  }, [selectedQuizGroupKey, statusGroups]);

  // Launch Exam mode (Làm Quiz) directly from card
  const handleStartExamMode = useCallback(
    (groupWords: SavedSrsWord[], statusKey: string, statusTitle: string) => {
      const targetWords = groupWords.length > 0 ? groupWords : words;
      const ids = targetWords.map((w) => w.id).join(",");
      const params = new URLSearchParams();
      params.set("words", ids);
      params.set("mode", "exam");
      params.set("status", statusKey);
      params.set("title", statusTitle);
      router.push(`/srs/quiz?${params.toString()}`);
    },
    [words, router]
  );

  // Launch Practice mode (Ôn Quiz) directly from card
  const handleStartPracticeMode = useCallback(
    (
      groupWords: SavedSrsWord[],
      statusKey: string,
      statusTitle: string,
      feedbackType: "instant" | "end"
    ) => {
      const targetWords = groupWords.length > 0 ? groupWords : words;
      const ids = targetWords.map((w) => w.id).join(",");
      const params = new URLSearchParams();
      params.set("words", ids);
      params.set("mode", "practice");
      params.set("feedback", feedbackType);
      params.set("status", statusKey);
      params.set("title", statusTitle);
      router.push(`/srs/quiz?${params.toString()}`);
    },
    [words, router]
  );

  // Pre-select due words by default so user can launch with 1 click
  const [selectedWordIds, setSelectedWordIds] = useState<string[]>(() => {
    return MOCK_SAVED_SRS_WORDS.filter((w) => w.isDue).map((w) => w.id);
  });

  // Calculate comprehensive statistics
  const stats = useMemo(() => {
    const total = words.length;
    const dueCount = words.filter((w) => w.isDue).length;
    const weakCount = words.filter((w) => w.sm2State.retentionScore < 60).length;
    const masteredCount = words.filter(
      (w) => w.sm2State.retentionScore >= 85 || w.dueStatus === "solidified"
    ).length;
    const avgRetention = Math.round(
      words.reduce((acc, curr) => acc + curr.sm2State.retentionScore, 0) / (total || 1)
    );
    const totalRepetitions = words.reduce((acc, curr) => acc + curr.sm2State.repetitions, 0);

    return { total, dueCount, weakCount, masteredCount, avgRetention, totalRepetitions };
  }, [words]);

  // Filter words according to active tab and search query with cross-tab detection
  const { filteredWords, allTabMatchCount } = useMemo(() => {
    let tabWords = words;

    if (activeTab === "due") {
      tabWords = words.filter((w) => w.isDue);
    } else if (activeTab === "weak") {
      tabWords = words.filter((w) => w.sm2State.retentionScore < 60);
    } else if (activeTab === "mastered") {
      tabWords = words.filter(
        (w) => w.sm2State.retentionScore >= 85 || w.dueStatus === "solidified"
      );
    } else if (activeTab === "recent") {
      tabWords = words.slice(0, 8);
    }

    if (!searchQuery.trim()) {
      return { filteredWords: tabWords, allTabMatchCount: 0 };
    }

    const filtered = tabWords.filter((w) => wordMatchesQuery(w, searchQuery));
    const allMatches = words.filter((w) => wordMatchesQuery(w, searchQuery));

    return {
      filteredWords: filtered,
      allTabMatchCount: allMatches.length,
    };
  }, [words, activeTab, searchQuery]);

  // Toggle single selection
  const handleToggleSelect = useCallback((id: string) => {
    setSelectedWordIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, []);

  // Quick preset: Select all currently filtered words
  const handleSelectFiltered = useCallback(() => {
    const filteredIds = filteredWords.map((w) => w.id);
    setSelectedWordIds((prev) => Array.from(new Set([...prev, ...filteredIds])));
  }, [filteredWords]);

  // Quick preset: Select due words only
  const handleSelectDueWords = useCallback(() => {
    const dueIds = words.filter((w) => w.isDue).map((w) => w.id);
    setSelectedWordIds(dueIds);
  }, [words]);

  // Quick preset: Select weak words only
  const handleSelectWeakWords = useCallback(() => {
    const weakIds = words.filter((w) => w.sm2State.retentionScore < 60).map((w) => w.id);
    setSelectedWordIds(weakIds);
  }, [words]);

  // Deselect all
  const handleDeselectAll = useCallback(() => {
    setSelectedWordIds([]);
  }, []);

  // Navigate to Flashcards Studio
  const handleStartFlashcards = useCallback(() => {
    const targetIds = selectedWordIds.length > 0
      ? selectedWordIds
      : words.filter((w) => w.isDue).map((w) => w.id);
    
    if (targetIds.length === 0 && words.length > 0) {
      // If nothing is due and nothing selected, take all words
      router.push(`/srs/flashcards`);
      return;
    }
    router.push(`/srs/flashcards?words=${targetIds.join(",")}`);
  }, [selectedWordIds, words, router]);

  // Open Quiz Card in expanded mode to choose between Làm Quiz and Ôn Quiz
  const handleStartQuiz = useCallback(() => {
    setIsFlashcardExpanded(false);
    setIsQuizExpanded(true);
    scrollToCardCenter(quizCardRef.current);
    setTimeout(() => scrollToCardCenter(quizCardRef.current), 50);
  }, [scrollToCardCenter]);

  const activeCount = selectedWordIds.length > 0 ? selectedWordIds.length : stats.dueCount;

  return (
    <div className="space-y-8 pb-24 pt-2 animate-in fade-in duration-300 max-w-7xl mx-auto px-4 sm:px-6">
      {/* ── 1. Header: Breadcrumbs & Introduction ─────────────────────────── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200/80 dark:border-slate-800 pb-5">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs">
            <Link
              href="/video_library"
              className="inline-flex items-center gap-1.5 font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Kho Video</span>
            </Link>
            <span className="text-slate-300 dark:text-slate-700">/</span>
            <span className="font-bold text-[#5B8267] dark:text-[#7ba989]">
              Trung tâm Ôn tập SRS (SM-2)
            </span>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
              Trung tâm Ôn tập Spaced Repetition (SM-2)
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-japanese font-medium bg-[#5B8267]/10 text-[#5B8267] dark:bg-emerald-500/20 dark:text-emerald-400 border border-[#5B8267]/20">
              楽習 分散学習システム
            </span>
          </div>

          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-3xl leading-relaxed">
            Hệ thống tính toán thời điểm lặp lại ngắt quãng tối ưu dựa trên đường cong quên lãng Ebbinghaus và thuật toán SuperMemo-2 (SM-2), giúp bạn ghi nhớ từ vựng vĩnh viễn qua video ngữ cảnh thực tế.
          </p>
        </div>

        {/* Quick launch presets */}
        <div className="flex items-center gap-2.5 shrink-0 self-start md:self-auto">
          <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-800/80 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-mono text-slate-600 dark:text-slate-300">
            <ShieldCheck className="w-4 h-4 text-[#5B8267]" />
            <span>Thuật toán SM-2 Active</span>
          </div>
        </div>
      </div>

      {/* ── 2. Top Overview KPI Cards ──────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
        {/* Card 1: Due Today (Primary Focal Point) */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-amber-500/15 via-amber-500/5 to-transparent dark:from-amber-950/40 dark:via-amber-900/10 dark:to-transparent border-2 border-amber-300 dark:border-amber-800/60 p-4 sm:p-5 shadow-xs flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-800 dark:text-amber-300 uppercase tracking-wider">
              Cần ôn hôm nay
            </span>
            <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Flame className="w-4 h-4 fill-current" />
            </div>
          </div>

          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-3xl sm:text-4xl font-black font-mono text-amber-900 dark:text-amber-200">
                {stats.dueCount}
              </span>
              <span className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                từ vựng
              </span>
            </div>
            <p className="text-[11px] text-amber-700/90 dark:text-amber-400/90 mt-1">
              Đến hạn ôn tập theo thuật toán SM-2
            </p>
          </div>

          <div className="pt-2 border-t border-amber-200/60 dark:border-amber-900/40 flex items-center justify-between text-[10px] text-amber-800 dark:text-amber-300 font-medium">
            <span>Ưu tiên hoàn thành</span>
            <span className="font-bold">Hôm nay</span>
          </div>
        </div>

        {/* Card 2: Average Retention Score */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-4 sm:p-5 shadow-xs flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Độ nhớ trung bình
            </span>
            <div className="w-8 h-8 rounded-xl bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] flex items-center justify-center">
              <BarChart3 className="w-4 h-4" />
            </div>
          </div>

          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-3xl sm:text-4xl font-black font-mono text-slate-900 dark:text-white">
                {stats.avgRetention}%
              </span>
              <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                Tốt
              </span>
            </div>

            {/* Progress bar */}
            <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden mt-2">
              <div
                className="h-full bg-[#5B8267] rounded-full transition-all duration-500"
                style={{ width: `${stats.avgRetention}%` }}
              />
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[10px] text-slate-400">
            <span>Mục tiêu nền tảng</span>
            <span className="font-mono font-bold text-slate-600 dark:text-slate-300">&gt; 80%</span>
          </div>
        </div>

        {/* Card 3: Mastered Vocabulary */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-4 sm:p-5 shadow-xs flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Đã thành thạo
            </span>
            <div className="w-8 h-8 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>

          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-3xl sm:text-4xl font-black font-mono text-slate-900 dark:text-white">
                {stats.masteredCount}
              </span>
              <span className="text-xs text-slate-400">
                / {stats.total} từ
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
              Độ nhớ &gt; 85% (Khoảng cách ôn &gt; 21 ngày)
            </p>
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[10px] text-slate-400">
            <span>Trí nhớ dài hạn</span>
            <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
              {Math.round((stats.masteredCount / (stats.total || 1)) * 100)}%
            </span>
          </div>
        </div>

        {/* Card 4: Weak Memory & Total Saved */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-4 sm:p-5 shadow-xs flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Cần củng cố (&lt;60%)
            </span>
            <div className="w-8 h-8 rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>

          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-3xl sm:text-4xl font-black font-mono text-rose-600 dark:text-rose-400">
                {stats.weakCount}
              </span>
              <span className="text-xs text-slate-400">
                từ suy giảm
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
              Tổng số từ trong sổ tay: <strong className="text-slate-800 dark:text-slate-200 font-mono">{stats.total}</strong> từ
            </p>
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[10px] text-slate-400">
            <span>Trích từ Video &amp; AI</span>
            <span className="font-mono text-slate-600 dark:text-slate-300">Đã lưu</span>
          </div>
        </div>
      </div>

      {/* ── 3. TWO BIG ACTION CARDS: Flashcard Studio & Smart Quiz ─────────── */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
          <div>
            <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
              <Compass className="w-5 h-5 text-[#5B8267]" />
              <span>Chọn phương thức học tập hôm nay</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Bạn có thể bắt đầu với Flashcard để đắm chìm vào trích đoạn video ngữ cảnh, hoặc làm bài Quiz để rèn phản xạ trắc nghiệm nhanh.
            </p>
          </div>

          <div className="text-xs font-medium text-slate-500 self-start sm:self-auto">
            Đang chọn ôn:{" "}
            <strong className="text-[#5B8267] dark:text-[#7ba989] font-black font-mono text-sm">
              {activeCount}
            </strong>{" "}
            từ vựng
          </div>
        </div>

        {/* 2 Big Action Cards Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 sm:gap-6">
          {/* ── CARD 1: Flashcards Immersion Studio ── */}
          <div
            ref={flashcardCardRef}
            onClick={() => {
              if (!isFlashcardExpanded) handleOpenFlashcardRadial();
            }}
            className={`group relative bg-white dark:bg-slate-900 border-2 rounded-3xl p-6 sm:p-7 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between h-[660px] min-h-[660px] max-h-[660px] overflow-hidden ${
              isFlashcardExpanded
                ? "border-[#5B8267] ring-2 ring-[#5B8267]/20 shadow-lg cursor-default"
                : "border-slate-200 dark:border-slate-800 hover:border-[#5B8267] dark:hover:border-[#5B8267] cursor-pointer"
            }`}
          >
            {/* Top Accent Ribbon */}
            <div className="absolute top-0 inset-x-8 h-1 bg-gradient-to-r from-transparent via-[#5B8267] to-transparent opacity-0 group-hover:opacity-100 transition-opacity rounded-full" />

            <AnimatePresence mode="wait">
              {!isFlashcardExpanded ? (
                // ── Normal Card View (Equal Height min-h-[580px] sm:min-h-[660px] with Rich Info) ──
                <motion.div
                  key="flashcard-preview"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-4 sm:space-y-5 flex flex-col justify-between h-full"
                >
                  <div className="space-y-3.5">
                    {/* Header: Icon & Badges */}
                    <div className="flex items-center justify-between">
                      <div className="w-14 h-14 rounded-2xl bg-[#5B8267]/10 dark:bg-emerald-500/20 text-[#5B8267] dark:text-emerald-400 flex items-center justify-center shadow-xs group-hover:scale-110 transition-transform duration-300">
                        <BookOpen className="w-7 h-7" />
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap justify-end">
                        <span className="px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-[#5B8267]/15 text-[#5B8267] dark:bg-emerald-500/20 dark:text-emerald-400 border border-[#5B8267]/20">
                          Immersion Video
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                          Lặp 3s
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/20">
                          7 Chế độ
                        </span>
                      </div>
                    </div>

                    {/* Title & Description */}
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white group-hover:text-[#5B8267] dark:group-hover:text-emerald-400 transition-colors">
                          Học bằng Flashcard Studio
                        </h3>
                        <span className="text-xs font-japanese font-medium px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                          単語カード
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                        Đắm chìm vào từng phân đoạn video Anime thực tế, xem phụ đề Furigana song ngữ, nghe phát âm gốc của nhân vật, tua lặp 3 giây và tự đánh giá độ nhớ theo 3 thang điểm SM-2.
                      </p>
                    </div>

                    {/* ── 6-Status Preview Grid: Thống kê 6 trạng thái ôn tập sẵn sàng ── */}
                    <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          6 Nhóm từ vựng sẵn sàng ôn
                        </span>
                        <span className="text-[10px] font-bold text-[#5B8267] dark:text-[#7ba989]">
                          Bấm để bung tỏa vòng tròn
                        </span>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {/* 1. Đến hạn */}
                        <div className="p-2 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/40 flex items-center gap-2">
                          <Flame className="w-3.5 h-3.5 text-amber-500 fill-amber-500 shrink-0" />
                          <div className="min-w-0">
                            <div className="text-[10px] font-bold text-amber-800 dark:text-amber-300 truncate">Đến hạn</div>
                            <div className="text-xs font-black font-mono text-slate-900 dark:text-white">{statusGroups.dueToday.length} từ</div>
                          </div>
                        </div>
                        {/* 2. Quá hạn */}
                        <div className="p-2 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/40 flex items-center gap-2">
                          <AlertTriangle className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                          <div className="min-w-0">
                            <div className="text-[10px] font-bold text-rose-800 dark:text-rose-300 truncate">Quá hạn</div>
                            <div className="text-xs font-black font-mono text-slate-900 dark:text-white">{statusGroups.overdue.length} từ</div>
                          </div>
                        </div>
                        {/* 3. Trí nhớ yếu */}
                        <div className="p-2 rounded-xl border border-pink-200 dark:border-pink-900/60 bg-pink-50/70 dark:bg-pink-950/40 flex items-center gap-2">
                          <RotateCcw className="w-3.5 h-3.5 text-pink-500 shrink-0" />
                          <div className="min-w-0">
                            <div className="text-[10px] font-bold text-pink-800 dark:text-pink-300 truncate">Nhớ yếu &lt;60%</div>
                            <div className="text-xs font-black font-mono text-slate-900 dark:text-white">{statusGroups.weak.length} từ</div>
                          </div>
                        </div>
                        {/* 4. Đang học */}
                        <div className="p-2 rounded-xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/70 dark:bg-indigo-950/40 flex items-center gap-2">
                          <Clock className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                          <div className="min-w-0">
                            <div className="text-[10px] font-bold text-indigo-800 dark:text-indigo-300 truncate">Đang học</div>
                            <div className="text-xs font-black font-mono text-slate-900 dark:text-white">{statusGroups.learning.length} từ</div>
                          </div>
                        </div>
                        {/* 5. Đã thuộc */}
                        <div className="p-2 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/40 flex items-center gap-2">
                          <Sparkles className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                          <div className="min-w-0">
                            <div className="text-[10px] font-bold text-emerald-800 dark:text-emerald-300 truncate">Đã thuộc lòng</div>
                            <div className="text-xs font-black font-mono text-slate-900 dark:text-white">{statusGroups.mastered.length} từ</div>
                          </div>
                        </div>
                        {/* 6. Gần đây */}
                        <div className="p-2 rounded-xl border border-sky-200 dark:border-sky-900/60 bg-sky-50/70 dark:bg-sky-950/40 flex items-center gap-2">
                          <Video className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                          <div className="min-w-0">
                            <div className="text-[10px] font-bold text-sky-800 dark:text-sky-300 truncate">Mới lưu gần đây</div>
                            <div className="text-xs font-black font-mono text-slate-900 dark:text-white">{statusGroups.recent.length} từ</div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Immersion & SM-2 Mechanism Specs box */}
                    <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                      <div className="flex items-center gap-2 font-bold text-slate-800 dark:text-slate-200">
                        <Sparkles className="w-4 h-4 text-[#5B8267]" />
                        <span>Cơ chế học đắm chìm Immersion kết hợp SM-2</span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-normal">
                        Tua lặp 3s video đoạn hội thoại của nhân vật, đối chiếu Furigana tức thì và đánh giá độ nhớ 3 thang điểm để SM-2 tự động tối ưu chu kỳ lặp lại.
                      </p>
                    </div>

                    {/* Hint to click & bloom */}
                    <div className="flex items-center justify-between px-3.5 py-2.5 rounded-2xl bg-[#5B8267]/10 dark:bg-[#5B8267]/20 border border-[#5B8267]/20 text-[#5B8267] dark:text-[#7ba989] text-xs">
                      <span className="font-semibold flex items-center gap-1.5">
                        <Compass className="w-4 h-4" />
                        Bấm vào thẻ để trượt ra giữa &amp; bung tỏa 7 trạng thái
                      </span>
                      <span className="text-[11px] font-bold">Mở xem →</span>
                    </div>
                  </div>

                  {/* Bottom Action Footer */}
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="text-xs text-slate-500 font-mono">
                      Sẵn sàng ôn: <strong className="text-slate-800 dark:text-slate-200">{activeCount} thẻ</strong> • ~{Math.max(2, Math.round(activeCount * 0.7))} phút
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenFlashcardRadial();
                      }}
                      className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-[#5B8267] hover:bg-[#4a6b54] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md shadow-[#5B8267]/25 transition-all group-hover:scale-[1.02] cursor-pointer"
                    >
                      <span>Chọn chế độ học Flashcard</span>
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    </button>
                  </div>
                </motion.div>
              ) : (
              // ── Expanded View: 6 Sub-Cards + Center "Học Tất Cả" Button (Equal min-h-[580px] sm:min-h-[660px]) ──
              <motion.div
                key="flashcard-expanded"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                onClick={(e) => e.stopPropagation()}
                className="space-y-4 h-full flex flex-col justify-between"
              >
                {/* Header */}
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] flex items-center justify-center">
                      <BookOpen className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-sm font-black text-slate-900 dark:text-white">
                        Chọn trạng thái ôn Flashcard
                      </h4>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Chọn 1 trong 6 trạng thái hoặc bấm học toàn bộ ở giữa
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleCloseFlashcardRadial}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Thu gọn</span>
                  </button>
                </div>

                {/* ── CLOCKWISE RADIAL BLOOM ARENA (TRUE GEOMETRIC CIRCLE) ── */}
                <div className="relative py-2 sm:py-6 flex flex-col items-center justify-center select-none w-full">
                  <div className="relative w-[360px] h-[360px] sm:w-[460px] sm:h-[460px] aspect-square flex items-center justify-center shrink-0 scale-90 sm:scale-100 origin-center">
                    {/* Visual dashed decorative ring (100% TRUE CIRCLE: Diameter = 340px = 2 * R) */}
                    <div className="absolute w-[340px] h-[340px] aspect-square rounded-full border-2 border-dashed border-[#5B8267]/30 dark:border-emerald-500/25 pointer-events-none" />

                    {/* Ambient subtle backdrop glow */}
                    <div className="absolute w-72 h-72 rounded-full bg-[#5B8267]/10 dark:bg-emerald-500/10 blur-3xl pointer-events-none" />

                    {/* ── 1. CENTER CIRCLE: HỌC TẤT CẢ (Appears first at center) ── */}
                    <motion.div
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ type: "spring", stiffness: 380, damping: 22, delay: 0.05 }}
                      whileHover={{ scale: 1.08 }}
                      onClick={() => handleStartFlashcardGroup(statusGroups.all, "all", "Tất cả từ vựng")}
                      className="group/center absolute z-30 w-32 h-32 sm:w-38 sm:h-38 aspect-square rounded-full bg-gradient-to-br from-[#5B8267] via-[#4d7258] to-[#34523e] text-white shadow-xl shadow-[#5B8267]/35 border-4 border-white dark:border-slate-800 hover:shadow-2xl hover:border-emerald-200 transition-all duration-300 flex flex-col items-center justify-center cursor-pointer text-center p-2.5"
                    >
                      <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center mb-1 group-hover/center:scale-110 transition-transform">
                        <Sparkles className="w-4 h-4 text-amber-300 animate-pulse" />
                      </div>
                      <span className="text-xs sm:text-sm font-black tracking-wider uppercase leading-tight">
                        HỌC TẤT CẢ
                      </span>
                      <span className="text-[10px] sm:text-xs text-emerald-200 font-mono mt-0.5 font-bold">
                        {words.length} từ vựng
                      </span>
                      <span className="text-[9px] sm:text-[10px] text-white/70 block mt-0.5">
                        Toàn bộ sổ tay
                      </span>
                    </motion.div>

                    {/* ── 2. 6 SATELLITE CIRCLES: Exact R=170px Circle Geometry, Shoots outward clockwise ── */}
                    {[
                      {
                        id: "dueToday",
                        order: 1,
                        label: "Đến hạn",
                        count: statusGroups.dueToday.length,
                        sub: "Hôm nay",
                        icon: Flame,
                        // 12 o'clock (Top): X = 0, Y = -170
                        targetX: 0,
                        targetY: -170,
                        textColor: "text-amber-800 dark:text-amber-300",
                        iconColor: "text-amber-500 fill-amber-500",
                        border: "border-amber-400 dark:border-amber-600",
                        bg: "bg-amber-50 dark:bg-amber-950/80",
                        shadow: "shadow-amber-500/20",
                        group: statusGroups.dueToday,
                      },
                      {
                        id: "overdue",
                        order: 2,
                        label: "Quá hạn",
                        count: statusGroups.overdue.length,
                        sub: "Cần gấp",
                        icon: AlertTriangle,
                        // 2 o'clock (Top Right): X = +147, Y = -85
                        targetX: 147,
                        targetY: -85,
                        textColor: "text-rose-800 dark:text-rose-300",
                        iconColor: "text-rose-500",
                        border: "border-rose-400 dark:border-rose-600",
                        bg: "bg-rose-50 dark:bg-rose-950/80",
                        shadow: "shadow-rose-500/20",
                        group: statusGroups.overdue,
                      },
                      {
                        id: "weak",
                        order: 3,
                        label: "Trí nhớ yếu",
                        count: statusGroups.weak.length,
                        sub: "< 60%",
                        icon: AlertTriangle,
                        // 4 o'clock (Bottom Right): X = +147, Y = +85
                        targetX: 147,
                        targetY: 85,
                        textColor: "text-pink-800 dark:text-pink-300",
                        iconColor: "text-pink-500",
                        border: "border-pink-300 dark:border-pink-700",
                        bg: "bg-pink-50 dark:bg-pink-950/80",
                        shadow: "shadow-pink-500/20",
                        group: statusGroups.weak,
                      },
                      {
                        id: "learning",
                        order: 4,
                        label: "Đang học",
                        count: statusGroups.learning.length,
                        sub: "Chu kỳ",
                        icon: Clock,
                        // 6 o'clock (Bottom): X = 0, Y = +170
                        targetX: 0,
                        targetY: 170,
                        textColor: "text-indigo-800 dark:text-indigo-300",
                        iconColor: "text-indigo-500",
                        border: "border-indigo-300 dark:border-indigo-700",
                        bg: "bg-indigo-50 dark:bg-indigo-950/80",
                        shadow: "shadow-indigo-500/20",
                        group: statusGroups.learning,
                      },
                      {
                        id: "mastered",
                        order: 5,
                        label: "Đã thuộc",
                        count: statusGroups.mastered.length,
                        sub: "> 85%",
                        icon: CheckCircle2,
                        // 8 o'clock (Bottom Left): X = -147, Y = +85
                        targetX: -147,
                        targetY: 85,
                        textColor: "text-emerald-800 dark:text-emerald-300",
                        iconColor: "text-emerald-600",
                        border: "border-emerald-400 dark:border-emerald-600",
                        bg: "bg-emerald-50 dark:bg-emerald-950/80",
                        shadow: "shadow-emerald-500/20",
                        group: statusGroups.mastered,
                      },
                      {
                        id: "recent",
                        order: 6,
                        label: "Mới lưu",
                        count: statusGroups.recent.length,
                        sub: "Mới nhất",
                        icon: Sparkles,
                        // 10 o'clock (Top Left): X = -147, Y = -85
                        targetX: -147,
                        targetY: -85,
                        textColor: "text-sky-800 dark:text-sky-300",
                        iconColor: "text-sky-500",
                        border: "border-sky-400 dark:border-sky-600",
                        bg: "bg-sky-50 dark:bg-sky-950/80",
                        shadow: "shadow-sky-500/20",
                        group: statusGroups.recent,
                      },
                    ].map((sat, idx) => (
                      <motion.div
                        key={sat.id}
                        initial={{ x: 0, y: 0, scale: 0, opacity: 0 }}
                        animate={{ x: sat.targetX, y: sat.targetY, scale: 1, opacity: 1 }}
                        transition={{
                          type: "spring",
                          stiffness: 280,
                          damping: 20,
                          delay: 0.16 + idx * 0.08, // Sequential Clockwise delay: 12h -> 2h -> 4h -> 6h -> 8h -> 10h
                        }}
                        whileHover={{ scale: 1.15 }}
                        className="absolute z-20"
                      >
                        <div
                          onClick={() => handleStartFlashcardGroup(sat.group, sat.id, sat.label)}
                          className={`group/sat w-20 h-20 sm:w-24 sm:h-24 aspect-square rounded-full border-2 ${sat.border} ${sat.bg} shadow-md ${sat.shadow} hover:shadow-xl hover:border-slate-900 dark:hover:border-white transition-all duration-200 flex flex-col items-center justify-center p-1.5 cursor-pointer text-center select-none`}
                        >
                          <sat.icon className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${sat.iconColor} group-hover/sat:scale-110 transition-transform`} />
                          <span className={`text-[10px] sm:text-[11px] font-bold ${sat.textColor} leading-tight mt-0.5`}>
                            {sat.label}
                          </span>
                          <div className="flex items-baseline gap-0.5 mt-0.5">
                            <span className="text-xs sm:text-sm font-black font-mono text-slate-900 dark:text-white">
                              {sat.count}
                            </span>
                            <span className="text-[9px] text-slate-400">từ</span>
                          </div>
                          <span className="text-[8px] sm:text-[8.5px] font-semibold text-slate-400">
                            {sat.sub}
                          </span>
                        </div>
                      </motion.div>
                    ))}
                  </div>

                  <div className="text-[11px] text-slate-400 text-center italic pt-3">
                    * Bấm vào bất kỳ hình tròn nào để ôn tập nhóm từ tương ứng, hoặc bấm hình tròn ở giữa để học tất cả.
                  </div>
                </div>
              </motion.div>
            )}
            </AnimatePresence>
          </div>

          {/* ── CARD 2: Smart SM-2 Quiz Mode ── */}
          <div
            ref={quizCardRef}
            onClick={() => {
              if (!isQuizExpanded) handleOpenQuizRadial();
            }}
            className={`group relative bg-white dark:bg-slate-900 border-2 rounded-3xl p-6 sm:p-7 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between h-[660px] min-h-[660px] max-h-[660px] overflow-hidden ${
              isQuizExpanded
                ? "border-emerald-500 ring-2 ring-emerald-500/20 shadow-lg cursor-default"
                : "border-slate-200 dark:border-slate-800 hover:border-emerald-500 dark:hover:border-emerald-500 cursor-pointer"
            }`}
          >
            {/* Top Accent Ribbon */}
            <div className="absolute top-0 inset-x-8 h-1 bg-gradient-to-r from-transparent via-emerald-500 to-transparent opacity-0 group-hover:opacity-100 transition-opacity rounded-full" />

            <AnimatePresence mode="wait">
              {!isQuizExpanded ? (
                // ── Normal Card View (Equal Height 660px with Rich Info) ──
                <motion.div
                  key="quiz-preview"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-4 sm:space-y-5 flex flex-col justify-between h-full"
                >
                  <div className="space-y-3.5">
                    {/* Header: Icon & Badges */}
                    <div className="flex items-center justify-between">
                      <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shadow-xs group-hover:scale-110 transition-transform duration-300">
                        <BrainCircuit className="w-7 h-7" />
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap justify-end">
                        <span className="px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400 border border-emerald-500/20">
                          Trắc nghiệm SM-2
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                          AI Phản hồi
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/20">
                          2 Chế độ
                        </span>
                      </div>
                    </div>

                    {/* Title & Description */}
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                          Luyện Trắc nghiệm SM-2 Quiz
                        </h3>
                        <span className="text-xs font-japanese font-medium px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                          適応型クイズ
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                        Kiểm tra phản xạ nhận diện từ vựng qua 4 phương án trắc nghiệm ngữ cảnh thực tế bám sát câu thoại trong phim, nhận giải thích ngữ pháp cặn kẽ và phản hồi thích ứng từ AI.
                      </p>
                    </div>

                    {/* ── 6-Status Preview Grid: Thống kê 6 trạng thái câu hỏi Quiz sẵn sàng ── */}
                    <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          6 Nhóm câu hỏi Quiz sẵn sàng
                        </span>
                        <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                          Bấm để bung tỏa vòng tròn
                        </span>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {/* 1. Đến hạn */}
                        <div className="p-2 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/40 flex items-center gap-2">
                          <Flame className="w-3.5 h-3.5 text-amber-500 fill-amber-500 shrink-0" />
                          <div className="min-w-0">
                            <div className="text-[10px] font-bold text-amber-800 dark:text-amber-300 truncate">Đến hạn</div>
                            <div className="text-xs font-black font-mono text-slate-900 dark:text-white">{statusGroups.dueToday.length} câu</div>
                          </div>
                        </div>
                        {/* 2. Quá hạn */}
                        <div className="p-2 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/40 flex items-center gap-2">
                          <AlertTriangle className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                          <div className="min-w-0">
                            <div className="text-[10px] font-bold text-rose-800 dark:text-rose-300 truncate">Quá hạn</div>
                            <div className="text-xs font-black font-mono text-slate-900 dark:text-white">{statusGroups.overdue.length} câu</div>
                          </div>
                        </div>
                        {/* 3. Trí nhớ yếu */}
                        <div className="p-2 rounded-xl border border-pink-200 dark:border-pink-900/60 bg-pink-50/70 dark:bg-pink-950/40 flex items-center gap-2">
                          <RotateCcw className="w-3.5 h-3.5 text-pink-500 shrink-0" />
                          <div className="min-w-0">
                            <div className="text-[10px] font-bold text-pink-800 dark:text-pink-300 truncate">Nhớ yếu &lt;60%</div>
                            <div className="text-xs font-black font-mono text-slate-900 dark:text-white">{statusGroups.weak.length} câu</div>
                          </div>
                        </div>
                        {/* 4. Đang học */}
                        <div className="p-2 rounded-xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/70 dark:bg-indigo-950/40 flex items-center gap-2">
                          <Clock className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                          <div className="min-w-0">
                            <div className="text-[10px] font-bold text-indigo-800 dark:text-indigo-300 truncate">Đang học</div>
                            <div className="text-xs font-black font-mono text-slate-900 dark:text-white">{statusGroups.learning.length} câu</div>
                          </div>
                        </div>
                        {/* 5. Đã thuộc */}
                        <div className="p-2 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/40 flex items-center gap-2">
                          <Sparkles className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                          <div className="min-w-0">
                            <div className="text-[10px] font-bold text-emerald-800 dark:text-emerald-300 truncate">Đã thuộc lòng</div>
                            <div className="text-xs font-black font-mono text-slate-900 dark:text-white">{statusGroups.mastered.length} câu</div>
                          </div>
                        </div>
                        {/* 6. Gần đây */}
                        <div className="p-2 rounded-xl border border-sky-200 dark:border-sky-900/60 bg-sky-50/70 dark:bg-sky-950/40 flex items-center gap-2">
                          <Video className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                          <div className="min-w-0">
                            <div className="text-[10px] font-bold text-sky-800 dark:text-sky-300 truncate">Mới lưu gần đây</div>
                            <div className="text-xs font-black font-mono text-slate-900 dark:text-white">{statusGroups.recent.length} câu</div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Quiz Mechanism Specs box */}
                    <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                      <div className="flex items-center gap-2 font-bold text-slate-800 dark:text-slate-200">
                        <Sparkles className="w-4 h-4 text-emerald-600" />
                        <span>Cơ chế kiểm tra thích ứng &amp; Báo cáo phân tích AI</span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-normal">
                        Tự động xáo trộn 4 đáp án gây nhiễu, phân tích ngữ pháp câu thoại anime và cập nhật Ease Factor SM-2.
                      </p>
                    </div>

                    {/* Hint to click & bloom */}
                    <div
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenQuizRadial();
                      }}
                      className="flex items-center justify-between px-3.5 py-2.5 rounded-2xl bg-emerald-500/10 dark:bg-emerald-500/20 border border-emerald-500/20 text-emerald-700 dark:text-emerald-400 text-xs cursor-pointer"
                    >
                      <span className="font-semibold flex items-center gap-1.5">
                        <Compass className="w-4 h-4" />
                        Bấm vào thẻ để mở 2 lựa chọn: Làm Quiz hoặc Ôn Quiz
                      </span>
                      <span className="text-[11px] font-bold">Mở xem →</span>
                    </div>
                  </div>

                  {/* Bottom Action Footer */}
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="text-xs text-slate-500 font-mono">
                      Sẵn sàng kiểm tra: <strong className="text-slate-800 dark:text-slate-200">{activeCount} câu</strong> • ~{Math.max(2, Math.round(activeCount * 0.5))} phút
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenQuizRadial();
                      }}
                      className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-gradient-to-r from-emerald-600 to-[#5B8267] hover:from-emerald-500 hover:to-[#4a6b54] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md shadow-emerald-600/25 transition-all group-hover:scale-[1.02] cursor-pointer"
                    >
                      <span>Mở 2 lựa chọn Quiz</span>
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    </button>
                  </div>
                </motion.div>
              ) : (
                // ── Expanded View: 2 Choices (LÀM QUIZ vs ÔN QUIZ) ──
                <motion.div
                  key="quiz-expanded"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  onClick={(e) => e.stopPropagation()}
                  className="space-y-3.5 h-full flex flex-col justify-between overflow-hidden"
                >
                  {/* Header */}
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5 shrink-0">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                        <BrainCircuit className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-sm font-black text-slate-900 dark:text-white">
                          Chọn Chế độ Luyện Quiz
                        </h4>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Chọn Làm Quiz để thi liền mạch, hoặc Ôn Quiz để nhận phản hồi từ AI
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleCloseQuizRadial}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Thu gọn</span>
                    </button>
                  </div>

                  {/* Filter Status Selector */}
                  <div className="space-y-1.5 shrink-0">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-[10px]">
                        Nhóm từ ôn luyện:
                      </span>
                      <span className="text-[11px] font-bold text-[#5B8267] dark:text-emerald-400">
                        {currentQuizGroup.title} ({currentQuizGroup.words.length} câu)
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs scrollbar-none">
                      {[
                        { id: "all", label: "Tất cả", count: statusGroups.all.length },
                        { id: "dueToday", label: "Đến hạn", count: statusGroups.dueToday.length },
                        { id: "overdue", label: "Quá hạn", count: statusGroups.overdue.length },
                        { id: "weak", label: "Nhớ yếu", count: statusGroups.weak.length },
                        { id: "learning", label: "Đang học", count: statusGroups.learning.length },
                        { id: "mastered", label: "Đã thuộc", count: statusGroups.mastered.length },
                        { id: "recent", label: "Mới lưu", count: statusGroups.recent.length },
                      ].map((tab) => {
                        const isActive = selectedQuizGroupKey === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => setSelectedQuizGroupKey(tab.id)}
                            className={`px-2.5 py-1 rounded-lg font-bold text-[11px] whitespace-nowrap transition-all cursor-pointer flex items-center gap-1 ${
                              isActive
                                ? "bg-[#5B8267] text-white shadow-xs"
                                : "bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                            }`}
                          >
                            <span>{tab.label}</span>
                            <span
                              className={`px-1 rounded-sm text-[10px] font-mono ${
                                isActive ? "bg-white/20 text-white" : "text-slate-400"
                              }`}
                            >
                              {tab.count}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 2 Main Choice Cards (No circles, clean 2 parts) */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 flex-1 min-h-0">
                    {/* Part 1: Làm Quiz */}
                    <div className="rounded-2xl border-2 border-slate-200/90 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/30 p-4 sm:p-5 flex flex-col justify-between hover:border-slate-400 dark:hover:border-slate-600 transition-all group">
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between">
                          <div className="w-10 h-10 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 flex items-center justify-center shadow-xs">
                            <BrainCircuit className="w-5 h-5" />
                          </div>
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200">
                            Chế độ thi
                          </span>
                        </div>

                        <div>
                          <h4 className="text-base font-black text-slate-900 dark:text-white group-hover:text-slate-700 dark:group-hover:text-slate-200">
                            Làm Quiz
                          </h4>
                          <p className="text-[11.5px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                            Làm trọn vẹn toàn bộ các câu hỏi không gián đoạn. Điểm số, đáp án đúng và phân tích AI sẽ hiển thị khi hoàn thành toàn bộ bài kiểm tra.
                          </p>
                        </div>

                        <div className="space-y-1 pt-1 text-[11px] text-slate-500 dark:text-slate-400">
                          <div className="flex items-center gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>Rèn phản xạ nhanh không phân tâm</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>Báo cáo tổng kết &amp; phân tích ở cuối</span>
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          handleStartExamMode(
                            currentQuizGroup.words,
                            currentQuizGroup.id,
                            currentQuizGroup.title
                          )
                        }
                        className="mt-3 w-full py-2.5 px-4 rounded-xl bg-slate-900 dark:bg-slate-100 hover:bg-slate-800 dark:hover:bg-white text-white dark:text-slate-900 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer active:scale-98"
                      >
                        <span>Vào Làm Quiz</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Part 2: Ôn Quiz */}
                    <div className="rounded-2xl border-2 border-[#5B8267] bg-[#5B8267]/5 dark:bg-[#5B8267]/10 p-4 sm:p-5 flex flex-col justify-between shadow-xs">
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between">
                          <div className="w-10 h-10 rounded-xl bg-[#5B8267] text-white flex items-center justify-center shadow-xs">
                            <Sparkles className="w-5 h-5" />
                          </div>
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#5B8267]/20 text-[#5B8267] dark:text-[#7ba989]">
                            Chế độ ôn tập
                          </span>
                        </div>

                        <div>
                          <h4 className="text-base font-black text-[#5B8267] dark:text-[#7ba989]">
                            Ôn Quiz
                          </h4>
                          <p className="text-[11.5px] text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                            Vừa trả lời vừa củng cố kiến thức với phân tích ngữ pháp, mẹo phản xạ của người bản xứ và xem lại trích đoạn video ngữ cảnh.
                          </p>
                        </div>

                        {/* 2 Sub-options for Ôn Quiz */}
                        <div className="space-y-1.5 pt-1 border-t border-[#5B8267]/20">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#5B8267] dark:text-[#7ba989] block">
                            Chọn thời điểm hiện đáp án:
                          </span>

                          <label
                            onClick={() => setPracticeFeedbackMode("instant")}
                            className={`flex items-start gap-2 p-1.5 rounded-lg border text-xs cursor-pointer transition-all ${
                              practiceFeedbackMode === "instant"
                                ? "border-[#5B8267] bg-white dark:bg-slate-900 shadow-2xs text-slate-900 dark:text-white"
                                : "border-transparent hover:bg-white/60 dark:hover:bg-slate-900/60 text-slate-600 dark:text-slate-400"
                            }`}
                          >
                            <input
                              type="radio"
                              name="cardPracticeFeedback"
                              checked={practiceFeedbackMode === "instant"}
                              onChange={() => setPracticeFeedbackMode("instant")}
                              className="mt-0.5 accent-[#5B8267]"
                            />
                            <div className="min-w-0">
                              <div className="font-bold text-[11px] text-slate-800 dark:text-slate-200 truncate">
                                Hiện đáp án sau mỗi câu hỏi
                              </div>
                              <div className="text-[10px] text-slate-500 leading-tight">
                                Hiển thị ngay đúng/sai và phân tích AI chi tiết trước khi sang câu tiếp.
                              </div>
                            </div>
                          </label>

                          <label
                            onClick={() => setPracticeFeedbackMode("end")}
                            className={`flex items-start gap-2 p-1.5 rounded-lg border text-xs cursor-pointer transition-all ${
                              practiceFeedbackMode === "end"
                                ? "border-[#5B8267] bg-white dark:bg-slate-900 shadow-2xs text-slate-900 dark:text-white"
                                : "border-transparent hover:bg-white/60 dark:hover:bg-slate-900/60 text-slate-600 dark:text-slate-400"
                            }`}
                          >
                            <input
                              type="radio"
                              name="cardPracticeFeedback"
                              checked={practiceFeedbackMode === "end"}
                              onChange={() => setPracticeFeedbackMode("end")}
                              className="mt-0.5 accent-[#5B8267]"
                            />
                            <div className="min-w-0">
                              <div className="font-bold text-[11px] text-slate-800 dark:text-slate-200 truncate">
                                Làm xong mới có câu trả lời
                              </div>
                              <div className="text-[10px] text-slate-500 leading-tight">
                                Làm hết các câu rồi mới xem lại đáp án và giải thích ở trang tổng kết.
                              </div>
                            </div>
                          </label>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          handleStartPracticeMode(
                            currentQuizGroup.words,
                            currentQuizGroup.id,
                            currentQuizGroup.title,
                            practiceFeedbackMode
                          )
                        }
                        className="mt-3 w-full py-2.5 px-4 rounded-xl bg-[#5B8267] hover:bg-[#4a6b54] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md shadow-[#5B8267]/25 transition-all cursor-pointer active:scale-98"
                      >
                        <span>Bắt đầu Ôn Quiz</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Footer Note */}
                  <div className="text-[11px] text-slate-400 text-center italic border-t border-slate-100 dark:border-slate-800 pt-2 shrink-0">
                    * Cả hai chế độ đều đồng bộ thuật toán ngắt quãng SM-2 và ghi nhận tiến độ ghi nhớ vào sổ tay SRS.
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* ── 4. Word List Management Accordion (Collapsible Dropdown) ──────── */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl shadow-sm overflow-hidden transition-all duration-300">
        {/* Accordion Toggle Header */}
        <button
          type="button"
          onClick={() => setIsWordListExpanded((prev) => !prev)}
          className="w-full p-4 sm:p-5 flex items-center justify-between gap-4 text-left hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors cursor-pointer group select-none"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-[#5B8267]/10 text-[#5B8267] dark:bg-emerald-500/20 dark:text-emerald-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform shadow-xs">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white group-hover:text-[#5B8267] dark:group-hover:text-[#7ba989] transition-colors">
                  Danh mục từ vựng trong sổ tay ôn tập
                </h3>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                  {words.length} từ vựng
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989]">
                  Đã chọn: {selectedWordIds.length} từ
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {isWordListExpanded
                  ? "Tích chọn các từ vựng cụ thể bên dưới để tùy biến danh sách ôn tập cho Flashcard hoặc Quiz."
                  : "Bấm để mở rộng bảng danh sách từ vựng, lọc theo 5 trạng thái và tìm kiếm chi tiết."}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <span className="text-xs font-bold text-slate-500 group-hover:text-[#5B8267] dark:group-hover:text-[#7ba989] hidden sm:inline">
              {isWordListExpanded ? "Thu gọn danh mục" : "Mở rộng danh mục"}
            </span>
            <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 group-hover:text-[#5B8267] dark:group-hover:text-white transition-colors">
              <ChevronDown
                className={`w-4 h-4 transition-transform duration-300 ${
                  isWordListExpanded ? "rotate-180" : ""
                }`}
              />
            </div>
          </div>
        </button>

        {/* Collapsible Content Area */}
        <AnimatePresence initial={false}>
          {isWordListExpanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25, ease: "easeInOut" }}
              className="border-t border-slate-100 dark:border-slate-800 p-4 sm:p-6 space-y-4"
            >
              {/* Filter Toolbar */}
              <div className="bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 shadow-xs space-y-3">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  {/* Filter Tabs */}
                  <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-1 md:pb-0">
                    <button
                      type="button"
                      onClick={() => setActiveTab("due")}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                        activeTab === "due"
                          ? "bg-[#5B8267] text-white shadow-xs"
                          : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200/60 dark:border-slate-700"
                      }`}
                    >
                      🔥 Đến hạn hôm nay ({stats.dueCount})
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab("all")}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                        activeTab === "all"
                          ? "bg-[#5B8267] text-white shadow-xs"
                          : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200/60 dark:border-slate-700"
                      }`}
                    >
                      Tất cả ({stats.total})
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab("weak")}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                        activeTab === "weak"
                          ? "bg-[#5B8267] text-white shadow-xs"
                          : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200/60 dark:border-slate-700"
                      }`}
                    >
                      ⚠️ Trí nhớ yếu ({stats.weakCount})
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab("mastered")}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                        activeTab === "mastered"
                          ? "bg-[#5B8267] text-white shadow-xs"
                          : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200/60 dark:border-slate-700"
                      }`}
                    >
                      ✨ Đã thuộc ({stats.masteredCount})
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab("recent")}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                        activeTab === "recent"
                          ? "bg-[#5B8267] text-white shadow-xs"
                          : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200/60 dark:border-slate-700"
                      }`}
                    >
                      Mới lưu ({statusGroups.recent.length})
                    </button>
                  </div>

                  {/* Multi-field Intelligent Search Box */}
                  <div className="relative w-full md:w-80">
                    <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Tìm Hán tự, Romaji, nghĩa, N5-N1, Anime..."
                      className="w-full pl-8 pr-8 py-2 text-xs rounded-xl bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 placeholder-slate-400 border border-slate-200 dark:border-slate-700 focus:border-[#5B8267] focus:ring-1 focus:ring-[#5B8267] focus:outline-none transition-all shadow-2xs"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery("")}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer p-0.5"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Cross-tab search notification banner */}
                {searchQuery.trim() && filteredWords.length === 0 && allTabMatchCount > 0 && activeTab !== "all" && (
                  <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-xs text-amber-800 dark:text-amber-300 flex flex-col sm:flex-row sm:items-center justify-between gap-2 animate-in fade-in duration-200">
                    <span>
                      Không tìm thấy từ khóa &quot;<strong>{searchQuery}</strong>&quot; trong tab hiện tại, nhưng có <strong>{allTabMatchCount} từ</strong> phù hợp trong toàn bộ sổ tay.
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveTab("all")}
                      className="px-3 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shrink-0 transition-colors cursor-pointer self-start sm:self-auto"
                    >
                      Xem tất cả ({allTabMatchCount}) ➔
                    </button>
                  </div>
                )}

                {/* Quick Presets & Batch Actions */}
                <div className="pt-2.5 border-t border-slate-200/60 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={handleSelectDueWords}
                      className="px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 font-bold border border-amber-200 dark:border-amber-800 hover:bg-amber-100 transition-colors cursor-pointer"
                    >
                      ✓ Chọn từ đến hạn ({stats.dueCount})
                    </button>

                    <button
                      type="button"
                      onClick={handleSelectWeakWords}
                      className="px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 font-semibold border border-rose-200 dark:border-rose-900/60 hover:bg-rose-100 transition-colors cursor-pointer"
                    >
                      Chọn từ trí nhớ yếu ({stats.weakCount})
                    </button>

                    <button
                      type="button"
                      onClick={handleSelectFiltered}
                      className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
                    >
                      Chọn toàn bộ ({filteredWords.length})
                    </button>

                    <button
                      type="button"
                      onClick={handleDeselectAll}
                      className="px-2 py-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer font-medium"
                    >
                      Bỏ chọn
                    </button>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                      Hiển thị: <strong className="text-slate-900 dark:text-white font-bold">{filteredWords.length}</strong> / {words.length} từ • Đã chọn: <strong className="text-[#5B8267] dark:text-[#7ba989] font-black font-mono">{selectedWordIds.length}</strong> từ
                    </span>
                  </div>
                </div>
              </div>

              {/* Word Rows List */}
              {filteredWords.length === 0 ? (
                <div className="text-center py-16 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl space-y-2">
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                    Không tìm thấy từ vựng nào phù hợp với &quot;{searchQuery}&quot;
                  </p>
                  <p className="text-xs text-slate-400">
                    Hãy thử xóa từ khóa tìm kiếm hoặc chọn tab khác.
                  </p>
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-200 transition-colors cursor-pointer mt-2"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Xóa bộ lọc tìm kiếm</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center justify-between px-3 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    <span>Từ vựng &amp; Phiên âm ({filteredWords.length})</span>
                    <span className="hidden lg:inline">Nguồn trích dẫn Video</span>
                    <span>Trạng thái SM-2</span>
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

                  {/* Bottom Sticky Action Footer */}
                  <div className="sticky bottom-4 z-30 flex flex-col sm:flex-row items-center justify-between gap-4 p-4 sm:p-5 rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200/90 dark:border-slate-800 shadow-xl mt-4">
                    <div className="flex items-center gap-3">
                      <span className="w-10 h-10 rounded-xl bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] font-black text-sm flex items-center justify-center shrink-0 font-mono">
                        {selectedWordIds.length}
                      </span>
                      <div>
                        <p className="text-sm font-bold text-slate-900 dark:text-white">
                          {selectedWordIds.length > 0
                            ? `Đã chọn ${selectedWordIds.length} từ vựng để bắt đầu học`
                            : "Chưa chọn từ cụ thể (Hệ thống sẽ lấy mặc định các từ đến hạn)"}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Bấm chọn 1 trong 2 phương thức ôn tập để bắt đầu ngay:
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 w-full sm:w-auto">
                      <button
                        type="button"
                        onClick={handleStartFlashcards}
                        className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm text-slate-800 dark:text-white bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 transition-all cursor-pointer"
                      >
                        <BookOpen className="w-4 h-4 text-[#5B8267]" />
                        <span>Ôn Flashcard ({activeCount})</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleStartQuiz}
                        className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm text-white bg-[#5B8267] hover:bg-[#4a6b54] shadow-md shadow-[#5B8267]/25 transition-all hover:scale-[1.02] cursor-pointer"
                      >
                        <BrainCircuit className="w-4 h-4" />
                        <span>Làm bài Quiz ({activeCount})</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
