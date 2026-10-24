import { axiosClient } from "./axios-client";
import {
  KnowledgeCollectionDtoPaginatedList,
  GetKnowledgeCollectionsQuery,
  CreateKnowledgeCollectionRequestDto,
  UpdateKnowledgeCollectionRequestDto,
} from "@/types/knowledge-collection";

export const knowledgeCollectionApi = {
  /**
   * GET /api/knowledge-collections
   * Retrieves knowledge collections.
   * Filters: searchTerm, active (true/false), type (Word, Collocation, Grammar, Terminology, ProperNoun, Mixed), scope (General, Domain, Franchise, Custom).
   * Learners only receive active records. Curator can view all.
   */
  getKnowledgeCollections: async (
    query?: GetKnowledgeCollectionsQuery
  ): Promise<KnowledgeCollectionDtoPaginatedList> => {
    const params: Record<string, string | number> = {};
    if (query?.pageNumber !== undefined) params.pageNumber = query.pageNumber;
    if (query?.pageSize !== undefined) params.pageSize = query.pageSize;
    if (query?.searchTerm) params.searchTerm = query.searchTerm;
    if (query?.active !== undefined && query?.active !== "") params.active = query.active;
    if (query?.type && query.type !== "all") params.type = query.type;
    if (query?.scope && query.scope !== "all") params.scope = query.scope;

    const response = await axiosClient.get<KnowledgeCollectionDtoPaginatedList>(
      "/api/knowledge-collections",
      { params }
    );
    return response.data;
  },

  /**
   * POST /api/knowledge-collections
   * Create a knowledge collection (Curator).
   */
  createKnowledgeCollection: async (
    data: CreateKnowledgeCollectionRequestDto
  ): Promise<any> => {
    const response = await axiosClient.post(
      "/api/knowledge-collections",
      data
    );
    return response.data;
  },

  /**
   * PUT /api/knowledge-collections/{id}
   * Update a knowledge collection (Curator).
   */
  updateKnowledgeCollection: async (
    id: string,
    data: UpdateKnowledgeCollectionRequestDto
  ): Promise<any> => {
    const response = await axiosClient.put(
      `/api/knowledge-collections/${id}`,
      data
    );
    return response.data;
  },

  /**
   * DELETE /api/knowledge-collections/{id}
   * Delete a knowledge collection (Curator).
   */
  deleteKnowledgeCollection: async (id: string): Promise<any> => {
    const response = await axiosClient.delete(
      `/api/knowledge-collections/${id}`
    );
    return response.data;
  },
};
