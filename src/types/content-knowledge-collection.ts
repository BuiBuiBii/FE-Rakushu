/**
 * Types & Schema for Content Knowledge Collection
 * OpenAPI Endpoint: GET /api/content-knowledge-collections
 * OperationId: GetContentKnowledgeCollections
 * Permissions: Learner (active only), Curator
 */

export interface ContentKnowledgeCollectionDto {
  id: string;
  contentCategoryId: string;
  contentCategoryName: string;
  knowledgeCollectionId: string;
  knowledgeCollectionCode: string;
  knowledgeCollectionName: string;
  knowledgeCollectionType: string;
  priority: number;
  isActive: boolean;
}

export interface ContentKnowledgeCollectionDtoPaginatedList {
  items: ContentKnowledgeCollectionDto[];
  pageNumber: number;
  pageSize?: number;
  totalPages: number;
  totalCount: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

export interface GetContentKnowledgeCollectionsQuery {
  pageNumber?: number;
  pageSize?: number;
  contentCategoryId?: string;
  searchTerm?: string;
  active?: string; // "true" | "false"
  type?: string;
}

/**
 * Request DTO for POST /api/content-knowledge-collections
 * Attach a knowledge collection to a content category (inactive by default).
 * Priority must continue the existing sequence.
 */
export interface CreateContentKnowledgeCollectionRequestDto {
  contentCategoryId: string;
  knowledgeCollectionId: string;
  priority: number;
}

/**
 * Request DTO for PUT /api/content-knowledge-collections/{id}
 * Update priority and active state of a content knowledge collection.
 */
export interface UpdateContentKnowledgeCollectionRequestDto {
  priority: number;
  isActive: boolean;
}

