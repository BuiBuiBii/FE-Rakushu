import { axiosClient } from "./axios-client";
import {
  TargetType,
  ReportStatus,
  PaginatedList,
  CuratorReportSummaryDto,
  CuratorReportDetailDto,
  CuratorOovStatDto,
  GetCuratorOovStatsParams,
  LearnerIssueHistoryDto,
  LearnerIssueSummaryDto,
  SubmitIssuePayload,
  SubmitIssueResponse,
  BankQuestionContextDto,
  CurationTargetSnapshotDto,
  QuestionAnswerOption,
  VideoLearningUnitContextDto,
  MeaningContextDto,
  ShadowingAttemptContextDto,
  ShadowingAssessmentSummaryDto,
} from "@/types/curation";

function parseAnswersList(
  rawAnswers: unknown,
  answersJson?: string | null
): Array<string | QuestionAnswerOption> {
  if (Array.isArray(rawAnswers)) {
    return rawAnswers;
  }
  if (typeof answersJson === "string" && answersJson.trim().length > 0) {
    try {
      const parsed = JSON.parse(answersJson);
      return Array.isArray(parsed) ? parsed : [answersJson];
    } catch {
      return [answersJson];
    }
  }
  return [];
}

function normalizeSnapshot(raw: any): CurationTargetSnapshotDto | null {
  if (!raw || typeof raw !== "object") return null;
  return {
    targetType: raw.targetType || "",
    questionTitle: raw.questionTitle ?? null,
    questionTypeCode: raw.questionTypeCode ?? null,
    answers: parseAnswersList(raw.answers, raw.answersJson),
    answersJson: raw.answersJson ?? null,
    correctAnswer: raw.correctAnswer ?? null,
    explanation: raw.explanation ?? null,
    videoId: raw.videoId ?? null,
    videoTitle: raw.videoTitle ?? null,
    startTimeSeconds: raw.startTimeSeconds ?? null,
    endTimeSeconds: raw.endTimeSeconds ?? null,
    originalSentenceJp: raw.originalSentenceJp ?? null,
    subtitleVn: raw.subtitleVn ?? null,
    targetToken: raw.targetToken ?? null,
    startTokenIndex: raw.startTokenIndex ?? null,
    endTokenIndex: raw.endTokenIndex ?? null,
    expression: raw.expression ?? null,
    reading: raw.reading ?? null,
    meaning: raw.meaning ?? null,
    startCharIndex: raw.startCharIndex ?? null,
    endCharIndex: raw.endCharIndex ?? null,
    selectedOovText: raw.selectedOovText ?? null,
    videoSourceType: raw.videoSourceType ?? null,
    shadowingSessionId: raw.shadowingSessionId ?? null,
    shadowingSessionTitle: raw.shadowingSessionTitle ?? null,
    shadowingMaterialName: raw.shadowingMaterialName ?? null,
    shadowingMaterialJapaneseName: raw.shadowingMaterialJapaneseName ?? null,
    shadowingRoleName: raw.shadowingRoleName ?? null,
    shadowingLearnerName: raw.shadowingLearnerName ?? null,
    shadowingOverallScore:
      typeof raw.shadowingOverallScore === "number"
        ? raw.shadowingOverallScore
        : null,
    shadowingAccuracyScore:
      typeof raw.shadowingAccuracyScore === "number"
        ? raw.shadowingAccuracyScore
        : null,
    shadowingPitchSimilarityScore:
      typeof raw.shadowingPitchSimilarityScore === "number"
        ? raw.shadowingPitchSimilarityScore
        : null,
    shadowingOverallFeedback: raw.shadowingOverallFeedback ?? null,
    shadowingAssessedLineCount:
      typeof raw.shadowingAssessedLineCount === "number"
        ? raw.shadowingAssessedLineCount
        : null,
    shadowingSkippedLineCount:
      typeof raw.shadowingSkippedLineCount === "number"
        ? raw.shadowingSkippedLineCount
        : null,
    transcriptSpeakerId: raw.transcriptSpeakerId ?? null,
    speakerId: raw.speakerId ?? null,
    speakerLabel: raw.speakerLabel ?? null,
    speakerName: raw.speakerName ?? null,
    speakerJapaneseName: raw.speakerJapaneseName ?? null,
    speakerThemeColor: raw.speakerThemeColor ?? null,
    mediaType: raw.mediaType ?? null,
    mediaUrl: raw.mediaUrl ?? null,
    mediaMetadata: raw.mediaMetadata ?? null,
    isActive: typeof raw.isActive === "boolean" ? raw.isActive : null,
    isTargetRemoved:
      typeof raw.isTargetRemoved === "boolean" ? raw.isTargetRemoved : null,
  };
}

