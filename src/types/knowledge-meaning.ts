/**
 * Types & Schema for Knowledge Meaning
 * OpenAPI Endpoints: /api/knowledge-meanings
 */

export interface KnowledgeMeaningDto {
  id: string; // uuid
  knowledgeUnitId: string; // uuid
  sortOrder: number; // int32
  meaning: string | null;
  japaneseMeaning: string | null;
  description: string | null;
}

export interface GetKnowledgeMeaningsQuery {
  knowledgeUnitId: string; // uuid, required
  searchTerm?: string;
}

/**
 * Request DTO for POST /api/knowledge-meanings
 * Curator
 */
export interface CreateKnowledgeMeaningRequestDto {
  knowledgeUnitId: string;
  sortOrder: number;
  meaning?: string | null;
  japaneseMeaning?: string | null;
  description?: string | null;
}

/**
 * Request DTO for PUT /api/knowledge-meanings/{id}
 * Curator
 */
export interface UpdateKnowledgeMeaningRequestDto {
  sortOrder: number;
  meaning?: string | null;
  japaneseMeaning?: string | null;
  description?: string | null;
}

