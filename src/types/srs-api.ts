/**
 * Kiểu dữ liệu (DTO) cho các API của hệ thống SRS (Spaced Repetition System)
 * Tương ứng với tài liệu Backend Swagger: /api/srs
 */

/**
 * Thống kê tổng hợp phục vụ hiển thị Dashboard / Header SRS: GET /api/srs/schedules/metrics
 * Backend Swagger: SrsDashboardMetricsDto
 */
export interface SrsDashboardMetricsDto {
  /** Tổng số thẻ đến hạn cần ôn (dueTodayCount + overdueCount) */
  totalDueCount: number;
  /** Số thẻ đến hạn ôn tập trong ngày hôm nay */
  dueTodayCount: number;
  /** Số thẻ quá hạn từ các ngày trước chưa hoàn thành */
  overdueCount: number;
  /** Tổng số từ vựng đang hoạt động trong chu trình học (không tính isActive = false) */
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

/** Alias chuẩn SRS 2.0 cho GET /api/srs/schedules/metrics */
export type SrsScheduleMetricsDto = SrsDashboardMetricsDto;

/**
 * Nhật ký từng lượt ôn tập SM-2 (Audit Log) trong SavedItemScheduleDto
 * Backend Swagger: ScheduleDetailHistoryDto
 */
export interface ScheduleDetailHistoryDto {
  reviewNumber: number;
  reviewedAt: string;
  quality: number;
  intervalDays: number;
  easinessFactor: number;
  repetitions: number;
  lapses: number;
  quizAttemptId?: string | null;
  flashcardSessionId?: string | null;
}

/**
 * Nhật ký từng lần tự động dời hạn ôn nhờ nghe lặp lại trong video
 * Backend Swagger: ImmersionBoostHistoryDto
 */
export interface ImmersionBoostHistoryDto {
  id: string;
  adjustmentType: "OverdueRescue" | "DueTodayBonus" | string;
  bonusDays: number;
  previousDueAt: string;
  newDueAt: string;
  boostNumber: number;
  encounterCountInWindow: number;
  boostedAt: string;
}

/**
 * Thông số lịch trình SM-2 hiện tại & lịch sử ôn tập của 1 từ vựng
 * Trả về từ GET /api/srs/schedules/{savedItemId} (Backend Swagger: SavedItemScheduleDto)
 */
export interface SavedItemScheduleDto {
  savedItemId: string;
  dueAt?: string | null;
  currentIntervalDays: number;
  currentEasinessFactor: number;
  currentRepetitions: number;
  currentLapses: number;
  reviewHistory?: ScheduleDetailHistoryDto[] | null;
  lastImmersionBoostAt?: string | null;
  consecutivePassiveBoosts?: number;
  maxConsecutivePassiveBoosts?: number;
  boostHistory?: ImmersionBoostHistoryDto[] | null;
}

/**
 * Gói dữ liệu gửi lên khi lưu một từ vựng vào Sổ tay cá nhân: POST /api/srs/saved-items
 * Đã tách (decouple) khỏi video: chỉ cần truyền { meaningId: UUID }.
 * Backend Swagger: SaveSrsItemRequestDto -> 201 Created trả về UUID (string).
 */
export interface SaveSrsItemRequest {
  /** ID của nghĩa từ vựng (MeaningId - GUID/UUID) */
  meaningId: string;
}

/** Alias chuẩn SRS 2.0 cho SaveSrsItemRequestDto */
export type CreateSavedItemRequest = SaveSrsItemRequest;

/**
 * Tham số truy vấn chuẩn SRS 2.0 khi lấy danh sách từ vựng: GET /api/srs/saved-items
 */
export interface GetSavedItemsParams {
  /** Lọc theo trạng thái kích hoạt ôn tập (true = đang học, false = tạm ngưng) */
  isActive?: boolean;
  /** Chỉ lấy các từ đã đến hạn ôn tập (true/false) */
  dueOnly?: boolean;
  /** Bộ lọc nhóm từ theo Backend: 'all' | 'due' | 'leech' | 'mastered' | 'learning' | 'paused' */
  filter?: "all" | "due" | "leech" | "mastered" | "learning" | "paused" | string;
  /** Lọc theo cấp độ JLPT: 'N5' | 'N4' | 'N3' | 'N2' | 'N1' */
  level?: "N5" | "N4" | "N3" | "N2" | "N1" | string;
  /** Alias của level theo chuẩn server-side filter: 'N5' | 'N4' | 'N3' | 'N2' | 'N1' */
  jlptLevel?: "N5" | "N4" | "N3" | "N2" | "N1" | string;
  /** Lọc theo loại kiến thức: 'Word' | 'Collocation' | 'Grammar' | 'Terminology' | 'ProperNoun' */
  knowledgeType?: "Word" | "Collocation" | "Grammar" | "Terminology" | "ProperNoun" | string;
  /** Lọc theo trạng thái: 'Mastered' (Thành thạo) | 'Saved' (Đã lưu) */
  status?: "Mastered" | "Saved" | string;
  /** Từ khóa tìm kiếm (Kanji, Hiragana, Tiếng Việt) */
  search?: string;
  /** Lọc các từ đến hạn vào ngày cụ thể (yyyy-MM-dd) */
  dueDate?: string;
  /** Múi giờ IANA để tính ranh giới ngày (mặc định Asia/Ho_Chi_Minh) */
  timeZone?: string;
  /** Sắp xếp theo: 'saved' | 'due' | 'leech' | 'alphabetical' | 'interval' */
  sortBy?: "saved" | "due" | "leech" | "alphabetical" | "interval" | string;
  /** Hướng sắp xếp: 'asc' (tăng dần) | 'desc' (giảm dần) */
  sortOrder?: "asc" | "desc";
  /** Trang hiện tại (phân trang) */
  page?: number;
  /** Số lượng bản ghi trên mỗi trang */
  pageSize?: number;
}

/**
 * Phản hồi phân trang chuẩn từ GET /api/srs/saved-items (Backend: PaginatedList<SavedItemSummaryDto>)
 */
export interface PaginatedSavedItemsResponse {
  items: SrsItemDto[];
  pageNumber: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

/**
 * DTO bản ghi tóm tắt từ vựng trả về từ GET /api/srs/saved-items (Backend Swagger: SavedItemSummaryDto)
 * Danh sách nhẹ (không chứa videoContexts); muốn lấy ngữ cảnh video chi tiết gọi GET /api/srs/saved-items/{id}.
 */
export interface SavedItemSummaryDto {
  id: string;
  meaningId: string;
  expression?: string | null;
  reading?: string | null;
  meaning?: string | null;
  isActive: boolean;
  dueAt?: string | null;
  savedAt: string;
  isRevoked: boolean;
  isKnowledgeUnitActive?: boolean;
  /** Cấp độ JLPT từ knowledge.proficiency_levels: N5 | N4 | N3 | N2 | N1 */
  jlptLevel?: "N5" | "N4" | "N3" | "N2" | "N1" | string | null;
  /** Loại kiến thức từ knowledge.knowledge_units: Word | Collocation | Grammar | Terminology | ProperNoun */
  knowledgeType?: "Word" | "Collocation" | "Grammar" | "Terminology" | "ProperNoun" | string | null;
  /** Trạng thái tính toán SM-2 theo độ phủ: Mastered (Thành thạo >= 21 ngày) | Saved (Đã lưu < 21 ngày) */
  status?: "Mastered" | "Saved" | string | null;
  /** Số lần quên / trả lời sai (Lapses) */
  lapses?: number;
  /** Hệ số dễ dàng Easiness Factor (SM-2 EF, mặc định 2.5) */
  easinessFactor?: number;
  /** Khoảng cách ngày ôn tập theo thuật toán SM-2 */
  intervalDays?: number;
  /** Số lần ôn tập thành công liên tiếp (Repetitions) */
  repetitions?: number;
  /** Số lần tiếp xúc hiệu lực trong video 7 ngày qua (Natural Immersion Exposure - Case 2) */
  recentEncounterCount?: number;
  /** Cờ tính sẵn từ Backend: đã thành thạo (intervalDays >= 21 hoặc status === 'Mastered') */
  isMastered?: boolean;
}

/**
 * DTO từng ô trong Ma trận độ phủ 5x5: GET /api/srs/statistics/coverage
 * Khớp 1-1 với truy vấn SQL: GROUP BY pl.code, ku.knowledge_type
 */
export interface CoverageMatrixCellDto {
  jlptLevel: "N5" | "N4" | "N3" | "N2" | "N1";
  knowledgeType: "Word" | "Collocation" | "Grammar" | "Terminology" | "ProperNoun";
  totalSaved: number;
  masteredCount: number;
  masteryPercentage: number;
}

/**
 * DTO tổng hợp độ phủ kiến thức trả về từ GET /api/srs/statistics/coverage
 */
export interface SrsCoverageStatisticsDto {
  totalSaved: number;
  totalMastered: number;
  overallMasteryRate: number;
  matrix: CoverageMatrixCellDto[];
  byLevel: Array<{
    level: "N5" | "N4" | "N3" | "N2" | "N1";
    totalSaved: number;
    masteredCount: number;
    masteryRate: number;
  }>;
  byType: Array<{
    type: "Word" | "Collocation" | "Grammar" | "Terminology" | "ProperNoun";
    typeName: string;
    totalSaved: number;
    masteredCount: number;
    masteryRate: number;
  }>;
  unclassifiedSaved?: number;
  unclassifiedMastered?: number;
}

export type QuestionAnswerMode = "MultipleChoice" | "Typing";
export type QuestionSrsStage = "Recognition" | "Contextual" | "Production";

/**
 * DTO dạng câu hỏi ôn tập trả về từ Backend: GET /api/srs/question-types
 */
export interface SrsQuestionTypeDto {
  id: string;
  code: string;
  name: string;
  description: string | null;
  expectedDurationSeconds: number;
  answerMode?: QuestionAnswerMode;
  srsStage?: QuestionSrsStage;
  isActive: boolean;
  questionCount?: number;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface GetQuestionTypesParams {
  includeInactive?: boolean;
  searchTerm?: string;
}

export interface CreateQuestionTypePayload {
  code: string;
  name: string;
  description?: string | null;
  expectedDurationSeconds: number;
  isActive: boolean;
  answerMode: QuestionAnswerMode;
  srsStage: QuestionSrsStage;
}

export interface UpdateQuestionTypePayload {
  name: string;
  description?: string | null;
  expectedDurationSeconds: number;
  isActive: boolean;
  answerMode?: QuestionAnswerMode;
  srsStage?: QuestionSrsStage;
}

/**
 * DTO chi tiết từ vựng kèm đa ngữ cảnh video thực tế (AWS S3 Presigned URLs)
 * Trả về từ GET /api/srs/saved-items/{id} (Backend Swagger: SavedItemDetailDto)
 */
export interface SavedItemDetailDto {
  id: string;
  meaningId: string;
  expression?: string | null;
  reading?: string | null;
  meaning?: string | null;
  isActive: boolean;
  savedAt: string;
  videoContexts?: SrsVideoContextDto[] | null;
  isRevoked: boolean;
  isKnowledgeUnitActive?: boolean;
}

/**
 * Gói dữ liệu bật/tắt trạng thái học tập từ vựng: PUT /api/srs/saved-items/{id}
 * Backend Swagger: ToggleSavedItemActiveRequestDto -> 204 No Content
 */
export interface ToggleSavedItemActiveRequest {
  isActive: boolean;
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
  videoUrl?: string | null;
  startTime?: string | number;
  endTime?: string | number;
  originalSentence?: string;
  translatedSentence?: string;
  startTokenIndex?: number;
  endTokenIndex?: number;
  videoId?: string | null;
  transcriptSegmentId?: string | null;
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
  videoId?: string | null;
  videoTitle?: string;
  title?: string;
  videoUrl?: string | null;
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
  transcriptSegmentId?: string | null;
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

