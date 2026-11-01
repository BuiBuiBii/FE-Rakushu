"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  Send,
  Sparkles,
  Volume2,
  BookOpen,
  RotateCcw,
  Star,
  Check,
  Users,
  User,
  ChevronDown,
  Loader2,
} from "lucide-react";
import { SubtitleItem, WatchTabType, WordToken } from "@/types/watch";
import { cn } from "@/lib/utils";
import toast from "react-hot-toast";
import { srsApi } from "@/api/srs.api";
import { getApiErrorMessage } from "@/lib/api-error";

interface LearnerCharacterSpeaker {
  id: string;
  name: string;
  japaneseName?: string;
  themeColor: string;
  linesCount: number;
}

interface ContextualPanelProps {
  subtitles: SubtitleItem[];
  activeSubtitleId: string;
  onSeekSubtitle: (timeInSeconds: number, subtitleId: string) => void;
  selectedToken?: WordToken | null;
  activeTab?: WatchTabType;
  onTabChange?: (tab: WatchTabType) => void;
  onSelectToken?: (token: WordToken) => void;
  className?: string;
}

export function ContextualPanel({
  subtitles,
  activeSubtitleId,
  onSeekSubtitle,
  selectedToken,
  activeTab: externalActiveTab,
  onTabChange,
  onSelectToken,
  className,
}: ContextualPanelProps) {
  const [internalActiveTab, setInternalActiveTab] = useState<WatchTabType>("notes");
  const [aiInputValue, setAiInputValue] = useState<string>("");
  
  // Trạng thái phát lại câu 1 lần (tự động reset sau 1 giây, không lặp riết)
  const [replayingSubtitleId, setReplayingSubtitleId] = useState<string | null>(null);

  // State lưu từ vựng vào Flashcard SRS (Part 3.1)
  const [savedTokenIds, setSavedTokenIds] = useState<Set<string>>(new Set());
  const [savedItemMap, setSavedItemMap] = useState<Map<string, string>>(new Map()); // tokenId/meaningId -> srsItemId
  const [isSavingToken, setIsSavingToken] = useState<boolean>(false);

  // Tự động đồng bộ các từ vựng đã có trong Sổ tay SRS của người học
  useEffect(() => {
    let isMounted = true;
    const fetchSavedItems = async () => {
      try {
        const items = await srsApi.getItems("All");
        if (!isMounted) return;
        const savedIds = new Set<string>();
        const map = new Map<string, string>();
        items.forEach((item) => {
          if (item.knowledgeMeaningId) {
            savedIds.add(item.knowledgeMeaningId);
            map.set(item.knowledgeMeaningId, item.id);
          }
          if (item.learningUnitId) {
            savedIds.add(item.learningUnitId);
            map.set(item.learningUnitId, item.id);
          }
          if (item.expression) {
            savedIds.add(item.expression);
            map.set(item.expression, item.id);
          }
        });
        setSavedTokenIds((prev) => {
          const next = new Set(prev);
          savedIds.forEach((id) => next.add(id));
          return next;
        });
        setSavedItemMap((prev) => {
          const next = new Map(prev);
          map.forEach((val, key) => next.set(key, val));
          return next;
        });
      } catch (err) {
        // Không gián đoạn nếu học viên chưa đăng nhập hoặc offline
      }
    };
    fetchSavedItems();
    return () => {
      isMounted = false;
    };
  }, []);

  // Trạng thái bộ lọc nhân vật (Filter Character Speaker giống Curator)
  const [selectedSpeakerFilter, setSelectedSpeakerFilter] = useState<string>("all");
  const [isCharFilterDropdownOpen, setIsCharFilterDropdownOpen] = useState<boolean>(false);

  // Thống kê nhân vật và số câu thoại xuất hiện
  const charactersWithCounts = useMemo<LearnerCharacterSpeaker[]>(() => {
    const map = new Map<string, LearnerCharacterSpeaker>();

    subtitles.forEach((sub) => {
      if (sub.speaker) {
        const id = sub.speaker.id || sub.speaker.speakerLabel || sub.speaker.name || "unknown";
        const name = sub.speaker.name || sub.speaker.speakerLabel || "Nhân vật";
        const japaneseName = sub.speaker.japaneseName || undefined;
        const themeColor = sub.speaker.themeColor || "#5B8267";

        const existing = map.get(id);
        if (existing) {
          existing.linesCount += 1;
        } else {
          map.set(id, {
            id,
            name,
            japaneseName,
            themeColor,
            linesCount: 1,
          });
        }
      }
    });

    return Array.from(map.values());
  }, [subtitles]);

  const activeFilteredCharacter =
    selectedSpeakerFilter === "all"
      ? null
      : charactersWithCounts.find((c) => c.id === selectedSpeakerFilter) || null;

  // Danh sách phụ đề sau khi lọc theo nhân vật
  const filteredSubtitles = useMemo(() => {
    if (selectedSpeakerFilter === "all") {
      return subtitles;
    }
    return subtitles.filter((sub) => {
      const id = sub.speaker?.id || sub.speaker?.speakerLabel || sub.speaker?.name;
      return id === selectedSpeakerFilter;
    });
  }, [subtitles, selectedSpeakerFilter]);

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

  const activeSub = subtitles.find((s) => s.id === activeSubtitleId) || subtitles[0];

  const currentToken: WordToken = selectedToken || (activeSub?.learningUnits?.[0] ? {
    id: activeSub.learningUnits[0].id,
    meaningId: activeSub.learningUnits[0].meaningId || activeSub.learningUnits[0].id,
    transcriptSegmentId: activeSub.learningUnits[0].transcriptSegmentId || activeSub.id,
    kanji: activeSub.learningUnits[0].expression,
    furigana: activeSub.learningUnits[0].reading,
    meaning: activeSub.learningUnits[0].meaning,
    japaneseMeaning: activeSub.learningUnits[0].japaneseMeaning,
    description: activeSub.learningUnits[0].description,
    jlpt: activeSub.learningUnits[0].jlptLevel,
    collection: activeSub.learningUnits[0].collection,
    type: activeSub.learningUnits[0].type,
  } : {
    id: "tok-2-1",
    transcriptSegmentId: activeSub?.id,
    kanji: "京都の",
    furigana: "きょうとの",
    romaji: "kyouto no",
    sinoVietnamese: "KINH ĐÔ",
    meaning: "Thuộc về cố đô Kyoto (Địa danh lịch sử nổi tiếng của Nhật Bản).",
  });

  const isTokenSaved =
    savedTokenIds.has(currentToken.id) ||
    (currentToken.meaningId ? savedTokenIds.has(currentToken.meaningId) : false) ||
    savedTokenIds.has(currentToken.kanji);

  const handleToggleSaveFlashcard = async () => {
    if (isSavingToken) return;
    const isCurrentlySaved = isTokenSaved;
    const targetId = currentToken.id;
    const meaningId = currentToken.meaningId || currentToken.id;
    const transcriptSegmentId = currentToken.transcriptSegmentId || activeSub?.id;

    if (!isCurrentlySaved) {
      setIsSavingToken(true);
      // Optimistic state update
      setSavedTokenIds((prev) => {
        const next = new Set(prev);
        next.add(targetId);
        if (meaningId) next.add(meaningId);
        next.add(currentToken.kanji);
        return next;
      });

      try {
        // Gọi API chuẩn mới: POST /api/srs/items ({ meaningId }) — đã decouple khỏi video
        if (meaningId && !meaningId.startsWith("tok-")) {
          const savedItem = await srsApi.saveItem({
            meaningId: meaningId,
          });
          if (savedItem?.id) {
            setSavedItemMap((prev) => {
              const next = new Map(prev);
              next.set(targetId, savedItem.id);
              next.set(meaningId, savedItem.id);
              next.set(currentToken.kanji, savedItem.id);
              return next;
            });
          }
        }

        toast.success(`Đã lưu "${currentToken.kanji}" vào Sổ tay ôn tập SRS!`, {
          id: `srs-save-${targetId}`,
          duration: 3000,
          icon: "✨",
        });
      } catch (err: any) {
        const errCode = err?.response?.data?.errorCode || err?.response?.data?.code;
        const status = err?.response?.status;

        // Bắt lỗi 409 SAVED_ITEM.DUPLICATE_MEANING / SAVED_ITEM.ALREADY_EXISTS: Từ vựng đã có trong sổ tay
        if (
          status === 409 ||
          errCode === "SAVED_ITEM.DUPLICATE_MEANING" ||
          errCode === "SAVED_ITEM.ALREADY_EXISTS" ||
          String(err?.response?.data?.message || "").toLowerCase().includes("duplicate") ||
          String(err?.response?.data?.message || "").toLowerCase().includes("already exists") ||
          String(err?.response?.data?.detail || "").toLowerCase().includes("duplicate") ||
          String(err?.response?.data?.detail || "").toLowerCase().includes("already exists")
        ) {
          // Giữ nguyên trạng thái đã lưu trên UI và thông báo nhẹ nhàng
          toast("Từ vựng này đã có trong Sổ tay ôn tập của bạn rồi!", {
            id: `srs-save-${targetId}`,
            duration: 3000,
            icon: "ℹ️",
          });
        } else {
          // Rollback optimistic state nếu là lỗi khác
          setSavedTokenIds((prev) => {
            const next = new Set(prev);
            next.delete(targetId);
            if (meaningId) next.delete(meaningId);
            next.delete(currentToken.kanji);
            return next;
          });
          console.error("Lỗi khi lưu từ vào SRS:", err);
          toast.error(getApiErrorMessage(err, "Không thể lưu từ vựng vào Sổ tay. Vui lòng thử lại!"));
        }
      } finally {
        setIsSavingToken(false);
      }
    } else {
      setIsSavingToken(true);
      // Gỡ bỏ từ vựng
      setSavedTokenIds((prev) => {
        const next = new Set(prev);
        next.delete(targetId);
        if (meaningId) next.delete(meaningId);
        next.delete(currentToken.kanji);
        return next;
      });

      const srsItemId = savedItemMap.get(targetId) || savedItemMap.get(meaningId) || savedItemMap.get(currentToken.kanji);
      if (srsItemId && !srsItemId.startsWith("tok-")) {
        try {
          await srsApi.deleteItem(srsItemId);
          setSavedItemMap((prev) => {
            const next = new Map(prev);
            next.delete(targetId);
            next.delete(meaningId);
            next.delete(currentToken.kanji);
            return next;
          });
        } catch (err) {
          console.warn("Xóa từ khỏi Sổ tay qua Backend thất bại:", err);
        }
      }

      toast(`Đã gỡ "${currentToken.kanji}" khỏi Sổ tay SRS`, {
        id: `srs-save-${targetId}`,
        duration: 2500,
      });
      setIsSavingToken(false);
    }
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
      className={cn(
        "w-full lg:col-span-5 flex-shrink-0 flex flex-col bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-sm z-10 transition-opacity duration-300 h-full min-h-0",
        className
      )}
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
              {/* Header Card: Tag đang chọn */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#5B8267] bg-[#5B8267]/10 px-2 py-0.5 rounded-md border border-[#5B8267]/30 inline-block">
                    {currentToken.collection || "Từ vựng / Thuật ngữ"}
                  </span>
                  {currentToken.jlpt && (
                    <span className="text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-300 px-1.5 py-0.5 rounded">
                      {currentToken.jlpt}
                    </span>
                  )}
                </div>
                {currentToken.type && (
                  <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-400 bg-slate-200/60 dark:bg-slate-800 px-2 py-0.5 rounded">
                    {currentToken.type}
                  </span>
                )}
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

              {/* Ý nghĩa tiếng Nhật gốc nếu có */}
              {currentToken.japaneseMeaning && (
                <div className="p-2.5 rounded-lg bg-white border border-slate-200/80 text-[11px] text-slate-600">
                  <span className="font-semibold text-slate-700">Giải nghĩa tiếng Nhật: </span>
                  <span className="font-japanese font-medium text-slate-800">{currentToken.japaneseMeaning}</span>
                </div>
              )}

              {/* Ghi chú ngữ cảnh / giải thích chi tiết */}
              {currentToken.description && (
                <div className="text-[11px] text-slate-500 italic bg-amber-50/50 p-2 rounded border border-amber-200/40">
                  💡 {currentToken.description}
                </div>
              )}

              {/* Nút [⭐ Lưu vào Flashcard SRS] - Phối hợp: 🔵 Xanh trời (#2E90D9) + ⭐ Cam mật ong (#E8A33D) -> Chuyển 🟢 Xanh matcha (#5B8267) khi đã lưu */}
              <div className="pt-1.5">
                <button
                  type="button"
                  disabled={isSavingToken}
                  onClick={handleToggleSaveFlashcard}
                  className={cn(
                    "w-full py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-all duration-200 shadow-xs active:scale-[0.98] cursor-pointer disabled:opacity-60",
                    isTokenSaved
                      ? "bg-[#5B8267] hover:bg-[#4d6f57] text-white border border-[#476852] shadow-sm"
                      : "bg-[#2E90D9] hover:bg-[#257bbb] text-white"
                  )}
                >
                  {isSavingToken ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-white" />
                      <span>{isTokenSaved ? "Đang gỡ bỏ..." : "Đang lưu vào Sổ tay..."}</span>
                    </>
                  ) : isTokenSaved ? (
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

            {/* Danh sách các đơn vị học tập trong câu thoại này */}
            {activeSub?.learningUnits && activeSub.learningUnits.length > 0 && (
              <div className="space-y-2 pt-1">
                <h4 className="font-bold text-slate-800 flex items-center justify-between uppercase text-[11px] tracking-wider">
                  <span className="flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#5B8267]" />
                    Đơn vị học tập trong câu ({activeSub.learningUnits.length})
                  </span>
                </h4>
                <div className="space-y-1.5">
                  {activeSub.learningUnits.map((lu) => {
                    const isSelected = currentToken.kanji === lu.expression;
                    return (
                      <button
                        key={lu.id}
                        type="button"
                        onClick={() => {
                          onSelectToken?.({
                            id: lu.id,
                            meaningId: lu.meaningId || lu.id,
                            transcriptSegmentId: lu.transcriptSegmentId || activeSub.id,
                            kanji: lu.expression,
                            furigana: lu.reading,
                            meaning: lu.meaning,
                            japaneseMeaning: lu.japaneseMeaning,
                            description: lu.description,
                            jlpt: lu.jlptLevel,
                            collection: lu.collection,
                            type: lu.type,
                          });
                        }}
                        className={cn(
                          "w-full text-left p-2.5 rounded-xl border transition-all flex items-start justify-between gap-2 cursor-pointer",
                          isSelected
                            ? "bg-[#5B8267]/10 border-[#5B8267] shadow-xs"
                            : "bg-white hover:bg-slate-50 border-slate-200/80"
                        )}
                      >
                        <div className="min-w-0">
                          <div className="font-japanese font-bold text-sm text-slate-900">
                            {lu.expression}
                          </div>
                          <div className="text-[11px] text-slate-600 truncate mt-0.5">
                            {lu.meaning}
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-1 shrink-0">
                          <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-slate-100 text-slate-600">
                            {lu.collection}
                          </span>
                          <span className="text-[9px] text-slate-400">
                            {lu.type}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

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

        {/* TAB 3: PHỤ ĐỀ (TRANSCRIPT LIST UI WITH CHARACTER FILTER & SYNC PLAYBACK & REPLAY ONCE) */}
        {activeTab === "transcript" && (
          <div className="flex-1 min-h-0 flex flex-col select-none">
            {/* Character Roster Filter Dropdown (Chỉ giữ mỗi dropdown lọc theo nhân vật) */}
            {charactersWithCounts.length > 0 && (
              <div className="p-2 sm:p-2.5 border-b border-slate-200/90 dark:border-slate-800/80 bg-slate-50/70 dark:bg-[#151f28] shrink-0 flex items-center justify-between gap-2">
                {/* Character Dropdown Selector */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setIsCharFilterDropdownOpen((prev) => !prev)}
                    className={cn(
                      "px-3 py-1.5 rounded-xl text-xs font-medium transition-all cursor-pointer flex items-center gap-1.5 border shadow-2xs",
                      activeFilteredCharacter
                        ? "text-white shadow-xs font-bold border-transparent"
                        : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200/90 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700/80"
                    )}
                    style={{
                      backgroundColor: activeFilteredCharacter
                        ? activeFilteredCharacter.themeColor
                        : undefined,
                    }}
                    title="Nhấp để chọn nhân vật lọc câu thoại"
                  >
                    {activeFilteredCharacter ? (
                      <>
                        <span
                          className="w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-bold text-white shrink-0 shadow-2xs"
                          style={{ backgroundColor: "rgba(255,255,255,0.3)" }}
                        >
                          {activeFilteredCharacter.name.charAt(0).toUpperCase()}
                        </span>
                        <span className="truncate max-w-[120px]">{activeFilteredCharacter.name}</span>
                        {activeFilteredCharacter.japaneseName && (
                          <span className="font-japanese text-[10px] hidden sm:inline truncate max-w-[80px] text-white/85">
                            ({activeFilteredCharacter.japaneseName})
                          </span>
                        )}
                        <span className="px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-white/25 text-white font-bold">
                          {activeFilteredCharacter.linesCount}
                        </span>
                        <ChevronDown className="w-3.5 h-3.5 text-white/80 shrink-0" />
                      </>
                    ) : (
                      <>
                        <User className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                        <span>Lọc theo nhân vật</span>
                        <span className="px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-200/60 dark:border-slate-600">
                          {charactersWithCounts.length}
                        </span>
                        <ChevronDown className="w-3.5 h-3.5 opacity-60 shrink-0" />
                      </>
                    )}
                  </button>

                  {isCharFilterDropdownOpen && (
                    <>
                      <div
                        className="fixed inset-0 z-30"
                        onClick={() => setIsCharFilterDropdownOpen(false)}
                      />
                      <div className="absolute left-0 top-full mt-1.5 z-40 w-72 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-700 shadow-xl overflow-hidden py-1.5 text-xs animate-in fade-in zoom-in-95">
                        <div className="px-3.5 py-2 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
                          <span className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                            <Users className="w-3.5 h-3.5 text-[#5B8267]" />
                            Danh sách nhân vật ({charactersWithCounts.length})
                          </span>
                          {activeFilteredCharacter && (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedSpeakerFilter("all");
                                setIsCharFilterDropdownOpen(false);
                              }}
                              className="text-[11px] text-[#5B8267] font-semibold hover:underline cursor-pointer"
                            >
                              Bỏ lọc
                            </button>
                          )}
                        </div>

                        <div className="max-h-60 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/60">
                          {/* Option Tất cả câu thoại */}
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedSpeakerFilter("all");
                              setIsCharFilterDropdownOpen(false);
                            }}
                            className={cn(
                              "w-full px-3.5 py-2 flex items-center justify-between gap-2 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer",
                              selectedSpeakerFilter === "all" && "bg-[#5B8267]/10 dark:bg-[#5B8267]/15 font-semibold text-[#5B8267]"
                            )}
                          >
                            <div className="flex items-center gap-2">
                              <span className="w-5 h-5 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-[10px] font-bold text-slate-600 dark:text-slate-300">
                                *
                              </span>
                              <span>Tất cả câu thoại</span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono bg-slate-100 dark:bg-slate-800 text-slate-500">
                                {subtitles.length} câu
                              </span>
                              {selectedSpeakerFilter === "all" && (
                                <Check className="w-3.5 h-3.5 text-[#5B8267] shrink-0" />
                              )}
                            </div>
                          </button>

                          {/* Từng nhân vật */}
                          {charactersWithCounts.map((char) => {
                            const isSelected = selectedSpeakerFilter === char.id;
                            return (
                              <button
                                key={char.id}
                                type="button"
                                onClick={() => {
                                  setSelectedSpeakerFilter(char.id);
                                  setIsCharFilterDropdownOpen(false);
                                }}
                                className={cn(
                                  "w-full px-3.5 py-2 flex items-center justify-between gap-2 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer",
                                  isSelected && "bg-[#5B8267]/10 dark:bg-[#5B8267]/15 font-semibold"
                                )}
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <span
                                    className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold text-white shrink-0 shadow-2xs"
                                    style={{ backgroundColor: char.themeColor }}
                                  >
                                    {char.name.charAt(0).toUpperCase()}
                                  </span>
                                  <div className="min-w-0 flex flex-col">
                                    <span className="text-slate-800 dark:text-slate-200 truncate font-medium">
                                      {char.name}
                                    </span>
                                    {char.japaneseName && (
                                      <span className="font-japanese text-[10px] text-slate-400 truncate">
                                        {char.japaneseName}
                                      </span>
                                    )}
                                  </div>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                  <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200/60 dark:border-slate-700">
                                    {char.linesCount} câu
                                  </span>
                                  {isSelected && (
                                    <Check className="w-3.5 h-3.5 text-[#5B8267] shrink-0" />
                                  )}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </>
                  )}
                </div>

                {/* Khi đang lọc một nhân vật, hiển thị nút bỏ lọc nhanh */}
                {activeFilteredCharacter && (
                  <button
                    type="button"
                    onClick={() => setSelectedSpeakerFilter("all")}
                    className="text-[11px] text-[#5B8267] dark:text-[#7ba989] font-semibold hover:underline cursor-pointer"
                    title="Hiển thị lại toàn bộ câu thoại"
                  >
                    Bỏ lọc ({filteredSubtitles.length}/{subtitles.length})
                  </button>
                )}
              </div>
            )}

            {/* Subtitle List Area */}
            <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-2">
              {filteredSubtitles.length === 0 ? (
                <div className="py-12 px-4 text-center flex flex-col items-center justify-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center">
                    <User className="w-6 h-6" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      Không tìm thấy câu thoại nào của nhân vật này
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Vui lòng chọn nhân vật khác hoặc hiển thị lại toàn bộ câu thoại.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedSpeakerFilter("all")}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-white bg-[#5B8267] hover:bg-[#476852] transition-colors cursor-pointer shadow-xs"
                  >
                    Xem tất cả câu thoại
                  </button>
                </div>
              ) : (
                filteredSubtitles.map((sub) => {
                  const isActive = sub.id === activeSubtitleId;
                  const isReplaying = replayingSubtitleId === sub.id;
                  const speakerColor = sub.speaker?.themeColor || "#5B8267";

                  return (
                    <div
                      key={sub.id}
                      onClick={() => onSeekSubtitle(sub.timeInSeconds, sub.id)}
                      className={cn(
                        "cursor-pointer rounded-xl p-2.5 sm:p-3 transition-all duration-200 border",
                        isActive
                          ? "bg-[#5B8267]/10 border-l-4 border-[#5B8267] shadow-xs"
                          : "hover:bg-slate-50 dark:hover:bg-slate-800/50 border-slate-100 dark:border-slate-800"
                      )}
                      title="Nhấp để đồng bộ và phát câu này"
                    >
                      {/* Timestamp, Speaker Badge, Replay Button & Active Indicator Header */}
                      <div className="flex items-center justify-between mb-1.5 gap-2 flex-wrap">
                        <div className="flex items-center gap-1.5 flex-wrap">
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

                          {/* Speaker Badge with Theme Color - Click to filter */}
                          {sub.speaker && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                const speakerId =
                                  sub.speaker?.id ||
                                  sub.speaker?.speakerLabel ||
                                  sub.speaker?.name;
                                if (speakerId) {
                                  setSelectedSpeakerFilter((prev) =>
                                    prev === speakerId ? "all" : speakerId
                                  );
                                }
                              }}
                              className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-md font-semibold border transition-all cursor-pointer hover:opacity-85 shadow-2xs"
                              style={{
                                backgroundColor: `${speakerColor}15`,
                                color: speakerColor,
                                borderColor: `${speakerColor}40`,
                              }}
                              title={`Lọc thoại theo nhân vật: ${sub.speaker.name || sub.speaker.speakerLabel}`}
                            >
                              <User className="w-2.5 h-2.5" />
                              <span>{sub.speaker.name || sub.speaker.speakerLabel}</span>
                            </button>
                          )}
                        </div>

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
                          isActive ? "text-slate-950 dark:text-white font-bold" : "text-slate-800 dark:text-slate-200 font-medium"
                        )}
                      >
                        {sub.japanese}
                      </p>

                      {/* Vietnamese Translation với màu 🔵 Xanh trời (#2E90D9) khi đang phát */}
                      <p
                        className={cn(
                          "text-xs mt-0.5 leading-normal",
                          isActive ? "text-[#2E90D9] font-medium" : "text-slate-500 dark:text-slate-400"
                        )}
                      >
                        {sub.vietnamese}
                      </p>

                      {/* Clickable Learning Units under each subtitle */}
                      {sub.learningUnits && sub.learningUnits.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-2 pt-1.5 border-t border-slate-100 dark:border-slate-800">
                          {sub.learningUnits.map((lu) => (
                            <button
                              key={lu.id}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onSeekSubtitle(sub.timeInSeconds, sub.id);
                                onSelectToken?.({
                                  id: lu.id,
                                  meaningId: lu.meaningId || lu.id,
                                  transcriptSegmentId: lu.transcriptSegmentId || sub.id,
                                  kanji: lu.expression,
                                  furigana: lu.reading,
                                  meaning: lu.meaning,
                                  japaneseMeaning: lu.japaneseMeaning,
                                  description: lu.description,
                                  jlpt: lu.jlptLevel,
                                  collection: lu.collection,
                                  type: lu.type,
                                });
                                handleTabChange("notes");
                              }}
                              className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-md bg-[#5B8267]/10 text-[#5B8267] border border-[#5B8267]/25 hover:bg-[#5B8267]/20 transition-colors"
                              title={`Xem giải thích: ${lu.expression} (${lu.meaning})`}
                            >
                              <span className="font-japanese font-bold">{lu.expression}</span>
                              <span className="opacity-75">· {lu.meaning}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
