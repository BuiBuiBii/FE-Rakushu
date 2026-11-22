"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  CreditCard,
  Search,
  AlertCircle,
  Loader2,
  Package,
  Calendar,
  CheckCircle2,
  Clock,
  XCircle,
  RotateCcw,
  ChevronRight,
} from "lucide-react";
import { subscriptionApi } from "@/api/subscription.api";
import { SubscriptionItem } from "@/types/subscription-api";
import { SubscriptionDetailModal } from "@/components/admin/subscription/subscription-detail-modal";
import { isSameId } from "@/components/shadowing/room/room-utils";
import { getApiErrorMessage } from "@/lib/api-error";
import { formatAdminDateTime } from "./user-shadowing-helpers";

interface UserSubscriptionHistoryTabProps {
  userId: string;
  userName?: string;
  userEmail?: string;
}

function getBillingCycleLabel(cycle?: string | null): string {
  const c = String(cycle || "").toLowerCase();
  if (c === "weekly") return "Hàng tuần";
  if (c === "monthly") return "Hàng tháng";
  if (c === "yearly") return "Hàng năm";
  return cycle || "Theo chu kỳ";
}

function getSubscriptionStatusDisplay(status?: string | null): {
  label: string;
  className: string;
  icon: "active" | "pending" | "cancelled" | "expired" | "other";
} {
  const s = String(status || "").toLowerCase().trim();
  if (s === "active" || s === "paid" || s === "success" || s === "completed") {
    return {
      label: "Đang hoạt động",
      className:
        "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25",
      icon: "active",
    };
  }
  if (s === "pending" || s === "processing") {
    return {
      label: "Đang chờ",
      className:
        "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25",
      icon: "pending",
    };
  }
  if (s === "cancelled" || s === "canceled") {
    return {
      label: "Đã hủy",
      className:
        "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/25",
      icon: "cancelled",
    };
  }
  if (s === "expired") {
    return {
      label: "Hết hạn",
      className:
        "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700",
      icon: "expired",
    };
  }
  return {
    label: status || "Không rõ",
    className:
      "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700",
    icon: "other",
  };
}

function formatMoney(amount?: number | null, currency?: string | null): string {
  const val = typeof amount === "number" && Number.isFinite(amount) ? amount : 0;
  try {
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: currency || "VND",
    }).format(val);
  } catch {
    return `${val.toLocaleString("vi-VN")} ${currency || "VND"}`;
  }
}

