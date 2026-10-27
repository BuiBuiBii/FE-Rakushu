/**
 * Types & Schema for Knowledge Unit
 * OpenAPI Endpoints: /api/knowledge-units
 */

import { ProficiencyLevelDto } from "./proficiency-level";

export type KnowledgeUnitSourceType = "Defined" | "OovDetected";

export type KnowledgeUnitType =
  | "Word"
  | "Collocation"
  | "Grammar"
  | "Terminology"
  | "ProperNoun";

export interface KnowledgeUnitDto {
  id: string; // uuid
  knowledgeCollectionId: string; // uuid
  proficiencyLevelId: string; // uuid
  proficiencyLevel?: ProficiencyLevelDto | null;
  knowledgeType: KnowledgeUnitType;
  expression: string | null;
  reading: string | null;
  audioKey: string | null;
  sourceType: KnowledgeUnitSourceType;
  isActive: boolean;
  createdAt: string; // date-time
  updatedAt: string; // date-time
}

export interface KnowledgeUnitDtoPaginatedList {
  items: KnowledgeUnitDto[] | null;
  pageNumber: number;
  totalPages: number;
  totalCount: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

export interface GetKnowledgeUnitsQuery {
  knowledgeCollectionId?: string; // uuid filter
  pageNumber?: number;
  pageSize?: number;
  searchTerm?: string;
  active?: string; // "true" | "false"
  type?: KnowledgeUnitType | string;
}

/**
 * Request DTO for POST /api/knowledge-units
 * OperationId: CreateKnowledgeUnit
 * Curator
 */
export interface CreateKnowledgeUnitRequestDto {
  knowledgeCollectionId: string; // uuid
  proficiencyLevelId: string; // uuid
  knowledgeType: KnowledgeUnitType;
  expression?: string | null;
  reading?: string | null;
  isActive: boolean;
  audioKey?: string | null;
}

/**
 * Request DTO for PUT /api/knowledge-units/{id}
 * OperationId: UpdateKnowledgeUnit
 * Curator
 */
export interface UpdateKnowledgeUnitRequestDto {
  knowledgeCollectionId: string; // uuid
  proficiencyLevelId: string; // uuid
  knowledgeType: KnowledgeUnitType;
  expression?: string | null;
  reading?: string | null;
  isActive: boolean;
  audioKey?: string | null;
}


