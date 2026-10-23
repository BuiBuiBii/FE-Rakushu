import { axiosClient } from "./axios-client";
import {
  ContentKnowledgeCollectionDtoPaginatedList,
  GetContentKnowledgeCollectionsQuery,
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
};
