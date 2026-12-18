"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  X,
  BookOpen,
  Volume2,
  Bookmark,
  Check,
  Tag,
  AlertCircle,
  Sparkles,
  Flag,
  Loader2,
} from "lucide-react";
import toast from "react-hot-toast";
import { learningUnitApi } from "@/api/learning-unit.api";
import { proficiencyLevelApi } from "@/api/proficiency-levels.api";
import { srsApi } from "@/api/srs.api";
import { getApiErrorMessage } from "@/lib/api-error";
import { LearningUnitDto } from "@/types/learning-unit";
import { ProficiencyLevelResponse } from "@/types/proficiency-level";
import {
  normalizeJlptLevelLabel,
  extractRawProficiencyLevel,
} from "@/services/learner-transcript-service";
import { LearnerReportModal } from "./learner-report-modal";
import { cn } from "@/lib/utils";

export interface LearnerLearningUnitModalProps {
  isOpen: boolean;
  onClose: () => void;
  videoId: string;
  isCurated?: boolean;
  isReportDisabled?: boolean;
  reportDisabledReason?: string;
  segmentId: string;
  learningUnitId: string;
  sentenceJp?: string;
  subtitleVn?: string;
  timestampStr?: string;
  speaker?: {
    id?: string | null;
    speakerLabel?: string | null;
    name?: string | null;
    japaneseName?: string | null;
    themeColor?: string | null;
    avatarUrl?: string | null;
  } | null;
  onSavedStateChange?: () => void;
}

