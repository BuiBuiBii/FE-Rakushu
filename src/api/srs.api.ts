let _inFlightCreateQuiz: Promise<QuizAttemptDto> | null = null;
const _inFlightSubmitQuiz = new Map<string, Promise<QuizAttemptResultDto>>();
let _cachedBankStats: {
  data: BankQuestionStatsDto;
  timestamp: number;
} | null = null;
let _cachedAllBankQuestions: {
  questions: BankQuestionDto[];
  stats: BankQuestionStatsDto;
  timestamp: number;
} | null = null;

export const invalidateBankStatsCache = (): void => {
  _cachedBankStats = null;
  _cachedAllBankQuestions = null;
};

import { axiosClient } from "./axios-client";
import {
  SrsDashboardMetricsDto,
  SavedItemScheduleDto,
  SrsItemDto,
  CreateQuizRequest,
  SkippedItemDto,
  GetQuizAttemptsParams,
  QuizAttemptPaginatedList,
  QuizAttemptDetailDto,
  QuizQuestionDto,
  QuizAttemptDto,
  CreateAttemptDetailRequest,
  UpdateAttemptDetailRequest,
  QuizAttemptResultDto,
  QuizAnswerResultDto,
  CreateSavedItemRequest,
  GetSavedItemsParams,
  PaginatedSavedItemsResponse,
  ToggleSavedItemActiveRequest,
  CreateFlashcardSessionRequest,
  GetFlashcardSessionsParams,
  FlashcardSessionPaginatedList,
  FlashcardSessionDto,
  FlashcardRatingType,
  CreateFlashcardSessionItemRequest,
  UpdateFlashcardSessionItemRequest,
  SubmitFlashcardSessionRequest,
  SubmitFlashcardSessionResponse,
  BankQuestionDto,
  BankQuestionStatus,
  BankQuestionSourceType,
  CreateBankQuestionPayload,
  UpdateBankQuestionPayload,
  GetBankQuestionsParams,
  BankQuestionReviewItemDto,
  BankQuestionReviewQueueResponseDto,
  GetBankQuestionReviewQueueParams,
  BankQuestionStatsDto,
  SrsQuestionTypeDto,
  GetQuestionTypesParams,
  CreateQuestionTypePayload,
  UpdateQuestionTypePayload,
  SrsCoverageStatisticsDto,
  SrsHistorySummaryDto,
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
        itemId: c.itemId ?? null,
        savedItemId: c.savedItemId || c.id || "",
        reviewedAt: c.reviewedAt ?? null,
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
      isActive: true,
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

  const resolvedIsActive =
    typeof raw.isActive === "boolean" ? raw.isActive : true;

  return {
    ...raw,
    id: raw.id || raw.savedItemId || "",
    meaningId: raw.meaningId || raw.knowledgeMeaningId,
    expression: raw.expression || "",
    reading: raw.reading || "",
    meaning: raw.meaning || "",
    isActive: resolvedIsActive,
    isRevoked: Boolean(raw.isRevoked),
    isKnowledgeUnitActive:
      typeof raw.isKnowledgeUnitActive === "boolean"
        ? raw.isKnowledgeUnitActive
        : true,
    dueAt: raw.dueAt ?? "",
    savedAt: raw.savedAt || raw.createdAt || raw.dueAt || new Date().toISOString(),
    repetitions:
      typeof raw.repetitions === "number"
        ? raw.repetitions
        : typeof raw.repetitionTimes === "number"
        ? raw.repetitionTimes
        : 0,
    lapses: typeof raw.lapses === "number" ? raw.lapses : 0,
    intervalDays:
      typeof raw.intervalDays === "number" ? raw.intervalDays : 0,
    easinessFactor:
      typeof raw.easinessFactor === "number"
        ? raw.easinessFactor
        : typeof raw.easeFactor === "number"
        ? raw.easeFactor
        : 2.5,
    recentEncounterCount:
      typeof raw.recentEncounterCount === "number"
        ? raw.recentEncounterCount
        : 0,
    jlptLevel:
      raw.jlptLevel ??
      raw.level ??
      raw.proficiencyLevel?.code ??
      raw.levelCode ??
      null,
    knowledgeType: raw.knowledgeType ?? raw.type ?? null,
    status:
      raw.status ??
      ((typeof raw.intervalDays === "number" ? raw.intervalDays : 0) >= 21
        ? "mastered"
        : (typeof raw.intervalDays === "number" ? raw.intervalDays : 0) >= 7
        ? "young"
        : (typeof raw.repetitions === "number" ? raw.repetitions : 0) > 0
        ? "learning"
        : "new"),
    isMastered:
      typeof raw.isMastered === "boolean"
        ? raw.isMastered
        : (typeof raw.intervalDays === "number" && raw.intervalDays >= 21) ||
          (typeof raw.status === "string" && raw.status.toLowerCase() === "mastered"),
    videoContexts: normalizedVideoContexts,
  };
}

/**
 * Chuẩn hóa một câu hỏi từ Swagger QuizQuestionDto (SRS 2.0)
 */
function normalizeQuizQuestion(q: any, idx: number): QuizQuestionDto {
  return {
    itemId: q?.itemId ?? q?.id ?? "",
    bankQuestionId: q?.bankQuestionId ?? null,
    savedItemId: q?.savedItemId ?? null,
    sequence: q?.sequence ?? idx + 1,
    questionType: q?.questionType ?? null,
    questionTypeName: q?.questionTypeName ?? null,
    answerMode: q?.answerMode ?? null,
    question: q?.question ?? "",
    choices: Array.isArray(q?.choices) ? q.choices : [],
    selectedAnswer: q?.selectedAnswer ?? null,
    timeSpentMs: typeof q?.timeSpentMs === "number" ? q.timeSpentMs : 0,
    correctAnswer: q?.correctAnswer ?? null,
    isCorrect: typeof q?.isCorrect === "boolean" ? q.isCorrect : null,
    quality: typeof q?.quality === "number" ? q.quality : null,
    feedback: q?.feedback ?? null,
    explanation: q?.explanation ?? null,
    mediaType: q?.mediaType ?? "NONE",
    mediaUrl: q?.mediaUrl ?? null,
    mediaMetadata: q?.mediaMetadata ?? null,
  };
}

/**
 * Chuẩn hóa phản hồi lượt thi Quiz (QuizAttemptDetailDto)
 */
function normalizeQuizAttempt(raw: any): QuizAttemptDto {
  const rawQuestions = Array.isArray(raw?.questions) ? raw.questions : [];
  return {
    id: raw?.id ?? "",
    status: raw?.status || "InProgress",
    mode: raw?.mode ?? "SrsReview",
    score: raw?.score ?? null,
    totalItems: raw?.totalItems ?? rawQuestions.length,
    answeredItems: raw?.answeredItems ?? 0,
    correctItems: raw?.correctItems ?? null,
    createdAt: raw?.createdAt ?? new Date().toISOString(),
    expiresAt: raw?.expiresAt ?? new Date(Date.now() + 60 * 60 * 1000).toISOString(),
    completedAt: raw?.completedAt ?? null,
    isEvaluated: Boolean(raw?.isEvaluated),
    questions: rawQuestions.map((q: any, idx: number) =>
      normalizeQuizQuestion(q, idx)
    ),
  };
}

