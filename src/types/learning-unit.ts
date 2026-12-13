/**
 * Types & Schema for Learning Units in Video Transcript
 * OpenAPI Group: Learning Units
 */

import { ProficiencyLevelDto } from "./proficiency-level";

export type LearningUnitType =
  | "Word"
  | "Collocation"
  | "Grammar"
  | "Terminology"
  | "ProperNoun";

export interface LearningUnitKnowledgeCollectionDto {
  id: string;
  code?: string | null;
  name?: string | null;
  collectionType?: string | null;
  description?: string | null;
}

export interface LearningUnitKnowledgeUnitDto {
  id: string;
  knowledgeType?: string;
  expression: string;
  reading?: string | null;
  isActive?: boolean;
  audioKey?: string | null;
  sourceType?: string | null;
  knowledgeCollection?: LearningUnitKnowledgeCollectionDto | null;
  proficiencyLevel?: ProficiencyLevelDto | null;
}

export interface LearningUnitMeaningDto {
  id: string;
  sortOrder?: number;
  meaning: string;
  japaneseMeaning?: string | null;
  description?: string | null;
  isUsed?: boolean;
  isActive?: boolean;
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
  totalMeaningCount?: number;
  meanings?: LearningUnitMeaningDto[];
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
  meanings?: LearningUnitMeaningDto[];
}

/**
 * 3. AddLearningUnitRequest (POST /api/videos/{videoId}/transcript/segments/{segmentId}/learning-units)
 */
export interface AddLearningUnitRequest {
  knowledgeMeaningId: string; // uuid
  startTokenIndex: number; // int32
  endTokenIndex: number; // int32
}

/**
 * 4. UpdateLearningUnitRequest (PUT /api/videos/{videoId}/transcript/segments/{segmentId}/learning-units/{learningUnitId})
 */
export interface UpdateLearningUnitRequest {
  knowledgeMeaningId: string; // uuid
  startTokenIndex: number; // int32
  endTokenIndex: number; // int32
}

