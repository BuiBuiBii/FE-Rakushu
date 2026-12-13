import { PaymentDetailResponse, TransactionItem } from "@/types/payment";

export const PENDING_VNPAY_STORAGE_KEY = "rakushu_pending_vnpay_checkout";

/**
 * Checks whether a payment or transaction is still pending/in-process and not expired.
 */
export function isPendingPaymentStatus(status?: string, expiredAt?: string): boolean {
  const s = (status || "").trim().toLowerCase();
  const isPending =
    s === "pending" ||
    s === "processing" ||
    s === "inprocess" ||
    s === "in_process";
  if (!isPending) return false;

  if (expiredAt) {
    const exp = new Date(expiredAt).getTime();
    if (!Number.isNaN(exp) && exp <= Date.now()) {
      return false;
    }
  }
  return true;
}

/**
 * Checks whether a gateway transaction still has an active redirect URL.
 */
export function isUsableTransaction(t: TransactionItem): boolean {
  if (!t.url || !t.url.trim()) return false;
  const s = (t.status || "").trim().toLowerCase();
  if (s.includes("cancel") || s.includes("fail") || s.includes("expire")) {
    return false;
  }
  if (t.expiredAt) {
    const exp = new Date(t.expiredAt).getTime();
    if (!Number.isNaN(exp) && exp <= Date.now()) {
      return false;
    }
  }
  return true;
}

/**
 * Normalizes possible /api/payments/me response shapes into a flat list.
 */
export function extractPaymentList(raw: unknown): PaymentDetailResponse[] {
  if (Array.isArray(raw)) return raw as PaymentDetailResponse[];
  const obj = raw as { items?: unknown; data?: unknown } | null | undefined;
  if (Array.isArray(obj?.items)) return obj.items as PaymentDetailResponse[];
  if (Array.isArray(obj?.data)) return obj.data as PaymentDetailResponse[];
  const nested = obj?.data as { items?: unknown } | null | undefined;
  if (Array.isArray(nested?.items)) return nested.items as PaymentDetailResponse[];
  return [];
}

/**
 * Returns all non-expired pending payments sorted newest first.
 */
export function findAllPendingPayments(
  payments: PaymentDetailResponse[]
): PaymentDetailResponse[] {
  return payments
    .filter((p) => Boolean(p?.id) && isPendingPaymentStatus(p.status, p.expiredAt))
    .sort(
      (a, b) =>
        new Date(b.createdAt || 0).getTime() -
        new Date(a.createdAt || 0).getTime()
    );
}

/**
 * Returns the newest non-expired pending payment from a list, if any.
 */
export function findLatestPendingPayment(
  payments: PaymentDetailResponse[]
): PaymentDetailResponse | null {
  return findAllPendingPayments(payments)[0] || null;
}
