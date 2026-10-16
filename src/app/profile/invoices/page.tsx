"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Receipt,
  Calendar,
  CreditCard,
  CheckCircle2,
  Clock,
  XCircle,
  ExternalLink,
  RefreshCw,
  Copy,
  Check,
  ChevronDown,
  Trash2,
  Search,
  Sparkles,
  ShoppingBag,
  TrendingUp,
  AlertTriangle,
} from "lucide-react";
import { paymentApi } from "@/api";
import { PaymentDetailResponse, TransactionItem } from "@/types/payment";
import { formatVND } from "@/services/payment-data";
import { cn } from "@/lib/utils";

type FilterStatus = "all" | "completed" | "pending" | "cancelled";

export default function PaymentHistoryPage() {
  const [payments, setPayments] = useState<PaymentDetailResponse[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [filterStatus, setFilterStatus] = useState<FilterStatus>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [expandedPaymentId, setExpandedPaymentId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [cancellingPaymentId, setCancellingPaymentId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const fetchPayments = useCallback(async (isSilent = false) => {
    try {
      if (!isSilent) setIsLoading(true);
      else setIsRefreshing(true);

      const res = await paymentApi.getMyPayments();
      let list: PaymentDetailResponse[] = [];

      if (Array.isArray(res)) {
        list = res;
      } else if (res && Array.isArray(res.items)) {
        list = res.items;
      } else if (res && Array.isArray(res.data)) {
        list = res.data;
      } else if (res && Array.isArray(res.data?.items)) {
        list = res.data.items;
      }

      // Sắp xếp giảm dần theo thời gian tạo mới nhất
      list.sort((a, b) => {
        const timeA = new Date(a.createdAt || 0).getTime();
        const timeB = new Date(b.createdAt || 0).getTime();
        return timeB - timeA;
      });

      setPayments(list);
    } catch (err) {
      console.error("Lỗi khi tải lịch sử thanh toán:", err);
      showToast("Không thể tải danh sách thanh toán. Vui lòng thử lại!");
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchPayments();
  }, [fetchPayments]);

  const handleCopy = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(id);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleCancelPayment = async (paymentId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const confirmed = window.confirm("Bạn có chắc chắn muốn hủy phiên thanh toán này?");
    if (!confirmed) return;

    try {
      setCancellingPaymentId(paymentId);
      await paymentApi.cancelPayment({ paymentId });
      showToast("Đã hủy phiên thanh toán thành công.");
      await fetchPayments(true);
    } catch (err: any) {
      console.error("Lỗi khi hủy thanh toán:", err);
      const detail = err?.response?.data?.detail || err?.response?.data?.message;
      showToast(detail || "Không thể hủy phiên thanh toán lúc này.");
    } finally {
      setCancellingPaymentId(null);
    }
  };

  // Helper chuẩn hóa trạng thái
  const getStatusMeta = (status: string) => {
    const s = (status || "").toLowerCase();
    if (s.includes("complete") || s.includes("success") || s.includes("paid")) {
      return {
        label: "Thành công",
        category: "completed",
        badgeClass: "bg-emerald-50 dark:bg-emerald-950/60 text-[#5B8267] dark:text-emerald-300 border-emerald-200/60 dark:border-emerald-800",
        icon: CheckCircle2,
      };
    }
    if (s.includes("pending") || s.includes("inprocess") || s.includes("wait")) {
      return {
        label: "Chờ thanh toán",
        category: "pending",
        badgeClass: "bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border-amber-200/60 dark:border-amber-800",
        icon: Clock,
      };
    }
    if (s.includes("cancel")) {
      return {
        label: "Đã hủy",
        category: "cancelled",
        badgeClass: "bg-slate-100 dark:bg-neutral-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-neutral-700",
        icon: XCircle,
      };
    }
    if (s.includes("expire")) {
      return {
        label: "Hết hạn",
        category: "cancelled",
        badgeClass: "bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border-rose-200/60 dark:border-rose-900",
        icon: AlertTriangle,
      };
    }
    return {
      label: status || "Thất bại",
      category: "cancelled",
      badgeClass: "bg-slate-100 dark:bg-neutral-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-neutral-700",
      icon: XCircle,
    };
  };

  // Thống kê tổng quan
  const stats = useMemo(() => {
    let totalSpend = 0;
    let completedCount = 0;
    let pendingCount = 0;

    payments.forEach((p) => {
      const meta = getStatusMeta(p.status);
      if (meta.category === "completed") {
        totalSpend += p.amount || 0;
        completedCount++;
      } else if (meta.category === "pending") {
        pendingCount++;
      }
    });

    return {
      totalCount: payments.length,
      totalSpend,
      completedCount,
      pendingCount,
    };
  }, [payments]);

  // Bộ lọc dữ liệu
  const filteredPayments = useMemo(() => {
    return payments.filter((p) => {
      const meta = getStatusMeta(p.status);
      if (filterStatus !== "all" && meta.category !== filterStatus) {
        return false;
      }
      if (searchQuery.trim()) {
        const query = searchQuery.trim().toLowerCase();
        const idMatch = p.id?.toLowerCase().includes(query);
        const planMatch = p.plan?.name?.toLowerCase().includes(query) || p.plan?.code?.toLowerCase().includes(query);
        return idMatch || planMatch;
      }
      return true;
    });
  }, [payments, filterStatus, searchQuery]);

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#121614] text-[#2D3436] dark:text-neutral-100 font-sans pb-16">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#2D3436] text-white px-4 py-2.5 rounded-xl shadow-lg text-xs font-semibold flex items-center gap-2 animate-in fade-in slide-in-from-bottom-2 duration-200">
          <span>{toastMessage}</span>
        </div>
      )}

      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8 space-y-6">
        {/* Navigation Breadcrumb & Back Link */}
        <div className="flex items-center justify-between">
          <Link
            href="/profile?tab=subscription"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-[#5B8267] dark:hover:text-[#7da78c] transition-colors uppercase tracking-wider group"
          >
            <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" />
            <span>Quay lại Quản lý gói học</span>
          </Link>

          <button
            type="button"
            onClick={() => fetchPayments(true)}
            disabled={isLoading || isRefreshing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-neutral-700 hover:bg-white dark:hover:bg-neutral-800 text-xs font-medium text-slate-600 dark:text-slate-300 transition-colors cursor-pointer disabled:opacity-50"
            title="Làm mới dữ liệu"
          >
            <RefreshCw className={cn("w-3.5 h-3.5", isRefreshing && "animate-spin text-[#5B8267]")} />
            <span className="hidden sm:inline">Làm mới</span>
          </button>
        </div>

        {/* Page Title */}
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-black text-[#2D3436] dark:text-neutral-100 tracking-tight flex items-center gap-2.5">
            <Receipt className="w-7 h-7 text-[#5B8267]" />
            <span>Lịch Sử Giao Dịch &amp; Thanh Toán</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Theo dõi chi tiết các đơn hàng, giao dịch cổng VNPay và trạng thái kích hoạt gói học viên.
          </p>
        </div>

        {/* Quick Summary Statistics Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
          <div className="bg-white dark:bg-[#1E2421] p-4 sm:p-5 rounded-2xl border border-slate-200/90 dark:border-neutral-800 shadow-xs space-y-1">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span>Tổng số đơn</span>
              <ShoppingBag className="w-4 h-4 text-slate-400" />
            </div>
            <div className="text-xl sm:text-2xl font-black text-[#2D3436] dark:text-white">
              {stats.totalCount}
            </div>
            <div className="text-[11px] text-slate-400 font-medium">Toàn bộ thời gian</div>
          </div>

          <div className="bg-white dark:bg-[#1E2421] p-4 sm:p-5 rounded-2xl border border-slate-200/90 dark:border-neutral-800 shadow-xs space-y-1">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span>Đã hoàn tất</span>
              <CheckCircle2 className="w-4 h-4 text-[#5B8267]" />
            </div>
            <div className="text-xl sm:text-2xl font-black text-[#5B8267] dark:text-emerald-400">
              {stats.completedCount}
            </div>
            <div className="text-[11px] text-slate-400 font-medium">Giao dịch thành công</div>
          </div>

          <div className="bg-white dark:bg-[#1E2421] p-4 sm:p-5 rounded-2xl border border-slate-200/90 dark:border-neutral-800 shadow-xs space-y-1">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span>Chờ xử lý</span>
              <Clock className="w-4 h-4 text-amber-500" />
            </div>
            <div className="text-xl sm:text-2xl font-black text-amber-600 dark:text-amber-400">
              {stats.pendingCount}
            </div>
            <div className="text-[11px] text-slate-400 font-medium">Đơn chưa thanh toán</div>
          </div>

          <div className="bg-white dark:bg-[#1E2421] p-4 sm:p-5 rounded-2xl border border-slate-200/90 dark:border-neutral-800 shadow-xs space-y-1">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span>Tổng thanh toán</span>
              <TrendingUp className="w-4 h-4 text-[#2E90D9]" />
            </div>
            <div className="text-xl sm:text-2xl font-black text-[#2E90D9] dark:text-sky-400 truncate">
              {formatVND(stats.totalSpend)}
            </div>
            <div className="text-[11px] text-slate-400 font-medium">Chi tiêu tích lũy</div>
          </div>
        </div>

        {/* Filter Bar & Search */}
        <div className="bg-white dark:bg-[#1E2421] rounded-2xl border border-slate-200/90 dark:border-neutral-800 p-3 sm:p-4 shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {/* Status Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
            {[
              { id: "all", label: "Tất cả", count: stats.totalCount },
              { id: "completed", label: "Thành công", count: stats.completedCount },
              { id: "pending", label: "Chờ thanh toán", count: stats.pendingCount },
              { id: "cancelled", label: "Đã hủy / Lỗi", count: stats.totalCount - stats.completedCount - stats.pendingCount },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterStatus(tab.id as FilterStatus)}
                className={cn(
                  "px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer flex items-center gap-1.5",
                  filterStatus === tab.id
                    ? "bg-[#5B8267] text-white shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-neutral-800"
                )}
              >
                <span>{tab.label}</span>
                <span
                  className={cn(
                    "text-[10px] px-1.5 py-0.2 rounded-full",
                    filterStatus === tab.id
                      ? "bg-white/20 text-white"
                      : "bg-slate-200 dark:bg-neutral-800 text-slate-600 dark:text-slate-400"
                  )}
                >
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          {/* Search Input */}
          <div className="relative sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Tìm theo ID, gói học..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-800/60 focus:outline-none focus:ring-1 focus:ring-[#5B8267]"
            />
          </div>
        </div>

        {/* Payment History List */}
        {isLoading ? (
          /* Loading Skeletons */
          <div className="space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="bg-white dark:bg-[#1E2421] rounded-2xl border border-slate-200/90 dark:border-neutral-800 p-5 shadow-xs animate-pulse flex items-center justify-between"
              >
                <div className="space-y-2">
                  <div className="h-4 w-32 bg-slate-200 dark:bg-neutral-800 rounded" />
                  <div className="h-3 w-48 bg-slate-100 dark:bg-neutral-800/60 rounded" />
                </div>
                <div className="h-6 w-24 bg-slate-200 dark:bg-neutral-800 rounded-lg" />
              </div>
            ))}
          </div>
        ) : filteredPayments.length > 0 ? (
          <div className="space-y-3">
            {filteredPayments.map((p) => {
              const meta = getStatusMeta(p.status);
              const StatusIcon = meta.icon;
              const isExpanded = expandedPaymentId === p.id;
              const formattedDate = p.createdAt
                ? new Date(p.createdAt).toLocaleString("vi-VN", {
                    hour: "2-digit",
                    minute: "2-digit",
                    day: "2-digit",
                    month: "2-digit",
                    year: "numeric",
                  })
                : "Không rõ thời gian";

              const transactions = p.transactions || [];
              const latestTx = transactions[transactions.length - 1];

              return (
                <div
                  key={p.id}
                  className="bg-white dark:bg-[#1E2421] rounded-2xl border border-slate-200/90 dark:border-neutral-800 shadow-xs transition-all overflow-hidden"
                >
                  {/* Card Header Item */}
                  <div
                    onClick={() => setExpandedPaymentId(isExpanded ? null : p.id)}
                    className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer hover:bg-slate-50/60 dark:hover:bg-neutral-800/40 transition-colors"
                  >
                    <div className="flex items-start sm:items-center gap-3.5">
                      {/* Icon Bag */}
                      <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-neutral-800 flex items-center justify-center text-[#5B8267] shrink-0 font-bold font-japanese border border-slate-200/60 dark:border-neutral-700">
                        楽
                      </div>

                      {/* Main Info */}
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-bold text-sm text-[#2D3436] dark:text-neutral-100">
                            {p.plan?.name || "Gói học viên Rakushu"}
                          </h3>
                          <span
                            className={cn(
                              "text-[10px] font-semibold px-2 py-0.5 rounded-full border inline-flex items-center gap-1",
                              meta.badgeClass
                            )}
                          >
                            <StatusIcon className="w-3 h-3" />
                            <span>{meta.label}</span>
                          </span>
                        </div>

                        <div className="flex items-center gap-3 text-xs text-slate-400 mt-1 flex-wrap font-mono">
                          <span className="flex items-center gap-1 font-sans">
                            <Calendar className="w-3.5 h-3.5" />
                            {formattedDate}
                          </span>
                          <span>·</span>
                          <span className="flex items-center gap-1">
                            <span>ID: {p.id.slice(0, 8)}...</span>
                            <button
                              type="button"
                              onClick={(e) => handleCopy(p.id, e)}
                              className="p-0.5 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
                              title="Sao chép toàn bộ ID"
                            >
                              {copiedId === p.id ? (
                                <Check className="w-3 h-3 text-emerald-500" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                            </button>
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Right column: Price & Actions */}
                    <div className="flex items-center justify-between sm:justify-end gap-3.5 sm:text-right pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-neutral-800/60">
                      <div>
                        <div className="text-base sm:text-lg font-black text-[#2D3436] dark:text-neutral-100 tracking-tight">
                          {formatVND(p.amount || 0)}
                        </div>
                        <div className="text-[11px] text-slate-400 flex items-center gap-1 sm:justify-end">
                          <CreditCard className="w-3 h-3" />
                          <span>{latestTx?.provider || "VNPay Sandbox"}</span>
                        </div>
                      </div>

                      <ChevronDown
                        className={cn(
                          "w-4 h-4 text-slate-400 transition-transform duration-200",
                          isExpanded && "rotate-180"
                        )}
                      />
                    </div>
                  </div>

                  {/* Expanded Details Drawer */}
                  {isExpanded && (
                    <div className="px-5 pb-5 pt-3 border-t border-slate-100 dark:border-neutral-800 bg-slate-50/50 dark:bg-neutral-900/40 text-xs space-y-4 animate-in fade-in duration-200">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Cột 1: Thông tin thanh toán */}
                        <div className="space-y-2">
                          <span className="font-bold text-slate-500 uppercase tracking-wider text-[10px]">
                            Chi tiết phiên thanh toán
                          </span>
                          <div className="bg-white dark:bg-neutral-800 p-3.5 rounded-xl border border-slate-200/80 dark:border-neutral-700 space-y-2">
                            <div className="flex justify-between">
                              <span className="text-slate-400">Payment ID đầy đủ:</span>
                              <span className="font-mono font-bold select-all text-[11px] truncate max-w-[200px]">
                                {p.id}
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-400">Gói học:</span>
                              <span className="font-semibold text-slate-700 dark:text-slate-200">
                                {p.plan?.name} ({p.plan?.code || "PLAN"})
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-400">Số tiền:</span>
                              <span className="font-black text-[#5B8267] dark:text-[#7da78c]">
                                {formatVND(p.amount || 0)}
                              </span>
                            </div>
                            {p.expiredAt && (
                              <div className="flex justify-between">
                                <span className="text-slate-400">Thời hạn phiên:</span>
                                <span>{new Date(p.expiredAt).toLocaleString("vi-VN")}</span>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Cột 2: Giao dịch VNPay liên quan */}
                        <div className="space-y-2">
                          <span className="font-bold text-slate-500 uppercase tracking-wider text-[10px]">
                            Lịch sử cổng VNPay ({transactions.length} giao dịch)
                          </span>
                          <div className="bg-white dark:bg-neutral-800 p-3.5 rounded-xl border border-slate-200/80 dark:border-neutral-700 space-y-2">
                            {transactions.length > 0 ? (
                              transactions.map((tx, idx) => (
                                <div
                                  key={tx.id || idx}
                                  className="pb-2 border-b border-slate-100 dark:border-neutral-700/60 last:border-none last:pb-0 space-y-1"
                                >
                                  <div className="flex items-center justify-between font-mono text-[11px]">
                                    <span className="font-bold">Mã GD: {tx.transactionNo || tx.txnRef || tx.id.slice(0, 8)}</span>
                                    <span className="font-semibold text-slate-500 uppercase">{tx.status}</span>
                                  </div>
                                  <div className="text-[10px] text-slate-400 flex justify-between">
                                    <span>{tx.createdAt ? new Date(tx.createdAt).toLocaleTimeString("vi-VN") : ""}</span>
                                    <span>{tx.provider || "VNPAY"}</span>
                                  </div>
                                </div>
                              ))
                            ) : (
                              <p className="text-slate-400 text-[11px]">Chưa phát sinh giao dịch qua cổng thanh toán.</p>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Action Buttons for Pending or Retry */}
                      <div className="pt-2 flex flex-wrap items-center justify-end gap-2.5">
                        {meta.category === "pending" && (
                          <>
                            <button
                              type="button"
                              onClick={(e) => handleCancelPayment(p.id, e)}
                              disabled={cancellingPaymentId === p.id}
                              className="px-3.5 py-2 rounded-xl border border-rose-200 dark:border-rose-900/60 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 dark:text-rose-400 font-bold text-xs transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>{cancellingPaymentId === p.id ? "Đang hủy..." : "Hủy đơn này"}</span>
                            </button>

                            <Link
                              href={`/payment?plan=${p.plan?.code || p.plan?.id || ""}`}
                              className="px-4 py-2 rounded-xl bg-[#5B8267] hover:bg-[#486b53] text-white font-bold text-xs transition-all shadow-xs flex items-center gap-1.5"
                            >
                              <span>Tiếp tục thanh toán</span>
                              <ExternalLink className="w-3.5 h-3.5" />
                            </Link>
                          </>
                        )}

                        {meta.category !== "pending" && (
                          <Link
                            href="/subscription"
                            className="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-neutral-700 text-slate-600 dark:text-slate-300 hover:border-slate-300 font-semibold text-xs transition-colors flex items-center gap-1"
                          >
                            <span>Đăng ký gói khác</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </Link>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          /* Empty State */
          <div className="bg-white dark:bg-[#1E2421] rounded-2xl border border-slate-200/90 dark:border-neutral-800 p-12 text-center space-y-4 shadow-xs">
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-[#5B8267] mx-auto flex items-center justify-center border border-emerald-200/60 dark:border-emerald-800">
              <Receipt className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base sm:text-lg font-bold text-[#2D3436] dark:text-white">
                Chưa tìm thấy giao dịch nào
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                {searchQuery || filterStatus !== "all"
                  ? "Không có đơn thanh toán nào phù hợp với bộ lọc hiện tại của bạn."
                  : "Bạn chưa thực hiện giao dịch thanh toán nào trên hệ thống Rakushu."}
              </p>
            </div>
            <div className="pt-2">
              <Link
                href="/subscription"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#5B8267] hover:bg-[#486b53] text-white font-bold text-xs shadow-md transition-all cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Khám phá các gói học ngay</span>
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
