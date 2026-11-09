let _inFlightCreateQuiz: Promise<QuizAttemptDto> | null = null;
const _inFlightSubmitQuiz = new Map<string, Promise<SubmitQuizAttemptResponse>>();

import { axiosClient } from "./axios-client";
import {
  SrsDashboardMetricsDto,
  SrsItemDto,
  SrsItemStatus,
  SrsCardDto,
  CreateQuizAttemptRequest,
  QuizAttemptDto,
  SubmitQuizAttemptRequest,
  SubmitQuizAttemptResponse,
  RetryQuizAttemptRequest,
  SaveSrsItemRequest,
  GetSrsItemsParams,
  CancelQuizAttemptResponse,
  SrsItemStatusFilter,
  CreateFlashcardSessionRequest,
  FlashcardSessionDto,
  SubmitFlashcardSessionRequest,
  SubmitFlashcardSessionResponse,
  CancelFlashcardSessionResponse,
  BankQuestionDto,
  CreateBankQuestionRequest,
  UpdateBankQuestionRequest,
  GetBankQuestionsParams,
  UpdateBankQuestionStatusRequest,
  EnrollNoteRequest,
  EnrollNoteResponse,
} from "@/types/srs-api";
import { resolveVideoIdFromLesson } from "@/services/video-thumbnail-service";

/**
 * Chuẩn hóa dữ liệu phiên học Flashcard trả về từ Backend
 * (Đảm bảo luôn có trường sessionId và mảng cards đồng nhất)
 */
function normalizeFlashcardSession(raw: any): FlashcardSessionDto {
  if (!raw || typeof raw !== "object") {
    return {
      sessionId: "",
      status: "InProgress",
      startedAt: new Date().toISOString(),
      cards: [],
    };
  }
  const rawCards = Array.isArray(raw.cards)
    ? raw.cards
    : Array.isArray(raw.items)
    ? raw.items
    : [];

  const normalizedSessionId = raw.sessionId || raw.id || "";
  const normalizedStatus = raw.status || "InProgress";
  if (
    normalizedSessionId &&
    normalizedStatus === "InProgress" &&
    typeof window !== "undefined"
  ) {
    try {
      localStorage.setItem("srs_active_flashcard_session_id", normalizedSessionId);
    } catch {}
  }

  return {
    ...raw,
    id: raw.id || raw.sessionId,
    sessionId: normalizedSessionId,
    status: normalizedStatus,
    startedAt: raw.startedAt || raw.createdAt || new Date().toISOString(),
    cards: rawCards.map((c: any) => {
      const rawContexts = Array.isArray(c.videoContexts)
        ? c.videoContexts
        : Array.isArray(c.videoClips)
        ? c.videoClips
        : Array.isArray(c.contexts)
        ? c.contexts
        : Array.isArray(c.clips)
        ? c.clips
        : c.video
        ? [c.video]
        : [];
      const firstCtx = rawContexts[0] || c.video || {};
      const firstSub = firstCtx.subtitle || {};

      return {
        ...c,
        id: c.id || c.savedItemId,
        savedItemId: c.savedItemId || c.itemId || c.id || "",
        expression: c.expression || c.word || "",
        reading: c.reading || c.furigana || "",
        meaning: c.meaning || "",
        videoContexts: rawContexts.map((ctx: any) => {
          const origText =
            ctx.originalSentence ||
            ctx.subtitle?.originalText ||
            ctx.originalText ||
            ctx.japaneseText ||
            "";
          const transText =
            ctx.translatedSentence ||
            ctx.subtitle?.translatedText ||
            ctx.translatedText ||
            ctx.vietnameseText ||
            "";
          const sToken =
            ctx.subtitle?.startTokenIndex ?? ctx.startTokenIndex ?? ctx.startIndex;
          const eToken =
            ctx.subtitle?.endTokenIndex ?? ctx.endTokenIndex ?? ctx.endIndex;
          const resolvedVid =
            ctx.videoId || resolveVideoIdFromLesson(ctx) || ctx.id || "";
          return {
            ...ctx,
            videoId: resolvedVid,
            videoTitle: ctx.videoTitle || ctx.title || "",
            title: ctx.title || ctx.videoTitle || "",
            videoUrl: ctx.videoUrl || ctx.sourceUrl || "",
            thumbnailUrl: ctx.thumbnailUrl || ctx.videoThumbnail || ctx.thumbnail || "",
            startTime: ctx.startTime,
            endTime: ctx.endTime,
            subtitle: ctx.subtitle || {
              originalText: origText,
              translatedText: transText,
              startTokenIndex: sToken,
              endTokenIndex: eToken,
            },
            originalSentence: origText,
            translatedSentence: transText,
            originalText: origText,
            translatedText: transText,
            startTokenIndex: sToken,
            endTokenIndex: eToken,
          };
        }),
        videoUrl: firstCtx.videoUrl || c.video?.videoUrl || c.videoUrl || "",
        startTime: firstCtx.startTime ?? c.video?.startTime ?? c.startTime,
        endTime: firstCtx.endTime ?? c.video?.endTime ?? c.endTime,
        originalText:
          firstCtx.originalSentence ||
          firstSub.originalText ||
          firstCtx.originalText ||
          c.originalSentence ||
          c.originalText ||
          c.japaneseText ||
          c.subtitleText ||
          "",
        translatedText:
          firstCtx.translatedSentence ||
          firstSub.translatedText ||
          firstCtx.translatedText ||
          c.translatedSentence ||
          c.translatedText ||
          c.vietnameseText ||
          c.translation ||
          "",
        startTokenIndex:
          firstSub.startTokenIndex ??
          firstCtx.startTokenIndex ??
          c.startTokenIndex ??
          c.startIndex,
        endTokenIndex:
          firstSub.endTokenIndex ??
          firstCtx.endTokenIndex ??
          c.endTokenIndex ??
          c.endIndex,
      };
    }),
  };
}

