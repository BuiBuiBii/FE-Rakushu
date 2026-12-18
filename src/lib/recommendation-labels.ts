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
