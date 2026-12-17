"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { Receipt, ArrowRight, AlertCircle } from "lucide-react";
import toast from "react-hot-toast";
import { AnalyticsHeader } from "@/components/admin/analytics/analytics-header";
import { AnalyticsKpiRow } from "@/components/admin/analytics/analytics-kpi-row";
import { PerformanceOverviewChart } from "@/components/admin/analytics/performance-overview-chart";
import { GrowthGaugeCard } from "@/components/admin/analytics/growth-gauge-card";
import { RevenueByTierTable } from "@/components/admin/analytics/revenue-by-tier-table";
import { paymentApi } from "@/api/payment.api";
import { subscriptionApi } from "@/api/subscription.api";
import { adminApi } from "@/api/admin.api";
import { planApi } from "@/api/plan.api";
import { AdminPaymentItem } from "@/types/payment";
import { SubscriptionItem } from "@/types/subscription-api";
import { UserItemResponse } from "@/types/admin";
import { PlanItem } from "@/types/plan";
import {
  PerformanceBarData,
} from "@/services/admin-analytics-data";
import { TierRevenueBreakdown } from "@/types/admin-analytics";

export default function AdminDashboardPage() {
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedPeriod, setSelectedPeriod] = useState<string>("Tháng này");

  // Raw Data from backend
  const [payments, setPayments] = useState<AdminPaymentItem[]>([]);
  const [subscriptions, setSubscriptions] = useState<SubscriptionItem[]>([]);
  const [users, setUsers] = useState<UserItemResponse[]>([]);
  const [plans, setPlans] = useState<PlanItem[]>([]);

  const isSuccessfulPayment = (status?: string) => {
    const s = (status || "").toLowerCase();
    return s === "completed" || s === "success" || s === "paid" || s === "successful";
  };

  // Fetch real data from all 4 primary sources
  const fetchDashboardData = useCallback(async (showToast = false) => {
    setIsLoading(true);
    setError(null);

    try {
      const [paymentsRes, subsRes, usersRes, plansRes] = await Promise.allSettled([
        paymentApi.getAllPayments({ pageSize: 100 }),
        subscriptionApi.getAllSubscriptions({ pageSize: 100 }),
        adminApi.getUsers({ pageSize: 100 }),
        planApi.getPlans(true),
      ]);

      let successCount = 0;

      if (paymentsRes.status === "fulfilled") {
        setPayments(paymentsRes.value?.items || []);
        successCount++;
      } else {
        console.warn("Could not fetch real payments:", paymentsRes.reason);
      }

      if (subsRes.status === "fulfilled") {
        setSubscriptions(subsRes.value?.items || []);
        successCount++;
      } else {
        console.warn("Could not fetch real subscriptions:", subsRes.reason);
      }

      if (usersRes.status === "fulfilled") {
        setUsers(usersRes.value?.items || []);
        successCount++;
      } else {
        console.warn("Could not fetch real users:", usersRes.reason);
      }

      if (plansRes.status === "fulfilled") {
        setPlans(plansRes.value || []);
        successCount++;
      } else {
        console.warn("Could not fetch real plans:", plansRes.reason);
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
  }, []);

  useEffect(() => {
    fetchDashboardData(false);
  }, [fetchDashboardData]);

  // Calculations for Real Metrics
  const now = useMemo(() => new Date(), []);
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();

  const periodWindow = useMemo(() => {
    const end = new Date(now);
    end.setHours(23, 59, 59, 999);
    const start = new Date(now);
    if (selectedPeriod === "Hôm nay") {
      start.setHours(0, 0, 0, 0);
    } else if (selectedPeriod === "Tuần này") {
      const day = start.getDay();
      start.setDate(start.getDate() - (day === 0 ? 6 : day - 1));
      start.setHours(0, 0, 0, 0);
    } else if (selectedPeriod === "Quý này") {
      start.setMonth(Math.floor(start.getMonth() / 3) * 3, 1);
      start.setHours(0, 0, 0, 0);
    } else if (selectedPeriod === "Năm nay") {
      start.setMonth(0, 1);
      start.setHours(0, 0, 0, 0);
    } else {
      start.setDate(1);
      start.setHours(0, 0, 0, 0);
    }
    const duration = end.getTime() - start.getTime();
    return {
      start,
      end,
      previousStart: new Date(start.getTime() - duration - 1),
      previousEnd: new Date(start.getTime() - 1),
    };
  }, [now, selectedPeriod]);

  const isInWindow = useCallback((value: string | undefined, start: Date, end: Date) => {
    if (!value) return false;
    const date = new Date(value);
    return date >= start && date <= end;
  }, []);

  // 1. Successful payments list
  const successfulPayments = useMemo(
    () => payments.filter((p) => isSuccessfulPayment(p.status)),
    [payments]
  );

  // Total Revenue of all time
  const totalRevenue = useMemo(
    () => successfulPayments.reduce((sum, p) => sum + (p.amount || 0), 0),
    [successfulPayments]
  );

  // This Month Payments & Revenue
  const thisMonthPayments = useMemo(
    () =>
      successfulPayments.filter((p) => {
        if (!p.createdAt) return false;
        const d = new Date(p.createdAt);
        return isInWindow(p.createdAt, periodWindow.start, periodWindow.end);
      }),
    [successfulPayments, isInWindow, periodWindow]
  );

  const thisMonthRevenue = useMemo(
    () => thisMonthPayments.reduce((sum, p) => sum + (p.amount || 0), 0),
    [thisMonthPayments]
  );

  // Last Month Payments & Revenue
  const lastMonthPayments = useMemo(
    () =>
      successfulPayments.filter((p) => {
        if (!p.createdAt) return false;
        const d = new Date(p.createdAt);
        return isInWindow(p.createdAt, periodWindow.previousStart, periodWindow.previousEnd);
      }),
    [successfulPayments, isInWindow, periodWindow]
  );

  const lastMonthRevenue = useMemo(
    () => lastMonthPayments.reduce((sum, p) => sum + (p.amount || 0), 0),
    [lastMonthPayments]
  );

  // Revenue Change %
  const revenueChange = useMemo(() => {
    if (lastMonthRevenue > 0) {
      return ((thisMonthRevenue - lastMonthRevenue) / lastMonthRevenue) * 100;
    }
    return thisMonthRevenue > 0 ? 100 : 0;
  }, [thisMonthRevenue, lastMonthRevenue]);

  // 2. Subscriptions Metrics
  const activeSubscriptions = useMemo(
    () =>
      subscriptions.filter(
        (s) => (s.status || "").toLowerCase() === "active"
      ),
    [subscriptions]
  );

  const totalSubscribers = activeSubscriptions.length;

  const thisMonthSubscribers = thisMonthPayments.length;
  const lastMonthSubscribers = lastMonthPayments.length;
  const subscribersChange = useMemo(() => {
    if (lastMonthSubscribers > 0) {
      return ((thisMonthSubscribers - lastMonthSubscribers) / lastMonthSubscribers) * 100;
    }
    return thisMonthSubscribers > 0 ? 100 : 0;
  }, [thisMonthSubscribers, lastMonthSubscribers]);

  const isLearnerUser = useCallback((user: UserItemResponse) => {
    const roleCode = (user.role?.code || "").trim().toUpperCase();
    if (roleCode) return roleCode === "LEARNER";
    const roleName = (user.role?.name || "").trim().toLowerCase();
    return roleName === "learner" || roleName.includes("học viên");
  }, []);

  // 3. New Learners Metrics (chỉ tính tài khoản có vai trò Learner)
  const learnerUsers = useMemo(
    () => users.filter(isLearnerUser),
    [users, isLearnerUser]
  );

  const newLearners = useMemo(
    () => learnerUsers.filter((u) => isInWindow(u.createdAt, periodWindow.start, periodWindow.end)).length,
    [learnerUsers, isInWindow, periodWindow]
  );

  const lastMonthLearners = useMemo(
    () => learnerUsers.filter((u) => isInWindow(u.createdAt, periodWindow.previousStart, periodWindow.previousEnd)).length,
    [learnerUsers, isInWindow, periodWindow]
  );

  const learnersChange = useMemo(() => {
    if (lastMonthLearners > 0) {
      return ((newLearners - lastMonthLearners) / lastMonthLearners) * 100;
    }
    return newLearners > 0 ? 100 : 0;
  }, [newLearners, lastMonthLearners]);

  // 4. Performance Monthly Bar Chart (Last 8 months dynamically)
  const monthlyChartData: PerformanceBarData[] = useMemo(() => {
    const result: PerformanceBarData[] = [];
    for (let i = 7; i >= 0; i--) {
      const d = new Date(currentYear, currentMonth - i, 1);
      const mNum = d.getMonth();
      const yNum = d.getFullYear();
      const monthLabel = `T${mNum + 1}`;

      const mPayments = successfulPayments.filter((p) => {
        if (!p.createdAt) return false;
        const pDate = new Date(p.createdAt);
        return pDate.getFullYear() === yNum && pDate.getMonth() === mNum;
      });

      const mRevenue = mPayments.reduce((sum, p) => sum + (p.amount || 0), 0);
      const mSales = mPayments.length;

      let revenueText = "0 ₫";
      if (mRevenue >= 1_000_000) {
        revenueText = `${(mRevenue / 1_000_000).toFixed(1)}M ₫`;
      } else if (mRevenue > 0) {
        revenueText = `${(mRevenue / 1_000).toFixed(0)}k ₫`;
      }

      result.push({
        month: monthLabel,
        totalCapacity: Math.max(mSales * 100, mRevenue / 1000, 1000),
        salesVolume: mSales,
        revenueText,
        revenueValue: Math.max(mRevenue / 1000, 100),
        revenueVnd: mRevenue,
        isHighlight: i === 0,
      });
    }
    return result;
  }, [successfulPayments, currentYear, currentMonth]);

  // 5. Growth Radial Gauge Props
  const growthGaugeData = useMemo(() => {
    const formattedRev =
      totalRevenue >= 1_000_000
        ? `${(totalRevenue / 1_000_000).toFixed(1)}M ₫`
        : new Intl.NumberFormat("vi-VN").format(totalRevenue) + " ₫";

    // This is a comparison with the previous month, not a fabricated target.
    const percentage = lastMonthRevenue > 0
      ? Math.min(100, Math.max(0, Math.round((thisMonthRevenue / lastMonthRevenue) * 100)))
      : 0;

    const signSales = subscribersChange >= 0 ? "+" : "";
    const signRev = revenueChange >= 0 ? "+" : "";

    return {
      percentage: totalRevenue > 0 ? percentage : 0,
      label: "So với tháng trước",
      totalSales: `${successfulPayments.length.toLocaleString("vi-VN")}`,
      salesChange: `${signSales}${subscribersChange.toFixed(1)}%`,
      totalRevenue: formattedRev,
      revenueChange: `${signRev}${revenueChange.toFixed(1)}%`,
    };
  }, [
    totalRevenue,
    thisMonthRevenue,
    lastMonthRevenue,
    successfulPayments.length,
    subscribersChange,
    revenueChange,
  ]);

  // 6. Tier Revenue Breakdown Table
  const tiersBreakdown: TierRevenueBreakdown[] = useMemo(() => {
    if (plans.length === 0) {
      return [];
    }

    return plans.map((plan) => {
      const planPayments = successfulPayments.filter((p) => {
        return (
          p.planId === plan.id ||
          p.plan?.id === plan.id ||
          (p.plan?.code && p.plan.code.toLowerCase() === plan.code.toLowerCase())
        );
      });

      const planRevenue = planPayments.reduce((sum, p) => sum + (p.amount || 0), 0);

      const planSubs = subscriptions.filter((s) => {
        return (
          s.plan?.id === plan.id ||
          (s.plan?.code && s.plan.code.toLowerCase() === plan.code.toLowerCase())
        );
      });

      const activeSubsCount =
        planSubs.filter((s) => (s.status || "").toLowerCase() === "active").length ||
        planPayments.length;

      const percentageOfTotal =
        totalRevenue > 0 ? Math.round((planRevenue / totalRevenue) * 100) : 0;

      const arpu =
        activeSubsCount > 0
          ? Math.round(planRevenue / activeSubsCount)
          : plan.price || 0;

      let badge: string | undefined = undefined;
      const code = (plan.code || "").toUpperCase();
      if (code === "PRO" || plan.name?.toLowerCase().includes("pro")) {
        badge = "Phổ biến nhất";
      } else if (code === "VIP" || plan.name?.toLowerCase().includes("vip")) {
        badge = "Chuyên sâu";
      } else if (code === "BASIC" || plan.name?.toLowerCase().includes("cơ bản")) {
        badge = "Tiết kiệm";
      }

      return {
        tierId: plan.id,
        tierName: plan.name || plan.code || "Gói học",
        badge,
        activeSubscribers: activeSubsCount,
        monthlyRevenue: planRevenue,
        percentageOfTotal,
        arpu,
      };
    });
  }, [plans, successfulPayments, subscriptions, totalRevenue]);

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
      `"${thisMonthRevenue}"`,
      `"${lastMonthRevenue}"`,
      `"${successfulPayments.length}"`,
      `"${newLearners}"`,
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
    <div className="space-y-6 pb-12 animate-fadeIn max-w-[1400px] mx-auto">
      {/* 1. Dashboard Header */}
      <AnalyticsHeader
        onRefresh={() => fetchDashboardData(true)}
        onExport={handleExportCsv}
        onFilterChange={setSelectedPeriod}
        isLoading={isLoading}
      />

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

      {/* 2. Top Metric KPI Cards with Real Data */}
      <AnalyticsKpiRow
        totalSubscribers={totalSubscribers}
        subscribersChange={subscribersChange}
        lastMonthSubscribers={lastMonthSubscribers}
        newLearners={newLearners}
        learnersChange={learnersChange}
        lastMonthLearners={lastMonthLearners}
        totalRevenue={totalRevenue}
        revenueChange={revenueChange}
        lastMonthRevenue={lastMonthRevenue}
        isLoading={isLoading}
      />

      {/* 3. Middle Section: Performance Bar Chart (2/3) + Target Growth Radial Gauge (1/3) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-8">
          <PerformanceOverviewChart
            monthlyData={monthlyChartData}
            isLoading={isLoading}
          />
        </div>
        <div className="lg:col-span-4">
          <GrowthGaugeCard
            percentage={growthGaugeData.percentage}
            label={growthGaugeData.label}
            totalSales={growthGaugeData.totalSales}
            salesChange={growthGaugeData.salesChange}
            totalRevenue={growthGaugeData.totalRevenue}
            revenueChange={growthGaugeData.revenueChange}
            isLoading={isLoading}
          />
        </div>
      </div>

      {/* 5. Link Banner to Dedicated Payments History */}
      <div className="p-5 rounded-3xl bg-gradient-to-r from-slate-900 to-[#1e293b] border border-slate-800 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-[#5B8267]/20 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#b5dec0] border border-transparent dark:border-[#7da78c]/45 flex items-center justify-center shrink-0">
            <Receipt className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">
              Quản lý Lịch sử Thanh toán & Giao dịch VNPay
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Xem chi tiết toàn bộ hóa đơn của học viên ({successfulPayments.length} đơn thành công), mã giao dịch VNPay và trạng thái kích hoạt gói học.
            </p>
          </div>
        </div>

        <Link
          href="/admin/payments"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#5B8267] hover:bg-[#4a6b54] text-white text-xs font-semibold shadow-md shadow-[#5B8267]/25 transition-all whitespace-nowrap self-start sm:self-auto"
        >
          <span>Đi đến Lịch sử thanh toán</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* 5. Revenue by Tier Breakdown Table with Real Plan Distribution */}
      <RevenueByTierTable
        tiersBreakdown={tiersBreakdown}
        isLoading={isLoading}
      />
    </div>
  );
}

