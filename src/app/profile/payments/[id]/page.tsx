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
} from "lucide-react";
import { paymentApi, profileApi, subscriptionApi } from "@/api";
import { PaymentDetailResponse, TransactionItem } from "@/types/payment";
import { cn } from "@/lib/utils";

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
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const fetchPaymentDetail = useCallback(async () => {
    if (!paymentId) return;
    try {
      setIsLoading(true);
      setError(null);
      const data = await paymentApi.getPaymentById(paymentId);
      if (data) {
        const enriched = await enrichPaymentUser(data);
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

  const renderStatusBadge = (status?: string) => {
    const s = (status || "").toLowerCase();
    if (s === "completed" || s === "success" || s === "paid") {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          <span>Thanh toán thành công</span>
        </span>
      );
    }
    if (s === "pending" || s === "processing") {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800">
          <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          <span>Đang chờ thanh toán</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-50 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300 border border-rose-200/80 dark:border-rose-800">
        <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
        <span>Giao dịch đã hủy / Thất bại</span>
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#121614] text-[#2D3436] dark:text-neutral-100 font-sans pb-16">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#2D3436] text-white px-4 py-2.5 rounded-xl shadow-lg text-xs font-semibold flex items-center gap-2 animate-in fade-in slide-in-from-bottom-2 duration-200">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8 space-y-6">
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
          <div className="bg-white dark:bg-[#1E2421] rounded-2xl border border-slate-200/90 dark:border-neutral-800 p-8 shadow-xs space-y-6 animate-pulse">
            <div className="h-6 w-48 bg-slate-200 dark:bg-neutral-800 rounded" />
            <div className="h-20 w-full bg-slate-100 dark:bg-neutral-800/60 rounded-xl" />
            <div className="space-y-3">
              <div className="h-4 w-full bg-slate-100 dark:bg-neutral-800/40 rounded" />
              <div className="h-4 w-3/4 bg-slate-100 dark:bg-neutral-800/40 rounded" />
            </div>
          </div>
        ) : error || !payment ? (
          /* Error State */
          <div className="bg-white dark:bg-[#1E2421] rounded-2xl border border-slate-200/90 dark:border-neutral-800 p-8 sm:p-10 shadow-xs text-center space-y-4">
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
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-neutral-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-neutral-800 transition-colors"
              >
                Về trang gói học
              </Link>
            </div>
          </div>
        ) : (
          /* Main Payment Detail Content */
          <div className="space-y-6">
            {/* 1. Header Banner */}
            <div className="bg-white dark:bg-[#1E2421] rounded-2xl border border-slate-200/90 dark:border-neutral-800 p-6 sm:p-7 shadow-xs">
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
                      className="p-1 rounded text-slate-400 hover:text-[#5B8267] hover:bg-slate-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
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

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-neutral-700 hover:bg-slate-50 dark:hover:bg-neutral-800 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-all cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5 text-slate-500" />
                    <span>In biên lai</span>
                  </button>
                </div>
              </div>
            </div>

            {/* 2. Main Invoice Receipt Card */}
            <div className="bg-white dark:bg-[#1E2421] rounded-2xl border border-slate-200/90 dark:border-neutral-800 p-6 sm:p-8 shadow-xs space-y-6">
              {/* Header của biên lai */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100 dark:border-neutral-800">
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
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-neutral-800/60 border border-slate-100 dark:border-neutral-800 space-y-2">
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

                <div className="p-4 rounded-xl bg-slate-50 dark:bg-neutral-800/60 border border-slate-100 dark:border-neutral-800 space-y-2">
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

              {/* Bảng kê chi phí */}
              <div className="space-y-3">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                  Bảng chi tiết thanh toán
                </span>

                <div className="border border-slate-200 dark:border-neutral-800 rounded-xl overflow-hidden">
                  <div className="grid grid-cols-12 gap-3 p-3.5 bg-slate-50 dark:bg-neutral-800/80 text-[11px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-200 dark:border-neutral-800">
                    <div className="col-span-8">Mục thanh toán</div>
                    <div className="col-span-4 text-right">Thành tiền</div>
                  </div>

                  <div className="p-3.5 text-xs divide-y divide-slate-100 dark:divide-neutral-800">
                    <div className="grid grid-cols-12 gap-3 py-2.5 items-center">
                      <div className="col-span-8">
                        <strong className="text-slate-800 dark:text-white font-bold block">
                          Gói dịch vụ: {payment.plan?.name || "Gói học"}
                        </strong>
                        <span className="text-[11px] text-slate-400">
                          {payment.plan?.description || "Kích hoạt quyền truy cập video và trợ lý AI ngữ cảnh"}
                        </span>
                      </div>
                      <div className="col-span-4 text-right font-bold text-slate-800 dark:text-white">
                        {formatMoney(payment.plan?.price ?? payment.amount, payment.currency)}
                      </div>
                    </div>

                    <div className="grid grid-cols-12 gap-3 pt-3 items-baseline">
                      <div className="col-span-8 font-bold text-slate-900 dark:text-white text-sm">
                        Tổng thanh toán thực tế
                      </div>
                      <div className="col-span-4 text-right font-black text-lg text-[#5B8267] dark:text-emerald-400">
                        {formatMoney(payment.amount, payment.currency)}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Thông tin kỹ thuật & Giao dịch cổng */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-neutral-800/50 border border-slate-100 dark:border-neutral-800 space-y-2.5 text-xs">
                <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300 font-bold">
                  <ShieldCheck className="w-4 h-4 text-[#5B8267]" />
                  <span>Xác thực giao dịch cổng thanh toán</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-slate-500">
                  <div>
                    <span>Phương thức thanh toán:</span>{" "}
                    <strong className="text-slate-800 dark:text-slate-200">
                      Cổng thanh toán điện tử VNPay
                    </strong>
                  </div>
                  <div>
                    <span>Trạng thái giao dịch:</span>{" "}
                    <strong className="text-slate-800 dark:text-slate-200">
                      {payment.status}
                    </strong>
                  </div>
                  <div>
                    <span>Thời gian xác nhận:</span>{" "}
                    <span className="text-slate-700 dark:text-slate-300">
                      {formatDateTime(payment.updatedAt || payment.createdAt)}
                    </span>
                  </div>
                  {payment.expiredAt && (
                    <div>
                      <span>Thời hạn giao dịch:</span>{" "}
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
                        className="p-3.5 rounded-xl border border-slate-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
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
                          {renderStatusBadge(txn.status)}
                          {txn.url && txn.status?.toLowerCase() === "pending" && (
                            <a
                              href={txn.url}
                              target="_blank"
                              rel="noopener noreferrer"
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
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 dark:border-neutral-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-neutral-800 transition-colors"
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
    </div>
  );
}
