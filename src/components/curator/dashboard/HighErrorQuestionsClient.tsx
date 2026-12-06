"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import Link from "next/link";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import {
  Home,
  ChevronRight,
  RefreshCw,
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Search,
  X,
  RotateCcw,
  Users,
  Inbox,
  SlidersHorizontal,
  ChevronLeft,
} from "lucide-react";
import {
  CuratorHighErrorQuestionsResponseDto,
  CuratorHighErrorSortBy,
} from "@/types/curator-dashboard";
import { curatorDashboardService } from "@/services/curator-dashboard.service";
import { srsApi } from "@/api/srs.api";
import { SRS_QUESTION_TYPES } from "@/types/question-bank";
import { cn } from "@/lib/utils";
import toast from "react-hot-toast";

type PeriodFilter = 7 | 30 | 90;

const PERIOD_OPTIONS: Array<{ value: PeriodFilter; label: string }> = [
  { value: 7, label: "7 ngày qua" },
  { value: 30, label: "30 ngày qua" },
  { value: 90, label: "90 ngày qua" },
];

const JLPT_OPTIONS = ["ALL", "N5", "N4", "N3", "N2", "N1"] as const;
const VALID_JLPT_PARAMS = ["ALL", "N5", "N4", "N3", "N2", "N1", "UNKNOWN"] as const;

function formatJlptLevelLabel(code?: string | null): string {
  const upper = (code || "UNKNOWN").toUpperCase();
  if (upper === "ALL") return "Tất cả";
  if (upper === "UNKNOWN") return "Chưa phân cấp";
  return upper;
}

const MIN_ANSWERS_OPTIONS: Array<{ value: number; label: string }> = [
  { value: 1, label: "≥ 1 lượt làm (Tất cả)" },
  { value: 3, label: "≥ 3 lượt làm" },
  { value: 5, label: "≥ 5 lượt làm (Lọc nhiễu)" },
  { value: 10, label: "≥ 10 lượt làm (Mẫu lớn)" },
];

const SORT_OPTIONS: Array<{ value: CuratorHighErrorSortBy; label: string }> = [
  { value: "errorRate", label: "Tỷ lệ sai cao nhất" },
  { value: "wrongAnswers", label: "Số lượt sai nhiều nhất" },
  { value: "totalAnswers", label: "Tổng lượt làm nhiều nhất" },
];

const QUESTION_TYPE_LABELS: Record<string, string> = {
  WORD_TO_MEANING: "Từ vựng → Nghĩa",
  KANJI_TO_READING: "Hán tự → Cách đọc",
  READING_TO_KANJI: "Cách đọc → Hán tự",
  TYPE_READING: "Gõ cách phát âm",
  TEXT_CLOZE: "Điền từ vào câu",
  VIDEO_CLOZE: "Điền từ qua video",
  AUDIO_DICTATION: "Nghe chính tả",
};

const DEFAULT_QUESTION_TYPE_OPTIONS: Array<{ code: string; label: string }> = [
  { code: "ALL", label: "Tất cả dạng câu hỏi" },
  ...SRS_QUESTION_TYPES.map((t) => ({
    code: t.code,
    label: QUESTION_TYPE_LABELS[t.code.toUpperCase()] || t.name || t.code,
  })),
];

const JLPT_BADGE_STYLES: Record<string, string> = {
  N5: "bg-sky-50 text-sky-700 border-sky-200/80 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800/70",
  N4: "bg-violet-50 text-violet-700 border-violet-200/80 dark:bg-violet-950/50 dark:text-violet-300 dark:border-violet-800/70",
  N3: "bg-[#5B8267]/12 text-[#3d654a] border-[#5B8267]/25 dark:bg-[#5B8267]/25 dark:text-[#b5dec0] dark:border-[#7da78c]/50",
  N2: "bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/70",
  N1: "bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/70",
};

const DEFAULT_PAGE_SIZE = 20;

function parsePeriod(raw: string | null): PeriodFilter {
  const num = Number(raw);
  if (num === 7 || num === 30 || num === 90) return num;
  return 30;
}

