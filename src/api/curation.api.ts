import { axiosClient } from "./axios-client";
import {
  MOCK_CURATOR_REPORTS,
  getMockCuratorReportDetail,
} from "@/mocks/curator-reports.mock";
import {
  TargetType,
  ReportStatus,
  PaginatedList,
  CuratorReportSummaryDto,
  CuratorReportDetailDto,
  LearnerIssueHistoryDto,
  SubmitIssuePayload,
  SubmitIssueResponse,
  BankQuestionContextDto,
  CurationTargetSnapshotDto,
  QuestionAnswerOption,
  VideoLearningUnitContextDto,
  MeaningContextDto,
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
    pageSize = 10
  ): Promise<PaginatedList<LearnerIssueHistoryDto>> => {
    const response = await axiosClient.get<any>(
      "/api/curation/issues/my-history",
      {
        params: { page, pageSize },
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
   * Rút lại / hủy báo cáo lỗi đang ở trạng thái Pending
   */
  deleteMyIssue: async (id: string): Promise<void> => {
    await axiosClient.delete(`/api/curation/issues/${id}`);
  },

  // ── Curator / Admin APIs ──

  /**
   * Lấy danh sách báo cáo nội dung cho ban giám tuyển (phân trang + bộ lọc)
   * Tự động fallback sang mock data khi backend chưa có bản ghi hoặc lỗi kết nối
   */
  getCuratorReports: async (
    params?: GetCuratorReportsParams
  ): Promise<PaginatedList<CuratorReportSummaryDto>> => {
    try {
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
      if (rawItems.length > 0) {
        const items: CuratorReportSummaryDto[] = rawItems.map((item: any) => {
          const canonicalId = item.id || item.reportId || "";
          return {
            ...item,
            id: canonicalId,
            reportId: item.reportId || canonicalId,
            targetTitle: item.targetTitle || null,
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
      }
    } catch {
      // Backend live API không khả dụng hoặc chưa có dữ liệu -> Chuyển sang fallback mẫu
    }

    // Fallback sang dữ liệu mẫu kiểm thử nhanh
    let filtered = [...MOCK_CURATOR_REPORTS];
    if (params?.status && (params.status as string) !== "all") {
      filtered = filtered.filter((r) => r.status === params.status);
    }
    if (params?.targetType && (params.targetType as string) !== "all") {
      filtered = filtered.filter((r) => r.targetType === params.targetType);
    }
    if (params?.category && (params.category as string) !== "all") {
      filtered = filtered.filter((r) => r.category === params.category);
    }

    const page = params?.page ?? 1;
    const pageSize = params?.pageSize ?? 10;
    const totalCount = filtered.length;
    const totalPages = Math.ceil(totalCount / pageSize) || 1;
    const startIndex = (page - 1) * pageSize;
    const items = filtered.slice(startIndex, startIndex + pageSize);

    return {
      items,
      totalCount,
      page,
      pageNumber: page,
      pageSize,
      totalPages,
      hasPreviousPage: page > 1,
      hasNextPage: page < totalPages,
    };
  },

  /**
   * Xem chi tiết vé báo cáo kèm ngữ cảnh nội dung (Video, Câu hỏi, Từ vựng)
   * Fallback sang dữ liệu mẫu nếu API backend trả lỗi hoặc chưa có bản ghi
   */
  getReportDetail: async (id: string): Promise<CuratorReportDetailDto> => {
    try {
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
          meaning: rawVideo.meaning || null,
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
        context: raw.context || null,
        questionContext,
        videoContext,
        meaningContext,
        reportedSnapshot: normalizeSnapshot(raw.reportedSnapshot),
      };
    } catch {
      return getMockCuratorReportDetail(id);
    }
  },

  /**
   * Chuyển trạng thái vé sang InReview (Tiếp nhận thẩm định)
   */
  markInReview: async (id: string): Promise<void> => {
    try {
      await axiosClient.patch(`/api/curation/reports/${id}/in-review`);
    } catch {
      const target = MOCK_CURATOR_REPORTS.find((r) => r.id === id || r.reportId === id);
      if (target) target.status = "InReview";
    }
  },

  /**
   * Giải quyết báo cáo (Đã sửa lỗi nội dung, kèm ghi chú giải trình)
   */
  resolveReport: async (id: string, curatorNotes: string): Promise<void> => {
    try {
      await axiosClient.patch(`/api/curation/reports/${id}/resolve`, {
        curatorNotes,
      });
    } catch {
      const target = MOCK_CURATOR_REPORTS.find((r) => r.id === id || r.reportId === id);
      if (target) {
        target.status = "Resolved";
        target.resolvedAt = new Date().toISOString();
      }
    }
  },

  /**
   * Bác bỏ báo cáo (Không có lỗi, kèm lý do và reset bộ đếm cộng dồn về 0)
   */
  dismissReport: async (id: string, reason: string): Promise<void> => {
    try {
      await axiosClient.patch(`/api/curation/reports/${id}/dismiss`, {
        reason,
      });
    } catch {
      const target = MOCK_CURATOR_REPORTS.find((r) => r.id === id || r.reportId === id);
      if (target) target.status = "Dismissed";
    }
  },
};
