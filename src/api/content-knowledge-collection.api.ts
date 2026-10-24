import { axiosClient } from "./axios-client";
import {
  ContentKnowledgeCollectionDto,
  ContentKnowledgeCollectionDtoPaginatedList,
  GetContentKnowledgeCollectionsQuery,
  CreateContentKnowledgeCollectionRequestDto,
  UpdateContentKnowledgeCollectionRequestDto,
} from "@/types/content-knowledge-collection";

export const contentKnowledgeCollectionApi = {
  /**
   * GET /api/content-knowledge-collections
   * Retrieves content knowledge collections. Learners only receive active records.
   * Parameters: pageNumber, pageSize, contentCategoryId, searchTerm, active, type
   * Returns: ContentKnowledgeCollectionDtoPaginatedList
   */
  getContentKnowledgeCollections: async (
    query?: GetContentKnowledgeCollectionsQuery
  ): Promise<ContentKnowledgeCollectionDtoPaginatedList> => {
    const params: Record<string, string | number> = {};
    if (query?.pageNumber !== undefined) params.pageNumber = query.pageNumber;
    if (query?.pageSize !== undefined) params.pageSize = query.pageSize;
    if (query?.contentCategoryId) params.contentCategoryId = query.contentCategoryId;
    if (query?.searchTerm) params.searchTerm = query.searchTerm;
    if (query?.active !== undefined && query?.active !== "") params.active = query.active;
    if (query?.type && query.type !== "all") params.type = query.type;

    const response = await axiosClient.get<ContentKnowledgeCollectionDtoPaginatedList>(
      "/api/content-knowledge-collections",
      { params }
    );
    return response.data;
  },

  /**
   * GET /api/content-knowledge-collections/{id}
   * Retrieves a single content knowledge collection by ID.
   * Learners only receive active records. Curator can view any.
   * Returns: ContentKnowledgeCollectionDto
   */
  getContentKnowledgeCollectionById: async (
    id: string
  ): Promise<ContentKnowledgeCollectionDto> => {
    const response = await axiosClient.get<ContentKnowledgeCollectionDto>(
      `/api/content-knowledge-collections/${id}`
    );
    return response.data;
  },

  /**
   * POST /api/content-knowledge-collections
   * Attach a knowledge collection to a content category (inactive by default).
   * Priority must continue the existing sequence.
   */
  createContentKnowledgeCollection: async (
    data: CreateContentKnowledgeCollectionRequestDto
  ): Promise<any> => {
    const response = await axiosClient.post(
      "/api/content-knowledge-collections",
      data
    );
    return response.data;
  },

  /**
   * PUT /api/content-knowledge-collections/{id}
   * Update priority and active state of a content knowledge collection.
   */
  updateContentKnowledgeCollection: async (
    id: string,
    data: UpdateContentKnowledgeCollectionRequestDto
  ): Promise<any> => {
    const response = await axiosClient.put(
      `/api/content-knowledge-collections/${id}`,
      data
    );
    return response.data;
  },

  /**
   * DELETE /api/content-knowledge-collections/{id}
   * Detach a knowledge collection from a content category and recalculate priorities.
   */
  deleteContentKnowledgeCollection: async (id: string): Promise<any> => {
    const response = await axiosClient.delete(
      `/api/content-knowledge-collections/${id}`
    );
    return response.data;
  },
};

