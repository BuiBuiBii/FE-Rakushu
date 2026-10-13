import { axiosClient } from "./axios-client";
import { UsersListResponse, GetUsersQueryParams, UserDetailResponse } from "@/types/admin";

export const adminApi = {
  /**
   * 1. GET /api/users/users
   * Lấy danh sách người dùng cho Admin (phân trang, lọc, tìm kiếm)
   */
  getUsers: async (params?: GetUsersQueryParams): Promise<UsersListResponse> => {
    const response = await axiosClient.get<UsersListResponse>("/api/users/users", {
      params,
    });
    return response.data;
  },

  /**
   * 2. GET /api/users/users/{id}
   * Lấy thông tin chi tiết tài khoản theo ID cho Admin
   */
  getUserById: async (id: string): Promise<UserDetailResponse> => {
    const response = await axiosClient.get<UserDetailResponse>(`/api/users/users/${id}`);
    return response.data;
  },
};

