/**
 * Kiểu dữ liệu (DTO) cho các API của hệ thống SRS (Spaced Repetition System)
 * Tương ứng với tài liệu Backend Swagger: /api/srs
 */

/**
 * Trạng thái học tập của thẻ từ vựng trong hệ thống SRS (chuẩn mới)
 */
export type SrsItemStatus = "Active" | "Suspended" | "Learning" | "Review" | "Ignored";

/**
 * Thống kê tổng hợp phục vụ hiển thị Dashboard / Header SRS: GET /api/srs/dashboard/metrics
 */
export interface SrsDashboardMetricsDto {
  /** Tổng số thẻ đến hạn cần ôn (dueTodayCount + overdueCount) */
  totalDueCount: number;
  /** Số thẻ đến hạn ôn tập trong ngày hôm nay */
  dueTodayCount: number;
  /** Số thẻ quá hạn từ các ngày trước chưa hoàn thành */
  overdueCount: number;
  /** Tổng số từ vựng đang hoạt động trong chu trình học (không tính Suspended/Ignored) */
  totalActiveWords: number;
  /** Tỷ lệ nhớ thực tế 30 ngày qua (%) */
  trueRetentionRate: number;
  /** Số lượt ôn tập đạt chất lượng (Quality >= 3) trong 30 ngày qua */
  successfulReviewsLast30Days: number;
  /** Tổng số lượt ôn tập đã thực hiện trong 30 ngày qua */
  totalReviewsLast30Days: number;
  /** Số lượng từ vựng cứng đầu / hay quên (Lapses >= 8 hoặc EF <= 1.3) */
  leechCount: number;
  /** Tỷ lệ từ thuần thục trên tổng số từ hoạt động (%) */
  masteryRate: number;
  /** Số từ đã chuyển vào trí nhớ dài hạn bền vững (Interval >= 21 ngày) */
  masteredWordsCount: number;
}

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
  | "Ignored"
  | SrsItemStatus;

/**
 * Gói dữ liệu gửi lên khi lưu một từ vựng vào Sổ tay cá nhân: POST /api/srs/items
 * Đã tách (decouple) khỏi video: chỉ cần truyền { meaningId: UUID }.
 */
export interface SaveSrsItemRequest {
  /** ID của nghĩa từ vựng (MeaningId - GUID/UUID) */
  meaningId: string;
}

/**
 * Tham số truy vấn khi lấy danh sách từ vựng: GET /api/srs/items
 */
export interface GetSrsItemsParams {
  /** Lọc theo trạng thái: Learning, Review, Due_today, Overdue, Suspended, Ignored, All */
  status?: SrsItemStatusFilter | SrsItemStatus | string;
  /** Chỉ lấy các từ đã đến hạn ôn tập (true/false) */
  dueOnly?: boolean;
  /** Trang hiện tại (phân trang) */
  page?: number;
  /** Số lượng bản ghi trên mỗi trang */
  pageSize?: number;
}

/**
 * Phụ đề song ngữ và vị trí token của từ vựng mục tiêu trong một ngữ cảnh video
 */
export interface FlashcardSubtitleContextDto {
  originalText?: string;
  translatedText?: string;
  startTokenIndex?: number;
  endTokenIndex?: number;
}

/**
 * Ngữ cảnh video thực tế nơi từ vựng xuất hiện (chuẩn mới videoContexts của GET /api/srs/items)
 */
