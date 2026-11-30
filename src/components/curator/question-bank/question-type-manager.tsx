"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  BookOpen,
  Languages,
  Type,
  Keyboard,
  FileText,
  Film,
  Headphones,
  Sparkles,
  Search,
  RefreshCw,
  Plus,
  Pencil,
  Trash2,
  Eye,
  X,
  Check,
  Copy,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Clock,
  HelpCircle,
  LayoutGrid,
  Table as TableIcon,
  Loader2,
  Power,
  ListChecks,
  Layers,
  Lock,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { srsApi } from "@/api/srs.api";
import {
  SrsQuestionTypeDto,
  CreateQuestionTypePayload,
  UpdateQuestionTypePayload,
  QuestionAnswerMode,
  QuestionSrsStage,
} from "@/types/srs-api";
import {
  registerDynamicQuestionTypes,
  SRS_QUESTION_TYPES,
  SrsQuestionTypeInfo,
  QUESTION_ANSWER_MODE_META,
  QUESTION_SRS_STAGE_META,
  inferDefaultAnswerMode,
  inferDefaultSrsStage,
} from "@/types/question-bank";

const DURATION_PRESETS = [15, 20, 30, 45, 60];
const ANSWER_MODES: QuestionAnswerMode[] = ["MultipleChoice", "Typing"];
const SRS_STAGES: QuestionSrsStage[] = ["Recognition", "Contextual", "Production"];

function resolveItemAnswerMode(item: SrsQuestionTypeDto): QuestionAnswerMode {
  return item.answerMode ?? inferDefaultAnswerMode(item.code);
}

function resolveItemSrsStage(item: SrsQuestionTypeDto): QuestionSrsStage {
  return item.srsStage ?? inferDefaultSrsStage(item.code);
}

function renderAnswerModeBadge(mode: QuestionAnswerMode) {
  const isTyping = mode === "Typing";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border",
        isTyping
          ? "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-500/30"
          : "bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 border-sky-500/25"
      )}
    >
      {isTyping ? <Keyboard className="w-2.5 h-2.5" /> : <ListChecks className="w-2.5 h-2.5" />}
      <span>{QUESTION_ANSWER_MODE_META[mode].shortLabel}</span>
    </span>
  );
}

function renderSrsStageBadge(stage: QuestionSrsStage) {
  const toneClass =
    stage === "Production"
      ? "bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border-purple-500/30"
      : stage === "Contextual"
      ? "bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 border-teal-500/30"
      : "bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border-indigo-500/25";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold border",
        toneClass
      )}
    >
      <Layers className="w-2.5 h-2.5" />
      <span>{QUESTION_SRS_STAGE_META[stage].shortLabel}</span>
    </span>
  );
}

function getQuestionTypeErrorMessage(err: any, fallback: string): string {
  const resData = err?.response?.data;
  if (resData?.errors && typeof resData.errors === "object") {
    const msgs = Object.values(resData.errors)
      .flat()
      .filter((m): m is string => typeof m === "string" && m.trim().length > 0);
    if (msgs.length > 0) {
      return msgs.join(" • ");
    }
  }
  if (typeof resData === "string" && resData.trim()) {
    return resData;
  }
  if (typeof resData?.detail === "string" && resData.detail.trim()) {
    return resData.detail;
  }
  if (typeof resData?.message === "string" && resData.message.trim()) {
    return resData.message;
  }
  if (typeof resData?.title === "string" && resData.title.trim() && resData.title !== "Validation") {
    return resData.title;
  }
  if (err?.response?.status === 404) {
    return "Dạng câu hỏi này không tồn tại hoặc đã bị xóa khỏi hệ thống.";
  }
  if (err?.response?.status === 409) {
    return "Xung đột dữ liệu (mã Code đã tồn tại hoặc dạng câu hỏi đang được sử dụng).";
  }
  return fallback;
}

function getQuestionTypeIcon(code: string) {
  switch (code?.toUpperCase()) {
    case "VIDEO_CLOZE":
      return <Film className="w-4 h-4 text-purple-600 dark:text-purple-400" />;
    case "AUDIO_DICTATION":
      return <Headphones className="w-4 h-4 text-rose-600 dark:text-rose-400" />;
    case "WORD_TO_MEANING":
      return <BookOpen className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />;
    case "KANJI_TO_READING":
      return <Languages className="w-4 h-4 text-sky-600 dark:text-sky-400" />;
    case "READING_TO_KANJI":
      return <Type className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />;
    case "TYPE_READING":
      return <Keyboard className="w-4 h-4 text-amber-600 dark:text-amber-400" />;
    case "TEXT_CLOZE":
      return <FileText className="w-4 h-4 text-teal-600 dark:text-teal-400" />;
    default:
      return <Sparkles className="w-4 h-4 text-[#5B8267] dark:text-[#88be96]" />;
  }
}

function generateSlugCode(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "D")
    .replace(/[^a-zA-Z0-9\s_]/g, "")
    .trim()
    .replace(/\s+/g, "_")
    .replace(/_+/g, "_")
    .toUpperCase()
    .slice(0, 50);
}

