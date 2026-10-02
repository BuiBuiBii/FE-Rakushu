export type VideoProcessingStatus = "completed" | "processing" | "canceled";

export interface ImportedVideo {
  id: string;
  title: string;
  japaneseTitle?: string;
  sourceUrl?: string;
  sourceType: "url" | "upload";
  fileName?: string;
  thumbnail: string;
  duration?: string;
  category: string;
  description?: string;
  status: VideoProcessingStatus;
  processingProgress?: number; // 0 - 100
  processingStage?: string; // e.g., "Whisper AI nhận diện phụ đề", "Tạo Furigana GiNZA"
  importedAt: string;
  fileSize?: string;
  vocabularyCount?: number;
  grammarPointsCount?: number;
  cancelReason?: string;
}

export interface VideoManagementFilter {
  status: "all" | VideoProcessingStatus;
  category: string;
  searchQuery: string;
}

export interface VideoManagementStatsData {
  total: number;
  completed: number;
  processing: number;
  canceled: number;
  uploadingPercentage: number;
  totalHoursAnalyzed: string;
}