export interface SrsVideoContextDto {
  /** ID của video (UUID) */
  videoId: string;
  /** Tiêu đề của video (ví dụ: 第4課 キックオフミーティング...) */
  videoTitle: string;
  /** Đường dẫn video trực tiếp (S3 pre-signed URL) */
  videoUrl: string;
  /** Ảnh đại diện của video (S3 pre-signed URL) */
  thumbnailUrl?: string;
  /** Thời gian bắt đầu phân đoạn (TimeSpan, ví dụ: "00:02:53.3800000") */
  startTime: string;
  /** Thời gian kết thúc phân đoạn (TimeSpan, ví dụ: "00:02:56.5590000") */
  endTime: string;
  /** Câu thoại tiếng Nhật gốc chứa từ vựng */
  originalSentence: string;
  /** Bản dịch tiếng Việt của câu thoại */
  translatedSentence: string;
  /** Vị trí bắt đầu của từ vựng trong câu (token index) */
  startTokenIndex: number;
  /** Vị trí kết thúc của từ vựng trong câu (token index) */
  endTokenIndex: number;
  /** ID phân đoạn phụ đề (TranscriptSegmentId - UUID) */
  transcriptSegmentId?: string;
  /** ID đơn vị bài học (LearningUnitId - UUID) */
  learningUnitId?: string;
  /** Tên nhân vật đối thoại */
  characterSpeaker?: string;
  speakerName?: string;
}

/**
 * Ngữ cảnh đa phương tiện video của thẻ trong phiên Flashcard (theo chuẩn Backend Swagger mới: FlashcardMediaContextDto)
 */
export interface FlashcardMediaContextDto {
  learningUnitId?: string;
  videoTitle?: string;
  videoUrl: string;
  startTime?: string | number;
  endTime?: string | number;
  originalSentence?: string;
  translatedSentence?: string;
  startTokenIndex?: number;
  endTokenIndex?: number;
  videoId?: string;
  thumbnailUrl?: string;
}

/**
 * Chuyển đổi định dạng thời gian TimeSpan (HH:mm:ss.fffffff) hoặc mm:ss sang số giây float
 * Ví dụ: "00:02:53.3800000" -> 173.38
 */
export function parseTimeSpanToSeconds(timeStr: string | number | undefined | null): number {
  if (timeStr === undefined || timeStr === null) return 0;
  if (typeof timeStr === "number") return timeStr;
  const str = String(timeStr).trim();
  if (!str) return 0;

  if (!str.includes(":")) {
    const val = parseFloat(str);
    return isNaN(val) ? 0 : val;
  }

  const parts = str.split(":");
  if (parts.length === 3) {
    const hours = parseFloat(parts[0]) || 0;
    const minutes = parseFloat(parts[1]) || 0;
    const seconds = parseFloat(parts[2]) || 0;
    return hours * 3600 + minutes * 60 + seconds;
  }
  if (parts.length === 2) {
    const minutes = parseFloat(parts[0]) || 0;
    const seconds = parseFloat(parts[1]) || 0;
    return minutes * 60 + seconds;
  }
  return 0;
}

/**
 * Ngữ cảnh video đính kèm theo thẻ từ vựng hoặc thẻ Flashcard (hỗ trợ đa video videoContexts)
 */
export interface FlashcardVideoContextDto {
  id?: string;
  videoId?: string;
  videoTitle?: string;
  title?: string;
  videoUrl: string;
  thumbnailUrl?: string;
  startTime?: number | string;
  endTime?: number | string;
  subtitle?: FlashcardSubtitleContextDto | null;
  originalSentence?: string | null;
  translatedSentence?: string | null;
  originalText?: string;
  translatedText?: string;
  startTokenIndex?: number;
  endTokenIndex?: number;
  characterSpeaker?: string;
  speakerName?: string;
  learningUnitId?: string;
  transcriptSegmentId?: string;
}

/**
 * DTO Thẻ từ vựng SRS theo đặc tả kỹ thuật chuẩn mới (GET /api/srs/items)
 */
export interface SrsItemDto {
  /** ID duy nhất của thẻ từ vựng (SrsItemId - GUID/UUID) */
  id: string;

  /** ID của nghĩa từ vựng (MeaningId - GUID/UUID, tách rời transcript) */
  meaningId?: string;

  /** ID của nghĩa tri thức tiếng Nhật liên kết (nếu có) */
  knowledgeMeaningId?: string;

