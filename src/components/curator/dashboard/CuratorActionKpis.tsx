"use client";

import React from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { CuratorActionQueueKpis } from "@/types/curator-dashboard";

interface CuratorActionKpisProps {
  kpis: CuratorActionQueueKpis;
}

export function CuratorActionKpis({ kpis }: CuratorActionKpisProps) {
  const cards = [
    {
      id: "reports",
      title: "Báo cáo lỗi chờ xử lý",
      count: kpis.pendingReportsCount,
      countColor: "text-rose-600 dark:text-rose-400",
      badgeBg:
        "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-900/60",
      topIndicator: "Khẩn cấp",
      subtext: `${kpis.breakdown.reportsPending} Pending · ${kpis.breakdown.reportsInReview} InReview`,
      actionLabel: "Xử lý báo cáo",
      href: "/curator/reports",
      accentBorder: "hover:border-rose-300 dark:hover:border-rose-800",
    },
    {
      id: "videos",
      title: "Video bài giảng chờ duyệt",
      count: kpis.pendingVideosCount,
      countColor: "text-amber-600 dark:text-amber-400",
      badgeBg:
        "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-900/60",
      topIndicator: "Kiểm định ASR",
      subtext: `${kpis.breakdown.videosPending} Pending · ${kpis.breakdown.videosReviewing} Reviewing`,
      actionLabel: "Duyệt video",
      href: "/curator/videos",
      accentBorder: "hover:border-amber-300 dark:hover:border-amber-800",
    },
    {
      id: "questions",
      title: "Câu hỏi Quiz Draft",
      count: kpis.draftQuestionsCount,
      countColor: "text-yellow-600 dark:text-yellow-400",
      badgeBg:
        "bg-yellow-50 dark:bg-yellow-950/40 text-yellow-700 dark:text-yellow-300 border-yellow-200 dark:border-yellow-900/60",
      topIndicator: "Status = 1",
      subtext: "AI sinh chờ thẩm định",
      actionLabel: "Duyệt câu hỏi",
      href: "/curator/question-bank",
      accentBorder: "hover:border-yellow-300 dark:hover:border-yellow-800",
    },
    {
      id: "knowledge",
      title: "Kho Tri thức & Từ điển",
      count: 28,
      countColor: "text-sky-600 dark:text-sky-400",
      badgeBg:
        "bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-900/60",
      topIndicator: "Chờ duyệt",
      subtext: "Từ vựng mới chờ duyệt vào từ điển",
      actionLabel: "Mở Kho tri thức",
      href: "/curator/knowledge",
      accentBorder: "hover:border-sky-300 dark:hover:border-sky-800",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      {cards.map((card) => {
        return (
          <div
            key={card.id}
            className={`group flex flex-col justify-between p-3.5 sm:p-4 rounded-xl bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 shadow-2xs hover:shadow-xs transition-all duration-200 ${card.accentBorder}`}
          >
            {/* Header Thẻ: Tiêu đề + Indicator (Đã bỏ hoàn toàn Icon to) */}
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-1.5">
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide truncate">
                  {card.title}
                </span>
                <span
                  className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold border shrink-0 ${card.badgeBg}`}
                >
                  {card.topIndicator}
                </span>
              </div>

              {/* Con số to nổi bật */}
              <div className="flex items-baseline gap-1.5 pt-0.5">
                <span
                  className={`text-2xl sm:text-3xl font-extrabold tracking-tight font-mono ${card.countColor}`}
                >
                  {card.count.toLocaleString("vi-VN")}
                </span>
                <span className="text-[11px] text-slate-400 dark:text-slate-500 font-medium">
                  việc
                </span>
              </div>
            </div>

            {/* Footer Thẻ: Subtext + Nút điều hướng tinh gọn */}
            <div className="pt-2.5 mt-2.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2">
              <p
                className="text-[11px] text-slate-500 dark:text-slate-400 truncate"
                title={card.subtext}
              >
                {card.subtext}
              </p>
              <Link
                href={card.href}
                className="inline-flex items-center gap-0.5 text-xs font-bold text-[#5B8267] dark:text-[#7da78c] hover:text-[#476852] dark:hover:text-emerald-400 transition-colors whitespace-nowrap shrink-0 group-hover:translate-x-0.5 duration-150"
              >
                <span>{card.actionLabel}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        );
      })}
    </div>
  );
}