  /** Trạng thái kích hoạt ôn tập trên SRS 2.0 (true = đang học, false = tạm ngưng) */
  isActive?: boolean;

  /** Cờ đánh dấu từ vựng đã bị thu hồi từ kho tri thức (SRS 2.0) */
  isRevoked?: boolean;

  /** Trạng thái hoạt động của KnowledgeUnit cha (false = tạm ẩn vì chưa đủ câu hỏi hoặc bị curator tắt) */
  isKnowledgeUnitActive?: boolean;

  /** Thời điểm đến hạn ôn tập (chuẩn ISO 8601) */
  dueAt: string;

  /** Khoảng cách ngày ôn tập theo thuật toán SM-2 (từ schedule detail) */
  intervalDays?: number;

  /** Hệ số dễ dàng Easiness Factor (SM-2 EF, mặc định 2.5) */
  easinessFactor?: number;

  /** Số lần ôn tập thành công liên tiếp */
  repetitions?: number;

  /** Số lần bị quên / trả lời sai (Lapses) */
  lapses?: number;

  /** Thời điểm lưu từ vào sổ tay */
  savedAt?: string;

  /** Cấp độ JLPT từ knowledge.proficiency_levels (N5..N1) */
  jlptLevel?: "N5" | "N4" | "N3" | "N2" | "N1" | string;

