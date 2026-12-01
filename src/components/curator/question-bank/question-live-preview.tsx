"use client";

import React from "react";
import {
  Film,
  Headphones,
  BookOpen,
  Keyboard,
  Clock,
  CheckCircle2,
  HelpCircle,
  Sparkles,
  Volume2,
} from "lucide-react";
import {
  resolveQuestionType,
  isTypingQuestionType,
  SrsQuestionTypeInfo,
} from "@/types/question-bank";
import { SelectedMediaPreview } from "./selected-media-preview";
import { RichTextViewer } from "@/components/ui/rich-text-viewer";
import { cn } from "@/lib/utils";

interface QuestionLivePreviewProps {
  questionTypeId: string;
  typeInfoOverride?: SrsQuestionTypeInfo;
  questionText: string;
  choices: { id: string; text: string }[];
  correctAnswer: string;
  explanation: string;
  selectedUnit?: any;
  meaningText?: string;
  mediaType: string;
  mediaUrl: string;
  mediaMetadata: any;
  onClearMedia?: () => void;
  onUseClozeSentence?: (cloze: string) => void;
}

export function QuestionLivePreview({
  questionTypeId,
  typeInfoOverride,
  questionText,
  choices,
  correctAnswer,
  explanation,
  selectedUnit,
  meaningText,
  mediaType,
  mediaUrl,
  mediaMetadata,
  onClearMedia,
  onUseClozeSentence,
}: QuestionLivePreviewProps) {
  const typeInfo = typeInfoOverride ?? resolveQuestionType(questionTypeId);
  const isAudioDictation = typeInfo.code === "AUDIO_DICTATION";
  const isVideoCloze = typeInfo.code === "VIDEO_CLOZE";
  const isMultipleChoice = !isTypingQuestionType(typeInfo);

  const hasMedia =
    (mediaType === "VIDEO" || mediaType === "AUDIO") && Boolean(mediaUrl);

  return (
    <div className="space-y-4">
      {/* ── 1. Thẻ từ vựng mục tiêu đã chọn ─────────────────────────────────── */}
      <div className="p-4 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 shadow-xs space-y-2">
        <span className="text-[11px] uppercase tracking-wider font-bold text-slate-500 dark:text-slate-400 flex items-center justify-between">
          <span>Từ vựng mục tiêu kiểm tra</span>
          {selectedUnit && (
            <span className="text-emerald-600 dark:text-emerald-400 font-semibold text-[10px]">
              ✓ Đã liên kết
            </span>
          )}
        </span>

        {selectedUnit ? (
          <div>
            <div className="flex items-baseline gap-2 flex-wrap">
              <h4 className="font-japanese text-lg font-bold text-slate-900 dark:text-slate-50">
                {selectedUnit.expression || selectedUnit.reading}
              </h4>
              {selectedUnit.reading && selectedUnit.expression !== selectedUnit.reading && (
                <span className="text-xs text-slate-500 font-japanese">
                  ({selectedUnit.reading})
                </span>
              )}
            </div>
            {meaningText && (
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                — {meaningText}
              </p>
            )}
          </div>
        ) : (
          <p className="text-xs text-slate-400 italic">
            Chưa chọn từ vựng mục tiêu ở cột bên trái.
          </p>
        )}
      </div>

      {/* ── 2. Trình phát Player Media xem trước (nếu là Video hoặc Audio) ── */}
      {(isVideoCloze || isAudioDictation) && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-wider font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              {isVideoCloze ? (
                <>
                  <Film className="w-3.5 h-3.5 text-[#5B8267]" />
                  <span>Phát video đoạn cắt</span>
                </>
              ) : (
                <>
                  <Headphones className="w-3.5 h-3.5 text-[#5B8267]" />
                  <span>Phát audio âm thanh</span>
                </>
              )}
            </span>
          </div>

          {hasMedia ? (
            <SelectedMediaPreview
              mediaType={isVideoCloze ? "VIDEO" : "AUDIO"}
              mediaUrl={mediaUrl}
              mediaMetadata={mediaMetadata}
              onClear={onClearMedia || (() => {})}
              onUseClozeSentence={onUseClozeSentence}
            />
          ) : (
            <div className="p-4 rounded-2xl bg-white dark:bg-[#151f28] border border-dashed border-slate-200 dark:border-slate-800 text-center space-y-1">
              <p className="text-xs text-slate-400">
                Chưa chọn đoạn video/audio ở cột bên trái.
              </p>
              <p className="text-[11px] text-slate-400/80">
                Khi chọn 1 đoạn trích, player xem trước sẽ hiển thị tại đây.
              </p>
            </div>
          )}
        </div>
      )}

      {/* ── 3. Thẻ Mô phỏng câu hỏi thực tế (SRS Quiz Live Simulator) ──────── */}
      <div className="p-5 rounded-3xl bg-white dark:bg-[#151f28] border-2 border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        {/* Header Preview */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#5B8267] animate-pulse" />
            <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
              Mô phỏng hiển thị cho người học
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#5B8267]/15 text-[#5B8267]">
              {typeInfo.name}
            </span>
            {typeInfo.expectedDurationSeconds && (
              <span className="text-[10px] font-mono text-slate-400 flex items-center gap-0.5">
                <Clock className="w-3 h-3 text-[#5B8267]" />
                {typeInfo.expectedDurationSeconds}s
              </span>
            )}
          </div>
        </div>

        {/* Nội dung câu hỏi (Question Prompt) */}
        <div className="space-y-1">
          <span className="text-[10px] uppercase font-bold text-slate-400">
            Nội dung đề bài
          </span>
          {questionText.trim() ? (
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#18232e] border border-slate-200 dark:border-slate-700/80 font-japanese text-sm leading-relaxed text-slate-900 dark:text-slate-100">
              {questionText.includes("( ? )") || questionText.includes("(?)") ? (
                <>
                  {questionText
                    .split(/(?:\(\s*\?\s*\))/g)
                    .map((part, i, arr) => (
                      <React.Fragment key={i}>
                        {part}
                        {i < arr.length - 1 && (
                          <span className="inline-block px-2 py-0.5 mx-1 font-bold rounded-lg bg-[#5B8267]/20 text-[#5B8267] border border-[#5B8267]/40 shadow-xs">
                            ( ? )
                          </span>
                        )}
                      </React.Fragment>
                    ))}
                </>
              ) : (
                questionText
              )}
            </div>
          ) : (
            <div className="p-3.5 rounded-2xl bg-slate-50/50 dark:bg-slate-900/30 border border-dashed border-slate-200 dark:border-slate-800 text-xs text-slate-400 italic">
              (Chưa nhập nội dung đề bài ở cột trái...)
            </div>
          )}
        </div>

        {/* Các phương án lựa chọn hoặc ô gõ */}
        {isMultipleChoice ? (
          <div className="space-y-2">
            <span className="text-[10px] uppercase font-bold text-slate-400">
              Phương án trả lời (A, B, C, D)
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {choices.slice(0, 4).map((c, idx) => {
                const isCorrect =
                  correctAnswer.trim().toUpperCase() === c.id.trim().toUpperCase() ||
                  (c.text.trim() !== "" &&
                    correctAnswer.trim().toLowerCase() === c.text.trim().toLowerCase());

                return (
                  <div
                    key={idx}
                    className={cn(
                      "flex items-center gap-2 p-2.5 rounded-xl border transition-all text-xs",
                      isCorrect
                        ? "bg-[#5B8267]/15 border-[#5B8267] text-slate-900 dark:text-slate-100 font-semibold ring-1 ring-[#5B8267]/30"
                        : "bg-slate-50 dark:bg-[#18232e] border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300"
                    )}
                  >
                    <span
                      className={cn(
                        "w-6 h-6 rounded-lg text-xs font-bold flex items-center justify-center shrink-0",
                        isCorrect
                          ? "bg-[#5B8267] text-white shadow-xs"
                          : "bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300"
                      )}
                    >
                      {c.id}
                    </span>
                    <span className="font-japanese truncate">
                      {c.text.trim() || `(Chưa nhập ${c.id})`}
                    </span>
                    {isCorrect && (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#5B8267] ml-auto shrink-0" />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="space-y-1.5">
            <span className="text-[10px] uppercase font-bold text-slate-400">
              Đáp án chính xác
            </span>
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800 text-xs font-japanese text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{correctAnswer.trim() || "(Chưa nhập đáp án đúng)"}</span>
            </div>
          </div>
        )}

        {/* Giải thích ngữ pháp */}
        {explanation.trim() && (
          <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
            <span className="text-[10px] uppercase font-bold text-slate-400">
              Giải thích ngữ pháp
            </span>
            <div className="bg-slate-50 dark:bg-[#18232e] p-3 rounded-xl border border-slate-200/60 dark:border-slate-800/80">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#5B8267] dark:text-emerald-400 mb-1">
                <span>💡 Phân tích đáp án:</span>
              </div>
              <RichTextViewer content={explanation} stripLinks compact />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
