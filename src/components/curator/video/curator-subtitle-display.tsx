"use client";

import React, { useMemo } from "react";
import { SubtitleCue, CharacterSpeaker } from "./types";
import { cn } from "@/lib/utils";
import { Sparkles, BookOpen } from "lucide-react";
import { SubtitleSpeakerBadge } from "@/components/video/subtitle-speaker-badge";

interface CuratorSubtitleDisplayProps {
  currentCue: SubtitleCue | null;
  speaker?: CharacterSpeaker;
  className?: string;
  onViewLearningUnitDetail?: (cue: SubtitleCue, learningUnitId: string) => void;
}

interface InteractiveToken {
  id: string;
  kanji: string;
  furigana?: string;
  romaji?: string;
  meaning?: string;
  japaneseMeaning?: string;
  description?: string;
  jlpt?: string;
  collection?: string;
  type?: string;
  sinoVietnamese?: string;
  hasMeaning: boolean;
}

/**
 * Phân tích và trích xuất tokens từ SubtitleCue:
 * Kết hợp thông tin từ `learningUnits` và `bunsetsuList` để hiển thị phụ đề tương tác có hover popover
 * giống hệt như SubtitleDisplay của bên Learner.
 */
function extractInteractiveTokens(cue: SubtitleCue): InteractiveToken[] {
  const text = cue.japaneseText || "";
  if (!text) return [];

  // 1a. Xây dựng bảng ánh xạ tokenIndex -> vị trí ký tự [charStart, charEnd] trong text
  const flatTokenSurfaces: string[] =
    cue.bunsetsuList && cue.bunsetsuList.length > 0
      ? cue.bunsetsuList.flatMap((b) => (b.tokens || []).map((t) => t.surface || ""))
      : (cue.transcriptItems || []).map((it) => it.surface || it.text || "");

  const tokenCharOffsets: Array<{ charStart: number; charEnd: number; surface: string }> = [];
  let scanPos = 0;
  for (const surface of flatTokenSurfaces) {
    if (!surface) {
      tokenCharOffsets.push({ charStart: scanPos, charEnd: scanPos, surface: "" });
      continue;
    }
    const foundIdx = text.indexOf(surface, scanPos);
    if (foundIdx !== -1) {
      tokenCharOffsets.push({
        charStart: foundIdx,
        charEnd: foundIdx + surface.length,
        surface,
      });
      scanPos = foundIdx + surface.length;
    } else {
      tokenCharOffsets.push({
        charStart: scanPos,
        charEnd: Math.min(text.length, scanPos + surface.length),
        surface,
      });
      scanPos = Math.min(text.length, scanPos + surface.length);
    }
  }

  // 1b. Chuẩn hóa danh sách Learning Units theo vị trí ký tự chính xác
  const rawUnits = cue.learningUnits || [];
  const normalizedUnits: Array<{
    id: string;
    startIndex: number;
    endIndex: number;
    expression: string;
    reading?: string;
    meaning?: string;
    japaneseMeaning?: string;
    description?: string;
    jlpt?: string;
    collection?: string;
    type?: string;
  }> = [];

  for (const lu of rawUnits) {
    const expr = lu.tokenSurface || lu.knowledgeUnit?.expression || lu.expression || "";
    let sIdx: number | undefined;
    let eIdx: number | undefined;

    const sTok = lu.startTokenIndex;
    const eTok = lu.endTokenIndex;

    // Ưu tiên ánh xạ từ startTokenIndex / endTokenIndex sang phạm vi ký tự thực tế
    if (
      typeof sTok === "number" &&
      typeof eTok === "number" &&
      sTok >= 0 &&
      eTok >= sTok &&
      eTok < tokenCharOffsets.length
    ) {
      sIdx = tokenCharOffsets[sTok].charStart;
      eIdx = tokenCharOffsets[eTok].charEnd;
      if (expr && eIdx > sIdx) {
        const spanText = text.slice(sIdx, eIdx);
        const subIdx = spanText.indexOf(expr);
        if (subIdx >= 0) {
          sIdx = sIdx + subIdx;
          eIdx = sIdx + expr.length;
        }
      }
    } else if (
      typeof lu.startIndex === "number" &&
      typeof lu.endIndex === "number" &&
      lu.startIndex >= 0 &&
      lu.endIndex > lu.startIndex &&
      lu.endIndex <= text.length &&
      (!expr || text.slice(lu.startIndex, lu.endIndex) === expr)
    ) {
      sIdx = lu.startIndex;
      eIdx = lu.endIndex;
    } else if (expr) {
      const idx = text.indexOf(expr);
      if (idx >= 0) {
        sIdx = idx;
        eIdx = idx + expr.length;
      }
    }

    if (
      sIdx !== undefined &&
      eIdx !== undefined &&
      sIdx >= 0 &&
      eIdx > sIdx &&
      eIdx <= text.length
    ) {
      normalizedUnits.push({
        id: lu.id || `lu-${sIdx}`,
        startIndex: sIdx,
        endIndex: eIdx,
        expression: expr || text.slice(sIdx, eIdx),
        reading: lu.reading || lu.knowledgeUnit?.reading,
        meaning: lu.meaningVi || lu.knowledgeMeaning?.meaning,
        japaneseMeaning: lu.knowledgeMeaning?.japaneseMeaning,
        description: lu.knowledgeMeaning?.description,
        jlpt:
          (typeof lu.knowledgeUnit?.proficiencyLevel === "object"
            ? lu.knowledgeUnit?.proficiencyLevel?.name || lu.knowledgeUnit?.proficiencyLevel?.code
            : lu.knowledgeUnit?.proficiencyLevel) ||
          (typeof lu.jlptLevel === "string" ? lu.jlptLevel : lu.jlptLevel?.name) ||
          "N3",
        collection: lu.knowledgeUnit?.knowledgeCollection?.name || "Bộ sưu tập tri thức",
        type: lu.knowledgeUnit?.knowledgeType || "Từ vựng",
      });
    }
  }

  // Sắp xếp theo startIndex tăng dần
  normalizedUnits.sort((a, b) => a.startIndex - b.startIndex);

  // Lọc non-overlapping units
  const validUnits: typeof normalizedUnits = [];
  let lastEnd = 0;
  for (const u of normalizedUnits) {
    if (u.startIndex >= lastEnd) {
      validUnits.push(u);
      lastEnd = u.endIndex;
    }
  }

  // 2. Thu thập danh sách tokens từ bunsetsu để bổ sung Furigana cho từ thông thường
  const bunsetsuTokens: Array<{ surface: string; furigana?: string; meaningVi?: string; pos?: string }> = [];
  if (cue.bunsetsuList) {
    for (const b of cue.bunsetsuList) {
      if (b.tokens) {
        for (const t of b.tokens) {
          bunsetsuTokens.push({
            surface: t.surface,
            furigana: t.furigana && t.furigana !== t.surface ? t.furigana : undefined,
            meaningVi: t.meaningVi,
            pos: t.pos,
          });
        }
      }
    }
  }

  const findFuriganaForText = (str: string): string | undefined => {
    const found = bunsetsuTokens.find((t) => t.surface === str);
    return found?.furigana;
  };

  const splitNormalText = (str: string, offset: number): InteractiveToken[] => {
    if (!str) return [];
    const tokens: InteractiveToken[] = [];
    let rem = str;
    let idx = offset;

    while (rem.length > 0) {
      let matched = false;
      for (const bt of bunsetsuTokens) {
        if (bt.surface && rem.startsWith(bt.surface)) {
          tokens.push({
            id: `norm-${idx}`,
            kanji: bt.surface,
            furigana: bt.furigana,
            hasMeaning: false,
          });
          rem = rem.slice(bt.surface.length);
          idx += bt.surface.length;
          matched = true;
          break;
        }
      }
      if (!matched) {
        tokens.push({
          id: `norm-${idx}`,
          kanji: rem[0],
          hasMeaning: false,
        });
        rem = rem.slice(1);
        idx += 1;
      }
    }

    return tokens;
  };

  const result: InteractiveToken[] = [];
  let cur = 0;

  for (const u of validUnits) {
    // Đoạn text trước learning unit
    if (u.startIndex > cur) {
      const normalText = text.slice(cur, u.startIndex);
      result.push(...splitNormalText(normalText, cur));
    }

    // Đoạn text learning unit
    const unitText = text.slice(u.startIndex, u.endIndex);
    const hasKanji = /[\u4e00-\u9faf]/.test(unitText);
    const furigana =
      u.reading && u.reading !== unitText
        ? u.reading
        : hasKanji
          ? findFuriganaForText(unitText)
          : undefined;

    result.push({
      id: u.id,
      kanji: unitText,
      furigana,
      meaning: u.meaning || "Từ vựng trọng tâm trong video",
      japaneseMeaning: u.japaneseMeaning,
      description: u.description,
      jlpt: u.jlpt,
      collection: u.collection,
      type: u.type,
      hasMeaning: true,
    });

    cur = u.endIndex;
  }

  // Đoạn text còn lại sau cùng
  if (cur < text.length) {
    const remainingText = text.slice(cur);
    result.push(...splitNormalText(remainingText, cur));
  }

  // Fallback nếu không có learning unit nào
  if (result.length === 0) {
    if (bunsetsuTokens.length > 0) {
      result.push(...splitNormalText(text, 0));
    } else {
      result.push({
        id: "t-0",
        kanji: text,
        hasMeaning: false,
      });
    }
  }

  return result;
}

