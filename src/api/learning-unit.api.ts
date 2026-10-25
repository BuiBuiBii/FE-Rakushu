import { axiosClient } from "./axios-client";
import {
  GetVideoLearningUnitsParams,
  LearningUnitSummaryDtoPaginatedList,
  LearningUnitDto,
  AddLearningUnitRequest,
  UpdateLearningUnitRequest,
} from "@/types/learning-unit";

export const learningUnitApi = {
  /**
   * 1. GET /api/videos/{videoId}/learning-units (Learner, Curator)
   * Gets learning units of a video with paging. Filter: type (Word, Collocation, Grammar, Terminology, ProperNoun).
   */
  getVideoLearningUnits: async (
    videoId: string,
    params?: GetVideoLearningUnitsParams
  ): Promise<LearningUnitSummaryDtoPaginatedList> => {
    const response = await axiosClient.get<any>(
      `/api/videos/${videoId}/learning-units`,
      { params }
    );
    const data = response.data?.data || response.data;
    return data as LearningUnitSummaryDtoPaginatedList;
  },

  /**
   * 2. GET /api/videos/{videoId}/segments/{segmentId}/learning-units/{learningUnitId} (Learner, Curator)
   * Gets a learning unit with its knowledge unit, knowledge collection, the used meaning, and the total meaning count of the knowledge unit.
   */
  getLearningUnitById: async (
    videoId: string,
    segmentId: string,
    learningUnitId: string
  ): Promise<LearningUnitDto> => {
    const response = await axiosClient.get<any>(
      `/api/videos/${videoId}/segments/${segmentId}/learning-units/${learningUnitId}`
    );
    const data = response.data?.data || response.data;
    return data as LearningUnitDto;
  },

  /**
   * 3. POST /api/videos/{videoId}/transcript/segments/{segmentId}/learning-units (Curator)
   * Adds a learning unit to a segment. The knowledge meaning must exist and its knowledge unit must be active.
   */
  addSegmentLearningUnit: async (
    videoId: string,
    segmentId: string,
    data: AddLearningUnitRequest
  ): Promise<any> => {
    const response = await axiosClient.post<any>(
      `/api/videos/${videoId}/transcript/segments/${segmentId}/learning-units`,
      data
    );
    return response.data?.data || response.data;
  },

  /**
   * 4. PUT /api/videos/{videoId}/transcript/segments/{segmentId}/learning-units/{learningUnitId} (Curator)
   * Updates a learning unit of a segment (full update). The knowledge meaning must exist and its knowledge unit must be active.
   */
  updateSegmentLearningUnit: async (
    videoId: string,
    segmentId: string,
    learningUnitId: string,
    data: UpdateLearningUnitRequest
  ): Promise<any> => {
    const response = await axiosClient.put<any>(
      `/api/videos/${videoId}/transcript/segments/${segmentId}/learning-units/${learningUnitId}`,
      data
    );
    return response.data?.data || response.data;
  },

  /**
   * 5. DELETE /api/videos/{videoId}/transcript/segments/{segmentId}/learning-units/{learningUnitId} (Curator)
   * Removes a learning unit from a segment.
   */
  removeSegmentLearningUnit: async (
    videoId: string,
    segmentId: string,
    learningUnitId: string
  ): Promise<void> => {
    await axiosClient.delete(
      `/api/videos/${videoId}/transcript/segments/${segmentId}/learning-units/${learningUnitId}`
    );
  },
};
