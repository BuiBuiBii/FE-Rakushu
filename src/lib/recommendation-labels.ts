export interface DifficultyLabelMeta {
  label: string;
  shortLabel: string;
  badgeClass: string;
  pillClass: string;
}

export function getDifficultyMeta(
  difficultyLabel?: string | null
): DifficultyLabelMeta {
  switch (difficultyLabel) {
    case "Ideal":
      return {
        label: "Phù hợp để nâng cao năng lực",
        shortLabel: "Nâng cao năng lực",
        badgeClass:
          "bg-emerald-500/90 text-white border-emerald-400/50",
        pillClass:
          "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60",
      };
    case "Review":
      return {
        label: "Phù hợp để ôn tập",
        shortLabel: "Ôn tập",
        badgeClass:
          "bg-sky-500/90 text-white border-sky-400/50",
        pillClass:
          "bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800/60",
      };
    case "Challenging":
    default:
      return {
        label: "Thử thách mở rộng vốn từ",
        shortLabel: "Thử thách",
        badgeClass:
          "bg-amber-500/90 text-white border-amber-400/50",
        pillClass:
          "bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800/60",
      };
  }
}

export function formatKnownRatioLabel(ratio: number): string {
  return `Độ quen thuộc ước tính ${Math.round(ratio * 100)}%`;
}

export function formatNewWordsLabel(count: number): string {
  return `${Math.max(0, count)} từ có thể chưa quen`;
}

export function getVideoLibraryRecommendationTitle(strategy?: string | null): string {
  switch (strategy) {
    case "discovery":
      return "Khám phá video dành cho bạn";
    case "ability":
      return "Gợi ý video theo năng lực hiện tại";
    case "interest":
    case "hybrid":
    default:
      return "Video đề xuất dựa trên sở thích của bạn";
  }
}

export function getWatchRecommendationHeading(strategy?: string | null): {
  title: string;
  subtitle: string;
} {
  switch (strategy) {
    case "ability":
      return {
        title: "Gợi ý video theo năng lực hiện tại",
        subtitle: "Đề xuất theo công thức Krashen i+1 dựa trên vốn từ đã biết của bạn",
      };
    case "hybrid":
      return {
        title: "Video đề xuất theo sở thích và năng lực",
        subtitle: "Kết hợp sở thích cá nhân và mức độ vừa sức Krashen i+1",
      };
    case "interest":
      return {
        title: "Video đề xuất dựa trên sở thích của bạn",
        subtitle: "Gợi ý theo thứ tự ưu tiên các thể loại bạn quan tâm",
      };
    case "discovery":
      return {
        title: "Khám phá video dành cho bạn",
        subtitle: "Video tuyển chọn đa dạng giúp bạn khám phá nội dung học tập",
      };
    default:
      return {
        title: "Video đề xuất tiếp theo",
        subtitle: "Gợi ý các bài học phù hợp để tiếp tục hành trình nghe hiểu",
      };
  }
}

export function buildDiverseFallbackVideos<
  T extends { id: string; categoryId?: string; tag?: string; seriesId?: string }
>(videos: T[], excludeVideoId?: string, limit = 12): T[] {
  const seenIds = new Set<string>();
  const filtered: T[] = [];
  for (const video of videos) {
    if (!video?.id || video.id === excludeVideoId || seenIds.has(video.id)) {
      continue;
    }
    seenIds.add(video.id);
    filtered.push(video);
  }

  if (filtered.length <= 1 || limit <= 0) {
    return filtered.slice(0, Math.max(0, limit));
  }

  const result: T[] = [];
  const pickedIds = new Set<string>();
  const pickedSeries = new Set<string>();
  const categoryOrder: string[] = [];
  const byCategory = new Map<string, T[]>();

  for (const v of filtered) {
    const catKey = v.categoryId || v.tag || "uncategorized";
    if (!byCategory.has(catKey)) {
      byCategory.set(catKey, []);
      categoryOrder.push(catKey);
    }
    byCategory.get(catKey)!.push(v);
  }

  // Pass 1: Round-robin across categories preferring unique series
  let madeProgress = true;
  while (result.length < limit && madeProgress) {
    madeProgress = false;
    for (const catKey of categoryOrder) {
      if (result.length >= limit) break;
      const queue = byCategory.get(catKey)!;
      const idx = queue.findIndex((v) => {
        const seriesKey = v.seriesId || v.id;
        return !pickedIds.has(v.id) && !pickedSeries.has(seriesKey);
      });
      if (idx !== -1) {
        const [chosen] = queue.splice(idx, 1);
        result.push(chosen);
        pickedIds.add(chosen.id);
        pickedSeries.add(chosen.seriesId || chosen.id);
        madeProgress = true;
      }
    }
  }

  // Pass 2: Round-robin remaining videos if still below limit
  madeProgress = true;
  while (result.length < limit && madeProgress) {
    madeProgress = false;
    for (const catKey of categoryOrder) {
      if (result.length >= limit) break;
      const queue = byCategory.get(catKey)!;
      const next = queue.find((v) => !pickedIds.has(v.id));
      if (next) {
        result.push(next);
        pickedIds.add(next.id);
        madeProgress = true;
      }
    }
  }

  return result;
}
