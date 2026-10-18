export interface PresignedUrlRequest {
  fileName: string;
  contentType: string;
}

export interface PresignedUrlResponse {
  key: string;
  presignUrl: string;
}

export interface UploadFileResult {
  key: string;
  presignUrl?: string;
  uploadId?: string;
}

// ==========================================
// MULTIPART UPLOAD TYPES
// ==========================================

export interface InitiateMultipartRequest {
  fileName: string;
  contentType: string;
}

export interface InitiateMultipartResponse {
  uploadId: string;
  key: string;
}

export interface GetMultipartPartsRequest {
  key: string;
  uploadId: string;
  fileSize: number;
}

export interface MultipartPartItem {
  partNumber: number;
  url: string;
}

export interface GetMultipartPartsResponse {
  partSize: number;
  partCount: number;
  parts: MultipartPartItem[];
}

export interface CompletedPartItem {
  partNumber: number;
  etag: string;
}

export interface CompleteMultipartRequest {
  key: string;
  uploadId: string;
  parts: CompletedPartItem[];
}

export interface CompleteMultipartResponse {
  key?: string;
  uploadId?: string;
  [key: string]: any;
}

export interface AbortMultipartRequest {
  key: string;
  uploadId: string;
}

export interface MultipartUploadOptions {
  /**
   * Số lượng luồng upload song song (mặc định: 3 - 4)
   */
  concurrency?: number;
  /**
   * Callback theo dõi tiến độ tải lên (0 - 100%)
   */
  onProgress?: (percent: number, uploadedBytes: number, totalBytes: number) => void;
  /**
   * AbortSignal để hủy phiên upload từ component/UI
   */
  signal?: AbortSignal;
}
