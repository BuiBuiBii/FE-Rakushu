"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import Link from "next/link";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import {
  Clock,
  Search,
  X,
  RotateCcw,
  RefreshCw,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  Film,
  Headphones,
} from "lucide-react";
import { srsApi } from "@/api/srs.api";
import {
  BankQuestionReviewQueueResponseDto,
  BankQuestionSourceType,
} from "@/types/srs-api";
import { SRS_QUESTION_TYPES } from "@/types/question-bank";
import { cn } from "@/lib/utils";
import { QuestionSourceBadge } from "./question-source-badge";

interface QuestionBankReviewQueueProps {
  onStatsRefresh?: () => void;
}

const JLPT_OPTIONS = ["ALL", "N5", "N4", "N3", "N2", "N1"] as const;

const MEDIA_TYPE_OPTIONS: Array<{ value: string; label: string }> = [
  { value: "ALL", label: "Tất cả media" },
  { value: "NONE", label: "Chỉ văn bản (Text)" },
  { value: "VIDEO", label: "Có Video" },
  { value: "AUDIO", label: "Có Audio" },
];

const SOURCE_TYPE_OPTIONS: Array<{ value: "ALL" | BankQuestionSourceType; label: string }> = [
  { value: "ALL", label: "Tất cả nguồn" },
  { value: "Ai", label: "AI tạo" },
  { value: "Curator", label: "Curator" },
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

function parseLevel(raw: string | null): string {
  if (!raw) return "ALL";
  const upper = raw.trim().toUpperCase();
  return (JLPT_OPTIONS as readonly string[]).includes(upper) ? upper : "ALL";
}

function parseMediaType(raw: string | null): string {
  if (!raw) return "ALL";
  const upper = raw.trim().toUpperCase();
  return MEDIA_TYPE_OPTIONS.some((x) => x.value === upper) ? upper : "ALL";
}

function parseSourceType(raw: string | null): "ALL" | BankQuestionSourceType {
  if (!raw) return "ALL";
  const lower = raw.trim().toLowerCase();
  if (lower === "ai") return "Ai";
  if (lower === "curator") return "Curator";
  return "ALL";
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

function formatCreatedAt(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return new Intl.DateTimeFormat("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(d);
  } catch {
    return "";
  }
}

function renderMediaBadge(mediaType?: string | null) {
  const upper = (mediaType || "NONE").toUpperCase();
  if (upper === "VIDEO") {
    return (
      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10.5px] font-semibold bg-purple-50 text-purple-700 border border-purple-200/80 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800/70">
        <Film className="w-3 h-3 shrink-0" />
        <span>Video</span>
      </span>
    );
  }
  if (upper === "AUDIO") {
    return (
      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10.5px] font-semibold bg-teal-50 text-teal-700 border border-teal-200/80 dark:bg-teal-950/40 dark:text-teal-300 dark:border-teal-800/70">
        <Headphones className="w-3 h-3 shrink-0" />
        <span>Audio</span>
      </span>
    );
  }
  return null;
}

