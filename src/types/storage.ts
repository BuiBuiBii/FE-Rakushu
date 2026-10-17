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
  presignUrl: string;
}
