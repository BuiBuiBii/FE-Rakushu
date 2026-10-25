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
   * 1.1 Lấy danh sách từ vựng SRS theo bộ lọc trạng thái (API Mới Chuẩn)
   * Endpoint: GET /api/srs/items?status={Active|Suspended|Learning|Review|Ignored}
   * @param status Trạng thái học tập: "Active" (mặc định), "Suspended", "Learning", "Review", "Ignored"
   */
  getItems: async (status?: SrsItemStatus): Promise<SrsItemDto[]> => {
    try {
      const response = await axiosClient.get<SrsItemDto[]>("/api/srs/items", {
        params: status ? { status } : undefined,
      });
      return response.data;
    } catch (err: any) {
      // Cơ chế Fallback tương thích: Nếu server dev chưa deploy /api/srs/items, gọi sang /api/srs/cards
      if (err?.response?.status === 404) {
        try {
          const fallbackCards = await srsApi.getCards();
          return fallbackCards.map((c) => ({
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
        } catch (fallbackErr: any) {
          // Nếu cả /cards cũng 404 (người dùng chưa có từ vựng nào trong kho), trả về mảng rỗng []
          if (fallbackErr?.response?.status === 404) {
            return [];
          }
          throw fallbackErr;
        }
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
    // Chuẩn hóa payload: Ưu tiên itemIds, nếu caller cũ gửi cardIds thì map sang itemIds
    const normalizedPayload = {
      itemIds: payload.itemIds !== undefined ? payload.itemIds : payload.cardIds ?? null,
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
   * [Tương thích ngược]: Lấy danh sách thẻ SRS dạng SrsCardDto[]
   * Endpoint: GET /api/srs/cards
   */
  getCards: async (): Promise<SrsCardDto[]> => {
    const response = await axiosClient.get<SrsCardDto[]>("/api/srs/cards");
    return response.data;
  },

  /**
   * [Tương thích ngược]: Lấy toàn bộ thẻ SRS active
   */
  getActiveCards: async (): Promise<SrsCardDto[]> => {
    return srsApi.getCards();
  },

  /**
   * [Tương thích ngược]: Lấy các thẻ đã đến hạn (lọc từ dueAt <= now)
   */
  getDueCards: async (): Promise<SrsCardDto[]> => {
    const cards = await srsApi.getCards();
    const now = new Date();
    return cards.filter((c) => c.dueAt && new Date(c.dueAt) <= now);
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
