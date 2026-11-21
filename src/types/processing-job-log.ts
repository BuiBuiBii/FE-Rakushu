export type ProcessingJobTargetType =
  | "Video"
  | "ShadowingMaterial"
  | "ShadowingAttemptDetail";

export type ProcessingJobType =
  | "YoutubeImport"
  | "LanguageModeration"
  | "ContentModeration"
  | "Transcription"
  | "Nlp"
  | "Translation"
  | "LearningUnitMatching"
  | "ShadowingAudioClip"
  | "ShadowingAudioNormalization"
  | "PronunciationAssessment"
  | "PitchAssessment";

export interface GetProcessingJobLogsParams {
  targetId?: string;
  targetType?: ProcessingJobTargetType;
  jobType?: ProcessingJobType;
  isSuccess?: boolean;
  isFailed?: boolean;
}

export interface ProcessingJobLogDetail {
  id: string;
  sequence: number;
  parentJobLogId?: string | null;
  jobType: ProcessingJobType;
  targetType: ProcessingJobTargetType;
  targetId: string;
  serviceName?: string | null;
  jobLabel?: string | null;
  input?: string | null;
  output?: string | null;
  isSuccess: boolean;
  isFailed: boolean;
  startAt: string;
  endAt?: string | null;
}
