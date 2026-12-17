import type { WatchedVideoHistoryItemDto } from "@/types/video-tracking";

// A saved meaning may occur in several videos, or in multiple lines of one video.
// Count it once per watched video, only in lines the learner actually reached.
export function summarizeWatchedVocabulary(
  history: WatchedVideoHistoryItemDto[],
  savedIds?: ReadonlySet<string>
) {
  const videos = history.map(({ videoId, title, learningUnits }) => {
    const seen = new Set<string>();
    const sampleWords = [];
    for (const unit of learningUnits) {
      const id = unit.knowledgeMeaningId;
      if (!unit.isEncountered || !id || seen.has(id)) continue;
      if (!(savedIds ? savedIds.has(id) : unit.isSavedToFlashcard)) continue;
      seen.add(id);
      if (sampleWords.length < 3) {
        sampleWords.push({
          expression: unit.expression,
          reading: unit.reading ?? "",
          meaning: unit.meaningVi,
        });
      }
    }
    return { id: videoId, title, savedWordsCount: seen.size, sampleWords };
  });
  const count = videos.reduce((sum, video) => sum + video.savedWordsCount, 0);
  return {
    avgWordsPerVideo: videos.length ? Math.round(count * 10 / videos.length) / 10 : null,
    topVideos: videos
      .filter((video) => video.savedWordsCount > 0)
      .sort((a, b) => b.savedWordsCount - a.savedWordsCount || a.title.localeCompare(b.title, "vi"))
      .slice(0, 4),
  };
}

export type WatchedVocabulary = ReturnType<typeof summarizeWatchedVocabulary>;
