"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  Film,
  Headphones,
  BookOpen,
  Languages,
  Type,
  Keyboard,
  FileText,
  ChevronDown,
  Clock,
  Sparkles,
  Check,
  Loader2,
} from "lucide-react";
import {
  SrsQuestionTypeInfo,
  SRS_QUESTION_TYPES,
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
  const [types, setTypes] = useState<SrsQuestionTypeInfo[]>(SRS_QUESTION_TYPES);
  const [loading, setLoading] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Fetch active question types dynamically from API
  useEffect(() => {
    let isMounted = true;
    setLoading(true);

    srsApi
      .getQuestionTypes()
      .then((apiTypes) => {
        if (!isMounted || !Array.isArray(apiTypes) || apiTypes.length === 0) return;
        const activeTypes = apiTypes.filter((t) => t.isActive !== false);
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
          };
        });

        if (merged.length > 0) {
          registerDynamicQuestionTypes(merged);
          setTypes(merged);
        }
      })
      .catch((err) => {
        console.warn("Không thể tải danh sách question-types từ API, dùng fallback:", err);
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
    SRS_QUESTION_TYPES.find(
      (t) =>
        t.id.toLowerCase() === value?.toLowerCase() ||
        t.code.toUpperCase() === value?.toUpperCase()
    ) ||
    types[0] ||
    SRS_QUESTION_TYPES[0];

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

  const isMediaGroup =
    selectedType.code === "VIDEO_CLOZE" || selectedType.code === "AUDIO_DICTATION";

  const mediaTypes = SRS_QUESTION_TYPES.filter(
    (t) => t.code === "VIDEO_CLOZE" || t.code === "AUDIO_DICTATION"
  );
  const textTypes = SRS_QUESTION_TYPES.filter(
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
            <div className="flex items-center gap-2">
              <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                {selectedType.name}
              </span>
              {isMediaGroup ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989]">
                  <Sparkles className="w-3 h-3" />
                  Ngữ cảnh Video
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                  Chữ / Trắc nghiệm
                </span>
              )}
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
          <div className="space-y-1">
            <div className="px-3 py-1.5 text-[10px] uppercase font-bold tracking-wider text-[#5B8267] dark:text-[#7ba989] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Dạng câu hỏi Ngữ cảnh Video / Audio (API mới)</span>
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
                      <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                        {t.name}
                      </span>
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

          <div className="border-t border-slate-100 dark:border-slate-800" />

          {/* GROUP 2: STANDARD TEXT QUESTIONS */}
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
                      <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                        {t.name}
                      </span>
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
        </div>
      )}
    </div>
  );
}
