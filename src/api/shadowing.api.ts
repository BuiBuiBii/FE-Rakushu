import { axiosClient } from "./axios-client";
import {
  ShadowingRoleDto,
  ShadowingMaterialDto,
  ShadowingMaterialDtoPaginatedList,
  ShadowingRoleLineDtoPaginatedList,
  GetShadowingMaterialsParams,
  GetShadowingMaterialByIdParams,
  CreateShadowingMaterialRequestDto,
  UpdateShadowingMaterialRequestDto,
  GetShadowingRoleLinesParams,
} from "@/types/shadowing";





export const shadowingApi = {
  /**
   * GET /api/videos/{videoId}/shadowing-materials
   * Learner, Curator
   * Gets materials of a video with paging, filter by status.
   * Learner sees all materials of their own video, otherwise only Ready materials; Curator sees all.
   */
  getShadowingMaterials: async (
    videoId: string,
    params?: GetShadowingMaterialsParams
  ): Promise<ShadowingMaterialDtoPaginatedList> => {
    const response = await axiosClient.get<ShadowingMaterialDtoPaginatedList>(
      `/api/videos/${videoId}/shadowing-materials`,
      { params }
    );
    return response.data;
  },

  /**
   * GET /api/videos/{videoId}/shadowing-materials/{materialId}
   * Learner, Curator
   * Gets a material by id. Learner only gets Ready materials.
   */
  getShadowingMaterialById: async (
    videoId: string,
    materialId: string,
    params?: GetShadowingMaterialByIdParams
  ): Promise<ShadowingMaterialDto> => {
    const response = await axiosClient.get<ShadowingMaterialDto>(
      `/api/videos/${videoId}/shadowing-materials/${materialId}`,
      { params }
    );
    return response.data;
  },

  /**
   * POST /api/videos/{videoId}/shadowing-materials
   * Learner, Curator
   * Creates a shadowing material for a transcript segment range with the selected transcript speakers.
   */
  createShadowingMaterial: async (
    videoId: string,
    data: CreateShadowingMaterialRequestDto
  ): Promise<string | void> => {
    const response = await axiosClient.post(
      `/api/videos/${videoId}/shadowing-materials`,
      data
    );
    return response.data;
  },

  /**
   * PUT /api/shadowing-materials/{materialId}
   * Learner, Curator
   * Updates name, segment range and transcript speakers. Range/speakers can only change while no session exists;
   * roles and lines are rebuilt and the material returns to Processing.
   */
  updateShadowingMaterial: async (
    materialId: string,
    data: UpdateShadowingMaterialRequestDto
  ): Promise<void> => {
    const response = await axiosClient.put(
      `/api/shadowing-materials/${materialId}`,
      data
    );
    return response.data;
  },

  /**
   * DELETE /api/shadowing-materials/{materialId}
   * Learner, Curator
   * Deletes a material (with its roles and lines) only when no session has been created from it.
   */
  deleteShadowingMaterial: async (
    materialId: string
  ): Promise<void> => {
    const response = await axiosClient.delete(
      `/api/shadowing-materials/${materialId}`
    );
    return response.data;
  },



  /**
   * GET /api/shadowing-materials/{materialId}/roles
   * Curator
   * Gets all roles of a material ordered by sortOrder.
   */
  getShadowingRoles: async (
    materialId: string
  ): Promise<ShadowingRoleDto[]> => {
    const response = await axiosClient.get<ShadowingRoleDto[]>(
      `/api/shadowing-materials/${materialId}/roles`
    );
    return response.data;
  },

  /**
   * GET /api/shadowing-materials/{materialId}/roles/{shadowingRoleId}/lines
   * Curator
   * Gets role lines of a material with paging, filter by speakerId or roleId. AudioUrl is a presigned read URL.
   */
  getShadowingRoleLines: async (
    materialId: string,
    shadowingRoleId: string,
    params?: GetShadowingRoleLinesParams
  ): Promise<ShadowingRoleLineDtoPaginatedList> => {
    const response = await axiosClient.get<ShadowingRoleLineDtoPaginatedList>(
      `/api/shadowing-materials/${materialId}/roles/${shadowingRoleId}/lines`,
      { params }
    );
    return response.data;
  },
};





