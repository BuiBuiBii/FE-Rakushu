"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, BarChart3, Wallet, Loader2, CalendarRange } from "lucide-react";
import toast from "react-hot-toast";
import { AdminBreadcrumb } from "@/components/admin/admin-breadcrumb";
import { AnalyticsHeaderActions } from "@/components/admin/analytics/analytics-header";
import { AnalyticsKpiRow } from "@/components/admin/analytics/analytics-kpi-row";
import { PerformanceOverviewChart } from "@/components/admin/analytics/performance-overview-chart";
import { RevenueByTierTable } from "@/components/admin/analytics/revenue-by-tier-table";
import { FinanceFilterBar } from "@/components/admin/finance/finance-filter-bar";
import { FinanceKpiCards } from "@/components/admin/finance/finance-kpi-cards";
import {
  FinanceHeroChart,
  FinanceOverviewSection,
} from "@/components/admin/finance/finance-overview-section";
import {
  buildFinanceRouteUrl,
  parseFinanceMonthsParam,
  parseFinanceYearParam,
} from "@/components/admin/finance/finance-constants";
import { adminAnalyticsApi } from "@/api/admin-analytics.api";
import { financeAnalyticsApi } from "@/api/finance-analytics.api";
import {
  AdminDashboardAnalyticsDto,
  AdminDashboardPeriod,
} from "@/types/admin-dashboard";
import { ExternalServiceName, FinanceSummaryDto } from "@/types/finance-analytics";
import {
  DEFAULT_ANALYTICS_TIMEZONE,
  formatGrowthPercent,
  formatWindowRangeLabel,
} from "@/lib/analytics-formatters";
import { getApiErrorMessage } from "@/lib/api-error";
import { cn } from "@/lib/utils";

type AdminAnalyticsTab = "revenue" | "finance";

function AdminDashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentYear = useMemo(() => new Date().getFullYear(), []);

  const urlTab = searchParams.get("tab") === "finance" ? "finance" : "revenue";
  const [activeTab, setActiveTab] = useState<AdminAnalyticsTab>(urlTab);

  useEffect(() => {
    setActiveTab(urlTab);
  }, [urlTab]);

  // --- Revenue Tab State (server-aggregated) ---
  const [period, setPeriod] = useState<AdminDashboardPeriod>("month");
  const [dashboard, setDashboard] = useState<AdminDashboardAnalyticsDto | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const requestSeqRef = useRef(0);
  const abortControllerRef = useRef<AbortController | null>(null);

  // --- Finance Analytics Tab State ---
  const [selectedYear, setSelectedYear] = useState<number>(() =>
    parseFinanceYearParam(searchParams.get("year"), currentYear)
  );
  const [selectedMonths, setSelectedMonths] = useState<number[]>(() =>
    parseFinanceMonthsParam(searchParams.get("months"))
  );
  const [sortByProfitAscending, setSortByProfitAscending] = useState<boolean>(false);
  const [summary, setSummary] = useState<FinanceSummaryDto | null>(null);
  const [isLoadingSummary, setIsLoadingSummary] = useState<boolean>(false);
  const [summaryError, setSummaryError] = useState<string | null>(null);

  useEffect(() => {
    setSelectedYear(parseFinanceYearParam(searchParams.get("year"), currentYear));
    setSelectedMonths(parseFinanceMonthsParam(searchParams.get("months")));
  }, [searchParams, currentYear]);

  const normalizedMonths = useMemo(
    () => (selectedMonths.length === 0 ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] : selectedMonths),
    [selectedMonths]
  );

  const fetchSummary = useCallback(
    async (showToast = false) => {
      setIsLoadingSummary(true);
      setSummaryError(null);
      try {
        const res = await financeAnalyticsApi.getFinanceSummary({
          year: selectedYear,
          months: normalizedMonths,
          sortByProfitAscending,
        });
        setSummary(res);
        if (showToast) {
          toast.success("Đã cập nhật số liệu phân tích tài chính.");
        }
      } catch (err) {
        const message = getApiErrorMessage(err, "Không tải được dữ liệu tài chính.");
        setSummaryError(message);
        if (showToast) {
          toast.error(message);
        }
      } finally {
        setIsLoadingSummary(false);
      }
    },
    [selectedYear, normalizedMonths, sortByProfitAscending]
  );

  useEffect(() => {
    if (activeTab === "finance") {
      fetchSummary(false);
    }
  }, [activeTab, fetchSummary]);

  const handleTabChange = (tab: AdminAnalyticsTab) => {
    setActiveTab(tab);
    if (tab === "finance") {
      router.replace(buildFinanceRouteUrl(null, selectedYear, normalizedMonths));
    } else {
      router.replace("/admin");
    }
  };

  const handleYearChange = (year: number) => {
    setSelectedYear(year);
    router.replace(buildFinanceRouteUrl(null, year, normalizedMonths));
  };

  const handleMonthsChange = (months: number[]) => {
    const next = months.length === 0 ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] : months;
    setSelectedMonths(next);
    router.replace(buildFinanceRouteUrl(null, selectedYear, next));
  };

  const handleSelectService = (service: ExternalServiceName | null) => {
    if (!service) return;
    router.push(buildFinanceRouteUrl(service, selectedYear, selectedMonths));
  };

  const fetchDashboardData = useCallback(
    async (targetPeriod: AdminDashboardPeriod, showToast = false) => {
      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;
      const seq = ++requestSeqRef.current;

      setIsLoading(true);
      setError(null);

      try {
        const data = await adminAnalyticsApi.getAdminDashboard(
          targetPeriod,
          DEFAULT_ANALYTICS_TIMEZONE,
          controller.signal
        );
        if (seq !== requestSeqRef.current) return;
        setDashboard(data);
        if (showToast) {
          toast.success("Đã làm mới dữ liệu tổng quan hệ thống.");
        }
      } catch (err: any) {
        if (err?.name === "CanceledError" || err?.code === "ERR_CANCELED") {
          return;
        }
        if (seq !== requestSeqRef.current) return;
        setDashboard(null);
        setError(getApiErrorMessage(err, "Không tải được dữ liệu thống kê quản trị."));
      } finally {
        if (seq === requestSeqRef.current) {
          setIsLoading(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    fetchDashboardData(period, false);
    return () => {
      abortControllerRef.current?.abort();
    };
  }, [period, fetchDashboardData]);

  const handleExportCsv = () => {
    if (!dashboard) return;
    const rows: string[][] = [
      ["Kỳ thống kê", dashboard.period, "Múi giờ", dashboard.timeZone],
      ["Từ UTC", dashboard.windowStartUtc, "Đến UTC", dashboard.windowEndUtc],
      ["Học viên trả phí đang hiệu lực", String(dashboard.activePayingLearners)],
      ["Học viên trả phí trong kỳ", String(dashboard.periodPayingLearners)],
      ["Giao dịch thành công trong kỳ", String(dashboard.periodSuccessfulTransactions)],
      ["Tổng giao dịch thành công", String(dashboard.totalSuccessfulTransactions)],
      ["Học viên mới trong kỳ", String(dashboard.periodNewLearners)],
      ["Tổng học viên", String(dashboard.totalLearners)],
      ["Doanh thu trong kỳ (VND)", String(dashboard.periodRevenueVnd)],
      ["Doanh thu kỳ trước (VND)", String(dashboard.previousPeriodRevenueVnd)],
      ["Tăng trưởng doanh thu (%)", formatGrowthPercent(dashboard.revenueGrowthPercent)],
      ["Tổng doanh thu lũy kế (VND)", String(dashboard.cumulativeRevenueVnd)],
      ["ARPU (VND)", dashboard.arpuVnd != null ? String(dashboard.arpuVnd) : "—"],
      [],
      ["Gói đăng ký", "Chu kỳ", "Học viên hiệu lực", "Doanh thu kỳ (VND)", "Tỷ trọng (%)", "Doanh thu lũy kế (VND)"],
      ...dashboard.planBreakdown.map((p) => [
        p.planName,
        p.billingCycle,
        String(p.activeSubscribers),
        String(p.periodRevenueVnd),
        String(p.revenueSharePercent),
        String(p.cumulativeRevenueVnd),
      ]),
    ];

    const csv = "\uFEFF" + rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute(
      "download",
      `rakushu_admin_analytics_${dashboard.period}_${new Date().toISOString().split("T")[0]}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success("Đã xuất báo cáo số liệu thống kê định dạng CSV.");
  };

  const windowRangeLabel = useMemo(
    () =>
      formatWindowRangeLabel(
        dashboard?.windowStartUtc,
        dashboard?.windowEndUtc,
        dashboard?.timeZone ?? DEFAULT_ANALYTICS_TIMEZONE
      ),
    [dashboard]
  );

  return (
    <div className="space-y-6 pb-24">
      {/* 1. Breadcrumb Header & Actions */}
      <AdminBreadcrumb
        items={[
          { label: "Quản trị" },
          {
            label:
              activeTab === "finance"
                ? "Phân tích tài chính"
                : "Chỉ số & Doanh thu",
          },
        ]}
        rightSlot={
          activeTab === "finance" ? (
            <FinanceFilterBar
              selectedYear={selectedYear}
              onYearChange={handleYearChange}
              selectedMonths={selectedMonths}
              onMonthsChange={handleMonthsChange}
              activeService={null}
              onSelectService={handleSelectService}
              onRefresh={() => fetchSummary(true)}
              onSynced={() => fetchSummary(false)}
              isLoading={isLoadingSummary}
            />
          ) : (
            <AnalyticsHeaderActions
              period={period}
              onFilterChange={setPeriod}
              onRefresh={() => fetchDashboardData(period, true)}
              onExport={handleExportCsv}
              isLoading={isLoading}
              canExport={Boolean(dashboard)}
            />
          )
        }
      />

      {/* 2. Section Switcher Tabs */}
      <div className="border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-6 overflow-x-auto">
          <button
            type="button"
            onClick={() => handleTabChange("revenue")}
            className={cn(
              "pb-3 pt-1 text-xs sm:text-sm font-medium transition-colors relative flex items-center gap-2 cursor-pointer select-none whitespace-nowrap",
              activeTab === "revenue"
                ? "text-[#5B8267] font-semibold dark:text-[#7ba989]"
                : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
            )}
          >
            <BarChart3 className="w-4 h-4 shrink-0" />
            <span>Chỉ số &amp; Doanh thu</span>
            {activeTab === "revenue" && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#5B8267]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => handleTabChange("finance")}
            className={cn(
              "pb-3 pt-1 text-xs sm:text-sm font-medium transition-colors relative flex items-center gap-2 cursor-pointer select-none whitespace-nowrap",
              activeTab === "finance"
                ? "text-[#5B8267] font-semibold dark:text-[#7ba989]"
                : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
            )}
          >
            <Wallet className="w-4 h-4 shrink-0" />
            <span>Phân tích tài chính</span>
            {activeTab === "finance" && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#5B8267]" />
            )}
          </button>
        </div>

        {activeTab === "revenue" && windowRangeLabel && (
          <div className="pb-2 text-[11px] font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <CalendarRange className="w-3.5 h-3.5 text-[#5B8267]" />
            <span>
              Kỳ dữ liệu: {windowRangeLabel} ({dashboard?.timeZone ?? DEFAULT_ANALYTICS_TIMEZONE})
            </span>
          </div>
        )}
      </div>

      {activeTab === "revenue" ? (
        <>
          {error && (
            <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-300 text-xs flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>Không tải được dữ liệu: {error}</span>
              </div>
              <button
                type="button"
                onClick={() => fetchDashboardData(period, false)}
                className="font-bold underline cursor-pointer shrink-0"
              >
                Thử lại
              </button>
            </div>
          )}

          <AnalyticsKpiRow
            period={period}
            activePayingLearners={dashboard?.activePayingLearners ?? null}
            periodPayingLearners={dashboard?.periodPayingLearners ?? null}
            periodSuccessfulTransactions={dashboard?.periodSuccessfulTransactions ?? null}
            totalSuccessfulTransactions={dashboard?.totalSuccessfulTransactions ?? null}
            periodNewLearners={dashboard?.periodNewLearners ?? null}
            previousPeriodNewLearners={dashboard?.previousPeriodNewLearners ?? null}
            newLearnersGrowthPercent={dashboard?.newLearnersGrowthPercent ?? null}
            totalLearners={dashboard?.totalLearners ?? null}
            periodRevenueVnd={dashboard?.periodRevenueVnd ?? null}
            previousPeriodRevenueVnd={dashboard?.previousPeriodRevenueVnd ?? null}
            cumulativeRevenueVnd={dashboard?.cumulativeRevenueVnd ?? null}
            revenueGrowthPercent={dashboard?.revenueGrowthPercent ?? null}
            arpuVnd={dashboard?.arpuVnd ?? null}
            isLoading={isLoading}
          />

          <PerformanceOverviewChart
            monthlyData={dashboard?.monthlyRevenueSeries ?? []}
            isLoading={isLoading}
          />

          <RevenueByTierTable
            period={period}
            tiersBreakdown={dashboard?.planBreakdown ?? []}
            isLoading={isLoading}
          />
        </>
      ) : (
        <>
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

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
            <div className="xl:col-span-5 flex flex-col">
              <FinanceKpiCards summary={summary} isLoading={isLoadingSummary} />
            </div>
            <div className="xl:col-span-7 flex flex-col">
              <FinanceHeroChart
                summary={summary}
                isLoading={isLoadingSummary}
                sortByProfitAscending={sortByProfitAscending}
                onToggleSortByProfit={() => setSortByProfitAscending((prev) => !prev)}
              />
            </div>
          </div>

          <FinanceOverviewSection
            summary={summary}
            isLoading={isLoadingSummary}
            onSelectService={(svc) => handleSelectService(svc)}
          />
        </>
      )}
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
