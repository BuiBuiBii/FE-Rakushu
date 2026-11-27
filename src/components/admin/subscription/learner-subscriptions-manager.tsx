"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import {
  Users,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  RotateCcw,
  XCircle,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  ExternalLink,
  CreditCard,
  Package,
  Calendar,
  Sparkles,
  ArrowUpRight,
  ShieldCheck,
} from "lucide-react";
import { subscriptionApi } from "@/api/subscription.api";
import { SubscriptionItem, SubscriptionsResponse } from "@/types/subscription-api";
import { SubscriptionDetailModal } from "./subscription-detail-modal";
import { cn } from "@/lib/utils";

interface LearnerSubscriptionsManagerProps {
  onTotalCountChange?: (count: number) => void;
}

export function LearnerSubscriptionsManager({
  onTotalCountChange,
}: LearnerSubscriptionsManagerProps) {
  const [subscriptions, setSubscriptions] = useState<SubscriptionItem[]>([]);
  const [pageNumber, setPageNumber] = useState<number>(1);
  const [pageSize] = useState<number>(10);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [hasPreviousPage, setHasPreviousPage] = useState<boolean>(false);
  const [hasNextPage, setHasNextPage] = useState<boolean>(false);

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  // Detail Modal State (GET /api/subscriptions/{id})
  const [selectedSubscription, setSelectedSubscription] = useState<SubscriptionItem | null>(null);
  const [isFetchingDetail, setIsFetchingDetail] = useState<boolean>(false);

  const handleOpenDetail = async (sub: SubscriptionItem) => {
    setSelectedSubscription(sub);
    setIsFetchingDetail(true);
    try {
      const detail = await subscriptionApi.getSubscriptionById(sub.id);
      if (detail && detail.id) {
        setSelectedSubscription(detail);
      }
    } catch (err) {
      console.warn("Could not fetch detail from GET /api/subscriptions/{id}:", err);
    } finally {
      setIsFetchingDetail(false);
    }
  };

  const fetchSubscriptions = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    // Hệ thống hiện tại không có danh sách pending cho thuê bao -> trả về danh sách rỗng (null / empty)
    if (statusFilter === "pending") {
      setSubscriptions([]);
      setPageNumber(1);
      setTotalPages(1);
      setTotalCount(0);
      setHasPreviousPage(false);
      setHasNextPage(false);
      if (onTotalCountChange) {
        onTotalCountChange(0);
      }
      setIsLoading(false);
      return;
    }

    try {
      const res = await subscriptionApi.getAllSubscriptions({
        pageNumber,
        pageSize,
        status: statusFilter !== "all" ? statusFilter : undefined,
        search: searchQuery.trim() || undefined,
      });

      const items = res?.items || [];
      setSubscriptions(items);
      setPageNumber(res?.pageNumber || 1);
      setTotalPages(res?.totalPages || 1);
      const count = res?.totalCount ?? items.length;
      setTotalCount(count);
      setHasPreviousPage(Boolean(res?.hasPreviousPage));
      setHasNextPage(Boolean(res?.hasNextPage));
      if (onTotalCountChange) {
        onTotalCountChange(count);
      }
    } catch (err: any) {
      if (err?.response?.status === 400 || err?.response?.status === 404) {
        setSubscriptions([]);
        setPageNumber(1);
        setTotalPages(1);
        setTotalCount(0);
        setHasPreviousPage(false);
        setHasNextPage(false);
        if (onTotalCountChange) {
          onTotalCountChange(0);
        }
      } else {
        console.error("Lỗi khi tải danh sách thuê bao học viên:", err);
        setError("Không thể tải danh sách thuê bao từ máy chủ. Vui lòng thử lại.");
      }
    } finally {
      setIsLoading(false);
    }
  }, [pageNumber, pageSize, statusFilter, searchQuery, onTotalCountChange]);

  useEffect(() => {
    fetchSubscriptions();
  }, [fetchSubscriptions]);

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
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#5B8267]/12 text-[#3d654a] dark:bg-[#5B8267]/25 dark:text-[#b5dec0] border border-[#5B8267]/25 dark:border-[#7da78c]/45">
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
        <span className="text-[10px] font-mono text-slate-400">
          Hết hạn {Math.abs(diffDays)} ngày trước
        </span>
      );
    }
    if (diffDays === 0) {
      return (
        <span className="text-[10px] font-mono text-amber-600 dark:text-amber-400 font-semibold">
          Hết hạn hôm nay
        </span>
      );
    }
    return (
      <span className="text-[10px] font-mono text-[#5B8267] dark:text-[#b5dec0] font-semibold">
        Còn {diffDays} ngày
      </span>
    );
  };

  // Filter local items if backend search is simple
  const filteredSubscriptions = useMemo(() => {
    return subscriptions.filter((item) => {
      if (statusFilter !== "all") {
        const itemStatus = (item.status || "").toLowerCase();
        if (statusFilter === "active" && itemStatus !== "active") return false;
        if (statusFilter === "cancelled" && itemStatus !== "cancelled" && itemStatus !== "canceled") return false;
        if (statusFilter === "expired" && itemStatus !== "expired") return false;
        if (statusFilter === "pending" && itemStatus !== "pending") return false;
      }
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const userName = item.user?.fullName?.toLowerCase() || "";
        const userEmail = item.user?.email?.toLowerCase() || "";
        const planName = item.plan?.name?.toLowerCase() || "";
        const planCode = item.plan?.code?.toLowerCase() || "";
        const subId = item.id?.toLowerCase() || "";
        return (
          userName.includes(query) ||
          userEmail.includes(query) ||
          planName.includes(query) ||
          planCode.includes(query) ||
          subId.includes(query)
        );
      }
      return true;
    });
  }, [subscriptions, statusFilter, searchQuery]);

  // Quick stats
  const activeCount = useMemo(
    () => subscriptions.filter((s) => (s.status || "").toLowerCase() === "active").length,
    [subscriptions]
  );

  return (
    <div className="space-y-5 animate-fadeIn">
      {/* 1. Quick Stats Header */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-2xl bg-white dark:bg-[#151f2b] border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Tổng số thuê bao
            </div>
            <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
              {totalCount}
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#5B8267]/10 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#b5dec0] flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-[#151f2b] border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Đang hoạt động (Trang này)
            </div>
            <div className="text-2xl font-bold text-[#5B8267] dark:text-[#b5dec0] mt-1">
              {activeCount}
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#5B8267]/12 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#b5dec0] flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-[#151f2b] border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Lịch sử giao dịch
            </div>
            <Link
              href="/admin/payments"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[#5B8267] dark:text-[#b5dec0] hover:underline mt-1.5"
            >
              <span>Xem sổ quỹ thanh toán</span>
              <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#5B8267]/10 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#b5dec0] flex items-center justify-center">
            <CreditCard className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* 2. Filter & Search Controls */}
      <div className="bg-white dark:bg-[#151f2b] p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Tìm theo tên học viên, email, mã gói hoặc ID thuê bao..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPageNumber(1);
              }}
              className="w-full pl-9 pr-4 py-2.5 bg-slate-50 dark:bg-[#111923] border border-slate-200 dark:border-slate-700/80 rounded-xl text-xs sm:text-sm text-slate-800 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40 focus:border-[#5B8267] transition-all"
            />
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-2 self-end md:self-auto">
            <button
              type="button"
              onClick={fetchSubscriptions}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111923] text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold shadow-xs transition-colors disabled:opacity-50"
              title="Tải lại danh sách"
            >
              <RefreshCw className={cn("w-3.5 h-3.5", isLoading && "animate-spin text-[#5B8267]")} />
              <span>Làm mới</span>
            </button>
          </div>
        </div>

        {/* Status filter tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
          {[
            { id: "all", label: "Tất cả trạng thái" },
            { id: "active", label: "Đang hoạt động" },
            { id: "pending", label: "Đang chờ" },
            { id: "cancelled", label: "Đã hủy" },
            { id: "expired", label: "Hết hạn" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setStatusFilter(tab.id);
                setPageNumber(1);
              }}
              className={cn(
                "px-3 py-1.5 rounded-xl whitespace-nowrap font-medium transition-colors cursor-pointer",
                statusFilter === tab.id
                  ? "bg-[#5B8267] text-white shadow-xs font-semibold"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Error message */}
        {error && (
          <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/40 text-amber-800 dark:text-amber-300 text-xs flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={fetchSubscriptions}
              className="font-semibold underline hover:text-amber-900 ml-2"
            >
              Thử lại
            </button>
          </div>
        )}

        {/* 3. Subscriptions Table */}
        <div className="overflow-x-auto -mx-4 sm:-mx-5">
          <table className="w-full text-left border-collapse min-w-[860px]">
            <thead>
              <tr className="border-y border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-800/20 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                <th className="py-3 px-5">Học viên</th>
                <th className="py-3 px-4">Gói dịch vụ</th>
                <th className="py-3 px-4">Trạng thái</th>
                <th className="py-3 px-4">Thời gian hiệu lực</th>
                <th className="py-3 px-4">Đơn thanh toán</th>
                <th className="py-3 px-5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-xs">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center text-slate-400">
                    <div className="w-7 h-7 border-2 border-[#5B8267] border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                    Đang nạp dữ liệu thuê bao từ máy chủ...
                  </td>
                </tr>
              ) : filteredSubscriptions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center text-slate-400">
                    <Package className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600 mb-2" />
                    Không tìm thấy dữ liệu thuê bao nào phù hợp.
                  </td>
                </tr>
              ) : (
                filteredSubscriptions.map((sub) => {
                  const customerName = sub.user?.fullName || "Chưa cập nhật";
                  const customerEmail = sub.user?.email || "Không có email";
                  const planName = sub.plan?.name || sub.plan?.code || "Gói học";
                  const startDateStr = sub.startAt
                    ? new Date(sub.startAt).toLocaleDateString("vi-VN", {
                        day: "2-digit",
                        month: "2-digit",
                        year: "numeric",
                      })
                    : "---";
                  const endDateStr = sub.endAt
                    ? new Date(sub.endAt).toLocaleDateString("vi-VN", {
                        day: "2-digit",
                        month: "2-digit",
                        year: "numeric",
                      })
                    : "---";

                  const paymentAmount = sub.payment?.amount
                    ? new Intl.NumberFormat("vi-VN", {
                        style: "currency",
                        currency: sub.payment?.currency || "VND",
                      }).format(sub.payment.amount)
                    : sub.plan?.price
                    ? new Intl.NumberFormat("vi-VN", {
                        style: "currency",
                        currency: sub.plan?.currency || "VND",
                      }).format(sub.plan.price)
                    : "0 ₫";

                  return (
                    <tr
                      key={sub.id}
                      onClick={() => handleOpenDetail(sub)}
                      className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer select-none group"
                      title="Nhấp để xem chi tiết thuê bao (GET /api/subscriptions/{id})"
                    >
                      {/* Learner info */}
                      <td className="py-4 px-5">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-[#e2ede5] text-[#395342] dark:bg-[#27372e] dark:text-[#c7dccd] ring-1 ring-[#a3c4ad] dark:ring-[#7da78c]/65 flex items-center justify-center font-bold text-xs shrink-0 group-hover:scale-105 transition-transform">
                            {customerName.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            {sub.user?.id ? (
                              <Link
                                href={`/admin/users/${sub.user.id}`}
                                onClick={(e) => e.stopPropagation()}
                                className="font-semibold text-slate-900 dark:text-white hover:text-[#5B8267] dark:hover:text-[#b5dec0] transition-colors block max-w-[160px] truncate"
                                title="Xem hồ sơ học viên"
                              >
                                {customerName}
                              </Link>
                            ) : (
                              <div className="font-semibold text-slate-900 dark:text-white max-w-[160px] truncate">
                                {customerName}
                              </div>
                            )}
                            <div className="text-[11px] text-slate-400 max-w-[160px] truncate">
                              {customerEmail}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Plan details */}
                      <td className="py-4 px-4 font-semibold text-slate-900 dark:text-white">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="group-hover:text-[#5B8267] dark:group-hover:text-[#b5dec0] transition-colors">
                            {planName}
                          </span>
                          {sub.plan?.japaneseName && (
                            <span className="text-[11px] text-[#5B8267] dark:text-[#a3c4ad] font-semibold">
                              ({sub.plan.japaneseName})
                            </span>
                          )}
                          {sub.plan?.code && (
                            <span className="inline-flex items-center px-1.5 py-0.2 rounded text-[9px] font-bold bg-[#5B8267]/10 text-[#5B8267] dark:bg-[#5B8267]/25 dark:text-[#b5dec0] uppercase">
                              {sub.plan.code}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-400 font-normal mt-0.5">
                          {renderBillingCycle(sub.plan?.billingCycle)}
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-4 px-4 whitespace-nowrap">
                        {renderStatusBadge(sub.status)}
                      </td>

                      {/* Period / Validity */}
                      <td className="py-4 px-4 whitespace-nowrap">
                        <div className="text-slate-700 dark:text-slate-300 font-medium">
                          {startDateStr} → {endDateStr}
                        </div>
                        <div className="mt-0.5">
                          {getRemainingDaysText(sub.endAt)}
                        </div>
                      </td>

                      {/* Payment info */}
                      <td className="py-4 px-4">
                        <div className="font-mono font-bold text-slate-800 dark:text-slate-200">
                          {paymentAmount}
                        </div>
                        {sub.payment?.id ? (
                          <Link
                            href={`/admin/payments?search=${encodeURIComponent(sub.payment.id)}`}
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 text-[10px] text-[#5B8267] hover:underline mt-0.5 font-medium"
                            title="Xem đơn thanh toán chi tiết"
                          >
                            <span>Đơn #{sub.payment.id.slice(0, 8)}...</span>
                            <ExternalLink className="w-2.5 h-2.5" />
                          </Link>
                        ) : (
                          <span className="text-[10px] text-slate-400">Mặc định</span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-5 text-right whitespace-nowrap">
                        {sub.user?.id ? (
                          <Link
                            href={`/admin/users/${sub.user.id}`}
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:text-[#5B8267] dark:hover:text-[#b5dec0] hover:border-[#5B8267]/40 dark:hover:border-[#7da78c]/55 text-xs font-semibold shadow-xs transition-colors"
                          >
                            <span>Hồ sơ</span>
                            <ExternalLink className="w-3 h-3" />
                          </Link>
                        ) : (
                          <span className="text-slate-400 text-xs">---</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* 4. Pagination Footer */}
        <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500">
          <div>
            Trang <span className="font-semibold text-slate-800 dark:text-slate-200">{pageNumber}</span> /{" "}
            <span className="font-semibold text-slate-800 dark:text-slate-200">{totalPages || 1}</span> (Tổng cộng{" "}
            <span className="font-semibold text-slate-800 dark:text-slate-200">{totalCount}</span> thuê bao)
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            <button
              type="button"
              disabled={!hasPreviousPage || pageNumber <= 1 || isLoading}
              onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed font-medium"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Trang trước</span>
            </button>
            <button
              type="button"
              disabled={!hasNextPage || pageNumber >= totalPages || isLoading}
              onClick={() => setPageNumber((p) => p + 1)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed font-medium"
            >
              <span>Trang sau</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Subscription Detail Modal (GET /api/subscriptions/{id}) */}
      <SubscriptionDetailModal
        isOpen={Boolean(selectedSubscription)}
        subscription={selectedSubscription}
        isFetchingDetail={isFetchingDetail}
        onClose={() => setSelectedSubscription(null)}
      />
    </div>
  );
}
