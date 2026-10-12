import { axiosClient } from "./axios-client";
import { CreateProfileRequest, ProfileResponse } from "@/types/profile";

export const profileApi = {
  /**
   * 1. POST /api/profile
   * Learner: Tạo hồ sơ người học (sau khi đăng ký & xác thực email)
   */
  createProfile: async <T = ProfileResponse>(
    data: CreateProfileRequest
  ): Promise<T> => {
    const response = await axiosClient.post<T>("/api/profile", data);
    return response.data;
  },

  /**
   * 2. GET /api/profile
   * Authenticated User: Lấy thông tin hồ sơ của người dùng hiện tại
   */
  getProfile: async <T = ProfileResponse>(): Promise<T> => {
    const response = await axiosClient.get<T>("/api/profile");
    return response.data;
  },

  /**
   * 3. PUT /api/profile
   * Learner: Cập nhật thông tin hồ sơ
   */
  updateProfile: async <T = ProfileResponse>(
    data: Partial<CreateProfileRequest> | unknown
  ): Promise<T> => {
    const response = await axiosClient.put<T>("/api/profile", data);
    return response.data;
  },
};
