/**
 * Kiểu dữ liệu (DTO) cho các API của hệ thống SRS (Spaced Repetition System)
 * Tương ứng với tài liệu Backend Swagger: /api/srs
 */

/**
 * Trạng thái học tập của thẻ từ vựng trong hệ thống SRS (chuẩn mới)
 */
export type SrsItemStatus = "Active" | "Suspended" | "Learning" | "Review" | "Ignored";

/**
 * Bộ lọc trạng thái từ vựng khi gọi GET /api/srs/items?status={status}
 */
export type SrsItemStatusFilter =
  | "All"
  | "Due_today"
  | "Overdue"
  | "Learning"
  | "Review"
  | "Suspended"
  | SrsItemStatus;

/**
 * Gói dữ liệu gửi lên khi lưu một từ vựng vào Sổ tay cá nhân: POST /api/srs/items
 */
export interface SaveSrsItemRequest {
  /** ID của nghĩa từ vựng (MeaningId - GUID/UUID) */
  meaningId: string;
}

/**
 * DTO Thẻ từ vựng SRS theo đặc tả kỹ thuật chuẩn mới (GET /api/srs/items)
 */
export interface SrsItemDto {
  /** ID duy nhất của thẻ từ vựng (SrsItemId - GUID/UUID) */
  id: string;

  /** ID của nghĩa tri thức tiếng Nhật liên kết (nếu có) */
  knowledgeMeaningId?: string;

  /** ID của đơn vị học tập / bài học gốc */
  learningUnitId?: string;

  /** Từ hoặc cụm từ tiếng Nhật (Kanji / Kana) */
  expression: string;

  /** Cách đọc Hiragana / Furigana */
  reading: string;

  /** Nghĩa tiếng Việt */
  meaning: string;

  /** Mô tả phụ hoặc từ loại (ví dụ: Động từ nhóm 2) */
  description?: string;

  /** Trạng thái học hiện tại: Active, Suspended, Learning, Review, Ignored */
  status: SrsItemStatus;

  /** Thời điểm đến hạn ôn tập (chuẩn ISO 8601) */
  dueAt: string;

  /** Khoảng cách ngày ôn tập theo thuật toán SM-2 */
  intervalDays: number;

  /** Hệ số dễ dàng Easiness Factor (SM-2 EF, mặc định 2.5) */
  easinessFactor: number;

  /** Số lần ôn tập thành công liên tiếp */
  repetitions: number;

  /** Số lần bị quên / trả lời sai (Lapses) */
  lapses: number;

  /** Thời điểm ôn tập gần nhất */
  lastReviewAt?: string | null;

  /** Thời điểm tạo thẻ */
  createdAt?: string;

  /** Thời điểm cập nhật thẻ */
  updatedAt?: string;
}

/**
 * Mã lỗi chuẩn của hệ thống SRS (theo tài liệu kỹ thuật Backend)
 */
export const SrsErrorCode = {
  // Sổ tay từ vựng (SAVED_ITEM & SRS)
  SAVED_ITEM_ALREADY_EXISTS: "SAVED_ITEM.ALREADY_EXISTS",
  SAVED_ITEM_NOT_FOUND: "SAVED_ITEM.NOT_FOUND",
  ITEM_NOT_FOUND: "SRS.ITEM_NOT_FOUND",
  INVALID_STATUS: "SRS.INVALID_STATUS",
  ITEM_NOT_REVIEWABLE: "SRS.ITEM_NOT_REVIEWABLE",
  INVALID_ITEM_STATUS_TRANSITION: "SRS.INVALID_ITEM_STATUS_TRANSITION",
  ITEM_ALREADY_IGNORED: "SRS.ITEM_ALREADY_IGNORED",
  NO_DUE_ITEMS: "SRS.NO_DUE_ITEMS",
  // Bài thi Quiz (QUIZ_ATTEMPT)
  QUIZ_ATTEMPT_ACTIVE_ATTEMPT_EXISTS: "QUIZ_ATTEMPT.ACTIVE_ATTEMPT_EXISTS",
  QUIZ_ATTEMPT_EXPIRED: "QUIZ_ATTEMPT.EXPIRED",
  QUIZ_ATTEMPT_NO_MISTAKES: "QUIZ_ATTEMPT.NO_MISTAKES",
  QUIZ_ATTEMPT_NOT_FOUND: "QUIZ_ATTEMPT.NOT_FOUND",
  QUIZ_ATTEMPT_NOT_COMPLETED: "QUIZ_ATTEMPT.ATTEMPT_NOT_COMPLETED",
  QUIZ_ATTEMPT_NO_MISTAKES_TO_RETRY: "QUIZ_ATTEMPT.NO_MISTAKES_TO_RETRY",
  QUIZ_ATTEMPT_INVALID_RETRY_MODE: "QUIZ_ATTEMPT.INVALID_RETRY_MODE",
} as const;

