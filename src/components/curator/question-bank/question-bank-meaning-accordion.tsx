"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  HelpCircle,
  Plus,
  ChevronDown,
  ChevronRight,
  CheckCircle2,
  Clock,
  Pencil,
  Trash2,
  Film,
  Sparkles,
  Volume2,
  AlertCircle,
  Layers,
  BookOpen,
  Check,
  ExternalLink,
} from "lucide-react";
import toast from "react-hot-toast";
import { KnowledgeUnitDto } from "@/types/knowledge-unit";
import { KnowledgeMeaningDto } from "@/types/knowledge-meaning";
import { BankQuestionDto, BankQuestionSourceType } from "@/types/srs-api";
import { SRS_QUESTION_TYPES, resolveQuestionType } from "@/types/question-bank";
import { knowledgeMeaningApi } from "@/api/knowledge-meaning.api";
import { srsApi, normalizeBankQuestionSourceType } from "@/api/srs.api";
import { QuestionDeleteModal } from "./question-delete-modal";
import { QuestionSourceBadge } from "./question-source-badge";

interface QuestionBankMeaningAccordionProps {
  unit: KnowledgeUnitDto | null;
  onQuestionUpdated?: () => void;
}

export const QuestionBankMeaningAccordion: React.FC<QuestionBankMeaningAccordionProps> = ({
  unit,
  onQuestionUpdated,
}) => {
  const [meanings, setMeanings] = useState<KnowledgeMeaningDto[]>([]);
  const [isLoadingMeanings, setIsLoadingMeanings] = useState<boolean>(false);
  const [meaningError, setMeaningError] = useState<string | null>(null);

  // Expanded state per meaning ID
  const [expandedMeanings, setExpandedMeanings] = useState<Record<string, boolean>>({});

  // Questions cache per meaning ID: { [meaningId]: BankQuestionDto[] }
  const [meaningQuestions, setMeaningQuestions] = useState<Record<string, BankQuestionDto[]>>({});
  const [loadingQuestions, setLoadingQuestions] = useState<Record<string, boolean>>({});

  // Question Delete Modal state
  const [deletingQuestion, setDeletingQuestion] = useState<BankQuestionDto | null>(null);
  const [sourceFilter, setSourceFilter] = useState<"ALL" | BankQuestionSourceType>("ALL");

  const unitId = unit?.id ?? null;

  // Load Meanings when selected unit changes (key on unitId to avoid refetching when only isActive syncs)
  const loadMeanings = useCallback(async () => {
    if (!unitId) {
      setMeanings([]);
      return;
    }
    setIsLoadingMeanings(true);
    setMeaningError(null);
    try {
      const data = await knowledgeMeaningApi.getKnowledgeMeanings({
        knowledgeUnitId: unitId,
      });
      const sorted = Array.isArray(data)
        ? [...data].sort((a, b) => a.sortOrder - b.sortOrder)
        : [];
      setMeanings(sorted);

      // By default expand all meanings if <= 3, or expand first one
      const initialExpanded: Record<string, boolean> = {};
      sorted.forEach((m, idx) => {
        initialExpanded[m.id] = sorted.length <= 3 ? true : idx === 0;
      });
      setExpandedMeanings(initialExpanded);

      // Trigger fetching questions for each meaning
      sorted.forEach((m) => {
        fetchQuestionsForMeaning(m.id);
      });
    } catch (err: any) {
      console.error("Lỗi khi tải danh sách tầng ý nghĩa:", err);
      setMeaningError("Không thể tải các tầng ý nghĩa của từ vựng này.");
    } finally {
      setIsLoadingMeanings(false);
    }
  }, [unitId]);

  useEffect(() => {
    setSourceFilter("ALL");
    loadMeanings();
  }, [loadMeanings]);

  // Fetch Bank Questions for a specific meaning
  const fetchQuestionsForMeaning = async (meaningId: string) => {
    setLoadingQuestions((prev) => ({ ...prev, [meaningId]: true }));
    try {
      const questions = await srsApi.getQuestions({ meaningId, pageSize: 50 });
      // Loại trừ câu hỏi đã bị xóa mềm (Status === Published nhưng isActive === false)
      const visibleQuestions = questions.filter(
        (q) => !(q.status !== "Draft" && String(q.status) !== "1" && q.isActive === false)
      );
      setMeaningQuestions((prev) => ({ ...prev, [meaningId]: visibleQuestions }));
    } catch (err) {
      console.error(`Lỗi khi tải câu hỏi cho tầng ý nghĩa ${meaningId}:`, err);
    } finally {
      setLoadingQuestions((prev) => ({ ...prev, [meaningId]: false }));
    }
  };

  const toggleExpand = (meaningId: string) => {
    setExpandedMeanings((prev) => {
      const nextState = !prev[meaningId];
      // If expanding and questions not loaded yet, fetch them
      if (nextState && !meaningQuestions[meaningId] && !loadingQuestions[meaningId]) {
        fetchQuestionsForMeaning(meaningId);
      }
      return { ...prev, [meaningId]: nextState };
    });
  };

  // Quick Approve a Draft question
  const handleApprove = async (questionId: string, meaningId: string) => {
    try {
      await srsApi.approveQuestion(questionId);
      toast.success("✓ Đã phê duyệt câu hỏi thành công");
      // Update local state to Published & active
      setMeaningQuestions((prev) => {
        const list = prev[meaningId] || [];
        return {
          ...prev,
          [meaningId]: list.map((q) =>
            q.id === questionId ? { ...q, status: "Published", isActive: true } : q
          ),
        };
      });
      onQuestionUpdated?.();
    } catch (err: any) {
      console.error("Lỗi khi duyệt câu hỏi:", err);
      toast.error("Không thể duyệt câu hỏi. Vui lòng thử lại.");
    }
  };

  // Question Deleted Callback
  const handleDeleted = (deletedId: string) => {
    setMeaningQuestions((prev) => {
      const updated: Record<string, BankQuestionDto[]> = {};
      Object.keys(prev).forEach((mId) => {
        updated[mId] = prev[mId].filter((q) => q.id !== deletedId);
      });
      return updated;
    });
    onQuestionUpdated?.();
  };

  if (!unit) {
    return (
      <div className="rounded-xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 p-12 text-center shadow-xs flex flex-col items-center justify-center min-h-[500px] space-y-3">
        <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400">
          <Layers className="w-6 h-6" />
        </div>
        <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">
          Chưa chọn Từ vựng mục tiêu
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm">
          Vui lòng chọn một từ vựng / mẫu ngữ pháp từ danh sách bên trái để xem các tầng ý nghĩa và ngân hàng câu hỏi tương ứng.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* ── 1. Unit Master Card ────────────────────────────────────────── */}
      <div className="rounded-xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Bước 3: Tầng Ý nghĩa & Câu hỏi kiểm tra SRS
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#5B8267]/12 text-[#3d654a] dark:bg-[#5B8267]/25 dark:text-[#b5dec0] border border-[#5B8267]/20 dark:border-[#7da78c]/45">
                {unit.knowledgeType || "Word"}
              </span>
              <span
                className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                  unit.isActive
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/50"
                    : "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700"
                }`}
              >
                {unit.isActive ? "Đang hoạt động" : "Chưa kích hoạt"}
              </span>
            </div>

            <div className="flex items-baseline gap-3 flex-wrap">
              <h2 className="font-japanese text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-50 tracking-wide">
                {unit.expression}
              </h2>
              {unit.reading && (
                <span className="text-sm sm:text-base font-normal text-slate-500 dark:text-slate-400 font-sans">
                  ({unit.reading})
                </span>
              )}
            </div>
          </div>

          {/* Quick Create Question for this Unit */}
          <Link
            href={`/curator/question-bank/create?unitId=${unit.id}`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#5B8267] hover:bg-[#4a6b54] rounded-xl shadow-xs transition-all hover:shadow-md cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm câu hỏi cho từ này</span>
          </Link>
        </div>

        {/* Source filter pills (Tất cả / AI tạo / Curator) */}
        <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2 flex-wrap">
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            Nguồn tạo câu hỏi:
          </span>
          <div className="inline-flex items-center gap-1.5">
            {(
              [
                { value: "ALL", label: "Tất cả" },
                { value: "Ai", label: "AI tạo" },
                { value: "Curator", label: "Curator" },
              ] as const
            ).map((opt) => {
              const active = sourceFilter === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setSourceFilter(opt.value)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                    active
                      ? opt.value === "Ai"
                        ? "bg-indigo-600 text-white border-indigo-600"
                        : opt.value === "Curator"
                        ? "bg-sky-600 text-white border-sky-600"
                        : "bg-[#5B8267] text-white border-[#5B8267]"
                      : "bg-slate-50 dark:bg-slate-900/60 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-[#5B8267]/60"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── 2. Meanings Accordion List ─────────────────────────────────── */}
      {isLoadingMeanings ? (
        <div className="space-y-3 animate-pulse">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="h-32 rounded-xl bg-slate-100 dark:bg-slate-800/60" />
          ))}
        </div>
      ) : meaningError ? (
        <div className="rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/40 p-6 text-center text-xs text-rose-600 dark:text-rose-400 space-y-2">
          <AlertCircle className="w-5 h-5 mx-auto" />
          <p>{meaningError}</p>
        </div>
      ) : meanings.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center bg-white dark:bg-[#151f28]/60 space-y-2">
          <BookOpen className="w-8 h-8 text-slate-400 mx-auto" />
          <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            Từ vựng này chưa có tầng ý nghĩa nào
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
            Vui lòng bổ sung ý nghĩa cho từ vựng này trong Kho từ điển trước khi tạo câu hỏi kiểm tra SRS.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {meanings.map((meaning, index) => {
            const isExpanded = !!expandedMeanings[meaning.id];
            const allQuestions = meaningQuestions[meaning.id] || [];
            const questions =
              sourceFilter === "ALL"
                ? allQuestions
                : allQuestions.filter(
                    (q) =>
                      normalizeBankQuestionSourceType(q.sourceType, q.status) === sourceFilter
                  );
            const isQuestionsLoading = !!loadingQuestions[meaning.id];

            return (
              <div
                key={meaning.id}
                className="rounded-xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs transition-all duration-200"
              >
                {/* Accordion Header */}
                <div
                  onClick={() => toggleExpand(meaning.id)}
                  className="p-4 flex items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-[#1c2936]/50 cursor-pointer select-none transition-colors border-b border-transparent data-[expanded=true]:border-slate-100 dark:data-[expanded=true]:border-slate-800"
                  data-expanded={isExpanded}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-6 h-6 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-bold font-mono flex items-center justify-center shrink-0">
                      #{meaning.sortOrder || index + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                          {meaning.meaning || "(Chưa có nghĩa)"}
                        </span>
                        {meaning.japaneseMeaning && (
                          <span className="text-xs font-japanese text-slate-500 dark:text-slate-400">
                            「{meaning.japaneseMeaning}」
                          </span>
                        )}
                      </div>
                      {meaning.description && (
                        <p className="text-xs text-slate-400 mt-0.5 line-clamp-1">
                          {meaning.description}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className={`text-[11px] font-mono font-medium px-2.5 py-0.5 rounded-full ${
                      questions.length > 0
                        ? "bg-[#5B8267]/12 text-[#3d654a] dark:bg-[#5B8267]/25 dark:text-[#b5dec0] border border-[#5B8267]/20 dark:border-[#7da78c]/45"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-400"
                    }`}>
                      {isQuestionsLoading ? "..." : `${questions.length} câu hỏi`}
                    </span>
                    {isExpanded ? (
                      <ChevronDown className="w-4 h-4 text-slate-400" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-slate-400" />
                    )}
                  </div>
                </div>

                {/* Accordion Content (Questions Table & Actions) */}
                {isExpanded && (
                  <div className="p-4 bg-slate-50/40 dark:bg-[#0e161e]/40 border-t border-slate-100 dark:border-slate-800/80 space-y-3">
                    {isQuestionsLoading ? (
                      <div className="py-6 text-center text-xs text-slate-400 animate-pulse">
                        Đang tải danh sách câu hỏi kiểm tra...
                      </div>
                    ) : questions.length === 0 ? (
                      <div className="py-8 text-center text-xs text-slate-400 space-y-3">
                        <HelpCircle className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
                        <p>
                          {sourceFilter !== "ALL" && allQuestions.length > 0
                            ? `Không có câu hỏi nào do ${
                                sourceFilter === "Ai" ? "AI tạo" : "Curator soạn"
                              } cho tầng ý nghĩa này.`
                            : "Chưa có câu hỏi trắc nghiệm nào cho tầng ý nghĩa này."}
                        </p>
                        {sourceFilter === "ALL" && (
                          <Link
                            href={`/curator/question-bank/create?unitId=${unit.id}&meaningId=${meaning.id}`}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#5B8267] hover:bg-[#4a6b54] rounded-lg shadow-xs transition-colors cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Tạo câu hỏi đầu tiên</span>
                          </Link>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {/* Questions List */}
                        <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
                          {questions.map((q) => {
                            const typeInfo = resolveQuestionType(q.questionTypeId, q.questionTypeCode);
                            const isDraft = q.status === "Draft";

                            return (
                              <div
                                key={q.id}
                                className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/60 dark:hover:bg-[#1c2936]/40 transition-colors"
                              >
                                {/* Left Info: Type badge & Question text */}
                                <div className="space-y-1.5 flex-1 min-w-0">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span
                                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border ${typeInfo.badgeBg} ${typeInfo.badgeText} ${typeInfo.badgeBorder}`}
                                    >
                                      {typeInfo.name}
                                    </span>
                                    {isDraft ? (
                                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-900/40">
                                        <Clock className="w-2.5 h-2.5" />
                                        Chờ duyệt (Nháp)
                                      </span>
                                    ) : (
                                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#5B8267]/12 dark:bg-[#5B8267]/25 text-[#3d654a] dark:text-[#b5dec0] border border-[#5B8267]/25 dark:border-[#7da78c]/45">
                                        <CheckCircle2 className="w-2.5 h-2.5" />
                                        Đã phê duyệt
                                      </span>
                                    )}
                                    <QuestionSourceBadge
                                      sourceType={q.sourceType}
                                      fallbackStatus={q.status}
                                      size="sm"
                                    />
                                    {q.mediaType && q.mediaType !== "NONE" && (
                                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 font-mono">
                                        {q.mediaType}
                                      </span>
                                    )}
                                  </div>

                                  <p className="font-japanese text-xs text-slate-800 dark:text-slate-200 leading-relaxed font-medium">
                                    {q.question}
                                  </p>

                                  {q.correctAnswer && (
                                    <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                                      <span className="font-semibold text-slate-600 dark:text-slate-300">Đáp án đúng:</span>
                                      <span className="font-japanese font-bold text-[#5B8267] dark:text-[#b5dec0]">
                                        {q.correctAnswer}
                                      </span>
                                    </div>
                                  )}
                                </div>

                                {/* Right Actions */}
                                <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                                  {/* Quick Approve for Draft */}
                                  {isDraft && (
                                    <button
                                      type="button"
                                      onClick={() => handleApprove(q.id, meaning.id)}
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#3d654a] dark:text-[#b5dec0] bg-[#5B8267]/12 dark:bg-[#5B8267]/25 hover:bg-[#5B8267]/20 dark:hover:bg-[#5B8267]/35 border border-[#5B8267]/25 dark:border-[#7da78c]/45 rounded-lg transition-colors cursor-pointer"
                                      title="Phê duyệt câu hỏi nháp"
                                    >
                                      <Check className="w-3.5 h-3.5" />
                                      <span>Duyệt</span>
                                    </button>
                                  )}

                                  {/* Edit/Detail Link */}
                                  <Link
                                    href={`/curator/question-bank/${q.id}`}
                                    className="p-1.5 text-slate-600 dark:text-slate-300 hover:text-[#5B8267] hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                                    title="Xem chi tiết & Chỉnh sửa"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                  </Link>

                                  {/* Delete Button */}
                                  <button
                                    type="button"
                                    onClick={() => setDeletingQuestion(q)}
                                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors cursor-pointer"
                                    title="Xóa câu hỏi"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {/* Bottom action bar of meaning */}
                        <div className="flex items-center justify-end pt-1">
                          <Link
                            href={`/curator/question-bank/create?unitId=${unit.id}&meaningId=${meaning.id}`}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#3d654a] dark:text-[#b5dec0] hover:text-[#233b2b] dark:hover:text-[#d9ebe0] bg-[#5B8267]/12 dark:bg-[#5B8267]/25 hover:bg-[#5B8267]/20 dark:hover:bg-[#5B8267]/35 rounded-lg transition-colors cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Thêm câu hỏi cho nghĩa #{meaning.sortOrder || index + 1} này</span>
                          </Link>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <QuestionDeleteModal
        question={deletingQuestion}
        isOpen={!!deletingQuestion}
        onClose={() => setDeletingQuestion(null)}
        onDeleted={handleDeleted}
      />
    </div>
  );
};
