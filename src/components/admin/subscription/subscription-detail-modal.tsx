"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  Users,
  X,
  User,
  Package,
  Calendar,
  CreditCard,
  CheckCircle2,
  Clock,
  RotateCcw,
  XCircle,
  ExternalLink,
  Copy,
  Check,
  RefreshCw,
  Sparkles,
  Shield,
  Layers,
  AlertTriangle,
} from "lucide-react";
import { SubscriptionItem, SubscriptionUsageItem } from "@/types/subscription-api";
import { PlanEntitlement } from "@/types/plan";
import { cn } from "@/lib/utils";

interface SubscriptionDetailModalProps {
  isOpen: boolean;
  subscription: SubscriptionItem | null;
  isFetchingDetail?: boolean;
  hideIds?: boolean;
  hideUsages?: boolean;
  hideRemainingDays?: boolean;
  onClose: () => void;
}

export function SubscriptionDetailModal({
  isOpen,
  subscription,
  isFetchingDetail = false,
  hideIds = false,
  hideUsages = false,
  hideRemainingDays = false,
  onClose,
}: SubscriptionDetailModalProps) {
  const [mounted, setMounted] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Lock body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  // Handle ESC key to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!mounted || !isOpen || !subscription) return null;

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const renderBillingCycle = (cycle?: string) => {
    const c = (cycle || "").toLowerCase();
    if (c === "weekly") return "Hàng tuần";
    if (c === "monthly") return "Hàng tháng";
    if (c === "yearly") return "Hàng năm";
    return cycle || "Theo chu kỳ";
  };

  const renderStatusBadge = (status?: string) => {
    const s = (status || "").toLowerCase();
    if (s === "active" || s === "paid" || s === "success" || s === "completed") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-[#5B8267] dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/40">
          <CheckCircle2 className="w-3.5 h-3.5" />
          Đang hoạt động
        </span>
      );
    }
    if (s === "pending" || s === "processing") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400 border border-amber-200/60 dark:border-amber-800/40">
          <Clock className="w-3.5 h-3.5" />
          Đang chờ
        </span>
      );
    }
    if (s === "cancelled" || s === "canceled") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400 border border-rose-200/60 dark:border-rose-800/40">
          <XCircle className="w-3.5 h-3.5" />
          Đã hủy
        </span>
      );
    }
    if (s === "expired") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
          <RotateCcw className="w-3.5 h-3.5" />
          Hết hạn
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
        {status || "Không xác định"}
      </span>
    );
  };

  const getRemainingDaysText = (endAt?: string) => {
    if (!endAt) return null;
    const end = new Date(endAt).getTime();
    const now = Date.now();
    const diffDays = Math.ceil((end - now) / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      return (
        <span className="text-xs font-mono text-rose-600 dark:text-rose-400 font-semibold">
          Đã hết hạn {Math.abs(diffDays)} ngày trước
        </span>
      );
    }
    if (diffDays === 0) {
      return (
        <span className="text-xs font-mono text-amber-600 dark:text-amber-400 font-semibold">
          Hết hạn hôm nay
        </span>
      );
    }
    return (
      <span className="text-xs font-mono text-emerald-600 dark:text-emerald-400 font-semibold">
        Còn {diffDays} ngày hiệu lực
      </span>
    );
  };

  const startDateStr = subscription.startAt
    ? new Date(subscription.startAt).toLocaleString("vi-VN")
    : "---";
  const endDateStr = subscription.endAt
    ? new Date(subscription.endAt).toLocaleString("vi-VN")
    : "---";

  const paymentAmount = subscription.payment?.amount
    ? new Intl.NumberFormat("vi-VN", {
        style: "currency",
        currency: subscription.payment?.currency || "VND",
      }).format(subscription.payment.amount)
    : subscription.plan?.price
    ? new Intl.NumberFormat("vi-VN", {
        style: "currency",
        currency: subscription.plan?.currency || "VND",
      }).format(subscription.plan.price)
    : "0 ₫";

  const usages = subscription.subscriptionUsages || [];
  const entitlements = subscription.plan?.entitlements || [];

  return createPortal(
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[9999] w-screen h-screen bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-fadeIn"
    >
      <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-6 sm:p-7">
        {/* Header */}
        <div className="flex items-start justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#5B8267]/15 text-[#5B8267] flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  Chi tiết thuê bao học viên
                </h3>
                {isFetchingDetail && (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#5B8267]" />
                )}
              </div>
              {!hideIds && (
                <div className="flex items-center gap-1.5 mt-0.5">
                  <p className="text-xs text-slate-400 font-mono">
                    ID: {subscription.id}
                  </p>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(subscription.id, subscription.id)}
                    className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5 rounded cursor-pointer"
                    title="Sao chép ID"
                  >
                    {copiedId === subscription.id ? (
                      <Check className="w-3 h-3 text-[#5B8267]" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                  </button>
                </div>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="py-5 space-y-5 text-xs">
          {/* Status & Validity Banner */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-[11px] text-slate-400 font-medium">Trạng thái thuê bao</div>
              <div className="mt-1 flex items-center gap-2">
                {renderStatusBadge(subscription.status)}
                {!hideRemainingDays && getRemainingDaysText(subscription.endAt)}
              </div>
            </div>
            <div className="sm:text-right">
              <div className="text-[11px] text-slate-400 font-medium">Giá trị gói</div>
              <div className="text-xl font-bold text-slate-900 dark:text-white mt-0.5 font-mono">
                {paymentAmount}
              </div>
            </div>
          </div>

          {/* Learner & Plan Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* User Info */}
            <div className="p-4 rounded-2xl border border-slate-100 dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-200 text-xs">
                  <User className="w-4 h-4 text-[#5B8267]" />
                  <span>Thông tin học viên</span>
                </div>
                {!hideIds && subscription.user?.id && (
                  <Link
                    href={`/admin/users/${subscription.user.id}`}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5B8267] hover:underline"
                    title="Mở hồ sơ học viên"
                  >
                    <span>Xem hồ sơ</span>
                    <ExternalLink className="w-3 h-3" />
                  </Link>
                )}
              </div>
              <div className="text-slate-600 dark:text-slate-400 space-y-1 pt-1">
                <div>
                  <span className="text-slate-400">Họ và tên:</span>{" "}
                  <strong className="text-slate-800 dark:text-slate-200">
                    {subscription.user?.fullName || "Chưa cập nhật"}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-400">Email:</span>{" "}
                  <span className="font-mono">{subscription.user?.email || "Không có"}</span>
                </div>
                {!hideIds && (
                  <div>
                    <span className="text-slate-400">User ID:</span>{" "}
                    <span className="font-mono text-[10px]">{subscription.user?.id || "N/A"}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Plan Info */}
            <div className="p-4 rounded-2xl border border-slate-100 dark:border-slate-800 space-y-2">
              <div className="flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-200 text-xs">
                <Package className="w-4 h-4 text-[#5B8267]" />
                <span>Thông tin gói học</span>
              </div>
              <div className="text-slate-600 dark:text-slate-400 space-y-1 pt-1">
                <div>
                  <span className="text-slate-400">Tên gói:</span>{" "}
                  <strong className="text-slate-800 dark:text-slate-200">
                    {subscription.plan?.name || subscription.plan?.code || "N/A"}
                  </strong>
                  {subscription.plan?.japaneseName && (
                    <span className="ml-1.5 text-xs text-[#5B8267] font-semibold">
                      ({subscription.plan.japaneseName})
                    </span>
                  )}
                </div>
                <div>
                  <span className="text-slate-400">Mã gói:</span>{" "}
                  <span className="font-mono uppercase font-bold text-[#5B8267]">
                    {subscription.plan?.code || "N/A"}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400">Chu kỳ:</span>{" "}
                  <span>{renderBillingCycle(subscription.plan?.billingCycle)}</span>
                </div>
                {subscription.plan?.description && (
                  <div className="pt-1 text-[11px] text-slate-500 italic line-clamp-2">
                    "{subscription.plan.description}"
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Validity & Payment Section */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Validity details */}
            <div className="p-4 rounded-2xl border border-slate-100 dark:border-slate-800 space-y-2">
              <div className="flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-200 text-xs">
                <Calendar className="w-4 h-4 text-[#5B8267]" />
                <span>Thời hạn hiệu lực</span>
              </div>
              <div className="text-slate-600 dark:text-slate-400 space-y-1.5 pt-1 text-[11px]">
                <div>
                  <span className="text-slate-400">Bắt đầu:</span>{" "}
                  <span className="font-medium text-slate-800 dark:text-slate-200">{startDateStr}</span>
                </div>
                <div>
                  <span className="text-slate-400">Kết thúc:</span>{" "}
                  <span className="font-medium text-slate-800 dark:text-slate-200">{endDateStr}</span>
                </div>
              </div>
            </div>

            {/* Payment Info */}
            <div className="p-4 rounded-2xl border border-slate-100 dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-200 text-xs">
                  <CreditCard className="w-4 h-4 text-[#5B8267]" />
                  <span>Đơn thanh toán liên kết</span>
                </div>
                {subscription.payment?.id && (
                  <Link
                    href={`/admin/payments?search=${encodeURIComponent(subscription.payment.id)}`}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5B8267] hover:underline"
                    title="Mở đơn trong sổ quỹ thanh toán"
                  >
                    <span>Xem đơn</span>
                    <ExternalLink className="w-3 h-3" />
                  </Link>
                )}
              </div>
              <div className="text-slate-600 dark:text-slate-400 space-y-1 pt-1 text-[11px]">
                {subscription.payment ? (
                  <>
                    {!hideIds && (
                      <div>
                        <span className="text-slate-400">Mã đơn:</span>{" "}
                        <span className="font-mono">{subscription.payment.id}</span>
                      </div>
                    )}
                    <div>
                      <span className="text-slate-400">Số tiền:</span>{" "}
                      <strong className="font-mono text-slate-900 dark:text-white">
                        {paymentAmount}
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-400">Trạng thái:</span>{" "}
                      <span className="font-semibold text-[#5B8267]">
                        {subscription.payment.status || "Completed"}
                      </span>
                    </div>
                  </>
                ) : (
                  <div className="text-slate-400 italic">
                    Gói mặc định hoặc không ghi nhận mã thanh toán trực tiếp.
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Feature Usages (subscriptionUsages) */}
          {!hideUsages && (
          <div className="space-y-3">
            <h4 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#5B8267]" />
              <span>Hạn mức sử dụng tính năng ({usages.length})</span>
            </h4>

            {usages.length === 0 ? (
              <div className="p-4 rounded-2xl border border-slate-100 dark:border-slate-800 text-center text-slate-400">
                Chưa có dữ liệu theo dõi hạn mức tính năng cho thuê bao này.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {usages.map((usage: SubscriptionUsageItem, idx: number) => {
                  const featureName = usage.feature?.name || usage.feature?.code || "Tính năng";
                  const isUnlimited = usage.maxValue <= 0;
                  const percent = isUnlimited
                    ? 0
                    : Math.min(100, Math.round((usage.usedValue / usage.maxValue) * 100));

                  return (
                    <div
                      key={usage.id || idx}
                      className="p-3.5 rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-800 dark:text-slate-200">
                          {featureName}
                        </span>
                        {usage.feature?.code && (
                          <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-200/60 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                            {usage.feature.code}
                          </span>
                        )}
                      </div>

                      {/* Progress bar */}
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[11px] text-slate-500">
                          <span>Đã dùng:</span>
                          <span className="font-semibold text-slate-800 dark:text-slate-200 font-mono">
                            {usage.usedValue} / {isUnlimited ? "Không giới hạn" : usage.maxValue}
                          </span>
                        </div>
                        {!isUnlimited && (
                          <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                            <div
                              className={cn(
                                "h-full rounded-full transition-all",
                                usage.isOverLimit
                                  ? "bg-rose-500"
                                  : percent > 80
                                  ? "bg-amber-500"
                                  : "bg-[#5B8267]"
                              )}
                              style={{ width: `${percent}%` }}
                            />
                          </div>
                        )}
                      </div>

                      {/* Over limit warning */}
                      {usage.isOverLimit && (
                        <div className="flex items-center gap-1.5 text-[10px] text-rose-600 font-semibold">
                          <AlertTriangle className="w-3 h-3" />
                          <span>Đã vượt quá hạn mức sử dụng</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
          )}

          {/* Entitlements List */}
          {entitlements.length > 0 && (
            <div className="space-y-3">
              <h4 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Shield className="w-4 h-4 text-[#5B8267]" />
                <span>Quyền lợi phân bổ theo gói ({entitlements.length})</span>
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {entitlements.map((ent: PlanEntitlement, idx: number) => (
                  <div
                    key={ent.id || idx}
                    className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 text-[11px] flex items-center justify-between"
                  >
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      {ent.feature?.name || ent.feature?.code || "Quyền lợi"}
                    </span>
                    <span className="font-semibold font-mono text-[#5B8267] dark:text-emerald-400">
                      {ent.limitValue <= 0
                        ? "Không giới hạn"
                        : `${ent.limitValue} ${ent.limitUnit || ""} / ${ent.limitPeriod || ""}`}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="text-[11px] text-slate-400">
            {subscription.user?.email && `Học viên: ${subscription.user.email}`}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl font-semibold text-xs bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