export type SrsErrorCodeType = (typeof SrsErrorCode)[keyof typeof SrsErrorCode];

/**
 * DTO đại diện cho 1 thẻ từ vựng SRS.
 * Trả về từ:
 * - GET /api/srs/cards/due   (Các thẻ đến hạn ôn hôm nay)
 * - GET /api/srs/cards/active (Tất cả thẻ active)
 */
export interface SrsCardDto {
  /**
   * ID duy nhất của thẻ (GUID/UUID).
   * Dùng để truyền vào danh sách cardIds khi tạo Quiz.
   * Ví dụ: "76000000-0000-0000-0000-000000000003"
   */
  cardId: string;

  /**
   * ID của SRS note liên kết với thẻ này.
   * Ví dụ: "75000000-0000-0000-0000-000000000003"
   */
  noteId: string;

  /**
   * ID của learning unit (bài học / từ vựng gốc từ video).
   * Ví dụ: "74000000-0000-0000-0000-000000000003"
   */
  learningUnitId: string;

  /**
   * Từ hoặc cụm từ tiếng Nhật (Kanji / Kana).
   * Ví dụ: "学校"
   */
  expression: string;

  /**
   * Cách đọc Furigana / Hiragana của từ.
   * Ví dụ: "がっこう"
   */
  reading: string;

  /**
   * Ý nghĩa tiếng Việt của từ.
   * Ví dụ: "trường học"
   */
  meaning: string;

  /**
   * Thời điểm đến hạn ôn tập theo chuẩn ISO 8601.
   * Ví dụ: "2026-10-20T09:05:17.816014+00:00"
   */
  dueAt: string;

  /**
   * Số lần học viên đã ôn tập thành công từ này (thuật toán SM-2).
   * Ví dụ: 1, 2, 3...
   */
  repetitions: number;

  /**
   * Khoảng cách ngày ôn tập hiện tại theo thuật toán SM-2.
   * Ví dụ: 1 (ôn lại sau 1 ngày), 6 (sau 6 ngày)...
   */
  intervalDays: number;
}

// =====================================================================
// CÁC KIỂU DỮ LIỆU CHO API SỐ 2: TẠO BÀI QUIZ (POST /api/srs/quiz-attempts)
// =====================================================================

/**
 * Gói dữ liệu gửi lên khi tạo bài Quiz: POST /api/srs/quiz-attempts
 */
export interface CreateQuizAttemptRequest {
  /**
   * Mảng ID thẻ từ vựng muốn đưa vào bài Quiz (lấy từ id của SrsItemDto).
   * Nếu truyền null hoặc không gửi, Backend sẽ tự động gom toàn bộ từ đến hạn (chế độ SrsReview).
   */
  itemIds?: string[] | null;

  /**
   * [Tương thích ngược] Mảng chứa cardIds cũ
   */
  cardIds?: string[];

  /**
   * Chế độ làm bài:
   * - "SrsReview": Ôn tập có tính điểm và cập nhật thuật toán SM-2 (cho các thẻ đến hạn)
   * - "Practice": Luyện tập tự do (cho thẻ chưa đến hạn hoặc làm bài lại)
   * Mặc định là "SrsReview"
   */
  attemptMode?: "SrsReview" | "Practice" | string;

  /**
   * Định dạng câu hỏi:
   * - "MC": Multiple Choice (Trắc nghiệm 4 lựa chọn)
   * Mặc định là "MC"
   */
  questionFormat?: "MC" | string;
}

/**
 * Một lựa chọn trả lời (ví dụ đáp án A, B, C hoặc D)
 */
export interface QuizChoiceDto {
  /**
   * Mã định danh của lựa chọn (ví dụ: "A", "B", "C", "D")
   */
  id: string;

  /**
   * Nội dung đáp án (ví dụ: "trường học", "công việc"...)
   */
  text: string;
}

/**
 * Một câu hỏi trắc nghiệm do AI (Backend) sinh ra
 */
export interface QuizQuestionDto {
  /**
   * ID duy nhất của câu hỏi (UUID).
   * BẮT BUỘC lưu lại để gửi kèm đáp án khi nộp bài ở API Submit!
   * Ví dụ: "e2f1c45b-a587-4099-9b68-4a2ee5bebf3e"
   */
  /** ID của câu hỏi theo chuẩn Swagger mới (POST /api/srs/quiz-attempts/{id}/submit) */
  questionId?: string;
  /** [Tương thích ngược] ID của câu hỏi */
  itemId: string;

