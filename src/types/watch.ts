export interface WordToken {
  id: string;
  kanji: string;
  furigana?: string;
  romaji?: string;
  meaning?: string;
  partOfSpeech?: string;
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
