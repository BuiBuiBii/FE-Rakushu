"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Receipt,
  CreditCard,
  CheckCircle2,
  Clock,
  XCircle,
  Copy,
  Check,
  Printer,
  Sparkles,
  ChevronRight,
  ExternalLink,
  ShieldCheck,
  AlertTriangle,
  RotateCw,
  Loader2,
} from "lucide-react";
import { paymentApi, profileApi, subscriptionApi } from "@/api";
import { PaymentDetailResponse } from "@/types/payment";
import { getApiErrorMessage } from "@/lib/api-error";
import {
  PENDING_VNPAY_STORAGE_KEY,
  isPendingPaymentStatus,
  isUsableTransaction,
} from "@/lib/payment-utils";
import { cn } from "@/lib/utils";
import { showTopToast } from "@/lib/toast-helper";

// Helper tự động bổ sung thông tin học viên khi endpoint payment trả user là null
async function enrichPaymentUser(paymentData: PaymentDetailResponse): Promise<PaymentDetailResponse> {
  if (paymentData.user?.fullName) return paymentData;

  // 1. Lấy từ endpoint profile cá nhân
  try {
    const profileRes: any = await profileApi.getProfile();
    const p = profileRes?.data || profileRes;
    if (p) {
      const fullName = p.fullName || p.name || p.userName || p.displayName;
      const email = p.email;
      if (fullName || email) {
        paymentData.user = {
          id: p.id || paymentData.user?.id || "",
          fullName: fullName || paymentData.user?.fullName || "Học viên",
          email: email || paymentData.user?.email || "",
        };
        return paymentData;
      }
    }
  } catch (err) {
    console.warn("Could not fetch user profile for payment receipt:", err);
  }

  // 2. Dự phòng: lấy từ danh sách gói học /api/subscriptions/me (có chứa relation user)
  try {
    const subsData = await subscriptionApi.getMySubscriptions();
    const subsList = Array.isArray(subsData) ? subsData : subsData?.items || [];
    const subWithUser = subsList.find((s: any) => s.user?.fullName);
    if (subWithUser?.user) {
      paymentData.user = {
        id: subWithUser.user.id || paymentData.user?.id || "",
        fullName: subWithUser.user.fullName,
        email: subWithUser.user.email,
      };
      return paymentData;
    }
  } catch (err) {
    console.warn("Could not fetch subscriptions for user info:", err);
  }

  return paymentData;
}