export function QuestionBankReviewQueue({
  onStatsRefresh,
}: QuestionBankReviewQueueProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const level = parseLevel(searchParams.get("level"));
  const questionTypeCode = searchParams.get("questionTypeCode")?.trim() || "ALL";
  const mediaType = parseMediaType(searchParams.get("mediaType"));
  const sourceType = parseSourceType(searchParams.get("sourceType"));
  const urlSearch = searchParams.get("search") ?? "";
  const page = parsePage(searchParams.get("page"));

  const [searchInput, setSearchInput] = useState<string>(urlSearch);
  const [questionTypeOptions, setQuestionTypeOptions] = useState<
    Array<{ code: string; label: string }>
  >(DEFAULT_QUESTION_TYPE_OPTIONS);
  const [data, setData] = useState<BankQuestionReviewQueueResponseDto | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const requestSeqRef = useRef<number>(0);

  // Sync local search input when URL changes via Back/Forward or Reset
  useEffect(() => {
    setSearchInput(urlSearch);
  }, [urlSearch]);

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

  const updateQueryParams = useCallback(
    (updates: Record<string, string | number | null | undefined>, resetPage = true) => {
      const next = new URLSearchParams(searchParams.toString());
      next.set("tab", "draft");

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
      if (next.get("page") === "1") {
        next.delete("page");
      }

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

    const timer = setTimeout(() => {
      updateQueryParams({ search: trimmedInput || null }, true);
    }, 350);

    return () => clearTimeout(timer);
  }, [searchInput, urlSearch, updateQueryParams]);

  const loadQueue = useCallback(
    async (isInitial = false) => {
      const seq = ++requestSeqRef.current;
      if (isInitial) {
        setIsLoading(true);
      } else {
        setIsRefreshing(true);
      }
      setErrorMessage(null);

      try {
        const res = await srsApi.getQuestionReviewQueue({
          status: "Draft",
          sourceType: sourceType === "ALL" ? undefined : sourceType,
          level: level === "ALL" ? undefined : level,
          questionTypeCode: questionTypeCode === "ALL" ? undefined : questionTypeCode,
          mediaType: mediaType === "ALL" ? undefined : mediaType,
          search: urlSearch.trim() || undefined,
          page,
          pageSize: DEFAULT_PAGE_SIZE,
        });

        if (seq !== requestSeqRef.current) return;
        setData(res);
      } catch (err: unknown) {
        if (seq !== requestSeqRef.current) return;
        console.error("Lỗi tải hàng đợi câu hỏi chờ duyệt:", err);
        setErrorMessage("Không thể tải danh sách câu hỏi chờ duyệt. Vui lòng thử lại.");
      } finally {
        if (seq === requestSeqRef.current) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      }
    },
    [level, questionTypeCode, mediaType, sourceType, urlSearch, page]
  );

  useEffect(() => {
    loadQueue(data === null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadQueue]);

  const handleRefresh = () => {
    loadQueue(false);
    onStatsRefresh?.();
  };

  const hasActiveFilters =
    level !== "ALL" ||
    questionTypeCode !== "ALL" ||
    mediaType !== "ALL" ||
    sourceType !== "ALL" ||
    urlSearch.trim().length > 0;

  const handleResetFilters = () => {
    setSearchInput("");
    updateQueryParams(
      {
        level: null,
        questionTypeCode: null,
        mediaType: null,
        sourceType: null,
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

  const currentQueueUrl = useMemo(() => {
    const qs = searchParams.toString();
    return qs ? `${pathname}?${qs}` : `${pathname}?tab=draft`;
  }, [pathname, searchParams]);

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

  const items = data?.items ?? [];
  const totalCount = data?.totalCount ?? 0;
  const currentPage = data?.page ?? page;
  const totalPages = data?.totalPages ?? 1;
  const pageSize = data?.pageSize ?? DEFAULT_PAGE_SIZE;
  const rangeStart = totalCount === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const rangeEnd = Math.min(totalCount, currentPage * pageSize);

  return (
    <div className="space-y-4">
      {/* 1. THANH BỘ LỌC HÀNG ĐỢI CHỜ DUYỆT */}
      <section className="rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 p-4 shadow-2xs space-y-3.5">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 dark:text-slate-400 mr-1">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Cấp độ:</span>
            </span>

            {JLPT_OPTIONS.map((lvl) => {
              const active = level === lvl;
              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => updateQueryParams({ level: lvl }, true)}
                  className={cn(
                    "px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer border",
                    active
                      ? "bg-[#5B8267] text-white border-[#5B8267] shadow-2xs"
                      : "bg-slate-50 dark:bg-slate-900/60 text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-slate-800 hover:border-[#5B8267]/60"
                  )}
                >
                  {lvl === "ALL" ? "Tất cả" : lvl}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2.5">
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

            <button
              type="button"
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-slate-800 transition-all disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw
                className={cn("w-3.5 h-3.5 text-[#5B8267]", isRefreshing && "animate-spin")}
              />
              <span>{isRefreshing ? "Đang tải..." : "Làm mới"}</span>
            </button>
          </div>
        </div>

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
              placeholder="Tìm nội dung câu hỏi, từ vựng, cách đọc hoặc nghĩa..."
              className="w-full h-9 pl-9 pr-8 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#5B8267] transition-colors"
            />
            {searchInput && (
              <button
                type="button"
                aria-label="Xóa từ khóa tìm kiếm"
                onClick={() => {
                  setSearchInput("");
                  updateQueryParams({ search: null }, true);
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Dạng câu hỏi (đúng 7 type từ BE) */}
          <div className="md:col-span-3">
            <select
              aria-label="Lọc theo dạng câu hỏi"
              value={questionTypeCode}
              onChange={(e) =>
                updateQueryParams({ questionTypeCode: e.target.value }, true)
              }
              className="w-full h-9 px-3 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#5B8267] transition-colors cursor-pointer"
            >
              {questionTypeOptions.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Loại media */}
          <div className="md:col-span-2">
            <select
              aria-label="Lọc theo định dạng media"
              value={mediaType}
              onChange={(e) => updateQueryParams({ mediaType: e.target.value }, true)}
              className="w-full h-9 px-3 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#5B8267] transition-colors cursor-pointer"
            >
              {MEDIA_TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Nguồn tạo (AI / Curator) */}
          <div className="md:col-span-2">
            <select
              aria-label="Lọc theo nguồn tạo câu hỏi"
              value={sourceType}
              onChange={(e) => updateQueryParams({ sourceType: e.target.value }, true)}
              className="w-full h-9 px-3 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#5B8267] transition-colors cursor-pointer"
            >
              {SOURCE_TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {errorMessage && (
        <div className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-rose-700 dark:text-rose-300">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => loadQueue(false)}
            className="font-bold underline hover:no-underline cursor-pointer shrink-0"
          >
            Thử lại
          </button>
        </div>
      )}

      {/* 2. DANH SÁCH CÂU HỎI NHÁP CHỜ KIỂM DUYỆT */}
      <section
        className={cn(
          "rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 shadow-2xs overflow-hidden transition-opacity",
          isRefreshing && "opacity-70"
        )}
      >
        <div className="hidden lg:grid lg:grid-cols-12 gap-4 px-5 py-2.5 bg-slate-50/90 dark:bg-slate-900/70 border-b border-slate-200/80 dark:border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          <div className="col-span-8">Câu hỏi nháp &amp; Từ vựng mục tiêu</div>
          <div className="col-span-2">Thời gian tạo</div>
          <div className="col-span-2 text-right">Thao tác</div>
        </div>

        {isLoading && !data ? (
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80 animate-pulse">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="p-4 sm:px-5 flex items-center justify-between gap-4">
                <div className="space-y-2 flex-1">
                  <div className="h-4 w-56 rounded bg-slate-200 dark:bg-slate-800" />
                  <div className="h-4 w-3/4 rounded bg-slate-100 dark:bg-slate-900" />
                </div>
                <div className="h-8 w-24 rounded-xl bg-slate-200 dark:bg-slate-800 shrink-0" />
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="py-16 px-4 flex flex-col items-center justify-center text-center space-y-2.5">
            <div className="w-11 h-11 rounded-2xl bg-[#5B8267]/12 dark:bg-[#5B8267]/25 border border-transparent dark:border-[#7da78c]/45 text-[#5B8267] dark:text-[#b5dec0] flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
              {hasActiveFilters
                ? "Không có câu hỏi chờ duyệt nào khớp với bộ lọc"
                : "Tất cả câu hỏi nháp đã được kiểm duyệt hoàn tất"}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="mt-1 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#5B8267] hover:bg-[#476852] text-white text-xs font-bold transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Xóa bộ lọc</span>
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {items.map((q, idx) => {
              const rank = (currentPage - 1) * pageSize + idx + 1;
              const lvlCode = (q.jlptLevel || "").toUpperCase();
              const lvlCls =
                JLPT_BADGE_STYLES[lvlCode] ||
                "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300";

              return (
                <div
                  key={q.id}
                  className="p-4 sm:px-5 hover:bg-slate-50/70 dark:hover:bg-slate-900/40 transition-colors grid grid-cols-1 lg:grid-cols-12 gap-3 lg:gap-4 items-center"
                >
                  {/* Cột 1: Thông tin câu hỏi nháp */}
                  <div className="lg:col-span-8 flex items-start gap-3 min-w-0">
                    <span className="w-7 h-7 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-200/70 dark:border-amber-900/50 font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                      {rank}
                    </span>

                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10.5px] font-bold bg-amber-50 text-amber-700 border border-amber-200/80 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/70 shrink-0">
                          <Clock className="w-3 h-3" />
                          <span>Chờ duyệt</span>
                        </span>

                        <QuestionSourceBadge
                          sourceType={q.sourceType}
                          fallbackStatus={q.status}
                          size="sm"
                        />

                        {lvlCode && (
                          <span
                            className={cn(
                              "px-1.5 py-0.5 rounded-md text-[10.5px] font-extrabold border shrink-0",
                              lvlCls
                            )}
                          >
                            {lvlCode}
                          </span>
                        )}

                        <span className="px-2 py-0.5 rounded-md text-[10.5px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                          {getQuestionTypeLabel(q.questionTypeCode, q.questionTypeName)}
                        </span>

                        {renderMediaBadge(q.mediaType)}

                        {q.expression && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200/70 dark:border-emerald-900/50 text-[11px] font-japanese font-semibold text-[#5B8267] dark:text-emerald-300">
                            <span>{q.expression}</span>
                            {q.reading && q.reading !== q.expression && (
                              <span className="text-[10.5px] font-normal text-slate-500 dark:text-slate-400">
                                「{q.reading}」
                              </span>
                            )}
                          </span>
                        )}
                      </div>

                      <p className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 leading-snug break-words">
                        {q.question || q.expression || "Câu hỏi chưa có nội dung"}
                      </p>

                      {q.meaning && (
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
                          Nghĩa mục tiêu: {q.meaning}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Cột 2: Thời gian tạo */}
                  <div className="lg:col-span-2 pl-10 lg:pl-0 text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                    {formatCreatedAt(q.createdAt)}
                  </div>

                  {/* Cột 3: Nút Thẩm định */}
                  <div className="lg:col-span-2 pl-10 lg:pl-0 flex lg:justify-end">
                    <Link
                      href={`/curator/question-bank/${q.id}?returnTo=${encodeURIComponent(currentQueueUrl)}`}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#5B8267] hover:bg-[#476852] text-white text-xs font-bold shadow-2xs transition-colors cursor-pointer shrink-0"
                    >
                      <span>Thẩm định</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* 3. THANH PHÂN TRANG */}
        {totalCount > 0 && (
          <div className="px-5 py-3 bg-slate-50/70 dark:bg-slate-900/50 border-t border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              Hiển thị{" "}
              <strong className="font-mono text-slate-800 dark:text-slate-200">
                {rangeStart}–{rangeEnd}
              </strong>{" "}
              trên tổng{" "}
              <strong className="font-mono text-slate-800 dark:text-slate-200">
                {totalCount}
              </strong>{" "}
              câu chờ duyệt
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
