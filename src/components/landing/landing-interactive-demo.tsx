"use client";

import { useState } from "react";
import { BookmarkPlus, Eye, EyeOff, Play, Sparkles } from "lucide-react";
import toast from "react-hot-toast";
import { DEMO_SENTENCES, type RubyPart } from "./landing-data";

interface LandingInteractiveDemoProps {
  sentenceIdx: number;
  tokenIdx: number;
  onSelectSentence: (sentenceIdx: number, tokenIdx?: number) => void;
  onSelectToken: (tokenIdx: number) => void;
  onOpenImportModal: () => void;
  onSaveWord: (meaning: string) => void;
}

function RubyText({ parts }: { parts: RubyPart[] }) {
  return (
    <>
      {parts.map((part, idx) =>
        part.reading ? (
          <ruby key={idx}>
            {part.text}
            <rt>{part.reading}</rt>
          </ruby>
        ) : (
          <span key={idx}>{part.text}</span>
        ),
      )}
    </>
  );
}

export function LandingInteractiveDemo({
  sentenceIdx,
  tokenIdx,
  onSelectSentence,
  onSelectToken,
  onOpenImportModal,
  onSaveWord,
}: LandingInteractiveDemoProps) {
  const [showReading, setShowReading] = useState(true);
  const [activeTab, setActiveTab] = useState<"ai" | "script">("ai");
  const [aiQuota, setAiQuota] = useState(3);
  const [deepAnalyzedKeys, setDeepAnalyzedKeys] = useState<
    Record<string, boolean>
  >({});

  const sentence = DEMO_SENTENCES[sentenceIdx] ?? DEMO_SENTENCES[0];
  const token = sentence.tokens[tokenIdx] ?? sentence.tokens[0];
  const currentKey = `${sentenceIdx}-${tokenIdx}`;
  const hasDeepNote = Boolean(deepAnalyzedKeys[currentKey]);

  const handleCycleSentence = () => {
    const nextIdx = (sentenceIdx + 1) % DEMO_SENTENCES.length;
    onSelectSentence(nextIdx, 0);
  };

  const handleSelectToken = (idx: number) => {
    onSelectToken(idx);
    setActiveTab("ai");
  };

  const handleAskMore = () => {
    if (aiQuota <= 0) {
      toast(
        "Bạn đã dùng hết 3 lượt hỏi AI thử. Tạo tài khoản để khám phá thêm nhé!",
        { icon: "✨" },
      );
      return;
    }

    const remaining = aiQuota - 1;
    setAiQuota(remaining);
    setDeepAnalyzedKeys((prev) => ({ ...prev, [currentKey]: true }));
    toast.success(
      `Trợ lý AI đã phân tích chi tiết thêm! (Còn ${remaining}/3 lượt thử)`,
    );
  };

  const handleSave = () => {
    onSaveWord(token.meaning);
  };

  return (
    <section
      id="interactive-demo"
      className="bg-[#f8fafc] dark:bg-slate-950 py-20 lg:py-24 border-t border-slate-200/80 dark:border-slate-800/80 overflow-hidden"
    >
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
        {/* Header Row */}
        <div
          data-landing-motion="up"
          className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8"
        >
          <div>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#2D3436] dark:text-white">
              Chạm vào{" "}
              <span className="italic font-semibold text-[#5B8267] dark:text-[#b5dec0]">
                phụ đề để thử
              </span>
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5">
              Nhấn từng cụm từ tiếng Nhật bên dưới để xem nghĩa và trợ lý AI
              giải thích ngay lập tức.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowReading((prev) => !prev)}
              className="flex items-center gap-2 px-4 py-2 rounded-full bg-[#2D3436] dark:bg-[#151f28] hover:bg-[#5B8267] dark:hover:bg-[#5B8267] text-white border border-transparent dark:border-[#7da78c]/40 text-xs font-medium shadow-sm transition-all"
            >
              {showReading ? (
                <Eye className="w-3.5 h-3.5 text-[#b5dec0]" />
              ) : (
                <EyeOff className="w-3.5 h-3.5 text-[#b5dec0]" />
              )}
              <span>Phiên âm: {showReading ? "Bật" : "Tắt"}</span>
            </button>
            <div className="px-3.5 py-2 rounded-full bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-200">
              AI thử:{" "}
              <strong className="text-[#3d654a] dark:text-[#b5dec0]">
                {aiQuota}/3
              </strong>
            </div>
          </div>
        </div>

        {/* 12-Col Grid: 7 Video Player + 5 AI & Script Card */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left: Video Player Mockup */}
          <div
            data-landing-motion="left"
            data-delay="60"
            className="lg:col-span-7 flex flex-col justify-between bg-[#0e161e] rounded-3xl overflow-hidden shadow-xl border border-[#5B8267]/30 dark:border-[#7da78c]/35"
          >
            <div className="relative aspect-video bg-slate-950 overflow-hidden">
              <img
                src={sentence.image}
                alt="Khung hình video học tiếng Nhật"
                className="w-full h-full object-cover opacity-80 transition-all duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-slate-950/35" />

              {/* Top Overlay Controls */}
              <div className="absolute top-4 left-4 right-4 flex items-center justify-between gap-2">
                <span className="px-3 py-1 rounded-full bg-slate-950/70 backdrop-blur-md border border-white/10 text-[11px] font-medium text-[#b5dec0]">
                  Vlog Tokyo · Trình độ N3–N2
                </span>
                <button
                  type="button"
                  onClick={onOpenImportModal}
                  className="px-3 py-1 rounded-full bg-white/15 hover:bg-[#5B8267] text-white text-[11px] font-medium backdrop-blur-md transition-colors"
                >
                  + Video của bạn
                </button>
              </div>

              {/* Clickable Subtitle Overlay */}
              <div className="absolute bottom-5 inset-x-4 sm:inset-x-8 text-center">
                <div
                  className={`landing-ruby-dark inline-flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 px-4 py-2.5 rounded-2xl bg-slate-950/80 backdrop-blur-md border border-white/15 ${
                    showReading ? "" : "landing-hide-furigana"
                  }`}
                >
                  {sentence.tokens.map((tok, i) => {
                    const isSelected = i === tokenIdx;
                    return (
                      <button
                        key={i}
                        type="button"
                        onClick={() => handleSelectToken(i)}
                        className={`px-2.5 py-1 rounded-xl font-japanese text-base sm:text-xl transition-all cursor-pointer ${
                          isSelected
                            ? "bg-[#5B8267] text-white font-semibold shadow-md scale-105"
                            : "text-white/95 hover:bg-white/15"
                        }`}
                      >
                        <RubyText parts={tok.parts} />
                      </button>
                    );
                  })}
                </div>
                <p className="text-xs sm:text-sm text-slate-200 mt-2 drop-shadow">
                  {sentence.vi}
                </p>
              </div>
            </div>

            {/* Bottom Player Bar */}
            <div className="px-5 py-3.5 bg-[#0e161e] border-t border-slate-800/80 text-white space-y-2.5">
              <button
                type="button"
                aria-label="Chuyển sang câu hội thoại tiếp theo"
                onClick={handleCycleSentence}
                className="relative block w-full h-1.5 bg-white/15 rounded-full overflow-hidden cursor-pointer"
              >
                <span
                  className="block h-full bg-[#5B8267] transition-all duration-500 rounded-full"
                  style={{ width: sentence.progress }}
                />
              </button>
              <div className="flex items-center justify-between text-xs text-slate-300">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleCycleSentence}
                    title="Chuyển câu tiếp theo"
                    className="w-8 h-8 rounded-full bg-[#5B8267] hover:bg-[#4a6b54] text-white flex items-center justify-center transition-colors"
                  >
                    <Play className="w-3.5 h-3.5 fill-white ml-0.5" />
                  </button>
                  <span className="font-mono text-[#b5dec0]">
                    {sentence.time} / 04:32
                  </span>
                </div>
                <span className="text-[11px] text-[#b5dec0]">
                  Tách cụm tự nhiên · 1.0x
                </span>
              </div>
            </div>
          </div>

          {/* Right: AI Tutor & Full Script Panel */}
          <div
            data-landing-motion="right"
            data-delay="160"
            className="lg:col-span-5 bg-white dark:bg-[#151f28] rounded-3xl border border-slate-200 dark:border-slate-800 shadow-lg p-5 sm:p-6 flex flex-col justify-between"
          >
            <div>
              {/* Tabs */}
              <div className="flex items-center gap-1.5 p-1 rounded-full bg-[#f3f7f4] dark:bg-[#0e161e] border border-slate-200/70 dark:border-slate-800 mb-5">
                <button
                  type="button"
                  onClick={() => setActiveTab("ai")}
                  className={`flex-1 py-2 rounded-full text-xs font-semibold transition-all ${
                    activeTab === "ai"
                      ? "bg-[#5B8267] text-white shadow-sm"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  Trợ lý AI
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("script")}
                  className={`flex-1 py-2 rounded-full text-xs font-semibold transition-all ${
                    activeTab === "script"
                      ? "bg-[#5B8267] text-white shadow-sm"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  Lời thoại
                </button>
              </div>

              {activeTab === "ai" ? (
                <div className="space-y-4">
                  {/* Word Header */}
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200/80 dark:border-slate-800">
                    <div>
                      <div className="flex items-center flex-wrap gap-2">
                        <h3 className="font-japanese text-2xl font-bold text-[#2D3436] dark:text-white landing-ruby-light">
                          <RubyText parts={token.parts} />
                        </h3>
                        <span className="px-2.5 py-0.5 rounded-full bg-[#5B8267]/12 dark:bg-[#5B8267]/25 text-[#3d654a] dark:text-[#b5dec0] text-[10px] font-semibold">
                          {token.pos}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {token.lemma}
                      </p>
                    </div>
                    <span className="px-3 py-1 rounded-xl bg-[#f3f7f4] dark:bg-[#0e161e] border border-[#5B8267]/30 dark:border-[#7da78c]/40 text-xs font-semibold text-[#2D3436] dark:text-slate-100 shrink-0">
                      {token.meaning}
                    </span>
                  </div>

                  {/* AI Context Callout */}
                  <div className="rounded-2xl bg-[#f3f7f4] dark:bg-[#0e161e] border border-[#5B8267]/25 dark:border-[#7da78c]/30 p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-[11px] font-semibold text-[#3d654a] dark:text-[#b5dec0]">
                        <Sparkles className="w-3.5 h-3.5" />
                        Giải thích ngữ cảnh
                      </span>
                      <button
                        type="button"
                        onClick={handleAskMore}
                        className="text-[11px] font-semibold text-[#2D3436] dark:text-slate-200 underline hover:text-[#5B8267] dark:hover:text-[#b5dec0]"
                      >
                        Hỏi thêm
                      </button>
                    </div>
                    <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                      {token.aiNotePrefix}
                      {token.aiNoteHighlight && (
                        <strong className="font-semibold text-[#2D3436] dark:text-white">
                          {token.aiNoteHighlight}
                        </strong>
                      )}
                      {token.aiNoteSuffix}
                    </p>
                    {hasDeepNote && (
                      <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed pt-2 border-t border-[#5B8267]/20 dark:border-slate-800">
                        <span className="font-semibold text-[#3d654a] dark:text-[#b5dec0]">
                          ✦ Mẹo giao tiếp thực tế:{" "}
                        </span>
                        Cách diễn đạt này giữ được sự tự nhiên như người bản xứ
                        Tokyo và bạn có thể áp dụng ngay trong hội thoại hằng
                        ngày.
                      </p>
                    )}
                  </div>

                  {/* Example Sentence */}
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0e161e]/75 border border-slate-200/70 dark:border-slate-800 text-xs space-y-1">
                    <p className="font-japanese font-medium text-[#2D3436] dark:text-slate-100">
                      {token.exJp}
                    </p>
                    <p className="text-slate-500 dark:text-slate-400">
                      {token.exVi}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[285px] overflow-y-auto pr-1">
                  {DEMO_SENTENCES.map((item, idx) => {
                    const isActive = idx === sentenceIdx;
                    return (
                      <button
                        key={item.time}
                        type="button"
                        onClick={() => onSelectSentence(idx, 0)}
                        className={`w-full text-left p-3.5 rounded-2xl border transition-all ${
                          isActive
                            ? "bg-[#f3f7f4] dark:bg-[#5B8267]/20 border-[#5B8267] dark:border-[#7da78c] shadow-sm"
                            : "bg-slate-50/70 dark:bg-[#0e161e]/60 border-slate-200/80 dark:border-slate-800 hover:border-[#5B8267]/45"
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-mono text-[11px] font-semibold text-[#3d654a] dark:text-[#b5dec0]">
                            {item.time}
                          </span>
                          <span className="text-[10px] text-slate-500 dark:text-slate-400">
                            {isActive ? "Đang phát" : "Nhấn để chuyển tới"}
                          </span>
                        </div>
                        <p className="font-japanese text-sm font-medium text-[#2D3436] dark:text-slate-100">
                          {item.plainJp}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {item.vi}
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Footer Save Bar */}
            <div className="pt-4 mt-4 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Kèm khung hình & âm thanh 4 giây
              </span>
              <button
                type="button"
                onClick={handleSave}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#5B8267] hover:bg-[#4a6b54] dark:hover:bg-[#6b9678] text-white text-xs font-semibold shadow-sm transition-all active:scale-95 shrink-0"
              >
                <BookmarkPlus className="w-4 h-4" />
                <span>Lưu thẻ ôn tập</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