export default function PaymentDetailPage() {
  const params = useParams();
  const router = useRouter();
  const paymentId = params?.id as string;

  const [payment, setPayment] = useState<PaymentDetailResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isCancelling, setIsCancelling] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const showToast = (msg: string, type?: "success" | "error" | "warning" | "info") => {
    showTopToast(msg, type);
  };

  const fetchPaymentDetail = useCallback(async () => {
    if (!paymentId) return;
    try {
      setIsLoading(true);
      setError(null);
      const data = await paymentApi.getPaymentById(paymentId);
      if (data) {
        let enriched = await enrichPaymentUser(data);
        if (!enriched.transactions || enriched.transactions.length === 0) {
          try {
            const txList = await paymentApi.getTransactions(paymentId);
            if (Array.isArray(txList) && txList.length > 0) {
              enriched = { ...enriched, transactions: txList };
            }
          } catch {
            // Bỏ qua nếu endpoint không trả thêm transaction
          }
        }
        setPayment(enriched);
      } else {
        setError("Không tìm thấy thông tin đơn thanh toán này.");
      }
    } catch (err: any) {
      console.error("Lỗi khi tải chi tiết thanh toán:", err);
      // Fallback: Nếu không tìm thấy qua getPaymentById, thử tìm trong getMyPayments
      try {
        const myPayments = await paymentApi.getMyPayments();
        let list: PaymentDetailResponse[] = [];
        if (Array.isArray(myPayments)) list = myPayments;
        else if (myPayments?.items) list = myPayments.items;
        else if (myPayments?.data) list = Array.isArray(myPayments.data) ? myPayments.data : myPayments.data?.items || [];

        const found = list.find((p) => p.id === paymentId);
        if (found) {
          const enriched = await enrichPaymentUser(found);
          setPayment(enriched);
          return;
        }
      } catch (fallbackErr) {
        console.error("Fallback error:", fallbackErr);
      }
      setError("Không thể tải thông tin thanh toán. Vui lòng thử lại sau!");
    } finally {
      setIsLoading(false);
    }
  }, [paymentId]);

  useEffect(() => {
    fetchPaymentDetail();
  }, [fetchPaymentDetail]);

  const handleCopy = (text: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    navigator.clipboard.writeText(text);
    setCopiedId(text);
    showToast("Đã sao chép vào bộ nhớ tạm!");
    setTimeout(() => setCopiedId(null), 2000);
  };

  const formatMoney = (amount?: number, currency = "VND") => {
    if (amount === undefined || amount === null) return "0 ₫";
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: currency || "VND",
    }).format(amount);
  };

  const formatDateTime = (dateStr?: string) => {
    if (!dateStr) return "---";
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      });
    } catch {
      return dateStr;
    }
  };

  const hasPendingTransaction = Boolean(
    payment?.transactions?.some((txn) =>
      isPendingPaymentStatus(txn.status, txn.expiredAt)
    )
  );

  const handleCreateNewTransaction = () => {
    if (!payment || hasPendingTransaction) return;
    const targetPlanId = payment.planId || payment.plan?.id;
    const cycle =
      payment.plan?.billingCycle?.toLowerCase() === "yearly"
        ? "&cycle=yearly"
        : "";
    const targetHref = targetPlanId
      ? `/payment?plan=${encodeURIComponent(targetPlanId)}&paymentId=${encodeURIComponent(payment.id)}${cycle}`
      : `/payment?paymentId=${encodeURIComponent(payment.id)}`;
    router.push(targetHref);
  };

  const handleCancelPendingPayment = async () => {
    if (!payment || isCancelling) return;
    setIsCancelling(true);
    try {
      await paymentApi.cancelPayment({ paymentId: payment.id });
      if (typeof window !== "undefined") {
        sessionStorage.removeItem(PENDING_VNPAY_STORAGE_KEY);
      }
      showToast("Đã hủy giao dịch thanh toán.", "success");
      await fetchPaymentDetail();
    } catch (err: any) {
      console.error("Lỗi khi hủy giao dịch:", err);
      showToast(
        getApiErrorMessage(err, "Không thể hủy giao dịch thanh toán."),
        "error"
      );
    } finally {
      setIsCancelling(false);
    }
  };

  const getStatusMeta = (status?: string) => {
    const s = (status || "").trim().toLowerCase();
    if (
      s.includes("complet") ||
      s.includes("success") ||
      s === "paid" ||
      s === "active"
    ) {
      return {
        kind: "success" as const,
        headerLabel: "Thanh toán thành công",
        shortLabel: "Thành công",
      };
    }
    if (
      s === "pending" ||
      s === "processing" ||
      s === "inprocess" ||
      s === "in_process"
    ) {
      return {
        kind: "pending" as const,
        headerLabel: "Đang chờ thanh toán",
        shortLabel: "Đang chờ xử lý",
      };
    }
    if (s.includes("cancel")) {
      return {
        kind: "cancelled" as const,
        headerLabel: "Đã hủy",
        shortLabel: "Đã hủy",
      };
    }
    if (s.includes("expire")) {
      return {
        kind: "expired" as const,
        headerLabel: "Đã hết hạn",
        shortLabel: "Hết hạn",
      };
    }
    return {
      kind: "failed" as const,
      headerLabel: "Thanh toán thất bại",
      shortLabel: "Thất bại",
    };
  };

  const renderStatusBadge = (status?: string) => {
    const meta = getStatusMeta(status);
    if (meta.kind === "success") {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          <span>{meta.headerLabel}</span>
        </span>
      );
    }
    if (meta.kind === "pending") {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800">
          <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          <span>{meta.headerLabel}</span>
        </span>
      );
    }
    if (meta.kind === "cancelled" || meta.kind === "expired") {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
          <XCircle className="w-4 h-4 text-slate-500 dark:text-slate-400" />
          <span>{meta.headerLabel}</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-50 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300 border border-rose-200/80 dark:border-rose-800">
        <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
        <span>{meta.headerLabel}</span>
      </span>
    );
  };

  const renderTxnStatusBadge = (status?: string) => {
    const meta = getStatusMeta(status);
    if (meta.kind === "success") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
          <span>{meta.shortLabel}</span>
        </span>
      );
    }
    if (meta.kind === "pending") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800">
          <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
          <span>{meta.shortLabel}</span>
        </span>
      );
    }
    if (meta.kind === "cancelled" || meta.kind === "expired") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
          <XCircle className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
          <span>{meta.shortLabel}</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-50 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300 border border-rose-200/80 dark:border-rose-800">
        <XCircle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
        <span>{meta.shortLabel}</span>
      </span>
    );
  };

  return (
    <div className="w-full space-y-6 font-sans pb-12 animate-in fade-in duration-200">
      {/* Navigation Breadcrumb */}
      <div className="flex items-center justify-between">
        <Link
          href="/profile?tab=subscription"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-colors uppercase tracking-wider group"
        >
          <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" />
          <span>Quay lại Quản lý gói học</span>
        </Link>
      </div>

      {isLoading ? (
        /* Loading Skeleton */
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-8 shadow-xs space-y-6 animate-pulse">
          <div className="h-6 w-48 bg-slate-200 dark:bg-slate-800 rounded" />
          <div className="h-20 w-full bg-slate-100 dark:bg-slate-800/60 rounded-xl" />
          <div className="space-y-3">
            <div className="h-4 w-full bg-slate-100 dark:bg-slate-800/40 rounded" />
            <div className="h-4 w-3/4 bg-slate-100 dark:bg-slate-800/40 rounded" />
          </div>
        </div>
      ) : error || !payment ? (
        /* Error State */
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-8 sm:p-10 shadow-xs text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 mx-auto flex items-center justify-center">
            <AlertTriangle className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-[#2D3436] dark:text-white">
              Không thể tải chi tiết thanh toán
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              {error || "Đơn thanh toán không tồn tại hoặc bạn không có quyền truy cập."}
            </p>
          </div>
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={fetchPaymentDetail}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5B8267] text-white text-xs font-semibold hover:bg-[#486b53] transition-colors"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>Thử lại</span>
            </button>
            <Link
              href="/profile?tab=subscription"
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              Về trang gói học
            </Link>
          </div>
        </div>
      ) : (
        /* Main Payment Detail Content */
        <div className="space-y-6">
          {/* 1. Header Banner */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-6 sm:p-7 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h1 className="text-xl sm:text-2xl font-black text-[#2D3436] dark:text-white tracking-tight">
                    Chi Tiết Hóa Đơn Thanh Toán
                  </h1>
                  {renderStatusBadge(payment.status)}
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-400 dark:text-slate-500 flex-wrap">
                  <span className="font-mono">Mã đơn: #{payment.id}</span>
                  <button
                    type="button"
                    onClick={(e) => handleCopy(payment.id, e)}
                    className="p-1 rounded text-slate-400 hover:text-[#5B8267] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    title="Sao chép mã đơn"
                  >
                    {copiedId === payment.id ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                  <span>•</span>
                  <span>Tạo lúc: {formatDateTime(payment.createdAt)}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {isPendingPaymentStatus(payment.status, payment.expiredAt) && (
                  <>
                    <button
                      type="button"
                      disabled={hasPendingTransaction || isCancelling}
                      onClick={handleCreateNewTransaction}
                      title={
                        hasPendingTransaction
                          ? "Đang có giao dịch chờ xử lý, không thể tạo giao dịch mới"
                          : undefined
                      }
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5B8267] hover:bg-[#486b53] text-white text-xs font-bold transition-all shadow-xs cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed disabled:hover:bg-[#5B8267]"
                    >
                      <CreditCard className="w-3.5 h-3.5" />
                      <span>Tạo giao dịch mới</span>
                    </button>
                    <button
                      type="button"
                      disabled={isCancelling}
                      onClick={handleCancelPendingPayment}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-200 dark:border-rose-900/60 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 dark:text-rose-400 text-xs font-semibold transition-all cursor-pointer disabled:opacity-50"
                    >
                      {isCancelling ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5" />
                      )}
                      <span>Hủy giao dịch</span>
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-all cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-slate-500" />
                  <span>In biên lai</span>
                </button>
              </div>
            </div>
          </div>

          {/* 2. Main Invoice Receipt Card */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-6 sm:p-8 shadow-xs space-y-6">
            {/* Header của biên lai */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-[#5B8267] dark:text-emerald-400 flex items-center justify-center border border-emerald-200/60 dark:border-emerald-800">
                  <Receipt className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-[#2D3436] dark:text-white">
                    Rakushu Japanese Learning
                  </h2>
                  <p className="text-xs text-slate-400 dark:text-slate-500">
                    Cổng thanh toán dịch vụ học trực tuyến &amp; AI
                  </p>
                </div>
              </div>

              <div className="sm:text-right">
                <span className="text-[11px] text-slate-400 uppercase tracking-wider font-semibold block">
                  Tổng thanh toán
                </span>
                <div className="text-2xl sm:text-3xl font-black text-[#5B8267] dark:text-emerald-400 mt-0.5">
                  {formatMoney(payment.amount, payment.currency)}
                </div>
              </div>
            </div>

            {/* Thông tin người mua & Gói */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-4 sm:p-5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 space-y-2">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                  Thông tin học viên
                </span>
                <div className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Họ và tên:</span>
                    <strong className="text-slate-800 dark:text-white font-semibold">
                      {payment.user?.fullName || "Người học viên"}
                    </strong>
                  </div>
                  {payment.user?.email && (
                    <div className="flex justify-between">
                      <span className="text-slate-500">Email:</span>
                      <span className="font-mono text-slate-700 dark:text-slate-300">
                        {payment.user.email}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="p-4 sm:p-5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 space-y-2">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                  Thông tin gói đăng ký
                </span>
                <div className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Tên gói:</span>
                    <span className="font-bold text-[#2D3436] dark:text-white">
                      {payment.plan?.name || "Gói học viên"}
                      {payment.plan?.japaneseName && (
                        <span className="text-slate-400 font-normal ml-1">
                          ({payment.plan.japaneseName})
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Chu kỳ:</span>
                    <span className="text-slate-700 dark:text-slate-300 font-medium">
                      {payment.plan?.billingCycle === "Monthly"
                        ? "Hàng tháng"
                        : payment.plan?.billingCycle === "Yearly"
                          ? "Hàng năm"
                          : payment.plan?.billingCycle || "Theo chu kỳ"}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Thông tin kỹ thuật & Giao dịch cổng */}
            <div className="p-4 sm:p-5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 space-y-2.5 text-xs">
              <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300 font-bold">
                <ShieldCheck className="w-4 h-4 text-[#5B8267]" />
                <span>Xác thực giao dịch cổng thanh toán</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-slate-500">
                <div>
                  <span className="block text-[11px] text-slate-400 mb-0.5">Phương thức thanh toán:</span>
                  <strong className="text-slate-800 dark:text-slate-200">
                    Cổng thanh toán điện tử VNPay
                  </strong>
                </div>
                <div>
                  <span className="block text-[11px] text-slate-400 mb-0.5">Trạng thái giao dịch:</span>
                  <strong className={cn(
                    "font-semibold",
                    getStatusMeta(payment.status).kind === "success"
                      ? "text-emerald-600 dark:text-emerald-400"
                      : getStatusMeta(payment.status).kind === "pending"
                        ? "text-amber-600 dark:text-amber-400"
                        : getStatusMeta(payment.status).kind === "failed"
                          ? "text-rose-600 dark:text-rose-400"
                          : "text-slate-700 dark:text-slate-300"
                  )}>
                    {getStatusMeta(payment.status).headerLabel}
                  </strong>
                </div>
                <div>
                  <span className="block text-[11px] text-slate-400 mb-0.5">Thời gian xác nhận:</span>
                  <span className="text-slate-700 dark:text-slate-300">
                    {formatDateTime(payment.updatedAt || payment.createdAt)}
                  </span>
                </div>
                {payment.expiredAt && (
                  <div>
                    <span className="block text-[11px] text-slate-400 mb-0.5">Thời hạn giao dịch:</span>
                    <span className="text-slate-700 dark:text-slate-300">
                      {formatDateTime(payment.expiredAt)}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* 3. Lịch sử giao dịch VNPay (nếu có transactions) */}
            {payment.transactions && payment.transactions.length > 0 && (
              <div className="space-y-3 pt-2">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                  Nhật ký giao dịch ({payment.transactions.length})
                </span>

                <div className="space-y-2">
                  {payment.transactions.map((txn, idx) => (
                    <div
                      key={txn.id || idx}
                      className="p-3.5 sm:p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-800 dark:text-white">
                            {txn.provider || "VNPAY"}
                          </span>
                          {txn.txnRef && (
                            <span className="font-mono text-[11px] text-slate-400">
                              Ref: #{txn.txnRef}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {formatDateTime(txn.createdAt)}
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="font-bold text-slate-900 dark:text-white">
                          {formatMoney(txn.amount, txn.currency)}
                        </span>
                        {renderTxnStatusBadge(txn.status)}
                        {isUsableTransaction(txn) && isPendingPaymentStatus(txn.status, txn.expiredAt) && (
                          <a
                            href={txn.url}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#5B8267] text-white font-semibold text-xs hover:bg-[#486b53] transition-colors"
                          >
                            <span>Tiếp tục thanh toán</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Bottom Actions */}
          <div className="flex items-center justify-between pt-2">
            <Link
              href="/profile?tab=subscription"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Quay lại trang Gói học</span>
            </Link>

            <Link
              href="/subscription"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5B8267] text-white text-xs font-semibold hover:bg-[#486b53] transition-colors shadow-xs"
            >
              <span>Khám phá các gói học</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
