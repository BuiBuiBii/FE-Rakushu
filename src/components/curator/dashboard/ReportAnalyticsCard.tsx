"use client";

import React from "react";
import Link from "next/link";
import {
  Clock,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileQuestion,
  BookA,
  Video,
} from "lucide-react";
import {
  ReportCategorySummary,
  CuratorDashboardResponse,
} from "@/types/curator-dashboard";

interface ReportAnalyticsCardProps {
  funnel: CuratorDashboardResponse["reportFunnel"];
  avgResolutionHours: number;
  targetDistribution: CuratorDashboardResponse["targetTypeDistribution"];
  issueCategories: ReportCategorySummary[];
}

export function ReportAnalyticsCard({
  funnel,
  avgResolutionHours,
  targetDistribution,
  issueCategories,
}: ReportAnalyticsCardProps) {
  // Lọc các danh mục vượt ngưỡng cảnh báo (currentCount >= threshold)
  const overThresholdIssues = issueCategories.filter((cat) => cat.isOverThreshold);

  return (
    <div className="flex flex-col h-full rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-2xs space-y-4">
      {/* 1. Header Card */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800/80">
        <div>
          <h2 className="text-sm font-bold text-[#2D3436] dark:text-slate-100">
            Phân tích xử lý báo cáo lỗi
          </h2>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Tỷ lệ giải quyết khiếu nại học liệu & phân bổ đối tượng lỗi
          </p>
        </div>
        <Link
          href="/curator/reports"
          className="text-xs font-semibold text-[#5B8267] dark:text-[#7da78c] hover:underline flex items-center gap-1"
        >
          <span>Xem tất cả</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* 2. Cảnh báo vượt ngưỡng (Threshold Alert Box) */}
      {overThresholdIssues.length > 0 && (
        <div className="space-y-2">
          {overThresholdIssues.map((issue) => (
            <div
              key={issue.category}
              className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 p-3 flex items-start gap-3 shadow-2xs"
            >
              <div className="w-7 h-7 rounded-lg bg-rose-100 dark:bg-rose-900/50 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0 mt-0.5">
                <AlertTriangle className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-rose-200/80 dark:bg-rose-900/60 text-rose-800 dark:text-rose-300 border border-rose-300 dark:border-rose-800">
                    BÁO ĐỘNG VƯỢT NGƯỠNG
                  </span>
                  <span className="text-[11px] text-rose-700 dark:text-rose-300 font-mono font-bold">
                    ({issue.currentCount}/{issue.threshold} lỗi)
                  </span>
                </div>
                <p className="text-xs font-bold text-rose-900 dark:text-rose-100 mt-1">
                  Danh mục &quot;{issue.categoryLabel}&quot; đã nhận {issue.currentCount} lỗi (vượt ngưỡng {issue.threshold})
                </p>
                <p className="text-[11px] text-rose-700 dark:text-rose-300 mt-0.5">
                  Đối tượng: <strong className="text-rose-900 dark:text-white font-semibold">{issue.targetType}</strong> ➔ Cần rà soát gấp!
                </p>
              </div>
              <Link
                href={`/curator/reports?category=${issue.category}`}
                className="shrink-0 self-center px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-colors whitespace-nowrap shadow-xs"
              >
                Rà soát ➔
              </Link>
            </div>
          ))}
        </div>
      )}

      {/* 3. Tỷ lệ xử lý khiếu nại (Resolution Funnel) & SLA Box */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-4">
        {/* Funnel Progress (8 cols) */}
        <div className="sm:col-span-8 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800/80 p-3 sm:p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Tiến độ giải quyết khiếu nại
            </span>
            <span className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400">
              {funnel.resolvedPercent}% Hoàn tất
            </span>
          </div>

          {/* Multi-segment progress bar */}
          <div className="h-2.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden flex">
            <div
              style={{ width: `${funnel.resolvedPercent}%` }}
              className="bg-emerald-500 h-full transition-all duration-500"
              title={`Đã giải quyết: ${funnel.resolvedPercent}% (${funnel.resolvedCount})`}
            />
            <div
              style={{ width: `${funnel.inReviewPercent}%` }}
              className="bg-sky-500 h-full transition-all duration-500"
              title={`Đang thẩm định: ${funnel.inReviewPercent}% (${funnel.inReviewCount})`}
            />
            <div
              style={{ width: `${funnel.pendingPercent}%` }}
              className="bg-rose-500 h-full transition-all duration-500"
              title={`Chờ tiếp nhận: ${funnel.pendingPercent}% (${funnel.pendingCount})`}
            />
          </div>

          {/* Legend */}
          <div className="flex flex-wrap items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 pt-1">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
              <span>Resolved: <strong className="text-slate-800 dark:text-slate-200">{funnel.resolvedPercent}%</strong></span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-sky-500 shrink-0" />
              <span>InReview: <strong className="text-slate-800 dark:text-slate-200">{funnel.inReviewPercent}%</strong></span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shrink-0" />
              <span>Pending: <strong className="text-slate-800 dark:text-slate-200">{funnel.pendingPercent}%</strong></span>
            </div>
          </div>
        </div>

        {/* Chỉ số SLA Xử lý trung bình (4 cols) */}
        <div className="sm:col-span-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800/80 p-3 sm:p-3.5 flex flex-col justify-between">
          <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
            <Clock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span className="text-[10px] font-bold uppercase tracking-wider">
              SLA Xử lý
            </span>
          </div>
          <div className="my-1">
            <div className="text-xl sm:text-2xl font-black font-mono text-emerald-700 dark:text-emerald-400">
              {avgResolutionHours.toFixed(1)} <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">giờ</span>
            </div>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight">
              Trung bình / Report
            </p>
          </div>
          <div className="text-[10px] font-medium text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3 shrink-0" />
            <span>Đạt chuẩn (&lt; 6h)</span>
          </div>
        </div>
      </div>

      {/* 4. Phân bổ theo Đối tượng bị lỗi (target_type) */}
      <div className="space-y-2.5 pt-1">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wide">
            Phân bổ đối tượng bị báo lỗi (Target Type)
          </span>
          <span className="text-[11px] text-slate-400">100% khiếu nại</span>
        </div>

        <div className="space-y-2">
          {/* LearningUnit */}
          <div className="rounded-xl bg-slate-50 dark:bg-slate-900/40 border border-slate-200/80 dark:border-slate-800/80 p-2.5 sm:p-3">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <div className="flex items-center gap-1.5">
                <Video className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  LearningUnit <span className="text-slate-500 dark:text-slate-400 font-normal">(Từ vựng trong video)</span>
                </span>
              </div>
              <span className="font-mono font-bold text-sky-600 dark:text-sky-400">
                {targetDistribution.learningUnitPercent}%
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                style={{ width: `${targetDistribution.learningUnitPercent}%` }}
                className="h-full bg-sky-500 rounded-full"
              />
            </div>
          </div>

          {/* BankQuestion */}
          <div className="rounded-xl bg-slate-50 dark:bg-slate-900/40 border border-slate-200/80 dark:border-slate-800/80 p-2.5 sm:p-3">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <div className="flex items-center gap-1.5">
                <FileQuestion className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  BankQuestion <span className="text-slate-500 dark:text-slate-400 font-normal">(Câu hỏi trắc nghiệm SRS)</span>
                </span>
              </div>
              <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                {targetDistribution.bankQuestionPercent}%
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                style={{ width: `${targetDistribution.bankQuestionPercent}%` }}
                className="h-full bg-amber-500 rounded-full"
              />
            </div>
          </div>

          {/* KnowledgeMeaning */}
          <div className="rounded-xl bg-slate-50 dark:bg-slate-900/40 border border-slate-200/80 dark:border-slate-800/80 p-2.5 sm:p-3">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <div className="flex items-center gap-1.5">
                <BookA className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  KnowledgeMeaning <span className="text-slate-500 dark:text-slate-400 font-normal">(Nghĩa từ vựng & Kanji)</span>
                </span>
              </div>
              <span className="font-mono font-bold text-purple-600 dark:text-purple-400">
                {targetDistribution.knowledgeMeaningPercent}%
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                style={{ width: `${targetDistribution.knowledgeMeaningPercent}%` }}
                className="h-full bg-purple-500 rounded-full"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
