import { axiosClient } from "./axios-client";
import {
  EncounteredVocabularySuggestionDto,
  KrashenVideoRecommendationDto,
  RecordWatchHeartbeatPayload,
  RecordWatchHeartbeatResponseDto,
  VideoRecommendationMode,
  VideoRecommendationsResponseDto,
  VideoWatchProgressDto,
  VocabularyCoverageOverviewDto,
  WatchedVideoHistoryItemDto,
} from "@/types/video-tracking";

let latestHeartbeatPromise: Promise<unknown> | null = null;

export const videoTrackingApi = {
  /**
   * 1. POST /api/tracking/videos/{videoId}/watch-heartbeat
   * Ghi nhận nhịp xem video thực tế, hợp nhất khoảng xem (Interval Union),
   * ghi nhận các LearningUnit đã gặp (kèm Contextual Capping) và tự động điều chỉnh SRS DueAt.
   */
  recordWatchHeartbeat: async (
    videoId: string,
    payload: RecordWatchHeartbeatPayload
  ): Promise<RecordWatchHeartbeatResponseDto> => {
    const reqPromise = axiosClient
      .post<any>(`/api/tracking/videos/${videoId}/watch-heartbeat`, payload)
      .then(
        (response) =>
          (response.data?.data || response.data) as RecordWatchHeartbeatResponseDto
      );
    latestHeartbeatPromise = reqPromise;
    try {
      return await reqPromise;
    } finally {
      if (latestHeartbeatPromise === reqPromise) {
        latestHeartbeatPromise = null;
      }
    }
  },

  /**
   * 2. GET /api/tracking/videos/{videoId}/watch-progress
   * Lấy tiến độ xem & mốc dừng gần nhất để Resume video.
   */
  getVideoWatchProgress: async (
    videoId: string
  ): Promise<VideoWatchProgressDto> => {
    const response = await axiosClient.get<any>(
      `/api/tracking/videos/${videoId}/watch-progress`
    );
    return (response.data?.data || response.data) as VideoWatchProgressDto;
  },

  /**
   * 3. GET /api/tracking/videos/watch-history
   * Lấy toàn bộ lịch sử xem video kèm dải khoảng xem và danh sách từ vựng đã chạm.
   */
  getWatchHistory: async (signal?: AbortSignal): Promise<WatchedVideoHistoryItemDto[]> => {
    if (latestHeartbeatPromise) {
      await latestHeartbeatPromise.catch(() => {});
    }
    const response = await axiosClient.get<any>(
      "/api/tracking/videos/watch-history",
      { signal }
    );
    const raw = response.data?.data ?? response.data;
    const history = Array.isArray(raw) ? raw : raw?.items;
    if (!Array.isArray(history)) throw new Error("Dữ liệu lịch sử xem không hợp lệ.");
    return history;
  },

  /**
   * 4. DELETE /api/tracking/videos/{videoId}/watch-history
   * Xóa một video khỏi lịch sử xem.
   */
  deleteVideoWatchHistory: async (videoId: string): Promise<void> => {
    await axiosClient.delete(`/api/tracking/videos/${videoId}/watch-history`);
  },

  /**
   * 5. DELETE /api/tracking/videos/watch-history
   * Xóa toàn bộ lịch sử xem video của người học.
   */
  clearAllWatchHistory: async (): Promise<void> => {
    await axiosClient.delete("/api/tracking/videos/watch-history");
  },

  /**
   * 6. GET /api/tracking/vocabulary-suggestions (Case 1)
   * Gợi ý các từ vựng đã tiếp xúc nhiều lần (>= 3 lần hoặc >= 2 video) nhưng chưa lưu SRS.
   */
  getVocabularySuggestions: async (
    limit = 12
  ): Promise<EncounteredVocabularySuggestionDto[]> => {
    const response = await axiosClient.get<any>(
      "/api/tracking/vocabulary-suggestions",
      { params: { limit } }
    );
    const raw = response.data?.data || response.data;
    return Array.isArray(raw) ? raw : [];
  },

  /**
   * 7. GET /api/tracking/video-recommendations
   * Đề xuất video theo sở thích (mode=interest) hoặc năng lực Krashen i+1 (mode=ability).
   */
  getVideoRecommendations: async (params?: {
    mode?: VideoRecommendationMode;
    excludeVideoId?: string;
    excludeVideoIds?: string[];
    excludeSeriesId?: string;
    limit?: number;
  }): Promise<VideoRecommendationsResponseDto> => {
    const searchParams = new URLSearchParams();
    if (params?.mode) searchParams.set("mode", params.mode);
    if (params?.excludeVideoId) searchParams.set("excludeVideoId", params.excludeVideoId);
    if (params?.excludeSeriesId) searchParams.set("excludeSeriesId", params.excludeSeriesId);
    if (params?.limit !== undefined) searchParams.set("limit", String(params.limit));
    if (params?.excludeVideoIds?.length) {
      for (const id of params.excludeVideoIds) {
        if (id) searchParams.append("excludeVideoIds", id);
      }
    }

    const qs = searchParams.toString();
    const url = qs
      ? `/api/tracking/video-recommendations?${qs}`
      : "/api/tracking/video-recommendations";
    const response = await axiosClient.get<any>(url);
    const raw = response.data?.data ?? response.data;

    if (Array.isArray(raw)) {
      return {
        mode: params?.mode ?? "ability",
        hasEnoughLearningData: raw.length > 0,
        knownVocabularyCount: 0,
        minimumKnownVocabularyCount: 20,
        canCalculateScore: raw.some((r) => r?.comprehensibilityScore != null),
        items: raw,
        hasInterests: false,
        recommendationStrategy: params?.mode ?? "ability",
      };
    }

    return {
      mode: raw?.mode ?? params?.mode ?? "ability",
      hasEnoughLearningData: Boolean(raw?.hasEnoughLearningData),
      knownVocabularyCount: Number(raw?.knownVocabularyCount ?? 0),
      minimumKnownVocabularyCount: Number(raw?.minimumKnownVocabularyCount ?? 20),
      canCalculateScore: Boolean(raw?.canCalculateScore),
      items: Array.isArray(raw?.items) ? raw.items : [],
      hasInterests: Boolean(raw?.hasInterests),
      recommendationStrategy: raw?.recommendationStrategy ?? raw?.mode ?? params?.mode ?? "ability",
    };
  },

  /**
   * 8. GET /api/tracking/vocabulary-coverage (Case 4)
   * Bản đồ độ phủ vốn từ vựng thực tế theo JLPT (N5-N1), tầng tiếp xúc và chủ đề.
   */
  getVocabularyCoverage: async (): Promise<VocabularyCoverageOverviewDto> => {
    const response = await axiosClient.get<any>(
      "/api/tracking/vocabulary-coverage"
    );
    return (response.data?.data || response.data) as VocabularyCoverageOverviewDto;
  },
};