  /**
   * Thứ tự câu hỏi trong đề thi (1, 2, 3...)
   */
  position: number;

  /**
   * Loại câu hỏi do AI tạo ra.
   * Ví dụ: "WORD_TO_MEANING_MCQ" (Hỏi từ tiếng Nhật -> Chọn nghĩa tiếng Việt)
   * hoặc "MEANING_TO_WORD_MCQ" (Cho nghĩa tiếng Việt -> Chọn từ tiếng Nhật)
   */
  questionType: string;

  /**
   * Nội dung câu hỏi hiển thị cho học viên đọc
   * Ví dụ: "学校 có nghĩa là gì trong tiếng Việt?"
   */
  prompt: string;

  /**
   * Cách đọc Hiragana/Furigana của từ nếu có (có thể là null)
   * Ví dụ: "がっこう"
   */
  reading?: string | null;

  /**
   * Danh sách các lựa chọn để học viên bấm (thường gồm 4 lựa chọn A, B, C, D)
   */
  choices: QuizChoiceDto[];

  /**
   * Thời điểm ôn tập tiếp theo sau khi cập nhật SM-2 (ISO 8601)
   */
  nextReviewAt?: string;
}

/**
 * Dữ liệu Backend trả về khi tạo bài Quiz thành công: POST /api/srs/quiz-attempts
 */
export interface QuizAttemptDto {
  /**
   * ID của lượt thi này (UUID).
   * CỰC KỲ QUAN TRỌNG: Dùng làm đường dẫn nộp bài /api/srs/quiz-attempts/{attemptId}/submit
   * Ví dụ: "f17312da-78a1-4705-9037-98ccba70dfb8"
   */
  attemptId: string;

  /**
   * Trạng thái bài thi lúc vừa tạo (thường là "InProgress" - Đang làm)
   */
  status: "InProgress" | "Completed" | string;

  /**
   * Chế độ làm bài đã chọn ("SrsReview" hoặc "Practice")
   */
  attemptMode: "SrsReview" | "Practice" | string;

  /**
   * Thời điểm bắt đầu tạo bài thi (ISO 8601)
   * Ví dụ: "2026-10-20T09:50:14.8996308+00:00"
   */
  startedAt: string;

  /**
   * Danh sách toàn bộ các câu hỏi trắc nghiệm của lượt thi này
   */
  questions: QuizQuestionDto[];
}

// =====================================================================
// CÁC KIỂU DỮ LIỆU CHO API SỐ 3: NỘP BÀI CHẤM ĐIỂM
// Endpoint: POST /api/srs/quiz-attempts/{attemptId}/submit
// Và GET /api/srs/quiz-attempts/{attemptId}/result
// =====================================================================

/**
 * Câu trả lời của học viên cho MỘT câu hỏi trắc nghiệm
 */
export interface QuizAnswerSubmissionDto {
  /**
   * ID của câu hỏi (lấy từ itemId của QuizQuestionDto)
   * Ví dụ: "e2f1c45b-a587-4099-9b68-4a2ee5bebf3e"
   */
  /** ID của câu hỏi theo chuẩn Swagger mới (POST /api/srs/quiz-attempts/{id}/submit) */
  questionId?: string;
  /** [Tương thích ngược] ID của câu hỏi */
  itemId: string;

  /**
   * ID của đáp án học viên chọn (ví dụ: "A", "B", "C" hoặc "D")
   */
  selectedOptionId: string;

  /**
   * Thời gian làm câu hỏi này tính bằng mili-giây (tùy chọn, không được âm)
   * Ví dụ: 3200 (tương đương 3.2 giây)
   */
  elapsedMs?: number | null;
}

/**
 * Gói hàng gửi lên khi nộp bài: POST /api/srs/quiz-attempts/{attemptId}/submit
 */
export interface SubmitQuizAttemptRequest {
  /**
   * Mảng chứa câu trả lời cho TẤT CẢ các câu hỏi của bài thi (không được gửi thiếu câu nào)
   */
  answers: QuizAnswerSubmissionDto[];
}

/**
 * Kết quả chấm điểm chi tiết cho MỘT câu hỏi
 */
/**
 * Gói tham số khi làm lại bài thi (POST /api/srs/quiz-attempts/{attemptId}/retry)
 */
/**
 * Phản hồi khi hủy bài thi: POST /api/srs/quiz-attempts/{id}/cancel
 */
