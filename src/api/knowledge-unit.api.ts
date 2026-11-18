import { axiosClient } from "./axios-client";
import {
  KnowledgeUnitDto,
  KnowledgeUnitDtoPaginatedList,
  GetKnowledgeUnitsQuery,
  CreateKnowledgeUnitRequestDto,
  UpdateKnowledgeUnitRequestDto,
} from "@/types/knowledge-unit";

export const knowledgeUnitApi = {
  /**
   * GET /api/knowledge-units
   * Retrieves knowledge units.
   * Filters: knowledgeCollectionId, searchTerm, active (true/false), type (Word, Collocation, Grammar, Terminology, ProperNoun).
   * Learners only receive active records. Curator can view all.
   */
  getKnowledgeUnits: async (
    query?: GetKnowledgeUnitsQuery
  ): Promise<KnowledgeUnitDtoPaginatedList> => {
    const params: Record<string, string | number> = {};
    if (query?.knowledgeCollectionId) params.knowledgeCollectionId = query.knowledgeCollectionId;
    if (query?.pageNumber !== undefined) params.pageNumber = query.pageNumber;
    if (query?.pageSize !== undefined) params.pageSize = query.pageSize;
    if (query?.searchTerm) params.searchTerm = query.searchTerm;
    if (query?.active !== undefined && query?.active !== "") params.active = query.active;
    if (query?.type && query.type !== "all") params.type = query.type;

    const response = await axiosClient.get<KnowledgeUnitDtoPaginatedList>(
      "/api/knowledge-units",
      { params }
    );
    return response.data;
  },

  /**
   * GET /api/knowledge-units/{id}
   * Retrieves a specific knowledge unit by its ID.
   */
  getKnowledgeUnitById: async (id: string): Promise<KnowledgeUnitDto> => {
    const response = await axiosClient.get<KnowledgeUnitDto>(
      `/api/knowledge-units/${id}`
    );
    return response.data;
  },

  /**
   * POST /api/knowledge-units
   * Create a knowledge unit (Curator).
   */
  createKnowledgeUnit: async (
    data: CreateKnowledgeUnitRequestDto
  ): Promise<any> => {
    const response = await axiosClient.post(
      "/api/knowledge-units",
      data
    );
    return response.data;
  },

  /**
   * PUT /api/knowledge-units/{id}
   * Update a knowledge unit (Curator).
   */
  updateKnowledgeUnit: async (
    id: string,
    data: UpdateKnowledgeUnitRequestDto
  ): Promise<any> => {
    const response = await axiosClient.put(
      `/api/knowledge-units/${id}`,
      data
    );
    return response.data;
  },

  /**
   * DELETE /api/knowledge-units/{id}
   * Delete a knowledge unit (Curator).
   */
  deleteKnowledgeUnit: async (id: string): Promise<any> => {
    const response = await axiosClient.delete(
      `/api/knowledge-units/${id}`
    );
    return response.data;
  },
};
