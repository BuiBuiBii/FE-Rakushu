"use client";

import React, { useEffect, useState } from "react";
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

interface LearningUnitDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  videoId: string;
  segmentId: string;
  learningUnitId: string;
  fallbackUnit?: TranscriptLearningUnit | null;
}

export function LearningUnitDetailModal({
  isOpen,
  onClose,
  videoId,
  segmentId,
  learningUnitId,
  fallbackUnit,
}: LearningUnitDetailModalProps) {
  const [data, setData] = useState<LearningUnitDto | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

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
        console.warn("Could not fetch LearningUnit detail from API, using fallback:", err);
        // Fallback gracefully to prop data if API is 404/mock
        if (fallbackUnit) {
          setData({
            id: fallbackUnit.id,
            transcriptSegmentId: segmentId,
            startTokenIndex: fallbackUnit.startIndex ?? 0,
            endTokenIndex: fallbackUnit.endIndex ?? 0,
            confidence: fallbackUnit.confidence ?? 1.0,
            isReviewed: fallbackUnit.isReviewed ?? fallbackUnit.isApproved ?? true,
            detectionMethod: fallbackUnit.detectionMethod ?? "System",
            knowledgeUnit: fallbackUnit.knowledgeUnit
              ? {
                  id: fallbackUnit.knowledgeUnit.id,
                  expression: fallbackUnit.knowledgeUnit.expression || fallbackUnit.tokenSurface || "",
                  reading: fallbackUnit.knowledgeUnit.reading || fallbackUnit.reading || "",
                  knowledgeType: fallbackUnit.knowledgeUnit.knowledgeType || "Word",
                  proficiencyLevel: fallbackUnit.knowledgeUnit.proficiencyLevel || fallbackUnit.jlptLevel || "N3",
                  sourceType: fallbackUnit.knowledgeUnit.sourceType || "Defined",
                  audioKey: fallbackUnit.knowledgeUnit.audioKey,
                  isActive: fallbackUnit.knowledgeUnit.isActive ?? true,
                  knowledgeCollection: fallbackUnit.knowledgeUnit.knowledgeCollection,
                }
              : undefined,
            knowledgeMeaning: fallbackUnit.knowledgeMeaning
              ? {
                  id: fallbackUnit.knowledgeMeaning.id,
                  meaning: fallbackUnit.knowledgeMeaning.meaning || fallbackUnit.meaningVi || "",
                  japaneseMeaning: fallbackUnit.knowledgeMeaning.japaneseMeaning,
                  description: fallbackUnit.knowledgeMeaning.description,
                  alternativeMeaningCount: fallbackUnit.knowledgeMeaning.alternativeMeaningCount,
                  alternativeMeanings: fallbackUnit.knowledgeMeaning.alternativeMeanings,
                }
              : undefined,
            totalMeaningCount: fallbackUnit.knowledgeMeaning?.alternativeMeaningCount
              ? fallbackUnit.knowledgeMeaning.alternativeMeaningCount + 1
              : 1,
          });
        } else {
          setError("Không thể tải thông tin chi tiết đơn vị học tập.");
        }
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen, videoId, segmentId, learningUnitId, fallbackUnit]);

  if (!isOpen) return null;

  const expr =
    data?.knowledgeUnit?.expression ||
    fallbackUnit?.tokenSurface ||
    fallbackUnit?.knowledgeUnit?.expression ||
    "Đơn vị học tập";
  const reading =
    data?.knowledgeUnit?.reading ||
    fallbackUnit?.reading ||
    fallbackUnit?.knowledgeUnit?.reading;
  const kType =
    data?.knowledgeUnit?.knowledgeType ||
    fallbackUnit?.knowledgeUnit?.knowledgeType ||
    "Word";
  const jlpt =
    data?.knowledgeUnit?.proficiencyLevel ||
    fallbackUnit?.jlptLevel ||
    fallbackUnit?.knowledgeUnit?.proficiencyLevel ||
    "N3";
  const meaningVi =
    data?.knowledgeMeaning?.meaning ||
    fallbackUnit?.meaningVi ||
    fallbackUnit?.knowledgeMeaning?.meaning ||
    "Chưa có giải nghĩa";
  const meaningJa =
    data?.knowledgeMeaning?.japaneseMeaning ||
    fallbackUnit?.knowledgeMeaning?.japaneseMeaning;
  const colName =
    data?.knowledgeUnit?.knowledgeCollection?.name ||
    fallbackUnit?.knowledgeUnit?.knowledgeCollection?.name;
  const colDesc =
    data?.knowledgeUnit?.knowledgeCollection?.description ||
    fallbackUnit?.knowledgeUnit?.knowledgeCollection?.description;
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

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white dark:bg-[#121920] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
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
                Chi tiết Đơn vị Học tập (Learning Unit)
              </h3>
              <p className="text-[11px] text-slate-400 font-mono">
                ID: {learningUnitId}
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
                    <div className="flex items-baseline gap-2 flex-wrap">
                      <span className="font-japanese text-2xl font-bold text-slate-900 dark:text-white">
                        {expr}
                      </span>
                      {reading && reading !== expr && (
                        <span className="font-japanese text-sm text-[#5B8267] font-semibold">
                          【{reading}】
                        </span>
                      )}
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

              {/* Transcript Segment Alignment Info */}
              <div className="p-3 rounded-xl bg-slate-50/70 dark:bg-[#16202c]/70 border border-slate-200/60 dark:border-slate-800/60 space-y-1.5">
                <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                  Thông số gắn kết trong phân đoạn
                </div>
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div>
                    <span className="text-slate-400">Segment ID: </span>
                    <span className="font-mono text-slate-700 dark:text-slate-300">
                      {segmentId.slice(0, 8)}...
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400">Vị trí Token: </span>
                    <span className="font-mono font-semibold text-slate-700 dark:text-slate-200">
                      #{data?.startTokenIndex ?? 0} → #{data?.endTokenIndex ?? 0}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400">Độ tin cậy: </span>
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                      {Math.round((data?.confidence ?? 1.0) * 100)}%
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400">Dò tự động: </span>
                    <span className="font-mono text-slate-600 dark:text-slate-400">
                      {data?.detectionMethod || "NLP Model"}
                    </span>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-[#151f28] flex items-center justify-between">
          <span className="text-[11px] text-slate-400">
            Endpoint: GET /api/videos/{`{videoId}`}/segments/{`{segmentId}`}/learning-units/{`{id}`}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors cursor-pointer"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
