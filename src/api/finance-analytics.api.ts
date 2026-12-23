import { axiosClient } from "./axios-client";
import {
  ExternalServiceName,
  ExternalServiceUsageDto,
  FinanceSummaryDto,
  GetExternalServiceUsageParams,
  GetFinanceSummaryParams,
} from "@/types/finance-analytics";

function buildFinanceQueryParams(
  year: number,
  months?: number[],
  extra?: Record<string, boolean | undefined>
): URLSearchParams {
  const searchParams = new URLSearchParams();
  searchParams.append("year", String(year));

  if (Array.isArray(months)) {
    for (const month of months) {
      searchParams.append("months", String(month));
    }
  }

  if (extra) {
    for (const [key, value] of Object.entries(extra)) {
      if (typeof value === "boolean") {
        searchParams.append(key, String(value));
      }
    }
  }

  return searchParams;
}

export const financeAnalyticsApi = {
  /**
   * GET /api/analytics/finance/services/{service}
   * Lấy chi tiết sử dụng và chi phí của một dịch vụ ngoài theo năm và danh sách tháng
   */
  getExternalServiceUsage: async (
    service: ExternalServiceName,
    params: GetExternalServiceUsageParams
  ): Promise<ExternalServiceUsageDto> => {
    const searchParams = buildFinanceQueryParams(params.year, params.months);

    const response = await axiosClient.get<ExternalServiceUsageDto>(
      `/api/analytics/finance/services/${encodeURIComponent(String(service))}`,
      { params: searchParams }
    );
    return response.data;
  },

  /**
   * GET /api/analytics/finance/summary
   * Lấy tổng quan doanh thu, chi phí (AWS + Azure), lợi nhuận ròng và biên lợi nhuận theo năm/tháng
   */
  getFinanceSummary: async (
    params: GetFinanceSummaryParams
  ): Promise<FinanceSummaryDto> => {
    const searchParams = buildFinanceQueryParams(params.year, params.months, {
      sortByProfitAscending: params.sortByProfitAscending,
    });

    const response = await axiosClient.get<FinanceSummaryDto>(
      "/api/analytics/finance/summary",
      { params: searchParams }
    );
    return response.data;
  },

  /**
   * POST /api/analytics/finance/billing/sync
   * Đồng bộ dữ liệu chi phí từ AWS Cost Explorer / Azure Cost Management (tối đa 1 lần/ngày theo Asia/Ho_Chi_Minh).
   * Trả về số chu kỳ (periods) đã được đồng bộ.
   */
  syncCloudBilling: async (): Promise<number> => {
    const response = await axiosClient.post<number | { data?: number }>(
      "/api/analytics/finance/billing/sync"
    );
    const raw = response.data;
    const value =
      typeof raw === "object" && raw !== null && "data" in raw
        ? raw.data
        : raw;
    return Number(value ?? 0);
  },
};
