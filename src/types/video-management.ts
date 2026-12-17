export type VideoProcessingStatus =
  | "importing"      // Đang nhập video (ví dụ từ YouTube)
  | "moderating"     // Đang kiểm duyệt nội dung trước khi chuyển sang Pending
  | "pending_review" // Đang kiểm tra (Chờ Curator duyệt bản quyền & cấu hình)
  | "approved"       // Đã duyệt (Sẵn sàng vào học)
  | "rejected"       // Bị từ chối (Vi phạm nội dung hoặc Curator từ chối kèm lý do)
  | "processing"     // Đang xử lý
  | "completed"      // Alias tương đương approved
  | "canceled"       // Đã hủy bởi người dùng
  | "archived";      // Đã lưu trữ / Đã bị xóa mềm bởi Curator

export interface ImportedVideo {
  id: string;
  requestId?: string; // Mã yêu cầu gửi Curator (e.g., "REQ-2026-0042")
  title: string;
  japaneseTitle?: string;
  sourceUrl?: string;
  sourceType: "url" | "upload";
  fileName?: string;
  thumbnail: string;
  duration?: string;
  category: string;
  categorySlug?: string;
  categoryJapaneseName?: string;
  categoryColor?: string;
  description?: string;
  status: VideoProcessingStatus;
  isSoftDeleted?: boolean; // True nếu video đã bị Curator xóa mềm khỏi hệ thống
  deletedAt?: string;
  processingProgress?: number; // 0 - 100
  processingStage?: string; // e.g., "Whisper AI nhận diện phụ đề", "Tạo Furigana GiNZA"
  importedAt: string;
  fileSize?: string;
  vocabularyCount?: number;
  grammarPointsCount?: number;
  rejectReason?: string; // Lý do Curator từ chối (Bản quyền, âm thanh kém, vượt hạn mức...)
  curatorFeedback?: string; // Hướng dẫn hoặc phản hồi từ Curator
  reviewedAt?: string; // Thời gian Curator duyệt/từ chối
  cancelReason?: string;
  contentCategoryId?: string;
  seriesId?: string;
  seriesName?: string;
  seriesSlug?: string;
  sortOrder?: number;
}

export type VideoFilterTab = "all" | "processing" | "pending_review" | "approved" | "rejected" | "archived";

export interface VideoManagementFilter {
  status: VideoFilterTab;
  category: string;
  searchQuery: string;
}

export interface VideoManagementStatsData {
  total: number;
  pendingReview: number; // Đang kiểm tra
  approved: number;      // Đã duyệt (completed + processing + approved)
  rejected: number;      // Bị từ chối
  completed: number;
  processing: number;
  canceled: number;
  archived?: number;
  softDeleted?: number;
  uploadingPercentage: number;
  totalHoursAnalyzed: string;
}
