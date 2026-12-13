/**
 * Types for Learner Transcript endpoint: GET /api/videos/{videoId}/transcript/learning
 * Dành riêng cho trải nghiệm học tập của Learner (Người học)
 */

export interface LearnerLearningUnit {
  id: string;
  segmentId?: string;
  startIndex: number;
  endIndex: number;
  collection: string; // e.g. "Business Domain" | "IT Domain" | "Keigo (敬語)" | "General Vocabulary" | "Grammar Collection"
  type: string; // e.g. "Terminology" | "Word" | "Collocation" | "Grammar" | "ProperNoun"
  expression: string; // e.g. "初回訪問", "挨拶", "PM", "と申します", "よろしくお願いいたします"
  meaning: string; // e.g. "Chuyến thăm lần đầu", "Rất mong nhận được sự giúp đỡ (khiêm nhường)"
  reading?: string;
  jlptLevel?: string;
  japaneseMeaning?: string;
  description?: string;
  confidence?: number;
  detectionMethod?: string;
  meaningId?: string;
  transcriptSegmentId?: string;
  isKnowledgeUnitActive?: boolean;
}

export interface LearnerSpeaker {
  speakerLabel: string;
  id: string | null;
  name: string | null;
  japaneseName: string | null;
  themeColor: string | null;
  avatarKey: string | null;
  avatarUrl?: string | null;
  description: string | null;
}

export interface LearnerSubtitle {
  id: string;
  sequence: number;
  languageCode: string; // "VN"
  text: string;
}

export interface TranscriptSegmentBasicDto {
  id: string;
  sequence: number;
  startTime: string; // TimeSpan format: "00:00:01.1490000"
  endTime: string; // TimeSpan format: "00:00:01.7500000"
  speaker?: LearnerSpeaker | null;
  transcriptSpeaker?: LearnerSpeaker | null;
  text: string;
  subtitle?: LearnerSubtitle | null;
  learningUnits?: LearnerLearningUnit[];
}

export type LearnerTranscriptLine = TranscriptSegmentBasicDto;

export interface TranscriptSegmentBasicDtoPaginatedList {
  items: TranscriptSegmentBasicDto[];
  pageNumber: number;
  pageSize?: number;
  totalPages: number;
  totalCount: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

export type LearnerTranscriptResponse = TranscriptSegmentBasicDtoPaginatedList;

/**
 * Cấu trúc trả về trực tiếp từ endpoint:
 * GET /api/videos/{videoId}/transcript/learning
 * (Tập hợp các đơn vị học tập gắn với các dòng transcript của video)
 */
export interface LearnerKnowledgeCollection {
  id: string;
  scope?: string;
  type?: string;
  name: string;
  description?: string;
}

import { ProficiencyLevelResponse } from "./proficiency-level";

export interface LearnerKnowledgeUnitDetail {
  id: string;
  knowledgeType?: string;
  sourceType?: string;
  proficiencyLevel?: string | ProficiencyLevelResponse | null;
  expression: string;
  reading?: string;
  audioKey?: string | null;
  isActive?: boolean;
  knowledgeCollection?: LearnerKnowledgeCollection;
}

export interface LearnerKnowledgeMeaningDetail {
  id: string;
  sortOrder?: number;
  meaning: string;
  japaneseMeaning?: string;
  description?: string;
  alternativeMeaningCount?: number;
  alternativeMeanings?: any[];
}

export interface LearnerTranscriptLearningItem {
  id: string;
  transcriptLineId: string;
  lineSequence: number;
  startIndex: number;
  endIndex: number;
  detectionMethod?: string;
  confidence?: number;
  isReviewed?: boolean;
  knowledgeUnit: LearnerKnowledgeUnitDetail;
  knowledgeMeaning: LearnerKnowledgeMeaningDetail;
}

export interface LearnerTranscriptLearningResponse {
  items: LearnerTranscriptLearningItem[];
  pageNumber: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

/**
 * Text chunk sau khi tách câu dựa trên vị trí startIndex / endIndex của learningUnits
 */
export interface ParsedTextChunk {
  text: string;
  isLearningUnit: boolean;
  learningUnit?: LearnerLearningUnit;
}
