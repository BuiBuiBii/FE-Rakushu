import { axiosClient } from "./axios-client";
import {
  SpeakerDto,
  SpeakerDtoPaginatedList,
  GetSpeakersQuery,
  CreateSpeakerRequestDto,
  UpdateSpeakerRequestDto,
} from "@/types/speaker";

export const speakerApi = {
  /**
   * 1. GET /api/speakers (Learner, Curator)
   * Gets speakers with paging and search filter.
   */
  getSpeakers: async (
    query?: GetSpeakersQuery
  ): Promise<SpeakerDtoPaginatedList> => {
    const params: Record<string, string | number> = {};
    if (query?.pageNumber !== undefined) params.pageNumber = query.pageNumber;
    if (query?.pageSize !== undefined) params.pageSize = query.pageSize;
    if (query?.searchTerm && query.searchTerm.trim() !== "") {
      params.searchTerm = query.searchTerm.trim();
    }

    const response = await axiosClient.get<SpeakerDtoPaginatedList>(
      "/api/speakers",
      { params }
    );
    return response.data;
  },

  /**
   * 2. GET /api/videos/{videoId}/speakers (Learner, Curator)
   * Gets all speakers associated with a specific video.
   */
  getVideoSpeakers: async (
    videoId: string
  ): Promise<SpeakerDto[]> => {
    const response = await axiosClient.get<any>(
      `/api/videos/${videoId}/speakers`
    );
    const data = response.data;
    if (Array.isArray(data)) {
      return data as SpeakerDto[];
    }
    if (data && Array.isArray(data.items)) {
      return data.items as SpeakerDto[];
    }
    if (data && data.data && Array.isArray(data.data)) {
      return data.data as SpeakerDto[];
    }
    return [];
  },

  /**
   * 3. GET /api/speakers/{speakerId} (Learner, Curator)
   * Gets single speaker by ID.
   */
  getSpeakerById: async (speakerId: string): Promise<SpeakerDto> => {
    const response = await axiosClient.get<SpeakerDto>(
      `/api/speakers/${speakerId}`
    );
    return response.data;
  },

  /**
   * 4. POST /api/speakers (Curator)
   * Creates a new speaker.
   */
  createSpeaker: async (
    data: CreateSpeakerRequestDto
  ): Promise<SpeakerDto> => {
    const response = await axiosClient.post<SpeakerDto>(
      "/api/speakers",
      data
    );
    return response.data;
  },

  /**
   * 5. PUT /api/speakers/{speakerId} (Curator)
   * Updates an existing speaker.
   */
  updateSpeaker: async (
    speakerId: string,
    data: UpdateSpeakerRequestDto
  ): Promise<SpeakerDto> => {
    const response = await axiosClient.put<SpeakerDto>(
      `/api/speakers/${speakerId}`,
      data
    );
    return response.data;
  },

  /**
   * 6. DELETE /api/speakers/{speakerId} (Curator)
   * Deletes a speaker by ID.
   */
  deleteSpeaker: async (speakerId: string): Promise<void> => {
    await axiosClient.delete(`/api/speakers/${speakerId}`);
  },
};
