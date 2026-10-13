"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  X,
  Sparkles,
  Plus,
  Tag,
  Info,
  Check,
  BookOpen,
  Film,
} from "lucide-react";
import {
  OovCandidate,
  JapanesePartOfSpeech,
} from "@/types/curator";
import { cn } from "@/lib/utils";

interface OovManualModalProps {
  isOpen: boolean;
  initialToken?: string;
  initialContextJa?: string;
  initialContextVi?: string;
  initialVideoTitle?: string;
  onClose: () => void;
  onSubmit: (newCandidate: OovCandidate) => void;
}

const POS_OPTIONS: { value: JapanesePartOfSpeech; label: string }[] = [
  { value: "i_adjective", label: "Tính từ đuôi い (形容詞)" },
  { value: "na_adjective", label: "Tính từ đuôi な (形容動詞)" },
  { value: "noun", label: "Danh từ (名詞)" },
  { value: "godan_verb", label: "Động từ ngũ đoạn - Nhóm 1 (五段動詞)" },
  { value: "ichidan_verb", label: "Động từ nhất đoạn - Nhóm 2 (一段動詞)" },
  { value: "suru_verb", label: "Động từ nhóm 3 (サ変動詞)" },
  { value: "adverb", label: "Phó từ (副詞)" },
  { value: "interjection", label: "Thán từ / Cảm thán (感動詞)" },
  { value: "slang_phrase", label: "Cụm tiếng lóng (スラング・連語)" },
  { value: "other", label: "Khác" },
];

const PRESET_TAGS = [
  "Slang",
  "Gen Z",
  "Net-slang",
  "Anime",
  "Đời thường",
  "Kansai-ben",
  "Otaku",
  "Gaming",
];