  /** ID của câu thoại phụ đề gốc nơi học viên lưu từ (TranscriptSegmentId) */
  transcriptSegmentId?: string;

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

  /** Trạng thái học hiện tại: Active, Suspended, Learning, Review, Ignored, Due_today, Overdue */
  status: SrsItemStatus | string;

  /** Thời điểm đến hạn ôn tập (chuẩn ISO 8601) */
  dueAt: string;

  /** Khoảng cách ngày ôn tập theo thuật toán SM-2 */
  intervalDays?: number;

  /** Hệ số dễ dàng Easiness Factor (SM-2 EF, mặc định 2.5) */
  easinessFactor?: number;

  /** Số lần ôn tập thành công liên tiếp */
  repetitions?: number;

  /** Số lần bị quên / trả lời sai (Lapses) */
  lapses?: number;

  /** Thời điểm ôn tập gần nhất */
  lastReviewAt?: string | null;
  lastReviewedAt?: string | null;

  /** Thời điểm lưu từ vào sổ tay (chuẩn mới: "savedAt": "2026-10-16T02:30:00Z") */
  savedAt?: string;

  /** Thời điểm tạo thẻ */
  createdAt?: string;

  /** Thời điểm cập nhật thẻ */
  updatedAt?: string;

  /** Danh sách đa ngữ cảnh video thực tế nơi từ vựng xuất hiện (chuẩn mới GET /api/srs/items) */
  videoContexts?: SrsVideoContextDto[];

  /** Ngữ cảnh video đơn lẻ (tương thích ngược nếu backend trả cấu trúc cũ) */
  video?: FlashcardVideoContextDto | null;
  videoUrl?: string;
  videoTitle?: string;
  startTime?: number | string;
  endTime?: number | string;
  originalText?: string;
  translatedText?: string;
  startTokenIndex?: number;
  endTokenIndex?: number;
  characterSpeaker?: string;
  speakerName?: string;
}

/**
 * Mã lỗi chuẩn của hệ thống SRS (theo tài liệu kỹ thuật Backend)
 */
