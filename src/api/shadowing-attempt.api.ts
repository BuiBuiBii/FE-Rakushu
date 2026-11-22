import { axiosClient } from "./axios-client";
import {
  AttemptListDto,
  AttemptViewDto,
  AttemptWithAssessmentsDto,
  GetShadowingAttemptParams,
  GetShadowingAttemptAssessmentsParams,
  CreateAttemptDetailRequestDto,
  ReevaluateAssessmentRequestDto,
  ShadowingAttemptAssessmentsResponseDto,
} from "@/types/shadowing-attempt";


export const shadowingAttemptApi = {
  /**
   * GET /api/shadowing-sessions/{sessionId}/attempts
   * Learner (member, own attempts), Curator (all)
   * Lists attempts of a session with session progress and material role summary.
   */
  getShadowingAttempts: async (
    sessionId: string
  ): Promise<AttemptListDto> => {
    const response = await axiosClient.get<AttemptListDto>(
      `/api/shadowing-sessions/${sessionId}/attempts`
    );
    return response.data;
  },

  /**
   * GET /api/shadowing-sessions/{sessionId}/attempts/{attemptId}
   * Learner (owner), Curator
   * Gets an attempt with paged details (filter isSkipped) and the role lines missing because the attempt was cancelled.
   */
  getShadowingAttempt: async (
    sessionId: string,
    attemptId: string,
    params?: GetShadowingAttemptParams
  ): Promise<AttemptViewDto> => {
    const response = await axiosClient.get<AttemptViewDto>(
      `/api/shadowing-sessions/${sessionId}/attempts/${attemptId}`,
      { params }
    );
    return response.data;
  },

  /**
   * GET /api/analytics/shadowing/sessions/{sessionId}/attempts/{attemptId}
   * Chi tiết điểm đánh giá phát âm, pitch accent, word breakdown và audio replay cho Level-3 analytics.
   */
  getAttemptAnalyticsDetail: async (
    sessionId: string,
    attemptId: string
  ): Promise<ShadowingAttemptAssessmentsResponseDto> => {
    const response = await axiosClient.get<ShadowingAttemptAssessmentsResponseDto>(
      `/api/analytics/shadowing/sessions/${sessionId}/attempts/${attemptId}`
    );
    return response.data;
  },

  /**
   * GET /api/shadowing-sessions/{sessionId}/attempts/{attemptId}/assessments
   * Learner (member)
   * Gets an attempt with paged details and its AI/curator assessments.
   * Filter by memberId (default: the caller). Filter by isSkipped on attempt details.
   * Cancelled attempts are returned with an empty Assessments list.
   */
  getShadowingAttemptAssessments: async (
    sessionId: string,
    attemptId: string,
    params?: GetShadowingAttemptAssessmentsParams
  ): Promise<AttemptWithAssessmentsDto> => {
    const response = await axiosClient.get<AttemptWithAssessmentsDto>(
      `/api/shadowing-sessions/${sessionId}/attempts/${attemptId}/assessments`,
      { params }
    );
    return response.data;
  },

  /**
   * POST /api/shadowing-sessions/{sessionId}/attempts/{attemptId}/details
   * Learner (member)
   * Creates the detail of a role line, or skips it when isSkipped = true.
   * Returns: newly created detailId (uuid string)
   */
  createShadowingAttemptDetail: async (
    sessionId: string,
    attemptId: string,
    data: CreateAttemptDetailRequestDto
  ): Promise<string> => {
    const response = await axiosClient.post<string>(
      `/api/shadowing-sessions/${sessionId}/attempts/${attemptId}/details`,
      data
    );
    return response.data;
  },

  /**
   * POST /api/shadowing-sessions/{sessionId}/attempts/{attemptId}/assessments
   * Curator
   * Creates a CuratorReevaluation assessment from the updated details (scores 0-100, feedback required)
   * and the overall feedback. Details not sent are copied from the latest assessment. An attempt can have at most 2 assessments.
   * Returns: newly created assessmentId (uuid string)
   */
  reevaluateShadowingAssessment: async (
    sessionId: string,
    attemptId: string,
    data: ReevaluateAssessmentRequestDto
  ): Promise<string> => {
    const response = await axiosClient.post<string>(
      `/api/shadowing-sessions/${sessionId}/attempts/${attemptId}/assessments`,
      data
    );
    return response.data;
  },

  /**
   * PATCH /api/shadowing-sessions/{sessionId}/attempts/{attemptId}/cancel
   * Learner (member)
   * Cancels an attempt. The owner can cancel their own attempt;
   * the session host can cancel a member's attempt only when skipped details reach at least half of that member's role lines.
   */
  cancelShadowingAttempt: async (
    sessionId: string,
    attemptId: string
  ): Promise<void> => {
    const response = await axiosClient.patch(
      `/api/shadowing-sessions/${sessionId}/attempts/${attemptId}/cancel`
    );
    return response.data;
  },
};