function parseLevel(raw: string | null): string {
  if (!raw) return "ALL";
  const upper = raw.trim().toUpperCase();
  return (VALID_JLPT_PARAMS as readonly string[]).includes(upper) ? upper : "ALL";
}

function parseMinAnswers(raw: string | null): number {
  const num = Number(raw);
  if (Number.isFinite(num) && num >= 1 && num <= 1000) return Math.floor(num);
  return 1;
}

function parseSortBy(raw: string | null): CuratorHighErrorSortBy {
  if (raw === "wrongAnswers" || raw === "totalAnswers" || raw === "errorRate") {
    return raw;
  }
  return "errorRate";
}

function parsePage(raw: string | null): number {
  const num = Number(raw);
  if (Number.isFinite(num) && num >= 1) return Math.floor(num);
  return 1;
}

function getQuestionTypeLabel(code?: string | null, fallbackName?: string | null): string {
  if (!code) return fallbackName || "Trắc nghiệm";
  const upper = code.toUpperCase();
  return QUESTION_TYPE_LABELS[upper] || fallbackName || code;
}

function getErrorSeverityClasses(errorRate: number): { text: string; bar: string } {
  if (errorRate >= 70) {
    return {
      text: "text-rose-600 dark:text-rose-400",
      bar: "bg-rose-500",
    };
  }
  if (errorRate >= 40) {
    return {
      text: "text-amber-600 dark:text-amber-400",
      bar: "bg-amber-500",
    };
  }
  return {
    text: "text-slate-700 dark:text-slate-300",
    bar: "bg-slate-400 dark:bg-slate-500",
  };
}

