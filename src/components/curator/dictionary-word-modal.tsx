"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  X,
  Sparkles,
  BookOpen,
  Check,
  Tag,
  Info,
  Quote,
  Trash2,
} from "lucide-react";
import {
  CustomDictionaryEntry,
  JapanesePartOfSpeech,
  KnowledgeType,
} from "@/types/curator";
import { cn } from "@/lib/utils";
import { INITIAL_CATEGORIES_DATA } from "@/services/curator-categories-data";

const KNOWLEDGE_TYPE_OPTIONS: { value: KnowledgeType; label: string }[] = [
  { value: "vocabulary", label: "Từ vựng thông dụng (一般語彙)" },
  { value: "slang", label: "Tiếng lóng & Slang (スラング)" },
  { value: "grammar_pattern", label: "Mẫu ngữ pháp (文法パターン)" },
  { value: "idiom", label: "Thành ngữ & Quán dụng ngữ (慣用句)" },
];

interface DictionaryWordModalProps {
  isOpen: boolean;
  initialData: CustomDictionaryEntry | null;
  onClose: () => void;
  onSave: (entry: CustomDictionaryEntry) => void;
  onDelete?: (id: string) => void;
  defaultCategoryCode?: string;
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
  "Keigo (Kính ngữ)",
  "Kansai-ben",
  "Otaku",
  "Gaming",
  "Idol",
];

