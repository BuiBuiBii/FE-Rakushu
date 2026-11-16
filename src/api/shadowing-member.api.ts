import { axiosClient } from "./axios-client";
import {
  ShadowingSessionMemberDto,
  ChooseRoleRequestDto,
  SwapRolesRequestDto,
} from "@/types/shadowing-member";


export const shadowingMemberApi = {
  /**
   * POST /api/shadowing-sessions/{sessionId}/members
   * Learner
   * Joins a public Scheduled session (JoinType = PublicJoin).
   */
  joinShadowingSession: async (
    sessionId: string
  ): Promise<any> => {
    const response = await axiosClient.post(
      `/api/shadowing-sessions/${sessionId}/members`
    );
    return response.data;
  },

  /**
   * GET /api/shadowing-sessions/{sessionId}/members
   * Learner (member), Curator
   * Gets the members of a session.
   */
  getShadowingSessionMembers: async (
    sessionId: string
  ): Promise<ShadowingSessionMemberDto[]> => {
    const response = await axiosClient.get<ShadowingSessionMemberDto[]>(
      `/api/shadowing-sessions/${sessionId}/members`
    );
    return response.data;
  },

  /**
   * PUT /api/shadowing-sessions/{sessionId}/members/{memberId}/role
   * Learner (member)
   * Member chooses a role of the session's material. A role can only be chosen by one member.
   */
  chooseShadowingSessionRole: async (
    sessionId: string,
    memberId: string,
    data: ChooseRoleRequestDto
  ): Promise<void> => {
    const response = await axiosClient.put(
      `/api/shadowing-sessions/${sessionId}/members/${memberId}/role`,
      data
    );
    return response.data;
  },

  /**
   * PUT /api/shadowing-sessions/{sessionId}/members/role/swap
   * Learner (host)
   * Host swaps the roles of two members of a Scheduled session. Both members must have chosen a role.
   */
  swapShadowingSessionRoles: async (
    sessionId: string,
    data: SwapRolesRequestDto
  ): Promise<void> => {
    const response = await axiosClient.put(
      `/api/shadowing-sessions/${sessionId}/members/role/swap`,
      data
    );
    return response.data;
  },

  /**
   * DELETE /api/shadowing-sessions/{sessionId}/members/{memberId}
   * Learner (host)
   * Removes a member from a Scheduled session. The host cannot be removed.
   */
  removeShadowingSessionMember: async (
    sessionId: string,
    memberId: string
  ): Promise<void> => {
    const response = await axiosClient.delete(
      `/api/shadowing-sessions/${sessionId}/members/${memberId}`
    );
    return response.data;
  },

  /**
   * DELETE /api/shadowing-sessions/{sessionId}/members/me
   * Learner (member)
   * Allows a member to leave a Scheduled session. The host cannot leave their own session.
   */
  leaveShadowingSession: async (
    sessionId: string
  ): Promise<void> => {
    const response = await axiosClient.delete(
      `/api/shadowing-sessions/${sessionId}/members/me`
    );
    return response.data;
  },
};