export function HighErrorQuestionsSkeleton() {
  return (
    <div className="w-full space-y-5 pb-12 pt-1 animate-pulse">
      <div className="flex items-center justify-between gap-3 pb-2 border-b border-slate-200/80 dark:border-slate-800/80">
        <div className="h-4 w-64 rounded bg-slate-200 dark:bg-slate-800" />
        <div className="h-8 w-56 rounded-xl bg-slate-200 dark:bg-slate-800" />
      </div>
      <div className="h-28 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 p-4 space-y-3">
        <div className="h-7 w-80 rounded-lg bg-slate-200 dark:bg-slate-800" />
        <div className="h-9 w-full rounded-xl bg-slate-100 dark:bg-[#0e161e]/70" />
      </div>
      <div className="rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800/80">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div key={idx} className="p-4 flex items-center justify-between gap-4">
            <div className="space-y-2 flex-1">
              <div className="h-4 w-48 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-4 w-3/4 rounded bg-slate-100 dark:bg-[#0e161e]" />
            </div>
            <div className="h-8 w-24 rounded-xl bg-slate-200 dark:bg-slate-800 shrink-0" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function HighErrorQuestionsClient() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Derive filter state from URL query params so Back navigation restores exact state
  const days = parsePeriod(searchParams.get("days"));
  const dashboardBackHref =
    days === 30 ? "/curator/dashboard" : `/curator/dashboard?days=${days}`;
  const level = parseLevel(searchParams.get("level"));
  const questionTypeCode = searchParams.get("questionTypeCode")?.trim() || "ALL";
  const minAnswers = parseMinAnswers(searchParams.get("minAnswers"));
  const sortBy = parseSortBy(searchParams.get("sortBy"));
  const urlSearch = searchParams.get("search") ?? "";
  const page = parsePage(searchParams.get("page"));

  const [searchInput, setSearchInput] = useState<string>(urlSearch);
  const [questionTypeOptions, setQuestionTypeOptions] = useState<
    Array<{ code: string; label: string }>
  >(DEFAULT_QUESTION_TYPE_OPTIONS);
  const [data, setData] = useState<CuratorHighErrorQuestionsResponseDto | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const requestSeqRef = useRef<number>(0);
  const searchDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Sync active question types dynamically from BE (fallback = exact 7 SRS_QUESTION_TYPES)
  useEffect(() => {
    let active = true;
    srsApi
      .getQuestionTypes()
      .then((apiTypes) => {
        if (!active || !Array.isArray(apiTypes) || apiTypes.length === 0) return;
        const enabled = apiTypes.filter((t) => t.isActive !== false);
        if (enabled.length === 0) return;

        setQuestionTypeOptions([
          { code: "ALL", label: "Tất cả dạng câu hỏi" },
          ...enabled.map((t) => ({
            code: t.code,
            label: QUESTION_TYPE_LABELS[t.code.toUpperCase()] || t.name || t.code,
          })),
        ]);
      })
      .catch(() => {
        // Keep exact 7-type fallback
      });

    return () => {
      active = false;
    };
  }, []);

  // Sync local search input when URL changes via Back/Forward or Reset
  useEffect(() => {
    setSearchInput(urlSearch);
  }, [urlSearch]);

  const updateQueryParams = useCallback(
    (updates: Record<string, string | number | null | undefined>, resetPage = true) => {
      const next = new URLSearchParams(searchParams.toString());

      for (const [key, value] of Object.entries(updates)) {
        if (value === null || value === undefined || value === "" || value === "ALL") {
          next.delete(key);
        } else {
          next.set(key, String(value));
        }
      }

      if (resetPage) {
        next.delete("page");
      }

      // Normalize defaults to keep URL clean
      if (next.get("days") === "30") next.delete("days");
      if (next.get("minAnswers") === "1") next.delete("minAnswers");
      if (next.get("sortBy") === "errorRate") next.delete("sortBy");
      if (next.get("page") === "1") next.delete("page");

      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams]
  );

  // Debounce search input -> URL param sync
  useEffect(() => {
    const trimmedInput = searchInput.trim();
    const trimmedUrl = urlSearch.trim();
    if (trimmedInput === trimmedUrl) return;

    searchDebounceRef.current = setTimeout(() => {
      searchDebounceRef.current = null;
      updateQueryParams({ search: trimmedInput || null }, true);
    }, 350);

    return () => {
      if (searchDebounceRef.current) {
        clearTimeout(searchDebounceRef.current);
        searchDebounceRef.current = null;
      }
    };
  }, [searchInput, urlSearch, updateQueryParams]);

  const loadData = useCallback(
    async (isInitial = false, showToast = false) => {
      const seq = ++requestSeqRef.current;
      if (isInitial) {
        setIsLoading(true);
      } else {
        setIsRefreshing(true);
      }
      setErrorMessage(null);

      try {
        const res = await curatorDashboardService.getHighErrorQuestions({
          days,
          level: level === "ALL" ? undefined : level,
          questionTypeCode: questionTypeCode === "ALL" ? undefined : questionTypeCode,
          search: urlSearch.trim() || undefined,
          minAnswers,
          sortBy,
          page,
          pageSize: DEFAULT_PAGE_SIZE,
        });

        if (seq !== requestSeqRef.current) return;
        setData(res);
        if (showToast) {
          toast.success("Đã làm mới danh sách câu hỏi hay làm sai.");
        }
      } catch (err: unknown) {
        if (seq !== requestSeqRef.current) return;
        console.error("Lỗi tải danh sách câu hỏi hay làm sai:", err);
        setErrorMessage("Không thể tải danh sách câu hỏi hay làm sai. Vui lòng thử lại.");
      } finally {
        if (seq === requestSeqRef.current) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      }
    },
    [days, level, questionTypeCode, urlSearch, minAnswers, sortBy, page]
  );

  useEffect(() => {
    loadData(data === null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadData]);

  const hasActiveFilters =
    level !== "ALL" ||
    questionTypeCode !== "ALL" ||
    minAnswers !== 1 ||
    sortBy !== "errorRate" ||
    urlSearch.trim().length > 0;

  const handleResetFilters = () => {
    if (searchDebounceRef.current) {
      clearTimeout(searchDebounceRef.current);
      searchDebounceRef.current = null;
    }
    setSearchInput("");
    updateQueryParams(
      {
        level: null,
        questionTypeCode: null,
        minAnswers: null,
        sortBy: null,
        search: null,
      },
      true
    );
  };

  const handlePageChange = (targetPage: number) => {
    if (!data) return;
    const clamped = Math.max(1, Math.min(data.totalPages, targetPage));
    if (clamped === data.page) return;
    updateQueryParams({ page: clamped }, false);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const paginationNumbers = useMemo(() => {
    const totalPages = data?.totalPages ?? 1;
    const current = data?.page ?? 1;
    const pages: Array<number | "ellipsis"> = [];

    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
      return pages;
    }

    pages.push(1);
    if (current > 3) pages.push("ellipsis");

    const start = Math.max(2, current - 1);
    const end = Math.min(totalPages - 1, current + 1);
    for (let i = start; i <= end; i++) pages.push(i);

    if (current < totalPages - 2) pages.push("ellipsis");
    pages.push(totalPages);
    return pages;
  }, [data?.page, data?.totalPages]);

  const levelCountMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of data?.levelCounts ?? []) {
      map.set(item.levelCode.toUpperCase(), item.questionCount);
    }
    return map;
  }, [data?.levelCounts]);

  const totalAllLevelsCount = useMemo(() => {
    const sum = (data?.levelCounts ?? []).reduce(
      (acc, item) => acc + item.questionCount,
      0
    );
    if (level === "ALL" && typeof data?.totalCount === "number") {
      return Math.max(sum, data.totalCount);
    }
    return sum;
  }, [data?.levelCounts, data?.totalCount, level]);

  const visibleLevelOptions = useMemo(() => {
    const hasUnknown = (levelCountMap.get("UNKNOWN") ?? 0) > 0 || level === "UNKNOWN";
    return hasUnknown ? [...JLPT_OPTIONS, "UNKNOWN"] : [...JLPT_OPTIONS];
  }, [levelCountMap, level]);

  if (isLoading && !data) {
    return <HighErrorQuestionsSkeleton />;
  }

  if (errorMessage && !data) {
    return (
      <div className="w-full py-16 flex flex-col items-center justify-center text-center px-4">
        <div className="max-w-md w-full rounded-2xl bg-white dark:bg-[#151f28] border border-rose-200 dark:border-rose-900/60 p-6 space-y-3 shadow-xs">
          <div className="w-10 h-10 rounded-full bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
            <AlertCircle className="w-5 h-5" />
          </div>
          <h2 className="text-base font-bold text-slate-800 dark:text-slate-100">
            Không tải được danh sách câu hỏi hay làm sai
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {errorMessage}
          </p>
          <div className="flex items-center justify-center gap-2 pt-1">
            <Link
              href={dashboardBackHref}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Quay lại Dashboard</span>
            </Link>
            <button
              type="button"
              onClick={() => loadData(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5B8267] hover:bg-[#476852] text-white text-xs font-bold transition-all cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Thử lại</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const items = data?.items ?? [];
  const totalCount = data?.totalCount ?? 0;
  const currentPage = data?.page ?? page;
  const totalPages = data?.totalPages ?? 1;
  const pageSize = data?.pageSize ?? DEFAULT_PAGE_SIZE;
  const rangeStart = totalCount === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const rangeEnd = Math.min(totalCount, currentPage * pageSize);

  return (
    <div className="w-full space-y-5 pb-12 pt-1 text-slate-800 dark:text-slate-100 font-sans">
      {/* 1. HEADER: Breadcrumb chuẩn Curator + Bộ chọn thời gian + Làm mới */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-slate-200/80 dark:border-slate-800/80">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 flex-wrap"
        >
          <Link
            href={dashboardBackHref}
            className="flex items-center gap-1 hover:text-[#5B8267] dark:hover:text-[#b5dec0] transition-colors font-medium"
          >
            <Home className="w-3.5 h-3.5 shrink-0" />
            <span>Curator</span>
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <Link
            href={dashboardBackHref}
            className="hover:text-[#5B8267] dark:hover:text-[#b5dec0] transition-colors font-medium"
          >
            Tổng quan
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="font-semibold text-[#5B8267] dark:text-[#b5dec0]">
            Câu hỏi hay làm sai
          </span>
        </nav>

        <div className="flex items-center gap-2.5">
          {/* Bộ chọn thời gian */}
          <div className="inline-flex items-center p-1 rounded-xl bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 shadow-2xs">
            {PERIOD_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                disabled={isRefreshing && days === opt.value}
                onClick={() => updateQueryParams({ days: opt.value }, true)}
                className={cn(
                  "px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer",
                  days === opt.value
                    ? "bg-[#5B8267] text-white font-bold shadow-2xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Nút làm mới */}
          <button
            type="button"
            onClick={() => loadData(false, true)}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-[#151f28] hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-slate-800 transition-all disabled:opacity-50 shadow-2xs cursor-pointer"
          >
            <RefreshCw
              className={cn("w-3.5 h-3.5 text-[#5B8267]", isRefreshing && "animate-spin")}
            />
            <span className="hidden sm:inline">
              {isRefreshing ? "Đang tải..." : "Làm mới"}
            </span>
          </button>
        </div>
      </div>

      {/* 2. TIÊU ĐỀ TRANG */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-4.5 h-4.5" />
          </div>
          <div className="flex items-center gap-2.5 flex-wrap min-w-0">
            <h1 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight">
              Danh sách câu hỏi học viên hay làm sai
            </h1>
            <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-full bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border border-rose-200/80 dark:border-rose-900/50 tabular-nums">
              {totalCount} câu
            </span>
          </div>
        </div>
      </div>

      {errorMessage && (
        <div className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-rose-700 dark:text-rose-300">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => loadData(false)}
            className="font-bold underline hover:no-underline cursor-pointer shrink-0"
          >
            Thử lại
          </button>
        </div>
      )}

      {/* 3. THANH BỘ LỌC CHUYÊN SÂU */}
      <section className="rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 p-4 shadow-2xs space-y-3.5">
        {/* Dòng 1: Bộ lọc cấp độ JLPT */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 dark:text-slate-400 mr-1">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Cấp độ:</span>
            </span>

            {visibleLevelOptions.map((lvl) => {
              const active = level === lvl;
              const pillCount =
                lvl === "ALL"
                  ? totalAllLevelsCount
                  : levelCountMap.get(lvl) ?? 0;

              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => updateQueryParams({ level: lvl }, true)}
                  className={cn(
                    "px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer border inline-flex items-center gap-1",
                    active
                      ? "bg-[#5B8267] text-white border-[#5B8267] shadow-2xs"
                      : "bg-slate-50 dark:bg-[#0e161e]/60 text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-slate-800 hover:border-[#5B8267]/60"
                  )}
                >
                  <span>{formatJlptLevelLabel(lvl)}</span>
                  {data && (
                    <span
                      className={cn(
                        "font-mono text-[11px] tabular-nums",
                        active ? "text-white/90" : "text-slate-400"
                      )}
                    >
                      ({pillCount})
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Đặt lại bộ lọc</span>
            </button>
          )}
        </div>

        {/* Dòng 2: Tìm kiếm + Ngưỡng lượt làm + Dạng câu hỏi + Sắp xếp */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
          {/* Ô tìm kiếm */}
          <div className="md:col-span-5 relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  updateQueryParams({ search: searchInput.trim() || null }, true);
                }
              }}
              placeholder="Tìm nội dung câu hỏi, từ vựng hoặc cách đọc..."
              className="w-full h-9 pl-9 pr-8 rounded-xl bg-slate-50 dark:bg-[#0e161e]/70 border border-slate-200/80 dark:border-slate-800 text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#5B8267] transition-colors"
            />
            {searchInput && (
              <button
                type="button"
                aria-label="Xóa từ khóa tìm kiếm"
                onClick={() => {
                  if (searchDebounceRef.current) {
                    clearTimeout(searchDebounceRef.current);
                    searchDebounceRef.current = null;
                  }
                  setSearchInput("");
                  updateQueryParams({ search: null }, true);
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Dạng câu hỏi */}
          <div className="md:col-span-3">
            <select
              aria-label="Lọc theo dạng câu hỏi"
              value={questionTypeCode}
              onChange={(e) =>
                updateQueryParams({ questionTypeCode: e.target.value }, true)
              }
              className="w-full h-9 px-3 rounded-xl bg-slate-50 dark:bg-[#0e161e]/70 border border-slate-200/80 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#5B8267] transition-colors cursor-pointer"
            >
              {questionTypeOptions.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Ngưỡng tối thiểu số lượt làm (lọc nhiễu) */}
          <div className="md:col-span-2">
            <select
              aria-label="Ngưỡng số lượt làm tối thiểu"
              value={minAnswers}
              onChange={(e) =>
                updateQueryParams({ minAnswers: Number(e.target.value) }, true)
              }
              className="w-full h-9 px-3 rounded-xl bg-slate-50 dark:bg-[#0e161e]/70 border border-slate-200/80 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#5B8267] transition-colors cursor-pointer"
            >
              {MIN_ANSWERS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Sắp xếp */}
          <div className="md:col-span-2">
            <select
              aria-label="Sắp xếp kết quả"
              value={sortBy}
              onChange={(e) =>
                updateQueryParams(
                  { sortBy: e.target.value as CuratorHighErrorSortBy },
                  true
                )
              }
              className="w-full h-9 px-3 rounded-xl bg-slate-50 dark:bg-[#0e161e]/70 border border-slate-200/80 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#5B8267] transition-colors cursor-pointer"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* 4. DANH SÁCH CÂU HỎI HAY LÀM SAI */}
      <section
        className={cn(
          "rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 shadow-2xs overflow-hidden transition-opacity",
          isRefreshing && "opacity-70"
        )}
      >
        {/* Header cột trên desktop */}
        <div className="hidden lg:grid lg:grid-cols-12 gap-4 px-5 py-2.5 bg-slate-50/90 dark:bg-[#0e161e]/70 border-b border-slate-200/80 dark:border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          <div className="col-span-7">Câu hỏi & Đơn vị kiến thức</div>
          <div className="col-span-3">Tỷ lệ sai & Mức ảnh hưởng</div>
          <div className="col-span-2 text-right">Thao tác</div>
        </div>

        {items.length === 0 ? (
          <div className="py-16 px-4 flex flex-col items-center justify-center text-center space-y-2.5">
            <div className="w-11 h-11 rounded-2xl bg-[#5B8267]/12 dark:bg-[#5B8267]/25 text-[#3d654a] dark:text-[#b5dec0] border border-[#5B8267]/20 dark:border-[#7da78c]/45 flex items-center justify-center">
              <Inbox className="w-5 h-5" />
            </div>
            <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
              Không tìm thấy câu hỏi nào phù hợp với bộ lọc
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md">
              Thử mở rộng khoảng thời gian ({days} ngày qua), hạ ngưỡng số lượt làm tối thiểu hoặc xóa từ khóa tìm kiếm.
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="mt-1 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#5B8267] hover:bg-[#476852] text-white text-xs font-bold transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Đặt lại bộ lọc</span>
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {items.map((q, idx) => {
              const rank = (currentPage - 1) * pageSize + idx + 1;
              const lvlCode = (q.jlptLevel || "UNKNOWN").toUpperCase();
              const lvlCls =
                JLPT_BADGE_STYLES[lvlCode] ||
                "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700";
              const severity = getErrorSeverityClasses(q.errorRatePercent);

              return (
                <div
                  key={q.bankQuestionId}
                  className="p-4 sm:px-5 hover:bg-slate-50/70 dark:hover:bg-slate-900/40 transition-colors grid grid-cols-1 lg:grid-cols-12 gap-3 lg:gap-4 items-center"
                >
                  {/* Cột 1: Thông tin câu hỏi */}
                  <div className="lg:col-span-7 flex items-start gap-3 min-w-0">
                    <span className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800/90 text-slate-500 dark:text-slate-400 font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                      {rank}
                    </span>

                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={cn(
                            "px-1.5 py-0.5 rounded-md text-[10.5px] font-extrabold border shrink-0",
                            lvlCls
                          )}
                        >
                          {formatJlptLevelLabel(lvlCode)}
                        </span>
                        <span className="px-2 py-0.5 rounded-md text-[10.5px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                          {getQuestionTypeLabel(q.questionTypeCode, q.questionTypeName)}
                        </span>
                        {q.knowledgeUnitExpression && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#5B8267]/12 dark:bg-[#5B8267]/25 border border-[#5B8267]/25 dark:border-[#7da78c]/45 text-[11px] font-japanese leading-[2] font-semibold text-[#3d654a] dark:text-[#b5dec0]">
                            <span>{q.knowledgeUnitExpression}</span>
                            {q.knowledgeUnitReading &&
                              q.knowledgeUnitReading !== q.knowledgeUnitExpression && (
                                <span className="text-[10.5px] font-normal text-slate-500 dark:text-slate-400">
                                  「{q.knowledgeUnitReading}」
                                </span>
                              )}
                          </span>
                        )}
                      </div>

                      <p className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 leading-snug break-words">
                        {q.promptText || q.knowledgeUnitExpression || "Câu hỏi trắc nghiệm"}
                      </p>
                    </div>
                  </div>

                  {/* Cột 2: Tỷ lệ sai & số học viên sai */}
                  <div className="lg:col-span-3 pl-10 lg:pl-0 space-y-1.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <span
                        className={cn(
                          "text-sm font-black font-mono tabular-nums",
                          severity.text
                        )}
                      >
                        {q.errorRatePercent}% sai
                      </span>
                      <span className="text-xs font-mono font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
                        Sai {q.wrongAnswers}/{q.totalAnswers} lượt
                      </span>
                    </div>

                    <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={cn("h-full rounded-full transition-all", severity.bar)}
                        style={{
                          width: `${Math.max(4, Math.min(100, q.errorRatePercent))}%`,
                        }}
                      />
                    </div>

                    <div className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                      <Users className="w-3 h-3 shrink-0" />
                      <span className="tabular-nums">
                        {q.distinctLearnersWrong} học viên trả lời sai
                      </span>
                    </div>
                  </div>

                  {/* Cột 3: Nút Kiểm tra câu hỏi */}
                  <div className="lg:col-span-2 pl-10 lg:pl-0 flex lg:justify-end">
                    <Link
                      href={`/curator/question-bank/${q.bankQuestionId}?returnTo=${encodeURIComponent(
                        searchParams.toString()
                          ? `${pathname}?${searchParams.toString()}`
                          : pathname
                      )}`}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#5B8267] hover:bg-[#476852] text-white text-xs font-bold shadow-2xs transition-colors cursor-pointer shrink-0"
                    >
                      <span>Kiểm tra</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* 5. THANH PHÂN TRANG */}
        {totalCount > 0 && (
          <div className="px-5 py-3 bg-slate-50/70 dark:bg-[#0e161e]/50 border-t border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              Hiển thị{" "}
              <strong className="font-mono text-slate-800 dark:text-slate-200">
                {rangeStart}–{rangeEnd}
              </strong>{" "}
              trên tổng{" "}
              <strong className="font-mono text-slate-800 dark:text-slate-200">
                {totalCount}
              </strong>{" "}
              câu hỏi
            </span>

            {totalPages > 1 && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={currentPage <= 1 || isRefreshing}
                  onClick={() => handlePageChange(currentPage - 1)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:border-[#5B8267] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Trước</span>
                </button>

                {paginationNumbers.map((item, i) =>
                  item === "ellipsis" ? (
                    <span
                      key={`ellipsis-${i}`}
                      className="px-2 py-1 text-xs text-slate-400 select-none"
                    >
                      …
                    </span>
                  ) : (
                    <button
                      key={item}
                      type="button"
                      disabled={isRefreshing}
                      onClick={() => handlePageChange(item)}
                      className={cn(
                        "min-w-8 h-8 px-2 rounded-lg text-xs font-mono font-bold transition-colors cursor-pointer border tabular-nums",
                        item === currentPage
                          ? "bg-[#5B8267] text-white border-[#5B8267]"
                          : "bg-white dark:bg-[#151f28] text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-slate-800 hover:border-[#5B8267]"
                      )}
                    >
                      {item}
                    </button>
                  )
                )}

                <button
                  type="button"
                  disabled={currentPage >= totalPages || isRefreshing}
                  onClick={() => handlePageChange(currentPage + 1)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:border-[#5B8267] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                >
                  <span className="hidden sm:inline">Sau</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
