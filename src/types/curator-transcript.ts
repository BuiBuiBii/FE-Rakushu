/**
 * Types & Schema for Curator Video Transcript Detail
 * Endpoint: GET /api/videos/{videoId}/transcript/detail?pageNumber=1&pageSize=20
 */

export interface JapanesePartOfSpeech {
  id: string;
  code: string; // ví dụ: "接頭辞", "名詞-数詞", "動詞-一般", "助詞-格助詞", v.v.
  name: string; // Diễn giải tiếng Việt: "Tiếp đầu ngữ (Tiền tố)", "Số từ", v.v.
  japaneseName: string; // Tên tiếng Nhật: "接頭辞", "数詞", v.v.
  description: string; // Mô tả chi tiết chức năng ngữ pháp và ví dụ
}

export interface DependencyRelationship {
  id: string;
  code: string; // ví dụ: "compound", "nummod", "root", "punct", "nsubj", "obj", v.v.
  name: string; // Diễn giải tiếng Việt: "Từ ghép phức hợp", "Vị ngữ trung tâm (Gốc câu)", v.v.
  japaneseName: string; // Tên tiếng Nhật: "複合語", "文の根（ルート）", v.v.
  description: string; // Mô tả quan hệ cú pháp
}

export interface TranscriptToken {
  id: string;
  sequence: number;
  startIndex: number;
  endIndex: number;
  surface: string; // Chữ hiển thị: "第", "1", "課", "。", v.v.
  lemma: string; // Từ gốc (dictionary form)
  reading: string; // Cách đọc Katakana: "ダイ", "イチ", "カ", v.v.
  japanesePartOfSpeech: JapanesePartOfSpeech;
  dependencyRelationship: DependencyRelationship;
  confidence?: number; // Tỉ lệ tin cậy (0 - 1) từ AWS Transcribe hoặc 1 sau khi curator duyệt
  startTime?: string | null; // Mốc bắt đầu
  endTime?: string | null; // Mốc kết thúc
}

export interface TranscriptBunsetsu {
  id: string;
  sequence: number;
  text: string; // Cụm ngữ pháp hoàn chỉnh
  startIndex: number;
  endIndex: number;
  tokens: TranscriptToken[];
}

export interface TranscriptSpeaker {
  speakerLabel: string; // "spk_0", "spk_1", v.v.
  id: string | null;
  name: string | null;
  japaneseName: string | null;
  themeColor: string | null;
  avatarKey: string | null;
  description: string | null;
}

export interface TranscriptSubtitle {
  id: string;
  sequence: number;
  languageCode: string; // "VN", "EN", v.v.
  text: string; // Bản dịch phụ đề
}

/**
 * Item chi tiết từng từ/dấu câu phát âm (AWS Transcribe item)
 * AWS Transcribe lưu confidence; từ dưới 70%/80% cần khoanh đỏ cảnh báo
 */
export interface TranscriptItem {
  id: string;
  sequence: number;
  type: "pronunciation" | "punctuation" | "Pronunciation" | "Punctuation" | string;
  surface: string;
  text?: string;
  confidence: number; // Tỉ lệ tin cậy: 0.0 -> 1.0 (ví dụ 0.68 tương ứng 68%)
  startTime: string | null; // TimeSpan .NET "00:00:01.1490000" hoặc null nếu chưa có
  endTime: string | null; // TimeSpan .NET "00:00:01.3500000" hoặc null nếu chưa có
  reading?: string;
  posCode?: string;
}

import { ProficiencyLevelResponse } from "./proficiency-level";

/**
 * Đơn vị học tập (Flashcard / Learning Unit) gắn liền với Segment
 */