export function OovManualModal({
  isOpen,
  initialToken = "",
  initialContextJa = "",
  initialContextVi = "",
  initialVideoTitle = "",
  onClose,
  onSubmit,
}: OovManualModalProps) {
  const [token, setToken] = useState("");
  const [dictionaryForm, setDictionaryForm] = useState("");
  const [reading, setReading] = useState("");
  const [romaji, setRomaji] = useState("");
  const [partOfSpeech, setPartOfSpeech] = useState<JapanesePartOfSpeech>("slang_phrase");
  const [vietnameseMeaning, setVietnameseMeaning] = useState("");
  const [tags, setTags] = useState<string[]>(["Slang"]);
  const [newTagInput, setNewTagInput] = useState("");
  const [nuanceNotes, setNuanceNotes] = useState("");

  // Context sentence
  const [sentenceJa, setSentenceJa] = useState("");
  const [sentenceVi, setSentenceVi] = useState("");
  const [videoTitle, setVideoTitle] = useState("");

  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setToken(initialToken);
      setDictionaryForm(initialToken);
      setReading("");
      setRomaji("");
      setPartOfSpeech("slang_phrase");
      setVietnameseMeaning("");
      setTags(["Slang"]);
      setNewTagInput("");
      setNuanceNotes("");
      setSentenceJa(initialContextJa);
      setSentenceVi(initialContextVi);
      setVideoTitle(initialVideoTitle || "Video người dùng tải lên");
      setFormError(null);
    }
  }, [isOpen, initialToken, initialContextJa, initialContextVi, initialVideoTitle]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const [isMounted, setIsMounted] = useState(false);
  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isOpen || !isMounted) return null;

  const handleAddTag = (tagToAdd: string) => {
    const trimmed = tagToAdd.trim();
    if (trimmed && !tags.includes(trimmed)) {
      setTags([...tags, trimmed]);
    }
    setNewTagInput("");
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter((t) => t !== tagToRemove));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!token.trim()) {
      setFormError("Vui lòng nhập từ gốc tiếng Nhật");
      return;
    }
    if (!reading.trim()) {
      setFormError("Vui lòng nhập cách đọc (Hiragana/Katakana)");
      return;
    }
    if (!vietnameseMeaning.trim()) {
      setFormError("Vui lòng nhập định nghĩa tiếng Việt chuẩn");
      return;
    }

    const newCandidate: OovCandidate = {
      id: `manual_${Date.now()}`,
      token: token.trim(),
      dictionaryForm: (dictionaryForm.trim() || token.trim()),
      reading: reading.trim(),
      romaji: romaji.trim(),
      partOfSpeech,
      vietnameseMeaning: vietnameseMeaning.trim(),
      confidenceScore: 1.0,
      confidenceLevel: "high",
      occurrences: 1,
      status: "approved",
      videoId: `vid_manual_${Date.now()}`,
      videoTitle: videoTitle.trim() || "Thêm thủ công từ Curator",
      videoChannel: "Curator Manual Entry",
      context: {
        sentenceJa: sentenceJa.trim() || `${token}の使い方の例。`,
        sentenceVi: sentenceVi.trim() || `Ví dụ cách dùng từ ${token}.`,
        targetToken: token.trim(),
        timestamp: "00:00",
        timeInSeconds: 0,
      },
      tags,
      nuanceNotes: nuanceNotes.trim(),
      curatedBy: "Linguistics Curator",
      curatedAt: new Date().toISOString(),
      detectionMethod: "MANUAL_INPUT",
    };

    onSubmit(newCandidate);
    onClose();
  };

  return createPortal(
    <div className="fixed inset-0 z-[9999] w-screen h-screen flex items-center justify-center p-4 overflow-y-auto">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* Modal Dialog */}
      <div className="relative w-full max-w-2xl max-h-[90vh] bg-white dark:bg-[#0e161e] rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200 z-10">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#5B8267]/10 flex items-center justify-center text-[#5B8267]">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Thêm từ vựng thủ công vào tri thức
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Theo luồng Flow 4: Nhập trực tiếp từ mới phát hiện trong phụ đề video
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200/50 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Container */}
        <form onSubmit={handleSubmit} className="flex-1 min-h-0 flex flex-col overflow-hidden">
          {/* Scrollable Form Body */}
          <div className="flex-1 min-h-0 overflow-y-auto p-6 space-y-4">
            {formError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center gap-2">
              <Info className="w-4 h-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {/* Row 1: Token & Lemma */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Từ gốc bóc tách (Surface) *
              </label>
              <input
                type="text"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="Ví dụ: チルい, 推し"
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 font-japanese text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40 focus:border-[#5B8267]"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Dạng nguyên thể (Lemma / Thể từ điển)
              </label>
              <input
                type="text"
                value={dictionaryForm}
                onChange={(e) => setDictionaryForm(e.target.value)}
                placeholder="Ví dụ: チルい, 推す"
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 font-japanese text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40 focus:border-[#5B8267]"
              />
            </div>
          </div>

          {/* Row 2: Reading & Romaji */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Cách đọc (Hiragana / Katakana) *
              </label>
              <input
                type="text"
                value={reading}
                onChange={(e) => setReading(e.target.value)}
                placeholder="Ví dụ: ちるい, おし"
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 font-japanese text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40 focus:border-[#5B8267]"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Phiên âm Romaji
              </label>
              <input
                type="text"
                value={romaji}
                onChange={(e) => setRomaji(e.target.value)}
                placeholder="Ví dụ: chirui, oshi"
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 font-mono text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40 focus:border-[#5B8267]"
              />
            </div>
          </div>

          {/* Row 3: Part of Speech */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Từ loại (Part of Speech) *
            </label>
            <select
              value={partOfSpeech}
              onChange={(e) => setPartOfSpeech(e.target.value as JapanesePartOfSpeech)}
              className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40 focus:border-[#5B8267]"
            >
              {POS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Vietnamese Meaning */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Nghĩa tiếng Việt chuẩn *
            </label>
            <textarea
              rows={2}
              value={vietnameseMeaning}
              onChange={(e) => setVietnameseMeaning(e.target.value)}
              placeholder="Nhập nghĩa dịch tiếng Việt chuẩn xác nhất..."
              className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40 focus:border-[#5B8267] resize-none"
              required
            />
          </div>

          {/* Context Sentence */}
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/40 border border-slate-200/80 dark:border-slate-800 space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300">
              <Film className="w-3.5 h-3.5 text-[#5B8267]" />
              <span>Ngữ cảnh câu phụ đề trong video</span>
            </div>
            <input
              type="text"
              value={sentenceJa}
              onChange={(e) => setSentenceJa(e.target.value)}
              placeholder="Câu tiếng Nhật mẫu (vd: このカフェ、めっちゃチルいよね。)"
              className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-japanese text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40"
            />
            <input
              type="text"
              value={sentenceVi}
              onChange={(e) => setSentenceVi(e.target.value)}
              placeholder="Câu dịch tiếng Việt mẫu"
              className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40"
            />
            <input
              type="text"
              value={videoTitle}
              onChange={(e) => setVideoTitle(e.target.value)}
              placeholder="Tên video nguồn (tùy chọn)"
              className="w-full h-8 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] text-slate-600 dark:text-slate-400 focus:outline-none focus:ring-1 focus:ring-[#5B8267]/40"
            />
          </div>

          {/* Tags */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5 text-slate-400" />
              <span>Nhãn phân loại (Tags)</span>
            </label>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {tags.map((t) => (
                <span
                  key={t}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#5B8267]/10 text-[#5B8267] text-xs font-semibold"
                >
                  #{t}
                  <button
                    type="button"
                    onClick={() => handleRemoveTag(t)}
                    className="hover:text-rose-500 transition-colors"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
            <div className="flex flex-wrap gap-1 mb-2">
              {PRESET_TAGS.map((pt) => (
                <button
                  type="button"
                  key={pt}
                  onClick={() => handleAddTag(pt)}
                  disabled={tags.includes(pt)}
                  className="px-2 py-0.5 rounded text-[11px] font-medium border border-slate-200 dark:border-slate-700 hover:border-[#5B8267] disabled:opacity-40 transition-colors"
                >
                  +{pt}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={newTagInput}
                onChange={(e) => setNewTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddTag(newTagInput);
                  }
                }}
                placeholder="Nhập tag khác..."
                className="flex-1 h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 text-xs focus:outline-none focus:ring-1 focus:ring-[#5B8267]"
              />
              <button
                type="button"
                onClick={() => handleAddTag(newTagInput)}
                className="px-3 h-9 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Thêm tag
              </button>
            </div>
          </div>

          {/* Ghi chú sắc thái */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 text-slate-400" />
              <span>Ghi chú sắc thái bản xứ (native_note)</span>
            </label>
            <textarea
              rows={2}
              value={nuanceNotes}
              onChange={(e) => setNuanceNotes(e.target.value)}
              placeholder="Ghi chú ngữ cảnh văn hóa, sắc thái hoặc giới hạn đối tượng dùng..."
              className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40 focus:border-[#5B8267] resize-none"
            />
          </div>

          </div>

          {/* Footer buttons - Cố định ở dưới cùng, không phải cuộn chuột */}
          <div className="px-6 py-3.5 flex items-center justify-end gap-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/95 dark:bg-slate-900/90 backdrop-blur-md shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors min-h-[40px]"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#5B8267] hover:bg-[#476852] text-white text-xs font-bold shadow-md shadow-[#5B8267]/25 transition-all min-h-[40px]"
            >
              <Check className="w-4 h-4" />
              <span>Lưu &amp; Nạp vào tri thức</span>
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