  /** Phân loại kiến thức (Word, Collocation, Grammar, Terminology, ProperNoun) */
  knowledgeType?: "Word" | "Collocation" | "Grammar" | "Terminology" | "ProperNoun" | string;

  /** Trạng thái tính toán SM-2: Mastered, Learning, Due, Leech, New */
  status?: "Mastered" | "Learning" | "Due" | "Leech" | "New" | string;

  /** Cờ tính sẵn từ Backend: đã thành thạo (intervalDays >= 21 hoặc status === 'Mastered') */
  isMastered?: boolean;

  /** Danh sách đa ngữ cảnh video thực tế nơi từ vựng xuất hiện (chỉ có trên GET /api/srs/saved-items/{id}) */
  videoContexts?: SrsVideoContextDto[];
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
  QUIZ_ATTEMPT_NOT_FOUND: "QUIZ_ATTEMPT.NOT_FOUND",
  QUIZ_ATTEMPT_ATTEMPT_NOT_COMPLETED: "QUIZ_ATTEMPT.ATTEMPT_NOT_COMPLETED",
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

// =====================================================================
// CÁC KIỂU DỮ LIỆU CHO QUIZ & ATTEMPT (SRS 2.0)
// Endpoints: POST /api/srs/quizzes, GET /api/srs/attempts, GET /api/srs/attempts/{attemptId}
// =====================================================================

/**
 * (SRS 2.0) Gói dữ liệu gửi lên khi tạo bài Quiz: POST /api/srs/quizzes
 * Backend để additionalProperties: false -> CHỈ gửi itemIds và mode.
 */
export interface CreateQuizRequest {
  /**
   * Mảng ID từ vựng (SavedItemId) muốn đưa vào bài Quiz.
   * Nếu truyền null hoặc không gửi, Backend sẽ tự động gom toàn bộ từ đến hạn.
   */
  itemIds?: string[] | null;

