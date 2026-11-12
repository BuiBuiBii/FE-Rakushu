import { SpeakerDto } from "./speaker";

/**
 * Schema for TranscriptSpeakerDto
 * Endpoint: /api/videos/{videoId}/transcript/speakers
 */
export interface TranscriptSpeakerDto {
  id: string; // uuid
  transcriptId: string; // uuid
  label?: string | null;
  speakerId?: string | null; // uuid
  speaker?: SpeakerDto | null;
}

/**
 * Request payload for POST /api/videos/{videoId}/transcript/speakers
 */
export interface CreateTranscriptSpeakerRequest {
  speakerId: string; // uuid
  label?: string | null;
}

/**
 * Request payload for PUT /api/videos/{videoId}/transcript/speakers/{transcriptSpeakerId}
 */
export interface UpdateTranscriptSpeakerRequest {
  speakerId: string; // uuid
  label?: string | null;
}