/**
 * Chuẩn hóa dữ liệu thẻ từ vựng SrsItemDto trả về từ Backend
 * (Đảm bảo mảng videoContexts, meaningId, savedAt luôn đồng nhất và đầy đủ)
 */
function normalizeSrsItem(raw: any): SrsItemDto {
  if (!raw || typeof raw !== "object") {
    return {
      id: "",
      expression: "",
      reading: "",
      meaning: "",
      status: "Learning",
      dueAt: new Date().toISOString(),
      videoContexts: [],
    };
  }

  const rawContexts = Array.isArray(raw.videoContexts)
    ? raw.videoContexts
    : Array.isArray(raw.videoClips)
    ? raw.videoClips
    : Array.isArray(raw.contexts)
    ? raw.contexts
    : Array.isArray(raw.clips)
    ? raw.clips
    : raw.video
    ? [raw.video]
    : [];

  const normalizedVideoContexts = rawContexts.map((ctx: any) => {
    const origSentence =
      ctx.originalSentence ||
      ctx.subtitle?.originalText ||
      ctx.originalText ||
      ctx.japaneseText ||
      "";
    const transSentence =
      ctx.translatedSentence ||
      ctx.subtitle?.translatedText ||
      ctx.translatedText ||
      ctx.vietnameseText ||
      "";
    const startTok =
      typeof ctx.startTokenIndex === "number"
        ? ctx.startTokenIndex
        : typeof ctx.subtitle?.startTokenIndex === "number"
        ? ctx.subtitle.startTokenIndex
        : 0;
    const endTok =
      typeof ctx.endTokenIndex === "number"
        ? ctx.endTokenIndex
        : typeof ctx.subtitle?.endTokenIndex === "number"
        ? ctx.subtitle.endTokenIndex
        : 0;
    const resolvedVid =
      ctx.videoId || resolveVideoIdFromLesson(ctx) || ctx.id || "";

    return {
      videoId: resolvedVid,
      videoTitle: ctx.videoTitle || ctx.title || "Video bài học",
      videoUrl: ctx.videoUrl || ctx.sourceUrl || "",
      thumbnailUrl: ctx.thumbnailUrl || ctx.videoThumbnail || ctx.thumbnail || "",
      startTime: String(ctx.startTime || "00:00:00"),
      endTime: String(ctx.endTime || "00:00:05"),
      originalSentence: origSentence,
      translatedSentence: transSentence,
      startTokenIndex: startTok,
      endTokenIndex: endTok,
      transcriptSegmentId: ctx.transcriptSegmentId,
      learningUnitId: ctx.learningUnitId,
    };
  });

  return {
    ...raw,
    id: raw.id || raw.itemId || "",
    meaningId: raw.meaningId || raw.knowledgeMeaningId,
    knowledgeMeaningId: raw.knowledgeMeaningId || raw.meaningId,
    expression: raw.expression || raw.word || "",
    reading: raw.reading || raw.furigana || "",
    meaning: raw.meaning || "",
    status: raw.status || "Learning",
    dueAt: raw.dueAt || new Date().toISOString(),
    lastReviewedAt: raw.lastReviewedAt || raw.lastReviewAt || null,
    savedAt: raw.savedAt || raw.createdAt || raw.dueAt || new Date().toISOString(),
    videoContexts: normalizedVideoContexts,
  };
}

