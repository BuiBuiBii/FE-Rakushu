"use client";

import React, { useState, useEffect } from "react";
import {
  Send,
  Sparkles,
  Volume2,
  BookOpen,
  RotateCcw,
  Star,
  Check,
} from "lucide-react";
import { SubtitleItem, WatchTabType, WordToken } from "@/types/watch";
import { cn } from "@/lib/utils";

interface ContextualPanelProps {
  subtitles: SubtitleItem[];
  activeSubtitleId: string;
  onSeekSubtitle: (timeInSeconds: number, subtitleId: string) => void;
  selectedToken?: WordToken | null;
  activeTab?: WatchTabType;
  onTabChange?: (tab: WatchTabType) => void;
}

export function ContextualPanel({
  subtitles,
  activeSubtitleId,
  onSeekSubtitle,
  selectedToken,
  activeTab: externalActiveTab,
  onTabChange,
}: ContextualPanelProps) {
  const [internalActiveTab, setInternalActiveTab] = useState<WatchTabType>("notes");
  const [aiInputValue, setAiInputValue] = useState<string>("");
  
  // Trạng thái phát lại câu 1 lần (tự động reset sau 1 giây, không lặp riết)
  const [replayingSubtitleId, setReplayingSubtitleId] = useState<string | null>(null);

  // State lưu từ vựng vào Flashcard SRS
  const [savedTokenIds, setSavedTokenIds] = useState<Set<string>>(new Set());

  const activeTab = externalActiveTab !== undefined ? externalActiveTab : internalActiveTab;
  const handleTabChange = (tab: WatchTabType) => {
    if (onTabChange) {
      onTabChange(tab);
    } else {
      setInternalActiveTab(tab);
    }
  };

  // Tự động chuyển thẳng sang tab 'notes' (Giải thích & Ghi chú) khi người dùng nhấp vào từ trên phụ đề
  useEffect(() => {
    if (selectedToken) {
      handleTabChange("notes");
    }
  }, [selectedToken]);

  const currentToken = selectedToken || {
    id: "tok-2-1",
    kanji: "京都の",
    furigana: "きょうとの",
    romaji: "kyouto no",
    sinoVietnamese: "KINH ĐÔ",
    meaning: "Thuộc về cố đô Kyoto (Địa danh lịch sử nổi tiếng của Nhật Bản).",
  };

  const isTokenSaved = savedTokenIds.has(currentToken.id);

  const handleToggleSaveFlashcard = () => {
    setSavedTokenIds((prev) => {
      const next = new Set(prev);
      if (next.has(currentToken.id)) {
        next.delete(currentToken.id);
      } else {
        next.add(currentToken.id);
      }
      return next;
    });
  };

  // Hàm xử lý phát lại câu ĐÚNG 1 LẦN (bấm 1 lần là phát lại rồi thôi, không giữ lặp mãi)
  const handleReplayOnce = (sub: SubtitleItem) => {
    onSeekSubtitle(sub.timeInSeconds, sub.id);
    setReplayingSubtitleId(sub.id);
    setTimeout(() => {
      setReplayingSubtitleId(null);
    }, 1200);
  };

  return (
    <aside
      className="w-full md:w-[360px] lg:w-[380px] flex-shrink-0 flex flex-col bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm z-10 transition-opacity duration-300 h-full"
      data-purpose="contextual-learning"
    >
      {/* 1. Tab Navigation Header (Màu chủ đạo: 🟢 Xanh matcha #5B8267) */}
      <div className="flex border-b border-gray-200 bg-gray-50 flex-shrink-0 select-none">
        <button
          type="button"
          onClick={() => handleTabChange("notes")}
          className={cn(
            "flex-1 py-2.5 px-1 text-[11px] font-bold tracking-tight uppercase whitespace-nowrap text-center transition-all duration-150 border-b-2",
            activeTab === "notes"
              ? "border-[#5B8267] text-[#5B8267] bg-white shadow-xs"
              : "border-transparent text-gray-500 hover:text-[#5B8267] hover:bg-gray-100/60"
          )}
        >
          Giải thích &amp; Ghi chú
        </button>

        <button
          type="button"
          onClick={() => handleTabChange("ai")}
          className={cn(
            "flex-1 py-2.5 px-1 text-[11px] font-bold tracking-tight uppercase whitespace-nowrap text-center transition-all duration-150 border-b-2",
            activeTab === "ai"
              ? "border-[#5B8267] text-[#5B8267] bg-white shadow-xs"
              : "border-transparent text-gray-500 hover:text-[#5B8267] hover:bg-gray-100/60"
          )}
        >
          Trợ lý AI
        </button>

        <button
          type="button"
          onClick={() => handleTabChange("transcript")}
          className={cn(
            "flex-1 py-2.5 px-1 text-[11px] font-bold tracking-tight uppercase whitespace-nowrap text-center transition-all duration-150 border-b-2",
            activeTab === "transcript"
              ? "border-[#5B8267] text-[#5B8267] bg-white shadow-xs"
              : "border-transparent text-gray-500 hover:text-[#5B8267] hover:bg-gray-100/60"
          )}
        >
          Phụ đề
        </button>
      </div>

      {/* 2. Tab Content Areas */}
      <div className="flex-1 min-h-0 flex flex-col">
        {/* TAB 1: GIẢI THÍCH & GHI CHÚ (Tra cứu tức thì - Không phân chia cấp bậc N1-N5) */}
        {activeTab === "notes" && (
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5 text-xs text-slate-700">
            {/* Card Tra cứu từ vựng chi tiết */}
            <div className="p-3.5 bg-slate-50/90 rounded-xl border border-slate-200/90 shadow-2xs space-y-2.5">
              {/* Header Card: Tag đang chọn (Đã bỏ cấp bậc N1-N5) */}
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#E8A33D] bg-[#E8A33D]/10 px-2 py-0.5 rounded-md border border-[#E8A33D]/30 inline-block">
                  Từ vựng đang chọn
                </span>
                <span className="text-[10px] font-medium text-slate-400">
                  Nhấp từ trên video để đổi
                </span>
              </div>

              {/* Kanji & Furigana chuẩn Noto Sans JP */}
              <div className="pt-0.5">
                {currentToken.furigana && (
                  <p className="font-japanese text-xs text-[#5B8267] font-semibold leading-none mb-1">
                    {currentToken.furigana}
                  </p>
                )}
                <h3 className="font-japanese text-2xl font-bold text-slate-900 leading-tight">
                  {currentToken.kanji}
                </h3>
                {currentToken.romaji && (
                  <p className="text-[11px] text-slate-400 italic mt-0.5 font-mono">
                    /{currentToken.romaji}/
                  </p>
                )}
              </div>

              {/* Âm Hán Việt */}
              {currentToken.sinoVietnamese && (
                <div className="flex items-center gap-1.5 text-xs bg-white px-2.5 py-1 rounded-lg border border-slate-200/80">
                  <span className="font-semibold text-slate-500">Hán Việt:</span>
                  <span className="font-bold text-slate-800 tracking-wider uppercase">
                    {currentToken.sinoVietnamese}
                  </span>
                </div>
              )}

              {/* Định nghĩa tiếng Việt theo ngữ cảnh */}
              <div className="pt-1 text-slate-700 leading-relaxed">
                <span className="font-semibold text-slate-800">Ý nghĩa: </span>
                <span>{currentToken.meaning || "Từ vựng tiếng Nhật trong ngữ cảnh câu."}</span>
              </div>

              {/* Nút [⭐ Lưu vào Flashcard SRS] - Phối hợp: 🔵 Xanh trời (#2E90D9) + ⭐ Cam mật ong (#E8A33D) -> Chuyển 🟢 Xanh matcha (#5B8267) khi đã lưu */}
              <div className="pt-1.5">
                <button
                  type="button"
                  onClick={handleToggleSaveFlashcard}
                  className={cn(
                    "w-full py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-all duration-200 shadow-xs active:scale-[0.98]",
                    isTokenSaved
                      ? "bg-[#5B8267] text-white border border-[#476852] shadow-sm"
                      : "bg-[#2E90D9] hover:bg-[#257bbb] text-white"
                  )}
                >
                  {isTokenSaved ? (
                    <>
                      <Check className="w-4 h-4 text-white" />
                      <span>✓ Đã lưu vào Flashcard SRS</span>
                    </>
                  ) : (
                    <>
                      <Star className="w-4 h-4 fill-[#E8A33D] text-[#E8A33D]" />
                      <span>⭐ Lưu vào Flashcard SRS</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Phân tích ngữ pháp */}
            <div className="space-y-2 pt-1">
              <h4 className="font-bold text-slate-800 flex items-center gap-1.5 uppercase text-[11px] tracking-wider">
                <BookOpen className="w-3.5 h-3.5 text-[#2E90D9]" />
                Phân tích ngữ pháp câu này
              </h4>
              <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-2 text-slate-600">
                <p>
                  <strong className="text-slate-800 font-japanese">〜的 (teki):</strong> Hậu tố biến danh từ thành tính từ mang tính chất... (VD: 伝統的 - mang tính truyền thống).
                </p>
                <p>
                  <strong className="text-slate-800 font-japanese">〜が好き (ga suki):</strong> Biểu thị tân ngữ yêu thích đối với danh từ đi kèm trợ từ が.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: TRỢ LÝ AI */}
        {activeTab === "ai" && (
          <div className="flex-1 flex flex-col min-h-0">
            {/* AI Messages Stream */}
            <div className="flex-1 overflow-y-auto p-3 space-y-3">
              <div className="bg-slate-100/90 rounded-2xl rounded-tl-sm p-3 text-xs leading-relaxed text-slate-700 border border-slate-200/70">
                <div className="flex items-center gap-1.5 mb-1 text-[#5B8267] font-semibold text-[11px]">
                  <Sparkles className="w-3.5 h-3.5" />
                  Trợ lý AI Rakushu
                </div>
                Chào bạn! Tôi là trợ lý AI của Rakushu. Bạn cần tôi giúp gì về câu:{" "}
                <span className="font-bold text-slate-900 font-japanese">
                  「京都の伝統的な街並みが大好きです」
                </span>{" "}
                không?
              </div>

              <div className="p-2.5 bg-[#5B8267]/10 border border-[#5B8267]/20 rounded-xl text-xs space-y-1.5">
                <p className="font-semibold text-[#5B8267] text-[11px]">
                  • PHÂN TÍCH CẤU TRÚC
                </p>
                <p className="text-slate-600">
                  Cụm <strong className="text-slate-800 font-japanese">京都の伝統的な街並み</strong> đóng vai trò là tân ngữ (đối tượng) của hành động yêu thích.
                </p>
                <div className="text-[11px] text-slate-500 pt-1 space-y-0.5">
                  <p>• <strong className="font-japanese">京都 (Kyoto):</strong> Địa danh cố đô Kyoto.</p>
                  <p>• <strong className="font-japanese">の:</strong> Trợ từ sở hữu cách kết nối 2 danh từ.</p>
                  <p>• <strong className="font-japanese">伝統的な (Dentouteki-na):</strong> Tính từ đuôi na nghĩa là truyền thống.</p>
                </div>
              </div>
            </div>

            {/* AI Input & Quick Chips */}
            <div className="p-2.5 border-t border-slate-200 bg-white space-y-2">
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                <button
                  type="button"
                  onClick={() => setAiInputValue("Giải thích ngữ pháp câu này")}
                  className="px-2 py-0.5 text-[10px] bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-full whitespace-nowrap transition-colors"
                >
                  Phân tích ngữ pháp
                </button>
                <button
                  type="button"
                  onClick={() => setAiInputValue("Cho ví dụ tương tự")}
                  className="px-2 py-0.5 text-[10px] bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-full whitespace-nowrap transition-colors"
                >
                  Ví dụ tương tự
                </button>
              </div>

              <div className="relative">
                <input
                  type="text"
                  value={aiInputValue}
                  onChange={(e) => setAiInputValue(e.target.value)}
                  placeholder="Hỏi AI về cụm từ này..."
                  className="w-full text-xs pl-3 pr-8 py-2 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#5B8267] focus:border-[#5B8267]"
                />
                <button
                  type="button"
                  className="absolute right-2 top-2 text-[#5B8267] hover:text-[#476852] transition-colors"
                  title="Gửi câu hỏi"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: PHỤ ĐỀ (TRANSCRIPT LIST UI WITH SYNC PLAYBACK & REPLAY ONCE) */}
        {activeTab === "transcript" && (
          <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-2 select-none">
            {subtitles.map((sub) => {
              const isActive = sub.id === activeSubtitleId;
              const isReplaying = replayingSubtitleId === sub.id;

              return (
                <div
                  key={sub.id}
                  onClick={() => onSeekSubtitle(sub.timeInSeconds, sub.id)}
                  className={cn(
                    "cursor-pointer rounded-lg p-2.5 transition-all duration-200",
                    isActive
                      ? "bg-[#5B8267]/10 border-l-4 border-[#5B8267] shadow-xs"
                      : "hover:bg-slate-50 border border-transparent"
                  )}
                  title="Nhấp để đồng bộ và phát câu này"
                >
                  {/* Timestamp, Replay Button & Active Indicator Header */}
                  <div className="flex items-center justify-between mb-1">
                    <span
                      className={cn(
                        "text-xs font-mono font-medium flex items-center gap-1.5",
                        isActive ? "text-[#5B8267] font-bold" : "text-slate-400"
                      )}
                    >
                      {isActive && (
                        <Volume2 className="w-3.5 h-3.5 text-[#5B8267] animate-pulse" />
                      )}
                      {sub.timestamp}
                    </span>

                    <div className="flex items-center gap-1.5">
                      {/* Nút Phát lại 1 lần với màu 🟠 Cam mật ong (#E8A33D) */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleReplayOnce(sub);
                        }}
                        className={cn(
                          "flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold transition-all active:scale-95",
                          isReplaying
                            ? "bg-[#E8A33D] text-white shadow-xs animate-pulse"
                            : "text-[#E8A33D] hover:bg-[#E8A33D]/10 border border-[#E8A33D]/30"
                        )}
                        title="Phát lại câu này 1 lần (Shadowing repeat)"
                      >
                        <RotateCcw className={cn("w-3 h-3", isReplaying && "animate-spin")} />
                        <span>{isReplaying ? "Đang phát lại..." : "Phát lại ↺"}</span>
                      </button>

                      {/* Badge Đang phát với màu 🟢 Xanh matcha (#5B8267) */}
                      {isActive && (
                        <span className="text-[10px] font-bold uppercase tracking-wider bg-[#5B8267]/15 text-[#5B8267] border border-[#5B8267]/30 px-2 py-0.5 rounded-full">
                          Đang phát
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Japanese Sentence */}
                  <p
                    className={cn(
                      "font-japanese text-sm leading-snug",
                      isActive ? "text-slate-950 font-bold" : "text-slate-800 font-medium"
                    )}
                  >
                    {sub.japanese}
                  </p>

                  {/* Vietnamese Translation với màu 🔵 Xanh trời (#2E90D9) khi đang phát */}
                  <p
                    className={cn(
                      "text-xs mt-0.5 leading-normal",
                      isActive ? "text-[#2E90D9] font-medium" : "text-slate-500"
                    )}
                  >
                    {sub.vietnamese}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
}
