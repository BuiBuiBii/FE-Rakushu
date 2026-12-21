"use client";

import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import {
  Volume2,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Film,
  RotateCw,
  EyeOff,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  appendMediaStartFragment,
  isS3PresignedUrlExpired,
} from "@/lib/s3-media-url";
import {
  getVideoMediaInfo,
  resolveVideoIdFromLesson,
} from "@/services/video-thumbnail-service";
import {
  ImmersionFlashcard,
  ImmersionSentenceToken,
  SM2Grade,
  VideoContextClip,
} from "@/types/srs";
import {
  FlashcardCinemaPlayer,
  FlashcardPlaybackSpeed,
} from "./flashcard-cinema-player";
import { FlashcardSubtitlePanel } from "./flashcard-subtitle-panel";

export interface FlashcardStudioActions {
  togglePlay: () => void;
  replay: () => void;
}

interface ImmersionVideoStudioProps {
  card: ImmersionFlashcard;
  currentIndex: number;
  totalCards: number;
  completedCount: number;
  isFlipped: boolean;
  onToggleFlip: () => void;
  actionsRef?: React.MutableRefObject<FlashcardStudioActions | null>;
  onPrevious: () => void;
  onNext: () => void;
  onRate: (grade: SM2Grade) => void;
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
  clip: VideoContextClip | undefined,
  card: ImmersionFlashcard
): ImmersionSentenceToken[] {
  if (!clip) {
    return [];
  }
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
  isFlipped,
  onToggleFlip,
  actionsRef,
  onPrevious,
  onNext,
  onRate,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<FlashcardPlaybackSpeed>(1);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [isLoopEnabled, setIsLoopEnabled] = useState(false);
  const [showGrammarTip, setShowGrammarTip] = useState(false);
  const [progressPercent, setProgressPercent] = useState(0);
  const [currentSec, setCurrentSec] = useState<number>(0);
  const [videoDurationSec, setVideoDurationSec] = useState<number>(0);
  const [replayNonce, setReplayNonce] = useState<number>(0);
  const [selectedClipIndex, setSelectedClipIndex] = useState(0);
  const [videoLoadFailed, setVideoLoadFailed] = useState(false);

  // Normalize clips collection from card (chỉ hiển thị những clip người dùng đã nghe từ Backend)
  const clips: VideoContextClip[] = useMemo(() => {
    if (card.videoClips && card.videoClips.length > 0) {
      return card.videoClips;
    }
    return [];
  }, [card]);

  // Current active clip (undefined nếu chưa có phân đoạn video nào đã nghe)
  const activeClip: VideoContextClip | undefined = useMemo(() => {
    if (clips.length === 0) return undefined;
    return clips[selectedClipIndex] || clips[0];
  }, [clips, selectedClipIndex]);

  const rawActiveVideoUrl = activeClip?.videoUrl || "";
  const [resolvedVideoUrl, setResolvedVideoUrl] = useState<string>(() =>
    rawActiveVideoUrl && !isS3PresignedUrlExpired(rawActiveVideoUrl)
      ? rawActiveVideoUrl
      : ""
  );
  const refreshAttemptedRef = useRef(false);
  const isRefreshingUrlRef = useRef(false);

  const refreshActiveVideoUrl = useCallback(async () => {
    const resolvedVideoId =
      activeClip?.videoId ||
      resolveVideoIdFromLesson({
        videoUrl: rawActiveVideoUrl,
        videoTitle: activeClip?.videoTitle || card.videoTitle,
      });

    if (!resolvedVideoId) {
      setVideoLoadFailed(true);
      return null;
    }

    isRefreshingUrlRef.current = true;
    try {
      const mediaInfo = await getVideoMediaInfo(resolvedVideoId);
      if (mediaInfo.videoUrl && !isS3PresignedUrlExpired(mediaInfo.videoUrl)) {
        setResolvedVideoUrl(mediaInfo.videoUrl);
        setVideoLoadFailed(false);
        refreshAttemptedRef.current = false;
        return mediaInfo.videoUrl;
      }
      setVideoLoadFailed(true);
      return null;
    } catch {
      setVideoLoadFailed(true);
      return null;
    } finally {
      isRefreshingUrlRef.current = false;
    }
  }, [activeClip?.videoId, activeClip?.videoTitle, card.videoTitle, rawActiveVideoUrl]);

  useEffect(() => {
    refreshAttemptedRef.current = false;
    setVideoLoadFailed(false);
    if (!rawActiveVideoUrl) {
      setResolvedVideoUrl("");
      return;
    }
    if (isS3PresignedUrlExpired(rawActiveVideoUrl)) {
      setResolvedVideoUrl("");
      void refreshActiveVideoUrl();
    } else {
      setResolvedVideoUrl(rawActiveVideoUrl);
    }
  }, [rawActiveVideoUrl, card.id, selectedClipIndex, refreshActiveVideoUrl]);

  const youtubeVideoId = useMemo(() => {
    if (!rawActiveVideoUrl) return null;
    const match = rawActiveVideoUrl.match(
      /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/
    );
    return match ? match[1] : null;
  }, [rawActiveVideoUrl]);
  const hasRealVideo = Boolean(resolvedVideoUrl && !youtubeVideoId && !videoLoadFailed);
  const clipStartSec = activeClip?.startTimeSeconds ?? card.startTimeSeconds ?? 0;
  const activeVideoUrl = resolvedVideoUrl
    ? appendMediaStartFragment(resolvedVideoUrl, clipStartSec)
    : "";
  const rawClipEndSec = activeClip?.endTimeSeconds ?? card.endTimeSeconds;
  const clipEndSec =
    rawClipEndSec !== undefined && rawClipEndSec > clipStartSec
      ? rawClipEndSec
      : videoDurationSec > clipStartSec
      ? videoDurationSec
      : clipStartSec + 5;

  // Danh sách token tiếng Nhật đã được xử lý tô sáng từ mục tiêu
  const displayTokens = useMemo(
    () => resolveHighlightedTokens(activeClip, card),
    [activeClip, card]
  );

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
      if (shouldAutoPlay && !isPlaying) {
        videoRef.current
          .play()
          .then(() => setIsPlaying(true))
          .catch(() => setIsPlaying(false));
      }
    }
  };

  const handlePointerDownScrubber = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.stopPropagation();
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

  const cancelSpeech = () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  };

  // Play audio using Web Speech API
  const speakJapanese = (text: string) => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "ja-JP";
      utterance.rate = playbackSpeed;
      window.speechSynthesis.speak(utterance);
    }
  };

  // Stop speech synthesis cleanly on unmount
  useEffect(() => {
    return () => {
      cancelSpeech();
    };
  }, []);

  // Reset states & pause active media cleanly when card changes
  useEffect(() => {
    if (videoRef.current) {
      try {
        videoRef.current.pause();
      } catch {}
    }
    cancelSpeech();
    setIsPlaying(false);
    setShowGrammarTip(false);
    setProgressPercent(0);
    setVideoDurationSec(0);
    const initialStart = card.videoClips?.[0]?.startTimeSeconds ?? card.startTimeSeconds ?? 0;
    setCurrentSec(initialStart);
    setSelectedClipIndex(0);
    setVideoLoadFailed(false);
  }, [card.id]);

  // Đồng bộ tốc độ phát và âm lượng với thẻ <video> thật
  useEffect(() => {
    if (!videoRef.current) return;
    videoRef.current.playbackRate = playbackSpeed;
    videoRef.current.muted = isMuted;
    videoRef.current.volume = volume;
  }, [playbackSpeed, isMuted, volume, hasRealVideo]);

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
  }, [activeClip?.id, clipStartSec, hasRealVideo]);

  // Cập nhật thanh tiến trình & chặn chính xác mốc clipEndSec (tránh overshoot giữa các event timeupdate)
  useEffect(() => {
    if (!isPlaying || !hasRealVideo) return;
    let animId: number;
    const loop = () => {
      if (videoRef.current && !isDraggingSeekRef.current) {
        const vid = videoRef.current;
        if (clipEndSec > clipStartSec && vid.currentTime >= clipEndSec) {
          if (isLoopEnabled) {
            vid.currentTime = clipStartSec;
            vid.play().catch(() => setIsPlaying(false));
            setCurrentSec(clipStartSec);
            setProgressPercent(0);
          } else {
            vid.pause();
            vid.currentTime = clipEndSec;
            setCurrentSec(clipEndSec);
            setProgressPercent(100);
            setIsPlaying(false);
            return;
          }
        } else {
          const clamped =
            clipEndSec > clipStartSec
              ? Math.min(clipEndSec, Math.max(clipStartSec, vid.currentTime))
              : vid.currentTime;
          setCurrentSec(clamped);
          if (clipEndSec > clipStartSec) {
            const duration = Math.max(0.1, clipEndSec - clipStartSec);
            const elapsed = Math.max(0, clamped - clipStartSec);
            const pct = Math.min(100, Math.max(0, (elapsed / duration) * 100));
            setProgressPercent(pct);
          }
        }
      }
      animId = requestAnimationFrame(loop);
    };
    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [isPlaying, hasRealVideo, isLoopEnabled, clipStartSec, clipEndSec]);

  // Điều khiển Play / Pause cho cả <video> thật, YouTube embed và mô phỏng TTS
  const handleTogglePlay = () => {
    if (
      !youtubeVideoId &&
      rawActiveVideoUrl &&
      (isS3PresignedUrlExpired(resolvedVideoUrl) || videoLoadFailed) &&
      !isRefreshingUrlRef.current
    ) {
      refreshAttemptedRef.current = false;
      void refreshActiveVideoUrl();
      return;
    }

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
        videoRef.current
          .play()
          .then(() => setIsPlaying(true))
          .catch(() => {
            setIsPlaying(false);
            if (!refreshAttemptedRef.current && !isRefreshingUrlRef.current) {
              refreshAttemptedRef.current = true;
              void refreshActiveVideoUrl();
            }
          });
      } else {
        videoRef.current.pause();
        setIsPlaying(false);
      }
    } else if (youtubeVideoId) {
      setIsPlaying((prev) => !prev);
    } else {
      const nextPlaying = !isPlaying;
      setIsPlaying(nextPlaying);
      if (nextPlaying) {
        speakJapanese(activeClip?.subtitleJp || activeClip?.sentenceRomaji || card.word);
      } else {
        cancelSpeech();
      }
    }
  };

  // Tua lại đầu câu thoại (Replay segment)
  const handleReplaySegment = () => {
    setProgressPercent(0);
    setCurrentSec(clipStartSec);
    if (hasRealVideo && videoRef.current) {
      videoRef.current.currentTime = clipStartSec;
      videoRef.current
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    } else if (youtubeVideoId) {
      setReplayNonce((prev) => prev + 1);
      setIsPlaying(true);
    } else {
      setIsPlaying(true);
      speakJapanese(activeClip?.subtitleJp || activeClip?.sentenceRomaji || card.word);
    }
  };

  // Tua nhanh +/- deltaSeconds trong phạm vi clip
  const handleSkipBy = (deltaSeconds: number) => {
    const duration = Math.max(0.1, clipEndSec - clipStartSec);
    const base = hasRealVideo && videoRef.current ? videoRef.current.currentTime : currentSec;
    const nextSec = Math.min(clipEndSec, Math.max(clipStartSec, base + deltaSeconds));
    const ratio = Math.min(1, Math.max(0, (nextSec - clipStartSec) / duration));
    applySeek(nextSec, ratio, false);
  };

  const handleVideoEnded = () => {
    if (!videoRef.current) return;
    if (isLoopEnabled) {
      videoRef.current.currentTime = clipStartSec;
      setCurrentSec(clipStartSec);
      setProgressPercent(0);
      videoRef.current
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    } else {
      setIsPlaying(false);
      setProgressPercent(100);
    }
  };

  const handleCycleSpeed = () => {
    setPlaybackSpeed((prev) => (prev === 0.75 ? 1 : prev === 1 ? 1.25 : 0.75));
  };

  const handleVolumeChange = (newVol: number) => {
    setVolume(newVol);
    if (isMuted && newVol > 0) {
      setIsMuted(false);
    } else if (!isMuted && newVol === 0) {
      setIsMuted(true);
    }
  };

  // Switch clip handler
  const handleSelectClip = (index: number) => {
    if (index === selectedClipIndex) return;
    cancelSpeech();
    setSelectedClipIndex(index);
    setIsPlaying(false);
    setProgressPercent(0);
    setVideoDurationSec(0);
    const targetStart = clips[index]?.startTimeSeconds ?? 0;
    setCurrentSec(targetStart);
    setVideoLoadFailed(false);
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

  // Simulate playback loop ONLY when using neither HTML5 <video> nor YouTube iframe
  useEffect(() => {
    if (hasRealVideo || youtubeVideoId) return;
    let timer: NodeJS.Timeout;
    if (isPlaying) {
      let simElapsed = 0;
      const totalSimDuration = Math.max(2, clipEndSec - clipStartSec);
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
            return;
          }
        }
        const ratio = Math.min(0.999, simElapsed / totalSimDuration);
        const pct = Math.min(100, Math.max(0, ratio * 100));
        setProgressPercent(pct);
        setCurrentSec(clipStartSec + ratio * (clipEndSec - clipStartSec));
      }, intervalMs);
    }
    return () => clearInterval(timer);
  }, [isPlaying, hasRealVideo, youtubeVideoId, isLoopEnabled, clipStartSec, clipEndSec]);

  useEffect(() => {
    if (!isFlipped) {
      if (videoRef.current) {
        try {
          videoRef.current.pause();
        } catch {}
      }
      cancelSpeech();
      setIsPlaying(false);
    }
  }, [isFlipped]);

  useEffect(() => {
    if (!actionsRef) return;
    actionsRef.current = {
      togglePlay: handleTogglePlay,
      replay: handleReplaySegment,
    };
    return () => {
      actionsRef.current = null;
    };
  });

  return (
    <div className="flex-1 min-h-0 w-full flex flex-col lg:flex-row gap-3 lg:h-full overflow-visible lg:overflow-hidden">
      {/* Cột giữa: Thẻ lật 3D 2 mặt (Mặt trước gợi nhớ | Mặt sau đáp án + Video + Đánh giá SM-2) */}
      <div className="relative flex-1 min-w-0 lg:h-full flex flex-col gap-2.5 min-h-0">
        <div className="flashcard-perspective flex-1 min-h-0 w-full">
          <div
            className={cn(
              "flashcard-3d-inner w-full h-full min-h-[500px] sm:min-h-[540px] lg:min-h-0",
              isFlipped && "is-flipped"
            )}
          >
            {/* ── MẶT TRƯỚC: GỢI NHỚ CHỦ ĐỘNG (chỉ hiện chữ Nhật + nút nghe, ẩn đọc/nghĩa/video) ── */}
            <div
              aria-hidden={isFlipped}
              onClick={() => {
                if (!isFlipped) onToggleFlip();
              }}
              className={cn(
                "flashcard-face absolute inset-0 bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-5 sm:p-7 shadow-xs flex flex-col justify-between select-none",
                isFlipped ? "pointer-events-none" : "cursor-pointer"
              )}
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold border border-slate-200/80 dark:border-slate-700">
                  Mặt trước • Thẻ #{card.cardIndex}
                </span>

                <button
                  type="button"
                  tabIndex={isFlipped ? -1 : 0}
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleFlip();
                  }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[#5B8267] dark:text-[#a3c4ad] hover:bg-[#5B8267]/10 font-semibold transition-colors cursor-pointer"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>Lật thẻ</span>
                </button>
              </div>

              <div className="my-auto flex flex-col items-center justify-center text-center gap-4 px-2">
                <h1 className="font-japanese text-4xl sm:text-5xl xl:text-6xl font-black tracking-tight text-slate-900 dark:text-white leading-tight break-words max-w-full">
                  {card.word}
                </h1>

                <button
                  type="button"
                  tabIndex={isFlipped ? -1 : 0}
                  onClick={(e) => {
                    e.stopPropagation();
                    speakJapanese(card.word);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#5B8267]/10 hover:bg-[#5B8267]/20 text-[#5B8267] dark:text-[#b5dec0] border border-[#5B8267]/25 text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                >
                  <Volume2 className="w-4 h-4" />
                  <span>Nghe phát âm</span>
                </button>

                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md">
                  Hãy tự nhớ lại cách đọc và nghĩa của từ vựng này trước khi lật thẻ
                </p>

                {clips.length > 0 && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                    <Film className="w-3.5 h-3.5 text-[#5B8267]" />
                    <span>Có {clips.length} clip ngữ cảnh ở mặt sau</span>
                  </span>
                )}
              </div>

              <div className="flex justify-center pt-2">
                <button
                  type="button"
                  tabIndex={isFlipped ? -1 : 0}
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleFlip();
                  }}
                  className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-[#5B8267] hover:bg-[#4a6b54] text-white text-xs sm:text-sm font-bold shadow-sm transition-all cursor-pointer active:scale-[0.98]"
                >
                  <RotateCw className="w-4 h-4" />
                  <span>Lật thẻ xem đáp án (Space)</span>
                </button>
              </div>
            </div>

            {/* ── MẶT SAU: ĐÁP ÁN + VIDEO NGỮ CẢNH + CHẤM ĐIỂM SM-2 ── */}
            <div
              aria-hidden={!isFlipped}
              className={cn(
                "flashcard-face flashcard-face-back absolute inset-0 bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-3 sm:px-5 sm:py-3.5 shadow-xs flex flex-col justify-between gap-2.5 overflow-y-auto scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-slate-800",
                isFlipped ? "pointer-events-auto" : "pointer-events-none"
              )}
            >
              {/* Top control strip */}
              <div className="flex items-center justify-between gap-2 text-xs shrink-0">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#5B8267]/12 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#b5dec0] font-semibold text-[11px] border border-[#5B8267]/20">
                  Mặt sau • Đáp án &amp; Ngữ cảnh
                </span>

                <button
                  type="button"
                  tabIndex={!isFlipped ? -1 : 0}
                  onClick={onToggleFlip}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <RotateCw className="w-3.5 h-3.5 text-[#5B8267]" />
                  <span>Lật lại mặt trước</span>
                </button>
              </div>

              {/* 1. Word Header (Centered Answer) */}
              <div className="text-center space-y-0.5 shrink-0">
                <h2 className="font-japanese text-xl sm:text-2xl font-black tracking-normal text-slate-900 dark:text-white leading-tight">
                  {card.word}
                </h2>
                <div className="flex items-center justify-center gap-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-medium flex-wrap">
                  {card.reading && card.reading !== card.word && (
                    <>
                      <span className="font-japanese font-bold text-[#5B8267] dark:text-[#a3c4ad]">
                        [{card.reading}]
                      </span>
                      <span className="text-slate-300 dark:text-slate-600">•</span>
                    </>
                  )}
                  <span className="font-semibold text-slate-800 dark:text-slate-100">{card.meaning}</span>
                  <span className="text-slate-300 dark:text-slate-600">•</span>
                  <button
                    type="button"
                    tabIndex={!isFlipped ? -1 : 0}
                    onClick={() => speakJapanese(card.word)}
                    className="inline-flex items-center gap-1 text-[#5B8267] dark:text-[#a3c4ad] hover:underline font-semibold cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Nghe từ</span>
                  </button>
                </div>
              </div>

              {/* 2. Unified Video Stage + Below-Video Furigana Transcript */}
              <div className="w-full max-w-[540px] xl:max-w-[600px] 2xl:max-w-[680px] mx-auto space-y-2.5 shrink-0">
                {isFlipped && activeClip ? (
                  <>
                    {/* Video Title Strip */}
                    <div className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-300 px-0.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-2 h-2 rounded-full bg-[#5B8267] shrink-0" />
                        <span className="font-japanese font-semibold text-xs truncate text-slate-800 dark:text-slate-200">
                          {activeClip.videoTitle}
                        </span>
                        {activeClip.characterSpeaker && (
                          <span className="hidden sm:inline-flex px-2 py-0.5 rounded-md text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-medium shrink-0 border border-slate-200 dark:border-slate-700">
                            Nhân vật: {activeClip.characterSpeaker}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* True 16:9 Cinema Video Player */}
                    <FlashcardCinemaPlayer
                      videoRef={videoRef}
                      activeVideoUrl={activeVideoUrl}
                      youtubeVideoId={youtubeVideoId}
                      replayNonce={replayNonce}
                      hasRealVideo={hasRealVideo}
                      videoTitle={activeClip.videoTitle}
                      videoThumbnail={activeClip.videoThumbnail}
                      fallbackAlt={card.word}
                      clipStartSec={clipStartSec}
                      clipEndSec={clipEndSec}
                      currentSec={currentSec}
                      progressPercent={progressPercent}
                      isPlaying={isPlaying}
                      isMuted={isMuted}
                      volume={volume}
                      playbackSpeed={playbackSpeed}
                      isLoopEnabled={isLoopEnabled}
                      onTogglePlay={handleTogglePlay}
                      onReplaySegment={handleReplaySegment}
                      onSkipBy={handleSkipBy}
                      onCycleSpeed={handleCycleSpeed}
                      onToggleLoop={() => setIsLoopEnabled((prev) => !prev)}
                      onToggleMute={() => setIsMuted((prev) => !prev)}
                      onVolumeChange={handleVolumeChange}
                      onPointerDownScrubber={handlePointerDownScrubber}
                      onPointerMoveScrubber={handlePointerMoveScrubber}
                      onPointerUpScrubber={handlePointerUpScrubber}
                      onPointerCancelScrubber={() => {
                        isDraggingSeekRef.current = false;
                      }}
                      onLoadedMetadata={(e) => {
                        const vid = e.currentTarget;
                        if (Number.isFinite(vid.duration) && vid.duration > 0) {
                          setVideoDurationSec(vid.duration);
                        }
                        if (clipStartSec > 0) {
                          vid.currentTime = clipStartSec;
                        }
                        vid.playbackRate = playbackSpeed;
                        vid.volume = volume;
                        setCurrentSec(clipStartSec);
                        setProgressPercent(0);
                      }}
                      onTimeUpdate={(e) => {
                        const vid = e.currentTarget;
                        if (isDraggingSeekRef.current) return;
                        if (clipEndSec > clipStartSec && vid.currentTime >= clipEndSec) {
                          if (isLoopEnabled) {
                            vid.currentTime = clipStartSec;
                            vid.play().catch(() => setIsPlaying(false));
                            setCurrentSec(clipStartSec);
                            setProgressPercent(0);
                          } else {
                            vid.pause();
                            vid.currentTime = clipEndSec;
                            setCurrentSec(clipEndSec);
                            setProgressPercent(100);
                            setIsPlaying(false);
                          }
                          return;
                        }
                        const clamped =
                          clipEndSec > clipStartSec
                            ? Math.min(clipEndSec, Math.max(clipStartSec, vid.currentTime))
                            : vid.currentTime;
                        setCurrentSec(clamped);
                        if (clipEndSec > clipStartSec) {
                          const duration = Math.max(0.1, clipEndSec - clipStartSec);
                          const elapsed = Math.max(0, clamped - clipStartSec);
                          const pct = Math.min(100, Math.max(0, (elapsed / duration) * 100));
                          setProgressPercent(pct);
                        }
                      }}
                      onVideoEnded={handleVideoEnded}
                      onVideoPlay={() => setIsPlaying(true)}
                      onVideoPause={() => setIsPlaying(false)}
                      onVideoError={() => {
                        if (!refreshAttemptedRef.current && !isRefreshingUrlRef.current) {
                          refreshAttemptedRef.current = true;
                          setIsPlaying(false);
                          void refreshActiveVideoUrl();
                        } else {
                          setVideoLoadFailed(true);
                        }
                      }}
                    />

                    {/* Below-Video Subtitle Panel */}
                    <FlashcardSubtitlePanel
                      tokens={displayTokens}
                      sentenceVi={activeClip.sentenceVi}
                      viCandidates={viCandidates}
                    />
                  </>
                ) : (
                  <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-dashed border-slate-200 dark:border-slate-700 text-center space-y-2">
                    <Film className="w-7 h-7 text-slate-400 mx-auto" />
                    <p className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300">
                      Không có phân đoạn video khả dụng cho thẻ này
                    </p>
                  </div>
                )}
              </div>

              {/* 4. SM-2 Rating Bar (Quên 1 | Khó 2 | Dễ 3) */}
              <div className="w-full max-w-[540px] xl:max-w-[600px] 2xl:max-w-[680px] mx-auto pt-1 shrink-0 flex items-center justify-center gap-2 sm:gap-2.5 flex-wrap">
                <button
                  type="button"
                  tabIndex={!isFlipped ? -1 : 0}
                  onClick={() => onRate("again")}
                  title="Đánh giá: Quên (Phím tắt: 1)"
                  className={`px-4 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer flex items-center gap-1.5 hover:scale-[1.02] active:scale-[0.98] ${
                    card.rating === "Forgot"
                      ? "border-rose-500 bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 ring-2 ring-rose-500/20 shadow-xs"
                      : "border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 bg-white dark:bg-slate-900 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                  }`}
                >
                  <span>Quên (1)</span>
                </button>

                <button
                  type="button"
                  tabIndex={!isFlipped ? -1 : 0}
                  onClick={() => onRate("good")}
                  title="Đánh giá: Khó (Phím tắt: 2)"
                  className={`px-4 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer flex items-center gap-1.5 hover:scale-[1.02] active:scale-[0.98] ${
                    card.rating === "Hard"
                      ? "border-amber-500 bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 ring-2 ring-amber-500/20 shadow-xs"
                      : "border-amber-200 dark:border-amber-900/60 text-amber-600 dark:text-amber-400 bg-white dark:bg-slate-900 hover:bg-amber-50 dark:hover:bg-amber-950/40"
                  }`}
                >
                  <span>Khó (2)</span>
                </button>

                <button
                  type="button"
                  tabIndex={!isFlipped ? -1 : 0}
                  onClick={() => onRate("easy")}
                  title="Đánh giá: Dễ (Phím tắt: 3)"
                  className={`px-5 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center gap-1.5 hover:scale-[1.02] active:scale-[0.98] shadow-xs ${
                    card.rating === "Easy"
                      ? "border-[#5B8267] dark:border-[#a3c4ad]/60 bg-[#5B8267] text-white shadow-md ring-2 ring-[#5B8267]/25 dark:ring-[#a3c4ad]/40"
                      : "border-[#c7dccd] dark:border-[#7da78c]/55 bg-[#f3f7f4] dark:bg-[#5B8267]/20 text-[#5B8267] dark:text-[#b5dec0] hover:bg-[#e2ede5] dark:hover:bg-[#5B8267]/35"
                  }`}
                >
                  <span>Dễ (3)</span>
                </button>

                {activeClip?.grammarPoint && (
                  <div className="relative">
                    <button
                      type="button"
                      tabIndex={!isFlipped ? -1 : 0}
                      onClick={() => setShowGrammarTip(!showGrammarTip)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <BookOpen className="w-3.5 h-3.5 text-[#5B8267]" />
                      <span className="font-japanese">Ngữ pháp {activeClip.grammarPoint}</span>
                    </button>

                    {showGrammarTip && (
                      <div className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 w-72 p-3 bg-slate-900 text-white text-xs rounded-xl shadow-xl border border-slate-700 z-20 space-y-1 text-left">
                        <p className="font-japanese font-bold text-[#b5dec0]">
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
          </div>
        </div>

        {/* Bottom Navigation Stepper (Cố định bên dưới thẻ 3D) */}
        <div className="shrink-0 bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl px-4 py-2 shadow-xs flex items-center justify-center gap-2.5 text-xs">
          <button
            type="button"
            disabled={currentIndex === 0}
            onClick={onPrevious}
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            title="Thẻ trước (←)"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="px-3.5 py-1 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-mono font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-2 bg-slate-50/60 dark:bg-slate-800/60">
            <span>{card.cardIndex}</span>
            <span className="text-slate-400">/</span>
            <span>{String(totalCards).padStart(2, "0")}</span>
            <span className="px-1.5 py-0.5 rounded bg-[#5B8267]/15 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#b5dec0] text-[10px] font-bold">
              ✓ {completedCount}
            </span>
          </div>

          <button
            type="button"
            disabled={currentIndex === totalCards - 1}
            onClick={onNext}
            className="p-1.5 rounded-lg bg-[#5B8267] text-white hover:bg-[#4d6f57] disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-xs cursor-pointer"
            title="Thẻ tiếp theo (→)"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 4. Cột phải: Bộ sưu tập video ngữ cảnh (khóa/làm mờ khi chưa lật để tránh lộ đáp án sớm) */}
      {clips.length > 0 && (
        <aside className="w-full lg:w-[260px] xl:w-[290px] 2xl:w-[325px] shrink-0 lg:h-full bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-3 sm:p-3.5 shadow-xs flex flex-col overflow-hidden">
          <div className="pb-2.5 border-b border-slate-100 dark:border-slate-800 space-y-1.5 shrink-0">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-6 h-6 rounded-lg bg-[#5B8267]/15 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#a3c4ad] flex items-center justify-center shrink-0">
                  <Film className="w-3.5 h-3.5" />
                </div>
                <span className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 truncate">
                  Bộ sưu tập video ngữ cảnh
                </span>
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#5B8267]/15 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#b5dec0] shrink-0">
                {clips.length} clip
              </span>
            </div>

            {isFlipped && (
              <>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed line-clamp-2">
                  Xem ngữ cảnh câu thoại thực tế trong video có chứa từ &ldquo;
                  <span className="font-japanese font-semibold text-slate-700 dark:text-slate-200">
                    {card.word}
                  </span>
                  &rdquo;
                </p>

                <div className="flex items-center justify-between pt-0.5">
                  <span className="text-xs font-mono font-medium text-slate-500 dark:text-slate-400">
                    Clip {selectedClipIndex + 1}/{clips.length}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={selectedClipIndex === 0}
                      onClick={handlePrevClip}
                      title="Clip ngữ cảnh trước"
                      className="p-1 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={selectedClipIndex === clips.length - 1}
                      onClick={handleNextClip}
                      title="Clip ngữ cảnh tiếp theo"
                      className="p-1 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>

          {!isFlipped ? (
            <div className="flex-1 min-h-0 flex flex-col items-center justify-center text-center p-4 space-y-3 bg-slate-50/70 dark:bg-slate-800/30 rounded-xl mt-3 border border-dashed border-slate-200 dark:border-slate-700">
              <div className="w-10 h-10 rounded-full bg-slate-200/70 dark:bg-slate-800 text-slate-500 dark:text-slate-400 flex items-center justify-center">
                <EyeOff className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  Ngữ cảnh video đang được ẩn
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  Lật thẻ để mở {clips.length} clip thực tế và phụ đề song ngữ.
                </p>
              </div>
              <button
                type="button"
                onClick={onToggleFlip}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#5B8267] hover:bg-[#4a6b54] text-white text-xs font-semibold transition-colors cursor-pointer shadow-2xs"
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>Lật thẻ ngay</span>
              </button>
            </div>
          ) : (
            <div className="flex-1 min-h-0 overflow-y-auto pt-3 pr-0.5 scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-slate-800">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3.5">
                {clips.map((clip, idx) => {
                  const isSelected = idx === selectedClipIndex;
                  return (
                    <button
                      key={clip.id || idx}
                      type="button"
                      onClick={() => handleSelectClip(idx)}
                      className={`relative group w-full rounded-2xl p-3.5 sm:p-4 text-left transition-all duration-200 flex flex-col justify-between cursor-pointer ${
                        isSelected
                          ? "border-2 border-[#5B8267] bg-[#5B8267]/5 dark:bg-[#5B8267]/10 shadow-xs"
                          : "border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-white dark:hover:bg-slate-800"
                      }`}
                    >
                      <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-slate-950 mb-3 border border-slate-200/70 dark:border-slate-800 flex items-center justify-center">
                        {clip.videoThumbnail ? (
                          <img
                            src={clip.videoThumbnail}
                            alt={clip.videoTitle}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              (e.target as HTMLElement).style.display = "none";
                            }}
                          />
                        ) : null}

                        <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md text-[11px] font-mono font-semibold bg-black/80 text-white backdrop-blur-xs">
                          {clip.timestamp}
                        </span>
                      </div>

                      <div className="space-y-1.5 min-w-0 w-full">
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                            Cảnh {idx + 1}
                          </span>
                          {clip.characterSpeaker && (
                            <span className="text-[11px] font-medium text-[#5B8267] dark:text-[#a3c4ad] truncate max-w-[140px]">
                              {clip.characterSpeaker}
                            </span>
                          )}
                        </div>

                        <h4 className="font-japanese text-sm sm:text-[15px] font-bold text-slate-900 dark:text-slate-100 leading-snug line-clamp-2 group-hover:text-[#5B8267] dark:group-hover:text-[#a3c4ad] transition-colors">
                          {clip.seriesTitle || clip.videoTitle.split("·")[0]?.trim()}
                        </h4>

                        <div className="flex items-center justify-between gap-2 pt-1">
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate font-mono">
                            {clip.clipInterval}
                          </p>

                          {isSelected && (
                            <div className="px-2.5 py-1 rounded-lg bg-[#5B8267] text-white text-[11px] font-bold inline-flex items-center gap-1.5 shadow-xs shrink-0">
                              <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                              <span>Đang chọn</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </aside>
      )}
    </div>
  );
};
