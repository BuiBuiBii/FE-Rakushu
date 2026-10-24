/**
 * Types & Schema for Learning Units in Video Transcript
 * OpenAPI Group: Learning Units
 */

export type LearningUnitType =
  | "Word"
  | "Collocation"
  | "Grammar"
  | "Terminology"
  | "ProperNoun";

export interface LearningUnitKnowledgeCollectionDto {
  id: string;
  scope?: string;
  type?: string;
  name?: string;
  description?: string;
}

export interface LearningUnitKnowledgeUnitDto {
  id: string;
  knowledgeType?: string;
  sourceType?: string;
  proficiencyLevel?: string;
  expression: string;
  reading?: string;
  audioKey?: string | null;
  isActive?: boolean;
  knowledgeCollection?: LearningUnitKnowledgeCollectionDto | null;
}

export interface LearningUnitMeaningDto {
  id: string;
  sortOrder?: number;
  meaning: string;
  japaneseMeaning?: string;
  description?: string;
  alternativeMeaningCount?: number;
  alternativeMeanings?: any[];
}

export interface LearningUnitSummaryDto {
  id: string;
  transcriptSegmentId: string;
  startTokenIndex: number;
  endTokenIndex: number;
  confidence: number;
  isReviewed: boolean;
  detectionMethod?: string | null;
  knowledgeUnit?: LearningUnitKnowledgeUnitDto;
  knowledgeMeaning?: LearningUnitMeaningDto;
}

export interface LearningUnitSummaryDtoPaginatedList {
  items: LearningUnitSummaryDto[] | null;
  pageNumber: number;
  totalPages: number;
  totalCount: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

export interface GetVideoLearningUnitsParams {
  pageNumber?: number;
  pageSize?: number;
  type?: LearningUnitType | string;
}

/**
 * 2. LearningUnitDto (GET /api/videos/{videoId}/segments/{segmentId}/learning-units/{learningUnitId})
 */
export interface LearningUnitDto {
  id: string;
  transcriptSegmentId: string;
  startTokenIndex: number;
  endTokenIndex: number;
  confidence: number;
  isReviewed: boolean;
  detectionMethod?: string | null;
  knowledgeUnit?: LearningUnitKnowledgeUnitDto;
  knowledgeMeaning?: LearningUnitMeaningDto;
  totalMeaningCount?: number;
}
