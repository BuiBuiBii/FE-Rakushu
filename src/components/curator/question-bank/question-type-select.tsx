"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import {
  Film,
  Headphones,
  BookOpen,
  Languages,
  Type,
  Keyboard,
  FileText,
  ChevronDown,
  Check,
  Loader2,
  AlertCircle,
} from "lucide-react";
import {
  SrsQuestionTypeInfo,
  SRS_QUESTION_TYPES,
  QUESTION_ANSWER_MODE_META,
  QUESTION_SRS_STAGE_META,
  inferDefaultAnswerMode,
  inferDefaultSrsStage,
  isTypingQuestionType,
  registerDynamicQuestionTypes,
} from "@/types/question-bank";
import { srsApi } from "@/api/srs.api";
import { cn } from "@/lib/utils";

interface QuestionTypeSelectProps {
  value: string;
  onChange: (typeId: string, typeInfo?: SrsQuestionTypeInfo) => void;
  disabled?: boolean;
}

export function QuestionTypeSelect({
  value,
  onChange,
  disabled = false,
}: QuestionTypeSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [types, setTypes] = useState<SrsQuestionTypeInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  // Fetch active question types dynamically from API
  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setLoadError(null);

    srsApi
      .getQuestionTypesList({ includeInactive: false })
      .then((apiTypes) => {
        if (!isMounted) return;
        const rawList = Array.isArray(apiTypes) ? apiTypes : [];
        const activeTypes = rawList.filter((t) => t.isActive !== false);
        const merged: SrsQuestionTypeInfo[] = activeTypes.map((item) => {
          const fallback = SRS_QUESTION_TYPES.find(
            (f) => f.code.toUpperCase() === item.code.toUpperCase()
          );
          return {
            id: item.id || fallback?.id || item.code,
            code: item.code,
            name: item.name || fallback?.name || item.code,
            description: item.description || fallback?.description || "",
            iconName: fallback?.iconName || "BookOpen",
            badgeBg: fallback?.badgeBg || "bg-slate-50 dark:bg-slate-900",
            badgeText: fallback?.badgeText || "text-slate-700 dark:text-slate-300",
            badgeBorder: fallback?.badgeBorder || "border-slate-200 dark:border-slate-800",
            expectedDurationSeconds:
              item.expectedDurationSeconds ?? fallback?.expectedDurationSeconds,
            answerMode:
              item.answerMode ??
              fallback?.answerMode ??
              inferDefaultAnswerMode(item.code),
            srsStage:
              item.srsStage ??
              fallback?.srsStage ??
              inferDefaultSrsStage(item.code),
          };
        });

        setTypes(merged);

        if (merged.length === 0) {
          onChangeRef.current("", undefined);
          return;
        }

        registerDynamicQuestionTypes(merged);

        const exactMatch = merged.find(
          (t) => t.id.toLowerCase() === value?.toLowerCase()
        );
        if (exactMatch) {
          onChangeRef.current(exactMatch.id, exactMatch);
        } else {
          const fallbackMatch = SRS_QUESTION_TYPES.find(
            (f) => f.id.toLowerCase() === value?.toLowerCase()
          );
          const resolved =
            (fallbackMatch &&
              merged.find(
                (t) => t.code.toUpperCase() === fallbackMatch.code.toUpperCase()
              )) ||
            merged[0];
          if (resolved) {
            onChangeRef.current(resolved.id, resolved);
          }
        }
      })
      .catch((err) => {
        if (!isMounted) return;
        console.warn("Không thể tải danh sách question-types từ API:", err);
        setTypes([]);
        setLoadError("Không thể tải danh sách dạng câu hỏi từ máy chủ. Vui lòng thử tải lại trang.");
        onChangeRef.current("", undefined);
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const selectedType =
    types.find(
      (t) =>
        t.id.toLowerCase() === value?.toLowerCase() ||
        t.code.toUpperCase() === value?.toUpperCase()
    ) ||
    types[0] ||
    null;

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const getIcon = (code: string) => {
    switch (code) {
      case "VIDEO_CLOZE":
        return <Film className="w-4 h-4 text-purple-600 dark:text-purple-400" />;
      case "AUDIO_DICTATION":
        return <Headphones className="w-4 h-4 text-teal-600 dark:text-teal-400" />;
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
        return <BookOpen className="w-4 h-4 text-slate-500" />;
    }
  };

  if (loading) {
    return (
      <div className="w-full px-4 py-3.5 rounded-2xl bg-slate-50 dark:bg-[#151f28] border border-slate-200 dark:border-slate-700/80 flex items-center gap-2.5 text-xs text-slate-500 dark:text-slate-400">
        <Loader2 className="w-4 h-4 animate-spin text-[#5B8267] shrink-0" />
        <span>Đang tải danh sách dạng câu hỏi hoạt động...</span>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="w-full p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2.5">
        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
        <span>{loadError}</span>
      </div>
    );
  }

  if (!selectedType || types.length === 0) {
    return (
      <div className="w-full p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70 space-y-2 text-xs">
        <div className="flex items-start gap-2.5 text-amber-800 dark:text-amber-300">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold">
              Hiện không có dạng câu hỏi nào đang hoạt động
            </p>
            <p className="text-[11px] text-amber-700/90 dark:text-amber-300/80 leading-relaxed">
              Tất cả dạng câu hỏi đang bị tạm ngưng hoặc chưa được tạo. Vui lòng kích hoạt ít nhất 1 dạng câu hỏi trước khi thêm câu hỏi mới.
            </p>
          </div>
        </div>
        <div className="pl-6.5">
          <Link
            href="/curator/question-bank?tab=types"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-semibold transition-colors"
          >
            <span>Đi tới Quản lý Dạng câu hỏi</span>
          </Link>
        </div>
      </div>
    );
  }

  const isMediaGroup =
    selectedType.code === "VIDEO_CLOZE" || selectedType.code === "AUDIO_DICTATION";

  const mediaTypes = types.filter(
    (t) => t.code === "VIDEO_CLOZE" || t.code === "AUDIO_DICTATION"
  );
  const textTypes = types.filter(
    (t) => t.code !== "VIDEO_CLOZE" && t.code !== "AUDIO_DICTATION"
  );

  return (
    <div ref={containerRef} className="relative w-full">
      {/* ── TRIGGER BUTTON ── */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen((prev) => !prev)}
        className={cn(
          "w-full px-4 py-3 rounded-2xl bg-white dark:bg-[#151f28] border transition-all text-left flex items-center justify-between gap-3 shadow-2xs cursor-pointer disabled:opacity-50",
          isOpen
            ? "border-[#5B8267] ring-2 ring-[#5B8267]/20"
            : "border-slate-200 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600"
        )}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
            {getIcon(selectedType.code)}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                {selectedType.name}
              </span>
              <span
                className={cn(
                  "px-2 py-0.5 rounded-full text-[10px] font-bold",
                  isTypingQuestionType(selectedType)
                    ? "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300"
                    : isMediaGroup
                    ? "bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989]"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                )}
              >
                {QUESTION_ANSWER_MODE_META[selectedType.answerMode].shortLabel}
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300">
                {QUESTION_SRS_STAGE_META[selectedType.srsStage].shortLabel}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
              {selectedType.description}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {loading && (
            <span title="Đang đồng bộ dạng câu hỏi...">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#5B8267]" />
            </span>
          )}
          <ChevronDown
            className={cn(
              "w-4 h-4 text-slate-400 transition-transform duration-200",
              isOpen && "rotate-180 text-[#5B8267]"
            )}
          />
        </div>
      </button>

      {/* ── DROPDOWN MENU ── */}
      {isOpen && (
        <div className="absolute left-0 right-0 top-full mt-2 z-50 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-700/80 shadow-xl overflow-hidden p-2 space-y-2">
          {/* GROUP 1: MEDIA CONTEXT (VIDEO & AUDIO) */}
          {mediaTypes.length > 0 && (
          <div className="space-y-1">
            <div className="px-3 py-1.5 text-[10px] uppercase font-bold tracking-wider text-[#5B8267] dark:text-[#7ba989]">
              <span>Dạng câu hỏi Ngữ cảnh Video / Audio</span>
            </div>

            {mediaTypes.map((t) => {
              const isSelected = t.id === value;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    onChange(t.id, t);
                    setIsOpen(false);
                  }}
                  className={cn(
                    "w-full p-2.5 rounded-xl text-left transition-all flex items-start gap-3 cursor-pointer",
                    isSelected
                      ? "bg-[#5B8267]/10 border border-[#5B8267]/40 text-[#5B8267]"
                      : "hover:bg-slate-50 dark:hover:bg-slate-800/60 border border-transparent"
                  )}
                >
                  <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0 mt-0.5">
                    {getIcon(t.code)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                        <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                          {t.name}
                        </span>
                        <span
                          className={cn(
                            "px-1.5 py-0.5 rounded text-[9.5px] font-bold",
                            isTypingQuestionType(t)
                              ? "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300"
                              : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                          )}
                        >
                          {QUESTION_ANSWER_MODE_META[t.answerMode].shortLabel}
                        </span>
                        <span className="px-1.5 py-0.5 rounded text-[9.5px] font-semibold bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300">
                          {QUESTION_SRS_STAGE_META[t.srsStage].shortLabel}
                        </span>
                      </div>
                      {isSelected && <Check className="w-3.5 h-3.5 text-[#5B8267] shrink-0" />}
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug mt-0.5">
                      {t.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
          )}

          {mediaTypes.length > 0 && textTypes.length > 0 && (
            <div className="border-t border-slate-100 dark:border-slate-800" />
          )}

          {/* GROUP 2: STANDARD TEXT QUESTIONS */}
          {textTypes.length > 0 && (
          <div className="space-y-1">
            <div className="px-3 py-1.5 text-[10px] uppercase font-bold tracking-wider text-slate-400">
              Dạng câu hỏi Trắc nghiệm & Chữ viết thông thường
            </div>

            {textTypes.map((t) => {
              const isSelected = t.id === value;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    onChange(t.id, t);
                    setIsOpen(false);
                  }}
                  className={cn(
                    "w-full p-2.5 rounded-xl text-left transition-all flex items-start gap-3 cursor-pointer",
                    isSelected
                      ? "bg-[#5B8267]/10 border border-[#5B8267]/40 text-[#5B8267]"
                      : "hover:bg-slate-50 dark:hover:bg-slate-800/60 border border-transparent"
                  )}
                >
                  <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0 mt-0.5">
                    {getIcon(t.code)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                        <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                          {t.name}
                        </span>
                        <span
                          className={cn(
                            "px-1.5 py-0.5 rounded text-[9.5px] font-bold",
                            isTypingQuestionType(t)
                              ? "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300"
                              : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                          )}
                        >
                          {QUESTION_ANSWER_MODE_META[t.answerMode].shortLabel}
                        </span>
                        <span className="px-1.5 py-0.5 rounded text-[9.5px] font-semibold bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300">
                          {QUESTION_SRS_STAGE_META[t.srsStage].shortLabel}
                        </span>
                      </div>
                      {isSelected && <Check className="w-3.5 h-3.5 text-[#5B8267] shrink-0" />}
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug mt-0.5">
                      {t.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
          )}
        </div>
      )}
    </div>
  );
}
