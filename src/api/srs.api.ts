import { axiosClient } from "./axios-client";
import {
  SrsItemDto,
  SrsItemStatus,
  SrsCardDto,
  CreateQuizAttemptRequest,
  QuizAttemptDto,
  SubmitQuizAttemptRequest,
  SubmitQuizAttemptResponse,
  RetryQuizAttemptRequest,
  EnrollNoteRequest,
  EnrollNoteResponse,
} from "@/types/srs-api";

/**
 * Service quản lý các lệnh gọi API liên quan đến hệ thống SRS (Spaced Repetition System)
 * Base Path: /api/srs
 * Chuẩn hóa theo Đặc tả Kỹ thuật Backend Rakushu
 */
export const srsApi = {
  // =====================================================================
  // 1. QUẢN LÝ THẺ TỪ VỰNG SRS (ITEM MANAGEMENT)
  // =====================================================================

  /**
   * 1.1 Lấy danh sách từ vựng SRS theo bộ lọc trạng thái
   * Endpoint: GET /api/srs/cards/active (Fallback lấy thẻ Active trực tiếp từ Swagger)
   */
  getItems: async (status?: SrsItemStatus): Promise<SrsItemDto[]> => {
    try {
      // Nếu lọc Review/Due, gọi API /api/srs/cards/due, ngược lại lấy tất cả active qua /api/srs/cards/active
      const cards =
        status === "Review"
          ? await srsApi.getDueCards()
          : await srsApi.getActiveCards();

      return cards.map((c) => ({
        id: c.cardId,
        knowledgeMeaningId: undefined,
        learningUnitId: c.learningUnitId,
        expression: c.expression,
        reading: c.reading,
        meaning: c.meaning,
        status: "Active" as SrsItemStatus,
        dueAt: c.dueAt,
        intervalDays: c.intervalDays,
        easinessFactor: 2.5,
        repetitions: c.repetitions,
        lapses: 0,
      }));
    } catch (err: any) {
      // Nếu 404 (chưa có từ nào trong kho), trả về mảng rỗng []
      if (err?.response?.status === 404) {
        return [];
      }
      throw err;
    }
  },

  /**
   * 1.2 Tạm hoãn học từ vựng (Suspend / Lưu trữ thẻ)
   * Endpoint: PATCH /api/srs/items/{id}/suspend
   * @param id Mã định danh của thẻ từ vựng (SrsItemId)
   */
  suspendItem: async (id: string): Promise<SrsItemDto> => {
    const response = await axiosClient.patch<SrsItemDto>(
      `/api/srs/items/${id}/suspend`
    );
    return response.data;
  },

  /**
   * 1.3 Khôi phục học lại từ vựng đang tạm dừng (Resume)
   * Endpoint: PATCH /api/srs/items/{id}/resume
   * @param id Mã định danh của thẻ từ vựng (SrsItemId)
   */
  resumeItem: async (id: string): Promise<SrsItemDto> => {
    const response = await axiosClient.patch<SrsItemDto>(
      `/api/srs/items/${id}/resume`
    );
    return response.data;
  },

  /**
   * 1.4 Xóa từ vựng khỏi kho học (Delete)
   * Endpoint: DELETE /api/srs/items/{id}
   * Server tự động xóa cứng (nếu chưa thi) hoặc xóa mềm Ignored (nếu đã có lịch sử thi)
   * @param id Mã định danh của thẻ từ vựng (SrsItemId)
   */
  deleteItem: async (id: string): Promise<void> => {
    await axiosClient.delete(`/api/srs/items/${id}`);
  },

  // =====================================================================
  // 2. THI TRẮC NGHIỆM & ÔN TẬP (QUIZ & REVIEW WORKFLOW)
  // =====================================================================

  /**
   * 2.1 Khởi tạo bài thi Quiz mới (Create Quiz Attempt)
   * Endpoint: POST /api/srs/quiz-attempts
   * @param payload { itemIds: string[] | null, questionFormat?: "MC" }
   * - Nếu itemIds là null hoặc rỗng: Tự động bốc tất cả từ đến hạn ôn (chế độ SrsReview)
   * - Nếu itemIds là mảng ID: Luyện tập tự chọn theo danh sách chỉ định (CustomPractice)
   */
  createQuizAttempt: async (
    payload: CreateQuizAttemptRequest
  ): Promise<QuizAttemptDto> => {
    // Chuẩn hóa payload: Gửi cả cardIds và itemIds để tương thích 100% với DTO của Backend C#
    const idList = payload.cardIds !== undefined ? payload.cardIds : payload.itemIds ?? null;
    const normalizedPayload = {
      cardIds: idList,
      itemIds: idList,
      questionFormat: payload.questionFormat || "MC",
      ...(payload.attemptMode ? { attemptMode: payload.attemptMode } : {}),
    };

    const response = await axiosClient.post<QuizAttemptDto>(
      "/api/srs/quiz-attempts",
      normalizedPayload
    );
    return response.data;
  },

  /**
   * 2.2 Nộp bài thi, chấm điểm & cập nhật thuật toán SM-2 (Submit Quiz Attempt)
   * Endpoint: POST /api/srs/quiz-attempts/{attemptId}/submit
   * @param attemptId Mã bài thi
   * @param payload { answers: QuizAnswerSubmissionDto[] }
   */
  submitQuizAttempt: async (
    attemptId: string,
    payload: SubmitQuizAttemptRequest
  ): Promise<SubmitQuizAttemptResponse> => {
    const response = await axiosClient.post<SubmitQuizAttemptResponse>(
      `/api/srs/quiz-attempts/${attemptId}/submit`,
      payload
    );
    return response.data;
  },

  /**
   * 2.3 Xem kết quả chi tiết bài thi đã hoàn thành (Get Quiz Attempt Result)
   * Endpoint: GET /api/srs/quiz-attempts/{attemptId}/result
   * @param attemptId Mã bài thi đã hoàn thành
   */
  getQuizResult: async (
    attemptId: string
  ): Promise<SubmitQuizAttemptResponse> => {
    const response = await axiosClient.get<SubmitQuizAttemptResponse>(
      `/api/srs/quiz-attempts/${attemptId}/result`
    );
    return response.data;
  },

  /**
   * 2.4 Luyện tập lại bài thi (Retry Quiz Attempt)
   * Endpoint: POST /api/srs/quiz-attempts/{attemptId}/retry
   * @param attemptId Mã bài thi gốc đã hoàn thành
   * @param payload Tùy chọn { retryMode: "All" | "MistakesOnly" } (mặc định "All")
   */
  retryQuizAttempt: async (
    attemptId: string,
    payload?: RetryQuizAttemptRequest
  ): Promise<QuizAttemptDto> => {
    const response = await axiosClient.post<QuizAttemptDto>(
      `/api/srs/quiz-attempts/${attemptId}/retry`,
      payload ? { retryMode: payload.retryMode || "All" } : { retryMode: "All" }
    );
    return response.data;
  },

  // =====================================================================
  // 3. CÁC API TƯƠNG THÍCH NGƯỢC (BACKWARD COMPATIBILITY)
  // =====================================================================

  /**
   * Lấy toàn bộ thẻ SRS đang hoạt động (Active) của người dùng hiện tại
   * Endpoint: GET /api/srs/cards/active
   */
  getActiveCards: async (): Promise<SrsCardDto[]> => {
    const response = await axiosClient.get<SrsCardDto[]>("/api/srs/cards/active");
    return response.data;
  },

  /**
   * Lấy các thẻ SRS đã đến hạn ôn tập (Due)
   * Endpoint: GET /api/srs/cards/due
   */
  getDueCards: async (): Promise<SrsCardDto[]> => {
    const response = await axiosClient.get<SrsCardDto[]>("/api/srs/cards/due");
    return response.data;
  },

  /**
   * [Tương thích ngược]: Lấy danh sách thẻ SRS
   * Mặc định gọi sang getActiveCards
   */
  getCards: async (): Promise<SrsCardDto[]> => {
    return srsApi.getActiveCards();
  },

  /**
   * Đăng ký một từ vựng / bài học vào hệ thống SRS
   * Endpoint: POST /api/srs/notes
   */
  enrollNote: async (
    payload: EnrollNoteRequest
  ): Promise<EnrollNoteResponse> => {
    const response = await axiosClient.post<EnrollNoteResponse>(
      "/api/srs/notes",
      payload
    );
    return response.data;
  },
};
