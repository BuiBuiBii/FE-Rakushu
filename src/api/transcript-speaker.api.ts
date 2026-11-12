import { axiosClient } from "./axios-client";
import {
  TranscriptSpeakerDto,
  CreateTranscriptSpeakerRequest,
  UpdateTranscriptSpeakerRequest,
} from "@/types/transcript-speaker";

export const transcriptSpeakerApi = {
  /**
   * 1. GET /api/videos/{videoId}/transcript/speakers (Curator)
   * Retrieves the speakers of a transcript, including speaker information.
   */
  getTranscriptSpeakers: async (
    videoId: string
  ): Promise<TranscriptSpeakerDto[]> => {
    const response = await axiosClient.get<TranscriptSpeakerDto[]>(
      `/api/videos/${videoId}/transcript/speakers`
    );
    return response.data;
  },

  /**
   * 2. GET /api/videos/{videoId}/transcript/speakers/{transcriptSpeakerId} (Curator)
   * Retrieves a transcript speaker, including speaker information.
   */
  getTranscriptSpeakerById: async (
    videoId: string,
    transcriptSpeakerId: string
  ): Promise<TranscriptSpeakerDto> => {
    const response = await axiosClient.get<TranscriptSpeakerDto>(
      `/api/videos/${videoId}/transcript/speakers/${transcriptSpeakerId}`
    );
    return response.data;
  },

  /**
   * 3. POST /api/videos/{videoId}/transcript/speakers (Curator)
   * Adds a speaker to the transcript of a video. A speaker can only be added once per transcript.
   * Returns: newly created transcriptSpeakerId (uuid string)
   */
  createTranscriptSpeaker: async (
    videoId: string,
    data: CreateTranscriptSpeakerRequest
  ): Promise<string> => {
    const response = await axiosClient.post<string>(
      `/api/videos/${videoId}/transcript/speakers`,
      data
    );
    return response.data;
  },

  /**
   * 4. PUT /api/videos/{videoId}/transcript/speakers/{transcriptSpeakerId} (Curator)
   * Updates the label and speaker of a transcript speaker.
   */
  updateTranscriptSpeaker: async (
    videoId: string,
    transcriptSpeakerId: string,
    data: UpdateTranscriptSpeakerRequest
  ): Promise<void> => {
    await axiosClient.put(
      `/api/videos/${videoId}/transcript/speakers/${transcriptSpeakerId}`,
      data
    );
  },

  /**
   * 5. DELETE /api/videos/{videoId}/transcript/speakers/{transcriptSpeakerId} (Curator)
   * Deletes a transcript speaker. Segments using it will have their speaker cleared.
   */
  deleteTranscriptSpeaker: async (
    videoId: string,
    transcriptSpeakerId: string
  ): Promise<void> => {
    await axiosClient.delete(
      `/api/videos/${videoId}/transcript/speakers/${transcriptSpeakerId}`
    );
  },
};