export interface CancelQuizAttemptResponse {
  attemptId: string;
  status: "Abandoned" | string;
  message?: string;
}

export interface RetryQuizAttemptRequest {
  /**
   * Chế độ làm lại:
   * - "All": Làm lại toàn bộ câu hỏi (mặc định)
   * - "MistakesOnly": Chỉ làm lại các câu học viên đã trả lời sai
   */
  retryMode?: "All" | "MistakesOnly";
}

export interface QuizQuestionResultDto {
  /**
   * ID câu hỏi
   */
  /** ID của câu hỏi theo chuẩn Swagger mới (POST /api/srs/quiz-attempts/{id}/submit) */
  questionId?: string;
  /** [Tương thích ngược] ID của câu hỏi */
  itemId: string;

  /**
   * Thứ tự câu (1, 2, 3...)
   */
  position: number;

  /**
   * Loại câu hỏi
   */
  questionType: string;

  /**
   * Đề bài hiển thị
   */
  prompt: string;

  /**
   * Cách đọc Hiragana
   */
  reading?: string | null;

  /**
   * Đáp án mà học viên đã chọn (ví dụ: "D")
   */
  selectedOptionId: string;

  /**
   * Đáp án đúng thực sự do Backend chấm (ví dụ: "D")
   * ĐẾN BƯỚC NÀY BACKEND MỚI CÔNG BỐ ĐÁP ÁN ĐÚNG!
   */
  correctOptionId: string;

  /**
   * Trạng thái trả lời đúng hay sai (true = Đúng, false = Sai)
   */
  isCorrect: boolean;

  /**
   * Lời giải thích, nhận xét chi tiết của AI cho câu hỏi này
   * Ví dụ: "Bạn đã chọn đúng nghĩa của từ 学校."
   */
  feedback: string;

  /**
   * 4 Lựa chọn A, B, C, D để hiển thị lại xem câu nào đúng câu nào sai
   */
  choices: QuizChoiceDto[];
}

/**
 * Toàn bộ kết quả bài thi trả về sau khi Nộp bài thành công (HTTP 200)
 * Dùng cho cả:
 * - POST /api/srs/quiz-attempts/{attemptId}/submit
 * - GET  /api/srs/quiz-attempts/{attemptId}/result
 */
export interface SubmitQuizAttemptResponse {
  /**
   * Mã của bài thi vừa hoàn thành
   */
  attemptId: string;

  /**
   * Trạng thái bài thi (thường là "Completed" - Đã hoàn thành)
   */
  status: "Completed" | string;

  /**
   * Điểm số tổng kết (ví dụ: 100, 80, 50...)
   */
  score: number;

  /**
   * Tổng số câu hỏi trong đề thi (ví dụ: 3 câu)
   */
  totalQuestions: number;

  /**
   * Số câu học viên trả lời đúng (ví dụ: 3)
   */
  correctAnswers: number;

  /**
   * Thời điểm nộp bài hoàn thành (ISO 8601)
   */
  completedAt: string;

  /**
   * Danh sách kết quả chi tiết từng câu kèm đáp án đúng và feedback của AI
   */
  results: QuizQuestionResultDto[];
}

// =====================================================================
// CÁC KIỂU DỮ LIỆU CHO API SỐ 7: ĐĂNG KÝ TỪ VỰNG VÀO SRS (POST /api/srs/notes)
// =====================================================================

/**
 * Gói hàng gửi lên khi đăng ký từ vựng vào SRS: POST /api/srs/notes
 */
export interface EnrollNoteRequest {
  /**
   * Mã ID của bài học / từ vựng trích xuất từ video (GUID/UUID)
   * Ví dụ: "74000000-0000-0000-0000-000000000003"
   */
  learningUnitId: string;
}

/**
 * Dữ liệu Backend trả về khi đăng ký từ vựng thành công: POST /api/srs/notes
 */
export interface EnrollNoteResponse {
  /**
   * Mã Note trong hệ thống SRS (GUID/UUID)
   */
  noteId: string;

  /**
   * Mã Thẻ học tương ứng được tạo ra để ôn tập (GUID/UUID)
   */
  cardId: string;

  /**
   * Trạng thái của Note (Ví dụ: "Active")
   */
  status: string;

  /**
   * Thời điểm đến hạn ôn tập đầu tiên theo chuẩn ISO 8601
   */
  dueAt: string;

  /**
   * Cờ báo xem từ vựng này trước đó đã từng được lưu vào SRS chưa
   * true: Đã có sẵn trước đó
   * false: Vừa được lưu mới tinh
   */
  alreadyEnrolled: boolean;
}
