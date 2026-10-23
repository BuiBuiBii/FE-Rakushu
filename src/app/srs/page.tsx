"use client";

import React, { useState, useMemo, useCallback, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
  Play,
  HelpCircle,
  ShieldCheck,
  Compass,
  RefreshCw,
} from "lucide-react";
import { MOCK_SAVED_SRS_WORDS } from "@/services/srs-data";
import { SavedSrsWord } from "@/types/srs";
import { SrsWordListRow } from "@/components/srs/selection/srs-word-list-row";
import { EmbeddedVideoClip } from "@/components/srs/quiz/embedded-video-clip";
import { srsApi } from "@/api/srs.api";
import { SrsCardDto } from "@/types/srs-api";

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
  if (
    w.romaji &&
    (w.romaji.toLowerCase().includes(qRaw) || normalizeSearchText(w.romaji).includes(q))
  ) {
    return true;
  }

  // 3. Vietnamese meaning (both with and without accents)
  if (
    w.meaning.toLowerCase().includes(qRaw) ||
    normalizeSearchText(w.meaning).includes(q)
  ) {
    return true;
  }

  // 4. Tags match (chỉ so khớp tag nội dung thật, bỏ qua tag hệ thống "SRS" hoặc "Ôn X lần")
  if (
    w.tags &&
    w.tags.some(
      (tag) =>
        tag !== "SRS" &&
        !tag.startsWith("Ôn ") &&
        (tag.toLowerCase().includes(qRaw) || normalizeSearchText(tag).includes(q))
    )
  ) {
    return true;
  }

  // 5. Video title match (chỉ so khớp tên video thật, bỏ qua placeholder "Từ vựng SRS")
  if (
    w.videoTitle &&
    w.videoTitle !== "Từ vựng SRS" &&
    (w.videoTitle.toLowerCase().includes(qRaw) ||
      normalizeSearchText(w.videoTitle).includes(q))
  ) {
    return true;
  }

  return false;
}

// Helper: Chuyển đổi dữ liệu SrsCardDto từ Backend sang SavedSrsWord cho giao diện
function mapSrsCardToSavedWord(
  card: SrsCardDto,
  dueCardIds: Set<string>
): SavedSrsWord {
  const isDue = dueCardIds.has(card.cardId);
  const now = new Date();
  const dueDate = card.dueAt ? new Date(card.dueAt) : now;

  // Xác định trạng thái hạn ôn tập
  let dueStatus: SavedSrsWord["dueStatus"] = "learning";
  let dueText = "Đang ghi nhớ";

  if (dueDate.getTime() < now.getTime() - 24 * 60 * 60 * 1000) {
    dueStatus = "overdue";
    dueText = "Quá hạn";
  } else if (isDue || dueDate <= now) {
    dueStatus = "due_today";
    dueText = "Hôm nay (Due today)";
  } else if (card.repetitions >= 5) {
    dueStatus = "solidified";
    dueText = `Đã thuộc (${card.intervalDays} ngày)`;
  }

  // Ước lượng retention score dựa trên số lần ôn tập (repetitions)
  const retentionScore = Math.min(100, Math.max(40, 40 + card.repetitions * 15));

  return {
    id: card.cardId,
    word: card.expression,
    reading: card.reading,
    romaji: card.reading,
    meaning: card.meaning,
    videoId: card.learningUnitId || "default-video",
    videoTitle: "Từ vựng SRS",
    timestamp: "00:00",
    videoThumbnail:
      "https://images.unsplash.com/photo-1578632767115-351597cf2477?w=1200&auto=format&fit=crop&q=80",
    savedOrigin: "saved_phrase",
    savedDate: card.dueAt
      ? card.dueAt.slice(0, 10)
      : new Date().toISOString().slice(0, 10),
    sm2State: {
      repetitions: card.repetitions,
      easeFactor: 2.5,
      intervalDays: card.intervalDays,
      retentionScore: retentionScore,
      nextReviewDate: card.dueAt,
    },
    isDue: isDue || dueDate <= now,
    dueStatus,
    dueText,
    tags: ["SRS", `Ôn ${card.repetitions} lần`],
  };
}