export interface TranscriptLearningUnit {
  id: string;
  tokenSurface?: string;
  reading?: string;
  meaningVi?: string;
  jlptLevel?: "N5" | "N4" | "N3" | "N2" | "N1" | string | ProficiencyLevelResponse | null;
  pos?: string;
  isApproved?: boolean;
  knowledgeUnit?: {
    id: string;
    knowledgeType?: string;
    sourceType?: string;
    proficiencyLevelId?: string | null;
    proficiencyLevel?: string | ProficiencyLevelResponse | null;
    expression?: string;
    reading?: string;
    audioKey?: string | null;
    isActive?: boolean;
    knowledgeCollection?: {
      id: string;
      scope?: string;
      type?: string;
      name?: string;
      description?: string;
    };
  };
  knowledgeMeaning?: {
    id: string;
    sortOrder?: number;
    meaning?: string;
    japaneseMeaning?: string;
    description?: string;
    alternativeMeaningCount?: number;
    alternativeMeanings?: any[];
  };
  startIndex?: number;
  endIndex?: number;
  startTokenIndex?: number;
  endTokenIndex?: number;
  detectionMethod?: string;
  confidence?: number;
  isReviewed?: boolean;
  collection?: string;
  type?: string;
  expression?: string;
  meaning?: string;
}

/**
 * Kết quả kiểm tra tính hợp lệ của timestamp sau khi phân rã token
 */
export interface TimestampValidationResult {
  isValid: boolean;
  hasMissingTimestamps: boolean;
  missingItemCount: number;
  errors: string[];
  warnings: string[];
  details: {
    itemId: string;
    surface: string;
    issue: string;
  }[];
}

export interface TranscriptLineDetail {
  id: string;
  sequence: number;
  startTime: string; // Định dạng TimeSpan: "00:00:01.1490000"
  endTime: string; // Định dạng TimeSpan: "00:00:01.7500000"
  text: string; // Chuỗi tiếng Nhật gốc
  transcriptSpeaker: TranscriptSpeaker;
  subtitle: TranscriptSubtitle | null;
  learningUnits: TranscriptLearningUnit[];
  transcriptItems: TranscriptItem[];
  bunsetsus: TranscriptBunsetsu[];
}

export interface TranscriptDetailResponse {
  items: TranscriptLineDetail[];
  pageNumber?: number;
  pageSize?: number;
  totalCount?: number;
  totalPages?: number;
  hasNextPage?: boolean;
  hasPreviousPage?: boolean;
}

export type TranscriptSegmentDetailDto = TranscriptLineDetail;

/**
 * DTO for creating transcript item (AWS Transcribe item)
 */
export interface CreateTranscriptItemDto {
  text: string;
  type: "Pronunciation" | "Punctuation" | string;
  startTime: string;
  endTime: string;
  confidence: number;
  sequence: number;
}

/**
 * DTO for subtitle translation when creating a segment
 */
export interface CreateTranscriptSubtitleDto {
  text: string;
  languageCode: string;
}

/**
 * Request body for endpoint: POST /api/videos/{videoId}/transcript/segments
 * Creates a new transcript segment with speaker, subtitle and transcript items.
 * Automatically reorders sequences if needed.
 */
export interface CreateTranscriptSegmentRequest {
  speakerId: string;
  text: string;
  startTime: string;
  endTime: string;
  subtitle?: CreateTranscriptSubtitleDto | null;
  items?: CreateTranscriptItemDto[];
  sequence?: number;
}

/**
 * Request body for endpoint: PUT /api/videos/{videoId}/transcript/segments/{segmentId}
 * Updates an existing transcript segment. Automatically reorders sequences if segment position changes.
 */
export interface UpdateSegmentRequest {
  speakerId?: string | null;
  text?: string | null;
  startTime?: string | null;
  endTime?: string | null;
  subtitle?: CreateTranscriptSubtitleDto | null;
  items?: CreateTranscriptItemDto[] | null;
  sequence?: number | null;
}

/**
 * Paginated list of TranscriptSegmentDetailDto
 */
export interface TranscriptSegmentDetailDtoPaginatedList {
  items: TranscriptSegmentDetailDto[] | null;
  pageNumber: number;
  totalPages: number;
  totalCount: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}


