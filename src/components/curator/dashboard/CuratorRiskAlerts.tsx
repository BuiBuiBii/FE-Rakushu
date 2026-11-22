"use client";

import React from "react";
import Link from "next/link";
import { AlertTriangle, AlertCircle, ArrowUpRight, Sparkles } from "lucide-react";
import { ReportCategorySummary } from "@/types/curator-dashboard";

interface CuratorRiskAlertsProps {
  issueCategories: ReportCategorySummary[];
  lowConfidenceUnitsCount: number;
}

export function CuratorRiskAlerts({
  issueCategories,
  lowConfidenceUnitsCount,
}: CuratorRiskAlertsProps) {
  const overThresholdIssues = issueCategories.filter((cat) => cat.isOverThreshold);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
      {/* 1. Hộp Cảnh báo Vượt ngưỡng (Grounded in curation.issue_categories) */}
      {overThresholdIssues.length > 0 ? (
        overThresholdIssues.map((issue) => (
          <div
            key={issue.category}
            className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 p-3 sm:p-3.5 flex items-start gap-3 shadow-2xs"
          >
            <div className="w-7 h-7 rounded-lg bg-rose-100 dark:bg-rose-900/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0 mt-0.5">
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
                Bảng <code className="font-mono text-[10px]">curation.reports</code> (Target: {issue.targetType}) ➔ Cần rà soát gấp!
              </p>
            </div>
            <Link
              href={`/curator/reports?category=${issue.category}`}
              className="shrink-0 self-center px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-colors whitespace-nowrap shadow-xs"
            >
              Rà soát ➔
            </Link>
          </div>
        ))
      ) : (
        <div className="rounded-xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/60 dark:border-emerald-900/40 p-3 flex items-center gap-2.5 text-xs text-emerald-800 dark:text-emerald-300">
          <span className="w-2 h-2 rounded-full bg-emerald-500" />
          <span>Tất cả danh mục báo cáo đều nằm dưới ngưỡng an toàn (curation.issue_categories).</span>
        </div>
      )}

      {/* 2. Hộp Cảnh báo Độ tin cậy AI thấp (Grounded in material.learning_units) */}
      <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 p-3 sm:p-3.5 flex items-start gap-3 shadow-2xs">
        <div className="w-7 h-7 rounded-lg bg-amber-100 dark:bg-amber-900/60 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
          <AlertCircle className="w-4 h-4" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="px-1.5 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-amber-200/80 dark:bg-amber-900/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
              ĐỘ TIN CẬY AI THẤP
            </span>
            <span className="text-[11px] font-mono font-bold text-amber-800 dark:text-amber-400">
              confidence &lt; 0.7
            </span>
          </div>
          <p className="text-xs font-bold text-amber-900 dark:text-amber-100 mt-1">
            Có <span className="text-amber-700 dark:text-amber-300 font-mono text-sm underline">{lowConfidenceUnitsCount} từ vựng</span> (<code className="font-mono text-[10px]">material.learning_units</code>) chưa được thẩm định
          </p>
          <p className="text-[11px] text-amber-700 dark:text-amber-300/90 mt-0.5">
            Mô hình Whisper/GiNZA bóc tách có độ tự tin thấp ➔ Cần kiểm tra để tránh sai lệch ngữ cảnh.
          </p>
        </div>
        <Link
          href="/curator/videos"
          className="shrink-0 self-center px-2.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition-colors whitespace-nowrap shadow-xs inline-flex items-center gap-1"
        >
          <span>Thẩm định</span>
          <ArrowUpRight className="w-3 h-3" />
        </Link>
      </div>
    </div>
  );
}
