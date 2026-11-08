"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { Pin, X, Film, Clock, Sparkles } from "lucide-react";
import { SubtitleCue, formatSecondsToTimestamp } from "./types";

interface PinOovModalProps {
  pinOovCue: SubtitleCue | null;
  videoTitle: string;
  selectedPinToken: string;
  selectedPinReading: string;
  selectedPinMeaning: string;
  selectedPinCategory: string;
  selectedPinPos: string;
  pinTagType: "Slang" | "Neologism" | "Dialect" | "Jargon";
  pinNuanceNote: string;
  onClose: () => void;
  onConfirm: () => void;
  onChangePinToken: (val: string) => void;
  onChangePinReading: (val: string) => void;
  onChangePinMeaning: (val: string) => void;
  onChangePinCategory: (val: string) => void;
  onChangePinPos: (val: string) => void;
  onChangePinTagType: (val: "Slang" | "Neologism" | "Dialect" | "Jargon") => void;
  onChangePinNuanceNote: (val: string) => void;
  onSelectTokenDetails: (token: {
    surface: string;
    reading?: string;
    meaning?: string;
    pos?: string;
  }) => void;
}

export function PinOovModal({
  pinOovCue,
  videoTitle,
  selectedPinToken,
  selectedPinReading,
  selectedPinMeaning,
  selectedPinCategory,
  selectedPinPos,
  pinTagType,
  pinNuanceNote,
  onClose,
  onConfirm,
  onChangePinToken,
  onChangePinReading,
  onChangePinMeaning,
  onChangePinCategory,
  onChangePinPos,
  onChangePinTagType,
  onChangePinNuanceNote,
  onSelectTokenDetails,
}: PinOovModalProps) {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!pinOovCue || !isMounted) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[99999] w-screen h-screen flex items-center justify-center p-4 overflow-hidden"
    >
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/70 backdrop-blur-xs transition-opacity duration-150 animate-in fade-in"
      />
      <div
        className="relative z-10 w-full max-w-xl max-h-[92vh] flex flex-col rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between shrink-0 bg-slate-50/50 dark:bg-[#111822]/50">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Pin className="w-4 h-4 fill-current" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Ghim từ vựng / Từ lóng (OOV) vào hàng đợi
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Trích xuất từ vựng và ngữ cảnh video để đưa vào quy trình thẩm định
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body (Scrollable) */}
        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto flex-1 min-h-0 text-xs">
          {/* Context Box */}
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#101822] border border-slate-200/80 dark:border-slate-800 space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap text-[11px]">
              <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300 font-medium truncate max-w-[280px]">
                <Film className="w-3.5 h-3.5 text-[#5B8267] shrink-0" />
                <span>{videoTitle || "Video hiện tại"}</span>
              </span>
              <span className="flex items-center gap-1 font-mono text-[#2E90D9] bg-[#2E90D9]/10 px-2 py-0.5 rounded-md font-semibold">
                <Clock className="w-3.5 h-3.5" />
                {formatSecondsToTimestamp(pinOovCue.startTime)} →{" "}
                {formatSecondsToTimestamp(pinOovCue.endTime)}
              </span>
            </div>

            <div className="pt-1 border-t border-slate-200/60 dark:border-slate-800/60">
              <div
                className="font-japanese text-sm sm:text-base font-bold text-slate-900 dark:text-white furigana-line"
                style={{ lineHeight: 2.1 }}
                dangerouslySetInnerHTML={{ __html: pinOovCue.furiganaHtml }}
              />
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 italic">
                {pinOovCue.vietnameseMeaning}
              </p>
            </div>
          </div>

          {/* 1-Click Token Selector Chips */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>1-Chạm: Chọn từ trong câu để tự động điền</span>
            </label>
            <div className="flex items-center gap-1.5 flex-wrap p-2 rounded-xl bg-slate-100/70 dark:bg-[#0e161e] border border-slate-200 dark:border-slate-800">
              {pinOovCue.bunsetsuList
                .flatMap((b) => b.tokens)
                .map((tok, idx) => {
                  const isSelected = selectedPinToken === tok.surface;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        let pos = "noun";
                        if (tok.pos?.includes("動詞")) pos = "godan_verb";
                        else if (tok.pos?.includes("形容詞")) pos = "i_adjective";

                        onSelectTokenDetails({
                          surface: tok.surface,
                          reading: tok.furigana || tok.surface,
                          meaning: tok.meaningVi,
                          pos,
                        });
                      }}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer border ${
                        isSelected
                          ? "bg-[#5B8267] text-white border-[#5B8267] shadow-xs scale-105"
                          : "bg-white dark:bg-[#151f28] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-[#5B8267]/50 hover:bg-slate-50 dark:hover:bg-slate-800"
                      }`}
                    >
                      <span className="font-japanese font-bold">{tok.surface}</span>
                      {tok.furigana && tok.furigana !== tok.surface && (
                        <span className="text-[10px] opacity-75 font-japanese">
                          ({tok.furigana})
                        </span>
                      )}
                    </button>
                  );
                })}
            </div>
          </div>

          {/* Target Word & Reading Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                Mặt chữ từ vựng (Surface) <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={selectedPinToken}
                onChange={(e) => onChangePinToken(e.target.value)}
                placeholder="Ví dụ: エモい, 沼る..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e161e] font-japanese font-bold text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                Cách đọc (Furigana / Hiragana)
              </label>
              <input
                type="text"
                value={selectedPinReading}
                onChange={(e) => onChangePinReading(e.target.value)}
                placeholder="Ví dụ: えもい, ぬまる..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e161e] font-japanese text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#5B8267]"
              />
            </div>
          </div>

          {/* Tag Type & POS */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                Phân loại OOV
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {[
                  { id: "Slang", label: "🔥 Từ lóng (Slang)" },
                  { id: "Neologism", label: "✨ Từ mới nổi" },
                  { id: "Dialect", label: "🗾 Phương ngữ" },
                  { id: "Jargon", label: "💼 Chuyên ngành" },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangePinTagType(opt.id as any)}
                    className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold transition-all border text-left cursor-pointer ${
                      pinTagType === opt.id
                        ? "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/40"
                        : "bg-slate-50 dark:bg-[#111822] text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                Từ loại (Part of Speech)
              </label>
              <select
                value={selectedPinPos}
                onChange={(e) => onChangePinPos(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#5B8267]"
              >
                <option value="noun">Danh từ (名詞)</option>
                <option value="godan_verb">Động từ nhóm 1 (五段動詞)</option>
                <option value="ichidan_verb">Động từ nhóm 2 (一段動詞)</option>
                <option value="suru_verb">Động từ Suru (サ変動詞)</option>
                <option value="i_adjective">Tính từ đuôi -i (い形容詞)</option>
                <option value="na_adjective">Tính từ đuôi -na (な形容詞)</option>
                <option value="adverb">Phó từ (副詞)</option>
                <option value="expression">Quán ngữ / Cụm từ (慣用句)</option>
              </select>

              <div className="pt-2">
                <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                  Chủ đề tri thức
                </label>
                <select
                  value={selectedPinCategory}
                  onChange={(e) => onChangePinCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#5B8267] mt-1"
                >
                  <option value="anime">Anime &amp; Hoạt họa</option>
                  <option value="gaming">Gaming &amp; E-Sports</option>
                  <option value="vlog">Đời sống &amp; Vlog</option>
                  <option value="it_tech">Công nghệ (IT)</option>
                  <option value="business">Kinh doanh &amp; Thương mại</option>
                  <option value="news">Tin tức &amp; Thời sự</option>
                  <option value="music">Âm nhạc &amp; Nghệ thuật</option>
                </select>
              </div>
            </div>
          </div>

          {/* Meaning Input */}
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
              Nghĩa tiếng Việt sơ bộ
            </label>
            <input
              type="text"
              value={selectedPinMeaning}
              onChange={(e) => onChangePinMeaning(e.target.value)}
              placeholder="Ghi nhận nghĩa ban đầu của từ trong ngữ cảnh này..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#5B8267]"
            />
          </div>

          {/* Nuance Note Input */}
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
              Ghi chú sắc thái ngữ cảnh (Dành cho Curator thẩm định)
            </label>
            <textarea
              rows={2}
              value={pinNuanceNote}
              onChange={(e) => onChangePinNuanceNote(e.target.value)}
              placeholder="Ví dụ: Từ này dùng với ngữ khí trẻ trung, mang nghĩa phóng đại, hay gặp trong giới otaku..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#5B8267] resize-none"
            />
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 sm:p-5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-[#111822]/70 flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer min-h-[44px]"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#5B8267] hover:bg-[#4a6b54] text-white text-xs sm:text-sm font-bold shadow-md hover:shadow transition-all cursor-pointer min-h-[44px]"
          >
            <Pin className="w-4 h-4 fill-current" />
            <span>Lưu vào Hàng đợi OOV</span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
