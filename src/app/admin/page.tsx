"use client";

import React, { useState, useEffect, useCallback, useMemo, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import { AdminBreadcrumb } from "@/components/admin/admin-breadcrumb";
import { AnalyticsHeaderActions } from "@/components/admin/analytics/analytics-header";
import { PerformanceOverviewChart } from "@/components/admin/analytics/performance-overview-chart";
import { RecentPaymentsMiniTable } from "@/components/admin/analytics/recent-payments-mini-table";
import { FinanceFilterBar } from "@/components/admin/finance/finance-filter-bar";
import {
  FinanceHeroChart,
  FinanceOverviewSection,
} from "@/components/admin/finance/finance-overview-section";
import {
  buildFinanceRouteUrl,
  parseFinanceMonthsParam,
  parseFinanceYearParam,
} from "@/components/admin/finance/finance-constants";
import { paymentApi } from "@/api/payment.api";
import { adminAnalyticsApi } from "@/api/admin-analytics.api";
import { financeAnalyticsApi } from "@/api/finance-analytics.api";
import { AdminPaymentItem } from "@/types/payment";
import {
  AdminDashboardAnalyticsDto,
  AdminDashboardPeriod,
} from "@/types/admin-dashboard";
import { PerformanceBarData } from "@/services/admin-analytics-data";
import { ExternalServiceName, FinanceSummaryDto } from "@/types/finance-analytics";
import { getApiErrorMessage } from "@/lib/api-error";

function AdminDashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentYear = useMemo(() => new Date().getFullYear(), []);

  // --- Revenue Tab State ---
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedPeriod, setSelectedPeriod] =
    useState<AdminDashboardPeriod>("month");

  // Raw Data from backend
  const [payments, setPayments] = useState<AdminPaymentItem[]>([]);
  const [adminDashboard, setAdminDashboard] =
    useState<AdminDashboardAnalyticsDto | null>(null);

  // --- Finance Analytics Tab State ---
  const [selectedYear, setSelectedYear] = useState<number>(() =>
    parseFinanceYearParam(searchParams.get("year"), currentYear)
  );
  const [selectedMonths, setSelectedMonths] = useState<number[]>(() =>
    parseFinanceMonthsParam(searchParams.get("months"))
  );
  const [summary, setSummary] = useState<FinanceSummaryDto | null>(null);
  const [isLoadingSummary, setIsLoadingSummary] = useState<boolean>(false);
  const [summaryError, setSummaryError] = useState<string | null>(null);

  useEffect(() => {
    setSelectedYear(parseFinanceYearParam(searchParams.get("year"), currentYear));
    setSelectedMonths(parseFinanceMonthsParam(searchParams.get("months")));
  }, [searchParams, currentYear]);

  const normalizedMonths = useMemo(
    () =>
      selectedMonths.length > 0
        ? [...selectedMonths].sort((a, b) => a - b)
        : undefined,
    [selectedMonths]
  );

  const fetchSummary = useCallback(async (showToast = false) => {
    setIsLoadingSummary(true);
    setSummaryError(null);
    try {
      const data = await financeAnalyticsApi.getFinanceSummary({
        year: selectedYear,
        months: normalizedMonths,
      });
      setSummary(data);
      if (showToast) {
        toast.success("Đã làm mới số liệu phân tích tài chính.");
      }
    } catch (err: unknown) {
      setSummaryError(
        getApiErrorMessage(
          err,
          "Không thể tải dữ liệu tổng quan tài chính từ máy chủ."
        )
      );
    } finally {
      setIsLoadingSummary(false);
    }
  }, [selectedYear, normalizedMonths]);

  useEffect(() => {
    fetchSummary(false);
  }, [fetchSummary]);

  const handleYearChange = (year: number) => {
    setSelectedYear(year);
    router.replace(buildFinanceRouteUrl(null, year, selectedMonths), {
      scroll: false,
    });
  };

  const handleMonthsChange = (months: number[]) => {
    setSelectedMonths(months);
    router.replace(buildFinanceRouteUrl(null, selectedYear, months), {
      scroll: false,
    });
  };

  const handleSelectService = (service: ExternalServiceName | null) => {
    if (!service) return;
    router.push(buildFinanceRouteUrl(service, selectedYear, selectedMonths));
  };

  const isSuccessfulPayment = (status?: string) => {
    const s = (status || "").toLowerCase();
    return s === "completed" || s === "success" || s === "paid" || s === "successful";
  };

  // Fetch real data from the primary dashboard sources
  const fetchDashboardData = useCallback(async (showToast = false) => {
    setIsLoading(true);
    setError(null);

    try {
      const [dashboardRes, paymentsRes] = await Promise.allSettled([
        adminAnalyticsApi.getAdminDashboard({ period: selectedPeriod }),
        paymentApi.getAllPayments({ pageSize: 100 }),
      ]);

      let successCount = 0;

      if (dashboardRes.status === "fulfilled") {
        setAdminDashboard(dashboardRes.value);
        successCount++;
      } else {
        console.warn("Could not fetch admin dashboard analytics:", dashboardRes.reason);
      }

      if (paymentsRes.status === "fulfilled") {
        setPayments(paymentsRes.value?.items || []);
        successCount++;
      } else {
        console.warn("Could not fetch real payments:", paymentsRes.reason);
      }

      if (successCount === 0) {
        setError("Không thể đồng bộ dữ liệu doanh thu thời gian thực. Vui lòng thử lại.");
      } else if (showToast) {
        toast.success("Đã làm mới dữ liệu tổng quan hệ thống.");
      }
    } catch (err: any) {
      console.error("Dashboard data fetching error:", err);
      setError("Không thể đồng bộ dữ liệu doanh thu thời gian thực. Đang hiển thị bản lưu gần nhất.");
    } finally {
      setIsLoading(false);
    }
  }, [selectedPeriod]);

  useEffect(() => {
    fetchDashboardData(false);
  }, [fetchDashboardData]);

  const handleRefreshAll = useCallback(async () => {
    await Promise.all([fetchDashboardData(true), fetchSummary(false)]);
  }, [fetchDashboardData, fetchSummary]);

  // 1. Successful payments list
  const successfulPayments = useMemo(
    () => payments.filter((p) => isSuccessfulPayment(p.status)),
    [payments]
  );

  // Aggregate revenue and period metrics come from the Admin Dashboard endpoint.
  // Payment rows remain available only for the recent-transactions table.
  const totalRevenue = adminDashboard?.cumulativeRevenueVnd ?? 0;

  // Performance trend uses the same server-side aggregate as the Admin KPIs.
  const monthlyChartData: PerformanceBarData[] = useMemo(() => {
    const activeMonths = (adminDashboard?.monthlyRevenueSeries || [])
      .filter((row) => row.revenueVnd !== 0 || row.successfulTransactions > 0)
      .sort((a, b) => a.periodKey.localeCompare(b.periodKey));

    return activeMonths.map((row, index) => {
      const revenueText = new Intl.NumberFormat("vi-VN", {
        style: "currency",
        currency: "VND",
        maximumFractionDigits: 0,
      }).format(row.revenueVnd || 0);

      return {
        month: row.label || `T${row.month}`,
        totalCapacity: Math.max(
          row.successfulTransactions * 100,
          (row.revenueVnd || 0) / 1000,
          1000
        ),
        salesVolume: row.successfulTransactions,
        revenueText,
        revenueValue: Math.max((row.revenueVnd || 0) / 1000, 100),
        revenueVnd: row.revenueVnd || 0,
        isHighlight: index === activeMonths.length - 1,
      };
    });
  }, [adminDashboard]);

  // Export summary report CSV
  const handleExportCsv = () => {
    const headers = [
      "Thời gian xuất",
      "Tổng doanh thu toàn hệ thống",
      "Doanh thu tháng này",
      "Doanh thu tháng trước",
      "Số đơn thành công",
      "Học viên mới tháng này",
    ];
    const row = [
      `"${new Date().toLocaleString("vi-VN")}"`,
      `"${totalRevenue}"`,
      `"${adminDashboard?.periodRevenueVnd ?? 0}"`,
      `"${adminDashboard?.previousPeriodRevenueVnd ?? 0}"`,
      `"${adminDashboard?.totalSuccessfulTransactions ?? 0}"`,
      `"${adminDashboard?.periodNewLearners ?? 0}"`,
    ];
    const csvContent =
      "data:text/csv;charset=utf-8,\uFEFF" +
      [headers.join(","), row.join(",")].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `bao_cao_doanh_thu_rakushu_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="w-full space-y-6 pb-12 animate-fadeIn">
      {/* 1. Unified Dashboard Breadcrumb + Contextual Header Actions */}
      <AdminBreadcrumb
        items={[
          { label: "Chỉ số & Phân tích tài chính" },
        ]}
        rightSlot={
          <div className="flex flex-wrap items-center justify-end gap-2">
            <AnalyticsHeaderActions
              period={selectedPeriod}
              onRefresh={handleRefreshAll}
              onExport={handleExportCsv}
              onFilterChange={setSelectedPeriod}
              isLoading={isLoading}
            />
            <FinanceFilterBar
              selectedYear={selectedYear}
              onYearChange={handleYearChange}
              selectedMonths={selectedMonths}
              onMonthsChange={handleMonthsChange}
              activeService={null}
              onSelectService={handleSelectService}
              onSynced={() => fetchSummary(false)}
              isLoading={isLoadingSummary}
            />
          </div>
        }
      />

      <>
        <>
          {/* Error alert notice if fetch fails */}
          {error && (
            <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/40 text-amber-800 dark:text-amber-300 text-xs flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <span>{error}</span>
              </div>
              <button
                type="button"
                onClick={() => fetchDashboardData(false)}
                className="font-semibold underline hover:text-amber-900 ml-2"
              >
                Thử lại
              </button>
            </div>
          )}

          {/* Middle Section: Performance Bar Chart */}
          <PerformanceOverviewChart
            monthlyData={monthlyChartData}
            isLoading={isLoading}
            revenueOnly
          />

          <RecentPaymentsMiniTable payments={successfulPayments} isLoading={isLoading} />

        </>
      <div className="pt-6 space-y-5 border-t border-slate-200 dark:border-slate-800">
          {summaryError && (
            <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-300 text-xs flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{summaryError}</span>
              </div>
              <button
                type="button"
                onClick={() => fetchSummary(false)}
                className="font-bold underline cursor-pointer shrink-0"
              >
                Thử lại
              </button>
            </div>
          )}

          <FinanceHeroChart
            summary={summary}
            isLoading={isLoadingSummary}
          />

          <FinanceOverviewSection
            summary={summary}
            isLoading={isLoadingSummary}
            onSelectService={handleSelectService}
          />
      </div>
      </>
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="py-20 flex items-center justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-[#5B8267]" />
        </div>
      }
    >
      <AdminDashboardContent />
    </Suspense>
  );
}