/**
 * Trích xuất UUID từ response 201 Created (string UUID trực tiếp, object, hoặc header Location)
 */
function extractUuidFromCreatedResponse(response: any): string | null {
  const rawData = response?.data;
  if (typeof rawData === "string" && rawData.trim().length > 0) {
    return rawData.replace(/^"|"$/g, "").trim();
  }
  if (rawData && typeof rawData === "object") {
    const candidate = rawData.attemptId || rawData.detailId || rawData.id || null;
    if (typeof candidate === "string" && candidate.trim().length > 0) {
      return candidate.trim();
    }
  }
  const locationHeader =
    response?.headers?.location || response?.headers?.Location || "";
  const locMatch = String(locationHeader).match(
    /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i
  );
  return locMatch ? locMatch[0] : null;
}

/**
 * Chuẩn hóa kết quả chấm điểm từ Swagger QuizAttemptResultDto (SRS 2.0)
 */
function normalizeQuizAttemptResult(raw: any): QuizAttemptResultDto {
  const rawList: any[] = Array.isArray(raw?.answers) ? raw.answers : [];

  const normalizedAnswers: QuizAnswerResultDto[] = rawList.map(
    (item: any, idx: number) => ({
      itemId: item?.itemId ?? "",
      bankQuestionId: item?.bankQuestionId ?? null,
      savedItemId: item?.savedItemId ?? null,
      sequence: item?.sequence ?? idx + 1,
      question: item?.question ?? "",
      choices: Array.isArray(item?.choices) ? item.choices : [],
      selectedAnswer: item?.selectedAnswer ?? null,
      correctAnswer: item?.correctAnswer ?? null,
      isCorrect: Boolean(item?.isCorrect),
      timeSpentMs: typeof item?.timeSpentMs === "number" ? item.timeSpentMs : 0,
      quality: typeof item?.quality === "number" ? item.quality : 0,
      feedback: item?.feedback ?? null,
      explanation: item?.explanation ?? null,
      questionType: item?.questionType ?? null,
      questionTypeName: item?.questionTypeName ?? null,
      answerMode: item?.answerMode ?? null,
      mediaType: item?.mediaType ?? "NONE",
      mediaUrl: item?.mediaUrl ?? null,
      mediaMetadata: item?.mediaMetadata ?? null,
    })
  );

  return {
    id: raw?.id ?? "",
    quizId: raw?.quizId ?? "",
    mode: raw?.mode ?? "SrsReview",
    status: raw?.status ?? "Completed",
    score: typeof raw?.score === "number" ? raw.score : 0,
    totalItems: raw?.totalItems ?? normalizedAnswers.length,
    answeredItems: raw?.answeredItems ?? normalizedAnswers.length,
    correctItems: raw?.correctItems ?? 0,
    createdAt: raw?.createdAt ?? new Date().toISOString(),
    completedAt: raw?.completedAt ?? new Date().toISOString(),
    isEvaluated: typeof raw?.isEvaluated === "boolean" ? raw.isEvaluated : true,
    answers: normalizedAnswers,
  };
}

/**
 * Chuẩn hóa nguồn tạo câu hỏi Ngân hàng (Curator | Ai)
 */
export function normalizeBankQuestionSourceType(
  rawSourceType: unknown,
  fallbackStatus?: BankQuestionStatus | string | number | null
): BankQuestionSourceType {
  if (typeof rawSourceType === "string") {
    const normalized = rawSourceType.trim().toLowerCase();
    if (normalized === "ai" || normalized === "2") return "Ai";
    if (normalized === "curator" || normalized === "1") return "Curator";
  } else if (typeof rawSourceType === "number") {
    if (rawSourceType === 2) return "Ai";
    if (rawSourceType === 1) return "Curator";
  }

  return fallbackStatus === "Draft" || fallbackStatus === 1 || fallbackStatus === "1"
    ? "Ai"
    : "Curator";
}

/**
 * Chuẩn hóa câu hỏi Ngân hàng (BankQuestionSummaryDto / BankQuestionDetailDto) sang BankQuestionDto
 */
function normalizeBankQuestion(raw: any): BankQuestionDto {
  const rawStatus = raw?.status;
  const normalizedStatus: BankQuestionStatus =
    rawStatus === "Draft" || rawStatus === 1 || rawStatus === "1"
      ? "Draft"
      : rawStatus === "Published" || rawStatus === 2 || rawStatus === "2"
      ? "Published"
      : raw?.isActive === false
      ? "Draft"
      : "Published";

  const normalizedSourceType = normalizeBankQuestionSourceType(
    raw?.sourceType,
    normalizedStatus
  );

  return {
    id: raw?.id ?? "",
    meaningId: raw?.meaningId ?? "",
    expression: raw?.expression ?? null,
    meaning: raw?.meaning ?? null,
    questionTypeId: raw?.questionTypeId ?? "",
    questionTypeCode: raw?.questionTypeCode ?? null,
    question: raw?.question ?? null,
    answers: Array.isArray(raw?.answers) ? raw.answers : [],
    correctAnswer: raw?.correctAnswer ?? null,
    explanation: raw?.explanation ?? null,
    difficulty: raw?.difficulty != null ? String(raw.difficulty) : null,
    status: normalizedStatus,
    sourceType: normalizedSourceType,
    reviewedAt: raw?.reviewedAt ?? null,
    isActive: typeof raw?.isActive === "boolean" ? raw.isActive : true,
    createdAt: raw?.createdAt ?? "",
    updatedAt: raw?.updatedAt ?? raw?.createdAt ?? "",
    mediaType: raw?.mediaType ?? "NONE",
    mediaUrl: raw?.mediaUrl ?? null,
    mediaMetadata: raw?.mediaMetadata ?? null,
    questionTypeAnswerMode: raw?.questionTypeAnswerMode ?? null,
    questionTypeSrsStage: raw?.questionTypeSrsStage ?? null,
  };
}

/**
 * Service quản lý các lệnh gọi API liên quan đến hệ thống SRS (Spaced Repetition System)
 * Base Path: /api/srs
 * Chuẩn hóa theo Đặc tả Kỹ thuật Backend Rakushu
 */
