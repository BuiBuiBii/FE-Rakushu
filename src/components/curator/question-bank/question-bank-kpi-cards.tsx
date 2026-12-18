"use client";

import React from "react";
import type { CuratorQuestionBankSummaryCountsDto } from "@/api/curator-analytics.api";
import { HelpCircle, Film, Headphones, FileText } from "lucide-react";

interface QuestionBankKpiCardsProps {
  stats: CuratorQuestionBankSummaryCountsDto | null;
  isLoading: boolean;
  onRetry: () => void;
  activeTab?: "explorer" | "types";
  onSelectTab?: (tab: "explorer" | "types") => void;
}

const KpiCard: React.FC<{
  title: string;
  value: string | number;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  accent?: boolean;
  onClick?: () => void;
}> = ({ title, value, subtitle, icon: Icon, accent, onClick }) => {
  const isClickable = typeof onClick === "function";
  const content = (
    <>
      <div className="flex items-center justify-between w-full mb-1">
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{title}</span>
        <div
          className={`p-1.5 rounded-lg ${
            accent
              ? "bg-[#5B8267]/10 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#b5dec0]"
              : "bg-slate-100 dark:bg-slate-800 text-slate-400"
          }`}
        >
          <Icon className="w-3.5 h-3.5" />
        </div>
      </div>
      <span className="text-2xl font-bold font-mono tracking-tight text-[#5B8267] dark:text-[#b5dec0]">
        {value}
      </span>
      <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">{subtitle}</span>
    </>
  );

  const cls = `rounded-xl bg-white dark:bg-[#151f28] p-4 border shadow-xs flex flex-col items-start text-left w-full transition-all duration-200 ${
    accent
      ? "border-[#5B8267]/40 ring-1 ring-[#5B8267]/20"
      : "border-slate-200 dark:border-slate-800"
  } ${isClickable ? "cursor-pointer hover:border-[#5B8267]/60" : "hover:border-[#5B8267]/50"}`;

  if (isClickable) {
    return (
      <button type="button" onClick={onClick} className={cls}>
        {content}
      </button>
    );
  }

  return <div className={cls}>{content}</div>;
};

export const QuestionBankKpiCards: React.FC<QuestionBankKpiCardsProps> = ({
  stats,
  isLoading,
  onRetry,
  activeTab = "explorer",
  onSelectTab,
}) => {
  if (!stats && !isLoading) {
    return (
      <p role="alert" className="text-sm text-amber-700 dark:text-amber-300">
        Không tải được thống kê ngân hàng câu hỏi.{" "}
        <button type="button" className="underline" onClick={onRetry}>Thử lại</button>
      </p>
    );
  }
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <KpiCard
        title="Tổng số câu hỏi"
        value={stats?.totalQuestions?.toLocaleString("vi-VN") ?? "—"}
        subtitle={stats ? `${stats.inactiveCount ?? "—"} không hoạt động · ${stats.mediaCount ?? "—"} có media` : "Đang tải…"}
        icon={HelpCircle}
        accent={activeTab === "explorer"}
        onClick={onSelectTab ? () => onSelectTab("explorer") : undefined}
      />
      {/* Thẻ 2: Câu hỏi Video */}
      <KpiCard
        title="Câu hỏi Video"
        value={stats?.withVideoCount?.toLocaleString("vi-VN") ?? "—"}
        subtitle="Điền từ qua video (VIDEO_CLOZE)"
        icon={Film}
      />
      {/* Thẻ 3: Câu hỏi Audio */}
      <KpiCard
        title="Câu hỏi Audio"
        value={stats?.withAudioCount?.toLocaleString("vi-VN") ?? "—"}
        subtitle="Nghe chính tả (AUDIO_DICTATION)"
        icon={Headphones}
      />
      {/* Thẻ 4: Câu hỏi thuần văn bản */}
      <KpiCard
        title="Thuần văn bản"
        value={stats?.textOnlyCount?.toLocaleString("vi-VN") ?? "—"}
        subtitle="Trắc nghiệm & Gõ từ không gắn media"
        icon={FileText}
      />
    </div>
  );
};
