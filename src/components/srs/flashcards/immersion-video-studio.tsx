"use client";

import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Repeat,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Film,
  Flag,
} from "lucide-react";
import { LearnerReportModal } from "@/components/watch/learner-report-modal";
import {
  ImmersionFlashcard,
  ImmersionSentenceToken,
  SM2Grade,
  VideoContextClip,
} from "@/types/srs";
import { calculateSm2 } from "@/lib/sm2-engine";

interface ImmersionVideoStudioProps {
  card: ImmersionFlashcard;
  currentIndex: number;
  totalCards: number;
  completedCount: number;
  onPrevious: () => void;
  onNext: () => void;
  onRate: (grade: SM2Grade) => void;
}

/**
 * Helper: Đánh dấu (highlight) từ khóa mục tiêu trong câu Romaji hoặc câu dịch tiếng Việt
 * tạo sự đồng bộ thẩm mỹ với các ô badge ở dòng tiếng Nhật trên đầu.
 */
function renderHighlightedText(
  fullText: string,
  searchPhrases: string[],
  extraHighlightClass?: string
): React.ReactNode {
  if (!fullText) return fullText;

  const validPhrases = searchPhrases
    .map((p) => p.trim())
    .filter((p) => p.length >= 2)
    .sort((a, b) => b.length - a.length);

  if (validPhrases.length === 0) return fullText;

  const escaped = validPhrases.map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const regex = new RegExp(`(${escaped.join("|")})`, "gi");

  const parts = fullText.split(regex);
  if (parts.length <= 1) return fullText;

  return parts.map((part, idx) => {
    const isMatch = validPhrases.some(
      (phrase) => phrase.toLowerCase() === part.toLowerCase()
    );
    if (isMatch) {
      return (
        <span
          key={idx}
          className={`inline-flex items-center px-1.5 py-0.5 rounded-md border border-[#5B8267] bg-[#5B8267]/10 text-[#5B8267] dark:text-emerald-400 font-bold mx-0.5 align-middle ${
            extraHighlightClass || ""
          }`}
        >
          {part}
        </span>
      );
    }
    return part;
  });
}

/**
 * Phân tách một đoạn câu tiếng Nhật thành các từ/từ tố tự nhiên (token/bunsetsu)
 * để hỗ trợ hiệu ứng gạch chân và theo dõi phát âm theo thời gian thực (Karaoke Sync).
 */
