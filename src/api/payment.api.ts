import { axiosClient } from "./axios-client";
import {
  CreatePaymentRequest,
  CancelPaymentRequest,
  CreateTransactionRequest,
  TransactionItem,
  PaymentDetailResponse,
  AdminPaymentsResponse,
  GetAdminPaymentsParams,
} from "@/types/payment";

export const paymentApi = {
  /**
   * Tạo Payment cho gói học (Plan)
   * POST /api/payments
   * Body: { planId: string }
   * Returns: paymentId (string UUID)
   */
  createPayment: async (data: CreatePaymentRequest): Promise<string> => {
    const response = await axiosClient.post("/api/payments", data);
    const resData = response.data;
    if (typeof resData === "string") return resData;
    return resData?.id || resData?.data?.id || resData?.paymentId || resData;
  },

  /**
   * Tạo Transaction cho Payment
   * POST /api/payments/{paymentId}/transactions
   * Body: { provider: "VNPAY" }
   * Returns: transactionId (string UUID)
   */
  createTransaction: async (
    paymentId: string,
    data: CreateTransactionRequest = { provider: "VNPAY" }
  ): Promise<any> => {
    const response = await axiosClient.post(
      `/api/payments/${paymentId}/transactions`,
      data
    );
    return response.data;
  },

  /**
   * Lấy danh sách giao dịch của Payment (chứa URL chuyển khoản VNPay sandbox)
   * GET /api/payments/{paymentId}/transactions
   * Returns: TransactionItem[]
   */
  getTransactions: async (paymentId: string): Promise<TransactionItem[]> => {
    const response = await axiosClient.get(
      `/api/payments/${paymentId}/transactions`
    );
    if (Array.isArray(response.data)) return response.data;
    if (Array.isArray(response.data?.data)) return response.data.data;
    return [];
  },

  /**
   * Lấy chi tiết thông tin thanh toán
   * GET /api/payments/{id}
   */
  getPaymentById: async (paymentId: string): Promise<PaymentDetailResponse> => {
    const response = await axiosClient.get(`/api/payments/${paymentId}`);
    return response.data?.data || response.data;
  },

  /**
   * Lấy danh sách lịch sử giao dịch / thanh toán của người dùng hiện tại
   * GET /api/payments/me
   */
  getMyPayments: async (params?: Record<string, any>): Promise<any> => {
    const response = await axiosClient.get("/api/payments/me", { params });
    return response.data?.data || response.data;
  },

  /**
   * Hủy phiên thanh toán (Cancels the specified payment)
   * PATCH /api/payments/status/cancelled
   * Body: { paymentId: string }
   */
  cancelPayment: async (data: CancelPaymentRequest): Promise<any> => {
    const response = await axiosClient.patch(
      "/api/payments/status/cancelled",
      data
    );
    return response.data;
  },

  /**
   * Lấy danh sách thanh toán của toàn bộ hệ thống (Admin)
   * GET /api/payments
   */
  getAllPayments: async (
    params?: GetAdminPaymentsParams
  ): Promise<AdminPaymentsResponse> => {
    // Backend không có danh sách pending cho thanh toán -> trả về danh sách rỗng (null / empty)
    if (params?.status?.toLowerCase() === "pending") {
      return {
        items: [],
        pageNumber: 1,
        totalPages: 0,
        totalCount: 0,
        hasPreviousPage: false,
        hasNextPage: false,
      };
    }

    try {
      const response = await axiosClient.get("/api/payments", { params });
      return response.data?.data || response.data;
    } catch (err: any) {
      if (err?.response?.status === 400 || err?.response?.status === 404) {
        return {
          items: [],
          pageNumber: 1,
          totalPages: 0,
          totalCount: 0,
          hasPreviousPage: false,
          hasNextPage: false,
        };
      }
      throw err;
    }
  },
};
