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
  SaveSrsItemRequest,
  CancelQuizAttemptResponse,
  SrsItemStatusFilter,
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
   * 1.0 Lưu một từ vựng vào Sổ tay cá nhân (Save Vocabulary Item)
   * Endpoint: POST /api/srs/items
   * @param payload { meaningId: string }
   */
  saveItem: async (payload: SaveSrsItemRequest): Promise<SrsItemDto> => {
    const response = await axiosClient.post<SrsItemDto>(
      "/api/srs/items",
      payload
    );
    return response.data;
  },

  /**
   * 1.1 Lấy danh sách từ vựng SRS theo bộ lọc trạng thái
   * Endpoint: GET /api/srs/items?status={All|Due_today|Overdue|Learning|Review|Suspended}
   * @param status Bộ lọc trạng thái học tập tùy chọn
   */
  getItems: async (status?: SrsItemStatusFilter | SrsItemStatus | string): Promise<SrsItemDto[]> => {
    try {
      const response = await axiosClient.get<SrsItemDto[]>("/api/srs/items", {
        params: status ? { status } : undefined,
      });
      return response.data;
    } catch (err: any) {
      // Nếu 404 (chưa có từ vựng nào trong kho), trả về mảng rỗng []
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
    const normalizedAnswers = payload.answers.map((ans) => ({
      ...ans,
      questionId: ans.questionId || ans.itemId,
      itemId: ans.itemId || ans.questionId,
    }));
    const response = await axiosClient.post<SubmitQuizAttemptResponse>(
      `/api/srs/quiz-attempts/${attemptId}/submit`,
      { answers: normalizedAnswers }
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

  /**
   * 2.5 Hủy bài thi đang làm dở dang (Cancel Quiz Attempt)
   * Endpoint: POST /api/srs/quiz-attempts/{attemptId}/cancel
   * Đánh dấu Abandoned, giải phóng khóa InProgress và không trừ điểm SM-2
   * @param attemptId Mã bài thi đang dở dang
   */
  cancelQuizAttempt: async (
    attemptId: string
  ): Promise<CancelQuizAttemptResponse> => {
    const response = await axiosClient.post<CancelQuizAttemptResponse>(
      `/api/srs/quiz-attempts/${attemptId}/cancel`
    );
    return response.data;
  },

  // =====================================================================
  // 3. CÁC API TƯƠNG THÍCH NGƯỢC (BACKWARD COMPATIBILITY)
  // =====================================================================

  /**
   * Lấy toàn bộ thẻ SRS đang hoạt động (Active) của người dùng hiện tại
   * Hỗ trợ gọi /api/srs/cards/active hoặc tự động chuyển tiếp tới /api/srs/items?status=Active
   */
  getActiveCards: async (): Promise<SrsCardDto[]> => {
    try {
      const response = await axiosClient.get<SrsCardDto[]>("/api/srs/cards/active");
      return response.data;
    } catch {
      const items = await srsApi.getItems("Active");
      return items.map((item) => ({
        cardId: item.id,
        noteId: item.id,
        learningUnitId: item.learningUnitId || "",
        expression: item.expression,
        reading: item.reading,
        meaning: item.meaning,
        dueAt: item.dueAt,
        repetitions: item.repetitions,
        intervalDays: item.intervalDays,
      }));
    }
  },

  /**
   * Lấy các thẻ SRS đã đến hạn ôn tập (Due)
   * Hỗ trợ gọi /api/srs/cards/due hoặc tự động chuyển tiếp tới /api/srs/items?status=Review
   */
  getDueCards: async (): Promise<SrsCardDto[]> => {
    try {
      const response = await axiosClient.get<SrsCardDto[]>("/api/srs/cards/due");
      return response.data;
    } catch {
      const items = await srsApi.getItems("Review");
      return items.map((item) => ({
        cardId: item.id,
        noteId: item.id,
        learningUnitId: item.learningUnitId || "",
        expression: item.expression,
        reading: item.reading,
        meaning: item.meaning,
        dueAt: item.dueAt,
        repetitions: item.repetitions,
        intervalDays: item.intervalDays,
      }));
    }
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
