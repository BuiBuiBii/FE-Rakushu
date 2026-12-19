export interface WatchedRangeInput {
  startSeconds: number;
  endSeconds: number;
}

export interface RecordWatchHeartbeatPayload {
  currentPositionSeconds: number;
  watchedRange?: WatchedRangeInput | null;
  playbackRate?: number;
  videoDurationSeconds?: number;
}

export interface EncounterSourceDto {
  videoId: string;
  videoTitle: string;
  timestampSeconds: number;
  sentence: string;
}

export interface EncounteredUnitHeartbeatDto {
  learningUnitId: string;
  knowledgeMeaningId: string;
  expression: string;
  reading?: string | null;
  meaning?: string | null;
  level?: string | null;
  encounterCount: number;
  rawPlaybackCount: number;
  encounterSources: EncounterSourceDto[];
}

export interface SrsAdjustedItemDto {
  savedItemId: string;
  knowledgeMeaningId: string;
  expression: string;
  adjustmentType: "OverdueRescue" | "DueTodayBonus" | string;
  previousDueAt: string;
  newDueAt: string;
  encounterCount7Days: number;
}

export interface RecordWatchHeartbeatResponseDto {
  videoId: string;
  lastWatchedSecond: number;
  completionRate: number;
  totalWatchedSeconds: number;
  isCompleted: boolean;
  newlyEncounteredUnitsCount: number;
  srsAdjustedItemsCount: number;
  encounteredUnits: EncounteredUnitHeartbeatDto[];
  srsAdjustedItems: SrsAdjustedItemDto[];
}

export interface VideoWatchProgressDto {
  videoId: string;
  lastWatchedSecond: number;
  totalWatchedSeconds: number;
  completionRate: number;
  isCompleted: boolean;
  watchedIntervals: number[][];
  encounteredLearningUnitIds: string[];
}

export interface WatchHistoryLearningUnitOccurrenceDto {
  learningUnitId: string;
  startTime: number;
  endTime: number;
  cueText: string;
  isEncountered: boolean;
  encounterCount: number;
  rawPlaybackCount: number;
}

export interface WatchHistoryLearningUnitDto {
  id: string;
  knowledgeMeaningId: string;
  expression: string;
  reading?: string | null;
  meaningVi: string;
  jlptLevel: "N5" | "N4" | "N3" | "N2" | "N1" | string;
  pos?: string | null;
  startTime: number;
  endTime: number;
  cueText: string;
  isEncountered: boolean;
  encounterCount: number;
  rawPlaybackCount: number;
  isSavedToFlashcard: boolean;
  savedItemId?: string | null;
  occurrenceCount?: number;
  encounteredOccurrenceCount?: number;
  occurrences?: WatchHistoryLearningUnitOccurrenceDto[] | null;
}

export interface WatchedVideoHistoryItemDto {
  videoId: string;
  slug?: string | null;
  title: string;
  japaneseTitle?: string | null;
  thumbnail?: string | null;
  duration: number;
  durationFormatted: string;
  seriesId?: string | null;
  seriesTitle?: string | null;
  categoryName?: string | null;
  lastWatchedAt: string;
  lastPosition: number;
  watchedIntervals: number[][];
  effectiveWatchDuration: number;
  watchCoveragePercent: number;
  totalLearningUnitsCount: number;
  encounteredUnitsCount: number;
  absorptionRatePercent: number;
  learningUnits: WatchHistoryLearningUnitDto[];
}

export interface EncounteredVocabularySuggestionDto {
  knowledgeMeaningId: string;
  knowledgeUnitId: string;
  expression: string;
  reading?: string | null;
  meaning: string;
  jlptLevel: string;
  categoryName?: string | null;
  matchesUserInterest: boolean;
  matchesTargetLevel: boolean;
  totalEncounterCount: number;
  rawPlaybackCount: number;
  distinctVideoCount: number;
  qualificationReason: string;
  lastEncounteredAt: string;
  encounterSources: EncounterSourceDto[];
}

export type VideoRecommendationMode = "interest" | "ability";

export interface KrashenVideoRecommendationDto {
  videoId: string;
  title: string;
  thumbnailUrl?: string | null;
  durationSeconds: number;
  durationFormatted: string;
  categoryName?: string | null;
  seriesTitle?: string | null;
  totalVocabularyCount?: number | null;
  knownVocabularyCount?: number | null;
  newVocabularyCount?: number | null;
  knownRatio?: number | null;
  comprehensibilityScore?: number | null;
  difficultyLabel?: "Ideal" | "Challenging" | "Review" | string | null;
  recommendationReason: string;
  isCompleted?: boolean;
  matchesUserInterest?: boolean;
}

export type RecommendationStrategy =
  | "discovery"
  | "interest"
  | "ability"
  | "hybrid";

export interface VideoRecommendationsResponseDto {
  mode: VideoRecommendationMode | string;
  hasEnoughLearningData: boolean;
  knownVocabularyCount: number;
  minimumKnownVocabularyCount: number;
  canCalculateScore: boolean;
  items: KrashenVideoRecommendationDto[];
  hasInterests?: boolean;
  recommendationStrategy?: RecommendationStrategy | string;
}

export interface JlptLevelCoverageDto {
  levelCode: string;
  levelName: string;
  sortOrder: number;
  encounteredUnitsCount: number;
  totalUnitsCount: number;
  coveragePercent: number;
}

export interface ExposureDepthBucketsDto {
  justHeardOnceCount: number;
  highFrequencyUnsavedCount: number;
  activeInSrsCount: number;
  masteredCount: number;
}

export interface DomainTopicCoverageDto {
  categoryId: string;
  categoryName: string;
  encounteredUnitsCount: number;
  totalUnitsCount: number;
  coveragePercent: number;
}

export interface EncounteredCoverageItemDto {
  knowledgeUnitId: string;
  knowledgeMeaningId: string;
  expression: string;
  reading?: string | null;
  meaning: string;
  jlptLevel: string;
  totalEncounterCount: number;
  distinctVideoCount: number;
  isSavedToSrs: boolean;
  savedItemId?: string | null;
  latestVideoId?: string | null;
  latestVideoTitle?: string | null;
  latestTimestampSeconds?: number | null;
}

export interface VocabularyCoverageOverviewDto {
  targetLevelCode?: string | null;
  totalEncounteredUniqueUnits: number;
  totalSystemUniqueUnits: number;
  overallCoveragePercent: number;
  levelCoverages: JlptLevelCoverageDto[];
  exposureBuckets: ExposureDepthBucketsDto;
  domainCoverages: DomainTopicCoverageDto[];
  encounteredItems?: EncounteredCoverageItemDto[];
}
