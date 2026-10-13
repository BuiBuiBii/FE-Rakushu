"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  X,
  BookOpen,
  Volume2,
  Video,
  Flame,
  CheckCircle2,
  Tag,
  Info,
  Edit3,
  Hash,
  Sparkles,
} from "lucide-react";
import { CustomDictionaryEntry, JapanesePartOfSpeech } from "@/types/curator";
import { INITIAL_CATEGORIES_DATA } from "@/services/curator-categories-data";

interface DictionaryWordDetailModalProps {
  isOpen: boolean;
  entry: CustomDictionaryEntry | null;
  onClose: () => void;
  onEdit?: (entry: CustomDictionaryEntry) => void;
}

const POS_LABELS: Record<JapanesePartOfSpeech, { label: string; short: string }> = {
  i_adjective: { label: "Tính từ đuôi い (形容詞)", short: "Tính từ -い" },
  na_adjective: { label: "Tính từ đuôi な (形容動詞)", short: "Tính từ -な" },
  noun: { label: "Danh từ (名詞)", short: "Danh từ" },
  godan_verb: { label: "Động từ ngũ đoạn - Nhóm 1 (五段動詞)", short: "Động từ N1" },
  ichidan_verb: { label: "Động từ nhất đoạn - Nhóm 2 (一段動詞)", short: "Động từ N2" },
  suru_verb: { label: "Động từ nhóm 3 (サ変動詞)", short: "Động từ N3" },
  adverb: { label: "Phó từ (副詞)", short: "Phó từ" },
  interjection: { label: "Thán từ / Cảm thán (感動詞)", short: "Thán từ" },
  slang_phrase: { label: "Cụm tiếng lóng (スラング・連語)", short: "Slang" },
  other: { label: "Khác", short: "Khác" },
};