  /**
   * Chế độ làm bài:
   * - "SrsReview": Ôn tập có tính điểm và cập nhật thuật toán SM-2 (cho các thẻ đến hạn)
   * - "Cramming": Luyện tập tự do không ảnh hưởng SM-2
   */
  mode?: "SrsReview" | "Cramming" | string | null;

  /**
   * Cờ báo hủy phiên InProgress cũ nếu có để tạo phiên mới ngay lập tức (mặc định false).
   */
  discardActive?: boolean;
}

/**
 * (SRS 2.0) Bản tóm tắt từ vựng bị bỏ qua khi tạo Quiz do ngân hàng câu hỏi chưa có bài
 */
export interface SkippedItemDto {
  expression: string;
  reading?: string | null;
}

/**
 * (SRS 2.0) Kết quả trả về trực tiếp từ POST /api/srs/quizzes
 */
export interface CreateQuizResponseDto {
  attemptId: string;
  skippedItems?: SkippedItemDto[];
}

/**
 * (SRS 2.0) Tham số truy vấn danh sách lượt làm Quiz: GET /api/srs/attempts
 */
export interface GetQuizAttemptsParams {
  status?: SrsSessionStatus | string;
  pageNumber?: number;
  pageSize?: number;
}

/**
 * (SRS 2.0) Bản tóm tắt một lượt làm Quiz trong danh sách phân trang
 */
export interface QuizAttemptSummaryDto {
  id: string;
  mode?: string | null;
  status?: SrsSessionStatus | string | null;
  score?: number | null;
  totalItems: number;
  answeredItems: number;
  correctItems?: number | null;
  createdAt: string;
  expiresAt: string;
  completedAt?: string | null;
  isEvaluated: boolean;
}

/**
 * (SRS 2.0) Phản hồi phân trang từ GET /api/srs/attempts
 */
export interface QuizAttemptPaginatedList {
  items: QuizAttemptSummaryDto[];
  pageNumber: number;
  totalPages: number;
  totalCount: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

/**
 * (SRS 2.0) Siêu dữ liệu ngữ cảnh video/media gắn với câu hỏi đa phương thức
 */
export interface QuestionMediaMetadataDto {
  startTime?: number | null;
  endTime?: number | null;
  segmentId?: string | null;
  videoId?: string | null;
  videoTitle?: string | null;
  targetWord?: string | null;
  reading?: string | null;
  fullSentence?: string | null;
  clozeSentence?: string | null;
  vietnameseSub?: string | null;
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
 * Một câu hỏi trắc nghiệm, điền từ hoặc đa phương thức trong bài Quiz (SRS 2.0)
 */
export interface QuizQuestionDto {
  /** ID của quiz item gắn với câu hỏi (khóa định danh trong Attempt Detail: quizItemId) */
  itemId: string;