function normalizeShadowingAssessmentSummary(
  raw: any
): ShadowingAssessmentSummaryDto | null {
  if (!raw || typeof raw !== "object") return null;
  return {
    assessmentId: raw.assessmentId || raw.id || "",
    type: raw.type || raw.assessmentType || "Automated",
    overallScore: typeof raw.overallScore === "number" ? raw.overallScore : null,
    accuracyScore:
      typeof raw.accuracyScore === "number" ? raw.accuracyScore : null,
    pitchSimilarityScore:
      typeof raw.pitchSimilarityScore === "number"
        ? raw.pitchSimilarityScore
        : null,
    overallFeedback: raw.overallFeedback ?? null,
    createdAt: raw.createdAt || "",
  };
}

function normalizeShadowingContext(raw: any): ShadowingAttemptContextDto | null {
  if (!raw || typeof raw !== "object") return null;
  return {
    attemptId: raw.attemptId || "",
    sessionId: raw.sessionId || "",
    sessionTitle: raw.sessionTitle ?? null,
    materialName: raw.materialName || "Bài luyện Shadowing",
    materialJapaneseName: raw.materialJapaneseName ?? null,
    videoTitle: raw.videoTitle ?? null,
    roleName: raw.roleName ?? null,
    learnerName: raw.learnerName ?? null,
    attemptStatus: raw.attemptStatus || "Assessed",
    totalLinesCount: Number(raw.totalLinesCount ?? 0),
    assessedLinesCount: Number(raw.assessedLinesCount ?? 0),
    skippedLinesCount: Number(raw.skippedLinesCount ?? 0),
    hasCuratorReevaluation: Boolean(raw.hasCuratorReevaluation),
    automatedAssessment: normalizeShadowingAssessmentSummary(
      raw.automatedAssessment
    ),
    curatorAssessment: normalizeShadowingAssessmentSummary(
      raw.curatorAssessment
    ),
    startedAt: raw.startedAt || "",
    completedAt: raw.completedAt ?? null,
  };
}

export interface GetCuratorReportsParams {
  status?: ReportStatus;
  targetType?: TargetType;
  category?: string;
  page?: number;
  pageSize?: number;
}

