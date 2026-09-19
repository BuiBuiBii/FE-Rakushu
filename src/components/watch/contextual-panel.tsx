"use client";

import React, { useState, useEffect } from "react";
import {
  Send,
  Sparkles,
  Volume2,
  BookOpen,
  HelpCircle,
  CheckCircle2,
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
  const [internalActiveTab, setInternalActiveTab] = useState<WatchTabType>("transcript");
  const [aiInputValue, setAiInputValue] = useState<string>("");

  const activeTab = externalActiveTab !== undefined ? externalActiveTab : internalActiveTab;
  const handleTabChange = (tab: WatchTabType) => {
    if (onTabChange) {
      onTabChange(tab);
    } else {
      setInternalActiveTab(tab);
    }
  };

  // Automatically switch to 'notes' (Giải thích & Ghi chú) when a word is clicked!
  useEffect(() => {
    if (selectedToken) {
      handleTabChange("notes");
    }
  }, [selectedToken]);

  return (
    <aside
      className="w-full md:w-[360px] lg:w-[380px] flex-shrink-0 flex flex-col bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm z-10 transition-opacity duration-300 h-full"
      data-purpose="contextual-learning"
    >
      {/* 1. Tab Navigation Header (3 Tabs) */}
      <div className="flex border-b border-gray-200 bg-gray-50 flex-shrink-0 select-none">
        <button
          type="button"
          onClick={() => handleTabChange("notes")}
          className={cn(
            "flex-1 py-2.5 px-1 text-[11px] font-bold tracking-tight uppercase whitespace-nowrap text-center transition-all duration-150 border-b-2",
            activeTab === "notes"
              ? "border-[#5B8267] text-[#5B8267] bg-white"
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
              ? "border-[#5B8267] text-[#5B8267] bg-white"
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
              ? "border-[#5B8267] text-[#5B8267] bg-white"
              : "border-transparent text-gray-500 hover:text-[#5B8267] hover:bg-gray-100/60"
          )}
        >
          Phụ đề
        </button>
      </div>

      {/* 2. Tab Content Areas */}
      <div className="flex-1 min-h-0 flex flex-col">
        {/* TAB 1: GIẢI THÍCH & GHI CHÚ */}
        {activeTab === "notes" && (
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5 text-xs text-slate-700">
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <span className="text-[10px] font-bold uppercase tracking-wider text-primary-700 bg-primary-50 px-2 py-0.5 rounded-full inline-block mb-1.5">
                Cụm từ đang chọn
              </span>
              <p className="text-base font-bold text-slate-900 mb-1">
                {selectedToken ? selectedToken.kanji : "京都の伝統的な街並み"}
              </p>
              <p className="text-slate-600">
                {selectedToken?.meaning ||
                  "Cụm danh từ: Cảnh quan những con phố truyền thống ở Kyoto."}
              </p>
            </div>

            <div className="space-y-2">
              <h4 className="font-bold text-slate-800 flex items-center gap-1.5 uppercase text-[11px] tracking-wider">
                <BookOpen className="w-3.5 h-3.5 text-primary-600" />
                Phân tích ngữ pháp
              </h4>
              <ul className="space-y-1.5 text-slate-600 pl-1 list-disc list-inside">
                <li>
                  <strong className="text-slate-800">〜的 (teki):</strong> Hậu tố biến danh từ thành tính từ mang nghĩa "mang tính chất...".
                </li>
                <li>
                  <strong className="text-slate-800">〜が好き (ga suki):</strong> Biểu thị tân ngữ yêu thích đối với danh từ đi kèm trợ từ が.
                </li>
              </ul>
            </div>
          </div>
        )}

        {/* TAB 2: TRỢ LÝ AI */}
        {activeTab === "ai" && (
          <div className="flex-1 flex flex-col min-h-0">
            {/* AI Messages Stream */}
            <div className="flex-1 overflow-y-auto p-3 space-y-3">
              <div className="bg-slate-100/90 rounded-2xl rounded-tl-sm p-3 text-xs leading-relaxed text-slate-700 border border-slate-200/70">
                <div className="flex items-center gap-1.5 mb-1 text-primary-700 font-semibold text-[11px]">
                  <Sparkles className="w-3.5 h-3.5" />
                  Trợ lý AI Rakushu
                </div>
                Chào bạn! Tôi là trợ lý AI của Rakushu. Bạn cần tôi giúp gì về câu:{" "}
                <span className="font-bold text-slate-900">
                  「京都の伝統的な街並みが大好きです」
                </span>{" "}
                không?
              </div>

              <div className="p-2.5 bg-emerald-50/60 border border-emerald-200/60 rounded-xl text-xs space-y-1.5">
                <p className="font-semibold text-emerald-900 text-[11px]">
                  • PHÂN TÍCH CẤU TRÚC
                </p>
                <p className="text-slate-600">
                  Cụm <strong className="text-slate-800">京都の伝統的な街並み</strong> đóng vai trò là tân ngữ (đối tượng) của hành động yêu thích.
                </p>
                <div className="text-[11px] text-slate-500 pt-1 space-y-0.5">
                  <p>• <strong>京都 (Kyoto):</strong> Địa danh cố đô Kyoto.</p>
                  <p>• <strong>の:</strong> Trợ từ sở hữu cách kết nối 2 danh từ.</p>
                  <p>• <strong>伝統的な (Dentouteki-na):</strong> Tính từ đuôi na nghĩa là truyền thống.</p>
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
                  className="w-full text-xs pl-3 pr-8 py-2 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#5B8267]"
                />
                <button
                  type="button"
                  className="absolute right-2 top-2 text-[#5B8267] hover:text-[#496852] transition-colors"
                  title="Gửi câu hỏi"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: PHỤ ĐỀ (TRANSCRIPT LIST UI WITH SYNC PLAYBACK) */}
        {activeTab === "transcript" && (
          <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-2.5 select-none">
            {subtitles.map((sub) => {
              const isActive = sub.id === activeSubtitleId;

              return (
                <div
                  key={sub.id}
                  onClick={() => onSeekSubtitle(sub.timeInSeconds, sub.id)}
                  className={cn(
                    "cursor-pointer rounded-lg p-2.5 transition-all duration-200",
                    isActive
                      ? "bg-teal-50/90 border-l-4 border-teal-500 shadow-sm"
                      : "hover:bg-slate-100 border border-transparent"
                  )}
                  title="Nhấp để đồng bộ và phát câu này"
                >
                  {/* Timestamp & Active Indicator Header */}
                  <div className="flex items-center justify-between mb-0.5">
                    <span
                      className={cn(
                        "text-xs font-mono font-medium flex items-center gap-1.5",
                        isActive ? "text-teal-600 font-bold" : "text-slate-400"
                      )}
                    >
                      {isActive && (
                        <Volume2 className="w-3.5 h-3.5 text-teal-600 animate-pulse" />
                      )}
                      {sub.timestamp}
                    </span>

                    {isActive && (
                      <span className="text-[10px] font-semibold uppercase tracking-wider bg-teal-100 text-teal-800 px-1.5 py-0.5 rounded">
                        Đang phát
                      </span>
                    )}
                  </div>

                  {/* Japanese Sentence */}
                  <p
                    className={cn(
                      "text-sm font-bold leading-snug",
                      isActive ? "text-teal-950" : "text-slate-800"
                    )}
                  >
                    {sub.japanese}
                  </p>

                  {/* Vietnamese Translation */}
                  <p
                    className={cn(
                      "text-xs italic mt-0.5 leading-normal",
                      isActive ? "text-teal-700" : "text-slate-500"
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
