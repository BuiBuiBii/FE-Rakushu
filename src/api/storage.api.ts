import { axiosClient } from "./axios-client";
import {
  PresignedUrlRequest,
  PresignedUrlResponse,
  UploadFileResult,
} from "@/types/storage";

export const storageApi = {
  /**
   * Bước 2: Gọi API lên hệ thống Rakushu để lấy Presigned URL và Key
   * Phương thức và đường dẫn: POST /api/presigned-url
   * Header: Authorization: Bearer <access_token> và Content-Type: application/json
   * Body gửi đi: { contentType, fileName }
   * Kết quả nhận về: { key, presignUrl }
   */
  getPresignedUrl: async (
    data: PresignedUrlRequest
  ): Promise<PresignedUrlResponse> => {
    const response = await axiosClient.post<
      PresignedUrlResponse | { data: PresignedUrlResponse }
    >("/api/presigned-url", {
      fileName: data.fileName,
      contentType: data.contentType,
    });

    const resData: any = (response.data as any)?.data || response.data;
    if (!resData?.presignUrl && !resData?.key) {
      throw new Error("Phản hồi từ /api/presigned-url không hợp lệ");
    }

    return {
      key: resData.key,
      presignUrl: resData.presignUrl,
    };
  },

  /**
   * Bước 3: Đẩy trực tiếp file gốc lên kho lưu trữ Amazon S3
   * Phương thức: PUT gọi thẳng vào presignUrl
   * Header: Chỉ truyền duy nhất Content-Type khớp chính xác với file.type đã khai báo ở Bước 2
   * Tuyệt đối KHÔNG gửi kèm Authorization token của Rakushu
   * Body: raw binary file (không bọc FormData)
   */
  uploadToS3: async (presignUrl: string, file: File): Promise<void> => {
    const response = await fetch(presignUrl, {
      method: "PUT",
      headers: {
        "Content-Type": file.type || "application/octet-stream",
      },
      body: file,
    });

    if (!response.ok) {
      throw new Error(
        `Tải file lên S3 thất bại với mã trạng thái HTTP ${response.status}`
      );
    }
  },

  /**
   * Hàm tiện ích tích hợp: Thực hiện Bước 1, Bước 2 và Bước 3 tự động
   * @param file Đối tượng File người dùng chọn từ máy tính
   * @returns { key, presignUrl }
   */
  uploadFile: async (file: File): Promise<UploadFileResult> => {
    // Bước 1: Lấy thông tin từ file
    const fileName = file.name;
    const contentType = file.type || "application/octet-stream";

    // Bước 2: Xin Presigned URL và Key từ Rakushu
    const { key, presignUrl } = await storageApi.getPresignedUrl({
      fileName,
      contentType,
    });

    // Bước 3: Đẩy file trực tiếp lên S3
    await storageApi.uploadToS3(presignUrl, file);

    return { key, presignUrl };
  },
};
