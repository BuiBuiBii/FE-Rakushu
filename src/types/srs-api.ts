/**
 * Kiểu dữ liệu (DTO) cho các API của hệ thống SRS (Spaced Repetition System)
 * Tương ứng với tài liệu Backend Swagger: /api/srs
 */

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
   * Mảng chứa các ID của thẻ muốn đưa vào bài Quiz (lấy từ cardId của API 1)
   * Ví dụ: ["76000000-0000-0000-0000-000000000003", ...]
   */
  cardIds: string[];

  /**
   * Chế độ làm bài:
   * - "SrsReview": Ôn tập có tính điểm và cập nhật thuật toán SM-2
   * - "Practice": Luyện tập tự do, không ảnh hưởng lịch ôn SM-2
   * Mặc định là "SrsReview"
   */
  attemptMode?: "SrsReview" | "Practice" | string;

  /**
   * Định dạng câu hỏi:
   * Hiện tại hỗ trợ "MC" (Multiple Choice - Trắc nghiệm 4 lựa chọn)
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
