import { axiosClient } from "./axios-client";
import {
  GetVideoLearningUnitsParams,
  LearningUnitSummaryDtoPaginatedList,
  LearningUnitDto,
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
};
