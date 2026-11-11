export type PaymentStep = "plan" | "payment" | "confirm";

export type PaymentMethodType = "vnpay" | "vietqr" | "momo" | "sepay";

export interface PaymentMethodOption {
  id: PaymentMethodType;
  title: string;
  subtitle: string;
  badge?: string;
  badgeType?: "success" | "neutral" | "warning";
  feeLabel?: string;
  disabled?: boolean;
}

export interface VoucherCode {
  code: string;
  description: string;
  discountPercent?: number;
  discountAmount?: number;
}

export interface PaymentOrderSummary {
  orderCode: string;
  planId: string;
  planName: string;
  billingCycle: "monthly" | "yearly";
  unitPrice: number;
  totalBeforeDiscount: number;
  discountAmount: number;
  finalTotal: number;
  voucherCode?: string;
  paymentMethod: PaymentMethodType;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  note: string;
  createdAt: string;
  expiryDate: string;
  paymentId?: string;
  transactionId?: string;
  vnpayUrl?: string;
  status?: "success" | "failed" | "expired";
  responseCode?: string;
  failureReason?: string;
}

/**
 * Backend API Payment & Transaction Models
 */
export interface CreatePaymentRequest {
  planId: string;
}

export interface CancelPaymentRequest {
  paymentId: string;
}

export interface CreateTransactionRequest {
  provider: "VNPAY" | string;
}

export interface TransactionItem {
  id: string;
  paymentId: string;
  provider: string;
  amount: number;
  currency: string;
  txnRef?: string;
  url?: string;
  transactionNo?: string | null;
  rawResponsePayload?: string | null;
  status: string;
  expiredAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface AdminPaymentUser {
  id: string;
  fullName: string;
  email: string;
}

export interface AdminPaymentPlan {
  id: string;
  code: string;
  name: string;
  japaneseName?: string;
  price?: number;
  currency?: string;
  billingCycle?: string;
  isActive?: boolean;
  description?: string;
  [key: string]: any;
}

export interface PaymentDetailResponse {
  id: string;
  user?: AdminPaymentUser;
  planId?: string;
  plan?: AdminPaymentPlan;
  amount: number;
  currency: string;
  status: string;
  expiredAt?: string;
  createdAt?: string;
  updatedAt?: string;
  transactions?: TransactionItem[];
}

export type AdminPaymentItem = PaymentDetailResponse;


export interface AdminPaymentsResponse {
  items: AdminPaymentItem[];
  pageNumber: number;
  totalPages: number;
  totalCount: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

export interface GetAdminPaymentsParams {
  pageNumber?: number;
  pageSize?: number;
  status?: string;
  search?: string;
}
