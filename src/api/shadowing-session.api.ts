import { axiosClient } from "./axios-client";
import {
  ShadowingSessionDto,
  ShadowingSessionDtoPaginatedList,
  GetAllShadowingSessionsParams,
  GetMyShadowingSessionsParams,
  GetShadowingSessionMaterialParams,
  SessionProgressDto,
  GetShadowingSessionProgressParams,
  ShadowingSessionRequestDto,
  CreateShadowingSessionRequestDto,
} from "@/types/shadowing-session";




import { ShadowingMaterialDto } from "@/types/shadowing";



export const shadowingSessionApi = {
  /**
   * POST /api/shadowing-sessions
   * Learner
   * Creates a Scheduled session from a Ready material created by the current learner. The host is added as a member automatically.
   */
  createShadowingSession: async (
    data: CreateShadowingSessionRequestDto
  ): Promise<any> => {
    const response = await axiosClient.post(
      `/api/shadowing-sessions`,
      data
    );
    return response.data;
  },

  /**
   * GET /api/shadowing-sessions
   * Learner & Curator
   * Gets sessions with members, material, video and host.
   * Curator sees all sessions (optional visibility filter); learner only gets Public sessions and cannot request Private.
   */
  getAllShadowingSessions: async (
    params?: GetAllShadowingSessionsParams
  ): Promise<ShadowingSessionDtoPaginatedList> => {
    const response = await axiosClient.get<ShadowingSessionDtoPaginatedList>(
      `/api/shadowing-sessions`,
      { params }
    );
    return response.data;
  },

  /**
   * GET /api/shadowing-sessions/{sessionId}
   * Learner / Curator
   * Gets a session detail. Learners need to be a member or the session must be public.
   */
  getShadowingSessionById: async (
    sessionId: string
  ): Promise<ShadowingSessionDto> => {
    const response = await axiosClient.get<ShadowingSessionDto>(
      `/api/shadowing-sessions/${sessionId}`
    );
    return response.data;
  },

  /**
   * GET /api/shadowing-sessions/{sessionId}/material
   * Learner
   * Gets the material of a session with paged role lines. Only members of the session can access it.
   */
  getShadowingSessionMaterial: async (
    sessionId: string,
    params?: GetShadowingSessionMaterialParams
  ): Promise<ShadowingMaterialDto> => {
    const response = await axiosClient.get<ShadowingMaterialDto>(
      `/api/shadowing-sessions/${sessionId}/material`,
      { params }
    );
    return response.data;
  },

  /**
   * GET /api/shadowing-sessions/me
   * Learner
   * Gets sessions the current learner participates in, including material, video, host and members.
   */
  getMyShadowingSessions: async (
    params?: GetMyShadowingSessionsParams
  ): Promise<ShadowingSessionDtoPaginatedList> => {
    const response = await axiosClient.get<ShadowingSessionDtoPaginatedList>(
      `/api/shadowing-sessions/me`,
      { params }
    );
    return response.data;
  },

  /**
   * GET /api/shadowing-sessions/{sessionId}/progress
   * Learner (member)
   * Gets, with paging, every role line of the session in order with its state, owner member/attempt status and audio url.
   */
  getShadowingSessionProgress: async (
    sessionId: string,
    params?: GetShadowingSessionProgressParams
  ): Promise<SessionProgressDto> => {
    const response = await axiosClient.get<SessionProgressDto>(
      `/api/shadowing-sessions/${sessionId}/progress`,
      { params }
    );
    return response.data;
  },

  /**
   * PUT /api/shadowing-sessions/{sessionId}
   * Learner (host)
   * Updates title, visibility and scheduledStartAt while the session is Scheduled.
   */
  updateShadowingSession: async (
    sessionId: string,
    data: ShadowingSessionRequestDto
  ): Promise<void> => {
    const response = await axiosClient.put(
      `/api/shadowing-sessions/${sessionId}`,
      data
    );
    return response.data;
  },

  /**
   * DELETE /api/shadowing-sessions/{sessionId}
   * Learner (host)
   * Deletes a Scheduled session that has no member other than the host.
   */
  deleteShadowingSession: async (
    sessionId: string
  ): Promise<void> => {
    const response = await axiosClient.delete(
      `/api/shadowing-sessions/${sessionId}`
    );
    return response.data;
  },

  /**
   * PATCH /api/shadowing-sessions/{sessionId}/cancel
   * Learner (host)
   * Cancels a Scheduled session and revokes its pending invitations.
   */
  cancelShadowingSession: async (
    sessionId: string
  ): Promise<void> => {
    const response = await axiosClient.patch(
      `/api/shadowing-sessions/${sessionId}/cancel`
    );
    return response.data;
  },

  /**
   * PATCH /api/shadowing-sessions/{sessionId}/start
   * Learner (host)
   * Starts the session when members match the material's roles and all have chosen a role.
   * Creates an InProgress attempt for every member.
   */
  startShadowingSession: async (
    sessionId: string
  ): Promise<void> => {
    const response = await axiosClient.patch(
      `/api/shadowing-sessions/${sessionId}/start`
    );
    return response.data;
  },
};









