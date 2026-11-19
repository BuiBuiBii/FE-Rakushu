import { axiosClient } from "./axios-client";
import {
  SystemConfigurationDto,
  SystemConfigurationGroupDto,
  UpdateSystemConfigurationRequestDto,
} from "@/types/system-configuration";

export const systemConfigurationApi = {
  /**
   * 1. GET /api/system-configurations (Admin)
   * Lấy toàn bộ cấu hình hệ thống theo nhóm kèm lịch sử phiên bản
   */
  getSystemConfigurations: async (): Promise<SystemConfigurationGroupDto[]> => {
    const response = await axiosClient.get<
      SystemConfigurationGroupDto[] | { data: SystemConfigurationGroupDto[] }
    >("/api/system-configurations");
    const resData = response.data;
    if (Array.isArray(resData)) {
      return resData;
    }
    if (resData && Array.isArray(resData.data)) {
      return resData.data;
    }
    return [];
  },

  /**
   * 2. GET /api/system-configurations/{id} (Admin)
   * Lấy chi tiết một cấu hình hệ thống theo ID kèm lịch sử phiên bản
   */
  getSystemConfigurationById: async (
    id: string
  ): Promise<SystemConfigurationDto> => {
    const response = await axiosClient.get<
      SystemConfigurationDto | { data: SystemConfigurationDto }
    >(`/api/system-configurations/${id}`);
    const resData: any = response.data;
    if (
      resData &&
      typeof resData === "object" &&
      "data" in resData &&
      resData.data &&
      !("id" in resData)
    ) {
      return resData.data as SystemConfigurationDto;
    }
    return resData as SystemConfigurationDto;
  },

  /**
   * 3. PUT /api/system-configurations/{id} (Admin)
   * Cập nhật cấu hình hệ thống: truyền `configValue` để tạo phiên bản active mới,
   * hoặc truyền `version` để chuyển sang phiên bản active đã có (chỉ chọn 1 trong 2).
   */
  updateSystemConfiguration: async (
    id: string,
    payload: UpdateSystemConfigurationRequestDto
  ): Promise<void> => {
    await axiosClient.put(`/api/system-configurations/${id}`, payload);
  },
};
