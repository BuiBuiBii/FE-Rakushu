import { axiosClient } from "./axios-client";
import {
  EncounteredVocabularySuggestionDto,
  KrashenVideoRecommendationDto,
  RecordWatchHeartbeatPayload,
  RecordWatchHeartbeatResponseDto,
  VideoWatchProgressDto,
  VocabularyCoverageOverviewDto,
  WatchedVideoHistoryItemDto,
} from "@/types/video-tracking";

export const videoTrackingApi = {
  /**
   * 1. POST /api/learning/videos/{videoId}/watch-heartbeat
   * Ghi nhận nhịp xem video thực tế, hợp nhất khoảng xem (Interval Union),
   * ghi nhận các LearningUnit đã gặp (kèm Contextual Capping) và tự động điều chỉnh SRS DueAt.
   */
  recordWatchHeartbeat: async (
    videoId: string,
    payload: RecordWatchHeartbeatPayload
  ): Promise<RecordWatchHeartbeatResponseDto> => {
    const response = await axiosClient.post<any>(
      `/api/learning/videos/${videoId}/watch-heartbeat`,
      payload
    );
    return (response.data?.data || response.data) as RecordWatchHeartbeatResponseDto;
  },

  /**
   * 2. GET /api/learning/videos/{videoId}/watch-progress
   * Lấy tiến độ xem & mốc dừng gần nhất để Resume video.
   */
  getVideoWatchProgress: async (
    videoId: string
  ): Promise<VideoWatchProgressDto> => {
    const response = await axiosClient.get<any>(
      `/api/learning/videos/${videoId}/watch-progress`
    );
    return (response.data?.data || response.data) as VideoWatchProgressDto;
  },

  /**
   * 3. GET /api/learning/videos/watch-history
   * Lấy toàn bộ lịch sử xem video kèm dải khoảng xem và danh sách từ vựng đã chạm.
   */
  getWatchHistory: async (): Promise<WatchedVideoHistoryItemDto[]> => {
    const response = await axiosClient.get<any>(
      "/api/learning/videos/watch-history"
    );
    const raw = response.data?.data || response.data;
    return Array.isArray(raw) ? raw : Array.isArray(raw?.items) ? raw.items : [];
  },

  /**
   * 4. DELETE /api/learning/videos/{videoId}/watch-history
   * Xóa một video khỏi lịch sử xem.
   */
  deleteVideoWatchHistory: async (videoId: string): Promise<void> => {
    await axiosClient.delete(`/api/learning/videos/${videoId}/watch-history`);
  },

  /**
   * 5. DELETE /api/learning/videos/watch-history
   * Xóa toàn bộ lịch sử xem video của người học.
   */
  clearAllWatchHistory: async (): Promise<void> => {
    await axiosClient.delete("/api/learning/videos/watch-history");
  },

  /**
   * 6. GET /api/learning/tracking/vocabulary-suggestions (Case 1)
   * Gợi ý các từ vựng đã tiếp xúc nhiều lần (>= 3 lần hoặc >= 2 video) nhưng chưa lưu SRS.
   */
  getVocabularySuggestions: async (
    limit = 12
  ): Promise<EncounteredVocabularySuggestionDto[]> => {
    const response = await axiosClient.get<any>(
      "/api/learning/tracking/vocabulary-suggestions",
      { params: { limit } }
    );
    const raw = response.data?.data || response.data;
    return Array.isArray(raw) ? raw : [];
  },

  /**
   * 7. GET /api/learning/tracking/video-recommendations (Case 3)
   * Đề xuất video tiếp theo theo công thức Krashen i+1 (80%-85% từ đã biết).
   */
  getVideoRecommendations: async (params?: {
    excludeVideoId?: string;
    limit?: number;
  }): Promise<KrashenVideoRecommendationDto[]> => {
    const response = await axiosClient.get<any>(
      "/api/learning/tracking/video-recommendations",
      { params }
    );
    const raw = response.data?.data || response.data;
    return Array.isArray(raw) ? raw : [];
  },

  /**
   * 8. GET /api/learning/tracking/vocabulary-coverage (Case 4)
   * Bản đồ độ phủ vốn từ vựng thực tế theo JLPT (N5-N1), tầng tiếp xúc và chủ đề.
   */
  getVocabularyCoverage: async (): Promise<VocabularyCoverageOverviewDto> => {
    const response = await axiosClient.get<any>(
      "/api/learning/tracking/vocabulary-coverage"
    );
    return (response.data?.data || response.data) as VocabularyCoverageOverviewDto;
  },
};
