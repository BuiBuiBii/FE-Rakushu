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