  /** (SRS 2.0) ID của câu hỏi gốc trong Ngân hàng đề (BankQuestionId - UUID) */
  bankQuestionId?: string | null;

  /** (SRS 2.0) ID của từ vựng đã lưu trong sổ tay (SavedItemId - UUID) */
  savedItemId?: string | null;

  /** (SRS 2.0) Thứ tự câu hỏi trong đề thi (1, 2, 3...) */
  sequence: number;

  /**
   * Loại câu hỏi do Ngân hàng đề hoặc AI LLM Fallback tạo ra
   */
  questionType?: SrsQuestionTypeCode | null;
  questionTypeName?: string | null;

  /** (SRS 2.0) Nội dung câu hỏi hiển thị cho học viên đọc */
  question?: string | null;

  /**
   * Danh sách các lựa chọn để học viên bấm (luôn được chuẩn hóa thành mảng, rỗng nếu là câu gõ chữ)
   */
  choices: QuizChoiceDto[];

  /** (SRS 2.0) Đáp án học viên đã lưu gần nhất cho câu hỏi này */
  selectedAnswer?: string | null;

  /** (SRS 2.0) Thời gian học viên đã dành cho câu hỏi này (ms) */
  timeSpentMs?: number;

  /** (SRS 2.0) Đáp án đúng & chấm điểm (ẩn khi status === "InProgress") */
  correctAnswer?: string | null;
  isCorrect?: boolean | null;
  quality?: number | null;
  feedback?: string | null;
  explanation?: string | null;

