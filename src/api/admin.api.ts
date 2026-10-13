import { axiosClient } from "./axios-client";
import { 
  UsersListResponse, 
  GetUsersQueryParams, 
  UserDetailResponse,
  CreateUserRequest,
  CreateUserResponse,
  RoleItemResponse,
  UpdateUserStatusRequest,
  UpdateUserStatusResponse,
  UpdateRoleRequest,
  UpdateRoleResponse,
} from "@/types/admin";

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

  /**
   * 3. POST /api/users/users
   * Tạo tài khoản người dùng mới trực tiếp với vai trò chỉ định
   */
  createUser: async (payload: CreateUserRequest): Promise<CreateUserResponse> => {
    const response = await axiosClient.post<CreateUserResponse>("/api/users/users", payload);
    return response.data;
  },

  /**
   * 4. GET /api/roles
   * Lấy danh sách các vai trò (roles) trong hệ thống
   */
  getRoles: async (): Promise<RoleItemResponse[]> => {
    const response = await axiosClient.get<RoleItemResponse[]>("/api/roles");
    return response.data;
  },

  /**
   * 5. PATCH /api/users/users/{id}/status
   * Cập nhật trạng thái tài khoản người dùng (Active, Inactive, Banned)
   */
  updateUserStatus: async (
    id: string,
    payload: UpdateUserStatusRequest
  ): Promise<UpdateUserStatusResponse> => {
    const response = await axiosClient.patch<UpdateUserStatusResponse>(
      `/api/users/users/${id}/status`,
      payload
    );
    return response.data;
  },

  /**
   * 6. PUT /api/roles/{id}
   * Cập nhật thông tin vai trò trong hệ thống (name, isActive, description)
   */
  updateRole: async (
    id: string,
    payload: UpdateRoleRequest
  ): Promise<UpdateRoleResponse> => {
    const response = await axiosClient.put<UpdateRoleResponse>(`/api/roles/${id}`, payload);
    return response.data;
  },
};

