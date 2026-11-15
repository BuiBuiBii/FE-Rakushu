import { axiosClient } from "./axios-client";
import {
  ShadowingSessionInvitationDtoPaginatedList,
  GetMyShadowingSessionInvitationsParams,
  CreateInvitationsRequestDto,
  UpdateInvitationRequestDto,
  RespondInvitationRequestDto,
} from "@/types/shadowing-invitation";



export const shadowingInvitationApi = {
  /**
   * POST /api/shadowing-sessions/{sessionId}/invitations
   * Learner (host)
   * Invites learners by email. ExpiredAt is 1 hour after the session's scheduledStartAt.
   * Fails if the learner already has a pending invitation for the session.
   */
  createShadowingSessionInvitations: async (
    sessionId: string,
    data: CreateInvitationsRequestDto
  ): Promise<any> => {
    const response = await axiosClient.post(
      `/api/shadowing-sessions/${sessionId}/invitations`,
      data
    );
    return response.data;
  },

  /**
   * GET /api/shadowing-session-invitations/me
   * Learner
   * Gets invitations received by the current learner.
   */
  getMyShadowingSessionInvitations: async (
    params?: GetMyShadowingSessionInvitationsParams
  ): Promise<ShadowingSessionInvitationDtoPaginatedList> => {
    const response = await axiosClient.get<ShadowingSessionInvitationDtoPaginatedList>(
      `/api/shadowing-session-invitations/me`,
      { params }
    );
    return response.data;
  },

  /**
   * PUT /api/shadowing-session-invitations/{invitationId}
   * Learner (host)
   * Changes the invited learner of an invitation that is still Pending.
   */
  updateShadowingSessionInvitation: async (
    invitationId: string,
    data: UpdateInvitationRequestDto
  ): Promise<void> => {
    const response = await axiosClient.put(
      `/api/shadowing-session-invitations/${invitationId}`,
      data
    );
    return response.data;
  },

  /**
   * PATCH /api/shadowing-session-invitations/{invitationId}
   * Learner (invitee)
   * Accepts or rejects a pending invitation. Accepting creates a member with JoinType = Invitation.
   */
  respondShadowingSessionInvitation: async (
    invitationId: string,
    data: RespondInvitationRequestDto
  ): Promise<void> => {
    const response = await axiosClient.patch(
      `/api/shadowing-session-invitations/${invitationId}`,
      data
    );
    return response.data;
  },

  /**
   * DELETE /api/shadowing-session-invitations/{invitationId}
   * Learner (host)
   * Deletes an invitation that is still Pending.
   */
  deleteShadowingSessionInvitation: async (
    invitationId: string
  ): Promise<void> => {
    const response = await axiosClient.delete(
      `/api/shadowing-session-invitations/${invitationId}`
    );
    return response.data;
  },
};





