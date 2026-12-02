"use client";

import React from "react";
import { Sparkles, BookOpen } from "lucide-react";
import { WordToken, SubtitleItem } from "@/types/watch";
import { cn } from "@/lib/utils";
import { SubtitleSpeakerBadge } from "@/components/video/subtitle-speaker-badge";

interface SubtitleDisplayProps {
  currentSubtitle: SubtitleItem;
  isCinematic: boolean;
  selectedTokenId?: string;
  onSelectToken?: (token: WordToken) => void;
  onViewLearningUnitDetail?: (
    segmentId: string,
    learningUnitId: string
  ) => void;
  showTranslation?: boolean;
}

export function SubtitleDisplay({
  currentSubtitle,
  isCinematic,
  selectedTokenId,
  onSelectToken,
  onViewLearningUnitDetail,
  showTranslation = true,
}: SubtitleDisplayProps) {
  if (!currentSubtitle?.japanese && (!currentSubtitle?.tokens || currentSubtitle.tokens.length === 0)) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center mt-2.5 gap-2 w-full max-w-4xl mx-auto px-2 pb-2 select-none relative z-40 min-h-[60px]">
        <div className="px-4 py-2 text-center text-slate-500 dark:text-slate-400 text-xs">
          Chưa có phụ đề cho video này
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col sm:flex-row items-center justify-center mt-2.5 gap-3.5 w-full px-2 pb-2 select-none relative z-40">
      {currentSubtitle.speaker && (
        <SubtitleSpeakerBadge
          name={currentSubtitle.speaker.name}
          japaneseName={currentSubtitle.speaker.japaneseName}
          avatarUrl={
            currentSubtitle.speaker.avatarUrl ||
            currentSubtitle.speaker.avatarKey
          }
          themeColor={currentSubtitle.speaker.themeColor}
          isCinematic={isCinematic}
          variant="plain"
        />
      )}

      <div className="min-w-0 max-w-full flex flex-col items-center gap-1.5 text-center">
        {/* Active Subtitle Furigana (không card nền) */}
        <div className="w-fit max-w-3xl px-3 py-1 text-center transition-all duration-300 relative z-40 mx-auto">
        <div className="font-japanese text-xl sm:text-2xl font-bold tracking-normal inline-block text-center leading-[2.6]">
          {currentSubtitle.tokens.map((token) => {
            const isSelected = selectedTokenId ? token.id === selectedTokenId : false;
            const matchedUnit = currentSubtitle.learningUnits?.find(
              (lu) =>
                lu.id === token.id ||
                lu.expression === token.kanji ||
                (lu.expression && token.kanji && lu.expression.startsWith(token.kanji))
            );

            const enrichedToken: WordToken = {
              ...token,
              segmentId: currentSubtitle.id,
              meaningId:
                matchedUnit?.meaningId ||
                matchedUnit?.id ||
                token.meaningId ||
                token.id,
              transcriptSegmentId:
                matchedUnit?.transcriptSegmentId ||
                token.transcriptSegmentId ||
                currentSubtitle.id,
              furigana: token.furigana || matchedUnit?.reading,
              meaning: token.meaning || matchedUnit?.meaning,
              japaneseMeaning: token.japaneseMeaning || matchedUnit?.japaneseMeaning,
              description: token.description || matchedUnit?.description,
              jlpt: token.jlpt || matchedUnit?.jlptLevel,
              collection: token.collection || matchedUnit?.collection,
              type: token.type || matchedUnit?.type,
            };

            let displayFurigana = enrichedToken.furigana;
            if (
              displayFurigana &&
              enrichedToken.kanji &&
              displayFurigana.endsWith("する") &&
              !enrichedToken.kanji.endsWith("する")
            ) {
              displayFurigana = displayFurigana.slice(0, -2);
              if (enrichedToken.kanji.endsWith("に") && !displayFurigana.endsWith("に")) {
                displayFurigana += "に";
              }
            } else if (
              displayFurigana &&
              enrichedToken.kanji &&
              displayFurigana.endsWith("す") &&
              !enrichedToken.kanji.endsWith("す")
            ) {
              displayFurigana = displayFurigana.slice(0, -1);
            }

            const hasMeaning = !!enrichedToken.meaning;
            const hasKanji = /[\u4e00-\u9faf]/.test(enrichedToken.kanji);
            const hasRuby =
              hasKanji &&
              !!displayFurigana &&
              displayFurigana !== enrichedToken.kanji;

            if (hasMeaning) {
              return (
                <div
                  key={token.id}
                  className="relative inline-block group/token align-baseline"
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelectToken?.(enrichedToken);
                      const luId = matchedUnit?.id || (enrichedToken.meaning ? enrichedToken.id : null);
                      if (luId && currentSubtitle.id) {
                        onViewLearningUnitDetail?.(currentSubtitle.id, luId);
                      }
                    }}
                    className={cn(
                      "inline-block font-japanese cursor-pointer focus:outline-none transition-all align-baseline mx-0 px-0.5",
                      "border-b-2 border-dashed",
                      isCinematic
                        ? isSelected
                          ? "text-white border-[#7da78c] bg-[#5B8267]/30 rounded-xs"
                          : "text-white border-[#7da78c]/90 hover:border-[#a3c4ad] hover:bg-[#5B8267]/25 rounded-xs"
                        : isSelected
                        ? "text-slate-900 dark:text-white border-[#5B8267] dark:border-[#7da78c] bg-[#5B8267]/15 dark:bg-[#5B8267]/30 rounded-xs"
                        : "text-slate-900 dark:text-white border-[#5B8267]/80 dark:border-[#7da78c]/90 hover:border-[#476852] dark:hover:border-[#a3c4ad] hover:bg-[#5B8267]/12 dark:hover:bg-[#5B8267]/25 rounded-xs"
                    )}
                  >
                    {hasRuby ? (
                      <ruby className="font-japanese">
                        {enrichedToken.kanji}
                        <rt
                          className={cn(
                            "text-[10px] sm:text-[11px] font-medium font-japanese select-none leading-none pb-0.5",
                            isCinematic
                              ? isSelected
                                ? "text-[#c7dccd] font-semibold"
                                : "text-[#a3c4ad] font-semibold"
                              : isSelected
                              ? "text-[#395342] dark:text-[#c7dccd] font-semibold"
                              : "text-[#476852] dark:text-[#a3c4ad] font-semibold"
                          )}
                        >
                          {displayFurigana}
                        </rt>
                      </ruby>
                    ) : (
                      enrichedToken.kanji
                    )}
                  </button>

                  {/* Rich Detail Hover Card Popover khi hover lên từ (Hiển thị ở phía TRÊN từ) */}
                  <div
                    className={cn(
                      "absolute bottom-[calc(100%+12px)] left-1/2 -translate-x-1/2 z-[100] pointer-events-none",
                      "opacity-0 scale-95 translate-y-1 group-hover/token:opacity-100 group-hover/token:scale-100 group-hover/token:translate-y-0",
                      "group-hover/token:pointer-events-auto transition-all duration-200 ease-out",
                      "w-72 sm:w-80 cursor-default select-text"
                    )}
                  >
                    <div className="relative bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-700 rounded-2xl p-3.5 shadow-[0_20px_50px_rgba(0,0,0,0.3)] text-left space-y-2 text-slate-800 dark:text-slate-100 ring-1 ring-black/5">
                      {/* Mũi tên tam giác hướng XUỐNG dưới trỏ về từ đang hover */}
                      <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-white dark:bg-slate-900 border-r border-b border-slate-200/90 dark:border-slate-700 rotate-45 z-10" />

                      {/* 1. Header: Tag Collection/Type & Cấp độ JLPT */}
                      <div className="flex items-center justify-between gap-1.5 flex-wrap">
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#5B8267]/12 dark:bg-[#5B8267]/25 text-[#395342] dark:text-[#b5dec0] border border-[#5B8267]/30 dark:border-[#7da78c]/45 flex items-center gap-1">
                          <Sparkles className="w-2.5 h-2.5 text-[#5B8267] dark:text-[#a3c4ad]" />
                          <span>
                            {enrichedToken.collection ||
                              enrichedToken.type ||
                              "Từ vựng trọng tâm"}
                          </span>
                        </span>
                        {enrichedToken.jlpt && (
                          <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-500/35">
                            {enrichedToken.jlpt}
                          </span>
                        )}
                      </div>

                      {/* 2. Từ Kanji, Furigana & Âm Hán-Việt / Romaji */}
                      <div className="pt-0.5">
                        <div className="flex items-baseline gap-2 flex-wrap">
                          <span className="font-japanese text-xl font-bold text-slate-900 dark:text-white tracking-wide">
                            {enrichedToken.kanji}
                          </span>
                          {enrichedToken.furigana &&
                            enrichedToken.furigana !== enrichedToken.kanji && (
                              <span className="font-japanese text-xs font-semibold text-[#5B8267] dark:text-[#a3c4ad]">
                                【{enrichedToken.furigana}】
                              </span>
                            )}
                        </div>

                        {(enrichedToken.sinoVietnamese || enrichedToken.romaji) && (
                          <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-500 dark:text-slate-300 flex-wrap">
                            {enrichedToken.sinoVietnamese && (
                              <span className="font-mono bg-slate-100 dark:bg-slate-800 px-1.5 py-0.2 rounded text-[10px] font-bold text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700">
                                Hán-Việt: {enrichedToken.sinoVietnamese}
                              </span>
                            )}
                            {enrichedToken.romaji && (
                              <span className="font-mono text-slate-400 italic text-[10px]">
                                {enrichedToken.romaji}
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      {/* 3. Nghĩa tiếng Việt (Vietnamese Meaning) nổi bật */}
                      <div className="p-2.5 rounded-xl bg-[#5B8267]/5 dark:bg-slate-800/60 border border-[#5B8267]/20 dark:border-[#7da78c]/35 space-y-0.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#5B8267] dark:text-[#a3c4ad] block">
                          Ý nghĩa chi tiết:
                        </span>
                        <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-snug">
                          {enrichedToken.meaning}
                        </p>
                      </div>

                      {/* 4. Định nghĩa tiếng Nhật gốc (nếu có) */}
                      {enrichedToken.japaneseMeaning && (
                        <div className="p-2 rounded-xl bg-slate-50 dark:bg-black/40 border border-slate-200/70 dark:border-white/5 space-y-0.5">
                          <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block">
                            Định nghĩa Nhật-Nhật:
                          </span>
                          <p className="font-japanese text-[11px] text-slate-700 dark:text-slate-200 leading-relaxed">
                            {enrichedToken.japaneseMeaning}
                          </p>
                        </div>
                      )}

                      {/* 5. Ngữ cảnh & câu ví dụ chi tiết (nếu có) */}
                      {enrichedToken.description && (
                        <div className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed italic border-l-2 border-[#5B8267] pl-2 py-0.5">
                          {enrichedToken.description}
                        </div>
                      )}

                      {/* 6. Footer hướng dẫn tương tác & Xem chi tiết */}
                      <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400">
                        {matchedUnit || enrichedToken.id ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectToken?.(enrichedToken);
                              onViewLearningUnitDetail?.(
                                enrichedToken.segmentId || currentSubtitle.id,
                                matchedUnit?.id || enrichedToken.id
                              );
                            }}
                            className="flex items-center gap-1 text-[#5B8267] dark:text-[#a3c4ad] font-semibold hover:underline cursor-pointer"
                          >
                            <Sparkles className="w-3 h-3 text-[#5B8267] dark:text-[#a3c4ad]" />
                            <span>Chi tiết Learning Unit</span>
                          </button>
                        ) : (
                          <span className="flex items-center gap-1 text-[#5B8267] dark:text-[#a3c4ad] font-semibold">
                            <BookOpen className="w-3 h-3" />
                            <span>Nhấp để mở ghi chú</span>
                          </span>
                        )}
                        <span className="text-[9px] text-slate-400 font-mono">
                          Flashcard SRS
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            }

            // Từ / trợ từ thông thường: Nối liền mạch với từ kế tiếp, không khoảng cách
            return (
              <span
                key={token.id}
                className={cn(
                  "font-japanese align-baseline",
                  isCinematic ? "text-white/95" : "text-slate-900 dark:text-white/95"
                )}
              >
                {token.kanji}
              </span>
            );
          })}
        </div>
      </div>

      {/* Vietnamese Translation Text */}
      {showTranslation && (
        <p
          className={cn(
            "text-sm sm:text-base font-medium transition-colors duration-300 text-center max-w-2xl px-4 mt-1 leading-snug mx-auto",
            isCinematic ? "text-slate-200" : "text-slate-700 dark:text-slate-200"
          )}
        >
          {currentSubtitle.vietnamese}
        </p>
      )}
      </div>
    </div>
  );
}
