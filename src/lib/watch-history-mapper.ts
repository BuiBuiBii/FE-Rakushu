import {
  HistoryLearningUnit,
  WatchedVideoHistoryItem,
} from "@/services/watch-history-service";
import type { WatchedVideoHistoryItemDto } from "@/types/video-tracking";

const DEFAULT_THUMBNAIL =
  "https://images.unsplash.com/photo-1542051841857-5f90071e7989?w=640&auto=format&fit=crop&q=80";

const VALID_JLPT_LEVELS = ["N5", "N4", "N3", "N2", "N1"] as const;

export function formatRelativeWatchedTime(isoDate: string): string {
  try {
    const dt = new Date(isoDate);
    if (Number.isNaN(dt.getTime())) return "Gần đây";
    const diffMinutes = Math.max(1, Math.floor((Date.now() - dt.getTime()) / 60000));
    if (diffMinutes < 60) return `${diffMinutes} phút trước`;
    const diffHours = Math.floor(diffMinutes / 60);
    if (diffHours < 24) return `${diffHours} giờ trước`;
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays} ngày trước`;
  } catch {
    return "Gần đây";
  }
}

export function formatTotalWatchDuration(totalSeconds: number): string {
  if (!totalSeconds || Number.isNaN(totalSeconds) || totalSeconds <= 0) {
    return "0 phút";
  }
  const totalMinutes = Math.max(1, Math.round(totalSeconds / 60));
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hours > 0) {
    return mins > 0 ? `${hours} giờ ${mins} phút` : `${hours} giờ`;
  }
  return `${mins} phút`;
}

export function mapDtoToHistoryItem(
  dto: WatchedVideoHistoryItemDto
): WatchedVideoHistoryItem {
  return {
    videoId: dto.videoId,
    slug: dto.slug ?? undefined,
    title: dto.title,
    japaneseTitle: dto.japaneseTitle ?? undefined,
    thumbnail: dto.thumbnail || DEFAULT_THUMBNAIL,
    duration: dto.duration,
    durationFormatted: dto.durationFormatted,
    seriesId: dto.seriesId ?? undefined,
    seriesTitle: dto.seriesTitle ?? undefined,
    categoryName: dto.categoryName ?? undefined,
    lastWatchedAt: dto.lastWatchedAt,
    lastWatchedAtFormatted: formatRelativeWatchedTime(dto.lastWatchedAt),
    lastPosition: dto.lastPosition,
    watchedIntervals: (dto.watchedIntervals || []).map((pair) => ({
      start: Number(pair[0] ?? 0),
      end: Number(pair[1] ?? 0),
    })),
    effectiveWatchDuration: dto.effectiveWatchDuration,
    watchCoveragePercent: dto.watchCoveragePercent,
    totalLearningUnitsCount: dto.totalLearningUnitsCount,
    encounteredUnitsCount: dto.encounteredUnitsCount,
    absorptionRatePercent: dto.absorptionRatePercent,
    learningUnits: (dto.learningUnits || []).map((u): HistoryLearningUnit => {
      const normalizedJlpt = VALID_JLPT_LEVELS.includes(
        u.jlptLevel as (typeof VALID_JLPT_LEVELS)[number]
      )
        ? (u.jlptLevel as "N5" | "N4" | "N3" | "N2" | "N1")
        : "N4";
      return {
        id: u.id,
        knowledgeMeaningId: u.knowledgeMeaningId,
        savedItemId: u.savedItemId ?? undefined,
        expression: u.expression,
        reading: u.reading ?? undefined,
        meaningVi: u.meaningVi,
        jlptLevel: normalizedJlpt,
        pos: u.pos ?? undefined,
        startTime: u.startTime,
        endTime: u.endTime,
        cueText: u.cueText,
        isEncountered: u.isEncountered,
        encounterCount: u.encounterCount,
        rawPlaybackCount: u.rawPlaybackCount,
        isSavedToFlashcard: u.isSavedToFlashcard,
      };
    }),
  };
}