/**
 * Service quản lý các lệnh gọi API liên quan đến hệ thống SRS (Spaced Repetition System)
 * Base Path: /api/srs
 * Chuẩn hóa theo Đặc tả Kỹ thuật Backend Rakushu
 */
export const srsApi = {
  // =====================================================================
  // 0. DASHBOARD THỐNG KÊ & PHÂN TÍCH SRS (/api/srs/dashboard/metrics)
  // =====================================================================

  /**
   * Lấy số liệu thống kê tổng hợp phục vụ render Dashboard / 4 thẻ Header SRS
   * Endpoint: GET /api/srs/dashboard/metrics
   */
  getDashboardMetrics: async (): Promise<SrsDashboardMetricsDto> => {
    const response = await axiosClient.get<SrsDashboardMetricsDto>(
      "/api/srs/dashboard/metrics"
    );
    return response.data;
  },

  // =====================================================================
  // 1. QUẢN LÝ SỔ TAY TỪ VỰNG SRS (ITEM MANAGEMENT: /api/srs/items)
  // =====================================================================

  /**
   * 1.0 Lưu một từ vựng vào Sổ tay cá nhân theo nghĩa (đã decouple khỏi video)
   * Endpoint: POST /api/srs/items
   * @param payload { meaningId: UUID } hoặc chuỗi meaningId
   */
  saveItem: async (payload: SaveSrsItemRequest | string): Promise<SrsItemDto> => {
    const meaningId = typeof payload === "string" ? payload : payload.meaningId;
    const response = await axiosClient.post<SrsItemDto>("/api/srs/items", {
      meaningId,
    });
    return normalizeSrsItem(response.data);
  },

  /**
   * 1.1 Lấy danh sách từ vựng SRS theo bộ lọc trạng thái & phân trang
   * Endpoint: GET /api/srs/items
   * Query params: status (Learning, Review, Due_today, Overdue, Suspended, Ignored), dueOnly (true/false), page, pageSize
   */
  getItems: async (
    statusOrParams?: SrsItemStatusFilter | SrsItemStatus | string | GetSrsItemsParams
  ): Promise<SrsItemDto[]> => {
    try {
      let queryParams: Record<string, any> | undefined = undefined;

      if (typeof statusOrParams === "string") {
        // Khi truyền "All", không gửi param status để lấy trọn bộ danh sách hoặc gửi theo yêu cầu
        if (statusOrParams && statusOrParams !== "All") {
          queryParams = { status: statusOrParams };
        }
      } else if (statusOrParams && typeof statusOrParams === "object") {
        queryParams = {};
        if (statusOrParams.status && statusOrParams.status !== "All") {
          queryParams.status = statusOrParams.status;
        }
        if (statusOrParams.dueOnly !== undefined) {
          queryParams.dueOnly = statusOrParams.dueOnly;
        }
        if (statusOrParams.page !== undefined) {
          queryParams.page = statusOrParams.page;
        }
        if (statusOrParams.pageSize !== undefined) {
          queryParams.pageSize = statusOrParams.pageSize;
        }
      }

      const response = await axiosClient.get<any>("/api/srs/items", {
        params: queryParams,
      });

      const data = response.data;
      const rawList = Array.isArray(data)
        ? data
        : Array.isArray(data?.items)
        ? data.items
        : Array.isArray(data?.data)
        ? data.data
        : [];

      return rawList.map(normalizeSrsItem);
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
    return normalizeSrsItem(response.data);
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
    return normalizeSrsItem(response.data);
  },

  /**
   * 1.4 Xóa từ vựng khỏi sổ tay (Delete)
   * Endpoint: DELETE /api/srs/items/{id}
   * @param id Mã định danh của thẻ từ vựng (SrsItemId)
   */
  deleteItem: async (id: string): Promise<void> => {
    await axiosClient.delete(`/api/srs/items/${id}`);
  },

  /**
   * 1.5 Lấy thông tin chi tiết một thẻ từ vựng SRS theo ID
   * Endpoint: GET /api/srs/items/{id}
   */
  getItemById: async (id: string): Promise<SrsItemDto | null> => {
    try {
      const response = await axiosClient.get<any>(`/api/srs/items/${id}`);
      return normalizeSrsItem(response.data);
    } catch (err: any) {
      if (err?.response?.status === 404 || err?.response?.status === 405) {
        // Fallback: Tìm trong toàn bộ danh sách items
        const allItems = await srsApi.getItems();
        return (
          allItems.find(
            (item) => item.id === id || (item as any).savedItemId === id
          ) || null
        );
      }
      throw err;
    }
  },

  // =====================================================================
  // 2. VÒNG ĐỜI BÀI KIỂM TRA & ÔN TẬP (/api/srs/quiz-attempts)
  // =====================================================================

  /**
   * 2.1 Khởi tạo bài thi Quiz mới (Create Quiz Attempt)
   * Endpoint: POST /api/srs/quiz-attempts
   * @param payload { itemIds: string[] | null, questionFormat?: "MC" }
   */
  createQuizAttempt: async (
    payload: CreateQuizAttemptRequest
  ): Promise<QuizAttemptDto> => {
    // Chống duplicate song song do React StrictMode hoặc người dùng kích hoạt đồng thời
    if (_inFlightCreateQuiz) {
      return _inFlightCreateQuiz;
    }

    const idList = payload.cardIds !== undefined ? payload.cardIds : payload.itemIds ?? null;
    const normalizedPayload = {
      cardIds: idList,
      itemIds: idList,
      questionFormat: payload.questionFormat || "MC",
      ...(payload.attemptMode ? { attemptMode: payload.attemptMode } : {}),
    };

    _inFlightCreateQuiz = (async () => {
      try {
        const response = await axiosClient.post<QuizAttemptDto>(
          "/api/srs/quiz-attempts",
          normalizedPayload
        );
        return response.data;
      } finally {
        setTimeout(() => {
          _inFlightCreateQuiz = null;
        }, 1200);
      }
    })();

    return _inFlightCreateQuiz;
  },

  /**
   * 2.2 Nộp bài thi, chấm điểm & cập nhật thuật toán SM-2 (Submit Quiz Attempt)
   * Endpoint: POST /api/srs/quiz-attempts/{attemptId}/submit
   * Hỗ trợ cả trắc nghiệm (selectedOptionId: "A"|"B"|"C"|"D") và câu hỏi gõ chữ (textAnswer)
   */
  submitQuizAttempt: async (
    attemptId: string,
    payload: SubmitQuizAttemptRequest
  ): Promise<SubmitQuizAttemptResponse> => {
    if (_inFlightSubmitQuiz.has(attemptId)) {
      return _inFlightSubmitQuiz.get(attemptId)!;
    }

    const normalizedAnswers = payload.answers.map((ans) => ({
      ...ans,
      questionId: ans.questionId || ans.itemId,
      itemId: ans.itemId || ans.questionId,
      selectedOptionId: ans.selectedOptionId ?? ans.textAnswer ?? "",
      ...(ans.textAnswer !== undefined ? { textAnswer: ans.textAnswer } : {}),
    }));

    const promise = (async () => {
      try {
        const response = await axiosClient.post<any>(
          `/api/srs/quiz-attempts/${attemptId}/submit`,
          { answers: normalizedAnswers }
        );
        const data = response.data;
        const ansList = data.answers || data.results || [];
        return {
          ...data,
          totalQuestions: data.totalQuestions ?? data.totalItems ?? ansList.length,
          correctAnswers: data.correctAnswers ?? data.correctItems ?? 0,
          completedAt: data.completedAt ?? new Date().toISOString(),
          results: ansList,
          answers: ansList,
        };
      } finally {
        setTimeout(() => {
          _inFlightSubmitQuiz.delete(attemptId);
        }, 3000);
      }
    })();

    _inFlightSubmitQuiz.set(attemptId, promise);
    return promise;
  },

  /**
   * 2.3 Xem kết quả chi tiết bài thi đã hoàn thành (Get Quiz Attempt Result)
   * Endpoint: GET /api/srs/quiz-attempts/{attemptId}/result
   */
  getQuizResult: async (
    attemptId: string
  ): Promise<SubmitQuizAttemptResponse> => {
    const response = await axiosClient.get<any>(
      `/api/srs/quiz-attempts/${attemptId}/result`
    );
    const data = response.data;
    const ansList = data.answers || data.results || [];
    return {
      ...data,
      totalQuestions: data.totalQuestions ?? data.totalItems ?? ansList.length,
      correctAnswers: data.correctAnswers ?? data.correctItems ?? 0,
      completedAt: data.completedAt ?? new Date().toISOString(),
      results: ansList,
      answers: ansList,
    };
  },

  /**
   * 2.4 Luyện tập lại bài thi (Retry Quiz Attempt)
   * Endpoint: POST /api/srs/quiz-attempts/{attemptId}/retry
   * @param payload { retryMode: "All" | "MistakesOnly" }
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
  // 3. PHIÊN HỌC THẺ GHI NHỚ FLASHCARD & VIDEO CONTEXT (/api/srs/flashcard-sessions)
  // =====================================================================

  /**
   * 3.1 Khởi tạo phiên học thẻ ghi nhớ Flashcard kèm Video Context
   * Endpoint: POST /api/srs/flashcard-sessions
   * @param payload { itemIds: UUID[] }
   */
  createFlashcardSession: async (
    payload: CreateFlashcardSessionRequest
  ): Promise<FlashcardSessionDto> => {
    const response = await axiosClient.post<any>(
      "/api/srs/flashcard-sessions",
      { itemIds: payload.itemIds }
    );
    return normalizeFlashcardSession(response.data);
  },

  /**
   * 3.2 Xem chi tiết / Tiếp tục phiên học thẻ Flashcard khi chưa hết hạn (1 giờ)
   * Endpoint: GET /api/srs/flashcard-sessions/{id}
   * @param sessionId Mã phiên học Flashcard
   */
  getFlashcardSession: async (
    sessionId: string
  ): Promise<FlashcardSessionDto> => {
    const response = await axiosClient.get<any>(
      `/api/srs/flashcard-sessions/${sessionId}`
    );
    return normalizeFlashcardSession(response.data);
  },

  /**
   * 3.3 Nộp kết quả tự đánh giá phiên học thẻ Flashcard (Forgot = Q1, Hard = Q3, Easy = Q5)
   * Endpoint: POST /api/srs/flashcard-sessions/{id}/submit
   * @param sessionId Mã phiên học Flashcard
   * @param payload { ratings: [{ savedItemId: UUID, rating: "Forgot" | "Hard" | "Easy" }] }
   */
  submitFlashcardSession: async (
    sessionId: string,
    payload: SubmitFlashcardSessionRequest
  ): Promise<SubmitFlashcardSessionResponse> => {
    const response = await axiosClient.post<SubmitFlashcardSessionResponse>(
      `/api/srs/flashcard-sessions/${sessionId}/submit`,
      payload
    );
    if (typeof window !== "undefined") {
      try {
        if (localStorage.getItem("srs_active_flashcard_session_id") === sessionId) {
          localStorage.removeItem("srs_active_flashcard_session_id");
        }
      } catch {}
    }
    return response.data;
  },

  /**
   * 3.4 Hủy phiên học thẻ Flashcard dở dang (không phạt điểm SM-2, giải phóng khóa 1 giờ)
   * Endpoint: POST /api/srs/flashcard-sessions/{id}/cancel
   * @param sessionId Mã phiên học Flashcard
   */
  cancelFlashcardSession: async (
    sessionId: string
  ): Promise<CancelFlashcardSessionResponse> => {
    const response = await axiosClient.post<CancelFlashcardSessionResponse>(
      `/api/srs/flashcard-sessions/${sessionId}/cancel`
    );
    if (typeof window !== "undefined") {
      try {
        if (localStorage.getItem("srs_active_flashcard_session_id") === sessionId) {
          localStorage.removeItem("srs_active_flashcard_session_id");
        }
      } catch {}
    }
    return response.data;
  },

  // =====================================================================
  // 4. QUẢN LÝ NGÂN HÀNG ĐỀ THI (/api/srs/bank-questions - Curator & Admin)
  // =====================================================================

  /**
   * 4.1 Tạo mới câu hỏi trong ngân hàng đề thi
   * Endpoint: POST /api/srs/bank-questions
   */
  createBankQuestion: async (
    payload: CreateBankQuestionRequest
  ): Promise<BankQuestionDto> => {
    const response = await axiosClient.post<BankQuestionDto>(
      "/api/srs/bank-questions",
      payload
    );
    return response.data;
  },

  /**
   * 4.2 Lấy danh sách câu hỏi ngân hàng theo bộ lọc
   * Endpoint: GET /api/srs/bank-questions
   */
  getBankQuestions: async (
    params?: GetBankQuestionsParams
  ): Promise<BankQuestionDto[]> => {
    const response = await axiosClient.get<any>("/api/srs/bank-questions", {
      params,
    });
    const data = response.data;
    if (Array.isArray(data)) return data;
    if (data && Array.isArray(data.items)) return data.items;
    return [];
  },

  /**
   * 4.3 Xem chi tiết một câu hỏi trong ngân hàng đề thi
   * Endpoint: GET /api/srs/bank-questions/{id}
   */
  getBankQuestionById: async (id: string): Promise<BankQuestionDto> => {
    const response = await axiosClient.get<BankQuestionDto>(
      `/api/srs/bank-questions/${id}`
    );
    return response.data;
  },

  /**
   * 4.4 Cập nhật nội dung câu hỏi, đáp án, giải thích
   * Endpoint: PUT /api/srs/bank-questions/{id}
   */
  updateBankQuestion: async (
    id: string,
    payload: UpdateBankQuestionRequest
  ): Promise<BankQuestionDto> => {
    const response = await axiosClient.put<BankQuestionDto>(
      `/api/srs/bank-questions/${id}`,
      payload
    );
    return response.data;
  },

  /**
   * 4.5 Bật/tắt trạng thái kích hoạt của câu hỏi ngân hàng
   * Endpoint: PATCH /api/srs/bank-questions/{id}/status
   */
  updateBankQuestionStatus: async (
    id: string,
    payload: UpdateBankQuestionStatusRequest
  ): Promise<BankQuestionDto> => {
    const response = await axiosClient.patch<BankQuestionDto>(
      `/api/srs/bank-questions/${id}/status`,
      payload
    );
    return response.data;
  },

  // =====================================================================
  // 5. CÁC API TƯƠNG THÍCH NGƯỢC (BACKWARD COMPATIBILITY)
  // =====================================================================

  /**
   * Lấy toàn bộ thẻ SRS đang hoạt động (Active) của người dùng hiện tại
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
        repetitions: item.repetitions ?? 0,
        intervalDays: item.intervalDays ?? 1,
      }));
    }
  },

  /**
   * Lấy các thẻ SRS đã đến hạn ôn tập (Due)
   */
  getDueCards: async (): Promise<SrsCardDto[]> => {
    try {
      const response = await axiosClient.get<SrsCardDto[]>("/api/srs/cards/due");
      return response.data;
    } catch {
      const items = await srsApi.getItems({ dueOnly: true });
      return items.map((item) => ({
        cardId: item.id,
        noteId: item.id,
        learningUnitId: item.learningUnitId || "",
        expression: item.expression,
        reading: item.reading,
        meaning: item.meaning,
        dueAt: item.dueAt,
        repetitions: item.repetitions ?? 0,
        intervalDays: item.intervalDays ?? 1,
      }));
    }
  },

  /**
   * [Tương thích ngược]: Lấy danh sách thẻ SRS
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
