import { axiosClient } from "./axios-client";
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
  VideoLearningUnitContextDto,
  MeaningContextDto,
} from "@/types/curation";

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
    const items: LearnerIssueHistoryDto[] = rawItems.map((item: any) => ({
      ...item,
      id: item.id || item.issueDetailId || "",
      status: item.reportStatus || item.status || "Pending",
      reportStatus: item.reportStatus || item.status || "Pending",
      targetTitle: item.targetTitle || null,
    }));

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
        videoThumbnail: rawVideo.videoThumbnail || null,
        videoDurationFormatted: rawVideo.videoDurationFormatted || "00:00",
        videoTimestamp: rawVideo.timestampSeconds ?? rawVideo.videoTimestamp ?? 0,
        videoTimestampFormatted: rawVideo.timestampFormatted || rawVideo.videoTimestampFormatted || "00:00",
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
