import { axiosClient } from "./axios-client";
import {
  SrsCardDto,
  CreateQuizAttemptRequest,
  QuizAttemptDto,
  SubmitQuizAttemptRequest,
  SubmitQuizAttemptResponse,
  EnrollNoteRequest,
  EnrollNoteResponse,
} from "@/types/srs-api";

/**
 * Service quản lý các lệnh gọi API liên quan đến hệ thống SRS
 * Base Path: /api/srs
 */
export const srsApi = {
  /**
   * 1. Lấy toàn bộ danh sách thẻ SRS của user hiện tại, đã được Backend sắp xếp theo lịch ôn tập
   * Endpoint: GET /api/srs/cards (API mới nhất gộp cả active và due)
   * Yêu cầu: Đã đăng nhập (tự động gắn Bearer Token qua axiosClient)
   * Trả về: Mảng các thẻ từ vựng SrsCardDto[]
   */
  getCards: async (): Promise<SrsCardDto[]> => {
    const response = await axiosClient.get<SrsCardDto[]>("/api/srs/cards");
    return response.data;
  },

  /**
   * [Tương thích ngược]: Lấy toàn bộ thẻ SRS (gọi sang GET /api/srs/cards)
   */
  getActiveCards: async (): Promise<SrsCardDto[]> => {
    return srsApi.getCards();
  },

  /**
   * [Tương thích ngược]: Lấy các thẻ đã đến hạn (lọc từ getCards với dueAt <= NOW)
   */
  getDueCards: async (): Promise<SrsCardDto[]> => {
    const cards = await srsApi.getCards();
    const now = new Date();
    return cards.filter((c) => c.dueAt && new Date(c.dueAt) <= now);
  },

  /**
   * 3. Tạo đề thi Quiz trắc nghiệm từ các thẻ SRS đã chọn
   * Endpoint: POST /api/srs/quiz-attempts
   * Yêu cầu: Đã đăng nhập (tự động gắn Bearer Token qua axiosClient)
   * Tham số (payload): CreateQuizAttemptRequest (cardIds, attemptMode, questionFormat)
   * Trả về: QuizAttemptDto (attemptId, status, questions, choices...)
   */
  createQuizAttempt: async (
    payload: CreateQuizAttemptRequest
  ): Promise<QuizAttemptDto> => {
    const response = await axiosClient.post<QuizAttemptDto>(
      "/api/srs/quiz-attempts",
      payload
    );
    return response.data;
  },

  /**
   * 4. Nộp toàn bộ câu trả lời, chấm điểm và cập nhật lịch SM-2
   * Endpoint: POST /api/srs/quiz-attempts/{attemptId}/submit
   * Yêu cầu: Đã đăng nhập (tự động gắn Bearer Token qua axiosClient)
   * Tham số:
   *   - attemptId: Mã bài thi (lấy từ kết quả createQuizAttempt)
   *   - payload: Chiếc túi chứa mảng toàn bộ câu trả lời (answers)
   * Trả về: SubmitQuizAttemptResponse (Điểm số, số câu đúng, feedback chi tiết...)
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
   * 5. Lấy lại kết quả một lượt thi đã hoàn thành (khi refresh trang hoặc xem lại lịch sử)
   * Endpoint: GET /api/srs/quiz-attempts/{attemptId}/result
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
   * 6. Tạo một lượt thi mới để làm lại từ cùng bộ câu hỏi của lượt thi gốc
   * Endpoint: POST /api/srs/quiz-attempts/{attemptId}/retry
   * Yêu cầu: Đã đăng nhập (tự động gắn Bearer Token qua axiosClient)
   * Tham số: attemptId (Mã của bài thi gốc đã hoàn thành)
   * Trả về: QuizAttemptDto (Bài thi mới ở chế độ Practice, có attemptId mới để nộp bài lại)
   */
  retryQuizAttempt: async (attemptId: string): Promise<QuizAttemptDto> => {
    const response = await axiosClient.post<QuizAttemptDto>(
      `/api/srs/quiz-attempts/${attemptId}/retry`
    );
    return response.data;
  },

  /**
   * 7. Đăng ký (lưu) một từ vựng / bài học vào hệ thống SRS, tạo Note & Thẻ kèm lịch ôn đầu tiên
   * Endpoint: POST /api/srs/notes
   * Yêu cầu: Đã đăng nhập (tự động gắn Bearer Token qua axiosClient)
   * Tham số: payload: EnrollNoteRequest ({ learningUnitId: string })
   * Trả về: EnrollNoteResponse ({ noteId, cardId, status, dueAt, alreadyEnrolled })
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
