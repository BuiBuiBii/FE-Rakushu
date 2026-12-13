"use client";

import React from "react";
import { BankQuestionStatsDto } from "@/types/srs-api";
import { HelpCircle, Film, Headphones, FileText } from "lucide-react";

interface QuestionBankKpiCardsProps {
  stats: BankQuestionStatsDto;
  isLoading: boolean;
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
      <span className="text-[11px] text-slate-400 mt-1 line-clamp-1">{subtitle}</span>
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
  activeTab = "explorer",
  onSelectTab,
}) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Thẻ 1: Tổng số câu hỏi đang hoạt động */}
      <KpiCard
        title="Tổng số câu hỏi"
        value={isLoading && stats.total === 0 ? "--" : stats.total.toLocaleString()}
        subtitle="Đang hoạt động trong ngân hàng SRS"
        icon={HelpCircle}
        accent={activeTab === "explorer"}
        onClick={onSelectTab ? () => onSelectTab("explorer") : undefined}
      />
      {/* Thẻ 2: Câu hỏi Video */}
      <KpiCard
        title="Câu hỏi Video"
        value={isLoading && stats.total === 0 ? "--" : stats.withVideo.toLocaleString()}
        subtitle="Điền từ qua video (VIDEO_CLOZE)"
        icon={Film}
      />
      {/* Thẻ 3: Câu hỏi Audio */}
      <KpiCard
        title="Câu hỏi Audio"
        value={isLoading && stats.total === 0 ? "--" : stats.withAudio.toLocaleString()}
        subtitle="Nghe chính tả (AUDIO_DICTATION)"
        icon={Headphones}
      />
      {/* Thẻ 4: Câu hỏi thuần văn bản */}
      <KpiCard
        title="Thuần văn bản"
        value={isLoading && stats.total === 0 ? "--" : stats.textOnly.toLocaleString()}
        subtitle="Trắc nghiệm & Gõ từ không gắn media"
        icon={FileText}
      />
    </div>
  );
};
