import { axiosClient } from "./axios-client";
import {
  GetLearnerVideosResponse,
  GetLearnerVideosParams,
  LearnerVideoItem,
  CreateVideoRequest,
  UpdateVideoRequest,
  UpdateVideoStatusRequest,
} from "@/types/video-api";
import {
  TranscriptDetailResponse,
  TranscriptSegmentDetailDto,
  CreateTranscriptSegmentRequest,
  UpdateSegmentRequest,
} from "@/types/curator-transcript";
import { TranscriptSegmentBasicDtoPaginatedList } from "@/types/learner-transcript";
import {
  GetVideoLearningUnitsParams,
  LearningUnitSummaryDtoPaginatedList,
  LearningUnitDto,
  AddLearningUnitRequest,
  UpdateLearningUnitRequest,
} from "@/types/learning-unit";

export const videoApi = {
  /**
   * 1. GET /api/videos/me (Learner)
   * Lấy danh sách video cá nhân của học viên hiện tại với phân trang
   */
  getMyVideos: async (
    params?: GetLearnerVideosParams
  ): Promise<GetLearnerVideosResponse> => {
    const response = await axiosClient.get<any>("/api/videos/me", { params });
    const raw = response.data?.data || response.data;
    const items: LearnerVideoItem[] = Array.isArray(raw?.items)
      ? raw.items.map((item: LearnerVideoItem) => {
          const normalizedRejectReason =
            item.rejectReason ?? item.rejectionReason ?? null;
          return {
            ...item,
            rejectReason: normalizedRejectReason,
            rejectionReason:
              item.rejectionReason ??
              (typeof normalizedRejectReason === "string"
                ? normalizedRejectReason
                : undefined),
          };
        })
      : [];

    return {
      items,
      pageNumber: raw?.pageNumber ?? 1,
      totalPages: raw?.totalPages ?? 1,
      totalCount: raw?.totalCount ?? items.length,
      hasPreviousPage: Boolean(raw?.hasPreviousPage),
      hasNextPage: Boolean(raw?.hasNextPage),
    };
  },

  /**
   * 2. GET /api/videos/{id} (Anonymous)
   * Lấy chi tiết 1 video theo ID
   */
  getVideoById: async (id: string): Promise<LearnerVideoItem> => {
    const response = await axiosClient.get<LearnerVideoItem>(
      `/api/videos/${id}`
    );
    return response.data;
  },

  /**
   * 3. GET /api/videos/curated (Anonymous)
   * Lấy danh sách video đã qua tuyển chọn / kiểm duyệt
   */
  getCuratedVideos: async (
    params?: GetLearnerVideosParams
  ): Promise<GetLearnerVideosResponse> => {
    const response = await axiosClient.get<any>(
      "/api/videos/curated",
      { params }
    );
    const data = response.data;
    if (data && Array.isArray(data.items)) {
      return data as GetLearnerVideosResponse;
    }
    if (data && data.data && Array.isArray(data.data.items)) {
      return data.data as GetLearnerVideosResponse;
    }
    if (Array.isArray(data)) {
      return {
        items: data,
        pageNumber: 1,
        totalPages: 1,
        totalCount: data.length,
        hasPreviousPage: false,
        hasNextPage: false,
      };
    }
    return {
      items: [],
      pageNumber: 1,
      totalPages: 1,
      totalCount: 0,
      hasPreviousPage: false,
      hasNextPage: false,
    };
  },

  /**
   * 4. GET /api/videos (Curator, Admin)
   * Lấy danh sách toàn bộ video hệ thống
   */
  getAllVideos: async (
    params?: GetLearnerVideosParams,
    signal?: AbortSignal
  ): Promise<GetLearnerVideosResponse> => {
    const response = await axiosClient.get<GetLearnerVideosResponse>(
      "/api/videos",
      { params, signal }
    );
    return response.data;
  },

  /**
   * 5. POST /api/videos (Learner, Curator)
   * Đăng tải và tạo mới video vào hệ thống
   */
  createVideo: async (payload: CreateVideoRequest): Promise<LearnerVideoItem> => {
    const response = await axiosClient.post<
      LearnerVideoItem | { data: LearnerVideoItem }
    >("/api/videos", payload);
    const resData: any = (response.data as any)?.data || response.data;
    return resData as LearnerVideoItem;
  },

  /**
   * 6. DELETE /api/videos/{id} (Learner, Curator)
   * Xóa video theo ID
   */
  deleteVideo: async (id: string): Promise<void> => {
    await axiosClient.delete(`/api/videos/${id}`);
  },

  /**
   * 7. PUT /api/videos/{id} (Learner, Curator)
   * Cập nhật thông tin cơ bản của video (Title, Description, ContentCategoryId, SeriesId, SortOrder)
   */
  updateVideo: async (
    id: string,
    payload: UpdateVideoRequest
  ): Promise<LearnerVideoItem> => {
    const response = await axiosClient.put<LearnerVideoItem>(
      `/api/videos/${id}`,
      payload
    );
    return response.data;
  },

  /**
   * 8. PATCH /api/videos/{id}/status (Curator)
   * Cập nhật trạng thái video (chỉ dành cho Curator). Xác thực chuyển đổi trạng thái hợp lệ.
   */
  updateVideoStatus: async (
    id: string,
    payload: UpdateVideoStatusRequest
  ): Promise<void> => {
    await axiosClient.patch(`/api/videos/${id}/status`, payload);
  },

  /**
   * 8b. Nâng cấp video học viên thành video Hệ thống (Curated)
   * source_type = 1 (Curated), learner_id = null
   */
  promoteToCurated: async (id: string): Promise<LearnerVideoItem> => {
    try {
      const response = await axiosClient.patch<LearnerVideoItem>(`/api/videos/${id}/promote`);
      return response.data;
    } catch {
      const response = await axiosClient.put<LearnerVideoItem>(`/api/videos/${id}`, {
        sourceType: "Curated",
        sourceTypeNumber: 1,
        learnerId: null,
      });
      return response.data;
    }
  },

  /**
   * 9. GET /api/videos/{videoId}/transcript/learning (Learner - Allow Anonymous)
   * Retrieves a transcript with its segments for learning purposes.
   */
  getTranscriptLearning: async (
    videoId: string,
    params?: {
      pageNumber?: number;
      pageSize?: number;
      startTimeMilliseconds?: number;
    }
  ): Promise<TranscriptSegmentBasicDtoPaginatedList> => {
    const response = await axiosClient.get<TranscriptSegmentBasicDtoPaginatedList>(
      `/api/videos/${videoId}/transcript/learning`,
      { params }
    );
    return response.data;
  },

  /**
   * 10. GET /api/videos/{videoId}/transcript/detail (Curator, Learner)
   * Lấy chi tiết toàn bộ transcript (phụ đề, items, bunsetsus, learningUnits, speakers) của video theo schema TranscriptDetailResponse
   */
  getVideoTranscriptDetail: async (
    videoId: string,
    params?: { pageNumber?: number; pageSize?: number }
  ): Promise<TranscriptDetailResponse> => {
    const response = await axiosClient.get<TranscriptDetailResponse>(
      `/api/videos/${videoId}/transcript/detail`,
      { params }
    );
    return response.data;
  },

  /**
   * 11. GET /api/videos/{videoId}/transcript/segments/{segmentId} (Curator)
   * Retrieves a specific transcript segment with bunsetsus and tokens detail.
   */
  getVideoTranscriptSegment: async (
    videoId: string,
    segmentId: string
  ): Promise<TranscriptSegmentDetailDto> => {
    const response = await axiosClient.get<TranscriptSegmentDetailDto>(
      `/api/videos/${videoId}/transcript/segments/${segmentId}`
    );
    return response.data;
  },

  /**
   * 12. POST /api/videos/{videoId}/transcript/segments (Curator)
   * Creates a new transcript segment with speaker, subtitle and transcript items. Automatically reorders sequences if needed.
   */
  createTranscriptSegment: async (
    videoId: string,
    data: CreateTranscriptSegmentRequest
  ): Promise<TranscriptSegmentDetailDto> => {
    const response = await axiosClient.post<any>(
      `/api/videos/${videoId}/transcript/segments`,
      data
    );
    const resData = response.data?.data || response.data;
    return resData as TranscriptSegmentDetailDto;
  },

  /**
   * 13. DELETE /api/videos/{videoId}/transcript/segments/{segmentId} (Curator)
   * Deletes a transcript segment and automatically reorders remaining segments.
   */
  deleteTranscriptSegment: async (
    videoId: string,
    segmentId: string
  ): Promise<void> => {
    await axiosClient.delete(
      `/api/videos/${videoId}/transcript/segments/${segmentId}`
    );
  },

  /**
   * 14. PUT /api/videos/{videoId}/transcript/segments/{segmentId} (Curator)
   * Updates an existing transcript segment. Automatically reorders sequences if segment position changes.
   */
  updateTranscriptSegment: async (
    videoId: string,
    segmentId: string,
    data: UpdateSegmentRequest
  ): Promise<TranscriptSegmentDetailDto> => {
    const response = await axiosClient.put<any>(
      `/api/videos/${videoId}/transcript/segments/${segmentId}`,
      data
    );
    const resData = response.data?.data || response.data;
    return resData as TranscriptSegmentDetailDto;
  },

  /**
   * 14b. PATCH /api/videos/{videoId}/transcript/segments/{segmentId}/speaker (Curator, Admin)
   * Reassigns or clears only the speaker on a single transcript segment without modifying text, subtitle, items, or NLP.
   */
  updateTranscriptSegmentSpeaker: async (
    videoId: string,
    segmentId: string,
    data: { speakerId?: string | null; transcriptSpeakerId?: string | null }
  ): Promise<void> => {
    await axiosClient.patch(
      `/api/videos/${videoId}/transcript/segments/${segmentId}/speaker`,
      data
    );
  },

  /**
   * 15. GET /api/videos/{videoId}/learning-units (Learner, Curator)
   * Gets learning units of a video with paging. Filter: type (Word, Collocation, Grammar, Terminology, ProperNoun).
   */
  getVideoLearningUnits: async (
    videoId: string,
    params?: GetVideoLearningUnitsParams
  ): Promise<LearningUnitSummaryDtoPaginatedList> => {
    const response = await axiosClient.get<any>(
      `/api/videos/${videoId}/learning-units`,
      { params }
    );
    const data = response.data?.data || response.data;
    return data as LearningUnitSummaryDtoPaginatedList;
  },

  /**
   * 16. GET /api/videos/{videoId}/segments/{segmentId}/learning-units/{learningUnitId} (Learner, Curator)
   * Gets a learning unit with its knowledge unit, knowledge collection, the used meaning, and the total meaning count of the knowledge unit.
   */
  getLearningUnitById: async (
    videoId: string,
    segmentId: string,
    learningUnitId: string
  ): Promise<LearningUnitDto> => {
    const response = await axiosClient.get<any>(
      `/api/videos/${videoId}/segments/${segmentId}/learning-units/${learningUnitId}`
    );
    const data = response.data?.data || response.data;
    return data as LearningUnitDto;
  },

  /**
   * 17. POST /api/videos/{videoId}/transcript/segments/{segmentId}/learning-units (Curator)
   * Adds a learning unit to a segment. The knowledge meaning must exist and its knowledge unit must be active.
   */
  addSegmentLearningUnit: async (
    videoId: string,
    segmentId: string,
    data: AddLearningUnitRequest
  ): Promise<any> => {
    const response = await axiosClient.post<any>(
      `/api/videos/${videoId}/transcript/segments/${segmentId}/learning-units`,
      data
    );
    return response.data?.data || response.data;
  },

  /**
   * 18. PUT /api/videos/{videoId}/transcript/segments/{segmentId}/learning-units/{learningUnitId} (Curator)
   * Updates a learning unit of a segment (full update). The knowledge meaning must exist and its knowledge unit must be active.
   */
  updateSegmentLearningUnit: async (
    videoId: string,
    segmentId: string,
    learningUnitId: string,
    data: UpdateLearningUnitRequest
  ): Promise<any> => {
    const response = await axiosClient.put<any>(
      `/api/videos/${videoId}/transcript/segments/${segmentId}/learning-units/${learningUnitId}`,
      data
    );
    return response.data?.data || response.data;
  },

  /**
   * 19. DELETE /api/videos/{videoId}/transcript/segments/{segmentId}/learning-units/{learningUnitId} (Curator)
   * Removes a learning unit from a segment.
   */
  removeSegmentLearningUnit: async (
    videoId: string,
    segmentId: string,
    learningUnitId: string
  ): Promise<void> => {
    await axiosClient.delete(
      `/api/videos/${videoId}/transcript/segments/${segmentId}/learning-units/${learningUnitId}`
    );
  },

  /**
   * 20. PATCH /api/videos/{videoId}/transcript/is-reviewed (Curator)
   * Marks the transcript of a video as reviewed.
   */
  markTranscriptReviewed: async (videoId: string): Promise<void> => {
    await axiosClient.patch(`/api/videos/${videoId}/transcript/is-reviewed`);
  },
};