export function LearnerLearningUnitModal({
  isOpen,
  onClose,
  videoId,
  isCurated,
  isReportDisabled = false,
  reportDisabledReason,
  segmentId,
  learningUnitId,
  sentenceJp,
  subtitleVn,
  timestampStr,
  speaker,
  onSavedStateChange,
}: LearnerLearningUnitModalProps) {
  const [data, setData] = useState<LearningUnitDto | null>(null);
  const [proficiencyLevels, setProficiencyLevels] = useState<ProficiencyLevelResponse[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isSavedFlashcard, setIsSavedFlashcard] = useState<boolean>(false);
  const [savedItemId, setSavedItemId] = useState<string | null>(null);
  const [isSavingFlashcard, setIsSavingFlashcard] = useState<boolean>(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState<boolean>(false);
  const [isReportOpen, setIsReportOpen] = useState<boolean>(false);

  // Keyboard shortcut: Escape to close
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  // Gọi API lấy detail của learning unit theo ID:
  // GET /api/videos/{videoId}/segments/{segmentId}/learning-units/{learningUnitId}
  useEffect(() => {
    if (!isOpen || !learningUnitId) return;

    let isMounted = true;
    setIsLoading(true);
    setError(null);
    setData(null);
    setIsSavedFlashcard(false);
    setSavedItemId(null);

    Promise.all([
      learningUnitApi.getLearningUnitById(videoId, segmentId, learningUnitId),
      proficiencyLevelApi.getAll().catch(() => [] as ProficiencyLevelResponse[]),
    ])
      .then(([res, levels]) => {
        if (!isMounted) return;
        setData(res);
        if (Array.isArray(levels)) {
          setProficiencyLevels(levels);
        }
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

  // Đồng bộ trạng thái đã lưu trong Sổ tay SRS khi mở modal
  useEffect(() => {
    if (!isOpen || !data) return;
    let isMounted = true;
    const meaningId = data.knowledgeMeaning?.id;
    const exprVal = data.knowledgeUnit?.expression;

    srsApi
      .getSavedItems({ pageSize: 100 })
      .then((items) => {
        if (!isMounted) return;
        const matched = items.find(
          (item) =>
            (meaningId &&
              (item.meaningId === meaningId ||
                item.knowledgeMeaningId === meaningId)) ||
            (learningUnitId && item.learningUnitId === learningUnitId) ||
            (exprVal && item.expression === exprVal)
        );
        if (matched) {
          setIsSavedFlashcard(true);
          setSavedItemId(matched.id);
        } else {
          setIsSavedFlashcard(false);
          setSavedItemId(null);
        }
      })
      .catch(() => {
        // Không làm gián đoạn hiển thị modal nếu người học chưa đăng nhập hoặc offline
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen, data, learningUnitId]);

  const isUnitInactive = data?.knowledgeUnit?.isActive === false;
  const isMeaningRevoked = data?.knowledgeMeaning?.isActive === false;
  const isSaveBlocked = !isSavedFlashcard && (isUnitInactive || isMeaningRevoked);

  const handleToggleSaveFlashcard = useCallback(async () => {
    if (!data || isSavingFlashcard) return;
    if (!isSavedFlashcard && (isUnitInactive || isMeaningRevoked)) return;
    const meaningId = data.knowledgeMeaning?.id;
    const exprVal = data.knowledgeUnit?.expression || "Đơn vị học tập";

    if (!meaningId) {
      toast.error("Đơn vị học tập này chưa có thông tin nghĩa để lưu vào Sổ tay.");
      return;
    }

    setIsSavingFlashcard(true);
    try {
      if (!isSavedFlashcard) {
        try {
          const createdId = await srsApi.saveSavedItem({ meaningId });
          let resolvedId = createdId;
          if (!resolvedId) {
            const items = await srsApi.getSavedItems().catch(() => []);
            const matched = items.find(
              (item) =>
                item.meaningId === meaningId ||
                item.knowledgeMeaningId === meaningId ||
                (learningUnitId && item.learningUnitId === learningUnitId)
            );
            resolvedId = matched?.id || "";
          }
          setIsSavedFlashcard(true);
          if (resolvedId) setSavedItemId(resolvedId);
          toast.success(`Đã lưu 「${exprVal}」 vào Sổ tay ôn tập !`, {
            id: `modal-srs-${meaningId}`,
            duration: 3000,
          });
          onSavedStateChange?.();
          if (typeof window !== "undefined") {
            window.dispatchEvent(new CustomEvent("srs_saved_items_changed"));
          }
        } catch (err: any) {
          const errCode =
            err?.response?.data?.errorCode || err?.response?.data?.code;
          const msgLower = String(
            err?.response?.data?.message || err?.response?.data?.detail || ""
          ).toLowerCase();

          if (
            errCode !== "SAVED_ITEM.CANNOT_ACTIVATE_REVOKED" &&
            (errCode === "SAVED_ITEM.DUPLICATE_MEANING" ||
              errCode === "SAVED_ITEM.ALREADY_EXISTS" ||
              msgLower.includes("duplicate") ||
              msgLower.includes("already exists"))
          ) {
            setIsSavedFlashcard(true);
            const items = await srsApi.getSavedItems().catch(() => []);
            const matched = items.find(
              (item) =>
                item.meaningId === meaningId ||
                item.knowledgeMeaningId === meaningId ||
                (learningUnitId && item.learningUnitId === learningUnitId)
            );
            if (matched?.id) setSavedItemId(matched.id);
            toast(`Từ vựng 「${exprVal}」 đã có trong Sổ tay ôn tập của bạn rồi!`, {
              id: `modal-srs-${meaningId}`,
              duration: 3000,
              icon: "ℹ️",
            });
            onSavedStateChange?.();
          if (typeof window !== "undefined") {
            window.dispatchEvent(new CustomEvent("srs_saved_items_changed"));
          }
          } else {
            toast.error(
              getApiErrorMessage(
                err,
                "Không thể lưu từ vựng vào Sổ tay. Vui lòng thử lại!"
              )
            );
          }
        }
      } else {
        let targetId = savedItemId;
        if (!targetId) {
          const items = await srsApi.getSavedItems().catch(() => []);
          const matched = items.find(
            (item) =>
              item.meaningId === meaningId ||
              item.knowledgeMeaningId === meaningId ||
              (learningUnitId && item.learningUnitId === learningUnitId) ||
              (exprVal && item.expression === exprVal)
          );
          targetId = matched?.id || null;
        }

        if (targetId) {
          try {
            await srsApi.deleteSavedItem(targetId);
          } catch (err: any) {
            if (err?.response?.status !== 404) {
              toast.error(
                getApiErrorMessage(
                  err,
                  "Không thể gỡ từ vựng khỏi Sổ tay. Vui lòng thử lại!"
                )
              );
              return;
            }
          }
        }

        setIsSavedFlashcard(false);
        setSavedItemId(null);
        toast(`Đã gỡ 「${exprVal}」 khỏi Sổ tay ôn tập !`, {
          id: `modal-srs-${meaningId}`,
          duration: 2500,
          icon: "🗑️",
        });
        onSavedStateChange?.();
      }
    } finally {
      setIsSavingFlashcard(false);
    }
  }, [
    data,
    isSavingFlashcard,
    isSavedFlashcard,
    isUnitInactive,
    isMeaningRevoked,
    savedItemId,
    learningUnitId,
    onSavedStateChange,
  ]);

  // Phát âm tiếng Nhật (Web Speech API)
  const handleSpeak = useCallback((text: string) => {
    if (!text || typeof window === "undefined" || !("speechSynthesis" in window)) return;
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
  }, []);

  if (!isOpen) return null;

  const expr = data?.knowledgeUnit?.expression || "Đơn vị học tập";
  const reading = data?.knowledgeUnit?.reading;
  const kType = data?.knowledgeUnit?.knowledgeType || "Word";
  const jlpt = normalizeJlptLevelLabel(
    extractRawProficiencyLevel(data),
    proficiencyLevels
  );
  const meaningVi = data?.knowledgeMeaning?.meaning || "Chưa có giải nghĩa";
  const meaningJa = data?.knowledgeMeaning?.japaneseMeaning;
  const colName = data?.knowledgeUnit?.knowledgeCollection?.name;
  const colDesc = data?.knowledgeUnit?.knowledgeCollection?.description;
  const totalMeanings = data?.totalMeaningCount ?? 1;

  // Type label & badge styling
  let typeLabel = kType;
  let typeBadgeClass =
    "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700";
  if (kType === "Terminology") {
    typeLabel = "Thuật ngữ chuyên ngành";
    typeBadgeClass =
      "bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border-indigo-500/25";
  } else if (kType === "Collocation") {
    typeLabel = "Cụm từ / Quán dụng ngữ";
    typeBadgeClass =
      "bg-cyan-500/10 text-cyan-700 dark:text-cyan-400 border-cyan-500/25";
  } else if (kType === "Grammar") {
    typeLabel = "Mẫu ngữ pháp";
    typeBadgeClass =
      "bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-500/25";
  } else if (kType === "ProperNoun") {
    typeLabel = "Danh từ riêng";
    typeBadgeClass =
      "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25";
  } else if (kType === "Word") {
    typeLabel = "Từ vựng";
    typeBadgeClass =
      "bg-[#5B8267]/12 dark:bg-[#5B8267]/25 text-[#476852] dark:text-[#b5dec0] border-[#5B8267]/25 dark:border-[#7da78c]/50";
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white dark:bg-[#121920] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-[#151f28]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#5B8267]/15 text-[#5B8267] flex items-center justify-center shrink-0">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>Chi tiết Đơn vị Học tập</span>
              </h3>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={isReportDisabled}
              onClick={() => {
                if (!isReportDisabled) setIsReportOpen(true);
              }}
              className={`p-1.5 rounded-lg transition-colors ${
                isReportDisabled
                  ? "text-slate-300 dark:text-slate-600 cursor-not-allowed opacity-60"
                  : "text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
              }`}
              title={
                isReportDisabled
                  ? reportDisabledReason || "Đã hết thời hạn báo cáo"
                  : "Báo cáo sai sót về đơn vị học tập này"
              }
            >
              <Flag className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              title="Đóng (Esc)"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-5 overflow-y-auto space-y-4 text-xs">
          {isLoading ? (
            <div className="py-12 flex flex-col items-center justify-center space-y-3">
              <div className="w-8 h-8 border-2 border-[#5B8267] border-t-transparent rounded-full animate-spin" />
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                Đang gọi API lấy chi tiết đơn vị học tập...
              </p>
            </div>
          ) : error || !data ? (
            <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 flex items-center gap-2.5">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span className="text-xs">{error || "Không tìm thấy dữ liệu đơn vị học tập."}</span>
            </div>
          ) : (
            <>
              {/* 1. Primary Headword Block */}
              <div className="p-4 rounded-2xl bg-slate-50/80 dark:bg-[#16202c] border border-slate-200/80 dark:border-slate-800 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-baseline gap-2 flex-wrap">
                      <span className="font-japanese text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-wide">
                        {expr}
                      </span>
                      {reading && reading !== expr && (
                        <span className="font-japanese text-sm sm:text-base text-[#5B8267] dark:text-[#b5dec0] font-semibold">
                          【{reading}】
                        </span>
                      )}
                    </div>
                    {data.knowledgeUnit?.sourceType && (
                      <span className="text-[10px] text-slate-400 font-mono block">
                        Nguồn dữ liệu: {data.knowledgeUnit.sourceType}
                      </span>
                    )}
                  </div>

                  {/* Level & Type Badges */}
                  <div className="flex items-center gap-1.5 flex-wrap justify-end">
                    {jlpt && (
                      <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold font-mono bg-[#5B8267]/15 text-[#5B8267] border border-[#5B8267]/30">
                        {jlpt}
                      </span>
                    )}
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10.5px] font-semibold border ${typeBadgeClass}`}
                    >
                      {typeLabel}
                    </span>
                  </div>
                </div>

                {colName && (
                  <div className="flex items-center gap-1.5 pt-1 text-[11px] text-slate-500 dark:text-slate-400 border-t border-slate-200/60 dark:border-slate-800/80">
                    <Tag className="w-3.5 h-3.5 text-[#5B8267]" />
                    <span className="font-medium text-slate-600 dark:text-slate-300">
                      Bộ sưu tập:
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {colName}
                    </span>
                    {colDesc && <span className="opacity-75">({colDesc})</span>}
                  </div>
                )}
              </div>

              {/* 2. Meaning & Explanation */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#5B8267]" />
                    <span>Nét nghĩa đang áp dụng</span>
                  </h4>
                  {totalMeanings > 1 && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-medium">
                      1 / {totalMeanings} nét nghĩa
                    </span>
                  )}
                </div>

                <div className="p-3.5 rounded-xl border border-[#5B8267]/30 dark:border-[#7da78c]/50 bg-[#5B8267]/8 dark:bg-[#5B8267]/20 space-y-1.5">
                  <div className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-snug">
                    {meaningVi}
                  </div>
                  {meaningJa && (
                    <div className="font-japanese text-xs text-slate-600 dark:text-slate-300 italic border-l-2 border-[#5B8267] pl-2.5 py-0.5 mt-1">
                      {meaningJa}
                    </div>
                  )}
                  {data.knowledgeMeaning?.description && (
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 pt-1 leading-relaxed">
                      {data.knowledgeMeaning.description}
                    </p>
                  )}
                </div>
              </div>

              {/* 3. Audio & Actions */}
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleSpeak(expr)}
                  className={cn(
                    "flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer",
                    isPlayingAudio
                      ? "bg-[#5B8267] text-white border-[#5B8267]"
                      : "bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700"
                  )}
                >
                  <Volume2 className={cn("w-4 h-4", isPlayingAudio && "animate-pulse")} />
                  <span>{isPlayingAudio ? "Đang phát âm..." : "Nghe phát âm chuẩn"}</span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleSaveFlashcard}
                  disabled={isSavingFlashcard || isSaveBlocked}
                  className={cn(
                    "flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-xl border text-xs font-semibold transition-all disabled:opacity-75 disabled:cursor-not-allowed",
                    !isSaveBlocked && "cursor-pointer",
                    isSaveBlocked
                      ? "bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-300 dark:border-slate-700"
                      : isSavedFlashcard
                        ? "bg-[#5B8267] text-white border-[#5B8267] dark:border-[#a3c4ad]/60 shadow-xs"
                        : "bg-[#5B8267]/10 dark:bg-[#5B8267]/20 hover:bg-[#5B8267]/20 dark:hover:bg-[#5B8267]/35 text-[#476852] dark:text-[#b5dec0] border-[#5B8267]/30 dark:border-[#7da78c]/50"
                  )}
                >
                  {isSavingFlashcard ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>{isSavedFlashcard ? "Đang gỡ..." : "Đang lưu..."}</span>
                    </>
                  ) : isSaveBlocked ? (
                    <>
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{isMeaningRevoked ? "Đã ngừng sử dụng" : "Tạm ẩn — chưa thể lưu"}</span>
                    </>
                  ) : isSavedFlashcard ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Đã lưu vào Sổ tay</span>
                    </>
                  ) : (
                    <>
                      <Bookmark className="w-4 h-4" />
                      <span>Lưu vào Flashcard SRS</span>
                    </>
                  )}
                </button>
              </div>

              {isSaveBlocked && (
                <div className="flex items-start gap-2 p-2.5 rounded-xl bg-amber-50/90 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 text-[11px] text-amber-800 dark:text-amber-200 leading-relaxed">
                  <AlertCircle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <span>
                    {isMeaningRevoked
                      ? "Ý nghĩa từ vựng này đã ngừng sử dụng nên không thể lưu vào SRS."
                      : "Từ vựng này hiện đang tạm ẩn nên tạm thời chưa thể lưu ôn tập."}
                  </span>
                </div>
              )}


            </>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-[#151f28] flex items-center justify-start">
          <button
            type="button"
            disabled={isReportDisabled}
            onClick={() => {
              if (!isReportDisabled) setIsReportOpen(true);
            }}
            className={`inline-flex items-center gap-1.5 text-xs font-medium transition-colors ${
              isReportDisabled
                ? "text-slate-300 dark:text-slate-600 cursor-not-allowed opacity-60"
                : "text-slate-400 hover:text-rose-600 cursor-pointer"
            }`}
            title={
              isReportDisabled
                ? reportDisabledReason || "Đã hết thời hạn báo cáo"
                : "Báo cáo sai sót về từ vựng này"
            }
          >
            <Flag
              className={`w-3.5 h-3.5 ${
                isReportDisabled
                  ? "text-slate-300 dark:text-slate-600"
                  : "text-rose-500"
              }`}
            />
            <span>Báo cáo từ vựng này</span>
          </button>
        </div>
      </div>

      {/* Pop-up Báo cáo nội dung Đơn vị học tập */}
      <LearnerReportModal
        isOpen={isReportOpen}
        onClose={() => setIsReportOpen(false)}
        targetType="learning_unit"
        videoId={videoId}
        isCurated={isCurated}
        segmentId={segmentId}
        sentenceJp={sentenceJp}
        subtitleVn={subtitleVn}
        timestampStr={timestampStr}
        speaker={speaker}
        learningUnit={{
          id: learningUnitId,
          segmentId,
          expression: expr,
          reading: reading ?? undefined,
          meaning: meaningVi,
        }}
      />
    </div>
  );
}