export function UserSubscriptionHistoryTab({
  userId,
  userName,
  userEmail,
}: UserSubscriptionHistoryTabProps) {
  const [subscriptions, setSubscriptions] = useState<SubscriptionItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  const [selectedSubscription, setSelectedSubscription] =
    useState<SubscriptionItem | null>(null);
  const [isFetchingDetail, setIsFetchingDetail] = useState(false);

  const loadSubscriptions = useCallback(async () => {
    if (!userId) return;
    setIsLoading(true);
    setErrorMsg(null);

    try {
      const subMap = new Map<string, SubscriptionItem>();
      const normalizedEmail = (userEmail || "").trim().toLowerCase();

      const matchesUser = (sub: SubscriptionItem) =>
        isSameId(sub.user?.id, userId) ||
        (Boolean(normalizedEmail) &&
          sub.user?.email?.toLowerCase() === normalizedEmail);

      // 1. Tìm nhanh theo email của user trước (nếu có)
      if (normalizedEmail) {
        let page = 1;
        while (page <= 4) {
          const res = await subscriptionApi.getAllSubscriptions({
            pageNumber: page,
            pageSize: 50,
            search: userEmail,
          });
          const items = Array.isArray(res?.items) ? res.items : [];
          items.filter(matchesUser).forEach((s) => {
            if (s?.id) subMap.set(s.id, s);
          });
          if (!res?.hasNextPage || items.length === 0) break;
          page += 1;
        }
      }

      // 2. Fallback quét danh sách tổng nếu tìm theo email chưa trả kết quả
      if (subMap.size === 0) {
        let page = 1;
        while (page <= 5) {
          const res = await subscriptionApi.getAllSubscriptions({
            pageNumber: page,
            pageSize: 50,
          });
          const items = Array.isArray(res?.items) ? res.items : [];
          items.filter(matchesUser).forEach((s) => {
            if (s?.id) subMap.set(s.id, s);
          });
          if (!res?.hasNextPage || items.length === 0) break;
          page += 1;
        }
      }

      const list = Array.from(subMap.values()).sort((a, b) => {
        const ta = new Date(a.startAt || a.payment?.createdAt || 0).getTime();
        const tb = new Date(b.startAt || b.payment?.createdAt || 0).getTime();
        return tb - ta;
      });

      setSubscriptions(list);
    } catch (err) {
      setErrorMsg(
        getApiErrorMessage(
          err,
          "Không thể tải lịch sử gói đăng ký (Subscription History) của người dùng."
        )
      );
      setSubscriptions([]);
    } finally {
      setIsLoading(false);
    }
  }, [userId, userEmail]);

  useEffect(() => {
    setSelectedSubscription(null);
    loadSubscriptions();
  }, [loadSubscriptions]);

  const handleOpenDetail = async (sub: SubscriptionItem) => {
    setSelectedSubscription(sub);
    setIsFetchingDetail(true);
    try {
      const detail = await subscriptionApi.getSubscriptionById(sub.id);
      if (detail?.id) {
        setSelectedSubscription(detail);
      }
    } catch {
      // Giữ nguyên dữ liệu sẵn có nếu API chi tiết gặp lỗi
    } finally {
      setIsFetchingDetail(false);
    }
  };

  const filteredSubscriptions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return subscriptions.filter((sub) => {
      if (
        statusFilter !== "ALL" &&
        String(sub.status || "").toLowerCase() !== statusFilter.toLowerCase()
      ) {
        return false;
      }
      if (!q) return true;
      return (
        (sub.plan?.name && sub.plan.name.toLowerCase().includes(q)) ||
        (sub.plan?.code && sub.plan.code.toLowerCase().includes(q)) ||
        sub.id.toLowerCase().includes(q)
      );
    });
  }, [subscriptions, statusFilter, searchQuery]);

  const summary = useMemo(() => {
    const activeSub = subscriptions.find(
      (s) => String(s.status || "").toLowerCase() === "active"
    );
    const totalSpent = subscriptions.reduce((sum, sub) => {
      const amount =
        typeof sub.payment?.amount === "number"
          ? sub.payment.amount
          : typeof sub.plan?.price === "number"
            ? sub.plan.price
            : 0;
      return sum + amount;
    }, 0);
    return {
      total: subscriptions.length,
      activePlanName: activeSub?.plan?.name || null,
      activeEndAt: activeSub?.endAt || null,
      totalSpent,
    };
  }, [subscriptions]);

  return (
    <div className="space-y-4">
      {/* Filter Controls */}
      <div className="bg-white dark:bg-[#151f2b] rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm theo tên gói hoặc mã gói..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-[#111923] border border-slate-200 dark:border-slate-700/80 text-xs sm:text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 focus:border-[#5B8267]"
          />
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#111923] border border-slate-200 dark:border-slate-700/80 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30"
          >
            <option value="ALL">Tất cả trạng thái</option>
            <option value="Active">Đang hoạt động (Active)</option>
            <option value="Expired">Hết hạn (Expired)</option>
            <option value="Cancelled">Đã hủy (Cancelled)</option>
          </select>

          <span className="px-2.5 py-1 rounded-lg bg-[#5B8267]/10 text-[#5B8267] dark:text-emerald-400 text-xs font-bold font-mono">
            {subscriptions.length} gói
          </span>
        </div>
      </div>

      {/* Summary Cards */}
      {!isLoading && !errorMsg && subscriptions.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-4 rounded-2xl bg-white dark:bg-[#151f2b] border border-slate-200 dark:border-slate-800 shadow-sm">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
              Tổng số lần đăng ký
            </span>
            <p className="text-xl font-black font-mono text-slate-900 dark:text-white mt-1">
              {summary.total} gói
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-white dark:bg-[#151f2b] border border-slate-200 dark:border-slate-800 shadow-sm">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
              Gói đang sử dụng
            </span>
            <p className="text-sm font-bold text-[#5B8267] dark:text-emerald-400 mt-1 truncate">
              {summary.activePlanName || "Không có gói đang hoạt động"}
            </p>
            {summary.activeEndAt && (
              <p className="text-[11px] font-mono text-slate-400 mt-0.5">
                Hết hạn: {formatAdminDateTime(summary.activeEndAt)}
              </p>
            )}
          </div>

          <div className="p-4 rounded-2xl bg-white dark:bg-[#151f2b] border border-slate-200 dark:border-slate-800 shadow-sm">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
              Tổng giá trị gói
            </span>
            <p className="text-xl font-black font-mono text-[#5B8267] dark:text-emerald-400 mt-1">
              {formatMoney(summary.totalSpent)}
            </p>
          </div>
        </div>
      )}

      {/* Body */}
      {isLoading ? (
        <div className="bg-white dark:bg-[#151f2b] rounded-2xl border border-slate-200 dark:border-slate-800 py-16 flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-7 h-7 animate-spin text-[#5B8267]" />
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Đang tải lịch sử gói đăng ký của {userName || "người dùng"}...
          </p>
        </div>
      ) : errorMsg ? (
        <div className="bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 rounded-2xl p-5 text-xs text-rose-700 dark:text-rose-300 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button
            type="button"
            onClick={loadSubscriptions}
            className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold cursor-pointer shrink-0"
          >
            Thử lại
          </button>
        </div>
      ) : filteredSubscriptions.length === 0 ? (
        <div className="bg-white dark:bg-[#151f2b] rounded-2xl border border-slate-200 dark:border-slate-800 py-16 text-center space-y-2">
          <CreditCard className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
          <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
            Chưa có lịch sử gói đăng ký nào
          </p>
          <p className="text-xs text-slate-400">
            {subscriptions.length === 0
              ? "Người dùng này chưa từng đăng ký gói thuê bao trả phí nào."
              : "Không có gói đăng ký nào khớp với bộ lọc hiện tại."}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredSubscriptions.map((sub) => {
            const statusInfo = getSubscriptionStatusDisplay(sub.status);
            const price =
              typeof sub.payment?.amount === "number"
                ? sub.payment.amount
                : sub.plan?.price;
            const currency = sub.payment?.currency || sub.plan?.currency || "VND";

            return (
              <button
                key={sub.id}
                type="button"
                onClick={() => handleOpenDetail(sub)}
                className="w-full text-left bg-white dark:bg-[#151f2b] rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-[#5B8267]/60 dark:hover:border-[#5B8267]/60 p-4 shadow-sm space-y-3 transition-all cursor-pointer group"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Package className="w-4 h-4 text-[#5B8267] shrink-0" />
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-[#5B8267] dark:group-hover:text-emerald-400 transition-colors">
                        {sub.plan?.name || "Gói đăng ký"}
                      </h4>
                      {sub.plan?.code && (
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px] font-mono font-bold">
                          {sub.plan.code}
                        </span>
                      )}
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${statusInfo.className}`}
                      >
                        {statusInfo.icon === "active" && (
                          <CheckCircle2 className="w-3 h-3" />
                        )}
                        {statusInfo.icon === "pending" && (
                          <Clock className="w-3 h-3" />
                        )}
                        {statusInfo.icon === "cancelled" && (
                          <XCircle className="w-3 h-3" />
                        )}
                        {statusInfo.icon === "expired" && (
                          <RotateCcw className="w-3 h-3" />
                        )}
                        <span>{statusInfo.label}</span>
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-sky-500" />
                        <span>
                          {formatAdminDateTime(sub.startAt)} →{" "}
                          {formatAdminDateTime(sub.endAt)}
                        </span>
                      </span>
                      <span>•</span>
                      <span>
                        Chu kỳ: {getBillingCycleLabel(sub.plan?.billingCycle)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0 self-start sm:self-center">
                    <div className="text-left sm:text-right">
                      <span className="text-sm font-black font-mono text-[#5B8267] dark:text-emerald-400 block">
                        {formatMoney(price, currency)}
                      </span>
                      {sub.payment?.status && (
                        <span className="text-[10px] text-slate-400 font-mono">
                          Thanh toán: {sub.payment.status}
                        </span>
                      )}
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-[#5B8267] group-hover:translate-x-0.5 transition-all" />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Detail Modal */}
      <SubscriptionDetailModal
        isOpen={Boolean(selectedSubscription)}
        subscription={selectedSubscription}
        isFetchingDetail={isFetchingDetail}
        hideIds
        hideUsages
        hideRemainingDays
        onClose={() => setSelectedSubscription(null)}
      />
    </div>
  );
}
