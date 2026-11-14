import { axiosClient } from "./axios-client";
import {
  PresignedUrlRequest,
  PresignedUrlResponse,
  UploadFileResult,
  InitiateMultipartRequest,
  InitiateMultipartResponse,
  GetMultipartPartsRequest,
  GetMultipartPartsResponse,
  MultipartPartItem,
  CompleteMultipartRequest,
  CompleteMultipartResponse,
  CompletedPartItem,
  AbortMultipartRequest,
  MultipartUploadOptions,
} from "@/types/storage";

export const storageApi = {
  // ==========================================
  // SINGLE PRESIGNED URL UPLOAD (File nhỏ)
  // ==========================================

  /**
   * Lấy Presigned URL cho file audio luyện phát âm / shadowing
   * Phương thức: POST /api/presigned-url/audio
   */
  getAudioPresignedUrl: async (
    data: PresignedUrlRequest
  ): Promise<PresignedUrlResponse> => {
    const response = await axiosClient.post<
      PresignedUrlResponse | { data: PresignedUrlResponse }
    >("/api/presigned-url/audio", {
      fileName: data.fileName,
      contentType: data.contentType,
    });

    const resData: any = (response.data as any)?.data || response.data;
    if (!resData?.presignUrl && !resData?.key) {
      throw new Error("Phản hồi từ /api/presigned-url/audio không hợp lệ");
    }

    return {
      key: resData.key,
      presignUrl: resData.presignUrl,
    };
  },

  /**
   * Upload Blob âm thanh trực tiếp lên S3 thông qua Presigned URL
   */
  uploadAudioBlob: async (
    blob: Blob,
    fileName: string
  ): Promise<{ key: string; presignUrl: string }> => {
    const contentType = (blob.type || "audio/webm").split(";")[0];
    const { key, presignUrl } = await storageApi.getAudioPresignedUrl({
      fileName,
      contentType,
    });

    const uploadRes = await fetch(presignUrl, {
      method: "PUT",
      headers: {
        "Content-Type": contentType,
      },
      body: blob,
    });

    if (!uploadRes.ok) {
      throw new Error(`Tải tệp âm thanh lên kho lưu trữ thất bại (${uploadRes.status})`);
    }

    return { key, presignUrl };
  },

  /**
   * Gọi API lên hệ thống Rakushu để lấy Presigned URL và Key
   * Phương thức: POST /api/presigned-url
   * Header: Authorization: Bearer <access_token> và Content-Type: application/json
   * Body: { contentType, fileName }
   * Kết quả: { key, presignUrl }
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
   * Đẩy trực tiếp file gốc lên kho lưu trữ Amazon S3
   * Phương thức: PUT gọi thẳng vào presignUrl
   * Header: Content-Type khớp với file.type
   * Tuyệt đối KHÔNG gửi kèm Authorization token của Rakushu
   * Body: raw binary file
   */
  uploadToS3: async (
    presignUrl: string,
    file: File | Blob,
    signal?: AbortSignal
  ): Promise<void> => {
    const response = await fetch(presignUrl, {
      method: "PUT",
      headers: {
        "Content-Type": file.type || "application/octet-stream",
      },
      body: file,
      signal,
    });

    if (!response.ok) {
      throw new Error(
        `Tải file lên S3 thất bại với mã trạng thái HTTP ${response.status}`
      );
    }
  },

  /**
   * Hàm tiện ích tích hợp: Upload file đơn (phù hợp file nhỏ như avatar, tài liệu)
   */
  uploadFile: async (file: File): Promise<UploadFileResult> => {
    const fileName = file.name;
    const contentType = file.type || "application/octet-stream";

    const { key, presignUrl } = await storageApi.getPresignedUrl({
      fileName,
      contentType,
    });

    await storageApi.uploadToS3(presignUrl, file);

    return { key, presignUrl };
  },

  // ==========================================
  // MULTIPART UPLOAD CHO FILE LỚN (VIDEO, MEDIA)
  // ==========================================

  /**
   * Bước 2: Gọi API khởi tạo phiên tải file lớn (Initiate)
   * Phương thức: POST /api/presigned-url/multipart
   * Header: Authorization: Bearer <access_token> và Content-Type: application/json
   * Body: { contentType: file.type, fileName: file.name }
   * Kết quả: { uploadId, key }
   */
  initiateMultipart: async (
    data: InitiateMultipartRequest
  ): Promise<InitiateMultipartResponse> => {
    const response = await axiosClient.post<
      InitiateMultipartResponse | { data: InitiateMultipartResponse }
    >("/api/presigned-url/multipart", {
      fileName: data.fileName,
      contentType: data.contentType,
    });

    const resData: any = (response.data as any)?.data || response.data;
    if (!resData?.uploadId || !resData?.key) {
      throw new Error("Phản hồi từ /api/presigned-url/multipart không hợp lệ");
    }

    return {
      uploadId: resData.uploadId,
      key: resData.key,
    };
  },

  /**
   * Bước 3: Lấy kích thước cắt mảnh và danh sách link S3 cho từng mảnh (Get Parts URLs)
   * Phương thức: POST /api/presigned-url/multipart/parts
   * Header: Authorization: Bearer <access_token> và Content-Type: application/json
   * Body: { key, uploadId, fileSize }
   * Kết quả: { partSize, partCount, parts: [{ partNumber, url }] }
   */
  getMultipartParts: async (
    data: GetMultipartPartsRequest
  ): Promise<GetMultipartPartsResponse> => {
    const response = await axiosClient.post<
      GetMultipartPartsResponse | { data: GetMultipartPartsResponse }
    >("/api/presigned-url/multipart/parts", {
      key: data.key,
      uploadId: data.uploadId,
      fileSize: data.fileSize,
    });

    const resData: any = (response.data as any)?.data || response.data;
    if (!resData?.parts || !Array.isArray(resData.parts)) {
      throw new Error(
        "Phản hồi từ /api/presigned-url/multipart/parts không hợp lệ"
      );
    }

    return {
      partSize: resData.partSize,
      partCount: resData.partCount,
      parts: resData.parts,
    };
  },

  /**
   * Bước 4 (Hỗ trợ upload 1 mảnh): Đẩy 1 chunkBlob lên S3 và trích xuất ETag
   * Phương thức: PUT gọi trực tiếp vào S3 presigned URL của part
   * Header: Không gắn Authorization token của Rakushu
   * Body: raw chunkBlob
   * Trả về: etag từ response.headers['etag']
   */
  uploadPartToS3: async (
    url: string,
    chunkBlob: Blob,
    signal?: AbortSignal
  ): Promise<string> => {
    const response = await fetch(url, {
      method: "PUT",
      body: chunkBlob,
      signal,
    });

    if (!response.ok) {
      throw new Error(
        `Tải mảnh lên S3 thất bại với mã trạng thái HTTP ${response.status}`
      );
    }

    const rawEtag =
      response.headers.get("etag") || response.headers.get("ETag");
    if (!rawEtag) {
      throw new Error("S3 không trả về header ETag cho mảnh được tải lên");
    }

    // Làm sạch dấu ngoặc kép thừa (nếu có): "abc" -> abc
    const cleanEtag = rawEtag.replace(/^"|"$/g, "");
    return cleanEtag;
  },

  /**
   * Bước 5: Gọi API hoàn tất để S3 ghép các mảnh thành file hoàn chỉnh (Complete)
   * Phương thức: POST /api/presigned-url/multipart/complete
   * Header: Authorization: Bearer <access_token> và Content-Type: application/json
   * Body: { key, uploadId, parts: [{ partNumber, etag }] } (đã sắp xếp tăng dần theo partNumber)
   */
  completeMultipart: async (
    data: CompleteMultipartRequest
  ): Promise<CompleteMultipartResponse> => {
    // Sắp xếp thứ tự tăng dần theo partNumber (1, 2, 3...)
    const sortedParts = [...data.parts].sort(
      (a, b) => a.partNumber - b.partNumber
    );

    const response = await axiosClient.post<CompleteMultipartResponse>(
      "/api/presigned-url/multipart/complete",
      {
        key: data.key,
        uploadId: data.uploadId,
        parts: sortedParts,
      }
    );

    const resData: any = (response.data as any)?.data || response.data;
    return resData || { key: data.key, uploadId: data.uploadId };
  },

  /**
   * Bước 6: Gọi API hủy phiên nếu xảy ra lỗi hoặc người dùng hủy (Abort)
   * Phương thức: POST /api/presigned-url/multipart/abort
   * Header: Authorization: Bearer <access_token> và Content-Type: application/json
   * Body: { key, uploadId }
   */
  abortMultipart: async (data: AbortMultipartRequest): Promise<void> => {
    await axiosClient.post("/api/presigned-url/multipart/abort", {
      key: data.key,
      uploadId: data.uploadId,
    });
  },

  /**
   * Hàm tiện ích tích hợp toàn diện: Thực hiện quy trình 6 bước tự động
   * - Bước 1: Trích xuất file.name, file.type, file.size
   * - Bước 2: Initiate lấy uploadId và key
   * - Bước 3: Lấy partSize và danh sách parts URLs
   * - Bước 4: Cắt file theo partSize, upload song song (3-4 workers), theo dõi progress, trích xuất ETag
   * - Bước 5: Complete ghép các mảnh theo thứ tự tăng dần
   * - Bước 6: Tự động Abort dọn rác S3 nếu xảy ra lỗi mạng hoặc người dùng hủy
   *
   * @param file File video/media dung lượng lớn
   * @param options Tùy chọn: concurrency (luồng song song), onProgress (tiến độ 0-100%), signal (hủy upload)
   * @returns { key, uploadId }
   */
  uploadLargeFileMultipart: async (
    file: File,
    options?: MultipartUploadOptions
  ): Promise<UploadFileResult> => {
    const concurrency = options?.concurrency || 3;
    const signal = options?.signal;

    // Bước 1: Trích xuất thông tin cơ bản từ file
    const fileName = file.name;
    const contentType = file.type || "application/octet-stream";
    const fileSize = file.size;

    // Bước 2: Gọi API khởi tạo phiên tải file lớn (Initiate)
    const { uploadId, key } = await storageApi.initiateMultipart({
      fileName,
      contentType,
    });

    try {
      if (signal?.aborted) {
        throw new DOMException("Quá trình tải lên đã bị hủy bởi người dùng", "AbortError");
      }

      // Bước 3: Gọi API lấy kích thước cắt mảnh và danh sách link S3 (Get Parts URLs)
      const { partSize, parts } = await storageApi.getMultipartParts({
        key,
        uploadId,
        fileSize,
      });

      // Bước 4: Cắt file theo partSize, đẩy từng mảnh lên S3 và thu thập ETag
      const completedParts: CompletedPartItem[] = [];
      let uploadedBytes = 0;

      const uploadSinglePart = async (part: MultipartPartItem) => {
        if (signal?.aborted) {
          throw new DOMException("Quá trình tải lên đã bị hủy bởi người dùng", "AbortError");
        }

        const start = (part.partNumber - 1) * partSize;
        const end = Math.min(start + partSize, fileSize);
        const chunkBlob = file.slice(start, end);

        const etag = await storageApi.uploadPartToS3(
          part.url,
          chunkBlob,
          signal
        );

        completedParts.push({
          partNumber: part.partNumber,
          etag,
        });

        uploadedBytes += chunkBlob.size;
        if (options?.onProgress) {
          const percent = Math.min(
            100,
            Math.round((uploadedBytes / fileSize) * 100)
          );
          options.onProgress(percent, uploadedBytes, fileSize);
        }
      };

      // Chạy worker pool với concurrency (mặc định 3 - 4 luồng song song)
      const queue = [...parts];
      const workers = Array.from(
        { length: Math.min(concurrency, parts.length) },
        async () => {
          while (queue.length > 0) {
            if (signal?.aborted) {
              throw new DOMException("Quá trình tải lên đã bị hủy bởi người dùng", "AbortError");
            }
            const item = queue.shift();
            if (item) {
              await uploadSinglePart(item);
            }
          }
        }
      );

      await Promise.all(workers);

      // Bước 5: Gọi API hoàn tất để S3 ghép các mảnh thành file hoàn chỉnh (Complete)
      await storageApi.completeMultipart({
        key,
        uploadId,
        parts: completedParts,
      });

      return { key, uploadId };
    } catch (err: any) {
      // Bước 6: Gọi API hủy phiên nếu xảy ra lỗi hoặc người dùng hủy (Abort)
      try {
        await storageApi.abortMultipart({ key, uploadId });
      } catch (abortErr) {
        console.warn("Lỗi khi gọi /api/presigned-url/multipart/abort:", abortErr);
      }
      throw err;
    }
  },

  /**
   * Tự động nhận diện loại file và dung lượng để chọn giải pháp upload tối ưu:
   * - Đối với video (dù dung lượng nhỏ hay lớn): Luôn luôn xử lý qua Multipart Upload
   *   để kích hoạt pipeline xử lý và chuyển mã video (transcode) trên máy chủ.
   * - Đối với các tệp tin khác (ảnh bìa, tài liệu,...):
   *     + Dung lượng <= 20MB: Upload đơn (Single Presigned URL)
   *     + Dung lượng > 20MB: Upload đa phần (Multipart Upload với chunking)
   */
  smartUploadFile: async (
    file: File,
    options?: MultipartUploadOptions
  ): Promise<UploadFileResult> => {
    // Nhận diện file video qua MIME type hoặc đuôi mở rộng
    const isVideo =
      file.type.startsWith("video/") ||
      /\.(mp4|mkv|mov|webm|avi|flv|wmv|m4v|3gp|ts)$/i.test(file.name);

    const MULTIPART_THRESHOLD = 20 * 1024 * 1024; // 20MB

    // Đối với tệp video: Luôn xử lý qua Multipart dù nhỏ hay lớn
    if (isVideo || file.size > MULTIPART_THRESHOLD) {
      return storageApi.uploadLargeFileMultipart(file, options);
    }

    return storageApi.uploadFile(file);
  },
};
