export type SM2Grade = "again" | "hard" | "good" | "easy";

export interface SM2Option {
  grade: SM2Grade;
  label: string;
  interval: string;
  variant: "rose" | "amber" | "emerald" | "sky";
}

export interface FlashcardItem {
  id: string;
  word: string;
  reading: string;
  meaning: string;
  exampleSentence?: string;
  exampleSentenceVi?: string;
  partOfSpeech?: string;
  videoId?: string;
  timestamp: string; // e.g. "00:06"
  nextReview: string; // e.g. "Today"
  reviewCount: number; // e.g. 2
  repetitionTimes: number;
}

export interface SrsSessionStats {
  currentIndex: number;
  totalCards: number;
  reviewedCount: number;
  againCount: number;
  goodCount: number;
  easyCount: number;
}

