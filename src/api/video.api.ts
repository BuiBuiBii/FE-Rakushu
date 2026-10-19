import { axiosClient } from "./axios-client";
import {
  GetLearnerVideosResponse,
  GetLearnerVideosParams,
  LearnerVideoItem,
} from "@/types/video-api";

export const videoApi = {
  /**
   * 1. GET /api/videos/me (Learner)
   * Lấy danh sách video cá nhân của học viên hiện tại với phân trang
   */
  getMyVideos: async (
    params?: GetLearnerVideosParams
  ): Promise<GetLearnerVideosResponse> => {
    const response = await axiosClient.get<GetLearnerVideosResponse>(
      "/api/videos/me",
      { params }
    );
    return response.data;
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
    const response = await axiosClient.get<GetLearnerVideosResponse>(
      "/api/videos/curated",
      { params }
    );
    return response.data;
  },

  /**
   * 4. GET /api/videos (Curator, Admin)
   * Lấy danh sách toàn bộ video hệ thống
   */
  getAllVideos: async (
    params?: GetLearnerVideosParams
  ): Promise<GetLearnerVideosResponse> => {
    const response = await axiosClient.get<GetLearnerVideosResponse>(
      "/api/videos",
      { params }
    );
    return response.data;
  },

  /**
   * 5. POST /api/videos (Learner, Curator)
   * Đăng tải và tạo mới video vào hệ thống
   */
  createVideo: async (
    payload: import("@/types/video-api").CreateVideoRequest
  ): Promise<LearnerVideoItem> => {
    const response = await axiosClient.post<LearnerVideoItem>(
      "/api/videos",
      payload
    );
    return response.data;
  },

  /**
   * 6. DELETE /api/videos/{id} (Learner, Curator)
   * Xóa video theo ID
   */
  deleteVideo: async (id: string): Promise<void> => {
    await axiosClient.delete(`/api/videos/${id}`);
  },
};


