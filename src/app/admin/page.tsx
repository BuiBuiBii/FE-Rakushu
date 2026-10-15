"use client";

import React from "react";
import Link from "next/link";
import { Receipt, ArrowRight } from "lucide-react";
import { AnalyticsHeader } from "@/components/admin/analytics/analytics-header";
import { AnalyticsKpiRow } from "@/components/admin/analytics/analytics-kpi-row";
import { PerformanceOverviewChart } from "@/components/admin/analytics/performance-overview-chart";
import { GrowthGaugeCard } from "@/components/admin/analytics/growth-gauge-card";
import { RevenueByTierTable } from "@/components/admin/analytics/revenue-by-tier-table";
import { MOCK_TIER_REVENUE_BREAKDOWN } from "@/services/admin-analytics-data";

export default function AdminDashboardPage() {
  return (
    <div className="space-y-6 pb-12 animate-fadeIn max-w-[1400px] mx-auto">
      {/* 1. Dashboard Header */}
      <AnalyticsHeader />

      {/* 2. Top Metric KPI Cards */}
      <AnalyticsKpiRow />

      {/* 3. Middle Section: Performance Bar Chart (2/3) + Target Growth Radial Gauge (1/3) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-8">
          <PerformanceOverviewChart />
        </div>
        <div className="lg:col-span-4">
          <GrowthGaugeCard />
        </div>
      </div>

      {/* 4. Link Banner to Dedicated Payments History */}
      <div className="p-5 rounded-3xl bg-gradient-to-r from-slate-900 to-[#1e293b] border border-slate-800 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-[#5B8267]/20 text-[#5B8267] flex items-center justify-center shrink-0">
            <Receipt className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">
              Quản lý Lịch sử Thanh toán & Giao dịch VNPay
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Xem chi tiết toàn bộ hóa đơn của học viên, mã giao dịch VNPay và trạng thái kích hoạt gói học.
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

      {/* 5. Revenue by Tier Breakdown Table */}
      <RevenueByTierTable tiersBreakdown={MOCK_TIER_REVENUE_BREAKDOWN} />
    </div>
  );
}