export function CuratorSubtitleDisplay({
  currentCue,
  speaker,
  className,
  onViewLearningUnitDetail,
}: CuratorSubtitleDisplayProps) {
  const tokens = useMemo(() => {
    if (!currentCue) return [];
    return extractInteractiveTokens(currentCue);
  }, [currentCue]);

  if (!currentCue) {
    return (
      <div className={cn("w-full flex flex-col items-center select-none py-2", className)}>
        <div className="w-fit max-w-3xl rounded-2xl px-6 py-4 text-center shadow-[0_8px_30px_rgba(0,0,0,0.3)] bg-slate-900/85 dark:bg-[#121920]/90 backdrop-blur-xl border border-slate-700/60">
          <p className="text-slate-400 text-sm font-medium italic">
            [Khoảng lặng âm thanh / Không có phụ đề ở mốc này]
          </p>
        </div>
      </div>
    );
  }

  const resolvedSpeaker = speaker
    ? speaker
    : currentCue.speakerName
      ? {
        id: currentCue.speakerId || "cue-speaker",
        name: currentCue.speakerName,
        badgeColor: "#5B8267",
        gender: "male" as const,
      }
      : undefined;

  return (
    <div
      className={cn(
        "w-full flex flex-col sm:flex-row items-center justify-center gap-3.5 select-none py-1 relative z-40",
        className
      )}
    >
      {resolvedSpeaker && (
        <SubtitleSpeakerBadge
          name={resolvedSpeaker.name}
          japaneseName={resolvedSpeaker.japaneseName}
          avatarUrl={resolvedSpeaker.avatarUrl}
          themeColor={resolvedSpeaker.badgeColor}
          variant="plain"
        />
      )}

      <div className="min-w-0 max-w-full flex flex-col items-center gap-1.5">
        {/* Active Subtitle Furigana Pill (Vừa khít theo độ dài câu tiếng Nhật) */}
        <div
          className={cn(
            "w-fit max-w-3xl rounded-2xl px-6 py-3.5 sm:py-4 text-center shadow-[0_8px_30px_rgba(0,0,0,0.3)] transition-all duration-300",
            "bg-slate-900/90 dark:bg-[#121920]/95 backdrop-blur-xl border border-slate-700/60 relative z-40"
          )}
        >
          {/* Japanese text with Furigana & interactive hover cards */}
          <div className="font-japanese text-xl sm:text-2xl font-bold tracking-normal inline-block text-center leading-[2.6]">
            {tokens.map((token) => {
              const hasMeaning = token.hasMeaning && !!token.meaning;
              const hasKanji = /[\u4e00-\u9faf]/.test(token.kanji);
              const hasRuby =
                hasKanji &&
                !!token.furigana &&
                token.furigana !== token.kanji;

              if (hasMeaning) {
                return (
                  <div
                    key={token.id}
                    className="relative inline-block group/token align-baseline"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (currentCue && token.id) {
                          onViewLearningUnitDetail?.(currentCue, token.id);
                        }
                      }}
                      className={cn(
                        "inline-block font-japanese cursor-pointer focus:outline-none transition-all align-baseline mx-0 px-0.5",
                        "border-b-2 border-dashed",
                        "text-white border-emerald-400/90 hover:border-emerald-300 hover:bg-emerald-500/20 rounded-xs"
                      )}
                      title={`Xem chi tiết Đơn vị học tập: ${token.kanji}`}
                    >
                      {hasRuby ? (
                        <ruby className="font-japanese">
                          {token.kanji}
                          <rt className="text-[10px] sm:text-[11px] font-medium font-japanese select-none leading-none pb-0.5 text-emerald-300 font-semibold">
                            {token.furigana}
                          </rt>
                        </ruby>
                      ) : (
                        token.kanji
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

                        {/* 1. Header: Tag Collection / Type & Cấp độ JLPT */}
                        <div className="flex items-center justify-between gap-1.5 flex-wrap">
                          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#5B8267]/10 text-[#476852] dark:text-emerald-300 border border-[#5B8267]/25 flex items-center gap-1">
                            <Sparkles className="w-2.5 h-2.5 text-[#5B8267]" />
                            <span>
                              {token.collection || token.type || "Từ vựng trọng tâm"}
                            </span>
                          </span>
                          {token.jlpt && (
                            <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-500/35">
                              {token.jlpt}
                            </span>
                          )}
                        </div>

                        {/* 2. Từ Kanji, Furigana & Romaji */}
                        <div className="pt-0.5">
                          <div className="flex items-baseline gap-2 flex-wrap">
                            <span className="font-japanese text-xl font-bold text-slate-900 dark:text-white tracking-wide">
                              {token.kanji}
                            </span>
                            {token.furigana && token.furigana !== token.kanji && (
                              <span className="font-japanese text-xs font-semibold text-[#5B8267] dark:text-[#b5dec0]">
                                【{token.furigana}】
                              </span>
                            )}
                          </div>

                          {(token.sinoVietnamese || token.romaji) && (
                            <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-500 dark:text-slate-300 flex-wrap">
                              {token.sinoVietnamese && (
                                <span className="font-mono bg-slate-100 dark:bg-slate-800 px-1.5 py-0.2 rounded text-[10px] font-bold text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700">
                                  Hán-Việt: {token.sinoVietnamese}
                                </span>
                              )}
                              {token.romaji && (
                                <span className="font-mono text-slate-400 italic text-[10px]">
                                  {token.romaji}
                                </span>
                              )}
                            </div>
                          )}
                        </div>

                        {/* 3. Nghĩa tiếng Việt (Vietnamese Meaning) nổi bật */}
                        <div className="p-2.5 rounded-xl bg-[#5B8267]/5 dark:bg-slate-800/60 border border-[#5B8267]/20 dark:border-slate-700 space-y-0.5">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#5B8267] dark:text-[#b5dec0] block">
                            Ý nghĩa chi tiết:
                          </span>
                          <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-snug">
                            {token.meaning}
                          </p>
                        </div>

                        {/* 4. Định nghĩa tiếng Nhật gốc (nếu có) */}
                        {token.japaneseMeaning && (
                          <div className="p-2 rounded-xl bg-slate-50 dark:bg-black/40 border border-slate-200/70 dark:border-white/5 space-y-0.5">
                            <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block">
                              Định nghĩa Nhật-Nhật:
                            </span>
                            <p className="font-japanese text-[11px] text-slate-700 dark:text-slate-200 leading-relaxed">
                              {token.japaneseMeaning}
                            </p>
                          </div>
                        )}

                        {/* 5. Ngữ cảnh & câu ví dụ chi tiết (nếu có) */}
                        {token.description && (
                          <div className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed italic border-l-2 border-[#5B8267] pl-2 py-0.5">
                            {token.description}
                          </div>
                        )}

                        {/* 6. Footer ghi chú & Xem chi tiết */}
                        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400">
                          {currentCue && token.id ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onViewLearningUnitDetail?.(currentCue, token.id);
                              }}
                              className="flex items-center gap-1 text-[#5B8267] dark:text-[#b5dec0] font-semibold hover:underline cursor-pointer"
                            >
                              <Sparkles className="w-3 h-3 text-[#5B8267] dark:text-[#b5dec0]" />
                              <span>Chi tiết Learning Unit</span>
                            </button>
                          ) : (
                            <span className="flex items-center gap-1 text-[#5B8267] dark:text-[#b5dec0] font-semibold">
                              <BookOpen className="w-3 h-3" />
                              <span>Đơn vị học tập video</span>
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

              // Từ / trợ từ / dấu câu thông thường
              if (hasRuby) {
                return (
                  <ruby
                    key={token.id}
                    className="font-japanese text-white/95 align-baseline"
                  >
                    {token.kanji}
                    <rt className="text-[10px] sm:text-[11px] font-medium font-japanese text-slate-300/80 leading-none pb-0.5 select-none">
                      {token.furigana}
                    </rt>
                  </ruby>
                );
              }

              return (
                <span
                  key={token.id}
                  className="font-japanese text-white/95 align-baseline"
                >
                  {token.kanji}
                </span>
              );
            })}
          </div>
        </div>

        {/* Vietnamese Translation Text (Learner style) */}
        {currentCue.vietnameseMeaning && (
          <p className="text-sm sm:text-base font-medium transition-colors duration-300 text-center max-w-2xl px-4 mt-0.5 text-slate-700 dark:text-slate-200 leading-snug">
            {currentCue.vietnameseMeaning}
          </p>
        )}
      </div>
    </div>
  );
}