  /** (SRS 2.0) Thông tin đa phương thức (Audio / Image / Video clip) */
  mediaType?: "NONE" | "AUDIO" | "IMAGE" | "VIDEO" | string | null;
  mediaUrl?: string | null;
  mediaMetadata?: QuestionMediaMetadataDto | null;
  /** Kiểu trả lời cấu hình từ QuestionType (MultipleChoice | Typing) */
  answerMode?: QuestionAnswerMode | null;
}

/**
 * (SRS 2.0) Chi tiết lượt thi trả về từ GET /api/srs/attempts/{attemptId}
 */
export interface QuizAttemptDetailDto {
  id: string;
  quizId?: string | null;
  mode?: string | null;
  status?: SrsSessionStatus | string | null;
  score?: number | null;
  totalItems: number;
  answeredItems: number;
  correctItems?: number | null;
  createdAt: string;
  expiresAt: string;
  completedAt?: string | null;
  isEvaluated: boolean;
  questions: QuizQuestionDto[];
  skippedItems?: SkippedItemDto[];
}

export type QuizAttemptDto = QuizAttemptDetailDto;

// =====================================================================
// CÁC KIỂU DỮ LIỆU CHO LÀM BÀI, CHẤM ĐIỂM, KẾT QUẢ & RETRY QUIZ (SRS 2.0)
// Endpoints:
// - POST  /api/srs/attempts/{attemptId}/details
// - PUT   /api/srs/attempts/{attemptId}/details/{detailId}
// - PATCH /api/srs/attempts/{attemptId}/submit
// - GET   /api/srs/attempts/{attemptId}/result
// - POST  /api/srs/quizzes/{quizId}/retry
// - DELETE /api/srs/attempts/{attemptId}
// =====================================================================

/**
 * (SRS 2.0) Payload lưu câu trả lời lần đầu cho một câu hỏi:
 * POST /api/srs/attempts/{attemptId}/details
 * Backend để additionalProperties: false -> CHỈ gửi quizItemId, selectedAnswer, timeSpentMs.
 */
export interface CreateAttemptDetailRequest {
  quizItemId: string;
  selectedAnswer?: string | null;
  timeSpentMs: number;
}

/**
 * (SRS 2.0) Payload cập nhật lại đáp án đã lưu:
 * PUT /api/srs/attempts/{attemptId}/details/{detailId}
 * Backend để additionalProperties: false -> CHỈ gửi selectedAnswer, timeSpentMs.
 */
export interface UpdateAttemptDetailRequest {
  selectedAnswer?: string | null;
  timeSpentMs: number;
}

/**
 * (SRS 2.0) Kết quả từng câu trả lời trong GET /api/srs/attempts/{attemptId}/result
 */
export interface QuizAnswerResultDto {
  itemId: string;
  bankQuestionId?: string | null;
  savedItemId?: string | null;
  sequence: number;
  question?: string | null;
  choices?: QuizChoiceDto[] | null;
  selectedAnswer?: string | null;
  correctAnswer?: string | null;
  isCorrect: boolean;
  timeSpentMs: number;
  quality: number;
  feedback?: string | null;
  explanation?: string | null;
  questionType?: SrsQuestionTypeCode | null;
  questionTypeName?: string | null;
  mediaType?: "NONE" | "AUDIO" | "IMAGE" | "VIDEO" | string | null;
  mediaUrl?: string | null;
  mediaMetadata?: QuestionMediaMetadataDto | null;
  answerMode?: QuestionAnswerMode | null;
}

/**
 * (SRS 2.0) Kết quả tổng hợp lượt thi từ GET /api/srs/attempts/{attemptId}/result
 */
export interface QuizAttemptResultDto {
  id: string;
  quizId: string;
  mode?: string | null;
  status?: SrsSessionStatus | string | null;
  score: number;
  totalItems: number;
  answeredItems: number;
  correctItems: number;
  createdAt: string;
  completedAt?: string | null;
  isEvaluated: boolean;
  answers?: QuizAnswerResultDto[] | null;
}

// =====================================================================
// CÁC KIỂU DỮ LIỆU CHO PHIÊN HỌC THẺ GHI NHỚ FLASHCARD (/api/srs/flashcard-sessions)
// =====================================================================

/**
 * Trạng thái chuẩn hóa của Phiên học Flashcard & Quiz Attempt trong SRS 2.0:
 * - InProgress (0): Đang diễn ra
 * - Completed (1): Đã hoàn thành nộp bài
 * - Expired (2): Hết hạn (24 giờ)
 * - Canceled (3): Người học chủ động hủy (thay thế hoàn toàn trạng thái Abandoned cũ)
 */
export type SrsSessionStatus = "InProgress" | "Completed" | "Expired" | "Canceled";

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
  /** (SRS 2.0) Cờ giải phóng/hủy phiên học dở dang cũ để tạo ngay phiên mới */
  discardActive?: boolean;
}

/**
 * Tham số truy vấn danh sách phiên học Flashcard: GET /api/srs/flashcard-sessions
 */
export interface GetFlashcardSessionsParams {
  status?: SrsSessionStatus | string;
  pageNumber?: number;
  pageSize?: number;
}

/**
 * DTO tóm tắt 1 phiên học Flashcard trong danh sách phân trang
 * Backend Swagger: FlashcardSessionSummaryDto
 */
export interface FlashcardSessionSummaryDto {
  id: string;
  status?: SrsSessionStatus | string | null;
  totalItems: number;
  completedItems: number;
  createdAt: string;
  expiresAt: string;
  completedAt?: string | null;
}

/**
 * Danh sách phân trang phiên học Flashcard: GET /api/srs/flashcard-sessions
 * Backend Swagger: FlashcardSessionSummaryDtoPaginatedList
 */
export interface FlashcardSessionPaginatedList {
  items: FlashcardSessionSummaryDto[];
  pageNumber: number;
  totalPages: number;
  totalCount: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

/**
 * DTO thông tin 1 thẻ trong phiên học Flashcard kèm Video Context & Phụ đề song ngữ
 */
export interface FlashcardSessionCardDto {
  /** ID của thẻ trong phiên */
  id?: string;
  /** ID bản ghi đánh giá flashcard_session_item (chỉ có sau khi học viên đã chấm điểm thẻ này - SRS 2.0) */
  itemId?: string | null;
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
  status?: string;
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
  /** Thời điểm học viên đánh giá thẻ này (ISO 8601 - SRS 2.0) */
  reviewedAt?: string | null;
}

/**
 * DTO Phiên học Thẻ ghi nhớ Flashcard (Backend Swagger: FlashcardSessionDetailDto)
 * Trả về từ GET /api/srs/flashcard-sessions/{sessionId}
 */
export interface FlashcardSessionDto {
  /** ID của phiên học (UUID) */
  id?: string;
  /** ID của phiên học (bí danh chuẩn) */
  sessionId: string;
  /** Trạng thái phiên học chuẩn SRS 2.0: InProgress, Completed, Expired, Canceled */
  status: SrsSessionStatus | string;
  /** Thời điểm tạo phiên (ISO 8601) */
  createdAt?: string;
  /** Thời điểm bắt đầu phiên (ISO 8601) */
  startedAt: string;
  /** Thời điểm hết hạn phiên (createdAt + 1 giờ) */
  expiresAt?: string;
  /** Thời điểm hoàn thành phiên */
  completedAt?: string | null;
  /** Tổng số thẻ trong phiên */
  totalItems?: number;
  /** Danh sách thẻ từ vựng kèm ngữ cảnh video trong phiên */
  cards: FlashcardSessionCardDto[];
  /** Bí danh tương thích nếu Backend trả về trường items thay vì cards */
  items?: FlashcardSessionCardDto[];
  /** Danh sách từ vựng bị tạm bỏ qua do chưa có phân đoạn video nào người học từng nghe */
  skippedItems?: SkippedItemDto[];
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
 * Gói dữ liệu chấm điểm lần đầu 1 thẻ Flashcard (On-Demand Rating):
 * POST /api/srs/flashcard-sessions/{sessionId}/items
 * Backend Swagger: CreateFlashcardSessionItemRequestDto -> 201 Created trả về itemId (UUID)
 */
export type CreateFlashcardSessionItemRequest = FlashcardRatingItemDto;

/**
 * Gói dữ liệu sửa lại mức đánh giá của 1 thẻ Flashcard trước khi nộp bài:
 * PUT /api/srs/flashcard-sessions/{sessionId}/items/{itemId}
 * Backend Swagger: UpdateFlashcardSessionItemRequestDto -> 204 No Content
 */
export interface UpdateFlashcardSessionItemRequest {
  /** Mức độ nhớ mới: "Forgot" | "Hard" | "Easy" */
  rating: FlashcardRatingType;
}

/**
 * [Tương thích ngược] Gói dữ liệu nộp kết quả (trên SRS 2.0, PATCH /submit không cần body vì đã chấm On-Demand qua /items)
 */
export interface SubmitFlashcardSessionRequest {
  ratings?: FlashcardRatingItemDto[];
}

/**
 * Kết quả chi tiết của từng từ vựng sau khi submit phiên Flashcard
 * Backend Swagger: FlashcardItemResultDto
 */
export interface FlashcardItemResultDto {
  savedItemId: string;
  expression?: string | null;
  reading?: string | null;
  meaning?: string | null;
  rating?: string | null;
  quality: number;
  intervalDays: number;
  repetitions: number;
  nextDueAt: string;
  newStatus?: string;
}

/**
 * Phản hồi chi tiết từ GET /api/srs/flashcard-sessions/{sessionId}/result
 * Backend Swagger: FlashcardSessionResultDto
 */
export interface FlashcardSessionResultDto {
  sessionId: string;
  status?: SrsSessionStatus | string | null;
  completedAt?: string | null;
  totalItems: number;
  forgotCount: number;
  hardCount: number;
  easyCount: number;
  results?: FlashcardItemResultDto[] | null;
}

export interface SubmitFlashcardSessionResponse {
  sessionId: string;
  status: SrsSessionStatus | string;
  completedAt?: string | null;
  totalReviewed?: number;
  totalItems?: number;
  forgotCount?: number;
  hardCount?: number;
  easyCount?: number;
  results?: FlashcardItemResultDto[] | null;
  updatedItems?: SrsItemDto[];
  message?: string;
}

// =====================================================================
// CÁC KIỂU DỮ LIỆU CHO NGÂN HÀNG CÂU HỎI GIÁM TUYỂN (SRS 2.0: /api/srs/questions)
// =====================================================================

export type BankQuestionMediaType = "NONE" | "AUDIO" | "IMAGE" | "VIDEO" | string;
export type BankQuestionStatus = "Draft" | "Published";
export type BankQuestionSourceType = "Curator" | "Ai";

/**
 * (SRS 2.0) Phương án lựa chọn trong ngân hàng câu hỏi (2-6 lựa chọn, ID không trùng)
 */
export interface QuestionAnswerDto {
  id?: string | null;
  text?: string | null;
}

/**
 * (SRS 2.0) Bản tóm tắt câu hỏi trả về từ GET /api/srs/questions
 */
export interface BankQuestionSummaryDto {
  id: string;
  meaningId: string;
  expression?: string | null;
  reading?: string | null;
  meaning?: string | null;
  questionTypeId: string;
  questionTypeCode?: string | null;
  question?: string | null;
  difficulty?: string | null;
  status?: BankQuestionStatus | string | null;
  sourceType?: BankQuestionSourceType | string | null;
  isActive: boolean;
  createdAt: string;
  mediaType?: BankQuestionMediaType | null;
  mediaUrl?: string | null;
  mediaMetadata?: QuestionMediaMetadataDto | null;
}

/**
 * (SRS 2.0) Chi tiết câu hỏi trả về từ GET /api/srs/questions/{id}
 */
export interface BankQuestionDetailDto {
  id: string;
  meaningId: string;
  expression?: string | null;
  reading?: string | null;
  meaning?: string | null;
  questionTypeId: string;
  questionTypeCode?: string | null;
  question?: string | null;
  answers?: QuestionAnswerDto[] | null;
  correctAnswer?: string | null;
  explanation?: string | null;
  difficulty?: string | null;
  status?: BankQuestionStatus | string | null;
  sourceType?: BankQuestionSourceType | string | null;
  reviewedAt?: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  mediaType?: BankQuestionMediaType | null;
  mediaUrl?: string | null;
  mediaMetadata?: QuestionMediaMetadataDto | null;
  questionTypeAnswerMode?: QuestionAnswerMode | null;
  questionTypeSrsStage?: QuestionSrsStage | null;
}

export type BankQuestionDto = BankQuestionDetailDto;

/**
 * (SRS 2.0) Payload tạo câu hỏi mới: POST /api/srs/questions
 * Backend đặt additionalProperties: false -> CHỈ gửi đúng các trường này.
 */
export interface CreateBankQuestionPayload {
  knowledgeMeaningId: string;
  questionTypeId: string;
  question?: string | null;
  answers?: QuestionAnswerDto[] | null;
  correctAnswer?: string | null;
  explanation?: string | null;
  difficulty?: string | null;
  isActive?: boolean;
  mediaMetadata?: { segmentId: string } | null;
}

/**
 * (SRS 2.0) Payload cập nhật câu hỏi: PUT /api/srs/questions/{id}
 * Backend đặt additionalProperties: false -> KHÔNG gửi knowledgeMeaningId, questionTypeId, isActive.
 */
export interface UpdateBankQuestionPayload {
  question?: string | null;
  answers?: QuestionAnswerDto[] | null;
  correctAnswer?: string | null;
  explanation?: string | null;
  difficulty?: string | null;
  mediaMetadata?: { segmentId: string } | null;
}

export interface GetBankQuestionsParams {
  meaningId?: string;
  questionTypeId?: string;
  difficulty?: string | number;
  status?: BankQuestionStatus | string;
  sourceType?: BankQuestionSourceType | string;
  isActive?: boolean;
  page?: number;
  pageSize?: number;
}

export interface BankQuestionReviewItemDto {
  id: string;
  meaningId: string;
  expression: string | null;
  reading: string | null;
  meaning: string | null;
  jlptLevel: string | null;
  questionTypeId: string;
  questionTypeCode: string | null;
  questionTypeName: string | null;
  question: string;
  isActive: boolean;
  status: BankQuestionStatus | number | string;
  sourceType?: BankQuestionSourceType | number | string | null;
  mediaType: string;
  createdAt: string;
}

export interface BankQuestionReviewQueueResponseDto {
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  items: BankQuestionReviewItemDto[];
}

export interface GetBankQuestionReviewQueueParams {
  status?: BankQuestionStatus | string;
  sourceType?: BankQuestionSourceType | string;
  level?: string;
  questionTypeCode?: string;
  mediaType?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}

/**
 * (SRS 2.0) Thống kê tổng quan ngân hàng câu hỏi cấp hệ thống (DB-wide)
 */
export interface BankQuestionStatsDto {
  total: number;
  draft: number;
  published: number;
  media: number;
}

/**
 * (SRS 2.0) Thống kê phân bổ đánh giá thẻ Flashcard (GET /api/srs/history/summary)
 */
export interface FlashcardHistorySummaryDto {
  easy: number;
  hard: number;
  forgot: number;
}

/**
 * (SRS 2.0) Thống kê phân bổ kết quả Quiz (GET /api/srs/history/summary)
 */
export interface QuizHistorySummaryDto {
  correct: number;
  incorrect: number;
  unanswered: number;
}

/**
 * (SRS 2.0) Tổng hợp thống kê lịch sử ôn tập SRS: GET /api/srs/history/summary
 */
export interface SrsHistorySummaryDto {
  flashcard: FlashcardHistorySummaryDto;
  quiz: QuizHistorySummaryDto;
}

