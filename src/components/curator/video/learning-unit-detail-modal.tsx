"use client";

import React, { useEffect, useState, useCallback } from "react";
import { createPortal } from "react-dom";
import {
  X,
  BookOpen,
  Volume2,
  CheckCircle2,
  Clock,
  Layers,
  Sparkles,
  ExternalLink,
  Tag,
  AlertCircle,
  Hash,
} from "lucide-react";
import { learningUnitApi } from "@/api/learning-unit.api";
import { LearningUnitDto } from "@/types/learning-unit";
import { TranscriptLearningUnit } from "@/types/curator-transcript";
import { cn } from "@/lib/utils";
import { formatToJlptLevel } from "@/components/curator/knowledge-unit-view";

interface LearningUnitDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  videoId: string;
  segmentId: string;
  learningUnitId: string;
}

export function LearningUnitDetailModal({
  isOpen,
  onClose,
  videoId,
  segmentId,
  learningUnitId,
}: LearningUnitDetailModalProps) {
  const [hasMounted, setHasMounted] = useState<boolean>(false);
  const [data, setData] = useState<LearningUnitDto | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isPlayingAudio, setIsPlayingAudio] = useState<boolean>(false);

  useEffect(() => {
    setHasMounted(true);
  }, []);

  // Phát âm tiếng Nhật (Hỗ trợ audioKey hoặc Web Speech API TTS)
  const handleSpeak = useCallback((text: string, audioKey?: string | null) => {
    if (typeof window === "undefined") return;

    if (audioKey) {
      try {
        setIsPlayingAudio(true);
        const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080";
        const audioUrl = audioKey.startsWith("http://") || audioKey.startsWith("https://")
          ? audioKey
          : `${baseUrl}/${audioKey.replace(/^\/+/, "")}`;
        const audio = new Audio(audioUrl);
        audio.onended = () => setIsPlayingAudio(false);
        audio.onerror = () => {
          fallbackSpeak(text);
        };
        audio.play().catch(() => fallbackSpeak(text));
        return;
      } catch {
        fallbackSpeak(text);
        return;
      }
    }

    fallbackSpeak(text);
  }, []);

  const fallbackSpeak = (text: string) => {
    if (!text || typeof window === "undefined" || !("speechSynthesis" in window)) {
      setIsPlayingAudio(false);
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "ja-JP";
      utterance.rate = 0.9;
      utterance.onstart = () => setIsPlayingAudio(true);
      utterance.onend = () => setIsPlayingAudio(false);
      utterance.onerror = () => setIsPlayingAudio(false);
      window.speechSynthesis.speak(utterance);
    } catch {
      setIsPlayingAudio(false);
    }
  };

  useEffect(() => {
    if (!isOpen || !learningUnitId) return;

    let isMounted = true;
    setIsLoading(true);
    setError(null);

    learningUnitApi
      .getLearningUnitById(videoId, segmentId, learningUnitId)
      .then((res) => {
        if (!isMounted) return;
        setData(res);
      })
      .catch((err) => {
        if (!isMounted) return;
        console.error("Lỗi khi tải chi tiết Learning Unit từ API:", err);
        const msg =
          err?.response?.data?.message ||
          err?.message ||
          "Không thể tải thông tin chi tiết đơn vị học tập từ máy chủ.";
        setError(msg);
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen, videoId, segmentId, learningUnitId]);

  if (!isOpen || !hasMounted) return null;

  const expr = data?.knowledgeUnit?.expression || "Đơn vị học tập";
  const reading = data?.knowledgeUnit?.reading;
  const kType = data?.knowledgeUnit?.knowledgeType || "Word";
  const rawProf = data?.knowledgeUnit?.proficiencyLevel;
  const jlpt =
    formatToJlptLevel(rawProf) ||
    rawProf?.code ||
    rawProf?.name ||
    "N3";
  const meaningVi = data?.knowledgeMeaning?.meaning || "Chưa có giải nghĩa";
  const meaningJa = data?.knowledgeMeaning?.japaneseMeaning;
  const colName = data?.knowledgeUnit?.knowledgeCollection?.name;
  const colDesc = data?.knowledgeUnit?.knowledgeCollection?.description;
  const totalMeanings = data?.totalMeaningCount ?? 1;

  // Type label & badge styling
  let typeLabel = kType;
  let typeBadgeClass =
    "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700";
  if (kType === "Terminology") {
    typeLabel = "Thuật ngữ chuyên ngành (Terminology)";
    typeBadgeClass =
      "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20";
  } else if (kType === "Collocation") {
    typeLabel = "Cụm từ / Quán dụng ngữ (Collocation)";
    typeBadgeClass =
      "bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/20";
  } else if (kType === "Grammar") {
    typeLabel = "Mẫu ngữ pháp (Grammar)";
    typeBadgeClass =
      "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20";
  } else if (kType === "ProperNoun") {
    typeLabel = "Danh từ riêng (Proper Noun)";
    typeBadgeClass =
      "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20";
  } else if (kType === "Word") {
    typeLabel = "Từ vựng (Word)";
    typeBadgeClass =
      "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20";
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Chi tiết Đơn vị Học tập"
      className="fixed inset-0 z-[99999] w-screen h-screen flex items-center justify-center p-4 overflow-hidden"
    >
      {/* Full screen backdrop: tràn viền 100% viewport */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity duration-150 animate-in fade-in"
      />

      <div
        className="relative z-10 w-full max-w-lg bg-white dark:bg-[#121920] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-[#151f28]">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#5B8267]/15 text-[#5B8267] flex items-center justify-center">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Chi tiết Đơn vị Học tập
              </h3>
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

        {/* Content Body */}
        <div className="p-5 overflow-y-auto space-y-4 text-xs">
          {isLoading ? (
            <div className="py-12 flex flex-col items-center justify-center space-y-3">
              <div className="w-8 h-8 border-2 border-[#5B8267] border-t-transparent rounded-full animate-spin" />
              <p className="text-xs text-slate-400">Đang tải thông tin từ hệ thống...</p>
            </div>
          ) : error && !data ? (
            <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          ) : (
            <>
              {/* Primary Headword Block */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#16202c] border border-slate-200/80 dark:border-slate-800 space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-japanese text-2xl font-bold text-slate-900 dark:text-white">
                        {expr}
                      </span>
                      {reading && reading !== expr && (
                        <span className="font-japanese text-sm text-[#5B8267] font-semibold">
                          【{reading}】
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => handleSpeak(expr, data?.knowledgeUnit?.audioKey)}
                        className={cn(
                          "p-1.5 rounded-lg border transition-all cursor-pointer",
                          isPlayingAudio
                            ? "bg-[#5B8267] text-white border-[#5B8267] shadow-xs"
                            : "bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                        )}
                        title="Nghe phát âm tiếng Nhật (Audio / TTS)"
                      >
                        <Volume2 className={cn("w-4 h-4", isPlayingAudio && "animate-pulse")} />
                      </button>
                    </div>
                    {data?.knowledgeUnit?.sourceType && (
                      <span className="text-[10px] text-slate-400 font-mono">
                        Nguồn: {data.knowledgeUnit.sourceType}
                      </span>
                    )}
                  </div>

                  {/* Badges */}
                  <div className="flex items-center gap-1.5 flex-wrap justify-end">
                    <span className="px-2 py-0.5 rounded text-[10.5px] font-bold bg-[#5B8267]/15 text-[#5B8267] border border-[#5B8267]/30">
                      {jlpt}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10.5px] font-semibold border ${typeBadgeClass}`}
                    >
                      {typeLabel}
                    </span>
                  </div>
                </div>

                {colName && (
                  <div className="flex items-center gap-1.5 pt-1 text-[11px] text-slate-500 dark:text-slate-400">
                    <Tag className="w-3 h-3 text-slate-400" />
                    <span>Bộ sưu tập:</span>
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      {colName}
                    </span>
                    {colDesc && <span className="opacity-70">({colDesc})</span>}
                  </div>
                )}
              </div>

              {/* Meaning Details */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Nét nghĩa đang áp dụng
                  </h4>
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-medium">
                    {totalMeanings > 1
                      ? `Nét nghĩa 1 / ${totalMeanings}`
                      : "1 nét nghĩa duy nhất"}
                  </span>
                </div>

                <div className="p-3.5 rounded-xl border border-emerald-500/25 bg-emerald-500/5 space-y-2">
                  <div className="text-sm font-semibold text-slate-900 dark:text-white">
                    {meaningVi}
                  </div>
                  {meaningJa && (
                    <div className="font-japanese text-xs text-slate-600 dark:text-slate-300 italic border-l-2 border-[#5B8267] pl-2 py-0.5">
                      {meaningJa}
                    </div>
                  )}
                  {data?.knowledgeMeaning?.description && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {data.knowledgeMeaning.description}
                    </p>
                  )}
                </div>
              </div>

              {/* Audio Action Button */}
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => handleSpeak(expr, data?.knowledgeUnit?.audioKey)}
                  className={cn(
                    "w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer shadow-xs",
                    isPlayingAudio
                      ? "bg-[#5B8267] text-white border-[#5B8267]"
                      : "bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700"
                  )}
                >
                  <Volume2 className={cn("w-4 h-4 text-[#5B8267]", isPlayingAudio && "text-white animate-pulse")} />
                  <span>{isPlayingAudio ? "Đang phát âm..." : "Nghe phát âm chuẩn (Audio / TTS)"}</span>
                </button>
              </div>
            </>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-[#151f28] flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors cursor-pointer"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
