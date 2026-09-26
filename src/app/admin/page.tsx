"use client";

import React from "react";
import { AnalyticsHeader } from "@/components/admin/analytics/analytics-header";
import { AnalyticsKpiRow } from "@/components/admin/analytics/analytics-kpi-row";
import { PerformanceOverviewChart } from "@/components/admin/analytics/performance-overview-chart";
import { GrowthGaugeCard } from "@/components/admin/analytics/growth-gauge-card";
import { RecentOrdersTable } from "@/components/admin/analytics/recent-orders-table";

export default function AdminDashboardPage() {
  return (
    <div className="space-y-6 pb-12 animate-fadeIn max-w-[1400px] mx-auto">
      {/* 1. Dashboard Header */}
      <AnalyticsHeader />

      {/* 2. Top 4 Metric KPI Cards with Featured Green Gradient Card */}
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

      {/* 4. Bottom Section: Recent Orders Table */}
      <RecentOrdersTable />
    </div>
  );
}
