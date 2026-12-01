"use client";

import { useState } from "react";
import {
  BookmarkPlus,
  Captions,
  Eye,
  EyeOff,
  Film,
  Play,
  Plus,
  Sparkles,
  Volume2,
} from "lucide-react";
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

type WatchTab = "explain" | "ai" | "subtitles";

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
  const [activeTab, setActiveTab] = useState<WatchTab>("explain");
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
    if (activeTab === "subtitles") {
      setActiveTab("explain");
    }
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

  return (
    <section
      id="interactive-demo"
      className="bg-[#f8fafc] dark:bg-slate-950 py-14 lg:py-16 border-t border-slate-200/80 dark:border-slate-800/80 overflow-hidden"
    >
      <div className="max-w-[1060px] mx-auto px-5 sm:px-8">
        {/* Compact Header */}
        <div
          data-landing-motion="up"
          className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5"
        >
          <div>
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-[#2D3436] dark:text-white">
              Chạm vào{" "}
              <span className="italic font-semibold text-[#5B8267] dark:text-[#b5dec0]">
                phụ đề để thử
              </span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
              Trải nghiệm góc học tập trực tiếp: chạm từng cụm từ bên dưới video
              để tra nghĩa và xem phân tích ngữ cảnh.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowReading((prev) => !prev)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#2D3436] dark:bg-slate-900 hover:bg-[#5B8267] dark:hover:bg-[#5B8267] text-white border border-transparent dark:border-[#7da78c]/40 text-xs font-medium shadow-xs transition-all"
            >
              {showReading ? (
                <Eye className="w-3.5 h-3.5 text-[#b5dec0]" />
              ) : (
                <EyeOff className="w-3.5 h-3.5 text-[#b5dec0]" />
              )}
              <span>Phiên âm: {showReading ? "Bật" : "Tắt"}</span>
            </button>
            <div className="px-3 py-1.5 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-200">
              AI thử:{" "}
              <strong className="text-[#3d654a] dark:text-[#b5dec0]">
                {aiQuota}/3
              </strong>
            </div>
          </div>
        </div>

        {/* Compact Learner Watch Mockup Frame */}
        <div
          data-landing-motion="up"
          data-delay="80"
          className="rounded-3xl bg-white dark:bg-slate-950 border border-slate-200/90 dark:border-slate-800 shadow-lg p-3 sm:p-4"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch">
            {/* LEFT (7 cols): Metadata Bar + Video Player + Speaker Avatar & Subtitle Strip */}
            <div className="lg:col-span-7 flex flex-col gap-2.5 min-w-0">
              {/* Top Video Info Bar (matching Learner Watch) */}
              <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-[11px]">
                <div className="flex items-center gap-2 min-w-0">
                  <Film className="w-3.5 h-3.5 text-[#5B8267] dark:text-[#b5dec0] shrink-0" />
                  <span className="font-semibold text-[#2D3436] dark:text-slate-100 truncate">
                    Vlog Tokyo · Dạo phố Shibuya
                  </span>
                  <span className="hidden sm:inline-flex px-2 py-0.5 rounded-md bg-white dark:bg-slate-950 border border-slate-200/80 dark:border-slate-700 text-[10px] font-medium text-slate-600 dark:text-slate-300">
                    Đời sống & Du lịch
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="px-2 py-0.5 rounded-md bg-[#5B8267]/12 dark:bg-[#5B8267]/25 text-[#3d654a] dark:text-[#b5dec0] text-[10px] font-semibold">
                    N3–N2
                  </span>
                  <button
                    type="button"
                    onClick={onOpenImportModal}
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-[#5B8267] hover:bg-[#4a6b54] text-white text-[10px] font-semibold transition-colors"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Video của bạn</span>
                  </button>
                </div>
              </div>

              {/* Clean Video Player (no subtitle blocking the frame) */}
              <div className="relative rounded-2xl overflow-hidden bg-slate-950 border border-slate-200/70 dark:border-slate-800">
                <div className="relative aspect-[16/9] max-h-[255px] w-full overflow-hidden">
                  <img
                    src={sentence.image}
                    alt="Khung hình video học tiếng Nhật"
                    className="w-full h-full object-cover opacity-90 transition-all duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-slate-950/25" />

                  {/* Top-right compact player icons (like Learner Watch) */}
                  <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        toast("Đang bật âm thanh gốc của đoạn hội thoại.", {
                          icon: "🔊",
                        })
                      }
                      aria-label="Âm thanh video"
                      className="w-7 h-7 rounded-lg bg-slate-950/65 hover:bg-slate-900 text-white/90 flex items-center justify-center backdrop-blur-sm border border-white/10 transition-colors"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowReading((prev) => !prev)}
                      title={
                        showReading ? "Ẩn phiên âm" : "Hiện phiên âm cách đọc"
                      }
                      aria-label="Bật hoặc tắt phiên âm"
                      className={`w-7 h-7 rounded-lg flex items-center justify-center backdrop-blur-sm border transition-colors ${
                        showReading
                          ? "bg-[#5B8267] border-[#7da78c]/60 text-white"
                          : "bg-slate-950/65 border-white/10 text-white/80 hover:bg-slate-900"
                      }`}
                    >
                      <Captions className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Slim Bottom Scrubber Overlay */}
                  <div className="absolute inset-x-0 bottom-0 px-3.5 pb-2.5 pt-6 space-y-1.5">
                    <button
                      type="button"
                      aria-label="Chuyển sang câu hội thoại tiếp theo"
                      onClick={handleCycleSentence}
                      className="relative block w-full h-1 bg-white/25 rounded-full overflow-hidden cursor-pointer"
                    >
                      <span
                        className="block h-full bg-[#5B8267] transition-all duration-500 rounded-full"
                        style={{ width: sentence.progress }}
                      />
                    </button>
                    <div className="flex items-center justify-between text-[11px] text-slate-200">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleCycleSentence}
                          title="Chuyển câu tiếp theo"
                          className="w-6 h-6 rounded-full bg-[#5B8267] hover:bg-[#4a6b54] text-white flex items-center justify-center transition-colors"
                        >
                          <Play className="w-3 h-3 fill-white ml-0.5" />
                        </button>
                        <span className="font-mono text-[#b5dec0]">
                          {sentence.time} / 04:32
                        </span>
                      </div>
                      <span className="text-[10px] text-slate-300">
                        Tách cụm tự nhiên · 1.0x
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Below-Video Strip: Speaker Avatar (Left) + Active Subtitle Card (Right) */}
              <div className="flex items-stretch gap-2.5">
                {/* Speaker Avatar Card */}
                <div className="w-16 sm:w-20 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-2 flex flex-col items-center justify-center gap-1 shrink-0">
                  <span
                    className={`w-8 h-8 rounded-full text-xs font-extrabold flex items-center justify-center shadow-xs ${sentence.speakerBadgeClass}`}
                  >
                    {sentence.speakerInitial}
                  </span>
                  <span className="text-[11px] font-semibold text-[#2D3436] dark:text-slate-200 truncate max-w-full">
                    {sentence.speaker}
                  </span>
                </div>

                {/* Clickable Subtitle Strip */}
                <div className="flex-1 min-w-0 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 px-3 py-2.5 flex flex-col items-center justify-center text-center gap-1">
                  <div
                    className={`landing-ruby-light inline-flex flex-wrap items-center justify-center gap-1 ${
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
                          className={`px-2 py-0.5 rounded-lg font-japanese text-sm sm:text-base transition-all cursor-pointer ${
                            isSelected
                              ? "bg-[#5B8267] text-white font-semibold shadow-xs"
                              : "text-[#2D3436] dark:text-slate-100 hover:bg-[#5B8267]/12 dark:hover:bg-[#5B8267]/25"
                          }`}
                        >
                          <RubyText parts={tok.parts} />
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-400 leading-snug">
                    {sentence.vi}
                  </p>
                </div>
              </div>
            </div>

            {/* RIGHT (5 cols): Learner Watch 3-Tab Sidebar */}
            <div className="lg:col-span-5 rounded-2xl bg-slate-50/75 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 flex flex-col justify-between overflow-hidden">
              <div>
                {/* Underline Tabs (Giải thích · Trợ lý AI · Phụ đề) */}
                <div className="grid grid-cols-3 border-b border-slate-200/80 dark:border-slate-800 bg-white/70 dark:bg-slate-900">
                  {(
                    [
                      { id: "explain", label: "Giải thích" },
                      { id: "ai", label: "Trợ lý AI" },
                      { id: "subtitles", label: "Phụ đề" },
                    ] as const
                  ).map((tab) => {
                    const isActive = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveTab(tab.id)}
                        className={`py-2.5 text-xs font-semibold border-b-2 transition-colors ${
                          isActive
                            ? "border-[#5B8267] dark:border-[#b5dec0] text-[#3d654a] dark:text-[#b5dec0] bg-white dark:bg-slate-900"
                            : "border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                {/* Tab Content */}
                <div className="p-4">
                  {activeTab === "explain" && (
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-slate-200/80 dark:border-slate-800">
                        <div>
                          <div className="flex items-center flex-wrap gap-1.5">
                            <h3 className="font-japanese text-xl font-bold text-[#2D3436] dark:text-white landing-ruby-light">
                              <RubyText parts={token.parts} />
                            </h3>
                            <span className="px-2 py-0.5 rounded-full bg-[#5B8267]/12 dark:bg-[#5B8267]/25 text-[#3d654a] dark:text-[#b5dec0] text-[10px] font-semibold">
                              {token.pos}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                            {token.lemma}
                          </p>
                        </div>
                        <span className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-950 border border-[#5B8267]/30 dark:border-[#7da78c]/40 text-xs font-semibold text-[#2D3436] dark:text-slate-100 shrink-0">
                          {token.meaning}
                        </span>
                      </div>

                      <div className="rounded-xl bg-white dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 p-3 space-y-1">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#3d654a] dark:text-[#b5dec0]">
                          Ví dụ thực tế
                        </p>
                        <p className="font-japanese text-xs sm:text-sm font-medium text-[#2D3436] dark:text-slate-100">
                          {token.exJp}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {token.exVi}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => setActiveTab("ai")}
                        className="w-full py-2 px-3 rounded-xl bg-[#f3f7f4] dark:bg-slate-950 hover:bg-[#e5efe8] dark:hover:bg-[#5B8267]/20 border border-[#5B8267]/25 dark:border-[#7da78c]/35 text-xs font-semibold text-[#3d654a] dark:text-[#b5dec0] flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Xem Trợ lý AI giải thích ngữ cảnh</span>
                      </button>
                    </div>
                  )}

                  {activeTab === "ai" && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-japanese text-base font-bold text-[#2D3436] dark:text-white landing-ruby-light">
                          <RubyText parts={token.parts} />
                        </span>
                        <span className="text-[11px] font-semibold text-[#3d654a] dark:text-[#b5dec0]">
                          {token.meaning}
                        </span>
                      </div>

                      <div className="rounded-xl bg-white dark:bg-slate-950 border border-[#5B8267]/25 dark:border-[#7da78c]/35 p-3.5 space-y-2">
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
                          <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed pt-2 border-t border-slate-200/80 dark:border-slate-800">
                            <span className="font-semibold text-[#3d654a] dark:text-[#b5dec0]">
                              ✦ Mẹo giao tiếp thực tế:{" "}
                            </span>
                            Cách diễn đạt này giữ được sự tự nhiên như người bản
                            xứ Tokyo và bạn có thể áp dụng ngay trong hội thoại
                            hằng ngày.
                          </p>
                        )}
                      </div>
                    </div>
                  )}

                  {activeTab === "subtitles" && (
                    <div className="space-y-2 max-h-[250px] overflow-y-auto pr-0.5">
                      {DEMO_SENTENCES.map((item, idx) => {
                        const isActive = idx === sentenceIdx;
                        return (
                          <button
                            key={item.time}
                            type="button"
                            onClick={() => onSelectSentence(idx, 0)}
                            className={`w-full text-left p-2.5 rounded-xl border transition-all ${
                              isActive
                                ? "bg-white dark:bg-slate-950 border-[#5B8267] dark:border-[#7da78c] shadow-xs"
                                : "bg-white/60 dark:bg-slate-950/60 border-slate-200/80 dark:border-slate-800 hover:border-[#5B8267]/45"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <div className="flex items-center gap-1.5">
                                <span className="font-mono text-[10px] font-semibold text-[#3d654a] dark:text-[#b5dec0]">
                                  {item.time}
                                </span>
                                <span
                                  className={`px-1.5 py-0.5 rounded-full text-[9px] font-bold ${item.speakerBadgeClass}`}
                                >
                                  {item.speaker}
                                </span>
                              </div>
                              <span className="text-[10px] text-slate-500 dark:text-slate-400">
                                {isActive ? "Đang phát" : "Chuyển tới"}
                              </span>
                            </div>
                            <p className="font-japanese text-xs sm:text-sm font-medium text-[#2D3436] dark:text-slate-100">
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
              </div>

              {/* Compact Bottom Action Bar */}
              <div className="px-4 py-3 border-t border-slate-200/80 dark:border-slate-800 bg-white/70 dark:bg-slate-900 flex items-center justify-between gap-2">
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Kèm khung hình & âm thanh 4 giây
                </span>
                <button
                  type="button"
                  onClick={() => onSaveWord(token.meaning)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#5B8267] hover:bg-[#4a6b54] dark:hover:bg-[#6b9678] text-white text-xs font-semibold shadow-xs transition-all active:scale-95 shrink-0"
                >
                  <BookmarkPlus className="w-3.5 h-3.5" />
                  <span>Lưu thẻ ôn tập</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
