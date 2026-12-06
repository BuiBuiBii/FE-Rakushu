"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { createPortal } from "react-dom";
import {
  Receipt,
  Search,
  ArrowUpDown,
  CheckCircle2,
  Clock,
  RotateCcw,
  XCircle,
  AlertCircle,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  ExternalLink,
  Copy,
  Check,
  CreditCard,
  User,
  Package,
  Calendar,
  X,
  Download,
  Filter,
  TrendingUp,
} from "lucide-react";
import {
  AdminPaymentItem,
  AdminPaymentsResponse,
  TransactionItem,
} from "@/types/payment";
import { paymentApi } from "@/api/payment.api";
import { AdminBreadcrumb } from "@/components/admin/admin-breadcrumb";
import {
  PaymentsReconcileFilter,
  PaymentsFilterState,
  DEFAULT_PAYMENTS_FILTER,
  hasActiveReconcileFilter,
  formatPaymentsFilterSummary,
} from "@/components/admin/payments/payments-reconcile-filter";
import { showTopToast } from "@/lib/toast-helper";

export default function AdminPaymentsPage() {
  const [mounted, setMounted] = useState<boolean>(false);
  const [payments, setPayments] = useState<AdminPaymentItem[]>([]);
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
  const [sortBy, setSortBy] = useState<"date_desc" | "date_asc" | "amount_desc">("date_desc");
  const [isSortOpen, setIsSortOpen] = useState<boolean>(false);
  const [reconcileFilter, setReconcileFilter] = useState<PaymentsFilterState>(
    DEFAULT_PAYMENTS_FILTER
  );
  const [allReconcilePayments, setAllReconcilePayments] = useState<AdminPaymentItem[]>([]);

  const isReconcileMode = useMemo(
    () => hasActiveReconcileFilter(reconcileFilter),
    [reconcileFilter]
  );
  const reconcileSummary = useMemo(
    () => formatPaymentsFilterSummary(reconcileFilter),
    [reconcileFilter]
  );

  // Detail Modal State
  const [selectedPayment, setSelectedPayment] = useState<AdminPaymentItem | null>(null);
  const [isFetchingDetail, setIsFetchingDetail] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Lock body scroll when modal is open
  useEffect(() => {
    if (selectedPayment) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [selectedPayment]);

  // Fetch single payment fresh details via GET /api/payments/{id}
  const handleOpenDetail = async (payment: AdminPaymentItem) => {
    setSelectedPayment(payment);
    setIsFetchingDetail(true);
    try {
      const detail = await paymentApi.getPaymentById(payment.id);
      if (detail && detail.id) {
        setSelectedPayment(detail);
      }
    } catch (err) {
      console.warn("Could not fetch detail from GET /api/payments/{id}:", err);
    } finally {
      setIsFetchingDetail(false);
    }
  };

  const renderBillingCycle = (cycle?: string) => {
    const c = (cycle || "").toLowerCase();
    if (c === "weekly") return "Hàng tuần";
    if (c === "monthly") return "Hàng tháng";
    if (c === "yearly") return "Hàng năm";
    return cycle || "Theo chu kỳ";
  };

  // Fetch payments from backend
  const fetchPayments = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    // Hệ thống hiện tại không có danh sách pending cho thanh toán -> trả về danh sách rỗng (null / empty)
    if (statusFilter === "pending") {
      setPayments([]);
      setAllReconcilePayments([]);
      setPageNumber(1);
      setTotalPages(1);
      setTotalCount(0);
      setHasPreviousPage(false);
      setHasNextPage(false);
      setIsLoading(false);
      return;
    }

    try {
      if (isReconcileMode) {
        // Khi bật bộ lọc đối soát: tải toàn bộ các trang (pageSize=100) để lọc chính xác và cộng tổng doanh thu
        const collected: AdminPaymentItem[] = [];
        let currentPage = 1;
        let maxPages = 1;
        const SAFETY_PAGE_CAP = 20;

        do {
          const res = await paymentApi.getAllPayments({
            pageNumber: currentPage,
            pageSize: 100,
            status: statusFilter !== "all" ? statusFilter : undefined,
            search: searchQuery.trim() || undefined,
          });
          const batch = res?.items || [];
          collected.push(...batch);
          maxPages = Math.min(res?.totalPages || 1, SAFETY_PAGE_CAP);
          if (!res?.hasNextPage || batch.length === 0) break;
          currentPage += 1;
        } while (currentPage <= maxPages);

        setAllReconcilePayments(collected);
      } else {
        const res = await paymentApi.getAllPayments({
          pageNumber,
          pageSize,
          status: statusFilter !== "all" ? statusFilter : undefined,
          search: searchQuery.trim() || undefined,
        });

        const items = res?.items || [];
        setPayments(items);
        setPageNumber(res?.pageNumber || 1);
        setTotalPages(res?.totalPages || 1);
        setTotalCount(res?.totalCount || items.length);
        setHasPreviousPage(Boolean(res?.hasPreviousPage));
        setHasNextPage(Boolean(res?.hasNextPage));
      }
    } catch (err: any) {
      if (err?.response?.status === 400 || err?.response?.status === 404) {
        setPayments([]);
        setAllReconcilePayments([]);
        setPageNumber(1);
        setTotalPages(1);
        setTotalCount(0);
        setHasPreviousPage(false);
        setHasNextPage(false);
      } else {
        console.error("Failed to load admin payments:", err);
        setError("Không thể kết nối đến máy chủ để tải lịch sử thanh toán. Vui lòng thử lại.");
      }
    } finally {
      setIsLoading(false);
    }
  }, [pageNumber, pageSize, statusFilter, searchQuery, isReconcileMode]);

  useEffect(() => {
    fetchPayments();
  }, [fetchPayments]);

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const renderStatusBadge = (status?: string) => {
    const s = (status || "").toLowerCase();
    if (s === "completed" || s === "success" || s === "paid" || s === "successful") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#5B8267]/12 text-[#3d654a] dark:bg-[#5B8267]/25 dark:text-[#b5dec0] border border-[#5B8267]/25 dark:border-[#7da78c]/45">
          <CheckCircle2 className="w-3.5 h-3.5" />
          Thành công
        </span>
      );
    }
    if (s === "pending" || s === "processing") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400 border border-amber-200/60 dark:border-amber-800/40">
          <Clock className="w-3.5 h-3.5" />
          Đang xử lý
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
        <AlertCircle className="w-3.5 h-3.5" />
        {status || "Chưa xác định"}
      </span>
    );
  };

  // Available plans for filter dropdown
  const availablePlans = useMemo(() => {
    const source = isReconcileMode ? allReconcilePayments : payments;
    const map = new Map<string, string>();
    source.forEach((p) => {
      const code = p.plan?.code || p.plan?.name;
      if (code && !map.has(code)) {
        map.set(code, p.plan?.name ? `${p.plan.name}${p.plan?.code ? ` (${p.plan.code})` : ""}` : code);
      }
    });
    return Array.from(map.entries()).map(([value, label]) => ({ value, label }));
  }, [isReconcileMode, allReconcilePayments, payments]);

  // Filter & Sort (reconcile mode filters across all fetched orders)
  const reconciledFilteredPayments = useMemo(() => {
    const source = isReconcileMode ? allReconcilePayments : payments;

    const minAmt = reconcileFilter.minAmount.trim() !== "" ? Number(reconcileFilter.minAmount) : null;
    const maxAmt = reconcileFilter.maxAmount.trim() !== "" ? Number(reconcileFilter.maxAmount) : null;
    const fromTime =
      reconcileFilter.timeMode === "range" && reconcileFilter.fromDate
        ? new Date(`${reconcileFilter.fromDate}T00:00:00`).getTime()
        : null;
    const toTime =
      reconcileFilter.timeMode === "range" && reconcileFilter.toDate
        ? new Date(`${reconcileFilter.toDate}T23:59:59.999`).getTime()
        : null;

    const filtered = isReconcileMode
      ? source.filter((p) => {
          const created = p.createdAt ? new Date(p.createdAt) : null;
          const createdTime = created && !Number.isNaN(created.getTime()) ? created.getTime() : null;

          if (reconcileFilter.timeMode === "period") {
            if (reconcileFilter.selectedYear !== null) {
              if (!created || created.getFullYear() !== reconcileFilter.selectedYear) {
                return false;
              }
            }
            if (reconcileFilter.selectedMonths.length > 0) {
              if (!created || !reconcileFilter.selectedMonths.includes(created.getMonth() + 1)) {
                return false;
              }
            }
          } else {
            if (fromTime !== null && (createdTime === null || createdTime < fromTime)) {
              return false;
            }
            if (toTime !== null && (createdTime === null || createdTime > toTime)) {
              return false;
            }
          }

          if (reconcileFilter.planCode !== "all") {
            const code = p.plan?.code || p.plan?.name || "";
            if (code !== reconcileFilter.planCode) return false;
          }

          if (reconcileFilter.billingCycle !== "all") {
            const cycle = (p.plan?.billingCycle || "").toLowerCase();
            if (cycle !== reconcileFilter.billingCycle) return false;
          }

          if (minAmt !== null && !Number.isNaN(minAmt) && (p.amount || 0) < minAmt) {
            return false;
          }
          if (maxAmt !== null && !Number.isNaN(maxAmt) && (p.amount || 0) > maxAmt) {
            return false;
          }

          return true;
        })
      : source;

    return [...filtered].sort((a, b) => {
      if (sortBy === "amount_desc") {
        return b.amount - a.amount;
      }
      const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      if (sortBy === "date_asc") {
        return timeA - timeB;
      }
      return timeB - timeA;
    });
  }, [isReconcileMode, allReconcilePayments, payments, reconcileFilter, sortBy]);

  const displayTotalCount = isReconcileMode ? reconciledFilteredPayments.length : totalCount;
  const displayTotalPages = isReconcileMode
    ? Math.max(1, Math.ceil(reconciledFilteredPayments.length / pageSize))
    : totalPages || 1;
  const safePageNumber = Math.min(pageNumber, displayTotalPages);
  const displayHasPrev = isReconcileMode ? safePageNumber > 1 : hasPreviousPage;
  const displayHasNext = isReconcileMode ? safePageNumber < displayTotalPages : hasNextPage;

  const sortedPayments = useMemo(() => {
    if (!isReconcileMode) return reconciledFilteredPayments;
    const start = (safePageNumber - 1) * pageSize;
    return reconciledFilteredPayments.slice(start, start + pageSize);
  }, [isReconcileMode, reconciledFilteredPayments, safePageNumber, pageSize]);

  // Calculate KPIs (across all matched orders in reconcile mode, or current page in default mode)
  const kpiSource = isReconcileMode ? reconciledFilteredPayments : payments;

  const totalRevenue = kpiSource
    .filter((i) => {
      const s = (i.status || "").toLowerCase();
      return s === "completed" || s === "success" || s === "paid";
    })
    .reduce((sum, i) => sum + (i.amount || 0), 0);

  const completedCount = kpiSource.filter((i) => {
    const s = (i.status || "").toLowerCase();
    return s === "completed" || s === "success" || s === "paid";
  }).length;

  const pendingCount = kpiSource.filter((i) => {
    const s = (i.status || "").toLowerCase();
    return s === "pending" || s === "processing";
  }).length;

  // Export CSV
  const handleExportCsv = () => {
    const exportList = isReconcileMode ? reconciledFilteredPayments : payments;
    if (exportList.length === 0) {
      showTopToast("Không có dữ liệu đơn hàng để xuất CSV.", "warning");
      return;
    }

    const headers = [
      "Mã đơn",
      "Gói học",
      "Học viên",
      "Email",
      "Số tiền",
      "Tiền tệ",
      "Trạng thái",
      "Thời gian tạo",
    ];
    const rows = exportList.map((p) => [
      `"${p.id}"`,
      `"${p.plan?.name || p.plan?.code || ""}"`,
      `"${p.user?.fullName || ""}"`,
      `"${p.user?.email || ""}"`,
      `"${p.amount || 0}"`,
      `"${p.currency || "VND"}"`,
      `"${p.status || ""}"`,
      `"${p.createdAt || ""}"`,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8,\uFEFF" +
      [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `lich_su_thanh_toan_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 pb-12 animate-fadeIn max-w-[1400px] mx-auto">
      {/* 1. Breadcrumb & Actions */}
      <AdminBreadcrumb
        items={[{ label: "Lịch sử thanh toán" }]}
        rightSlot={
          <>
            <PaymentsReconcileFilter
              value={reconcileFilter}
              onChange={(next) => {
                setReconcileFilter(next);
                setPageNumber(1);
              }}
              availablePlans={availablePlans}
            />

            <button
              type="button"
              onClick={fetchPayments}
              disabled={isLoading}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 shadow-sm hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin text-[#5B8267]" : ""}`} />
              <span>Làm mới</span>
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 shadow-sm hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-slate-500" />
              <span>Xuất CSV</span>
            </button>
          </>
        }
      />

      {/* 2. Top Metric KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Total Revenue */}
        <div className="rounded-3xl bg-gradient-to-br from-[#5B8267] via-[#4d7258] to-[#3a5843] p-5 text-white shadow-lg shadow-[#5B8267]/20 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-white/80">
              {isReconcileMode ? "Tổng doanh thu đối soát" : "Doanh thu trang này"}
            </span>
            <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center">
              <TrendingUp className="w-4 h-4 text-white" />
            </div>
          </div>
          <div className="my-3">
            <div className="text-2xl font-black tracking-tight">
              {new Intl.NumberFormat("vi-VN", {
                style: "currency",
                currency: "VND",
              }).format(totalRevenue)}
            </div>
          </div>
          <div className="text-[11px] text-white/80 truncate" title={isReconcileMode ? `Kỳ đối soát: ${reconcileSummary}` : undefined}>
            {isReconcileMode
              ? `Kỳ đối soát: ${reconcileSummary}`
              : "Từ các đơn đã thanh toán thành công"}
          </div>
        </div>

        {/* KPI 2: Total Orders */}
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-5 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              {isReconcileMode ? "Đơn khớp bộ lọc" : "Tổng số đơn hàng"}
            </span>
            <div className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center">
              <Receipt className="w-4 h-4" />
            </div>
          </div>
          <div className="my-3">
            <div className="text-2xl font-black text-slate-900 dark:text-white">
              {displayTotalCount.toLocaleString("vi-VN")}
            </div>
          </div>
          <div className="text-[11px] text-slate-400">
            {isReconcileMode
              ? "Tổng giao dịch trong kỳ đã chọn"
              : "Toàn bộ phiên thanh toán hệ thống"}
          </div>
        </div>

        {/* KPI 3: Completed Orders */}
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-5 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Đơn thành công</span>
            <div className="w-9 h-9 rounded-full bg-[#5B8267]/12 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#b5dec0] border border-transparent dark:border-[#7da78c]/45 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="my-3">
            <div className="text-2xl font-black text-[#5B8267] dark:text-[#b5dec0]">
              {completedCount}
            </div>
          </div>
          <div className="text-[11px] text-slate-400">
            Gói học đã được kích hoạt
          </div>
        </div>

        {/* KPI 4: Pending / Failed */}
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-5 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Đang chờ xử lý</span>
            <div className="w-9 h-9 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="my-3">
            <div className="text-2xl font-black text-amber-600 dark:text-amber-400">
              {pendingCount}
            </div>
          </div>
          <div className="text-[11px] text-slate-400">
            Chờ học viên hoàn tất tại VNPay
          </div>
        </div>
      </div>

      {/* 3. Main Data Card: Filter Bar + Table */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm">
        {/* Controls Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
          {/* Status Tabs */}
          <div className="flex items-center bg-slate-100 dark:bg-slate-800/80 p-1 rounded-2xl text-xs font-medium overflow-x-auto no-scrollbar">
            {[
              { id: "all", label: "Tất cả đơn" },
              { id: "completed", label: "Thành công" },
              { id: "pending", label: "Đang chờ" },
              { id: "cancelled", label: "Đã hủy" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setStatusFilter(tab.id);
                  setPageNumber(1);
                }}
                className={`px-3.5 py-1.5 rounded-xl whitespace-nowrap transition-all ${statusFilter === tab.id
                  ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm font-semibold"
                  : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                  }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            {/* Search Box */}
            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPageNumber(1);
                }}
                placeholder="Tìm mã đơn, gói, học viên..."
                className="w-full pl-9 pr-4 py-2 text-xs rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/20 focus:border-[#5B8267] transition-all"
              />
            </div>

            {/* Sort Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsSortOpen(!isSortOpen)}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
                <span>
                  {sortBy === "date_desc"
                    ? "Mới nhất"
                    : sortBy === "amount_desc"
                      ? "Giá trị cao"
                      : "Cũ nhất"}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-slate-400 transition-transform ${isSortOpen ? "rotate-180" : ""
                    }`}
                />
              </button>

              {isSortOpen && (
                <div className="absolute right-0 mt-1.5 w-40 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl py-1.5 z-20">
                  <button
                    type="button"
                    onClick={() => {
                      setSortBy("date_desc");
                      setIsSortOpen(false);
                    }}
                    className={`w-full text-left px-3.5 py-2 text-xs transition-colors ${sortBy === "date_desc"
                      ? "font-semibold text-[#5B8267] bg-[#5B8267]/10"
                      : "text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                      }`}
                  >
                    Mới nhất
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSortBy("amount_desc");
                      setIsSortOpen(false);
                    }}
                    className={`w-full text-left px-3.5 py-2 text-xs transition-colors ${sortBy === "amount_desc"
                      ? "font-semibold text-[#5B8267] bg-[#5B8267]/10"
                      : "text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                      }`}
                  >
                    Giá trị cao nhất
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSortBy("date_asc");
                      setIsSortOpen(false);
                    }}
                    className={`w-full text-left px-3.5 py-2 text-xs transition-colors ${sortBy === "date_asc"
                      ? "font-semibold text-[#5B8267] bg-[#5B8267]/10"
                      : "text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                      }`}
                  >
                    Cũ nhất
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mb-4 p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/40 text-amber-800 dark:text-amber-300 text-xs flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={fetchPayments}
              className="font-semibold underline hover:text-amber-900 ml-2"
            >
              Thử lại
            </button>
          </div>
        )}

        {/* Payments Table */}
        <div className="overflow-x-auto -mx-5 sm:-mx-6">
          <table className="w-full text-left border-collapse min-w-[820px]">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800 text-[11px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-6">Gói học</th>
                <th className="py-3 px-4">Mã thanh toán</th>
                <th className="py-3 px-4">Thời gian</th>
                <th className="py-3 px-4">Học viên</th>
                <th className="py-3 px-4">Chu kỳ</th>
                <th className="py-3 px-4">Trạng thái</th>
                <th className="py-3 px-4">Cổng</th>
                <th className="py-3 px-6 text-right">Tổng tiền</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-xs">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center text-slate-400">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <RefreshCw className="w-6 h-6 animate-spin text-[#5B8267]" />
                      <span className="font-medium text-xs">Đang tải lịch sử thanh toán...</span>
                    </div>
                  </td>
                </tr>
              ) : sortedPayments.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center text-slate-400">
                    <Receipt className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600 mb-2" />
                    Không tìm thấy dữ liệu đơn hàng nào phù hợp.
                  </td>
                </tr>
              ) : (
                sortedPayments.map((payment) => {
                  const planName = payment.plan?.name || payment.plan?.code || "Gói học";
                  const customerName = payment.user?.fullName || "Chưa cập nhật";
                  const customerEmail = payment.user?.email || "Không có email";
                  const dateStr = payment.createdAt
                    ? new Date(payment.createdAt).toLocaleDateString("vi-VN", {
                      day: "2-digit",
                      month: "2-digit",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })
                    : "---";
                  const formattedAmount = new Intl.NumberFormat("vi-VN", {
                    style: "currency",
                    currency: payment.currency || "VND",
                  }).format(payment.amount);

                  const activeTxn = payment.transactions?.[0];

                  return (
                    <tr
                      key={payment.id}
                      onClick={() => handleOpenDetail(payment)}
                      className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer group select-none"
                      title="Nhấp để xem chi tiết đơn thanh toán"
                    >
                      {/* Plan */}
                      <td className="py-4 px-6 font-semibold text-slate-900 dark:text-white">
                        <div className="flex items-center gap-2">
                          <span className="group-hover:text-[#5B8267] dark:group-hover:text-[#b5dec0] transition-colors">
                            {planName}
                          </span>
                          {payment.plan?.code && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#5B8267]/10 text-[#5B8267] dark:bg-[#5B8267]/25 dark:text-[#b5dec0] dark:border dark:border-[#7da78c]/45 uppercase">
                              {payment.plan.code}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Payment ID */}
                      <td className="py-4 px-4 font-mono text-slate-500 dark:text-slate-400 text-[11px]">
                        <div className="flex items-center gap-1.5">
                          <span title={payment.id}>{payment.id.slice(0, 8)}...</span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              copyToClipboard(payment.id, payment.id);
                            }}
                            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5 rounded"
                            title="Sao chép ID"
                          >
                            {copiedId === payment.id ? (
                              <Check className="w-3 h-3 text-[#5B8267]" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                        </div>
                      </td>

                      {/* Date */}
                      <td className="py-4 px-4 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {dateStr}
                      </td>

                      {/* Learner */}
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-full bg-[#e2ede5] text-[#395342] dark:bg-[#27372e] dark:text-[#c7dccd] ring-1 ring-[#a3c4ad] dark:ring-[#7da78c]/65 flex items-center justify-center font-bold text-[10px]">
                            {customerName.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div className="font-medium text-slate-800 dark:text-slate-200 max-w-[140px] truncate">
                              {customerName}
                            </div>
                            <div className="text-[11px] text-slate-400 max-w-[140px] truncate">
                              {customerEmail}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Billing Cycle */}
                      <td className="py-4 px-4 text-slate-600 dark:text-slate-300">
                        {renderBillingCycle(payment.plan?.billingCycle)}
                      </td>

                      {/* Status */}
                      <td className="py-4 px-4 whitespace-nowrap">
                        {renderStatusBadge(payment.status)}
                      </td>

                      {/* Gateway */}
                      <td className="py-4 px-4 text-slate-600 dark:text-slate-300 font-mono text-[11px]">
                        {activeTxn?.provider || "VNPAY"}
                      </td>

                      {/* Amount */}
                      <td className="py-4 px-6 text-right font-bold text-slate-900 dark:text-white whitespace-nowrap">
                        {formattedAmount}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500">
          <div>
            Trang <span className="font-semibold text-slate-800 dark:text-slate-200">{safePageNumber}</span> /{" "}
            <span className="font-semibold text-slate-800 dark:text-slate-200">{displayTotalPages}</span> (Tổng cộng{" "}
            <span className="font-semibold text-slate-800 dark:text-slate-200">{displayTotalCount}</span> giao dịch)
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            <button
              type="button"
              disabled={!displayHasPrev || safePageNumber <= 1 || isLoading}
              onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed font-medium"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Trang trước</span>
            </button>
            <button
              type="button"
              disabled={!displayHasNext || safePageNumber >= displayTotalPages || isLoading}
              onClick={() => setPageNumber((p) => p + 1)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed font-medium"
            >
              <span>Trang sau</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* 4. Payment & Transaction Details Modal */}
      {mounted &&
        selectedPayment &&
        createPortal(
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) setSelectedPayment(null);
            }}
            className="fixed inset-0 z-[9999] w-screen h-screen bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-fadeIn"
          >
            <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-6 sm:p-7">
              {/* Header */}
              <div className="flex items-start justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-[#5B8267]/15 text-[#5B8267] flex items-center justify-center">
                    <CreditCard className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                        Chi tiết đơn thanh toán
                      </h3>
                      {isFetchingDetail && (
                        <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#5B8267]" />
                      )}
                    </div>
                    <p className="text-xs text-slate-400">
                      ID: {selectedPayment.id}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedPayment(null)}
                  className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Body */}
              <div className="py-5 space-y-5 text-xs">
                {/* Status and Amount Banner */}
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="text-[11px] text-slate-400 font-medium">Trạng thái thanh toán</div>
                    <div className="mt-1">{renderStatusBadge(selectedPayment.status)}</div>
                  </div>
                  <div className="sm:text-right">
                    <div className="text-[11px] text-slate-400 font-medium">Tổng số tiền</div>
                    <div className="text-xl font-bold text-slate-900 dark:text-white mt-0.5">
                      {new Intl.NumberFormat("vi-VN", {
                        style: "currency",
                        currency: selectedPayment.currency || "VND",
                      }).format(selectedPayment.amount)}
                    </div>
                  </div>
                </div>

                {/* Learner & Plan Details */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* User Info */}
                  <div className="p-4 rounded-2xl border border-slate-100 dark:border-slate-800 space-y-2">
                    <div className="flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-200 text-xs">
                      <User className="w-4 h-4 text-[#5B8267]" />
                      <span>Thông tin học viên</span>
                    </div>
                    <div className="text-slate-600 dark:text-slate-400 space-y-1 pt-1">
                      <div>
                        <span className="text-slate-400">Họ và tên:</span>{" "}
                        <strong className="text-slate-800 dark:text-slate-200">
                          {selectedPayment.user?.fullName || "Chưa cập nhật"}
                        </strong>
                      </div>
                      <div>
                        <span className="text-slate-400">Email:</span>{" "}
                        <span className="font-mono">{selectedPayment.user?.email || "Không có"}</span>
                      </div>
                      <div>
                        <span className="text-slate-400">User ID:</span>{" "}
                        <span className="font-mono text-[10px]">{selectedPayment.user?.id}</span>
                      </div>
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
                          {selectedPayment.plan?.name || selectedPayment.plan?.code || "N/A"}
                        </strong>
                        {selectedPayment.plan?.japaneseName && (
                          <span className="ml-1.5 text-xs text-[#5B8267] font-semibold">
                            ({selectedPayment.plan.japaneseName})
                          </span>
                        )}
                      </div>
                      <div>
                        <span className="text-slate-400">Mã gói:</span>{" "}
                        <span className="font-mono uppercase font-bold text-[#5B8267]">
                          {selectedPayment.plan?.code}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400">Chu kỳ:</span>{" "}
                        <span>{renderBillingCycle(selectedPayment.plan?.billingCycle)}</span>
                      </div>
                      {selectedPayment.plan?.description && (
                        <div className="pt-1 text-[11px] text-slate-500 italic line-clamp-2">
                          "{selectedPayment.plan.description}"
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Transactions List */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-[#5B8267]" />
                      <span>Lịch sử các phiên giao dịch VNPay ({selectedPayment.transactions?.length || 0})</span>
                    </h4>
                  </div>

                  {(!selectedPayment.transactions || selectedPayment.transactions.length === 0) ? (
                    <div className="p-4 rounded-2xl border border-slate-100 dark:border-slate-800 text-center text-slate-400">
                      Chưa có giao dịch chi tiết nào được ghi nhận cho đơn này.
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {selectedPayment.transactions.map((txn: TransactionItem, idx: number) => (
                        <div
                          key={txn.id || idx}
                          className="p-3.5 rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 space-y-2"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-slate-800 dark:text-slate-200 font-mono">
                              {txn.provider} • TxnRef: {txn.txnRef || "N/A"}
                            </span>
                            {renderStatusBadge(txn.status)}
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-slate-500">
                            <div>
                              <span>Mã GD VNPay (transactionNo): </span>
                              <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">
                                {txn.transactionNo || "Chưa có (Sandbox/Đang chờ)"}
                              </span>
                            </div>
                            <div>
                              <span>Số tiền: </span>
                              <span className="font-semibold text-slate-800 dark:text-slate-200">
                                {new Intl.NumberFormat("vi-VN", {
                                  style: "currency",
                                  currency: txn.currency || "VND",
                                }).format(txn.amount)}
                              </span>
                            </div>
                            <div>
                              <span>Thời gian tạo: </span>
                              <span>{txn.createdAt ? new Date(txn.createdAt).toLocaleString("vi-VN") : "---"}</span>
                            </div>
                            <div>
                              <span>Hết hạn lúc: </span>
                              <span>{txn.expiredAt ? new Date(txn.expiredAt).toLocaleString("vi-VN") : "---"}</span>
                            </div>
                          </div>

                          {/* Raw Response Payload from Payment Gateway */}
                          {txn.rawResponsePayload && (
                            <div className="pt-2 border-t border-slate-200/60 dark:border-slate-700/60">
                              <span className="text-[10px] font-semibold text-slate-400 block mb-1">
                                Phản hồi cổng thanh toán (rawResponsePayload):
                              </span>
                              <pre className="p-2 rounded-xl bg-slate-900 text-emerald-400 font-mono text-[10px] overflow-x-auto whitespace-pre-wrap">
                                {(() => {
                                  try {
                                    return JSON.stringify(JSON.parse(txn.rawResponsePayload), null, 2);
                                  } catch {
                                    return txn.rawResponsePayload;
                                  }
                                })()}
                              </pre>
                            </div>
                          )}

                          {txn.url && (
                            <div className="pt-1">
                              <a
                                href={txn.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#5B8267] hover:underline"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                                <span>Mở cổng thanh toán VNPay Sandbox</span>
                              </a>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Modal Footer */}
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                <button
                  type="button"
                  onClick={() => setSelectedPayment(null)}
                  className="px-5 py-2.5 rounded-2xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white text-xs font-semibold transition-colors"
                >
                  Đóng
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