export function DictionaryWordDetailModal({
  isOpen,
  entry,
  onClose,
  onEdit,
}: DictionaryWordDetailModalProps) {
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isOpen || !entry || !isMounted) return null;

  const posInfo = POS_LABELS[entry.partOfSpeech] || {
    label: "Khác",
    short: "Khác",
  };

  const currentCategory = INITIAL_CATEGORIES_DATA.find(
    (c) => c.code === entry.categoryCode
  );

  const isArchived = entry.status === "archived";

  const handlePlayAudio = () => {
    setIsPlayingAudio(true);
    setTimeout(() => setIsPlayingAudio(false), 1200);
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="word-detail-title"
      className="fixed inset-0 z-[9999] w-screen h-screen flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
    >
      {/* Click outside to close - full screen backdrop blur without leaks */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
        onClick={onClose}
      />

      {/* Modal Dialog Card */}
      <div className="relative w-full max-w-2xl bg-white dark:bg-[#131c24] rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xl flex flex-col max-h-[92vh] overflow-hidden z-10 animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200/80 dark:border-slate-800/80 flex items-center justify-between bg-slate-50/70 dark:bg-slate-900/40 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#5B8267]/15 text-[#5B8267] dark:text-[#a3c4ad] flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="word-detail-title"
                className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2"
              >
                <span>Chi tiết từ vựng</span>
                <span className="font-japanese text-sm px-2 py-0.5 rounded-lg bg-[#5B8267]/10 text-[#5B8267] dark:text-[#a3c4ad] font-bold">
                  「{entry.token}」
                </span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Mã mục từ: <span className="font-mono">{entry.id}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng chi tiết"
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-slate-800 dark:text-slate-200">
          {/* 1. Header Word Card */}
          <div className="p-5 sm:p-6 rounded-2xl bg-gradient-to-br from-slate-50 to-emerald-50/30 dark:from-slate-900/60 dark:to-emerald-950/20 border border-slate-200/90 dark:border-slate-800 space-y-4">
            {/* Top row: Word identity (Kanji, Furigana, Romaji, Audio) + Lookup count & Status badges (aligned & level) */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200/60 dark:border-slate-800">
              <div className="flex items-center gap-2.5 sm:gap-3 flex-wrap">
                <h1 className="font-japanese font-black text-3xl sm:text-4xl text-slate-900 dark:text-white tracking-normal leading-none">
                  {entry.token}
                </h1>
                {entry.reading && entry.reading !== entry.token && (
                  <span className="font-japanese text-base sm:text-lg font-bold text-[#5B8267] dark:text-[#a3c4ad]">
                    【{entry.reading}】
                  </span>
                )}
                <span className="text-xs font-mono text-slate-400 font-medium">
                  {entry.romaji}
                </span>
                <button
                  type="button"
                  onClick={handlePlayAudio}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer h-8 ${
                    isPlayingAudio
                      ? "bg-[#5B8267] text-white shadow-xs"
                      : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:text-[#5B8267] border border-slate-200 dark:border-slate-700 shadow-2xs"
                  }`}
                  title="Phát âm từ vựng"
                >
                  <Volume2 className={`w-3.5 h-3.5 ${isPlayingAudio ? "animate-bounce" : ""}`} />
                  <span>{isPlayingAudio ? "Đang phát..." : "Phát âm"}</span>
                </button>
              </div>

              {/* Status and Metric Badges - Đồng bộ h-8 và căn bằng hàng với bên trái */}
              <div className="flex items-center gap-2 flex-wrap shrink-0">
                <span
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-amber-500/15 text-[#E8A33D] border border-amber-500/25 h-8"
                  title={`${entry.lookupCount} lượt tra cứu`}
                >
                  <Flame className="w-3.5 h-3.5 fill-current" />
                  <span>{entry.lookupCount} lượt tra cứu</span>
                </span>

                {isArchived ? (
                  <span className="inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-200 dark:bg-slate-800 text-slate-500 h-8">
                    Đã lưu trữ
                  </span>
                ) : (
                  <span className="inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-bold bg-[#5B8267]/10 text-[#5B8267] dark:text-[#7da78c] border border-[#5B8267]/20 h-8">
                    ● Hoạt động
                  </span>
                )}
              </div>
            </div>

            {/* Linguistic Classification Badges */}
            <div className="flex items-center gap-2 flex-wrap">
              {currentCategory && (
                <span
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-white shadow-2xs h-7"
                  style={{ backgroundColor: currentCategory.badgeColor }}
                >
                  <span>{currentCategory.icon}</span>
                  <span>{currentCategory.nameVi}</span>
                </span>
              )}

              <span className="inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 h-7">
                {posInfo.label}
              </span>

              {entry.knowledgeType === "grammar_pattern" ? (
                <span className="inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-bold bg-[#E8A33D]/15 text-[#E8A33D] border border-[#E8A33D]/30 h-7">
                  Mẫu ngữ pháp
                </span>
              ) : entry.knowledgeType === "idiom" ? (
                <span className="inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-bold bg-purple-500/15 text-purple-600 dark:text-purple-400 border border-purple-500/25 h-7">
                  Thành ngữ & Quán dụng ngữ
                </span>
              ) : entry.knowledgeType === "slang" ? (
                <span className="inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-bold bg-pink-500/15 text-pink-600 dark:text-pink-400 border border-pink-500/25 h-7">
                  Tiếng lóng & Slang
                </span>
              ) : (
                <span className="inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-500/10 text-[#5B8267] dark:text-[#a3c4ad] border border-emerald-500/20 h-7">
                  Từ vựng thông dụng
                </span>
              )}

              {entry.jlptEquivalent && entry.jlptEquivalent !== "none" && (
                <span className="inline-flex items-center px-2.5 py-1.5 rounded-xl text-xs font-bold font-mono bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/25 h-7">
                  JLPT {entry.jlptEquivalent}
                </span>
              )}
            </div>
          </div>

          {/* 2. Meaning & Definitions */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-[#5B8267]" />
              <span>Định nghĩa & Ý nghĩa tiếng Việt</span>
            </h3>

            <div className="p-4 rounded-xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 space-y-3 shadow-2xs">
              <div>
                <span className="text-[11px] font-bold text-[#5B8267] uppercase tracking-wide">
                  Nghĩa chính:
                </span>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-0.5 leading-relaxed">
                  {entry.vietnameseMeaning}
                </p>
              </div>

              {entry.additionalMeanings && entry.additionalMeanings.length > 0 && (
                <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">
                    Các nghĩa bổ sung:
                  </span>
                  <div className="space-y-1 pl-3 border-l-2 border-[#5B8267]/30">
                    {entry.additionalMeanings.map((meaning, idx) => (
                      <p key={idx} className="text-xs text-slate-700 dark:text-slate-300">
                        {idx + 2}. {meaning}
                      </p>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* 3. Tags & Topics */}
          {entry.tags && entry.tags.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-[#5B8267]" />
                <span>Chủ đề & Nhãn từ vựng (Tags)</span>
              </h3>
              <div className="flex items-center gap-2 flex-wrap">
                {entry.tags.map((t) => (
                  <span
                    key={t}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700"
                  >
                    <Hash className="w-3 h-3 text-[#5B8267]" />
                    <span>{t}</span>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* 4. Context & Real-world Video Examples */}
          {entry.examples && entry.examples.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Video className="w-3.5 h-3.5 text-[#5B8267]" />
                <span>Ngữ cảnh xuất hiện & Mẫu câu ví dụ</span>
              </h3>

              <div className="space-y-3">
                {entry.examples.map((ex, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-xl bg-slate-50/80 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 space-y-2.5"
                  >
                    {/* Japanese Sentence */}
                    <p className="font-japanese text-sm text-slate-800 dark:text-slate-100 leading-[2.0]">
                      {ex.sentenceJa.split(entry.token).map((part, i, arr) => (
                        <React.Fragment key={i}>
                          {part}
                          {i < arr.length - 1 && (
                            <mark className="bg-[#5B8267]/20 text-[#5B8267] dark:text-[#a3c4ad] font-bold px-1.5 py-0.5 rounded mx-0.5">
                              {entry.token}
                            </mark>
                          )}
                        </React.Fragment>
                      ))}
                    </p>

                    {/* Vietnamese Translation */}
                    <p className="text-xs text-slate-600 dark:text-slate-300 italic border-l-2 border-[#5B8267] pl-2.5">
                      &quot;{ex.sentenceVi}&quot;
                    </p>

                    {/* Video Source & Timestamp */}
                    {ex.sourceTitle && (
                      <div className="flex items-center justify-between text-xs text-slate-400 pt-2 border-t border-slate-200/50 dark:border-slate-800">
                        <div className="flex items-center gap-1.5 truncate max-w-sm" title={ex.sourceTitle}>
                          <Video className="w-3.5 h-3.5 text-[#5B8267] shrink-0" />
                          <span className="truncate">{ex.sourceTitle}</span>
                        </div>
                        {ex.timestamp && (
                          <span className="font-mono text-xs font-bold text-[#5B8267] dark:text-[#7da78c] shrink-0">
                            {ex.timestamp}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 5. Nuance & Usage Notes */}
          {entry.nuanceNotes && (
            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5 text-[#5B8267]" />
                <span>Sắc thái ngôn ngữ & Lưu ý khi sử dụng</span>
              </h3>
              <div className="p-3.5 rounded-xl bg-amber-500/10 dark:bg-amber-950/20 border border-amber-500/25 text-xs text-amber-900 dark:text-amber-200 leading-relaxed flex items-start gap-2.5">
                <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <span>{entry.nuanceNotes}</span>
              </div>
            </div>
          )}

          {/* 6. System & Curation Metadata */}
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/40 border border-slate-200/70 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <span className="text-slate-400 block text-[11px]">Người thẩm định</span>
              <span className="font-semibold text-slate-700 dark:text-slate-300">{entry.curatedBy}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">Ngày phê duyệt</span>
              <span className="font-semibold text-slate-700 dark:text-slate-300">{entry.curatedAt}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">Số video chứa từ</span>
              <span className="font-semibold text-slate-700 dark:text-slate-300">{entry.occurrences} video</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">Chỉ mục FTS5</span>
              <span className="font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Đã đồng bộ</span>
              </span>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-3.5 border-t border-slate-200/80 dark:border-slate-800/80 bg-slate-50/95 dark:bg-slate-900/90 backdrop-blur-md flex items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-slate-500 dark:text-slate-400 hidden sm:block">
            <span>Mục từ đã được nạp và hoạt động trong từ điển</span>
          </div>

          <div className="flex items-center gap-2.5 ml-auto">
            {onEdit && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEdit(entry);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Chỉnh sửa thông tin từ</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#5B8267] hover:bg-[#476852] text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
            >
              <span>Đóng</span>
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
