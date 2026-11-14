import { axiosClient } from "./axios-client";
import {
  KnowledgeMeaningDto,
  GetKnowledgeMeaningsQuery,
  CreateKnowledgeMeaningRequestDto,
  UpdateKnowledgeMeaningRequestDto,
  MeaningMediaContextDto,
} from "@/types/knowledge-meaning";

export const knowledgeMeaningApi = {
  /**
   * GET /api/knowledge-meanings/{meaningId}/media-contexts
   * Lấy danh sách các đoạn video bài giảng chứa nghĩa từ vựng (Curator, Admin)
   */
  getMeaningMediaContexts: async (
    meaningId: string,
    params?: { maxCount?: number }
  ): Promise<MeaningMediaContextDto[]> => {
    const response = await axiosClient.get<MeaningMediaContextDto[]>(
      `/api/knowledge-meanings/${meaningId}/media-contexts`,
      { params }
    );
    return response.data;
  },

  /**
   * GET /api/knowledge-meanings
   * Retrieves meanings of a knowledge unit, optionally filtered by searchTerm.
   * Learner (active units only), Curator.
   */
  getKnowledgeMeanings: async (
    query: GetKnowledgeMeaningsQuery
  ): Promise<KnowledgeMeaningDto[]> => {
    const params: Record<string, string> = {
      knowledgeUnitId: query.knowledgeUnitId,
    };
    if (query.searchTerm && query.searchTerm.trim() !== "") {
      params.searchTerm = query.searchTerm.trim();
    }

    const response = await axiosClient.get<KnowledgeMeaningDto[]>(
      "/api/knowledge-meanings",
      { params }
    );
    return response.data;
  },

  /**
   * POST /api/knowledge-meanings
   * Create a knowledge meaning for a knowledge unit (Curator).
   */
  createKnowledgeMeaning: async (
    data: CreateKnowledgeMeaningRequestDto
  ): Promise<any> => {
    const response = await axiosClient.post(
      "/api/knowledge-meanings",
      data
    );
    return response.data;
  },

  /**
   * PUT /api/knowledge-meanings/{id}
   * Update a knowledge meaning (Curator).
   */
  updateKnowledgeMeaning: async (
    id: string,
    data: UpdateKnowledgeMeaningRequestDto
  ): Promise<any> => {
    const response = await axiosClient.put(
      `/api/knowledge-meanings/${id}`,
      data
    );
    return response.data;
  },

  /**
   * DELETE /api/knowledge-meanings/{id}
   * Delete a knowledge meaning (Curator).
   */
  deleteKnowledgeMeaning: async (id: string): Promise<any> => {
    const response = await axiosClient.delete(
      `/api/knowledge-meanings/${id}`
    );
    return response.data;
  },
};



