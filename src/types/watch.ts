import { LearnerLearningUnit, LearnerSpeaker } from "./learner-transcript";

export interface WordToken {
  id: string;
  segmentId?: string;
  kanji: string;
  furigana?: string;
  romaji?: string;
  meaning?: string;
  partOfSpeech?: string;
  sinoVietnamese?: string; // Âm Hán Việt (e.g. KINH ĐÔ, TRUYỀN THỐNG)
  jlpt?: string; // Cấp độ JLPT (e.g. N5, N4, N3)
  collection?: string; // Bộ sưu tập e.g. IT Domain, Business Domain, Keigo
  type?: string; // e.g. Terminology, Collocation, Grammar, Word
  japaneseMeaning?: string; // Ý nghĩa tiếng Nhật gốc
  description?: string; // Mô tả ngữ cảnh chi tiết
  meaningId?: string; // ID nghĩa từ vựng (MeaningId - GUID) để đăng ký vào SRS
  transcriptSegmentId?: string; // ID phân đoạn câu thoại video (TranscriptSegmentId - GUID) bắt buộc khi lưu vào SRS
  isKnowledgeUnitActive?: boolean;
}

export interface SubtitleItem {
  id: string;
  sequence?: number;
  timestamp: string;
  timeInSeconds: number;
  durationInSeconds?: number;
  tokens: WordToken[];
  japanese: string;
  vietnamese: string;
  speaker?: LearnerSpeaker | null;
  learningUnits?: LearnerLearningUnit[];
}

export interface VideoDetail {
  id: string;
  title: string;
  duration: string;
  durationInSeconds: number;
  currentTimeInSeconds: number;
  thumbnail: string;
  category?: string;
  seriesName?: string;
  subtitles: SubtitleItem[];
}

export type WatchTabType = "notes" | "ai" | "transcript";