function splitJapaneseSegment(text: string): string[] {
  if (!text || text.trim() === "") return [];

  if (typeof Intl !== "undefined" && Intl.Segmenter) {
    try {
      const segmenter = new Intl.Segmenter("ja", { granularity: "word" });
      const raw = Array.from(segmenter.segment(text)).map((s) => s.segment);
      const tokens: string[] = [];

      for (let i = 0; i < raw.length; i++) {
        const seg = raw[i];
        if (!seg || seg.trim() === "") continue;

        // Gắn dấu câu vào token trước đó
        if (/^[、。！？,.!?」』）)）]+$/.test(seg) && tokens.length > 0) {
          tokens[tokens.length - 1] += seg;
          continue;
        }

        // Gắn dấu trường âm katakana (ー) vào từ trước đó
        if (seg === "ー" && tokens.length > 0) {
          tokens[tokens.length - 1] += seg;
          continue;
        }

        // Nối liền chuỗi Katakana liên tiếp
        if (
          tokens.length > 0 &&
          /^[ァ-ヴー]+$/.test(tokens[tokens.length - 1]) &&
          /^[ァ-ヴー]+$/.test(seg)
        ) {
          tokens[tokens.length - 1] += seg;
          continue;
        }

        // Gộp các đuôi trợ động từ / kính ngữ thông dụng vào từ chính
        if (
          tokens.length > 0 &&
          /^(いたし|し|まし|ます|た|て|ない|たい|よう|れる|られる|せる|させる|そう|らしい|です|だ|でした)$/.test(seg)
        ) {
          tokens[tokens.length - 1] += seg;
          continue;
        }

        tokens.push(seg);
      }

      if (tokens.length > 0) {
        return tokens;
      }
    } catch {
      // Fallback
    }
  }

  // Fallback nếu môi trường không có Intl.Segmenter
  return text
    .split(/(\s+|(?<=[はがをにへでのもと、。]))/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

/**
 * Helper: Chuẩn hóa danh sách token câu tiếng Nhật để tô sáng từ vựng mục tiêu
 * dựa trên `startTokenIndex` - `endTokenIndex` từ Backend hoặc `isTargetWord` / đối sánh chuỗi.
 * Phân tách rõ ràng từng từ riêng biệt (Từ 1, Từ 2, Từ 3... và Từ lưu 4) phục vụ theo dõi phát âm.
 */
function resolveHighlightedTokens(
  clip: VideoContextClip,
  card: ImmersionFlashcard
): ImmersionSentenceToken[] {
  const startIdx = clip.startTokenIndex ?? card.startTokenIndex;
  const endIdx = clip.endTokenIndex ?? card.endTokenIndex ?? startIdx;
  const hasValidTokenBounds =
    typeof startIdx === "number" &&
    startIdx >= 0 &&
    typeof endIdx === "number" &&
    endIdx >= startIdx;

  // Trường hợp 1: Đã có mảng sentenceTokens nhiều phần tử
  if (clip.sentenceTokens && clip.sentenceTokens.length > 1) {
    return clip.sentenceTokens.map((token, idx) => {
      const matchedByIndex =
        hasValidTokenBounds && idx >= (startIdx as number) && idx <= (endIdx as number);
      const tokenSurface = token.kanji || token.text || "";
      const matchedByWord =
        Boolean(card.word && tokenSurface && tokenSurface.includes(card.word)) ||
        Boolean(card.reading && tokenSurface && tokenSurface.includes(card.reading));

      return {
        ...token,
        isTargetWord: Boolean(token.isTargetWord || matchedByIndex || matchedByWord),
      };
    });
  }

  // Trường hợp 2: Chỉ có chuỗi câu tiếng Nhật phẳng (subtitleJp) -> tách tự động từng từ riêng rẽ
  const rawSentence =
    clip.subtitleJp ||
    clip.sentenceTokens?.[0]?.text ||
    clip.sentenceTokens?.[0]?.kanji ||
    card.subtitleJp ||
    card.word;

  if (!rawSentence) {
    return [{ text: card.word, ruby: card.reading, isTargetWord: true }];
  }

  // Nếu từ mục tiêu xuất hiện trực tiếp trong câu tiếng Nhật
  const targetStr =
    card.word && rawSentence.includes(card.word)
      ? card.word
      : card.reading && rawSentence.includes(card.reading)
      ? card.reading
      : null;

  if (targetStr) {
    const pos = rawSentence.indexOf(targetStr);
    const beforeStr = rawSentence.slice(0, pos);
    const matchStr = rawSentence.slice(pos, pos + targetStr.length);
    const afterStr = rawSentence.slice(pos + targetStr.length);
    const tokens: ImmersionSentenceToken[] = [];

    // Tách các từ đứng trước từ lưu thành các token riêng biệt (Từ 1, Từ 2, Từ 3...)
    if (beforeStr) {
      const beforeSegments = splitJapaneseSegment(beforeStr);
      beforeSegments.forEach((seg) => {
        tokens.push({ text: seg, isTargetWord: false });
      });
    }

    // Từ lưu mục tiêu (Từ 4) - đã được nổi bật sẵn
    tokens.push({
      kanji: matchStr,
      text: matchStr,
      ruby:
        matchStr === card.word && card.reading !== card.word
          ? card.reading
          : undefined,
      isTargetWord: true,
    });

    // Tách các từ đứng sau từ lưu thành các token riêng biệt
    if (afterStr) {
      const afterSegments = splitJapaneseSegment(afterStr);
      afterSegments.forEach((seg) => {
        tokens.push({ text: seg, isTargetWord: false });
      });
    }

    return tokens;
  }

  // Nếu startTokenIndex / endTokenIndex là vị trí ký tự hợp lệ trong câu
  if (
    hasValidTokenBounds &&
    (startIdx as number) < rawSentence.length &&
    (endIdx as number) < rawSentence.length
  ) {
    const s = startIdx as number;
    const e = Math.min(rawSentence.length, (endIdx as number) + 1);
    const beforeStr = rawSentence.slice(0, s);
    const matchStr = rawSentence.slice(s, e);
    const afterStr = rawSentence.slice(e);
    const tokens: ImmersionSentenceToken[] = [];

    if (beforeStr) {
      const beforeSegments = splitJapaneseSegment(beforeStr);
      beforeSegments.forEach((seg) => {
        tokens.push({ text: seg, isTargetWord: false });
      });
    }
    if (matchStr) {
      tokens.push({
        kanji: matchStr,
        text: matchStr,
        ruby: card.reading !== matchStr ? card.reading : undefined,
        isTargetWord: true,
      });
    }
    if (afterStr) {
      const afterSegments = splitJapaneseSegment(afterStr);
      afterSegments.forEach((seg) => {
        tokens.push({ text: seg, isTargetWord: false });
      });
    }
    if (tokens.length > 0) return tokens;
  }

  const allSegments = splitJapaneseSegment(rawSentence);
  return allSegments.map((seg) => ({
    text: seg,
    isTargetWord:
      Boolean(card.word && seg.includes(card.word)) ||
      Boolean(card.reading && seg.includes(card.reading)),
  }));
}

export const ImmersionVideoStudio: React.FC<ImmersionVideoStudioProps> = ({
  card,
  currentIndex,
  totalCards,
  completedCount,
  onPrevious,
  onNext,
  onRate,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<"0.75x" | "1.0x">("1.0x");
  const [isMuted, setIsMuted] = useState(false);
  const [isLoopEnabled, setIsLoopEnabled] = useState(false);
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [showGrammarTip, setShowGrammarTip] = useState(false);
  const [progressPercent, setProgressPercent] = useState(0);
  const [currentSec, setCurrentSec] = useState<number>(0);
  const [selectedClipIndex, setSelectedClipIndex] = useState(0);
  const [videoLoadFailed, setVideoLoadFailed] = useState(false);
  const [activeTokenIndex, setActiveTokenIndex] = useState<number>(-1);

  // Normalize clips collection from card
  const clips: VideoContextClip[] = useMemo(() => {
    if (card.videoClips && card.videoClips.length > 0) {
      return card.videoClips;
    }
    // Fallback if no collection defined
    return [
      {
        id: `${card.id}-default`,
        videoTitle: card.videoTitle,
        seriesTitle: card.videoTitle.split("·")[0]?.trim() || "Anime",
        episode: card.videoTitle.split("·")[1]?.trim() || "",
        videoThumbnail: card.videoThumbnail,
        videoUrl: card.videoUrl,
        startTimeSeconds: card.startTimeSeconds,
        endTimeSeconds: card.endTimeSeconds,
        startTokenIndex: card.startTokenIndex,
        endTokenIndex: card.endTokenIndex,
        sourceType: "anime",
        clipInterval: card.clipInterval,
        timestamp: card.timestamp,
        loopStart: card.loopStart,
        loopEnd: card.loopEnd,
        subtitleJp: card.subtitleJp,
        sentenceTokens: card.sentenceTokens,
        sentenceRomaji: card.sentenceRomaji,
        sentenceVi: card.sentenceVi,
        grammarPoint: card.grammarPoint,
      },
    ];
  }, [card]);

  // Current active clip
  const activeClip = useMemo(() => {
    return clips[selectedClipIndex] || clips[0];
  }, [clips, selectedClipIndex]);

  const activeVideoUrl = activeClip.videoUrl || card.videoUrl;
  const youtubeVideoId = useMemo(() => {
    if (!activeVideoUrl) return null;
    const match = activeVideoUrl.match(
      /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/
    );
    return match ? match[1] : null;
  }, [activeVideoUrl]);
  const hasRealVideo = Boolean(activeVideoUrl && !youtubeVideoId && !videoLoadFailed);
  const clipStartSec = activeClip.startTimeSeconds ?? card.startTimeSeconds ?? 0;
  const clipEndSec =
    activeClip.endTimeSeconds ??
    card.endTimeSeconds ??
    (clipStartSec > 0 ? clipStartSec + 5 : 0);

  // Danh sách token tiếng Nhật đã được xử lý tô sáng từ mục tiêu
  const displayTokens = useMemo(
    () => resolveHighlightedTokens(activeClip, card),
    [activeClip, card]
  );

  // Phân bổ thời lượng theo số ký tự của từng từ để đồng bộ gạch chân theo thời gian thực (Karaoke Sync)
  const tokenTimings = useMemo(() => {
    if (!displayTokens || displayTokens.length === 0) return [];
    const weights = displayTokens.map((t) => {
      const len = (t.kanji || t.text || "").length;
      return Math.max(2, len);
    });
    const totalWeight = weights.reduce((a, b) => a + b, 0);
    let cur = 0;
    return displayTokens.map((token, i) => {
      const start = cur / totalWeight;
      cur += weights[i];
      const end = cur / totalWeight;
      return { token, index: i, start, end };
    });
  }, [displayTokens]);

  // Cập nhật từ đang được phát âm theo thời gian phát video thực tế
  const updateActiveToken = useCallback(
    (currentTimeSec: number) => {
      if (!tokenTimings || tokenTimings.length === 0) return;
      if (clipEndSec <= clipStartSec) return;
      const duration = clipEndSec - clipStartSec;
      const elapsed = Math.max(0, currentTimeSec - clipStartSec);
      const ratio = Math.min(0.999, Math.max(0, elapsed / duration));

      const found = tokenTimings.find(
        (t) => ratio >= t.start && ratio < t.end
      );
      const nextIdx = found ? found.index : 0;
      setActiveTokenIndex((prev) => (prev !== nextIdx ? nextIdx : prev));
    },
    [tokenTimings, clipStartSec, clipEndSec]
  );

  // Định dạng thời gian video mm:ss.s hiển thị mượt mà theo chuẩn trình phát video
  const formatClipTime = (seconds: number) => {
    if (isNaN(seconds) || seconds < 0) return "00:00.0";
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 10);
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${ms}`;
  };

  const isDraggingSeekRef = useRef(false);

  // Tính toán thời gian và tỷ lệ tua từ vị trí con trỏ chuột/chạm
  const calculateSeekFromPointer = (clientX: number, target: HTMLDivElement) => {
    const rect = target.getBoundingClientRect();
    if (rect.width <= 0) return { ratio: 0, targetSec: clipStartSec };
    const clickX = clientX - rect.left;
    const ratio = Math.max(0, Math.min(1, clickX / rect.width));
    const duration = Math.max(0.1, clipEndSec - clipStartSec);
    const targetSec = clipStartSec + ratio * duration;
    return { ratio, targetSec };
  };

  // Thực hiện tua video và cập nhật tiến trình thanh phát
  const applySeek = (targetSec: number, ratio: number, shouldAutoPlay = false) => {
    setCurrentSec(targetSec);
    setProgressPercent(ratio * 100);

    if (hasRealVideo && videoRef.current) {
      try {
        videoRef.current.currentTime = targetSec;
      } catch {}
      updateActiveToken(targetSec);
      if (shouldAutoPlay && !isPlaying) {
        videoRef.current.play().catch(() => {});
        setIsPlaying(true);
      }
    } else {
      updateActiveToken(targetSec);
    }
  };

  const handlePointerDownScrubber = (e: React.PointerEvent<HTMLDivElement>) => {
    isDraggingSeekRef.current = true;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
    const { ratio, targetSec } = calculateSeekFromPointer(e.clientX, e.currentTarget);
    applySeek(targetSec, ratio, false);
  };

  const handlePointerMoveScrubber = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingSeekRef.current) return;
    const { ratio, targetSec } = calculateSeekFromPointer(e.clientX, e.currentTarget);
    applySeek(targetSec, ratio, false);
  };

  const handlePointerUpScrubber = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingSeekRef.current) return;
    isDraggingSeekRef.current = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {}
    const { ratio, targetSec } = calculateSeekFromPointer(e.clientX, e.currentTarget);
    applySeek(targetSec, ratio, true);
  };

  // Bấm vào từ bất kỳ để tua video tới ngay từ đó và phát âm
  const handleSeekToToken = (tokenIndex: number) => {
    if (!tokenTimings[tokenIndex]) return;
    const timing = tokenTimings[tokenIndex];
    const duration = Math.max(0.1, clipEndSec - clipStartSec);
    const targetSec = clipStartSec + duration * timing.start;

    applySeek(targetSec, timing.start, true);
    if (!hasRealVideo) {
      const token = displayTokens[tokenIndex];
      speakJapanese(token.kanji || token.text || card.word);
    }
    setActiveTokenIndex(tokenIndex);
  };

  // Dự tính số ngày ôn tiếp theo theo công thức chuẩn SM-2 cho 3 nút Quên (Q1) / Khó (Q3) / Dễ (Q5)
  const sm2IntervalPreviews = useMemo(() => {
    const lastReps = card.sm2State?.repetitions ?? 0;
    const lastInterval = card.sm2State?.intervalDays ?? 0;
    const lastEf = card.sm2State?.easeFactor ?? 2.5;

    const forgotOut = calculateSm2({
      lastRepetitions: lastReps,
      lastInterval,
      lastFactor: lastEf,
      lastLapses: 0,
      quality: 1,
    });
    const hardOut = calculateSm2({
      lastRepetitions: lastReps,
      lastInterval,
      lastFactor: lastEf,
      lastLapses: 0,
      quality: 3,
    });
    const easyOut = calculateSm2({
      lastRepetitions: lastReps,
      lastInterval,
      lastFactor: lastEf,
      lastLapses: 0,
      quality: 5,
    });

    return {
      forgotDays: forgotOut.intervalDays,
      hardDays: hardOut.intervalDays,
      easyDays: easyOut.intervalDays,
    };
  }, [card.sm2State]);

  // Danh sách các từ khóa mục tiêu để đánh dấu trong câu Romaji
  const romajiCandidates = useMemo(() => {
    const set = new Set<string>();
    if (card.romaji) {
      set.add(card.romaji.trim());
      const parts = card.romaji.split(/[-–—/]/);
      parts.forEach((p) => {
        if (p.trim().length >= 3) set.add(p.trim());
      });
      if (card.romaji.toLowerCase().endsWith("eru") || card.romaji.toLowerCase().endsWith("iru")) {
        set.add(card.romaji.slice(0, -2).trim());
      } else if (card.romaji.toLowerCase().endsWith("u")) {
        set.add(card.romaji.slice(0, -1).trim());
      }
    }
    return Array.from(set).filter((s) => s.length >= 2).sort((a, b) => b.length - a.length);
  }, [card.romaji]);

  // Danh sách các cụm từ nghĩa mục tiêu để đánh dấu trong câu dịch tiếng Việt
  const viCandidates = useMemo(() => {
    const set = new Set<string>();
    if (card.meaning) {
      set.add(card.meaning.trim());
      const noParens = card.meaning.replace(/\([^)]*\)/g, "").trim();
      if (noParens) set.add(noParens);

      const parts = card.meaning.split(/[;,/]/);
      parts.forEach((part) => {
        const cleaned = part.replace(/\([^)]*\)/g, "").trim();
        if (cleaned.length >= 2) {
          set.add(cleaned);
        }
        const words = cleaned.split(/\s+/);
        if (words.length > 1) {
          for (let i = 0; i < words.length; i++) {
            for (let j = i + 2; j <= words.length; j++) {
              const sub = words.slice(i, j).join(" ").trim();
              if (sub.length >= 3) set.add(sub);
            }
          }
        }
      });
    }
    return Array.from(set).filter((s) => s.length >= 2).sort((a, b) => b.length - a.length);
  }, [card.meaning]);

  // Play audio using Web Speech API
  const speakJapanese = (text: string) => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "ja-JP";
      utterance.rate = playbackSpeed === "0.75x" ? 0.8 : 1.0;

      utterance.onboundary = (event) => {
        if (event.name === "word" || event.charIndex !== undefined) {
          const charIdx = event.charIndex;
          let acc = 0;
          for (let i = 0; i < displayTokens.length; i++) {
            const len = (displayTokens[i].kanji || displayTokens[i].text || "").length;
            if (charIdx >= acc && charIdx < acc + len) {
              setActiveTokenIndex(i);
              break;
            }
            acc += len;
          }
        }
      };

      utterance.onend = () => {
        if (!isPlaying) {
          setActiveTokenIndex(-1);
        }
      };

      window.speechSynthesis.speak(utterance);
    }
  };

  // Reset states when card changes
  useEffect(() => {
    setIsPlaying(false);
    setShowGrammarTip(false);
    setProgressPercent(0);
    const initialStart = card.videoClips?.[0]?.startTimeSeconds ?? card.startTimeSeconds ?? 0;
    setCurrentSec(initialStart);
    setSelectedClipIndex(0);
    setVideoLoadFailed(false);
    setActiveTokenIndex(-1);
  }, [card.id]);

  // Đồng bộ tốc độ phát và âm lượng với thẻ <video> thật
  useEffect(() => {
    if (!videoRef.current) return;
    videoRef.current.playbackRate = playbackSpeed === "0.75x" ? 0.75 : 1.0;
    videoRef.current.muted = isMuted;
  }, [playbackSpeed, isMuted, hasRealVideo]);

  // Khi chuyển thẻ hoặc chuyển giữa các cảnh video (Cảnh 1, Cảnh 2...), tự động tua đúng mốc startTime
  useEffect(() => {
    setCurrentSec(clipStartSec);
    setProgressPercent(0);
    if (!hasRealVideo || !videoRef.current) return;
    const vid = videoRef.current;
    if (vid.readyState >= 1) {
      try {
        vid.currentTime = clipStartSec;
      } catch {}
    } else {
      const handleMetadata = () => {
        try {
          vid.currentTime = clipStartSec;
        } catch {}
      };
      vid.addEventListener("loadedmetadata", handleMetadata, { once: true });
      return () => {
        vid.removeEventListener("loadedmetadata", handleMetadata);
      };
    }
  }, [activeClip.id, clipStartSec, hasRealVideo]);

  // Vòng lặp cập nhật tiến trình và từ đang phát theo thời gian thực (60 FPS mượt mà)
  useEffect(() => {
    if (!isPlaying || !hasRealVideo) return;
    let animId: number;
    const loop = () => {
      if (videoRef.current && !isDraggingSeekRef.current) {
        const vid = videoRef.current;
        setCurrentSec(vid.currentTime);
        if (clipEndSec > clipStartSec) {
          const duration = Math.max(0.1, clipEndSec - clipStartSec);
          const elapsed = Math.max(0, vid.currentTime - clipStartSec);
          const pct = Math.min(100, Math.max(0, (elapsed / duration) * 100));
          setProgressPercent(pct);
        }
        updateActiveToken(vid.currentTime);
      }
      animId = requestAnimationFrame(loop);
    };
    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [isPlaying, hasRealVideo, updateActiveToken, clipStartSec, clipEndSec]);

  // Điều khiển Play / Pause cho cả <video> thật lẫn mô phỏng
  const handleTogglePlay = () => {
    if (hasRealVideo && videoRef.current) {
      if (videoRef.current.paused) {
        if (
          clipEndSec > clipStartSec &&
          (videoRef.current.currentTime < clipStartSec ||
            videoRef.current.currentTime >= clipEndSec)
        ) {
          videoRef.current.currentTime = clipStartSec;
          setCurrentSec(clipStartSec);
          setProgressPercent(0);
        }
        videoRef.current.play().catch(() => {});
        setIsPlaying(true);
      } else {
        videoRef.current.pause();
        setIsPlaying(false);
        setActiveTokenIndex(-1);
      }
    } else {
      const nextPlaying = !isPlaying;
      setIsPlaying(nextPlaying);
      if (nextPlaying) {
        speakJapanese(activeClip.subtitleJp || activeClip.sentenceRomaji || card.word);
      } else {
        setActiveTokenIndex(-1);
      }
    }
  };

  // Tua lại đầu câu thoại (Replay segment)
  const handleReplaySegment = () => {
    setProgressPercent(0);
    setCurrentSec(clipStartSec);
    if (hasRealVideo && videoRef.current) {
      videoRef.current.currentTime = clipStartSec;
      videoRef.current.play().catch(() => {});
      setIsPlaying(true);
      setActiveTokenIndex(0);
    } else {
      setIsPlaying(true);
      setActiveTokenIndex(0);
      speakJapanese(activeClip.subtitleJp || activeClip.sentenceRomaji || card.word);
    }
  };

  // Switch clip handler
  const handleSelectClip = (index: number) => {
    if (index === selectedClipIndex) return;
    setSelectedClipIndex(index);
    setIsPlaying(false);
    setProgressPercent(0);
    const targetStart = clips[index]?.startTimeSeconds ?? 0;
    setCurrentSec(targetStart);
    setVideoLoadFailed(false);
    setActiveTokenIndex(-1);
    if (videoRef.current) {
      try {
        videoRef.current.pause();
        videoRef.current.currentTime = targetStart;
      } catch {}
    }
  };

  const handlePrevClip = () => {
    if (selectedClipIndex > 0) {
      handleSelectClip(selectedClipIndex - 1);
    }
  };

  const handleNextClip = () => {
    if (selectedClipIndex < clips.length - 1) {
      handleSelectClip(selectedClipIndex + 1);
    }
  };

  // Simulate playback loop when not using real HTML5 <video>
  useEffect(() => {
    if (hasRealVideo) return;
    let timer: NodeJS.Timeout;
    if (isPlaying) {
      let simElapsed = 0;
      const totalSimDuration = 3.5;
      const intervalMs = 60;
      timer = setInterval(() => {
        simElapsed += intervalMs / 1000;
        if (simElapsed >= totalSimDuration) {
          if (isLoopEnabled) {
            simElapsed = 0;
            setProgressPercent(0);
            setCurrentSec(clipStartSec);
          } else {
            setIsPlaying(false);
            setActiveTokenIndex(-1);
            return;
          }
        }
        const ratio = Math.min(0.999, simElapsed / totalSimDuration);
        const pct = Math.min(100, Math.max(0, ratio * 100));
        setProgressPercent(pct);
        setCurrentSec(clipStartSec + ratio * (clipEndSec - clipStartSec));

        if (tokenTimings && tokenTimings.length > 0) {
          const found = tokenTimings.find(
            (t) => ratio >= t.start && ratio < t.end
          );
          if (found) {
            setActiveTokenIndex((prev) => (prev !== found.index ? found.index : prev));
          }
        }
      }, intervalMs);
    } else {
      setActiveTokenIndex(-1);
    }
    return () => clearInterval(timer);
  }, [isPlaying, hasRealVideo, isLoopEnabled, tokenTimings, clipStartSec, clipEndSec]);

  return (
    <div className="relative flex-1 w-full min-w-0 bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-3 sm:p-4 shadow-xs flex flex-col space-y-2.5">
      {/* Nút Báo cáo ở góc trên bên phải thẻ Flashcard */}
      <button
        type="button"
        onClick={() => setIsReportOpen(true)}
        className="absolute top-3 right-3 sm:top-3.5 sm:right-3.5 p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer group/flag z-10"
        title="Báo cáo lỗi thẻ Flashcard này"
        aria-label="Báo cáo lỗi thẻ Flashcard"
      >
        <Flag className="w-4 h-4 transition-transform group-hover/flag:scale-110" />
      </button>

      {/* 1. Word Header (Centered) - Từ gốc trong video đưa lên trên, cách đọc/phiên âm đưa xuống dưới */}
      <div className="text-center space-y-0.5">
        <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 dark:text-white">
          {card.word}
        </h1>
        <div className="flex items-center justify-center gap-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-medium flex-wrap">
          {card.reading && card.reading !== card.word && (
            <>
              <span className="font-bold text-[#5B8267] dark:text-emerald-400">
                [{card.reading}]
              </span>
              <span className="text-slate-300 dark:text-slate-600">•</span>
            </>
          )}
          <span>{card.meaning}</span>
          <span className="text-slate-300 dark:text-slate-600">•</span>
          <button
            type="button"
            onClick={() => speakJapanese(card.word)}
            className="inline-flex items-center gap-1 text-[#5B8267] dark:text-emerald-400 hover:underline font-semibold cursor-pointer"
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>Nghe từ</span>
          </button>
        </div>
      </div>

      {/* 2. Video Player Section (Constrained width, outer title & outer controls, uncropped contain) */}
      <div className="w-full max-w-2xl mx-auto space-y-1.5">
        {/* Title Video Header (Outside, above video, no black overlay) */}
        <div className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-300 px-1">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
            <span className="font-semibold text-xs tracking-wide truncate text-slate-800 dark:text-slate-200">
              {activeClip.videoTitle}
            </span>
            {activeClip.characterSpeaker && (
              <span className="hidden sm:inline-flex px-2 py-0.5 rounded text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-medium shrink-0 border border-slate-200 dark:border-slate-700">
                Nhân vật: {activeClip.characterSpeaker}
              </span>
            )}
          </div>
        </div>

        {/* Video Canvas Box (Balanced height, object-contain, no dark vignette overlay) */}
        <div
          onClick={handleTogglePlay}
          className="relative w-full aspect-video max-h-[250px] sm:max-h-[275px] bg-black rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-center group overflow-hidden cursor-pointer select-none"
          title={isPlaying ? "Bấm để tạm dừng" : "Bấm để phát"}
        >
          {youtubeVideoId ? (
            <iframe
              key={`${youtubeVideoId}-${selectedClipIndex}-${isPlaying ? "play" : "pause"}`}
              src={`https://www.youtube.com/embed/${youtubeVideoId}?start=${Math.floor(
                clipStartSec
              )}&end=${Math.ceil(clipEndSec)}&autoplay=${
                isPlaying ? 1 : 0
              }&mute=${isMuted ? 1 : 0}&controls=0&modestbranding=1&rel=0`}
              title={activeClip.videoTitle}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              className="w-full h-full border-0 pointer-events-none"
            />
          ) : hasRealVideo ? (
            <video
              key={activeVideoUrl}
              ref={videoRef}
              src={activeVideoUrl}
              preload="auto"
              muted={isMuted}
              playsInline
              disablePictureInPicture
              controlsList="nodownload noplaybackrate nofullscreen noremoteplayback"
              onContextMenu={(e) => e.preventDefault()}
              onLoadedMetadata={(e) => {
                const vid = e.currentTarget;
                if (clipStartSec > 0) {
                  vid.currentTime = clipStartSec;
                }
                vid.playbackRate = playbackSpeed === "0.75x" ? 0.75 : 1.0;
                setCurrentSec(clipStartSec);
                setProgressPercent(0);
              }}
              onTimeUpdate={(e) => {
                const vid = e.currentTarget;
                if (isDraggingSeekRef.current) return;
                setCurrentSec(vid.currentTime);
                if (clipEndSec > clipStartSec) {
                  const duration = Math.max(0.1, clipEndSec - clipStartSec);
                  const elapsed = Math.max(0, vid.currentTime - clipStartSec);
                  const pct = Math.min(100, Math.max(0, (elapsed / duration) * 100));
                  setProgressPercent(pct);
                  updateActiveToken(vid.currentTime);

                  if (vid.currentTime >= clipEndSec) {
                    if (isLoopEnabled) {
                      vid.currentTime = clipStartSec;
                      vid.play().catch(() => {});
                      setActiveTokenIndex(0);
                      setCurrentSec(clipStartSec);
                      setProgressPercent(0);
                    } else {
                      vid.pause();
                      setIsPlaying(false);
                      setActiveTokenIndex(-1);
                    }
                  }
                }
              }}
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              onError={() => setVideoLoadFailed(true)}
              className="w-full h-full object-contain pointer-events-none"
            />
          ) : (
            <img
              src={activeClip.videoThumbnail}
              alt={card.word}
              className="w-full h-full object-contain opacity-90 group-hover:scale-102 transition-transform duration-500 pointer-events-none"
            />
          )}

          {/* Center Play button (Chỉ hiển thị khi video đang TẠM DỪNG, khi đang phát sẽ tự ẩn giống YouTube) */}
          {!isPlaying && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleTogglePlay();
              }}
              className="absolute z-10 w-12 h-12 rounded-full bg-[#5B8267] hover:bg-[#4d6f57] text-white flex items-center justify-center shadow-xl hover:scale-105 active:scale-95 transition-all cursor-pointer animate-in fade-in duration-150"
              title="Phát video"
              aria-label="Phát video"
            >
              <Play className="w-5 h-5 fill-white ml-0.5" />
            </button>
          )}

          {/* Subtitle Overlay Bar (Dynamic tokens for active clip) */}
          <div className="absolute bottom-2.5 left-4 right-4 z-10 text-center pointer-events-none">
            <div className="inline-block px-3.5 py-1.5 rounded-xl bg-black/85 backdrop-blur-md border border-white/15 text-xs text-slate-100 tracking-wide shadow-xl max-w-xl leading-relaxed">
              {displayTokens.map((token, idx) => {
                const isCurrentlyReading = isPlaying && activeTokenIndex === idx;

                if (token.isTargetWord) {
                  return (
                    <span
                      key={idx}
                      className={`relative font-bold mx-1 px-1.5 py-0.5 rounded transition-all duration-150 ${
                        isCurrentlyReading
                          ? "text-emerald-300 bg-emerald-500/35 ring-1 ring-emerald-400"
                          : "text-emerald-400 underline underline-offset-4 decoration-2 bg-emerald-500/20"
                      }`}
                    >
                      {token.kanji || token.text || token.ruby}
                      {isCurrentlyReading && (
                        <span className="absolute -bottom-1 left-0 right-0 h-[2px] bg-emerald-300 rounded-full" />
                      )}
                    </span>
                  );
                }

                return (
                  <span
                    key={idx}
                    className={`relative mx-0.5 px-1 py-0.5 rounded transition-all duration-150 ${
                      isCurrentlyReading
                        ? "text-emerald-300 font-bold bg-white/20"
                        : "text-slate-200"
                    }`}
                  >
                    {token.kanji || token.text}
                    {isCurrentlyReading && (
                      <span className="absolute -bottom-1 left-0 right-0 h-[2px] bg-emerald-400 rounded-full" />
                    )}
                  </span>
                );
              })}
            </div>
          </div>
        </div>

        {/* Video Scrubber & Playback Controls Bar (Placed OUTSIDE below the video) */}
        <div className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800/90 rounded-xl border border-slate-200 dark:border-slate-700/80 flex items-center justify-between text-xs text-slate-700 dark:text-slate-200 gap-3 shadow-2xs">
          {/* Left Controls: Play/Pause, Repeat, Time */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleTogglePlay}
              className="p-1 rounded-md text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              title={isPlaying ? "Tạm dừng" : "Phát"}
            >
              {isPlaying ? (
                <Pause className="w-4 h-4" />
              ) : (
                <Play className="w-4 h-4 fill-current" />
              )}
            </button>

            <button
              type="button"
              onClick={handleReplaySegment}
              className="p-1 rounded-md text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              title="Lặp lại phân đoạn thoại"
            >
              <Repeat className="w-3.5 h-3.5" />
            </button>

            <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 select-none">
              {formatClipTime(currentSec > 0 ? currentSec : clipStartSec)} /{" "}
              {activeClip.loopEnd || formatClipTime(clipEndSec)}
            </span>
          </div>

          {/* Center: Scrubber timeline */}
          <div
            role="slider"
            aria-label="Tua video"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progressPercent)}
            tabIndex={0}
            onPointerDown={handlePointerDownScrubber}
            onPointerMove={handlePointerMoveScrubber}
            onPointerUp={handlePointerUpScrubber}
            onPointerCancel={() => {
              isDraggingSeekRef.current = false;
            }}
            className="group relative flex-1 h-6 flex items-center cursor-pointer touch-none select-none"
          >
            {/* Background Track */}
            <div className="w-full h-1.5 group-hover:h-2 bg-slate-300/80 dark:bg-slate-700 rounded-full overflow-hidden transition-all duration-150 relative">
              {/* Progress Fill */}
              <div
                className="absolute left-0 top-0 bottom-0 bg-[#5B8267] rounded-full"
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            {/* Playhead thumb (circle) */}
            <div
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-white shadow-md border-2 border-[#5B8267] transition-transform pointer-events-none group-hover:scale-125"
              style={{ left: `${progressPercent}%` }}
            />
          </div>

          {/* Right Controls: Speed, Loop, Volume, Fullscreen */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                setPlaybackSpeed((prev) => (prev === "0.75x" ? "1.0x" : "0.75x"))
              }
              className="px-2 py-0.5 rounded text-[11px] font-bold bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
              title="Tốc độ phát"
            >
              {playbackSpeed}
            </button>

            <button
              type="button"
              onClick={() => setIsLoopEnabled((prev) => !prev)}
              className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-600 hover:border-slate-400 dark:hover:border-slate-500 cursor-pointer transition-colors"
              title="Bật/Tắt lặp lại video"
            >
              Loop:{" "}
              <span className={isLoopEnabled ? "text-emerald-600 dark:text-emerald-400 font-bold" : "text-slate-500 dark:text-slate-400"}>
                {isLoopEnabled ? "ON" : "OFF"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setIsMuted(!isMuted)}
              className="p-1 rounded-md text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              title={isMuted ? "Bật âm thanh" : "Tắt âm thanh"}
            >
              {isMuted ? (
                <VolumeX className="w-4 h-4 text-rose-500" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* 3. Context Sentence Card (Dynamic according to active clip) */}
      <div className="border border-slate-200/90 dark:border-slate-800 rounded-xl p-2.5 sm:p-3 bg-white dark:bg-slate-900/80 text-center space-y-1.5 shadow-2xs">
        {/* Japanese Furigana Sentence (line-height >= 2.0 per DESIGN.md) */}
        <div className="text-base sm:text-lg font-medium text-slate-900 dark:text-slate-100 leading-[2.1] flex items-center justify-center flex-wrap gap-x-1.5 gap-y-1.5 select-none">
          {displayTokens.map((token, idx) => {
            const isCurrentlyReading = isPlaying && activeTokenIndex === idx;

            // Từ lưu mục tiêu (ví dụ từ số 4: đã nổi bật sẵn với khung viền xanh)
            if (token.isTargetWord) {
              return (
                <span
                  key={idx}
                  onClick={() => handleSeekToToken(idx)}
                  title="Từ vựng đang học (Bấm để nghe lại đoạn này)"
                  className={`relative inline-flex items-center px-2 py-0.5 rounded-md border font-bold mx-0.5 cursor-pointer transition-all duration-200 ${
                    isCurrentlyReading
                      ? "border-[#5B8267] bg-[#5B8267]/25 text-[#5B8267] dark:text-emerald-300 ring-2 ring-[#5B8267]/60 shadow-sm scale-105 border-b-[3px] border-b-[#5B8267]"
                      : "border-[#5B8267] bg-[#5B8267]/10 text-[#5B8267] dark:text-emerald-400 hover:bg-[#5B8267]/20"
                  }`}
                >
                  {token.ruby ? (
                    <ruby className="ruby-align">
                      {token.kanji || token.text}
                      <rt className="text-[10px] font-bold text-[#5B8267] dark:text-emerald-300">
                        {token.ruby}
                      </rt>
                    </ruby>
                  ) : (
                    token.kanji || token.text
                  )}

                  {/* Hiệu ứng gạch chân đang đọc cho từ lưu */}
                  {isCurrentlyReading && (
                    <span className="absolute -bottom-1 left-1 right-1 h-[2.5px] bg-[#5B8267] dark:bg-emerald-400 rounded-full animate-pulse" />
                  )}
                </span>
              );
            }

            // Các từ bình thường (Từ 1, 2, 3... trước hoặc sau từ lưu)
            const tokenContent = token.ruby ? (
              <ruby className="ruby-align">
                {token.kanji || token.text}
                <rt
                  className={`text-[10px] font-normal transition-colors ${
                    isCurrentlyReading
                      ? "text-[#5B8267] dark:text-emerald-300 font-bold"
                      : "text-slate-500 dark:text-slate-400"
                  }`}
                >
                  {token.ruby}
                </rt>
              </ruby>
            ) : (
              token.kanji || token.text
            );

            return (
              <span
                key={idx}
                onClick={() => handleSeekToToken(idx)}
                title="Bấm để phát từ vị trí từ này"
                className={`relative inline-block px-1 py-0.5 rounded-sm transition-all duration-150 cursor-pointer ${
                  isCurrentlyReading
                    ? "text-[#5B8267] dark:text-emerald-300 font-bold bg-[#5B8267]/15 dark:bg-emerald-500/20 shadow-2xs scale-102"
                    : "text-slate-800 dark:text-slate-200 hover:text-[#5B8267] hover:bg-slate-100 dark:hover:bg-slate-800/60"
                }`}
              >
                {tokenContent}

                {/* Thanh gạch chân theo thời gian thực (Real-time reading underline) */}
                <span
                  className={`absolute -bottom-0.5 left-0.5 right-0.5 h-[2.5px] rounded-full transition-all duration-150 ${
                    isCurrentlyReading
                      ? "bg-[#5B8267] dark:bg-emerald-400 opacity-100 scale-100"
                      : "bg-transparent opacity-0 scale-75"
                  }`}
                />
              </span>
            );
          })}
        </div>

        {/* Romaji */}
        {activeClip.sentenceRomaji && (
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-mono leading-relaxed">
            {renderHighlightedText(activeClip.sentenceRomaji, romajiCandidates)}
          </p>
        )}

        {/* Translation */}
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-medium italic leading-relaxed">
          <span className="font-bold text-slate-400 mr-1.5 not-italic">文</span>
          &ldquo;{renderHighlightedText(activeClip.sentenceVi, viCandidates, "not-italic")}&rdquo;
        </p>

        {/* SM-2 Rating Bar (Forgot Q1 | Hard Q3 | Easy Q5) */}
        <div className="pt-1.5 flex items-center justify-center gap-2 sm:gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={() => onRate("again")}
            title="Đánh giá: Quên (Phím tắt: 1)"
            className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer flex items-center gap-2 hover:scale-[1.02] active:scale-[0.98] ${
              card.rating === "Forgot"
                ? "border-rose-500 bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 ring-2 ring-rose-500/20 shadow-xs"
                : "border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 bg-white dark:bg-slate-900 hover:bg-rose-50 dark:hover:bg-rose-950/40"
            }`}
          >
            <span>Quên (1)</span>
            <span className="px-1.5 py-0.5 rounded bg-rose-500/10 text-[10px] font-mono font-bold">
              {sm2IntervalPreviews.forgotDays}d
            </span>
          </button>

          <button
            type="button"
            onClick={() => onRate("good")}
            title="Đánh giá: Khó (Phím tắt: 2)"
            className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer flex items-center gap-2 hover:scale-[1.02] active:scale-[0.98] ${
              card.rating === "Hard"
                ? "border-amber-500 bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 ring-2 ring-amber-500/20 shadow-xs"
                : "border-amber-200 dark:border-amber-900/60 text-amber-600 dark:text-amber-400 bg-white dark:bg-slate-900 hover:bg-amber-50 dark:hover:bg-amber-950/40"
            }`}
          >
            <span>Khó (2)</span>
            <span className="px-1.5 py-0.5 rounded bg-amber-500/10 text-[10px] font-mono font-bold">
              {sm2IntervalPreviews.hardDays}d
            </span>
          </button>

          <button
            type="button"
            onClick={() => onRate("easy")}
            title="Đánh giá: Dễ (Phím tắt: Space)"
            className={`px-5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center gap-2 hover:scale-[1.02] active:scale-[0.98] shadow-xs ${
              card.rating === "Easy"
                ? "border-[#5B8267] bg-[#5B8267] text-white shadow-md ring-2 ring-[#5B8267]/25"
                : "border-emerald-300 dark:border-emerald-800/80 bg-emerald-50 dark:bg-emerald-950/40 text-[#5B8267] dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-900/50"
            }`}
          >
            <span>Dễ (Space)</span>
            <span
              className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold ${
                card.rating === "Easy"
                  ? "bg-white/20 text-white"
                  : "bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-300"
              }`}
            >
              {sm2IntervalPreviews.easyDays}d
            </span>
          </button>

          {activeClip.grammarPoint && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowGrammarTip(!showGrammarTip)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold transition-colors cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5 text-[#5B8267]" />
                <span>Ngữ pháp {activeClip.grammarPoint}</span>
              </button>

              {showGrammarTip && (
                <div className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 w-72 p-3 bg-slate-900 text-white text-xs rounded-xl shadow-xl border border-slate-700 z-20 space-y-1 text-left">
                  <p className="font-bold text-emerald-400">
                    Ngữ pháp: {activeClip.grammarPoint}
                  </p>
                  <p className="text-slate-300 text-[11px]">
                    Điểm ngữ pháp xuất hiện trong câu thoại này để bạn đối chiếu ngữ cảnh tự nhiên.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 4. Multi-Video Collection Strip (Authentic Context Clips) */}
      <div className="bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 rounded-xl p-3 sm:p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-6 h-6 rounded-lg bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Film className="w-3.5 h-3.5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                  Bộ sưu tập video ngữ cảnh
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-400">
                  {clips.length} video
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 hidden sm:block truncate">
                Xem ngữ cảnh câu thoại thực tế trong video có chứa từ &ldquo;{card.word}&rdquo;
              </p>
            </div>
          </div>

          {/* Stepper for clips */}
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-[11px] font-mono font-medium text-slate-500 dark:text-slate-400 mr-1">
              Clip {selectedClipIndex + 1}/{clips.length}
            </span>
            <button
              type="button"
              disabled={selectedClipIndex === 0}
              onClick={handlePrevClip}
              title="Clip ngữ cảnh trước"
              className="p-1 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={selectedClipIndex === clips.length - 1}
              onClick={handleNextClip}
              title="Clip ngữ cảnh tiếp theo"
              className="p-1 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Video Clips Cards List */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {clips.map((clip, idx) => {
            const isSelected = idx === selectedClipIndex;
            return (
              <button
                key={clip.id || idx}
                type="button"
                onClick={() => handleSelectClip(idx)}
                className={`relative group rounded-xl p-2 text-left transition-all duration-200 flex flex-col justify-between cursor-pointer ${
                  isSelected
                    ? "border-2 border-[#5B8267] bg-white dark:bg-slate-900 shadow-sm ring-2 ring-[#5B8267]/20"
                    : "border border-slate-200 dark:border-slate-700/80 bg-white/70 dark:bg-slate-800/60 hover:border-slate-300 dark:hover:border-slate-600 hover:bg-white dark:hover:bg-slate-800"
                }`}
              >
                {/* Thumbnail Preview */}
                <div className="relative w-full aspect-video rounded-lg overflow-hidden bg-slate-900 mb-1.5 border border-slate-200/60 dark:border-slate-800 flex items-center justify-center">
                  {clip.videoThumbnail ? (
                    <img
                      src={clip.videoThumbnail}
                      alt={clip.videoTitle}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      onError={(e) => {
                        (e.target as HTMLElement).style.display = "none";
                      }}
                    />
                  ) : null}
                  <div className="absolute inset-0 flex items-center justify-center -z-0 pointer-events-none">
                    <Film className="w-5 h-5 text-slate-600" />
                  </div>
                  <div className="absolute inset-0 bg-black/25 group-hover:bg-black/10 transition-colors pointer-events-none" />

                  {/* Timestamp badge */}
                  <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded text-[9px] font-mono font-semibold bg-black/75 text-white backdrop-blur-xs">
                    {clip.timestamp}
                  </span>

                  {/* Active Playing Indicator */}
                  {isSelected && (
                    <div className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-[#5B8267] text-white text-[9px] font-bold flex items-center gap-1 shadow-xs">
                      <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                      <span>Đang chọn</span>
                    </div>
                  )}
                </div>

                {/* Clip Meta */}
                <div className="space-y-0.5 min-w-0 w-full">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                      Cảnh {idx + 1}
                    </span>
                    {clip.characterSpeaker && (
                      <span className="text-[9px] font-medium text-[#5B8267] dark:text-emerald-400 truncate max-w-[80px]">
                        {clip.characterSpeaker}
                      </span>
                    )}
                  </div>

                  <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate group-hover:text-[#5B8267] dark:group-hover:text-emerald-400 transition-colors">
                    {clip.seriesTitle || clip.videoTitle.split("·")[0]?.trim()}
                  </h4>

                  <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate font-mono">
                    {clip.clipInterval}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 5. Bottom Navigation Stepper */}
      <div className="pt-2 flex items-center justify-center gap-2.5 text-xs">
        <button
          type="button"
          disabled={currentIndex === 0}
          onClick={onPrevious}
          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          title="Thẻ trước"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <div className="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-mono font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-2 bg-slate-50/60 dark:bg-slate-800/60">
          <span>{card.cardIndex}</span>
          <span className="text-slate-400">/</span>
          <span>{String(totalCards).padStart(2, "0")}</span>
          <span className="px-1.5 py-0.5 rounded bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-400 text-[10px] font-bold">
            ✓ {completedCount}
          </span>
        </div>

        <button
          type="button"
          disabled={currentIndex === totalCards - 1}
          onClick={onNext}
          className="p-1.5 rounded-lg bg-[#5B8267] text-white hover:bg-[#4d6f57] disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-xs cursor-pointer"
          title="Thẻ tiếp theo"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Modal Báo cáo vấn đề Thẻ Flashcard đồng bộ hệ thống */}
      <LearnerReportModal
        isOpen={isReportOpen}
        onClose={() => setIsReportOpen(false)}
        targetType="flashcard"
        videoId={activeClip.videoUrl}
        videoTitle={activeClip.videoTitle || card.videoTitle}
        timestampStr={activeClip.timestamp || card.timestamp}
        flashcard={{
          id: card.id,
          word: card.word,
          reading: card.reading,
          meaning: card.meaning,
          sentenceJp: activeClip.subtitleJp || card.subtitleJp,
          sentenceVi: activeClip.sentenceVi || card.sentenceVi,
        }}
      />
    </div>
  );
};
