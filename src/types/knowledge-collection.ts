/**
 * Types & Schema for Knowledge Collection
 * OpenAPI Endpoint: GET /api/knowledge-collections
 * OperationId: GetKnowledgeCollections
 * Permissions: Learner (active only), Curator
 */

export type KnowledgeCollectionType =
  | "Word"
  | "Collocation"
  | "Grammar"
  | "Terminology"
  | "ProperNoun"
  | "Mixed";

export type KnowledgeCollectionScope =
  | "General"
  | "Domain"
  | "Franchise"
  | "Custom";

export interface KnowledgeCollectionDto {
  id: string; // uuid
  code: string | null;
  name: string | null;
  description: string | null;
  collectionType: KnowledgeCollectionType;
  scope: KnowledgeCollectionScope;
  isActive: boolean;
  createdAt: string; // date-time
  updatedAt: string; // date-time
}

export interface KnowledgeCollectionDtoPaginatedList {
  items: KnowledgeCollectionDto[] | null;
  pageNumber: number;
  totalPages: number;
  totalCount: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

export interface GetKnowledgeCollectionsQuery {
  pageNumber?: number;
  pageSize?: number;
  searchTerm?: string;
  active?: string; // "true" | "false"
  type?: KnowledgeCollectionType | string;
  scope?: KnowledgeCollectionScope | string;
}

/**
 * Request DTO for POST /api/knowledge-collections
 * OperationId: CreateKnowledgeCollection
 * Curator
 */
export interface CreateKnowledgeCollectionRequestDto {
  code?: string | null;
  name?: string | null;
  collectionType: KnowledgeCollectionType;
  scope: KnowledgeCollectionScope;
  isActive: boolean;
  description?: string | null;
}

/**
 * Request DTO for PUT /api/knowledge-collections/{id}
 * OperationId: UpdateKnowledgeCollection
 * Curator
 */
export interface UpdateKnowledgeCollectionRequestDto {
  name?: string | null;
  collectionType: KnowledgeCollectionType;
  scope: KnowledgeCollectionScope;
  isActive: boolean;
  description?: string | null;
}


