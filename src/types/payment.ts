export type PaymentStep = "plan" | "payment" | "qr" | "confirm";

export type PaymentMethodType = "vietqr" | "momo";

export interface PaymentMethodOption {
  id: PaymentMethodType;
  title: string;
  subtitle: string;
  badge?: string;
  badgeType?: "success" | "neutral";
  feeLabel: string;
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
}