export function DictionaryWordModal({
  isOpen,
  initialData,
  onClose,
  onSave,
  onDelete,
  defaultCategoryCode,
}: DictionaryWordModalProps) {
  // Form fields
  const [token, setToken] = useState("");
  const [reading, setReading] = useState("");
  const [romaji, setRomaji] = useState("");
  const [partOfSpeech, setPartOfSpeech] = useState<JapanesePartOfSpeech>("slang_phrase");
  const [knowledgeType, setKnowledgeType] = useState<KnowledgeType>("slang");
  const [categoryCode, setCategoryCode] = useState<string>(
    initialData?.categoryCode || defaultCategoryCode || "vlog"
  );
  const [vietnameseMeaning, setVietnameseMeaning] = useState("");
  const [additionalMeanings, setAdditionalMeanings] = useState<string[]>([]);
  const [tags, setTags] = useState<string[]>(["Slang"]);
  const [newTagInput, setNewTagInput] = useState("");
  const [nuanceNotes, setNuanceNotes] = useState("");
  const [exampleJa, setExampleJa] = useState("");
  const [exampleVi, setExampleVi] = useState("");
  const [exampleSource, setExampleSource] = useState("");

  const isEditing = Boolean(initialData);

  useEffect(() => {
    if (initialData) {
      setToken(initialData.token);
      setReading(initialData.reading);
      setRomaji(initialData.romaji);
      setPartOfSpeech(initialData.partOfSpeech);
      setKnowledgeType(initialData.knowledgeType || "slang");
      setCategoryCode(initialData.categoryCode || defaultCategoryCode || "vlog");
      setVietnameseMeaning(initialData.vietnameseMeaning);
      setAdditionalMeanings(initialData.additionalMeanings || []);
      setTags(initialData.tags || []);
      setNuanceNotes(initialData.nuanceNotes || "");
      if (initialData.examples && initialData.examples.length > 0) {
        setExampleJa(initialData.examples[0].sentenceJa || "");
        setExampleVi(initialData.examples[0].sentenceVi || "");
        setExampleSource(initialData.examples[0].sourceTitle || "");
      } else {
        setExampleJa("");
        setExampleVi("");
        setExampleSource("");
      }
    } else {
      // Reset for new manual entry
      setToken("");
      setReading("");
      setRomaji("");
      setPartOfSpeech("slang_phrase");
      setKnowledgeType("slang");
      setCategoryCode(defaultCategoryCode || "vlog");
      setVietnameseMeaning("");
      setAdditionalMeanings([]);
      setTags(["Slang"]);
      setNuanceNotes("");
      setExampleJa("");
      setExampleVi("");
      setExampleSource("");
      setNewTagInput("");
    }
  }, [initialData, isOpen, defaultCategoryCode]);

  // Handle ESC key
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

  const handleToggleTag = (tag: string) => {
    if (tags.includes(tag)) {
      setTags(tags.filter((t) => t !== tag));
    } else {
      setTags([...tags, tag]);
    }
  };

  const handleAddMeaning = () => {
    setAdditionalMeanings([...additionalMeanings, ""]);
  };

  const handleUpdateMeaning = (index: number, val: string) => {
    const next = [...additionalMeanings];
    next[index] = val;
    setAdditionalMeanings(next);
  };

  const handleRemoveMeaning = (index: number) => {
    setAdditionalMeanings(additionalMeanings.filter((_, i) => i !== index));
  };

  const handleAddCustomTag = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && newTagInput.trim()) {
      e.preventDefault();
      if (!tags.includes(newTagInput.trim())) {
        setTags([...tags, newTagInput.trim()]);
      }
      setNewTagInput("");
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!token.trim() || !reading.trim() || !vietnameseMeaning.trim()) {
      return;
    }

    const examples = exampleJa.trim()
      ? [
        {
          sentenceJa: exampleJa.trim(),
          sentenceVi: exampleVi.trim() || "(Chưa có bản dịch)",
          sourceTitle: exampleSource.trim() || "Ví dụ minh họa ngữ cảnh",
          timestamp: "00:00",
        },
      ]
      : initialData?.examples || [];

    const newEntry: CustomDictionaryEntry = {
      id: initialData?.id || `dict_${Date.now()}`,
      token: token.trim(),
      reading: reading.trim(),
      romaji: romaji.trim() || token.trim().toLowerCase(),
      partOfSpeech,
      knowledgeType,
      categoryCode,
      vietnameseMeaning: vietnameseMeaning.trim(),
      additionalMeanings: additionalMeanings.filter((m) => m.trim().length > 0),
      tags: tags.length > 0 ? tags : ["Slang"],
      jlptEquivalent: initialData?.jlptEquivalent || "none",
      lookupCount: initialData?.lookupCount || 0,
      occurrences: initialData?.occurrences || 1,
      examples,
      nuanceNotes: nuanceNotes.trim() || undefined,
      curatedBy: initialData?.curatedBy || "Trần Thị Bích",
      curatedAt: initialData?.curatedAt || "Vừa xong",
      status: initialData?.status || "active",
    };

    onSave(newEntry);
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="dict-modal-title"
      className="fixed inset-0 z-[9999] w-screen h-screen flex items-center justify-center p-3 sm:p-6 overflow-hidden"
    >
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm transition-opacity duration-200 animate-in fade-in"
      />

      {/* Centered Modal */}
      <div className="relative w-full max-w-4xl bg-white dark:bg-[#111922] text-[#2D3436] dark:text-slate-100 rounded-3xl shadow-2xl border border-slate-200/80 dark:border-slate-800/80 flex flex-col max-h-[90vh] z-50 overflow-hidden animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200/80 dark:border-slate-800/80 bg-slate-50/80 dark:bg-slate-900/60 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#5B8267]/15 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#a3c4ad] flex items-center justify-center font-bold text-lg shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 id="dict-modal-title" className="font-extrabold text-lg sm:text-xl text-slate-900 dark:text-white tracking-tight">
                {isEditing ? `Chỉnh sửa mục từ: ${initialData?.token}` : "Thêm từ mới thủ công vào Kho từ điển"}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isEditing
                  ? "Cập nhật lại định nghĩa, cách đọc, câu ví dụ hoặc ghi chú sắc thái văn hóa."
                  : "Chủ động nạp từ lóng, thuật ngữ hot trend đang thịnh hành vào hệ thống tìm kiếm SQLite FTS5."}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors shrink-0"
            title="Đóng (Esc)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Container - flex-1 min-h-0 flex flex-col overflow-hidden */}
        <form onSubmit={handleSubmit} className="flex-1 min-h-0 flex flex-col overflow-hidden">
          {/* Scrollable Form Body - 2 Columns */}
          <div className="flex-1 min-h-0 overflow-y-auto p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 divide-y md:divide-y-0 md:divide-x divide-slate-100 dark:divide-slate-800">
              {/* CỘT TRÁI: ĐỊNH DANH TỪ VỰNG & VÍ DỤ MINH HỌA */}
              <div className="space-y-4 md:pr-6">
                <div className="flex items-center gap-2 pb-1 border-b border-slate-100 dark:border-slate-800">
                  <Sparkles className="w-4 h-4 text-[#5B8267]" />
                  <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                    Thông tin định danh từ
                  </h3>
                </div>

                {/* Từ vựng Kanji / Katakana */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Mục từ (Kanji / Katakana / Hiragana) *
                  </label>
                  <input
                    type="text"
                    required
                    value={token}
                    onChange={(e) => setToken(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 font-japanese text-base font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40 focus:border-[#5B8267]"
                    placeholder="Ví dụ: 推し, チルい, リアタイ..."
                  />
                </div>

                {/* Cách đọc Hiragana / Furigana */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Cách đọc (Hiragana / Furigana) *
                  </label>
                  <input
                    type="text"
                    required
                    value={reading}
                    onChange={(e) => setReading(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 font-japanese text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40 focus:border-[#5B8267]"
                    placeholder="Ví dụ: おし, ちるい, りあたい..."
                  />
                </div>

                {/* Phiên âm Romaji */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Phiên âm Romaji
                  </label>
                  <input
                    type="text"
                    value={romaji}
                    onChange={(e) => setRomaji(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 font-mono text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40 focus:border-[#5B8267]"
                    placeholder="Ví dụ: oshi, chirui..."
                  />
                </div>

                {/* Khung Câu ví dụ minh họa ngữ cảnh */}
                <div className="pt-2 space-y-3">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-400">
                    <Quote className="w-3.5 h-3.5 text-[#5B8267]" />
                    <span>Câu ví dụ minh họa ngữ cảnh (Tùy chọn)</span>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Câu tiếng Nhật chứa từ
                    </label>
                    <textarea
                      rows={2}
                      value={exampleJa}
                      onChange={(e) => setExampleJa(e.target.value)}
                      className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 font-japanese text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40 focus:border-[#5B8267] resize-none"
                      placeholder="Ví dụ: 私の推しが今週のライブで新曲を初披露したんだ！"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Bản dịch tiếng Việt của ví dụ
                    </label>
                    <input
                      type="text"
                      value={exampleVi}
                      onChange={(e) => setExampleVi(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40 focus:border-[#5B8267]"
                      placeholder="Ví dụ: Idol của mình vừa ra mắt bài hát mới toanh tuần này!"
                    />
                  </div>
                </div>
              </div>

              {/* CỘT PHẢI: TỪ LOẠI, NGHĨA CHUẨN, TAGS & GHI CHÚ */}
              <div className="space-y-4 pt-4 md:pt-0 md:pl-6">
                <div className="flex items-center gap-2 pb-1 border-b border-slate-100 dark:border-slate-800">
                  <Tag className="w-4 h-4 text-[#5B8267]" />
                  <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                    Nghĩa tiếng Việt &amp; Phân loại
                  </h3>
                </div>

                {/* Thể loại nội dung (Content Category) */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Thể loại nội dung (Content Category) *
                  </label>
                  <select
                    value={categoryCode}
                    onChange={(e) => setCategoryCode(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40 focus:border-[#5B8267]"
                  >
                    {INITIAL_CATEGORIES_DATA.map((cat) => (
                      <option key={cat.code} value={cat.code}>
                        {cat.icon} {cat.nameVi} ({cat.nameJa})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Loại tri thức & Từ loại (POS) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Loại tri thức (Knowledge Type) *
                    </label>
                    <select
                      value={knowledgeType}
                      onChange={(e) => setKnowledgeType(e.target.value as KnowledgeType)}
                      className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40 focus:border-[#5B8267]"
                    >
                      {KNOWLEDGE_TYPE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Từ loại (Part of Speech) *
                    </label>
                    <select
                      value={partOfSpeech}
                      onChange={(e) => setPartOfSpeech(e.target.value as JapanesePartOfSpeech)}
                      className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40 focus:border-[#5B8267]"
                    >
                      {POS_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Nghĩa tiếng Việt chuẩn (Nghĩa chính) */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      Định nghĩa tiếng Việt chính (Primary Meaning) *
                    </label>
                    <button
                      type="button"
                      onClick={handleAddMeaning}
                      className="text-xs font-semibold text-[#5B8267] hover:text-[#476852] hover:underline"
                    >
                      + Thêm nghĩa khác
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    required
                    value={vietnameseMeaning}
                    onChange={(e) => setVietnameseMeaning(e.target.value)}
                    className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40 focus:border-[#5B8267] resize-none"
                    placeholder="Nhập nghĩa ngắn gọn, chuẩn xác và dễ hiểu nhất cho học viên..."
                  />
                </div>

                {/* Các định nghĩa bổ sung (bảng knowledge_meanings 1-N) */}
                {additionalMeanings.length > 0 && (
                  <div className="space-y-2 p-3 rounded-xl bg-slate-50/80 dark:bg-slate-900/40 border border-slate-200/80 dark:border-slate-800">
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                      Định nghĩa bổ sung (Đa nghĩa 1-N):
                    </span>
                    {additionalMeanings.map((meaning, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <span className="text-[11px] font-bold text-slate-400 w-5 shrink-0">
                          #{idx + 2}
                        </span>
                        <input
                          type="text"
                          value={meaning}
                          onChange={(e) => handleUpdateMeaning(idx, e.target.value)}
                          placeholder={`Nghĩa thứ ${idx + 2}...`}
                          className="flex-1 h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveMeaning(idx)}
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                          title="Xóa nghĩa này"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Thẻ phân loại (Tags) */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      Chủ đề &amp; Nhãn phân loại (Tags)
                    </label>
                    <span className="text-[11px] text-slate-400">Gõ Enter để thêm</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {PRESET_TAGS.map((pt) => {
                      const isChecked = tags.includes(pt);
                      return (
                        <button
                          key={pt}
                          type="button"
                          onClick={() => handleToggleTag(pt)}
                          className={cn(
                            "px-2.5 py-1 rounded-lg text-xs font-medium transition-colors",
                            isChecked
                              ? "bg-[#5B8267] text-white font-semibold"
                              : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700"
                          )}
                        >
                          {pt}
                        </button>
                      );
                    })}
                  </div>
                  <input
                    type="text"
                    value={newTagInput}
                    onChange={(e) => setNewTagInput(e.target.value)}
                    onKeyDown={handleAddCustomTag}
                    placeholder="Thêm tag khác (vd: Manga, Phim ảnh, TikTok)..."
                    className="w-full h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40 focus:border-[#5B8267]"
                  />
                </div>

                {/* Ghi chú sắc thái văn hóa */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1.5">
                    <Info className="w-3.5 h-3.5 text-slate-400" />
                    Ghi chú sắc thái &amp; Bối cảnh sử dụng (Tùy chọn)
                  </label>
                  <textarea
                    rows={2}
                    value={nuanceNotes}
                    onChange={(e) => setNuanceNotes(e.target.value)}
                    className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40 focus:border-[#5B8267] resize-none"
                    placeholder="Ví dụ: Bắt nguồn từ động từ '推す'. Dùng rất phổ biến trong văn hóa fandom thần tượng và anime."
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Footer Modal: Cố định ở dưới cùng - Luôn hiển thị không cần cuộn chuột */}
          <div className="px-6 py-3.5 border-t border-slate-200/80 dark:border-slate-800/80 bg-slate-50/95 dark:bg-slate-900/90 backdrop-blur-md flex items-center justify-between gap-4 shrink-0 shadow-xs">
            <div>
              {isEditing && onDelete ? (
                <button
                  type="button"
                  onClick={() => {
                    if (confirm(`Bạn có chắc muốn xóa vĩnh viễn mục từ 「${initialData?.token}」 khỏi từ điển?`)) {
                      onDelete(initialData!.id);
                      onClose();
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Xóa từ này</span>
                </button>
              ) : (
                <div className="text-xs text-slate-400 hidden sm:block">
                  Đồng bộ tức thì vào SQLite FTS5 sau khi lưu
                </div>
              )}
            </div>

            <div className="flex items-center gap-3 ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors min-h-[44px]"
              >
                Hủy
              </button>

              <button
                type="submit"
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#5B8267] hover:bg-[#476852] text-white text-xs font-bold shadow-md shadow-[#5B8267]/25 transition-all min-h-[44px]"
              >
                <Check className="w-4 h-4" />
                <span>{isEditing ? "Lưu thay đổi" : "Lưu vào Từ điển"}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