export const SrsErrorCode = {
  // 1. Sổ tay từ vựng (SAVED_ITEM & SRS)
  SAVED_ITEM_DUPLICATE_MEANING: "SAVED_ITEM.DUPLICATE_MEANING",
  SAVED_ITEM_ALREADY_EXISTS: "SAVED_ITEM.ALREADY_EXISTS",
  SAVED_ITEM_NOT_FOUND: "SAVED_ITEM.NOT_FOUND",
  SAVED_ITEM_MISSING_SEGMENT: "SAVED_ITEM.MISSING_TRANSCRIPT_SEGMENT",
  SAVED_ITEM_SEGMENT_NOT_FOUND: "SAVED_ITEM.TRANSCRIPT_SEGMENT_NOT_FOUND",
  SAVED_ITEM_MEANING_NOT_FOUND: "SAVED_ITEM.MEANING_NOT_FOUND",
  SAVED_ITEM_INVALID_STATUS: "SAVED_ITEM.INVALID_STATUS",
  SAVED_ITEM_ALREADY_SUSPENDED: "SAVED_ITEM.ALREADY_SUSPENDED",
  SAVED_ITEM_NOT_SUSPENDED: "SAVED_ITEM.NOT_SUSPENDED",
  ITEM_NOT_FOUND: "SRS.ITEM_NOT_FOUND",
  INVALID_STATUS: "SRS.INVALID_STATUS",
  ITEM_NOT_REVIEWABLE: "SRS.ITEM_NOT_REVIEWABLE",
  INVALID_ITEM_STATUS_TRANSITION: "SRS.INVALID_ITEM_STATUS_TRANSITION",
  ITEM_ALREADY_IGNORED: "SRS.ITEM_ALREADY_IGNORED",
  NO_DUE_ITEMS: "SRS.NO_DUE_ITEMS",

  // 2. Bài thi Quiz (QUIZ_ATTEMPT)
  QUIZ_ATTEMPT_ACTIVE_ATTEMPT_EXISTS: "QUIZ_ATTEMPT.ACTIVE_ATTEMPT_EXISTS",
  QUIZ_ATTEMPT_EXPIRED: "QUIZ_ATTEMPT.EXPIRED",
  QUIZ_ATTEMPT_NO_MISTAKES: "QUIZ_ATTEMPT.NO_MISTAKES",
  QUIZ_ATTEMPT_NOT_FOUND: "QUIZ_ATTEMPT.NOT_FOUND",
  QUIZ_ATTEMPT_NOT_COMPLETED: "QUIZ_ATTEMPT.ATTEMPT_NOT_COMPLETED",
  QUIZ_ATTEMPT_NO_MISTAKES_TO_RETRY: "QUIZ_ATTEMPT.NO_MISTAKES_TO_RETRY",
  QUIZ_ATTEMPT_INVALID_RETRY_MODE: "QUIZ_ATTEMPT.INVALID_RETRY_MODE",
  QUIZ_ATTEMPT_ALREADY_SUBMITTED: "QUIZ_ATTEMPT.ALREADY_SUBMITTED",
  QUIZ_ATTEMPT_ALREADY_CANCELLED: "QUIZ_ATTEMPT.ALREADY_CANCELLED",
  QUIZ_ATTEMPT_EMPTY_ITEMS: "QUIZ_ATTEMPT.EMPTY_ITEMS",

  // 3. Phiên học Thẻ ghi nhớ Flashcard (FLASHCARD_SESSION)
  FLASHCARD_SESSION_ACTIVE_SESSION_EXISTS: "FLASHCARD_SESSION.ACTIVE_SESSION_EXISTS",
  FLASHCARD_SESSION_NOT_FOUND: "FLASHCARD_SESSION.NOT_FOUND",
  FLASHCARD_SESSION_EXPIRED: "FLASHCARD_SESSION.EXPIRED",
  FLASHCARD_SESSION_INCOMPLETE_RATINGS: "FLASHCARD_SESSION.INCOMPLETE_RATINGS",
  FLASHCARD_SESSION_ALREADY_COMPLETED: "FLASHCARD_SESSION.ALREADY_COMPLETED",
  FLASHCARD_SESSION_ALREADY_CANCELLED: "FLASHCARD_SESSION.ALREADY_CANCELLED",
  FLASHCARD_SESSION_NOT_IN_PROGRESS: "FLASHCARD_SESSION.SESSION_NOT_IN_PROGRESS",
  FLASHCARD_SESSION_INVALID_RATING: "FLASHCARD_SESSION.INVALID_RATING",
  FLASHCARD_SESSION_EMPTY_ITEMS: "FLASHCARD_SESSION.EMPTY_ITEMS",

  // 4. Ngân hàng Đề thi (BANK_QUESTION)
  BANK_QUESTION_NOT_FOUND: "BANK_QUESTION.NOT_FOUND",
  BANK_QUESTION_ALREADY_EXISTS: "BANK_QUESTION.ALREADY_EXISTS",
  BANK_QUESTION_CHOICE_NOT_FOUND: "BANK_QUESTION.CHOICE_NOT_FOUND",
  BANK_QUESTION_INVALID_DIFFICULTY: "BANK_QUESTION.INVALID_DIFFICULTY",
  BANK_QUESTION_INVALID_CHOICES: "BANK_QUESTION.INVALID_CHOICES",
  BANK_QUESTION_INVALID_CORRECT_CHOICE: "BANK_QUESTION.INVALID_CORRECT_CHOICE",
  BANK_QUESTION_MEANING_NOT_FOUND: "BANK_QUESTION.MEANING_NOT_FOUND",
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
 * Các mã loại câu hỏi chuẩn của phân hệ SRS Quizzes & Bank Questions:
 * - Trắc nghiệm: WORD_TO_MEANING, MEANING_TO_WORD, FURIGANA_READING
 * - Gõ chữ (Writing/Typing): TYPE_READING, TYPE_MEANING
 */
export type SrsQuestionTypeCode =
  | "WORD_TO_MEANING"
  | "MEANING_TO_WORD"
  | "FURIGANA_READING"
  | "TYPE_READING"
  | "TYPE_MEANING"
  | string;

/**
 * Một câu hỏi trắc nghiệm hoặc gõ chữ do AI (Backend) sinh ra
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
   * Loại câu hỏi do Ngân hàng đề hoặc AI LLM Fallback tạo ra:
   * - Trắc nghiệm: "WORD_TO_MEANING", "MEANING_TO_WORD", "FURIGANA_READING"
   * - Gõ chữ: "TYPE_READING", "TYPE_MEANING"
   */
  questionType: SrsQuestionTypeCode;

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
   * Nếu câu hỏi dạng gõ chữ (Writing/Typing), mảng này có thể rỗng []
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
  status: "InProgress" | "Completed" | "Abandoned" | string;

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
 * Câu trả lời của học viên cho MỘT câu hỏi trắc nghiệm hoặc câu hỏi gõ chữ
 */
export interface QuizAnswerSubmissionDto {
  /** ID của câu hỏi theo chuẩn Swagger mới (POST /api/srs/quiz-attempts/{id}/submit) */
  questionId?: string;
  /** [Tương thích ngược] ID của câu hỏi */
  itemId: string;

  /**
   * ID của đáp án học viên chọn (ví dụ: "A", "B", "C", "D" hoặc nội dung chữ gõ vào)
   */
  selectedOptionId: string;

  /**
   * Nội dung câu trả lời gõ chữ (nếu là câu hỏi Writing / Typing)
   */
  textAnswer?: string | null;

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
 * Phản hồi khi hủy bài thi: POST /api/srs/quiz-attempts/{id}/cancel
 */
export interface CancelQuizAttemptResponse {
  attemptId: string;
  status: "Abandoned" | string;
  message?: string;
}

/**
 * Gói tham số khi làm lại bài thi (POST /api/srs/quiz-attempts/{attemptId}/retry)
 */
export interface RetryQuizAttemptRequest {
  /**
   * Chế độ làm lại:
   * - "All": Làm lại toàn bộ câu hỏi (mặc định)
   * - "MistakesOnly": Chỉ làm lại các câu học viên đã trả lời sai
   */
  retryMode?: "All" | "MistakesOnly";
}

export interface QuizQuestionResultDto {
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
   * Đáp án mà học viên đã chọn (ví dụ: "D" hoặc chuỗi gõ vào)
   */
  selectedOptionId: string;

  /**
   * Đáp án gõ chữ (nếu có)
   */
  textAnswer?: string | null;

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
   * Điểm chất lượng ghi nhớ SM-2 do Backend tính (1 - 5)
   */
  quality?: number;

  /**
   * Lời giải thích, nhận xét chi tiết của AI cho câu hỏi này
   * Ví dụ: "Bạn đã chọn đúng nghĩa của từ 学校."
   */
  feedback: string;

  /**
   * Giải thích mở rộng của câu hỏi (nếu Backend trả thêm trường explanation)
   */
  explanation?: string | null;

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
  totalItems?: number;

  /**
   * Số câu học viên trả lời đúng (ví dụ: 3)
   */
  correctAnswers: number;
  correctItems?: number;
  answeredItems?: number;

  /**
   * Thời điểm bắt đầu và nộp bài hoàn thành (ISO 8601)
   */
  startedAt?: string;
  completedAt: string;

  /**
   * Danh sách kết quả chi tiết từng câu kèm đáp án đúng và feedback của AI
   */
  results: QuizQuestionResultDto[];
  answers?: QuizQuestionResultDto[];
}

// =====================================================================
// CÁC KIỂU DỮ LIỆU CHO PHIÊN HỌC THẺ GHI NHỚ FLASHCARD (/api/srs/flashcard-sessions)
// =====================================================================

/**
 * Mức tự đánh giá của học viên trên thẻ Flashcard:
 * - "Forgot" -> Quality 1 (Quên hoàn toàn)
 * - "Hard"   -> Quality 3 (Nhớ khó khăn)
 * - "Easy"   -> Quality 5 (Nhớ trôi chảy)
 */
export type FlashcardRatingType = "Forgot" | "Hard" | "Easy";

/**
 * Gói dữ liệu khởi tạo phiên học thẻ Flashcard: POST /api/srs/flashcard-sessions
 */
export interface CreateFlashcardSessionRequest {
  /** Danh sách ID thẻ từ vựng trong sổ tay cần ôn tập */
  itemIds: string[];
}

/**
 * DTO thông tin 1 thẻ trong phiên học Flashcard kèm Video Context & Phụ đề song ngữ
 */
export interface FlashcardSessionCardDto {
  /** ID của thẻ trong phiên */
  id?: string;
  /** ID của thẻ từ vựng đã lưu trong sổ tay (SavedItemId - UUID) */
  savedItemId: string;
  /** ID nghĩa từ vựng (MeaningId) */
  meaningId?: string;
  /** Từ tiếng Nhật (Kanji / Kana) */
  expression: string;
  /** Cách đọc Hiragana / Furigana */
  reading?: string;
  /** Nghĩa tiếng Việt */
  meaning: string;
  /** Mô tả phụ / từ loại */
  description?: string;
  /** Trạng thái SRS hiện tại */
  status?: SrsItemStatus | string;
  /** Số lần ôn tập thành công liên tiếp */
  repetitions?: number;
  /** Chu kỳ ngày ôn tập hiện tại */
  intervalDays?: number;
  /** Hệ số dễ nhớ EF */
  easinessFactor?: number;
  /** Số lần quên */
  lapses?: number;
  /** Hạn ôn tập */
  dueAt?: string;

  /** Danh sách đa ngữ cảnh video động nơi từ vựng xuất hiện (chuẩn mới videoContexts) */
  videoContexts?: FlashcardVideoContextDto[];
  /** Thông tin video gốc nơi từ vựng xuất hiện (tương thích ngược) */
  video?: FlashcardVideoContextDto | null;
  /** URL phát video trực tiếp (nếu trả ở cấp phẳng) */
  videoUrl?: string;
  /** Mốc thời gian bắt đầu câu thoại (giây hoặc TimeSpan) */
  startTime?: number | string;
  /** Mốc thời gian kết thúc câu thoại (giây hoặc TimeSpan) */
  endTime?: number | string;

  /** Câu phụ đề gốc tiếng Nhật */
  originalText?: string;
  /** Câu phụ đề dịch tiếng Việt */
  translatedText?: string;
  /** Vị trí ký tự bắt đầu của từ vựng mục tiêu trong originalText */
  startTokenIndex?: number;
  /** Vị trí ký tự kết thúc của từ vựng mục tiêu trong originalText */
  endTokenIndex?: number;

  /** Kết quả tự đánh giá của học viên trong phiên (nếu đã đánh giá) */
  rating?: FlashcardRatingType | null;
}

/**
 * DTO Phiên học Thẻ ghi nhớ Flashcard:
 * Trả về từ POST /api/srs/flashcard-sessions và GET /api/srs/flashcard-sessions/{id}
 */
export interface FlashcardSessionDto {
  /** ID của phiên học (UUID) */
  id?: string;
  /** ID của phiên học (bí danh chuẩn) */
  sessionId: string;
  /** Trạng thái phiên học: InProgress, Completed, Abandoned */
  status: "InProgress" | "Completed" | "Abandoned" | string;
  /** Thời điểm bắt đầu phiên (ISO 8601) */
  startedAt: string;
  /** Thời điểm hết hạn phiên (startedAt + 1 giờ) */
  expiresAt?: string;
  /** Thời điểm hoàn thành phiên */
  completedAt?: string | null;
  /** Danh sách thẻ từ vựng kèm ngữ cảnh video trong phiên */
  cards: FlashcardSessionCardDto[];
  /** Bí danh tương thích nếu Backend trả về trường items thay vì cards */
  items?: FlashcardSessionCardDto[];
}

/**
 * Đánh giá của học viên cho 1 thẻ trong phiên Flashcard
 */
export interface FlashcardRatingItemDto {
  /** ID của thẻ từ vựng trong sổ tay (UUID) */
  savedItemId: string;
  /** Mức độ nhớ: "Forgot" (Q1) | "Hard" (Q3) | "Easy" (Q5) */
  rating: FlashcardRatingType;
}

/**
 * Gói dữ liệu nộp kết quả tự đánh giá phiên Flashcard:
 * POST /api/srs/flashcard-sessions/{id}/submit
 */
export interface SubmitFlashcardSessionRequest {
  ratings: FlashcardRatingItemDto[];
}

/**
 * Phản hồi sau khi nộp kết quả phiên Flashcard thành công
 */
/**
 * Kết quả chi tiết của từng từ vựng sau khi submit phiên Flashcard
 */
export interface FlashcardItemResultDto {
  savedItemId: string;
  expression: string;
  rating: string;
  quality: number;
  intervalDays: number;
  repetitions: number;
  nextDueAt: string;
  newStatus: string;
}

/**
 * Phản hồi chi tiết sau khi nộp kết quả phiên Flashcard thành công
 * Khớp hoàn toàn với Backend FlashcardSessionResultDto
 */
export interface FlashcardSessionResultDto {
  sessionId: string;
  status: string;
  completedAt: string;
  totalItems: number;
  forgotCount: number;
  hardCount: number;
  easyCount: number;
  results: FlashcardItemResultDto[];
}

export interface SubmitFlashcardSessionResponse {
  sessionId: string;
  status: "Completed" | string;
  completedAt?: string;
  totalReviewed?: number;
  totalItems?: number;
  forgotCount?: number;
  hardCount?: number;
  easyCount?: number;
  results?: FlashcardItemResultDto[];
  updatedItems?: SrsItemDto[];
  message?: string;
}

/**
 * Phản hồi khi hủy phiên học Flashcard dở dang:
 * POST /api/srs/flashcard-sessions/{id}/cancel
 */
export interface CancelFlashcardSessionResponse {
  sessionId: string;
  status: "Abandoned" | string;
  message?: string;
}

// =====================================================================
// CÁC KIỂU DỮ LIỆU CHO NGÂN HÀNG ĐỀ THI (/api/srs/bank-questions)
// =====================================================================

export interface BankQuestionDto {
  id: string;
  knowledgeMeaningId: string;
  questionTypeId: string;
  prompt: string;
  choices: QuizChoiceDto[];
  correctChoiceId: string;
  explanation?: string;
  difficulty?: string | number;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateBankQuestionRequest {
  knowledgeMeaningId: string;
  questionTypeId: string;
  prompt: string;
  choices: QuizChoiceDto[];
  correctChoiceId: string;
  explanation?: string;
  difficulty?: string | number;
  isActive?: boolean;
}

export type UpdateBankQuestionRequest = Partial<CreateBankQuestionRequest>;

export interface GetBankQuestionsParams {
  meaningId?: string;
  questionTypeId?: string;
  difficulty?: string | number;
  isActive?: boolean;
  page?: number;
  pageSize?: number;
}

export interface UpdateBankQuestionStatusRequest {
  isActive: boolean;
}

// =====================================================================
// CÁC KIỂU DỮ LIỆU TƯƠNG THÍCH NGƯỢC: ĐĂNG KÝ TỪ VỰNG VÀO SRS (POST /api/srs/notes)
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