function formatDateTimeVi(value?: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function syncDynamicRegistry(items: SrsQuestionTypeDto[]) {
  const activeMapped: SrsQuestionTypeInfo[] = items
    .filter((item) => item.isActive)
    .map((item) => {
      const fallback = SRS_QUESTION_TYPES.find(
        (f) => f.code.toUpperCase() === item.code.toUpperCase()
      );
      return {
        id: item.id,
        code: item.code,
        name: item.name,
        description: item.description || "",
        iconName: fallback?.iconName || "Sparkles",
        badgeBg: fallback?.badgeBg || "bg-slate-50 dark:bg-slate-900",
        badgeText: fallback?.badgeText || "text-slate-700 dark:text-slate-300",
        badgeBorder: fallback?.badgeBorder || "border-slate-200 dark:border-slate-800",
        expectedDurationSeconds: item.expectedDurationSeconds,
        answerMode: resolveItemAnswerMode(item),
        srsStage: resolveItemSrsStage(item),
      };
    });

  if (activeMapped.length > 0) {
    registerDynamicQuestionTypes(activeMapped);
  }
}

export function QuestionTypeManager() {
  const [items, setItems] = useState<SrsQuestionTypeDto[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Filters & view state
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [debouncedSearch, setDebouncedSearch] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [viewMode, setViewMode] = useState<"table" | "grid">("table");
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Modals & toast
  const [isCreateOpen, setIsCreateOpen] = useState<boolean>(false);
  const [detailItem, setDetailItem] = useState<SrsQuestionTypeDto | null>(null);
  const [editingItem, setEditingItem] = useState<SrsQuestionTypeDto | null>(null);
  const [deletingItem, setDeletingItem] = useState<SrsQuestionTypeDto | null>(null);
  const [toastMessage, setToastMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 4000);
    return () => clearTimeout(t);
  }, [toastMessage]);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchTerm.trim()), 300);
    return () => clearTimeout(t);
  }, [searchTerm]);

  const fetchQuestionTypes = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const list = await srsApi.getQuestionTypesList({
        includeInactive: true,
        searchTerm: debouncedSearch || undefined,
      });
      setItems(list);
      if (!debouncedSearch) {
        syncDynamicRegistry(list);
      }
    } catch (err: any) {
      console.error("[QuestionTypeManager] Lỗi tải danh sách dạng câu hỏi:", err);
      setErrorMessage(
        getQuestionTypeErrorMessage(
          err,
          "Không thể tải danh sách dạng câu hỏi từ máy chủ. Vui lòng thử lại."
        )
      );
      setItems([]);
    } finally {
      setIsLoading(false);
    }
  }, [debouncedSearch]);

  useEffect(() => {
    fetchQuestionTypes();
  }, [fetchQuestionTypes]);

  const counts = useMemo(() => {
    const active = items.filter((i) => i.isActive).length;
    return {
      total: items.length,
      active,
      inactive: items.length - active,
    };
  }, [items]);

  const filteredItems = useMemo(() => {
    if (statusFilter === "active") return items.filter((i) => i.isActive);
    if (statusFilter === "inactive") return items.filter((i) => !i.isActive);
    return items;
  }, [items, statusFilter]);

  const handleCopyId = (id: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(id);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  const handleQuickToggleActive = async (item: SrsQuestionTypeDto) => {
    setTogglingId(item.id);
    try {
      const nextActive = !item.isActive;
      await srsApi.updateQuestionType(item.id, {
        name: item.name,
        description: item.description,
        expectedDurationSeconds: item.expectedDurationSeconds,
        isActive: nextActive,
        answerMode: resolveItemAnswerMode(item),
        srsStage: resolveItemSrsStage(item),
      });
      setToastMessage({
        type: "success",
        text: nextActive
          ? `Đã kích hoạt lại dạng câu hỏi "${item.name}".`
          : `Đã tạm ngưng dạng câu hỏi "${item.name}".`,
      });
      await fetchQuestionTypes();
    } catch (err: any) {
      setToastMessage({
        type: "error",
        text: getQuestionTypeErrorMessage(
          err,
          "Không thể thay đổi trạng thái dạng câu hỏi."
        ),
      });
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      {/* ── 1. Header & Filters Toolbar ── */}
      <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#151f28] shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#5B8267]" />
              <span>Quản lý Dạng câu hỏi SRS</span>
              <span className="text-[11px] px-2.5 py-0.5 rounded-full font-mono font-semibold bg-[#5B8267]/15 text-[#5B8267] dark:text-[#88be96] border border-[#5B8267]/30">
                {counts.total} dạng
              </span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Cấu hình danh mục dạng câu hỏi, thời gian kỳ vọng và trạng thái sử dụng trong Ngân hàng Câu hỏi SRS •{" "}
              <strong className="text-emerald-600 dark:text-emerald-400">{counts.active}</strong> hoạt động,{" "}
              <strong className="text-slate-600 dark:text-slate-300">{counts.inactive}</strong> tạm ngưng
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsCreateOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#5B8267] hover:bg-[#4d6f57] text-white text-xs font-semibold shadow-xs transition-all cursor-pointer h-9"
            >
              <Plus className="w-4 h-4" />
              <span>Tạo dạng câu hỏi</span>
            </button>

            <button
              type="button"
              onClick={fetchQuestionTypes}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131c24] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors disabled:opacity-60 cursor-pointer h-9"
              title="Tải lại dữ liệu"
            >
              <RefreshCw className={cn("w-3.5 h-3.5", isLoading && "animate-spin text-[#5B8267]")} />
              <span className="hidden sm:inline">Làm mới</span>
            </button>

            <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-xl border border-slate-200/70 dark:border-slate-700/70 h-9">
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className={cn(
                  "p-1.5 rounded-lg text-xs transition-colors cursor-pointer",
                  viewMode === "table"
                    ? "bg-white dark:bg-[#151f28] text-slate-900 dark:text-white shadow-xs"
                    : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                )}
                title="Xem dạng Bảng"
              >
                <TableIcon className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={cn(
                  "p-1.5 rounded-lg text-xs transition-colors cursor-pointer",
                  viewMode === "grid"
                    ? "bg-white dark:bg-[#151f28] text-slate-900 dark:text-white shadow-xs"
                    : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                )}
                title="Xem dạng Lưới"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Search & Status Filter */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800/80">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm theo mã Code, tên dạng câu hỏi hoặc mô tả..."
              className="w-full pl-9 pr-8 py-1.5 bg-slate-50 dark:bg-[#0e161e] border border-slate-200 dark:border-slate-700/80 rounded-xl text-xs focus:outline-none focus:border-[#5B8267] text-slate-800 dark:text-slate-100 placeholder:text-slate-400 h-9"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-[#0e161e] border border-slate-200/70 dark:border-slate-800 shrink-0">
            {(
              [
                { id: "all", label: `Tất cả (${counts.total})` },
                { id: "active", label: `Hoạt động (${counts.active})` },
                { id: "inactive", label: `Tạm ngưng (${counts.inactive})` },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setStatusFilter(opt.id)}
                className={cn(
                  "px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer",
                  statusFilter === opt.id
                    ? "bg-white dark:bg-[#151f28] text-slate-900 dark:text-white shadow-2xs"
                    : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── 2. Loading State ── */}
      {isLoading && (
        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#151f28] p-6 space-y-3 animate-pulse">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-12 bg-slate-100 dark:bg-slate-800 rounded-xl" />
          ))}
        </div>
      )}

      {/* ── 3. Error State ── */}
      {!isLoading && errorMessage && (
        <div className="p-6 rounded-2xl border border-rose-200 dark:border-rose-900/50 bg-rose-50/70 dark:bg-rose-950/20 text-rose-800 dark:text-rose-300 space-y-3">
          <div className="flex items-center gap-2 font-bold text-sm">
            <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400" />
            <span>Lỗi tải dữ liệu dạng câu hỏi</span>
          </div>
          <p className="text-xs leading-relaxed">{errorMessage}</p>
          <button
            type="button"
            onClick={fetchQuestionTypes}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Thử lại</span>
          </button>
        </div>
      )}

      {/* ── 4. Empty State ── */}
      {!isLoading && !errorMessage && filteredItems.length === 0 && (
        <div className="p-12 text-center rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-[#151f28] space-y-3">
          <Sparkles className="w-10 h-10 text-slate-400 mx-auto" />
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
            Chưa có dạng câu hỏi nào khớp với bộ lọc
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            {searchTerm || statusFilter !== "all"
              ? "Thử thay đổi từ khóa tìm kiếm hoặc đặt lại bộ lọc trạng thái."
              : "Tạo dạng câu hỏi đầu tiên để cấu hình định dạng ôn tập cho Ngân hàng Câu hỏi SRS."}
          </p>
          <div className="flex items-center justify-center gap-2 pt-1">
            {(searchTerm || statusFilter !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm("");
                  setStatusFilter("all");
                }}
                className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                Xóa bộ lọc
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsCreateOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#5B8267] hover:bg-[#4d6f57] text-white text-xs font-semibold shadow-xs cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tạo dạng câu hỏi mới</span>
            </button>
          </div>
        </div>
      )}

      {/* ── 5. Table View ── */}
      {!isLoading && !errorMessage && filteredItems.length > 0 && viewMode === "table" && (
        <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#151f28] overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-[#0e161e] border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="py-3 px-4 min-w-[220px]">Dạng câu hỏi</th>
                  <th className="py-3 px-4 min-w-[180px]">Kiểu &amp; Tầng SRS</th>
                  <th className="py-3 px-4 min-w-[200px]">Mô tả</th>
                  <th className="py-3 px-4 w-28 text-center">Thời gian</th>
                  <th className="py-3 px-4 w-24 text-center">Câu hỏi</th>
                  <th className="py-3 px-4 w-28 text-center">Trạng thái</th>
                  <th className="py-3 px-4 w-36 text-right pr-4">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {filteredItems.map((item) => {
                  const qCount = item.questionCount ?? 0;
                  const isToggling = togglingId === item.id;
                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-[#1c2630]/60 transition-colors"
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700/70 flex items-center justify-center shrink-0">
                            {getQuestionTypeIcon(item.code)}
                          </div>
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => setDetailItem(item)}
                              className="font-bold text-slate-900 dark:text-white hover:text-[#5B8267] dark:hover:text-[#88be96] transition-colors text-left cursor-pointer block truncate"
                            >
                              {item.name}
                            </button>
                            <span className="inline-block mt-0.5 font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/70 dark:border-slate-700">
                              {item.code}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex flex-col items-start gap-1.5">
                          {renderAnswerModeBadge(resolveItemAnswerMode(item))}
                          {renderSrsStageBadge(resolveItemSrsStage(item))}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <p className="text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                          {item.description || (
                            <span className="italic text-slate-400">Chưa có mô tả</span>
                          )}
                        </p>
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700">
                          <Clock className="w-3 h-3 text-[#5B8267]" />
                          {item.expectedDurationSeconds}s
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 font-mono text-[11px] font-semibold px-2 py-0.5 rounded-md border",
                            qCount > 0
                              ? "bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border-blue-500/25"
                              : "bg-slate-50 dark:bg-slate-900 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-800"
                          )}
                        >
                          <HelpCircle className="w-3 h-3" />
                          {qCount}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        {item.isActive ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Hoạt động</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-300 dark:border-slate-700">
                            <XCircle className="w-3 h-3" />
                            <span>Tạm ngưng</span>
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right pr-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDetailItem(item)}
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white transition-colors cursor-pointer"
                            title="Xem chi tiết"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleQuickToggleActive(item)}
                            disabled={isToggling}
                            className={cn(
                              "p-1.5 rounded-lg border transition-colors cursor-pointer disabled:opacity-50",
                              item.isActive
                                ? "border-slate-200 dark:border-slate-700 text-emerald-600 hover:bg-amber-50 hover:text-amber-600 hover:border-amber-300 dark:hover:bg-amber-950/40 dark:hover:text-amber-400"
                                : "border-slate-200 dark:border-slate-700 text-slate-400 hover:bg-emerald-50 hover:text-emerald-600 hover:border-emerald-300 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-400"
                            )}
                            title={item.isActive ? "Tạm ngưng dạng câu hỏi" : "Kích hoạt lại dạng câu hỏi"}
                          >
                            {isToggling ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Power className="w-3.5 h-3.5" />
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => setEditingItem(item)}
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-amber-50 hover:border-amber-300 text-slate-500 hover:text-amber-600 dark:hover:bg-amber-950/40 dark:hover:text-amber-400 transition-colors cursor-pointer"
                            title="Chỉnh sửa dạng câu hỏi"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => setDeletingItem(item)}
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-rose-50 hover:border-rose-300 text-slate-500 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 transition-colors cursor-pointer"
                            title={
                              qCount > 0
                                ? `Đang được ${qCount} câu hỏi tham chiếu (bấm để xem chi tiết)`
                                : "Xóa dạng câu hỏi"
                            }
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── 6. Grid View ── */}
      {!isLoading && !errorMessage && filteredItems.length > 0 && viewMode === "grid" && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredItems.map((item) => {
            const qCount = item.questionCount ?? 0;
            const isCopied = copiedId === item.id;
            return (
              <div
                key={item.id}
                className="group rounded-2xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#151f28] p-5 shadow-xs hover:shadow-md hover:border-[#5B8267]/60 transition-all flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700 flex items-center justify-center shrink-0">
                        {getQuestionTypeIcon(item.code)}
                      </div>
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => setDetailItem(item)}
                          className="font-bold text-sm text-slate-900 dark:text-white group-hover:text-[#5B8267] dark:group-hover:text-[#88be96] transition-colors truncate block text-left cursor-pointer"
                        >
                          {item.name}
                        </button>
                        <span className="inline-block mt-0.5 font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                          {item.code}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => setEditingItem(item)}
                        className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-amber-50 hover:border-amber-300 text-slate-500 hover:text-amber-600 dark:hover:bg-amber-950/40 dark:hover:text-amber-400 transition-colors cursor-pointer"
                        title="Chỉnh sửa"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingItem(item)}
                        className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-rose-50 hover:border-rose-300 text-slate-500 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 transition-colors cursor-pointer"
                        title="Xóa"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {renderAnswerModeBadge(resolveItemAnswerMode(item))}
                    {renderSrsStageBadge(resolveItemSrsStage(item))}
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                      <Clock className="w-2.5 h-2.5 text-[#5B8267]" />
                      {item.expectedDurationSeconds}s
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-500/25">
                      <HelpCircle className="w-2.5 h-2.5" />
                      {qCount} câu hỏi
                    </span>
                    {item.isActive ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                        <CheckCircle2 className="w-2.5 h-2.5" />
                        <span>Hoạt động</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-300 dark:border-slate-700">
                        <XCircle className="w-2.5 h-2.5" />
                        <span>Tạm ngưng</span>
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 min-h-[32px]">
                    {item.description || "Không có mô tả chi tiết."}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
                  <button
                    type="button"
                    onClick={() => handleCopyId(item.id)}
                    className="inline-flex items-center gap-1 font-mono hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer"
                    title="Sao chép mã UUID"
                  >
                    {isCopied ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-500" />
                        <span className="text-emerald-600 font-semibold">Đã chép</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>{item.id.slice(0, 8)}...</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setDetailItem(item)}
                    className="text-xs font-semibold text-[#5B8267] hover:underline cursor-pointer"
                  >
                    Chi tiết
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── 7. Floating Toast ── */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-[70] animate-in fade-in slide-in-from-bottom-2 duration-200">
          <div
            className={cn(
              "px-4 py-3 rounded-xl border shadow-lg flex items-center gap-2.5 text-xs font-semibold backdrop-blur-md",
              toastMessage.type === "success"
                ? "bg-emerald-50/95 text-emerald-800 border-emerald-200 dark:bg-emerald-950/90 dark:text-emerald-200 dark:border-emerald-800"
                : "bg-rose-50/95 text-rose-800 border-rose-200 dark:bg-rose-950/90 dark:text-rose-200 dark:border-rose-800"
            )}
          >
            {toastMessage.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
            )}
            <span>{toastMessage.text}</span>
          </div>
        </div>
      )}

      {/* ── 8. Modals ── */}
      {isCreateOpen && (
        <CreateQuestionTypeModal
          onClose={() => setIsCreateOpen(false)}
          onSuccess={(msg) => {
            setIsCreateOpen(false);
            setToastMessage({ type: "success", text: msg });
            fetchQuestionTypes();
          }}
        />
      )}

      {detailItem && (
        <QuestionTypeDetailModal
          item={detailItem}
          onClose={() => setDetailItem(null)}
          onEdit={(qt) => {
            setDetailItem(null);
            setEditingItem(qt);
          }}
          onDelete={(qt) => {
            setDetailItem(null);
            setDeletingItem(qt);
          }}
        />
      )}

      {editingItem && (
        <EditQuestionTypeModal
          item={editingItem}
          onClose={() => setEditingItem(null)}
          onSuccess={(msg) => {
            setEditingItem(null);
            setToastMessage({ type: "success", text: msg });
            fetchQuestionTypes();
          }}
        />
      )}

      {deletingItem && (
        <DeleteQuestionTypeModal
          item={deletingItem}
          onClose={() => setDeletingItem(null)}
          onSuccess={(msg) => {
            setDeletingItem(null);
            setToastMessage({ type: "success", text: msg });
            fetchQuestionTypes();
          }}
        />
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Modal: Create Question Type (POST /api/srs/question-types)
// ─────────────────────────────────────────────────────────────────────────────

function CreateQuestionTypeModal({
  onClose,
  onSuccess,
}: {
  onClose: () => void;
  onSuccess: (msg: string) => void;
}) {
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [expectedDurationSeconds, setExpectedDurationSeconds] = useState<number>(15);
  const [answerMode, setAnswerMode] = useState<QuestionAnswerMode>("MultipleChoice");
  const [srsStage, setSrsStage] = useState<QuestionSrsStage>("Recognition");
  const [isActive, setIsActive] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const normalizedCode = code.trim().toUpperCase();

    if (!trimmedName) {
      setErrorText("Vui lòng nhập tên dạng câu hỏi.");
      return;
    }
    if (!normalizedCode) {
      setErrorText("Vui lòng nhập mã định danh (Code).");
      return;
    }
    if (!/^[A-Z0-9_]+$/.test(normalizedCode)) {
      setErrorText("Mã Code chỉ được gồm chữ in hoa không dấu, chữ số và dấu gạch dưới (_).");
      return;
    }
    if (!Number.isInteger(expectedDurationSeconds) || expectedDurationSeconds < 1 || expectedDurationSeconds > 600) {
      setErrorText("Thời gian kỳ vọng phải là số nguyên từ 1 đến 600 giây.");
      return;
    }

    setIsSubmitting(true);
    setErrorText(null);
    try {
      const payload: CreateQuestionTypePayload = {
        code: normalizedCode,
        name: trimmedName,
        description: description.trim() || null,
        expectedDurationSeconds,
        isActive,
        answerMode,
        srsStage,
      };
      await srsApi.createQuestionType(payload);
      onSuccess(`Đã tạo dạng câu hỏi "${trimmedName}" (${normalizedCode}) thành công!`);
    } catch (err: any) {
      setErrorText(
        getQuestionTypeErrorMessage(
          err,
          "Tạo dạng câu hỏi thất bại. Vui lòng thử lại."
        )
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#151f28] shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-[#111922]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#5B8267]/15 text-[#5B8267] flex items-center justify-center">
              <Plus className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Tạo dạng câu hỏi mới
              </h3>
              <p className="text-[11px] text-slate-400">
                Định nghĩa dạng câu hỏi và thời gian trả lời kỳ vọng cho SRS Quiz
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto text-xs">
          {errorText && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-300 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorText}</span>
            </div>
          )}

          {/* Name */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-700 dark:text-slate-300 block">
              Tên dạng câu hỏi (Name) <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              maxLength={100}
              placeholder="VD: Từ vựng sang Ý nghĩa, Nghe audio gõ chính tả..."
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#5B8267] focus:ring-1 focus:ring-[#5B8267]"
            />
          </div>

          {/* Code */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="font-semibold text-slate-700 dark:text-slate-300">
                Mã định danh (Code) <span className="text-rose-500">*</span>
              </label>
              <button
                type="button"
                onClick={() => setCode(generateSlugCode(name))}
                disabled={!name.trim()}
                className="text-[11px] text-[#5B8267] hover:underline inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
              >
                <Sparkles className="w-3 h-3" />
                <span>Tạo mã tự động</span>
              </button>
            </div>
            <input
              type="text"
              required
              maxLength={50}
              placeholder="VD: WORD_TO_MEANING, CONTEXT_FILL..."
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, ""))}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e161e] font-mono text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#5B8267] focus:ring-1 focus:ring-[#5B8267]"
            />
            <p className="text-[10px] text-slate-400">
              Mã duy nhất viết hoa (A-Z, 0-9, _), cố định sau khi tạo để đồng bộ hệ thống Quiz &amp; Thống kê.
            </p>
          </div>

          {/* Answer Mode */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-700 dark:text-slate-300 block">
              Kiểu trả lời (Answer Mode) <span className="text-rose-500">*</span>
            </label>
            <div className="grid grid-cols-2 gap-2">
              {ANSWER_MODES.map((mode) => {
                const meta = QUESTION_ANSWER_MODE_META[mode];
                const isSelected = answerMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setAnswerMode(mode)}
                    className={cn(
                      "p-2.5 rounded-xl border text-left transition-all cursor-pointer space-y-1",
                      isSelected
                        ? "border-[#5B8267] bg-[#5B8267]/10 ring-1 ring-[#5B8267]/30"
                        : "border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e161e] hover:border-slate-300 dark:hover:border-slate-600"
                    )}
                  >
                    <div className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-white">
                      {mode === "Typing" ? (
                        <Keyboard className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                      ) : (
                        <ListChecks className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                      )}
                      <span>{meta.shortLabel}</span>
                    </div>
                    <p className="text-[10.5px] text-slate-500 dark:text-slate-400 leading-snug">
                      {meta.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* SRS Stage */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-700 dark:text-slate-300 block">
              Tầng ôn tập SRS (SRS Stage) <span className="text-rose-500">*</span>
            </label>
            <div className="grid grid-cols-3 gap-2">
              {SRS_STAGES.map((stage) => {
                const meta = QUESTION_SRS_STAGE_META[stage];
                const isSelected = srsStage === stage;
                return (
                  <button
                    key={stage}
                    type="button"
                    onClick={() => setSrsStage(stage)}
                    className={cn(
                      "px-3 py-2.5 rounded-xl border text-center transition-all cursor-pointer flex items-center justify-center gap-1.5",
                      isSelected
                        ? "border-[#5B8267] bg-[#5B8267]/10 ring-1 ring-[#5B8267]/30 text-[#3c5f47] dark:text-[#88be96]"
                        : "border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e161e] hover:border-slate-300 dark:hover:border-slate-600 text-slate-700 dark:text-slate-200"
                    )}
                  >
                    <Layers className="w-3.5 h-3.5 shrink-0" />
                    <span className="font-bold text-[11px]">{meta.label}</span>
                  </button>
                );
              })}
            </div>
            <p className="text-[10px] text-slate-400">
              {QUESTION_SRS_STAGE_META[srsStage].description}
            </p>
          </div>

          {/* Expected Duration Seconds */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-700 dark:text-slate-300 block">
              Thời gian trả lời kỳ vọng (giây) <span className="text-rose-500">*</span>
            </label>
            <div className="flex items-center gap-2 flex-wrap">
              <input
                type="number"
                min={1}
                max={600}
                required
                value={expectedDurationSeconds}
                onChange={(e) => setExpectedDurationSeconds(parseInt(e.target.value, 10) || 1)}
                className="w-28 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e161e] font-mono font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267] focus:ring-1 focus:ring-[#5B8267]"
              />
              <div className="flex items-center gap-1.5 flex-wrap">
                {DURATION_PRESETS.map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => setExpectedDurationSeconds(sec)}
                    className={cn(
                      "px-2.5 py-1.5 rounded-lg font-mono text-[11px] font-semibold border transition-colors cursor-pointer",
                      expectedDurationSeconds === sec
                        ? "bg-[#5B8267] text-white border-[#5B8267]"
                        : "bg-slate-50 dark:bg-[#0e161e] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-[#5B8267]/50"
                    )}
                  >
                    {sec}s
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="font-semibold text-slate-700 dark:text-slate-300">
                Mô tả chi tiết (Description)
              </label>
              <span className="text-[10px] font-mono text-slate-400">
                {description.length}/500
              </span>
            </div>
            <textarea
              rows={3}
              maxLength={500}
              placeholder="Mô tả cách hiển thị, yêu cầu làm bài hoặc mục tiêu đánh giá của dạng câu hỏi này..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#5B8267] focus:ring-1 focus:ring-[#5B8267] resize-none"
            />
          </div>

          {/* Active Switch */}
          <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-[#0e161e]">
            <div>
              <span className="font-semibold text-slate-800 dark:text-slate-200 block">
                Kích hoạt ngay (isActive)
              </span>
              <span className="text-[11px] text-slate-400">
                Cho phép chọn dạng câu hỏi này khi tạo câu hỏi SRS mới.
              </span>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-10 h-5.5 bg-slate-300 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4.5 after:w-4.5 after:transition-all dark:border-slate-600 peer-checked:bg-[#5B8267]" />
            </label>
          </div>

          {/* Footer */}
          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold text-slate-700 dark:text-slate-300 transition-colors disabled:opacity-50 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !name.trim() || !code.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5B8267] hover:bg-[#4d6f57] text-white font-semibold shadow-xs transition-colors disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Đang tạo...</span>
                </>
              ) : (
                <>
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tạo dạng câu hỏi</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Modal: Edit Question Type (PUT /api/srs/question-types/{id})
// ─────────────────────────────────────────────────────────────────────────────

function EditQuestionTypeModal({
  item,
  onClose,
  onSuccess,
}: {
  item: SrsQuestionTypeDto;
  onClose: () => void;
  onSuccess: (msg: string) => void;
}) {
  const [name, setName] = useState(item.name || "");
  const [description, setDescription] = useState(item.description || "");
  const [expectedDurationSeconds, setExpectedDurationSeconds] = useState<number>(
    item.expectedDurationSeconds || 15
  );
  const [answerMode, setAnswerMode] = useState<QuestionAnswerMode>(
    resolveItemAnswerMode(item)
  );
  const [srsStage, setSrsStage] = useState<QuestionSrsStage>(
    resolveItemSrsStage(item)
  );
  const [isActive, setIsActive] = useState<boolean>(item.isActive);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const isAnswerModeLocked = (item.questionCount ?? 0) > 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setErrorText("Vui lòng nhập tên dạng câu hỏi.");
      return;
    }
    if (!Number.isInteger(expectedDurationSeconds) || expectedDurationSeconds < 1 || expectedDurationSeconds > 600) {
      setErrorText("Thời gian kỳ vọng phải là số nguyên từ 1 đến 600 giây.");
      return;
    }

    setIsSubmitting(true);
    setErrorText(null);
    try {
      const payload: UpdateQuestionTypePayload = {
        name: trimmedName,
        description: description.trim() || null,
        expectedDurationSeconds,
        isActive,
        answerMode,
        srsStage,
      };
      await srsApi.updateQuestionType(item.id, payload);
      onSuccess(`Đã cập nhật dạng câu hỏi "${trimmedName}" thành công!`);
    } catch (err: any) {
      setErrorText(
        getQuestionTypeErrorMessage(
          err,
          "Cập nhật dạng câu hỏi thất bại. Vui lòng thử lại."
        )
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#151f28] shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-[#111922]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Pencil className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Chỉnh sửa dạng câu hỏi
              </h3>
              <p className="text-[11px] text-slate-400">
                Cập nhật thông tin hiển thị, thời gian chuẩn và trạng thái hoạt động
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto text-xs">
          {errorText && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-300 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorText}</span>
            </div>
          )}

          {/* Read-only Code */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-700 dark:text-slate-300 block">
              Mã định danh (Code - Cố định)
            </label>
            <div className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-[#0e161e] font-mono text-slate-600 dark:text-slate-400 flex items-center justify-between">
              <span>{item.code}</span>
              <span className="text-[10px] uppercase font-semibold text-slate-400 bg-slate-200 dark:bg-slate-800 px-1.5 py-0.5 rounded">
                Read-only
              </span>
            </div>
            <p className="text-[10px] text-slate-400">
              Mã Code là khóa định danh cố định để bảo toàn lịch sử Quiz và chẩn đoán năng lực.
            </p>
          </div>

          {/* Name */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-700 dark:text-slate-300 block">
              Tên dạng câu hỏi (Name) <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267] focus:ring-1 focus:ring-[#5B8267]"
            />
          </div>

          {/* Answer Mode */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label className="font-semibold text-slate-700 dark:text-slate-300">
                Kiểu trả lời (Answer Mode) <span className="text-rose-500">*</span>
              </label>
              {isAnswerModeLocked && (
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-600 dark:text-amber-400">
                  <Lock className="w-3 h-3" />
                  Đã khóa ({item.questionCount} câu hỏi đang dùng)
                </span>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2">
              {ANSWER_MODES.map((mode) => {
                const meta = QUESTION_ANSWER_MODE_META[mode];
                const isSelected = answerMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    disabled={isAnswerModeLocked}
                    onClick={() => setAnswerMode(mode)}
                    className={cn(
                      "p-2.5 rounded-xl border text-left transition-all space-y-1",
                      isAnswerModeLocked
                        ? "opacity-65 cursor-not-allowed"
                        : "cursor-pointer",
                      isSelected
                        ? "border-[#5B8267] bg-[#5B8267]/10 ring-1 ring-[#5B8267]/30"
                        : "border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e161e]"
                    )}
                  >
                    <div className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-white">
                      {mode === "Typing" ? (
                        <Keyboard className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                      ) : (
                        <ListChecks className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                      )}
                      <span>{meta.shortLabel}</span>
                    </div>
                    <p className="text-[10.5px] text-slate-500 dark:text-slate-400 leading-snug">
                      {meta.description}
                    </p>
                  </button>
                );
              })}
            </div>
            {isAnswerModeLocked && (
              <p className="text-[10px] text-amber-600/90 dark:text-amber-400/90">
                Không thể đổi kiểu trả lời khi dạng câu hỏi đã có câu hỏi gắn kèm để tránh lệch định dạng đáp án.
              </p>
            )}
          </div>

          {/* SRS Stage */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-700 dark:text-slate-300 block">
              Tầng ôn tập SRS (SRS Stage) <span className="text-rose-500">*</span>
            </label>
            <div className="grid grid-cols-3 gap-2">
              {SRS_STAGES.map((stage) => {
                const meta = QUESTION_SRS_STAGE_META[stage];
                const isSelected = srsStage === stage;
                return (
                  <button
                    key={stage}
                    type="button"
                    onClick={() => setSrsStage(stage)}
                    className={cn(
                      "px-3 py-2.5 rounded-xl border text-center transition-all cursor-pointer flex items-center justify-center gap-1.5",
                      isSelected
                        ? "border-[#5B8267] bg-[#5B8267]/10 ring-1 ring-[#5B8267]/30 text-[#3c5f47] dark:text-[#88be96]"
                        : "border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e161e] hover:border-slate-300 dark:hover:border-slate-600 text-slate-700 dark:text-slate-200"
                    )}
                  >
                    <Layers className="w-3.5 h-3.5 shrink-0" />
                    <span className="font-bold text-[11px]">{meta.label}</span>
                  </button>
                );
              })}
            </div>
            <p className="text-[10px] text-slate-400">
              {QUESTION_SRS_STAGE_META[srsStage].description}
            </p>
          </div>

          {/* Expected Duration */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-700 dark:text-slate-300 block">
              Thời gian trả lời kỳ vọng (giây) <span className="text-rose-500">*</span>
            </label>
            <div className="flex items-center gap-2 flex-wrap">
              <input
                type="number"
                min={1}
                max={600}
                required
                value={expectedDurationSeconds}
                onChange={(e) => setExpectedDurationSeconds(parseInt(e.target.value, 10) || 1)}
                className="w-28 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e161e] font-mono font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267] focus:ring-1 focus:ring-[#5B8267]"
              />
              <div className="flex items-center gap-1.5 flex-wrap">
                {DURATION_PRESETS.map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => setExpectedDurationSeconds(sec)}
                    className={cn(
                      "px-2.5 py-1.5 rounded-lg font-mono text-[11px] font-semibold border transition-colors cursor-pointer",
                      expectedDurationSeconds === sec
                        ? "bg-[#5B8267] text-white border-[#5B8267]"
                        : "bg-slate-50 dark:bg-[#0e161e] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-[#5B8267]/50"
                    )}
                  >
                    {sec}s
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="font-semibold text-slate-700 dark:text-slate-300">
                Mô tả chi tiết (Description)
              </label>
              <span className="text-[10px] font-mono text-slate-400">
                {description.length}/500
              </span>
            </div>
            <textarea
              rows={3}
              maxLength={500}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267] focus:ring-1 focus:ring-[#5B8267] resize-none"
            />
          </div>

          {/* Active Switch */}
          <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-[#0e161e]">
            <div>
              <span className="font-semibold text-slate-800 dark:text-slate-200 block">
                Trạng thái hoạt động (isActive)
              </span>
              <span className="text-[11px] text-slate-400">
                Khi tắt, dạng câu hỏi sẽ ẩn khỏi danh sách tạo câu hỏi mới nhưng vẫn giữ dữ liệu cũ.
              </span>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-10 h-5.5 bg-slate-300 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4.5 after:w-4.5 after:transition-all dark:border-slate-600 peer-checked:bg-[#5B8267]" />
            </label>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold text-slate-700 dark:text-slate-300 transition-colors disabled:opacity-50 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !name.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5B8267] hover:bg-[#4d6f57] text-white font-semibold shadow-xs transition-colors disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Đang lưu...</span>
                </>
              ) : (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Lưu thay đổi</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Modal: Detail Question Type (GET /api/srs/question-types/{id})
// ─────────────────────────────────────────────────────────────────────────────

function QuestionTypeDetailModal({
  item,
  onClose,
  onEdit,
  onDelete,
}: {
  item: SrsQuestionTypeDto;
  onClose: () => void;
  onEdit: (qt: SrsQuestionTypeDto) => void;
  onDelete: (qt: SrsQuestionTypeDto) => void;
}) {
  const [detail, setDetail] = useState<SrsQuestionTypeDto>(item);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [copied, setCopied] = useState<boolean>(false);

  useEffect(() => {
    let mounted = true;
    srsApi
      .getQuestionTypeById(item.id)
      .then((fresh) => {
        if (mounted && fresh) setDetail(fresh);
      })
      .catch(() => {
        // Giữ dữ liệu ban đầu nếu tải lại lỗi
      })
      .finally(() => {
        if (mounted) setIsLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [item.id]);

  const handleCopy = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(detail.id);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#151f28] shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-[#111922]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#5B8267]/15 text-[#5B8267] flex items-center justify-center">
              {getQuestionTypeIcon(detail.code)}
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Chi tiết Dạng câu hỏi
              </h3>
              <p className="text-[11px] font-mono text-slate-400">{detail.code}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto text-xs">
          <div className="p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-[#0e161e] space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="text-base font-bold text-slate-900 dark:text-white">
                {detail.name}
              </div>
              {detail.isActive ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 shrink-0">
                  <CheckCircle2 className="w-3 h-3" />
                  Hoạt động
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-300 dark:border-slate-700 shrink-0">
                  <XCircle className="w-3 h-3" />
                  Tạm ngưng
                </span>
              )}
            </div>
            <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
              {detail.description || "Không có mô tả chi tiết."}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#131c24] space-y-1.5">
              <span className="text-[11px] text-slate-400 block">Kiểu trả lời</span>
              <div>{renderAnswerModeBadge(resolveItemAnswerMode(detail))}</div>
            </div>
            <div className="p-3 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#131c24] space-y-1.5">
              <span className="text-[11px] text-slate-400 block">Tầng ôn tập SRS</span>
              <div>{renderSrsStageBadge(resolveItemSrsStage(detail))}</div>
            </div>
            <div className="p-3 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#131c24] space-y-1">
              <span className="text-[11px] text-slate-400 block">Thời gian kỳ vọng</span>
              <span className="font-mono text-sm font-bold text-[#5B8267] dark:text-[#88be96] inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                {detail.expectedDurationSeconds} giây
              </span>
            </div>
            <div className="p-3 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#131c24] space-y-1">
              <span className="text-[11px] text-slate-400 block">Số câu hỏi đang gắn</span>
              <span className="font-mono text-sm font-bold text-blue-600 dark:text-blue-400 inline-flex items-center gap-1.5">
                <HelpCircle className="w-3.5 h-3.5" />
                {isLoading ? "..." : detail.questionCount ?? 0} câu hỏi
              </span>
            </div>
          </div>

          <div className="p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0e161e] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-400">Mã UUID:</span>
              <button
                type="button"
                onClick={handleCopy}
                className="font-mono text-[11px] text-slate-700 dark:text-slate-300 hover:text-[#5B8267] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <span>{detail.id}</span>
                {copied ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
              </button>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-400">Ngày tạo:</span>
              <span className="font-mono text-[11px] text-slate-600 dark:text-slate-300">
                {formatDateTimeVi(detail.createdAt)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-400">Cập nhật lần cuối:</span>
              <span className="font-mono text-[11px] text-slate-600 dark:text-slate-300">
                {formatDateTimeVi(detail.updatedAt)}
              </span>
            </div>
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-[#111922] flex items-center justify-between">
          <button
            type="button"
            onClick={() => onDelete(detail)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-rose-200 dark:border-rose-900/50 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 dark:text-rose-400 text-xs font-semibold transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Xóa</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer"
            >
              Đóng
            </button>
            <button
              type="button"
              onClick={() => onEdit(detail)}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-[#5B8267] hover:bg-[#4d6f57] text-white text-xs font-semibold shadow-xs cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>Chỉnh sửa</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Modal: Delete Question Type (DELETE /api/srs/question-types/{id})
// ─────────────────────────────────────────────────────────────────────────────

function DeleteQuestionTypeModal({
  item,
  onClose,
  onSuccess,
}: {
  item: SrsQuestionTypeDto;
  onClose: () => void;
  onSuccess: (msg: string) => void;
}) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [isDeactivating, setIsDeactivating] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const qCount = item.questionCount ?? 0;

  const handleDelete = async () => {
    setIsDeleting(true);
    setErrorText(null);
    try {
      await srsApi.deleteQuestionType(item.id);
      onSuccess(`Đã xóa dạng câu hỏi "${item.name}" (${item.code}) thành công!`);
    } catch (err: any) {
      setErrorText(
        getQuestionTypeErrorMessage(
          err,
          "Không thể xóa dạng câu hỏi này. Nếu đang có câu hỏi tham chiếu, hãy chuyển sang trạng thái Tạm ngưng."
        )
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDeactivateInstead = async () => {
    setIsDeactivating(true);
    setErrorText(null);
    try {
      await srsApi.updateQuestionType(item.id, {
        name: item.name,
        description: item.description,
        expectedDurationSeconds: item.expectedDurationSeconds,
        isActive: false,
        answerMode: resolveItemAnswerMode(item),
        srsStage: resolveItemSrsStage(item),
      });
      onSuccess(`Đã chuyển dạng câu hỏi "${item.name}" sang trạng thái Tạm ngưng.`);
    } catch (err: any) {
      setErrorText(
        getQuestionTypeErrorMessage(err, "Không thể tạm ngưng dạng câu hỏi này.")
      );
    } finally {
      setIsDeactivating(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-rose-200 dark:border-rose-900/50 bg-white dark:bg-[#151f28] shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-rose-100 dark:border-rose-950/60 flex items-center justify-between bg-rose-50/50 dark:bg-rose-950/20">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
              <Trash2 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Xóa dạng câu hỏi
              </h3>
              <p className="text-[11px] text-rose-600/80 dark:text-rose-400/80 font-medium">
                Hành động này không thể hoàn tác
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting || isDeactivating}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs">
          {errorText && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-300 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorText}</span>
            </div>
          )}

          {qCount > 0 ? (
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70 text-amber-800 dark:text-amber-300 flex items-start gap-2 leading-relaxed">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Dạng câu hỏi này đang được <strong>{qCount}</strong> câu hỏi trong Ngân hàng Câu hỏi SRS tham chiếu nên không thể xóa cứng. Bạn có thể chuyển sang trạng thái <strong>Tạm ngưng</strong> để ẩn khỏi danh sách tạo mới.
              </span>
            </div>
          ) : (
            <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
              Bạn có chắc chắn muốn xóa vĩnh viễn dạng câu hỏi này khỏi hệ thống không?
            </p>
          )}

          <div className="p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0e161e] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-400">Tên dạng câu hỏi:</span>
              <strong className="text-slate-900 dark:text-white">{item.name}</strong>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-400">Mã Code:</span>
              <span className="font-mono text-slate-700 dark:text-slate-300">{item.code}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-400">Câu hỏi tham chiếu:</span>
              <span className="font-mono font-semibold text-slate-700 dark:text-slate-200">
                {qCount} câu hỏi
              </span>
            </div>
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-[#111922] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting || isDeactivating}
            className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 transition-colors disabled:opacity-50 cursor-pointer"
          >
            Hủy
          </button>

          {qCount > 0 && item.isActive ? (
            <button
              type="button"
              onClick={handleDeactivateInstead}
              disabled={isDeactivating}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold shadow-xs transition-colors disabled:opacity-50 cursor-pointer"
            >
              {isDeactivating ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Đang cập nhật...</span>
                </>
              ) : (
                <>
                  <Power className="w-3.5 h-3.5" />
                  <span>Tạm ngưng thay vì xóa</span>
                </>
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleDelete}
              disabled={isDeleting || qCount > 0}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shadow-xs transition-colors disabled:opacity-50 cursor-pointer"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Đang xóa...</span>
                </>
              ) : (
                <>
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Xác nhận xóa</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
