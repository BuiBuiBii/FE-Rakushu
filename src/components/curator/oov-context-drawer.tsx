"use client";

import React, { useState, useEffect } from "react";
import {
  X,
  Play,
  RotateCcw,
  Volume2,
  Video,
  Check,
  Ban,
  GitMerge,
  Sparkles,
  AlertTriangle,
  Info,
} from "lucide-react";
import {
  OovCandidate,
  JapanesePartOfSpeech,
} from "@/types/curator";
import { cn } from "@/lib/utils";

interface OovContextDrawerProps {
  isOpen: boolean;
  candidate: OovCandidate | null;
  onClose: () => void;
  onSaveAndApprove: (updated: OovCandidate) => void;
  onReject: (id: string, reason: string) => void;
  onMerge: (id: string, targetToken: string) => void;
  onRejectAndCreateManual?: (candidate: OovCandidate, reason: string) => void;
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
];

export function OovContextDrawer({
  isOpen,
  candidate,
  onClose,
  onSaveAndApprove,
  onReject,
  onMerge,
  onRejectAndCreateManual,
}: OovContextDrawerProps) {
  // Form State
  const [dictionaryForm, setDictionaryForm] = useState("");
  const [reading, setReading] = useState("");
  const [romaji, setRomaji] = useState("");
  const [partOfSpeech, setPartOfSpeech] = useState<JapanesePartOfSpeech>("slang_phrase");
  const [vietnameseMeaning, setVietnameseMeaning] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [nuanceNotes, setNuanceNotes] = useState("");
  const [newTagInput, setNewTagInput] = useState("");

  // Reject / Merge sub-form states
  const [isRejecting, setIsRejecting] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");
  const [isMerging, setIsMerging] = useState(false);
  const [mergeTarget, setMergeTarget] = useState("");

  // Audio preview simulation state
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);

  // Sync state when candidate opens
  useEffect(() => {
    if (candidate) {
      setDictionaryForm(candidate.dictionaryForm || candidate.token);
      setReading(candidate.reading || "");
      setRomaji(candidate.romaji || "");
      setPartOfSpeech(candidate.partOfSpeech || "slang_phrase");
      setVietnameseMeaning(candidate.vietnameseMeaning || "");
      setTags(candidate.tags || []);
      setNuanceNotes(candidate.nuanceNotes || "");
      setIsRejecting(false);
      setRejectionReason("");
      setIsMerging(false);
      setMergeTarget("");
    }
  }, [candidate]);

  // Handle ESC key to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !candidate) return null;

  // Simulate audio playback (3s clip)
  const handlePlayAudio = () => {
    setIsPlayingAudio(true);
    setTimeout(() => {
      setIsPlayingAudio(false);
    }, 2500);
  };

  const handleToggleTag = (tag: string) => {
    if (tags.includes(tag)) {
      setTags(tags.filter((t) => t !== tag));
    } else {
      setTags([...tags, tag]);
    }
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

  const handleSubmitApprove = () => {
    onSaveAndApprove({
      ...candidate,
      dictionaryForm,
      reading,
      romaji,
      partOfSpeech,
      vietnameseMeaning,
      tags,
      nuanceNotes,
      status: "approved",
      curatedBy: "Trần Thị Bích",
      curatedAt: "Vừa xong",
    });
  };

  const handleSubmitReject = () => {
    if (!rejectionReason.trim()) return;
    onReject(candidate.id, rejectionReason.trim());
  };

  const handleSubmitMerge = () => {
    if (!mergeTarget.trim()) return;
    onMerge(candidate.id, mergeTarget.trim());
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
    >
      {/* Backdrop mờ nền toàn màn hình */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm transition-opacity duration-200 animate-in fade-in"
      />

      {/* Modal Popup nằm ở CHÍNH GIỮA màn hình */}
      <div className="relative w-full max-w-5xl bg-white dark:bg-[#111922] text-[#2D3436] dark:text-slate-100 rounded-3xl shadow-2xl border border-slate-200/80 dark:border-slate-800/80 flex flex-col max-h-[92vh] z-50 overflow-hidden animate-in zoom-in-95 duration-200">
        {/* Header Modal */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200/80 dark:border-slate-800/80 bg-slate-50/80 dark:bg-slate-900/60 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#5B8267]/15 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#a3c4ad] flex items-center justify-center font-japanese font-bold text-lg shrink-0">
              {candidate.token.slice(0, 1)}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 id="modal-title" className="font-japanese font-black text-xl text-slate-900 dark:text-white truncate">
                  {candidate.token}
                </h2>
                <span className="text-xs text-slate-400 font-mono">({candidate.romaji})</span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Thẩm định ngữ cảnh video &amp; Chuẩn hóa mục từ vựng mới
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors shrink-0"
            title="Đóng (Esc)"
            aria-label="Đóng popup thẩm định"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body Modal: CHIA ĐÔI 2 CỘT (BÊN TRÁI: VIDEO & NGỮ CẢNH / BÊN PHẢI: FORM CHUẨN HÓA) */}
        <div className="flex-1 overflow-y-auto no-scrollbar grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-slate-100 dark:divide-slate-800">
          {/* CỘT BÊN TRÁI: VIDEO & NGỮ CẢNH PHÂN CẢNH (ĐÃ ĐỔI SANG BÊN TRÁI THEO YÊU CẦU) */}
          <div className="p-6 space-y-4 overflow-y-auto no-scrollbar bg-slate-50/40 dark:bg-slate-900/20">
            <div className="flex items-center justify-between pb-1 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                <Video className="w-3.5 h-3.5 text-[#5B8267]" />
                Ngữ cảnh video phát hiện từ
              </h3>
              <span className="text-[11px] font-mono text-[#5B8267] dark:text-[#7da78c] font-bold">
                Mốc: {candidate.context.timestamp}
              </span>
            </div>

            {/* Khung phát Video & Audio Phân cảnh */}
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-950 text-white overflow-hidden shadow-lg">
              <div className="relative aspect-video w-full bg-slate-950 flex flex-col justify-between p-4 bg-gradient-to-t from-black/85 via-black/20 to-black/40">
                {/* Top Video Source Tag */}
                <div className="flex items-center justify-between text-xs text-slate-300">
                  <span className="font-semibold truncate max-w-[280px]" title={candidate.videoTitle}>
                    {candidate.videoTitle}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-white/20 backdrop-blur-sm text-[10px] font-mono">
                    {candidate.context.timestamp}
                  </span>
                </div>

                {/* Subtitle Overlay (Noto Sans JP, leading-loose) */}
                <div className="text-center py-3">
                  <p className="font-japanese text-base sm:text-lg font-medium leading-loose text-white drop-shadow-md">
                    {candidate.context.sentenceJa.split(candidate.token).map((part, i, arr) => (
                      <React.Fragment key={i}>
                        {part}
                        {i < arr.length - 1 && (
                          <span className="underline decoration-[#5B8267] decoration-2 underline-offset-4 text-emerald-300 font-bold px-1">
                            {candidate.token}
                          </span>
                        )}
                      </React.Fragment>
                    ))}
                  </p>
                  <p className="text-xs text-slate-300 mt-1 italic drop-shadow">
                    &quot;{candidate.context.sentenceVi}&quot;
                  </p>
                </div>

                {/* Audio Controls */}
                <div className="flex items-center justify-between pt-2 border-t border-white/10">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handlePlayAudio}
                      disabled={isPlayingAudio}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#5B8267] hover:bg-[#476852] text-white text-xs font-semibold shadow-sm transition-colors min-h-[36px]"
                    >
                      {isPlayingAudio ? (
                        <>
                          <Volume2 className="w-3.5 h-3.5 animate-pulse" />
                          <span>Đang phát 3s...</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>Nghe phát âm</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={handlePlayAudio}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-medium transition-colors min-h-[36px]"
                      title="Phát lại 1 lần (Replay)"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Phát lại ↺</span>
                    </button>
                  </div>

                  <span className="text-[11px] text-slate-400">
                    AI Confidence: <strong className="text-white">{Math.round(candidate.confidenceScore * 100)}%</strong>
                  </span>
                </div>
              </div>
            </div>

            {/* Các tùy chọn nghiệp vụ phụ (Từ chối lỗi ASR / Gộp từ) */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                  Tùy chọn xử lý khác:
                </span>
                <div className="flex items-center gap-2">
                  {!isRejecting && (
                    <button
                      type="button"
                      onClick={() => setIsRejecting(true)}
                      className="inline-flex items-center gap-1 text-xs text-rose-500 hover:underline font-medium"
                    >
                      <Ban className="w-3.5 h-3.5" />
                      <span>Từ chối (Lỗi ASR)</span>
                    </button>
                  )}
                  {!isMerging && (
                    <button
                      type="button"
                      onClick={() => setIsMerging(true)}
                      className="inline-flex items-center gap-1 text-xs text-[#2E90D9] hover:underline font-medium ml-2"
                    >
                      <GitMerge className="w-3.5 h-3.5" />
                      <span>Gộp từ</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Form phụ: Từ chối / Báo lỗi Whisper ASR */}
              {isRejecting && (
                <div className="p-3.5 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 space-y-2.5 animate-in fade-in">
                  <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400 text-xs font-bold">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>Xác nhận từ chối từ mới (Lỗi nhận diện Whisper ASR)</span>
                  </div>
                  <textarea
                    rows={2}
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    className="w-full p-2.5 rounded-lg border border-rose-200 dark:border-rose-800 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-rose-500/40"
                    placeholder="Nhập lý do loại bỏ (vd: Tạp âm la hét, Whisper ảo giác âm thanh...)"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    {onRejectAndCreateManual && (
                      <button
                        type="button"
                        onClick={() => onRejectAndCreateManual(candidate, rejectionReason || "AI nhận diện sai từ gốc")}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#5B8267]/40 bg-[#5B8267]/10 hover:bg-[#5B8267]/20 text-[#5B8267] dark:text-[#a3c4ad] text-xs font-bold transition-colors"
                        title="Loại bỏ ứng viên AI này và mở form tự tạo từ vựng chuẩn xác"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Tự nhập thủ công thay thế</span>
                      </button>
                    )}
                    <div className="flex items-center gap-2 ml-auto">
                      <button
                        type="button"
                        onClick={() => setIsRejecting(false)}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200/60"
                      >
                        Hủy
                      </button>
                      <button
                        type="button"
                        onClick={handleSubmitReject}
                        disabled={!rejectionReason.trim()}
                        className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold disabled:opacity-50"
                      >
                        Xác nhận Loại bỏ
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Form phụ: Gộp vào từ có sẵn (Merge with Existing) */}
              {isMerging && (
                <div className="p-3.5 rounded-xl border border-sky-200 dark:border-sky-900/60 bg-sky-50/70 dark:bg-sky-950/30 space-y-2.5 animate-in fade-in">
                  <div className="flex items-center gap-2 text-[#2E90D9] text-xs font-bold">
                    <GitMerge className="w-4 h-4 shrink-0" />
                    <span>Gộp biến thể này vào từ gốc đã tồn tại trong từ điển</span>
                  </div>
                  <input
                    type="text"
                    value={mergeTarget}
                    onChange={(e) => setMergeTarget(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-sky-200 dark:border-sky-800 bg-white dark:bg-slate-900 text-xs font-japanese text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2E90D9]/40"
                    placeholder="Nhập từ gốc đã có (vd: チルい)"
                  />
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setIsMerging(false)}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200/60"
                    >
                      Hủy
                    </button>
                    <button
                      type="button"
                      onClick={handleSubmitMerge}
                      disabled={!mergeTarget.trim()}
                      className="px-3 py-1.5 rounded-lg bg-[#2E90D9] hover:bg-[#1d7bc0] text-white text-xs font-bold disabled:opacity-50"
                    >
                      Xác nhận Gộp từ
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* CỘT BÊN PHẢI: CHUẨN HÓA THÔNG TIN TỪ VỰNG (ĐÃ ĐỔI SANG BÊN PHẢI) */}
          <div className="p-6 space-y-4 overflow-y-auto no-scrollbar">
            <div className="flex items-center gap-2 pb-1 border-b border-slate-100 dark:border-slate-800">
              <Sparkles className="w-4 h-4 text-[#5B8267]" />
              <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                Chuẩn hóa thông tin từ vựng
              </h3>
            </div>

            {/* Dạng nguyên thể (Lemma) */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Dạng nguyên thể (Lemma / Thể từ điển) *
              </label>
              <input
                type="text"
                value={dictionaryForm}
                onChange={(e) => setDictionaryForm(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 font-japanese text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40 focus:border-[#5B8267]"
                placeholder="Ví dụ: チルい"
              />
            </div>

            {/* Cách đọc (Hiragana / Furigana) */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Cách đọc (Hiragana / Furigana) *
              </label>
              <input
                type="text"
                value={reading}
                onChange={(e) => setReading(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 font-japanese text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40 focus:border-[#5B8267]"
                placeholder="Ví dụ: ちるい"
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
                placeholder="Ví dụ: chirui"
              />
            </div>

            {/* Từ loại (Part of Speech) */}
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

            {/* Nghĩa tiếng Việt chuẩn */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Nghĩa tiếng Việt chuẩn (Hiển thị khi học viên click từ) *
              </label>
              <textarea
                rows={2}
                value={vietnameseMeaning}
                onChange={(e) => setVietnameseMeaning(e.target.value)}
                className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40 focus:border-[#5B8267] resize-none"
                placeholder="Thư thái, thoải mái, chill, không gian dễ chịu"
              />
            </div>

            {/* Thẻ phân loại (Tags) */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Thẻ phân loại (Tags)
                </label>
                <span className="text-[11px] text-slate-400">Gõ Enter để thêm tag tùy chỉnh</span>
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
                          ? "bg-[#5B8267] text-white"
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
                placeholder="Thêm tag khác (vd: TikTok, Manga)..."
                className="w-full h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40 focus:border-[#5B8267]"
              />
            </div>

            {/* Ghi chú sắc thái & Bối cảnh sử dụng */}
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
                placeholder="Bắt nguồn từ từ 'chill' trong tiếng Anh kết hợp đuôi tính từ 'い'. Phổ biến ở giới trẻ, dùng miêu tả không khí, tâm trạng thư giãn."
              />
            </div>
          </div>
        </div>

        {/* Footer Modal: Hành động thẩm định (Từ chối, Hủy, Lưu & Duyệt vào từ điển) */}
        <div className="px-6 py-4 border-t border-slate-200/80 dark:border-slate-800/80 bg-slate-50/80 dark:bg-slate-900/60 flex flex-wrap items-center justify-between gap-3 shrink-0">
          {/* Nhóm nút bên trái: Từ chối từ này */}
          <div>
            {isRejecting ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsRejecting(false)}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 transition-colors"
                >
                  Quay lại
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const reason = rejectionReason.trim() || "Loại bỏ bởi Curator sau khi thẩm định";
                    onReject(candidate.id, reason);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-md shadow-rose-600/25 transition-all min-h-[44px] cursor-pointer"
                >
                  <Ban className="w-4 h-4" />
                  <span>Xác nhận loại bỏ từ</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setIsRejecting(true);
                  setIsMerging(false);
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-rose-200 dark:border-rose-900/80 bg-rose-50/80 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-xs font-bold transition-all min-h-[44px] cursor-pointer"
                title="Từ chối từ vựng này do lỗi nhận diện âm thanh ASR hoặc không phù hợp"
              >
                <Ban className="w-4 h-4" />
                <span>Từ chối từ này</span>
              </button>
            )}
          </div>

          {/* Nhóm nút bên phải: Hủy & Lưu Duyệt */}
          <div className="flex items-center gap-3 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors min-h-[44px] cursor-pointer"
            >
              Hủy
            </button>

            <button
              type="button"
              onClick={handleSubmitApprove}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#5B8267] hover:bg-[#476852] text-white text-xs font-bold shadow-md shadow-[#5B8267]/25 transition-all min-h-[44px] cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>Lưu &amp; Duyệt vào từ điển</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
