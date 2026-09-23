export interface WordToken {
  id: string;
  kanji: string;
  furigana?: string;
  romaji?: string;
  meaning?: string;
  partOfSpeech?: string;
  sinoVietnamese?: string; // Âm Hán Việt (e.g. KINH ĐÔ, TRUYỀN THỐNG)
  jlpt?: string; // Cấp độ JLPT (e.g. N5, N4)
}

export interface SubtitleItem {
  id: string;
  timestamp: string;
  timeInSeconds: number;
  durationInSeconds?: number;
  tokens: WordToken[];
  japanese: string;
  vietnamese: string;
}

export interface VideoDetail {
  id: string;
  title: string;
  duration: string;
  durationInSeconds: number;
  currentTimeInSeconds: number;
  thumbnail: string;
  subtitles: SubtitleItem[];
}

export type WatchTabType = "notes" | "ai" | "transcript";