export const srsApi = {
  // =====================================================================
  // 0. DASHBOARD THỐNG KÊ & PHÂN TÍCH SRS (/api/srs/schedules/metrics)
  // =====================================================================

  /**
   * 0.1 (SRS 2.0) Lấy số liệu thống kê tổng hợp phục vụ render Dashboard / 4 thẻ Header SRS
   * Endpoint: GET /api/srs/schedules/metrics
   */
  getScheduleMetrics: async (timeZone?: string): Promise<SrsDashboardMetricsDto> => {
    const resolvedTz =
      timeZone?.trim() ||
      (typeof Intl !== "undefined"
        ? Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Ho_Chi_Minh"
        : "Asia/Ho_Chi_Minh");
    const response = await axiosClient.get<SrsDashboardMetricsDto>(
      "/api/srs/schedules/metrics",
      { params: { timeZone: resolvedTz } }
    );
    return response.data;
  },

  /**
   * 0.1b (SRS 2.0) Lấy tổng hợp thống kê lịch sử ôn tập Flashcard & Quiz
   * Endpoint: GET /api/srs/history/summary
   */
  getHistorySummary: async (): Promise<SrsHistorySummaryDto> => {
    const response = await axiosClient.get<SrsHistorySummaryDto>(
      "/api/srs/history/summary"
    );
    const data = response.data;
    return {
      flashcard: {
        easy: Math.max(0, Number(data?.flashcard?.easy ?? 0)),
        hard: Math.max(0, Number(data?.flashcard?.hard ?? 0)),
        forgot: Math.max(0, Number(data?.flashcard?.forgot ?? 0)),
      },
      quiz: {
        correct: Math.max(0, Number(data?.quiz?.correct ?? 0)),
        incorrect: Math.max(0, Number(data?.quiz?.incorrect ?? 0)),
        unanswered: Math.max(0, Number(data?.quiz?.unanswered ?? 0)),
      },
    };
  },

  /**
   * 0.2 (SRS 2.0) Lấy chi tiết lịch trình SM-2 và nhật ký ôn tập (Audit Log) của 1 từ vựng
   * Endpoint: GET /api/srs/schedules/{savedItemId}
   */
  getSavedItemSchedule: async (
    savedItemId: string
  ): Promise<SavedItemScheduleDto | null> => {
    if (!savedItemId) return null;
    try {
      const response = await axiosClient.get<SavedItemScheduleDto>(
        `/api/srs/schedules/${savedItemId}`
      );
      return response.data;
    } catch (err: any) {
      if (err?.response?.status === 404 || err?.response?.status === 400) {
        return null;
      }
      throw err;
    }
  },

  // =====================================================================
  // 1. QUẢN LÝ SỔ TAY TỪ VỰNG SRS (SAVED ITEMS: /api/srs/saved-items)
  // =====================================================================

  /**
   * 1.0 (SRS 2.0) Lưu một từ vựng vào Sổ tay cá nhân theo nghĩa (đã decouple khỏi video)
   * Endpoint: POST /api/srs/saved-items
   * @param payload { meaningId: UUID } hoặc chuỗi meaningId
   * @returns savedItemId (UUID) trả về từ 201 Created
   */
  saveSavedItem: async (
    payload: CreateSavedItemRequest | string
  ): Promise<string> => {
    const meaningId = typeof payload === "string" ? payload : payload.meaningId;
    const response = await axiosClient.post<
      string | { id?: string; savedItemId?: string }
    >("/api/srs/saved-items", {
      meaningId,
    });
    const data = response.data;
    if (typeof data === "string") {
      return data;
    }
    return data?.id || data?.savedItemId || "";
  },

  /**
   * 1.0 (SRS 2.0) Lấy danh sách dạng câu hỏi đang hoạt động (Active Question Types)
   * Endpoint: GET /api/srs/question-types
   * Auth: Bearer Token (Curator / Admin)
   */
  getQuestionTypes: async (
    params?: GetQuestionTypesParams
  ): Promise<SrsQuestionTypeDto[]> => {
    try {
      const queryParams: Record<string, any> = {};
      if (params?.includeInactive !== undefined) {
        queryParams.includeInactive = params.includeInactive;
      }
      if (params?.searchTerm && params.searchTerm.trim() !== "") {
        queryParams.searchTerm = params.searchTerm.trim();
      }
      const response = await axiosClient.get<SrsQuestionTypeDto[]>(
        "/api/srs/question-types",
        { params: queryParams }
      );
      return Array.isArray(response.data) ? response.data : [];
    } catch (err: any) {
      console.warn("Lỗi khi tải danh sách question-types từ Backend:", err);
      return [];
    }
  },

  /**
   * 1.0a Lấy danh sách dạng câu hỏi cho màn hình quản trị CRUD (throw lỗi khi API fail)
   * Endpoint: GET /api/srs/question-types?includeInactive=true&searchTerm=...
   */
  getQuestionTypesList: async (
    params?: GetQuestionTypesParams
  ): Promise<SrsQuestionTypeDto[]> => {
    const queryParams: Record<string, any> = {};
    if (params?.includeInactive !== undefined) {
      queryParams.includeInactive = params.includeInactive;
    }
    if (params?.searchTerm && params.searchTerm.trim() !== "") {
      queryParams.searchTerm = params.searchTerm.trim();
    }
    const response = await axiosClient.get<SrsQuestionTypeDto[]>(
      "/api/srs/question-types",
      { params: queryParams }
    );
    return Array.isArray(response.data) ? response.data : [];
  },

  /**
   * 1.0b Lấy chi tiết một dạng câu hỏi theo ID
   * Endpoint: GET /api/srs/question-types/{id}
   */
  getQuestionTypeById: async (id: string): Promise<SrsQuestionTypeDto> => {
    const response = await axiosClient.get<SrsQuestionTypeDto>(
      `/api/srs/question-types/${encodeURIComponent(id)}`
    );
    return response.data;
  },

  /**
   * 1.0c Tạo mới một dạng câu hỏi SRS
   * Endpoint: POST /api/srs/question-types -> 201 Created
   */
  createQuestionType: async (
    payload: CreateQuestionTypePayload
  ): Promise<string> => {
    const response = await axiosClient.post<string | { id?: string }>(
      "/api/srs/question-types",
      payload
    );
    const data = response.data;
    if (typeof data === "string") {
      return data;
    }
    return data?.id || "";
  },

  /**
   * 1.0d Cập nhật dạng câu hỏi SRS (Code cố định sau khi tạo)
   * Endpoint: PUT /api/srs/question-types/{id} -> 204 No Content
   */
  updateQuestionType: async (
    id: string,
    payload: UpdateQuestionTypePayload
  ): Promise<void> => {
    await axiosClient.put(
      `/api/srs/question-types/${encodeURIComponent(id)}`,
      payload
    );
  },

  /**
   * 1.0e Xóa dạng câu hỏi SRS (409 Conflict nếu đang có câu hỏi tham chiếu)
   * Endpoint: DELETE /api/srs/question-types/{id} -> 204 No Content
   */
  deleteQuestionType: async (id: string): Promise<void> => {
    await axiosClient.delete(
      `/api/srs/question-types/${encodeURIComponent(id)}`
    );
  },

  /**
   * 1.1a (SRS 2.0) Lấy danh sách từ vựng đã lưu có phân trang thực (server-side filtering & pagination)
   * Endpoint: GET /api/srs/saved-items
   */
  getSavedItemsPaged: async (
    params?: GetSavedItemsParams
  ): Promise<PaginatedSavedItemsResponse> => {
    const queryParams: Record<string, any> = {};
    if (params?.isActive !== undefined) queryParams.isActive = params.isActive;
    if (params?.filter && params.filter.trim() !== "") {
      queryParams.filter = params.filter.trim();
    } else if (params?.dueOnly) {
      queryParams.filter = "due";
    }
    const effectiveLevel = params?.jlptLevel ?? params?.level;
    if (effectiveLevel && effectiveLevel !== "ALL") queryParams.level = effectiveLevel;
    if (params?.knowledgeType && params.knowledgeType !== "ALL") queryParams.knowledgeType = params.knowledgeType;
    if (params?.status && params.status !== "ALL") queryParams.status = params.status;
    if (params?.search && params.search.trim() !== "") queryParams.search = params.search.trim();
    if (params?.dueDate && params.dueDate.trim() !== "") queryParams.dueDate = params.dueDate.trim();
    if (params?.timeZone && params.timeZone.trim() !== "") {
      queryParams.timeZone = params.timeZone.trim();
    } else if (
      (params?.dueDate || params?.dueOnly || queryParams.filter === "due") &&
      typeof Intl !== "undefined"
    ) {
      queryParams.timeZone =
        Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Ho_Chi_Minh";
    }
    if (params?.sortBy && params.sortBy.trim() !== "") queryParams.sortBy = params.sortBy.trim();
    if (params?.sortOrder) queryParams.sortOrder = params.sortOrder;
    if (params?.page !== undefined) queryParams.page = params.page;
    if (params?.pageSize !== undefined) queryParams.pageSize = params.pageSize;

    const response = await axiosClient.get<any>("/api/srs/saved-items", {
      params: Object.keys(queryParams).length > 0 ? queryParams : undefined,
    });

    const data = response.data;
    const rawList = Array.isArray(data)
      ? data
      : Array.isArray(data?.items)
      ? data.items
      : Array.isArray(data?.data)
      ? data.data
      : [];

    const normalizedItems: SrsItemDto[] = rawList.map(normalizeSrsItem);
    const resolvedPageNumber =
      typeof data?.pageNumber === "number" ? data.pageNumber : params?.page ?? 1;
    const resolvedPageSize =
      typeof data?.pageSize === "number"
        ? data.pageSize
        : params?.pageSize ?? (normalizedItems.length || 20);
    const resolvedTotalCount =
      typeof data?.totalCount === "number" ? data.totalCount : normalizedItems.length;
    const resolvedTotalPages =
      typeof data?.totalPages === "number"
        ? data.totalPages
        : resolvedTotalCount > 0 && resolvedPageSize > 0
        ? Math.ceil(resolvedTotalCount / resolvedPageSize)
        : 0;

    return {
      items: normalizedItems,
      pageNumber: resolvedPageNumber,
      pageSize: resolvedPageSize,
      totalCount: resolvedTotalCount,
      totalPages: resolvedTotalPages,
      hasPreviousPage:
        typeof data?.hasPreviousPage === "boolean"
          ? data.hasPreviousPage
          : resolvedPageNumber > 1,
      hasNextPage:
        typeof data?.hasNextPage === "boolean"
          ? data.hasNextPage
          : resolvedPageNumber < resolvedTotalPages,
    };
  },

  /**
   * 1.1 (SRS 2.0) Lấy danh sách từ vựng đã lưu (hỗ trợ đầy đủ bộ lọc Level, KnowledgeType, Status, Search)
   * Endpoint: GET /api/srs/saved-items
   */
  getSavedItems: async (
    params?: GetSavedItemsParams
  ): Promise<SrsItemDto[]> => {
    const paged = await srsApi.getSavedItemsPaged(params);
    return paged.items;
  },

  /**
   * Thống kê Ma trận Độ phủ 5x5: GET /api/srs/statistics/coverage
   * Trả về kết quả câu truy vấn SQL: GROUP BY pl.code, ku.knowledge_type
   */
  getCoverageStatistics: async (): Promise<SrsCoverageStatisticsDto> => {
    const response = await axiosClient.get<SrsCoverageStatisticsDto>("/api/srs/statistics/coverage");
    return response.data;
  },

  /**
   * 1.2 (SRS 2.0) Bật/tắt trạng thái kích hoạt ôn tập của từ vựng (thay thế suspend/resume)
   * Endpoint: PUT /api/srs/saved-items/{id}
   * @param id Mã định danh SavedItem (UUID)
   * @param payload boolean hoặc { isActive: boolean }
   * @returns 204 No Content
   */
  toggleSavedItemActive: async (
    id: string,
    payload: boolean | ToggleSavedItemActiveRequest
  ): Promise<void> => {
    const isActive = typeof payload === "boolean" ? payload : payload.isActive;
    await axiosClient.put(`/api/srs/saved-items/${id}`, { isActive });
  },

  /**
   * 1.4 (SRS 2.0) Xóa vĩnh viễn từ vựng khỏi sổ tay (cascade-delete lịch SM-2 & lịch sử)
   * Endpoint: DELETE /api/srs/saved-items/{id}
   * @param id Mã định danh SavedItem (UUID)
   * @returns 204 No Content
   */
  deleteSavedItem: async (id: string): Promise<void> => {
    await axiosClient.delete(`/api/srs/saved-items/${id}`);
  },

  /**
   * 1.5 (SRS 2.0) Lấy chi tiết một thẻ từ vựng kèm đa ngữ cảnh video & AWS S3 Presigned URLs
   * Endpoint: GET /api/srs/saved-items/{id}
   */
  getSavedItemById: async (id: string): Promise<SrsItemDto | null> => {
    if (!id) return null;
    try {
      const response = await axiosClient.get<any>(`/api/srs/saved-items/${id}`);
      return normalizeSrsItem(response.data);
    } catch (err: any) {
      if (err?.response?.status === 404 || err?.response?.status === 400) {
        return null;
      }
      throw err;
    }
  },

  // =====================================================================
  // 2. VÒNG ĐỜI BÀI KIỂM TRA & ÔN TẬP (SRS 2.0: /api/srs/quizzes & /api/srs/attempts)
  // =====================================================================

  /**
   * 2.1 (SRS 2.0) Khởi tạo bài Quiz mới & tải ngay bộ câu hỏi chi tiết
   * Endpoints: POST /api/srs/quizzes -> GET /api/srs/attempts/{attemptId}
   */
  createQuiz: async (payload: CreateQuizRequest): Promise<QuizAttemptDto> => {
    if (_inFlightCreateQuiz) {
      return _inFlightCreateQuiz;
    }

    const requestBody: CreateQuizRequest = {
      itemIds: payload.itemIds ?? null,
      ...(payload.mode ? { mode: payload.mode } : {}),
      ...(typeof payload.discardActive === "boolean"
        ? { discardActive: payload.discardActive }
        : {}),
    };

    _inFlightCreateQuiz = (async () => {
      try {
        const response = await axiosClient.post<any>(
          "/api/srs/quizzes",
          requestBody
        );
        const rawData = response?.data;

        // Trích xuất danh sách các từ bị bỏ qua do ngân hàng chưa có câu hỏi
        const listCandidate =
          rawData?.skippedItems ||
          rawData?.SkippedItems ||
          rawData?.data?.skippedItems ||
          rawData?.data?.SkippedItems;

        const rawSkippedItems: SkippedItemDto[] = Array.isArray(listCandidate)
          ? listCandidate.map((item: any) => ({
              expression: item?.expression || item?.Expression || "",
              reading: item?.reading || item?.Reading || null,
            }))
          : [];

        // 1. Trường hợp 201 Created trả về UUID string trực tiếp hoặc object
        let newAttemptId: string | null = null;
        if (typeof rawData === "string" && rawData.trim().length > 0) {
          newAttemptId = rawData.replace(/^"|"$/g, "").trim();
        } else if (rawData && typeof rawData === "object") {
          newAttemptId =
            rawData.attemptId ||
            rawData.AttemptId ||
            rawData.id ||
            rawData.Id ||
            rawData.data?.attemptId ||
            rawData.data?.id ||
            null;
        }

        // 2. Fallback đọc UUID từ header Location nếu body rỗng
        if (!newAttemptId) {
          const locationHeader =
            response?.headers?.location || response?.headers?.Location || "";
          const locMatch = String(locationHeader).match(
            /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i
          );
          if (locMatch) newAttemptId = locMatch[0];
        }

        // 3. Fallback cuối: truy vấn phiên InProgress vừa tạo trên Backend
        if (!newAttemptId) {
          const activeList = await srsApi.getAttempts({
            status: "InProgress",
            pageNumber: 1,
            pageSize: 1,
          });
          newAttemptId = activeList?.items?.[0]?.id || null;
        }

        if (!newAttemptId) {
          throw new Error(
            "Tạo bài Quiz thành công nhưng không lấy được attemptId từ Server."
          );
        }

        if (
          rawData &&
          typeof rawData === "object" &&
          Array.isArray(rawData.questions)
        ) {
          const normalized = normalizeQuizAttempt(rawData);
          return {
            ...normalized,
            skippedItems: rawSkippedItems,
          };
        }

        const fetchedAttempt = await srsApi.getAttemptById(newAttemptId);
        return {
          ...fetchedAttempt,
          skippedItems: rawSkippedItems,
        };
      } finally {
        setTimeout(() => {
          _inFlightCreateQuiz = null;
        }, 1200);
      }
    })();

    return _inFlightCreateQuiz;
  },

  /**
   * 2.2 (SRS 2.0) Lấy danh sách lượt làm Quiz có phân trang & lọc theo trạng thái
   * Endpoint: GET /api/srs/attempts
   */
  getAttempts: async (
    params?: GetQuizAttemptsParams
  ): Promise<QuizAttemptPaginatedList> => {
    const query: Record<string, any> = {};
    if (params?.status !== undefined && params.status !== "") {
      query.status = params.status;
    }
    if (params?.pageNumber !== undefined) {
      query.pageNumber = params.pageNumber;
    }
    if (params?.pageSize !== undefined) {
      query.pageSize = params.pageSize;
    }

    const response = await axiosClient.get<QuizAttemptPaginatedList>(
      "/api/srs/attempts",
      { params: query }
    );
    return response.data;
  },

  /**
   * 2.3 (SRS 2.0) Lấy chi tiết lượt thi (dùng khi mới tạo xong, đang làm dở InProgress, hoặc xem lại)
   * Endpoint: GET /api/srs/attempts/{attemptId}
   */
  getAttemptById: async (attemptId: string): Promise<QuizAttemptDto> => {
    const response = await axiosClient.get<QuizAttemptDetailDto>(
      `/api/srs/attempts/${attemptId}`
    );
    return normalizeQuizAttempt(response.data);
  },

  /**
   * 2.4 (SRS 2.0) Lưu đáp án cho 1 câu hỏi trong lượt thi đang làm (Create Attempt Detail)
   * Endpoint: POST /api/srs/attempts/{attemptId}/details
   * @returns raw detailId (UUID) để phục vụ cập nhật đáp án nếu học viên đổi lựa chọn
   */
  createAttemptDetail: async (
    attemptId: string,
    payload: CreateAttemptDetailRequest
  ): Promise<string> => {
    const requestBody: CreateAttemptDetailRequest = {
      quizItemId: payload.quizItemId,
      selectedAnswer: payload.selectedAnswer ?? null,
      timeSpentMs: Math.max(0, Math.round(payload.timeSpentMs || 0)),
    };
    const response = await axiosClient.post<any>(
      `/api/srs/attempts/${attemptId}/details`,
      requestBody
    );
    return extractUuidFromCreatedResponse(response) || "";
  },

  /**
   * 2.5 (SRS 2.0) Cập nhật lại đáp án đã lưu trước khi nộp bài (Update Attempt Detail)
   * Endpoint: PUT /api/srs/attempts/{attemptId}/details/{detailId}
   */
  updateAttemptDetail: async (
    attemptId: string,
    detailId: string,
    payload: UpdateAttemptDetailRequest
  ): Promise<void> => {
    const requestBody: UpdateAttemptDetailRequest = {
      selectedAnswer: payload.selectedAnswer ?? null,
      timeSpentMs: Math.max(0, Math.round(payload.timeSpentMs || 0)),
    };
    await axiosClient.put(
      `/api/srs/attempts/${attemptId}/details/${detailId}`,
      requestBody
    );
  },

  /**
   * 2.5b (SRS 2.0) Xóa đáp án đã lưu khi học viên hủy chọn câu hỏi (Deselect / Unanswered)
   * Endpoint: DELETE /api/srs/attempts/{attemptId}/details/{detailId}
   */
  deleteAttemptDetail: async (
    attemptId: string,
    detailId: string
  ): Promise<void> => {
    await axiosClient.delete(
      `/api/srs/attempts/${attemptId}/details/${detailId}`
    );
  },

  /**
   * 2.6 (SRS 2.0) Nộp bài thi, chốt điểm, cập nhật SM-2 & kích hoạt chấm AI bất đồng bộ
   * Endpoints: PATCH /api/srs/attempts/{attemptId}/submit -> GET /api/srs/attempts/{attemptId}/result
   */
  submitAttempt: async (
    attemptId: string
  ): Promise<QuizAttemptResultDto> => {
    if (_inFlightSubmitQuiz.has(attemptId)) {
      return _inFlightSubmitQuiz.get(attemptId)!;
    }

    const promise = (async () => {
      try {
        await axiosClient.patch(`/api/srs/attempts/${attemptId}/submit`);
        return await srsApi.getAttemptResult(attemptId);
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
   * 2.7 (SRS 2.0) Lấy kết quả tổng kết & phản hồi AI của bài thi đã nộp
   * Endpoint: GET /api/srs/attempts/{attemptId}/result
   */
  getAttemptResult: async (
    attemptId: string
  ): Promise<QuizAttemptResultDto> => {
    const response = await axiosClient.get<QuizAttemptResultDto>(
      `/api/srs/attempts/${attemptId}/result`
    );
    return normalizeQuizAttemptResult(response.data);
  },

  /**
   * 2.8 (SRS 2.0) Tạo lượt thi mới từ đề Quiz gốc (Retry Quiz)
   * Endpoints: POST /api/srs/quizzes/{quizId}/retry -> GET /api/srs/attempts/{newAttemptId}
   */
  retryQuiz: async (quizId: string): Promise<QuizAttemptDto> => {
    let response: any;
    try {
      response = await axiosClient.post<any>(
        `/api/srs/quizzes/${quizId}/retry`
      );
    } catch (err: any) {
      const status = err?.response?.status;
      const errCode =
        err?.response?.data?.errorCode || err?.response?.data?.code || "";
      const detailStr = String(err?.response?.data?.detail || "");
      if (
        status === 409 ||
        errCode === "QUIZ_ATTEMPT.ALREADY_IN_PROGRESS" ||
        detailStr.toLowerCase().includes("in progress")
      ) {
        try {
          const activeList = await srsApi.getAttempts({
            status: "InProgress",
            pageNumber: 1,
            pageSize: 1,
          });
          const stuckId = activeList?.items?.[0]?.id;
          if (stuckId) {
            await srsApi.deleteAttempt(stuckId);
            response = await axiosClient.post<any>(
              `/api/srs/quizzes/${quizId}/retry`
            );
          } else {
            throw err;
          }
        } catch {
          throw err;
        }
      } else {
        throw err;
      }
    }

    let newAttemptId = extractUuidFromCreatedResponse(response);

    if (!newAttemptId) {
      const activeList = await srsApi.getAttempts({
        status: "InProgress",
        pageNumber: 1,
        pageSize: 1,
      });
      newAttemptId = activeList?.items?.[0]?.id || null;
    }

    if (!newAttemptId) {
      throw new Error("Tạo lượt làm lại thành công nhưng không nhận được attemptId.");
    }

    return await srsApi.getAttemptById(newAttemptId);
  },

  /**
   * 2.9 (SRS 2.0) Hủy mềm lượt thi đang InProgress (Soft Cancel -> Canceled)
   * Endpoint: DELETE /api/srs/attempts/{attemptId}
   */
  deleteAttempt: async (attemptId: string): Promise<void> => {
    await axiosClient.delete(`/api/srs/attempts/${attemptId}`);
  },

  /**
   * 2.9b (SRS 2.0) Chốt trạng thái hết hạn (Expired) cho lượt thi quá hạn expiresAt
   * Gọi PATCH /api/srs/attempts/{attemptId}/submit: Backend cập nhật Expired (400 QUIZ_ATTEMPT.EXPIRED).
   */
  expireAttempt: async (attemptId: string): Promise<void> => {
    if (!attemptId) return;
    try {
      await axiosClient.patch(`/api/srs/attempts/${attemptId}/submit`);
    } catch (err: any) {
      const status = err?.response?.status;
      const errCode =
        err?.response?.data?.errorCode || err?.response?.data?.code || "";
      if (
        status === 400 ||
        status === 404 ||
        status === 409 ||
        errCode === "QUIZ_ATTEMPT.EXPIRED" ||
        errCode === "QUIZ_ATTEMPT.ALREADY_COMPLETED"
      ) {
        return;
      }
      throw err;
    } finally {
      if (typeof window !== "undefined") {
        try {
          if (localStorage.getItem("srs_active_attempt_id") === attemptId) {
            localStorage.removeItem("srs_active_attempt_id");
          }
          if (sessionStorage.getItem("srs_active_attempt_id") === attemptId) {
            sessionStorage.removeItem("srs_active_attempt_id");
          }
        } catch {}
      }
    }
  },

  // =====================================================================
  // 3. PHIÊN HỌC THẺ GHI NHỚ FLASHCARD & VIDEO CONTEXT (/api/srs/flashcard-sessions)
  // =====================================================================

  /**
   * 3.1 (SRS 2.0) Khởi tạo phiên học thẻ ghi nhớ Flashcard từ danh sách itemIds
   * Endpoint: POST /api/srs/flashcard-sessions
   * @param payload { itemIds: UUID[] }
   */
  createFlashcardSession: async (
    payload: CreateFlashcardSessionRequest
  ): Promise<FlashcardSessionDto> => {
    const response = await axiosClient.post<any>(
      "/api/srs/flashcard-sessions",
      {
        itemIds: payload.itemIds,
        discardActive: Boolean(payload.discardActive),
      }
    );
    const data = response.data;
    const listCandidate =
      data?.skippedItems ||
      data?.SkippedItems ||
      data?.data?.skippedItems ||
      data?.data?.SkippedItems;

    const rawSkippedItems: SkippedItemDto[] = Array.isArray(listCandidate)
      ? listCandidate.map((item: any) => ({
          expression: item?.expression || item?.Expression || "",
          reading: item?.reading || item?.Reading || null,
        }))
      : [];

    const hasCardsPayload =
      data &&
      typeof data === "object" &&
      ((Array.isArray(data.cards) && data.cards.length > 0) ||
        (Array.isArray(data.items) && data.items.length > 0));

    if (hasCardsPayload) {
      return {
        ...normalizeFlashcardSession(data),
        skippedItems: rawSkippedItems,
      };
    }

    // Swagger 201 Created có thể trả về UUID string, object { sessionId }, header Location hoặc body rỗng
    const uuidRegex =
      /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;
    let createdSessionId = "";

    if (typeof data === "string") {
      createdSessionId = data.trim().match(uuidRegex)?.[0] || data.trim();
    } else if (data && typeof data === "object") {
      createdSessionId =
        data.sessionId ||
        data.SessionId ||
        data.id ||
        data.Id ||
        data.data?.sessionId ||
        data.data?.id ||
        "";
    }

    if (!createdSessionId) {
      const locationHeader =
        response.headers?.location || response.headers?.Location || "";
      if (typeof locationHeader === "string" && locationHeader) {
        createdSessionId = locationHeader.match(uuidRegex)?.[0] || "";
      }
    }

    if (!createdSessionId) {
      const activeList = await srsApi.getFlashcardSessions({
        status: "InProgress",
        pageNumber: 1,
        pageSize: 1,
      });
      createdSessionId = activeList.items?.[0]?.id || "";
    }

    if (createdSessionId) {
      const session = await srsApi.getFlashcardSession(createdSessionId);
      return {
        ...session,
        skippedItems: rawSkippedItems,
      };
    }

    return {
      ...normalizeFlashcardSession(data),
      skippedItems: rawSkippedItems,
    };
  },

  /**
   * 3.1b (SRS 2.0) Lấy danh sách lịch sử các phiên học Flashcard (có phân trang & lọc status)
   * Endpoint: GET /api/srs/flashcard-sessions
   * Query params: status (InProgress, Completed, Expired, Canceled), pageNumber, pageSize
   */
  getFlashcardSessions: async (
    params?: GetFlashcardSessionsParams
  ): Promise<FlashcardSessionPaginatedList> => {
    const queryParams: Record<string, any> = {};
    if (params?.status) queryParams.status = params.status;
    if (params?.pageNumber !== undefined) queryParams.pageNumber = params.pageNumber;
    if (params?.pageSize !== undefined) queryParams.pageSize = params.pageSize;

    const response = await axiosClient.get<any>("/api/srs/flashcard-sessions", {
      params: Object.keys(queryParams).length > 0 ? queryParams : undefined,
    });
    const data = response.data || {};
    const items = Array.isArray(data)
      ? data
      : Array.isArray(data.items)
      ? data.items
      : [];

    return {
      items,
      pageNumber: data.pageNumber ?? params?.pageNumber ?? 1,
      totalPages: data.totalPages ?? 1,
      totalCount: data.totalCount ?? items.length,
      hasPreviousPage: Boolean(data.hasPreviousPage),
      hasNextPage: Boolean(data.hasNextPage),
    };
  },

  /**
   * 3.2 (SRS 2.0) Xem chi tiết / Tiếp tục phiên học thẻ Flashcard khi chưa hết hạn (1 giờ)
   * Endpoint: GET /api/srs/flashcard-sessions/{sessionId}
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
   * 3.2b (SRS 2.0) Chấm điểm On-Demand 1 thẻ trong phiên học Flashcard (lần đầu tạo item)
   * Endpoint: POST /api/srs/flashcard-sessions/{sessionId}/items
   * @returns itemId (UUID) của bản ghi flashcard_session_items vừa tạo (201 Created)
   */
  createFlashcardSessionItem: async (
    sessionId: string,
    payload: CreateFlashcardSessionItemRequest
  ): Promise<string> => {
    const response = await axiosClient.post<
      string | { itemId?: string; id?: string }
    >(`/api/srs/flashcard-sessions/${sessionId}/items`, {
      savedItemId: payload.savedItemId,
      rating: payload.rating,
    });
    const data = response.data;
    if (typeof data === "string") {
      return data.trim();
    }
    if (data && typeof data === "object") {
      return data.itemId || data.id || "";
    }
    return "";
  },

  /**
   * 3.2c (SRS 2.0) Cập nhật lại rating ('Forgot' | 'Hard' | 'Easy') cho thẻ đã đánh giá trước khi nộp
   * Endpoint: PUT /api/srs/flashcard-sessions/{sessionId}/items/{itemId}
   * @returns 204 No Content
   */
  updateFlashcardSessionItem: async (
    sessionId: string,
    itemId: string,
    payload: UpdateFlashcardSessionItemRequest | FlashcardRatingType
  ): Promise<void> => {
    const rating = typeof payload === "string" ? payload : payload.rating;
    await axiosClient.put(
      `/api/srs/flashcard-sessions/${sessionId}/items/${itemId}`,
      { rating }
    );
  },

  /**
   * 3.3 (SRS 2.0) Nộp kết quả hoàn thành phiên học thẻ Flashcard (bắt buộc dùng PATCH, không cần body)
   * Endpoint: PATCH /api/srs/flashcard-sessions/{sessionId}/submit -> 204 No Content
   */
  submitFlashcardSession: async (
    sessionId: string,
    _payload?: SubmitFlashcardSessionRequest
  ): Promise<SubmitFlashcardSessionResponse> => {
    await axiosClient.patch(`/api/srs/flashcard-sessions/${sessionId}/submit`);
    if (typeof window !== "undefined") {
      try {
        if (localStorage.getItem("srs_active_flashcard_session_id") === sessionId) {
          localStorage.removeItem("srs_active_flashcard_session_id");
        }
      } catch {}
    }

    return {
      sessionId,
      status: "Completed",
      completedAt: new Date().toISOString(),
    };
  },

  /**
   * 3.4 (SRS 2.0) Hủy phiên học thẻ Flashcard dở dang (chuyển trạng thái Canceled, giải phóng khóa)
   * Endpoint: DELETE /api/srs/flashcard-sessions/{sessionId} -> 204 No Content
   */
  deleteFlashcardSession: async (sessionId: string): Promise<void> => {
    await axiosClient.delete(`/api/srs/flashcard-sessions/${sessionId}`);
    if (typeof window !== "undefined") {
      try {
        if (localStorage.getItem("srs_active_flashcard_session_id") === sessionId) {
          localStorage.removeItem("srs_active_flashcard_session_id");
        }
      } catch {}
    }
  },

  /**
   * 3.4b (SRS 2.0) Chốt trạng thái hết hạn (Expired) cho phiên Flashcard đã quá expiresAt
   * Gọi PATCH /api/srs/flashcard-sessions/{sessionId}/submit: Backend cập nhật Expired (400 FLASHCARD_SESSION.EXPIRED).
   */
  expireFlashcardSession: async (sessionId: string): Promise<void> => {
    if (!sessionId) return;
    try {
      await axiosClient.patch(`/api/srs/flashcard-sessions/${sessionId}/submit`);
    } catch (err: any) {
      const status = err?.response?.status;
      const errCode =
        err?.response?.data?.errorCode || err?.response?.data?.code || "";
      if (
        status === 400 ||
        status === 404 ||
        status === 409 ||
        errCode === "FLASHCARD_SESSION.EXPIRED" ||
        errCode === "FLASHCARD_SESSION.ALREADY_COMPLETED"
      ) {
        return;
      }
      throw err;
    } finally {
      if (typeof window !== "undefined") {
        try {
          if (localStorage.getItem("srs_active_flashcard_session_id") === sessionId) {
            localStorage.removeItem("srs_active_flashcard_session_id");
          }
        } catch {}
      }
    }
  },

  // =====================================================================
  // 4. QUẢN LÝ NGÂN HÀNG CÂU HỎI GIÁM TUYỂN (SRS 2.0: /api/srs/questions)
  // =====================================================================

  /**
   * 4.1 (SRS 2.0) Lấy danh sách câu hỏi ngân hàng có lọc & phân trang
   * Endpoint: GET /api/srs/questions
   */
  getQuestions: async (
    params?: GetBankQuestionsParams
  ): Promise<BankQuestionDto[]> => {
    const query: Record<string, any> = {};
    if (params?.meaningId) query.meaningId = params.meaningId;
    if (params?.questionTypeId) query.questionTypeId = params.questionTypeId;
    if (params?.difficulty !== undefined && params.difficulty !== "") {
      query.difficulty = String(params.difficulty);
    }
    if (params?.status) query.status = params.status;
    if (params?.sourceType && params.sourceType !== "ALL") {
      query.sourceType = params.sourceType;
    }
    if (params?.isActive !== undefined) query.isActive = params.isActive;
    if (params?.page !== undefined) query.page = params.page;
    if (params?.pageSize !== undefined) query.pageSize = params.pageSize;

    const response = await axiosClient.get<any>("/api/srs/questions", {
      params: query,
    });
    const data = response.data;
    const rawList: any[] = Array.isArray(data)
      ? data
      : Array.isArray(data?.items)
      ? data.items
      : [];
    return rawList.map(normalizeBankQuestion);
  },

  /**
   * 4.1b (SRS 2.0) Lấy hàng đợi câu hỏi chờ kiểm duyệt (có phân trang + lọc Level, Dạng câu hỏi, Media, Tìm kiếm)
   * Endpoint: GET /api/srs/questions/review-queue
   */
  getQuestionReviewQueue: async (
    params: GetBankQuestionReviewQueueParams = {}
  ): Promise<BankQuestionReviewQueueResponseDto> => {
    const query: Record<string, string | number> = {};
    if (params.status) query.status = params.status;
    if (params.sourceType && params.sourceType !== "ALL") {
      query.sourceType = params.sourceType;
    }
    if (params.level && params.level !== "ALL") query.level = params.level;
    if (params.questionTypeCode && params.questionTypeCode !== "ALL") {
      query.questionTypeCode = params.questionTypeCode;
    }
    if (params.mediaType && params.mediaType !== "ALL") {
      query.mediaType = params.mediaType;
    }
    if (params.search && params.search.trim() !== "") {
      query.search = params.search.trim();
    }
    if (params.page !== undefined) query.page = params.page;
    if (params.pageSize !== undefined) query.pageSize = params.pageSize;

    const response = await axiosClient.get<BankQuestionReviewQueueResponseDto>(
      "/api/srs/questions/review-queue",
      { params: query }
    );
    const data = response.data;
    return {
      ...data,
      items: Array.isArray(data?.items)
        ? data.items.map((item) => ({
            ...item,
            sourceType: normalizeBankQuestionSourceType(item.sourceType, item.status),
          }))
        : [],
    };
  },

  /**
   * 4.2 (SRS 2.0) Tạo mới câu hỏi trong ngân hàng (LinguisticCurator)
   * Endpoint: POST /api/srs/questions -> 201 Created trả về raw UUID (questionId)
   */
  createQuestion: async (
    payload: CreateBankQuestionPayload
  ): Promise<string> => {
    const segmentId =
      typeof payload.mediaMetadata === "object" && payload.mediaMetadata !== null
        ? payload.mediaMetadata.segmentId?.trim() || null
        : null;

    const body: Record<string, any> = {
      knowledgeMeaningId: payload.knowledgeMeaningId,
      questionTypeId: payload.questionTypeId,
      question: payload.question ?? null,
      answers: payload.answers ?? null,
      correctAnswer: payload.correctAnswer ?? null,
      ...(payload.explanation !== undefined ? { explanation: payload.explanation } : {}),
      ...(payload.isActive !== undefined ? { isActive: payload.isActive } : {}),
      ...(payload.mediaMetadata !== undefined
        ? { mediaMetadata: segmentId ? { segmentId } : null }
        : {}),
    };

    const response = await axiosClient.post<any>("/api/srs/questions", body);
    invalidateBankStatsCache();
    return extractUuidFromCreatedResponse(response) || "";
  },

  /**
   * 4.3 (SRS 2.0) Xem chi tiết một câu hỏi trong ngân hàng
   * Endpoint: GET /api/srs/questions/{id}
   */
  getQuestionById: async (id: string): Promise<BankQuestionDto> => {
    const response = await axiosClient.get<any>(`/api/srs/questions/${id}`);
    return normalizeBankQuestion(response.data);
  },

  /**
   * 4.4 (SRS 2.0) Cập nhật nội dung, đáp án, giải thích, độ khó & media của câu hỏi
   * Endpoint: PUT /api/srs/questions/{id} -> 204 No Content
   */
  updateQuestion: async (
    id: string,
    payload: UpdateBankQuestionPayload
  ): Promise<void> => {
    const segmentId =
      typeof payload.mediaMetadata === "object" && payload.mediaMetadata !== null
        ? payload.mediaMetadata.segmentId?.trim() || null
        : null;

    const body: Record<string, any> = {
      ...(payload.question !== undefined ? { question: payload.question } : {}),
      ...(payload.answers !== undefined ? { answers: payload.answers } : {}),
      ...(payload.correctAnswer !== undefined
        ? { correctAnswer: payload.correctAnswer }
        : {}),
      ...(payload.explanation !== undefined
        ? { explanation: payload.explanation }
        : {}),
      ...(payload.mediaMetadata !== undefined
        ? { mediaMetadata: segmentId ? { segmentId } : null }
        : {}),
    };

    await axiosClient.put(`/api/srs/questions/${id}`, body);
    invalidateBankStatsCache();
  },

  /**
   * 4.5 (SRS 2.0) Xóa câu hỏi (xóa cứng nếu chưa dùng trong Quiz; ẩn mềm isActive=false nếu đã có lịch sử Quiz)
   * Endpoint: DELETE /api/srs/questions/{id} -> 204 No Content
   */
  deleteQuestion: async (id: string): Promise<void> => {
    await axiosClient.delete(`/api/srs/questions/${id}`);
    invalidateBankStatsCache();
  },

  /**
   * 4.6 (SRS 2.0) Duyệt câu hỏi nháp từ LLM sinh ra (Curator)
   * Endpoint: PATCH /api/srs/questions/{id}/approve -> 200 OK / 204 No Content
   * Chuyển trạng thái: Draft -> Published
   */
  approveQuestion: async (id: string): Promise<void> => {
    await axiosClient.patch(`/api/srs/questions/${id}/approve`);
    invalidateBankStatsCache();
  },

  /**
   * 4.7 (SRS 2.0) Lấy toàn bộ danh sách câu hỏi trong ngân hàng & tự động tổng hợp KPIs
   * Hỗ trợ tìm kiếm, lọc tức thì trên toàn bộ 700+ câu hỏi không bị sót trang
   */
  getAllQuestions: async (
    forceRefresh: boolean = false
  ): Promise<{ questions: BankQuestionDto[]; stats: BankQuestionStatsDto }> => {
    if (
      !forceRefresh &&
      _cachedAllBankQuestions &&
      Date.now() - _cachedAllBankQuestions.timestamp < 30_000
    ) {
      return _cachedAllBankQuestions;
    }

    const pageSize = 100;
    const firstPage = await srsApi.getQuestions({ page: 1, pageSize });
    const allRaw: BankQuestionDto[] = [...firstPage];

    let pageStart = 2;
    let hasMore = firstPage.length === pageSize;
    while (hasMore) {
      const pageNumbers = Array.from({ length: 10 }, (_, i) => pageStart + i);
      const results = await Promise.all(
        pageNumbers.map((p) =>
          srsApi.getQuestions({ page: p, pageSize }).catch(() => [])
        )
      );
      let foundEmpty = false;
      for (const batch of results) {
        if (Array.isArray(batch) && batch.length > 0) {
          allRaw.push(...batch);
          if (batch.length < pageSize) {
            foundEmpty = true;
            break;
          }
        } else {
          foundEmpty = true;
          break;
        }
      }
      if (foundEmpty || pageStart > 50) {
        hasMore = false;
      } else {
        pageStart += 10;
      }
    }

    // Loại trừ câu hỏi đã bị xóa mềm (Status == Published nhưng isActive === false)
    // và khử trùng lặp (nếu có id trùng do chênh lệch paging)
    const seenIds = new Set<string>();
    const validQuestions: BankQuestionDto[] = [];
    for (const q of allRaw) {
      if (q.status === "Published" && q.isActive === false) continue;
      if (seenIds.has(q.id)) continue;
      seenIds.add(q.id);
      validQuestions.push(q);
    }

    const total = validQuestions.length;
    const draft = validQuestions.filter((q) => q.status === "Draft").length;
    const published = validQuestions.filter(
      (q) => q.status === "Published" && q.isActive !== false
    ).length;
    const media = validQuestions.filter(
      (q) => q.mediaType && q.mediaType.toUpperCase() !== "NONE"
    ).length;

    const statsResult: BankQuestionStatsDto = { total, draft, published, media };

    _cachedAllBankQuestions = {
      questions: validQuestions,
      stats: statsResult,
      timestamp: Date.now(),
    };
    _cachedBankStats = {
      data: statsResult,
      timestamp: Date.now(),
    };

    return _cachedAllBankQuestions;
  },

  /**
   * 4.8 (SRS 2.0) Thống kê toàn bộ Ngân hàng Câu hỏi trong Database (Không giới hạn bởi bảng hiện tại)
   * Tái sử dụng dữ liệu từ getAllQuestions để tính toán số liệu chính xác cấp hệ thống
   */
  getBankQuestionStats: async (
    forceRefresh: boolean = false
  ): Promise<BankQuestionStatsDto> => {
    const res = await srsApi.getAllQuestions(forceRefresh);
    return res.stats;
  },
};