export default function SrsUnifiedHubPage() {
  const router = useRouter();
  const [words, setWords] = useState<SavedSrsWord[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedWordIds, setSelectedWordIds] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<FilterTab>("due");
  const [searchQuery, setSearchQuery] = useState("");
  const [previewWord, setPreviewWord] = useState<SavedSrsWord | null>(null);

  // Close preview video modal on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPreviewWord(null);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Gọi API lấy danh sách thẻ thật từ Backend
  const fetchSrsCards = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const [activeCards, dueCards] = await Promise.all([
        srsApi.getActiveCards(),
        srsApi.getDueCards().catch(() => [] as SrsCardDto[]),
      ]);

      const dueCardIds = new Set(dueCards.map((c) => c.cardId));
      const mappedWords = activeCards.map((card) =>
        mapSrsCardToSavedWord(card, dueCardIds)
      );

      setWords(mappedWords);

      // Mặc định chọn trước các từ đến hạn, nếu không có từ đến hạn thì chuyển sang tab "all" và không ép chọn toàn bộ
      const initialSelected = mappedWords.filter((w) => w.isDue).map((w) => w.id);
      if (initialSelected.length > 0) {
        setSelectedWordIds(initialSelected);
        setActiveTab("due");
      } else {
        setSelectedWordIds([]);
        setActiveTab("all");
      }
    } catch (err: any) {
      console.error("Lỗi khi tải thẻ SRS từ API:", err);
      setLoadError(
        err?.response?.data?.message ||
          err?.message ||
          "Không thể tải danh sách thẻ từ vựng từ máy chủ."
      );
      // Fallback về mock data nếu xảy ra lỗi (ví dụ chưa đăng nhập hoặc BE chưa có dữ liệu) để tránh vỡ giao diện
      setWords(MOCK_SAVED_SRS_WORDS);
      const mockDue = MOCK_SAVED_SRS_WORDS.filter((w) => w.isDue).map((w) => w.id);
      setSelectedWordIds(mockDue.length > 0 ? mockDue : []);
      setActiveTab(mockDue.length > 0 ? "due" : "all");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSrsCards();
  }, [fetchSrsCards]);
  
  const wordListRef = useRef<HTMLDivElement>(null);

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
    // Nếu người dùng đang gõ tìm kiếm: Tìm kiếm thông minh trên toàn bộ từ vựng
    if (searchQuery.trim()) {
      const searchMatches = words.filter((w) => wordMatchesQuery(w, searchQuery));
      return {
        filteredWords: searchMatches,
        allTabMatchCount: searchMatches.length,
      };
    }

    // Nếu không gõ tìm kiếm: Lọc theo tab danh mục đang chọn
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

    return {
      filteredWords: tabWords,
      allTabMatchCount: words.length,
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
    setSelectedWordIds(filteredIds);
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
    let targetWords: SavedSrsWord[] = [];
    if (selectedWordIds.length > 0) {
      targetWords = words.filter((w) => selectedWordIds.includes(w.id));
    } else if (filteredWords.length > 0) {
      targetWords = filteredWords;
    } else {
      targetWords = words;
    }

    if (targetWords.length === 0) {
      router.push(`/srs/flashcards`);
      return;
    }
    router.push(`/srs/flashcards?words=${targetWords.map((w) => w.id).join(",")}`);
  }, [selectedWordIds, filteredWords, words, router]);

  // Navigate to Smart Quiz directly
  const handleStartQuiz = useCallback(
    (mode: "exam" | "practice" = "exam") => {
      let targetWords: SavedSrsWord[] = [];
      if (selectedWordIds.length > 0) {
        targetWords = words.filter((w) => selectedWordIds.includes(w.id));
      } else if (filteredWords.length > 0) {
        targetWords = filteredWords;
      } else {
        targetWords = words;
      }

      if (targetWords.length === 0) {
        router.push(`/srs/quiz`);
        return;
      }

      const ids = targetWords.map((w) => w.id).join(",");
      const params = new URLSearchParams();
      params.set("words", ids);
      params.set("mode", mode);
      params.set("status", activeTab);
      router.push(`/srs/quiz?${params.toString()}`);
    },
    [selectedWordIds, filteredWords, words, activeTab, router]
  );

  const activeCount =
    selectedWordIds.length > 0
      ? selectedWordIds.length
      : stats.dueCount > 0
      ? stats.dueCount
      : filteredWords.length;

  return (
    <div className="space-y-8 pb-24 pt-2 animate-in fade-in duration-300 w-full">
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
              Trung tâm Ôn tập Thông minh
            </span>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
              Trung tâm Ôn tập Từ vựng Thông minh
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-japanese font-medium bg-[#5B8267]/10 text-[#5B8267] dark:bg-emerald-500/20 dark:text-emerald-400 border border-[#5B8267]/20">
              楽習 分散学習システム
            </span>
          </div>

          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-3xl leading-relaxed">
            Hệ thống tự động nhắc bạn ôn tập đúng vào "thời điểm vàng" chuẩn bị quên, giúp bạn ghi nhớ từ vựng tiếng Nhật sâu sắc và lâu dài qua từng trích đoạn video Anime thực tế.
          </p>
        </div>

        {/* Action Buttons right in header */}
        <div className="flex items-center gap-2.5 shrink-0 self-start md:self-auto flex-wrap">
          <button
            type="button"
            onClick={handleStartFlashcards}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl font-bold text-xs sm:text-sm text-slate-800 dark:text-white bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 transition-all cursor-pointer shadow-xs active:scale-95"
            title="Bắt đầu học Flashcard với các từ đã chọn"
          >
            <BookOpen className="w-4 h-4 text-[#5B8267] shrink-0" />
            <span>Ôn Flashcard ({activeCount})</span>
          </button>

          <button
            type="button"
            onClick={() => handleStartQuiz("exam")}
            className="inline-flex items-center gap-2 px-4 py-2.5 sm:px-5 rounded-2xl font-bold text-xs sm:text-sm text-white bg-[#5B8267] hover:bg-[#4a6b54] shadow-md shadow-[#5B8267]/25 hover:shadow-lg hover:shadow-[#5B8267]/35 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer group"
            title="Bắt đầu làm bài trắc nghiệm Quiz với các từ đã chọn"
          >
            <BrainCircuit className="w-4 h-4 text-white shrink-0 group-hover:scale-110 transition-transform" />
            <span>Làm bài Quiz ({activeCount})</span>
            <ArrowRight className="w-4 h-4 text-white/80 group-hover:translate-x-0.5 transition-transform" />
          </button>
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

      {/* ── 3. Word List Management & Study Launcher ──────── */}
      <div
        ref={wordListRef}
        className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl shadow-sm overflow-hidden transition-all duration-300"
      >
        {/* Sổ tay từ vựng Section Header */}
        <div className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-[#5B8267]/10 text-[#5B8267] dark:bg-emerald-500/20 dark:text-emerald-400 flex items-center justify-center shrink-0 shadow-xs">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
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
                Tích chọn các từ vựng cụ thể bên dưới để bắt đầu học với Flashcard hoặc làm bài Quiz trắc nghiệm.
              </p>
            </div>
          </div>

          {/* Quick Action buttons right in the table header */}
          <div className="flex items-center gap-2.5 self-start md:self-auto flex-wrap">
            <button
              type="button"
              onClick={handleStartFlashcards}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl font-bold text-xs text-slate-700 dark:text-slate-200 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 transition-all cursor-pointer shadow-2xs active:scale-95"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#5B8267]" />
              <span>Ôn Flashcard ({activeCount})</span>
            </button>

            <button
              type="button"
              onClick={() => handleStartQuiz("exam")}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl font-bold text-xs text-white bg-[#5B8267] hover:bg-[#4a6b54] shadow-sm shadow-[#5B8267]/25 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer"
            >
              <BrainCircuit className="w-3.5 h-3.5 text-white" />
              <span>Làm bài Quiz ({activeCount})</span>
              <ArrowRight className="w-3.5 h-3.5 text-white/80" />
            </button>
          </div>
        </div>

        {/* Permanent Word List Content Area (Luôn mở cố định) */}
        <div className="p-4 sm:p-6 space-y-4"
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
                  {/* Table Column Headers (Desktop Grid & Mobile Flex) */}
                  <div className="hidden lg:grid grid-cols-12 gap-3 sm:gap-4 px-4 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    <span className="col-span-4">
                      Từ vựng &amp; Phiên âm ({filteredWords.length})
                    </span>
                    <span className="col-span-3 text-center">
                      Nguồn trích dẫn Video
                    </span>
                    <span className="col-span-2 text-center">
                      Chu kỳ ôn
                    </span>
                    <span className="col-span-2 text-center">
                      Trạng thái
                    </span>
                    <span className="col-span-1 text-center">
                      Phát âm
                    </span>
                  </div>

                  <div className="flex lg:hidden items-center justify-between px-4 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    <span>Từ vựng &amp; Phiên âm ({filteredWords.length})</span>
                    <div className="flex items-center gap-4">
                      <span>Trạng thái</span>
                      <span>Nghe</span>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    {filteredWords.map((word, idx) => (
                      <SrsWordListRow
                        key={word.id}
                        word={word}
                        index={idx}
                        isSelected={selectedWordIds.includes(word.id)}
                        onToggleSelect={handleToggleSelect}
                        onPreviewVideo={setPreviewWord}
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
                        onClick={() => handleStartQuiz("exam")}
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
        </div>
      </div>

      {/* ── Modal Xem Nhanh Clip Video Ngữ Cảnh ── */}
      {previewWord && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setPreviewWord(null)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col space-y-3.5 p-4 sm:p-5 animate-in zoom-in-95 duration-200"
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-[#5B8267]/15 text-[#5B8267] flex items-center justify-center">
                  <Play className="w-4 h-4 fill-current ml-0.5" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                    Trích đoạn video ngữ cảnh Anime
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {previewWord.videoTitle} • Mốc thời gian: <strong className="text-amber-500">{previewWord.timestamp}</strong>
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setPreviewWord(null)}
                className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                title="Đóng cửa sổ (Esc)"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Embedded Video Clip with subtitle highlighting & speech */}
            <EmbeddedVideoClip
              context={{
                videoId: previewWord.videoId || "default-video",
                videoTitle: previewWord.videoTitle,
                timestamp: previewWord.timestamp,
                videoThumbnail: previewWord.videoThumbnail,
                savedText:
                  previewWord.videoClips?.[0]?.subtitleJp ||
                  `「${previewWord.word}」xuất hiện trong phân đoạn hội thoại Anime này.`,
                targetWord: previewWord.word,
              }}
              targetWord={previewWord.word}
              autoPlay={true}
            />

            {/* Word Context Card below Video */}
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-baseline gap-2">
                  <span className="text-base font-black text-slate-900 dark:text-white">
                    {previewWord.word}
                  </span>
                  <span className="text-xs text-slate-500">
                    ({previewWord.reading})
                  </span>
                  <span className="text-xs font-semibold text-[#5B8267]">
                    {previewWord.romaji}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Ý nghĩa: <strong>{previewWord.meaning}</strong>
                </p>
                <p className="text-[11px] text-slate-400">
                  Lịch sử ôn: Ôn {previewWord.sm2State.repetitions} lần • Kế tiếp sau {previewWord.sm2State.intervalDays} ngày • Trạng thái: {previewWord.dueText}
                </p>
              </div>

              <Link
                href={`/watch/${previewWord.videoId}`}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-[#5B8267] hover:bg-[#4a6b54] transition-all cursor-pointer shadow-xs shrink-0"
              >
                <span>Xem đầy đủ tập phim</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
