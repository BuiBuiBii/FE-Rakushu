import { axiosClient } from "./axios-client";
import { SrsCardDto } from "@/types/srs-api";

/**
 * Service quản lý các lệnh gọi API liên quan đến hệ thống SRS
 * Base Path: /api/srs
 */
export const srsApi = {
  /**
   * 1. Lấy danh sách thẻ SRS active đã đến hạn hoặc quá hạn cần ôn tập hôm nay
   * Endpoint: GET /api/srs/cards/due
   * Yêu cầu: Đã đăng nhập (tự động gắn Bearer Token qua axiosClient)
   * Trả về: Mảng các thẻ từ vựng SrsCardDto[]
   */
  getDueCards: async (): Promise<SrsCardDto[]> => {
    const response = await axiosClient.get<SrsCardDto[]>("/api/srs/cards/due");
    return response.data;
  },

  /**
   * 2. Lấy toàn bộ danh sách thẻ SRS active của user (kể cả thẻ chưa đến hạn)
   * Endpoint: GET /api/srs/cards/active
   * Yêu cầu: Đã đăng nhập (tự động gắn Bearer Token qua axiosClient)
   * Trả về: Mảng các thẻ từ vựng SrsCardDto[]
   */
  getActiveCards: async (): Promise<SrsCardDto[]> => {
    const response = await axiosClient.get<SrsCardDto[]>("/api/srs/cards/active");
    return response.data;
  },
};