export const curationApi = {
  // ── Learner APIs ──

  /**
   * Học viên gửi báo cáo lỗi nội dung (LearningUnit, KnowledgeMeaning, BankQuestion)
   */
  submitIssue: async (payload: SubmitIssuePayload): Promise<SubmitIssueResponse> => {
    const response = await axiosClient.post<SubmitIssueResponse>(
      "/api/curation/issues",
      payload
    );
    return response.data;
  },

  /**
   * Lấy lịch sử báo cáo của học viên hiện tại (phân trang)
   */
  getMyIssueHistory: async (
    page = 1,
    pageSize = 10,
    status?: string,
    targetType?: TargetType
  ): Promise<PaginatedList<LearnerIssueHistoryDto>> => {
    const params: Record<string, string | number> = { page, pageSize };
    if (status && status !== "all") {
      params.status = status;
    }
    if (targetType) {
      params.targetType = targetType;
    }

    const response = await axiosClient.get<any>(
      "/api/curation/issues/my-history",
      {
        params,
      }
    );
    const raw = response.data;
    const rawItems = Array.isArray(raw?.items) ? raw.items : Array.isArray(raw) ? raw : [];
    const items: LearnerIssueHistoryDto[] = rawItems.map((item: any) => {
      const rawStatus = (item.reportStatus || item.status || "Pending") as string;
      const normalizedStatus = (
        rawStatus === "InReview" || rawStatus === "Investigating"
          ? "Investigating"
          : rawStatus === "Resolved"
          ? "Resolved"
          : rawStatus === "Dismissed"
          ? "Dismissed"
          : "Pending"
      ) as "Pending" | "Investigating" | "Resolved" | "Dismissed";

      let targetContext = item.targetContext;
      if (targetContext) {
        let answersList: Array<string | QuestionAnswerOption> = [];
        if (Array.isArray(targetContext.answers)) {
          answersList = targetContext.answers;
        } else if (typeof targetContext.answersJson === "string") {
          try {
            const parsed = JSON.parse(targetContext.answersJson);
            answersList = Array.isArray(parsed) ? parsed : [targetContext.answersJson];
          } catch {
            answersList = [targetContext.answersJson];
          }
        }

        targetContext = {
          ...targetContext,
          answers: answersList,
          videoUrl: targetContext.videoUrl || null,
          startTimeSeconds: targetContext.startTimeSeconds ?? null,
          endTimeSeconds: targetContext.endTimeSeconds ?? null,
          startTokenIndex: targetContext.startTokenIndex ?? null,
          endTokenIndex: targetContext.endTokenIndex ?? null,
          targetToken: targetContext.targetToken || targetContext.expression || null,
          startCharIndex: targetContext.startCharIndex ?? null,
          endCharIndex: targetContext.endCharIndex ?? null,
          selectedOovText: targetContext.selectedOovText ?? null,
          videoSourceType: targetContext.videoSourceType ?? null,
          transcriptSpeakerId: targetContext.transcriptSpeakerId ?? null,
          speakerId: targetContext.speakerId ?? null,
          speakerLabel: targetContext.speakerLabel ?? null,
          speakerName: targetContext.speakerName ?? null,
          speakerJapaneseName: targetContext.speakerJapaneseName ?? null,
          speakerThemeColor: targetContext.speakerThemeColor ?? null,
          speakerAvatarUrl: targetContext.speakerAvatarUrl ?? null,
          isActive:
            typeof targetContext.isActive === "boolean"
              ? targetContext.isActive
              : null,
        };
      }

      return {
        ...item,
        id: item.id || item.issueDetailId || "",
        status: normalizedStatus,
        reportStatus: item.reportStatus || normalizedStatus,
        targetTitle: item.targetTitle || null,
        curatorNotes: item.curatorNotes || null,
        resolvedAt: item.resolvedAt || null,
        startCharIndex: item.startCharIndex ?? null,
        endCharIndex: item.endCharIndex ?? null,
        selectedOovText: item.selectedOovText ?? null,
        targetContext,
        reportedSnapshot: normalizeSnapshot(item.reportedSnapshot),
      };
    });

    return {
      items,
      totalCount: raw?.totalCount ?? items.length,
      page: raw?.pageNumber ?? raw?.page ?? page,
      pageNumber: raw?.pageNumber ?? raw?.page ?? page,
      pageSize: raw?.pageSize ?? pageSize,
      totalPages: raw?.totalPages ?? 1,
      hasPreviousPage: raw?.hasPreviousPage ?? false,
      hasNextPage: raw?.hasNextPage ?? false,
    };
  },

  /**
   * Lấy thống kê số lượng phản hồi theo từng trạng thái của học viên
   */
  getMyIssueSummary: async (): Promise<LearnerIssueSummaryDto> => {
    const response = await axiosClient.get<LearnerIssueSummaryDto>(
      "/api/curation/issues/my-summary"
    );
    return response.data;
  },

  /**
   * Rút lại / hủy báo cáo lỗi đang ở trạng thái Pending
   */
  deleteMyIssue: async (id: string): Promise<void> => {
    await axiosClient.delete(`/api/curation/issues/${id}`);
  },

  // ── Curator / Admin APIs ──

  /**
   * Lấy danh sách báo cáo nội dung cho ban giám tuyển (phân trang + bộ lọc)
   */
  getCuratorReports: async (
    params?: GetCuratorReportsParams
  ): Promise<PaginatedList<CuratorReportSummaryDto>> => {
    const response = await axiosClient.get<any>(
      "/api/curation/reports",
      {
        params: {
          status: params?.status,
          targetType: params?.targetType,
          category: params?.category,
          page: params?.page ?? 1,
          pageSize: params?.pageSize ?? 10,
        },
      }
    );
    const raw = response.data;
    const rawItems = Array.isArray(raw?.items) ? raw.items : Array.isArray(raw) ? raw : [];
    const items: CuratorReportSummaryDto[] = rawItems.map((item: any) => {
      const canonicalId = item.id || item.reportId || "";
      return {
        ...item,
        id: canonicalId,
        reportId: item.reportId || canonicalId,
        targetTitle: item.targetTitle || null,
        startCharIndex: item.startCharIndex ?? null,
        endCharIndex: item.endCharIndex ?? null,
        selectedOovText: item.selectedOovText ?? null,
        videoSourceType: item.videoSourceType ?? null,
        targetHeadline: item.targetHeadline ?? null,
        targetSubline: item.targetSubline ?? null,
        targetHighlightText: item.targetHighlightText ?? null,
        isHeadlineJapanese: Boolean(item.isHeadlineJapanese),
      };
    });

    return {
      items,
      totalCount: raw?.totalCount ?? items.length,
      page: raw?.pageNumber ?? raw?.page ?? (params?.page ?? 1),
      pageNumber: raw?.pageNumber ?? raw?.page ?? (params?.page ?? 1),
      pageSize: raw?.pageSize ?? (params?.pageSize ?? 10),
      totalPages: raw?.totalPages ?? 1,
      hasPreviousPage: raw?.hasPreviousPage ?? false,
      hasNextPage: raw?.hasNextPage ?? false,
    };
  },

  /**
   * Thống kê ưu tiên OOV từ các video Tuyển chọn (Curated) gom theo (SegmentId, StartCharIndex, EndCharIndex)
   */
  getOovStats: async (
    params?: GetCuratorOovStatsParams
  ): Promise<PaginatedList<CuratorOovStatDto>> => {
    const response = await axiosClient.get<any>("/api/curation/reports/oov-stats", {
      params: {
        videoId: params?.videoId || undefined,
        status: params?.status || "Open",
        search: params?.search?.trim() || undefined,
        page: params?.page ?? 1,
        pageSize: params?.pageSize ?? 20,
      },
    });
    const raw = response.data;
    const rawItems = Array.isArray(raw?.items) ? raw.items : Array.isArray(raw) ? raw : [];
    const items: CuratorOovStatDto[] = rawItems.map((item: any) => ({
      videoId: item.videoId || "",
      videoTitle: item.videoTitle || "Video bài học",
      segmentId: item.segmentId || "",
      startTimeSeconds: Number(item.startTimeSeconds ?? 0),
      timestampFormatted: item.timestampFormatted || "00:00",
      sentenceJp: item.sentenceJp || "",
      subtitleVn: item.subtitleVn ?? null,
      startCharIndex: Number(item.startCharIndex ?? 0),
      endCharIndex: Number(item.endCharIndex ?? 0),
      oovText: item.oovText || "",
      reportCount: Number(item.reportCount ?? 0),
      uniqueLearnerCount: Number(item.uniqueLearnerCount ?? 0),
      activeReportId: item.activeReportId || null,
      reportStatus: item.reportStatus || "Collecting",
      firstReportedAt: item.firstReportedAt || "",
      lastReportedAt: item.lastReportedAt || "",
      sampleFeedbacks: Array.isArray(item.sampleFeedbacks) ? item.sampleFeedbacks : [],
    }));

    return {
      items,
      totalCount: raw?.totalCount ?? items.length,
      page: raw?.pageNumber ?? raw?.page ?? (params?.page ?? 1),
      pageNumber: raw?.pageNumber ?? raw?.page ?? (params?.page ?? 1),
      pageSize: raw?.pageSize ?? (params?.pageSize ?? 20),
      totalPages: raw?.totalPages ?? 1,
      hasPreviousPage: raw?.hasPreviousPage ?? false,
      hasNextPage: raw?.hasNextPage ?? false,
    };
  },

  /**
   * Xem chi tiết vé báo cáo kèm ngữ cảnh nội dung (Video, Câu hỏi, Từ vựng)
   */
  getReportDetail: async (id: string): Promise<CuratorReportDetailDto> => {
    const response = await axiosClient.get<any>(
      `/api/curation/reports/${id}`
    );
    const raw = response.data;
    const canonicalId = raw.id || raw.reportId || id;

    // Normalizing Question Context
    const rawQuestion = raw.context?.questionContext || raw.questionContext;
    let questionContext: BankQuestionContextDto | null = null;
    if (rawQuestion) {
      let answersList: string[] = [];
      if (Array.isArray(rawQuestion.answers)) {
        answersList = rawQuestion.answers;
      } else if (typeof rawQuestion.answersJson === "string") {
        try {
          const parsed = JSON.parse(rawQuestion.answersJson);
          answersList = Array.isArray(parsed) ? parsed : [rawQuestion.answersJson];
        } catch {
          answersList = [rawQuestion.answersJson];
        }
      }

      questionContext = {
        id: rawQuestion.questionId || rawQuestion.id || "",
        questionId: rawQuestion.questionId || rawQuestion.id || "",
        question: rawQuestion.questionTitle || rawQuestion.question || "",
        questionTitle: rawQuestion.questionTitle || rawQuestion.question || "",
        questionTypeCode: rawQuestion.questionTypeCode || "SINGLE_CHOICE",
        answers: answersList,
        correctAnswer: rawQuestion.correctAnswer || "",
        explanation: rawQuestion.explanation || null,
        expression: rawQuestion.targetExpression || rawQuestion.expression || null,
        reading: rawQuestion.targetReading || rawQuestion.reading || null,
        meaning: rawQuestion.targetMeaning || rawQuestion.meaning || null,
        isActive:
          typeof rawQuestion.isActive === "boolean"
            ? rawQuestion.isActive
            : true,
        mediaType: rawQuestion.mediaType ?? null,
        mediaUrl: rawQuestion.mediaUrl ?? null,
        mediaMetadata: rawQuestion.mediaMetadata ?? null,
        updatedAt: rawQuestion.updatedAt ?? null,
      };
    }

    // Normalizing Video Context
    const rawVideo = raw.context?.videoContext || raw.videoContext;
    let videoContext: VideoLearningUnitContextDto | null = null;
    if (rawVideo) {
      videoContext = {
        learningUnitId: rawVideo.learningUnitId || "",
        videoId: rawVideo.videoId || "",
        videoTitle: rawVideo.videoTitle || "Video bài học",
        videoUrl: rawVideo.videoUrl || null,
        videoThumbnail: rawVideo.videoThumbnail || null,
        videoDurationSeconds: rawVideo.videoDurationSeconds ?? 0,
        videoDurationFormatted: rawVideo.videoDurationFormatted || "00:00",
        videoTimestamp: rawVideo.timestampSeconds ?? rawVideo.videoTimestamp ?? 0,
        videoTimestampFormatted: rawVideo.timestampFormatted || rawVideo.videoTimestampFormatted || "00:00",
        startTimeSeconds: rawVideo.startTimeSeconds ?? rawVideo.timestampSeconds ?? 0,
        endTimeSeconds: rawVideo.endTimeSeconds ?? ((rawVideo.timestampSeconds ?? 0) + 5),
        startTokenIndex: rawVideo.startTokenIndex ?? 0,
        endTokenIndex: rawVideo.endTokenIndex ?? 0,
        adjustedTimestamp: rawVideo.adjustedTimestamp ?? rawVideo.timestampSeconds ?? 0,
        adjustedTimestampFormatted: rawVideo.adjustedTimestampFormatted || rawVideo.timestampFormatted || "00:00",
        originalSubtitleJp: rawVideo.originalSentenceJp || rawVideo.originalSubtitleJp || "",
        originalSubtitleVn: rawVideo.subtitleVn || rawVideo.originalSubtitleVn || null,
        targetToken: rawVideo.targetToken || null,
        expression: rawVideo.expression || null,
        reading: rawVideo.reading || null,
        meaning: rawVideo.meaning || null,
        videoSourceType: rawVideo.videoSourceType ?? null,
        transcriptSpeakerId: rawVideo.transcriptSpeakerId ?? null,
        speakerId: rawVideo.speakerId ?? null,
        speakerLabel: rawVideo.speakerLabel ?? null,
        speakerName: rawVideo.speakerName ?? null,
        speakerJapaneseName: rawVideo.speakerJapaneseName ?? null,
        speakerThemeColor: rawVideo.speakerThemeColor ?? null,
        speakerAvatarUrl: rawVideo.speakerAvatarUrl ?? null,
      };
    }

    // Normalizing Meaning Context
    const rawMeaning = raw.context?.meaningContext || raw.meaningContext;
    let meaningContext: MeaningContextDto | null = null;
    if (rawMeaning) {
      meaningContext = {
        knowledgeMeaningId: rawMeaning.meaningId || rawMeaning.knowledgeMeaningId || "",
        meaningId: rawMeaning.meaningId || rawMeaning.knowledgeMeaningId || "",
        expression: rawMeaning.expression || "",
        reading: rawMeaning.reading || null,
        meaning: rawMeaning.meaning || "",
      };
    }

    // Normalizing Shadowing Context
    const rawShadowing = raw.context?.shadowingContext || raw.shadowingContext;
    const shadowingContext = normalizeShadowingContext(rawShadowing);

    const feedbacks = (raw.feedbacks || []).map((f: any, idx: number) => ({
      id: f.id || `fb-${idx}-${f.userId}`,
      userId: f.userId || "",
      userName: f.userName || "Học viên",
      learnerFeedback: f.learnerFeedback || null,
      createdAt: f.createdAt || new Date().toISOString(),
    }));

    return {
      ...raw,
      id: canonicalId,
      reportId: raw.reportId || canonicalId,
      reportCount: feedbacks.length || raw.reportCount || 0,
      feedbacks,
      context: raw.context
        ? {
            ...raw.context,
            shadowingContext,
          }
        : null,
      questionContext,
      videoContext,
      meaningContext,
      shadowingContext,
      reportedSnapshot: normalizeSnapshot(raw.reportedSnapshot),
      resolvedSnapshot: normalizeSnapshot(raw.resolvedSnapshot),
      startCharIndex: raw.startCharIndex ?? null,
      endCharIndex: raw.endCharIndex ?? null,
      selectedOovText: raw.selectedOovText ?? null,
      videoSourceType: raw.videoSourceType ?? rawVideo?.videoSourceType ?? null,
    };
  },

  /**
   * Chuyển trạng thái vé sang InReview (Tiếp nhận thẩm định)
   */
  markInReview: async (id: string): Promise<void> => {
    await axiosClient.patch(`/api/curation/reports/${id}/in-review`);
  },

  /**
   * Giải quyết báo cáo (Đã sửa lỗi nội dung, kèm ghi chú giải trình)
   */
  resolveReport: async (id: string, curatorNotes: string): Promise<void> => {
    await axiosClient.patch(`/api/curation/reports/${id}/resolve`, {
      curatorNotes,
    });
  },

  /**
   * Bác bỏ báo cáo (Không có lỗi, kèm lý do và reset bộ đếm cộng dồn về 0)
   */
  dismissReport: async (id: string, reason: string): Promise<void> => {
    await axiosClient.patch(`/api/curation/reports/${id}/dismiss`, {
      reason,
    });
  },
};
