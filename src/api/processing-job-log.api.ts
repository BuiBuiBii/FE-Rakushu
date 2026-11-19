import { axiosClient } from "./axios-client";
import {
  GetProcessingJobLogsParams,
  ProcessingJobLogDetail,
} from "@/types/processing-job-log";

export const processingJobLogApi = {
  /**
   * 1. GET /api/processing-job-logs (Curator)
   * Lấy danh sách nhật ký tiến trình xử lý (lọc theo targetId/targetType, jobType, isSuccess/isFailed, sắp xếp tăng dần theo sequence)
   */
  getProcessingJobLogs: async (
    params?: GetProcessingJobLogsParams
  ): Promise<ProcessingJobLogDetail[]> => {
    const response = await axiosClient.get<
      | ProcessingJobLogDetail[]
      | { data: ProcessingJobLogDetail[] }
      | { items: ProcessingJobLogDetail[] }
    >("/api/processing-job-logs", { params });
    const resData = response.data as any;
    if (Array.isArray(resData)) {
      return resData;
    }
    if (resData && Array.isArray(resData.data)) {
      return resData.data;
    }
    if (resData && Array.isArray(resData.items)) {
      return resData.items;
    }
    return [];
  },
};
