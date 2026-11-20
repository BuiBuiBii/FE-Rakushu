"use client";

import React from "react";
import { BankQuestionStatsDto } from "@/types/srs-api";
import { HelpCircle, Clock, CheckCircle2, Film } from "lucide-react";

interface QuestionBankKpiCardsProps {
  stats: BankQuestionStatsDto;
  isLoading: boolean;
}

const KpiCard: React.FC<{
  title: string;
  value: string | number;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  accent?: boolean;
}> = ({ title, value, subtitle, icon: Icon, accent }) => (
  <div
    className={`rounded-xl bg-white dark:bg-[#151f28] p-4 border shadow-xs flex flex-col items-start transition-all duration-200 hover:border-[#5B8267]/50 ${
      accent
        ? "border-[#5B8267]/40 ring-1 ring-[#5B8267]/20"
        : "border-slate-200 dark:border-slate-800"
    }`}
  >
    <div className="flex items-center justify-between w-full mb-1">
      <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{title}</span>
      <div className={`p-1.5 rounded-lg ${accent ? "bg-[#5B8267]/10 text-[#5B8267]" : "bg-slate-100 dark:bg-slate-800 text-slate-400"}`}>
        <Icon className="w-3.5 h-3.5" />
      </div>
    </div>
    <span className="text-2xl font-bold font-mono text-[#5B8267] dark:text-[#7ba989] tracking-tight">{value}</span>
    <span className="text-[11px] text-slate-400 mt-1 line-clamp-1">{subtitle}</span>
  </div>
);

export const QuestionBankKpiCards: React.FC<QuestionBankKpiCardsProps> = ({
  stats,
  isLoading,
}) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Thẻ 1: Tổng câu hỏi */}
      <KpiCard
        title="Tổng số câu hỏi"
        value={isLoading && stats.total === 0 ? "--" : stats.total.toLocaleString()}
        subtitle="Toàn bộ trong ngân hàng SRS"
        icon={HelpCircle}
        accent
      />
      {/* Thẻ 2: Câu hỏi chờ duyệt (Draft) */}
      <KpiCard
        title="Chờ kiểm duyệt"
        value={isLoading && stats.total === 0 ? "--" : stats.draft.toLocaleString()}
        subtitle="Câu hỏi nháp AI sinh cần duyệt"
        icon={Clock}
      />
      {/* Thẻ 3: Đã phê duyệt (Published) */}
      <KpiCard
        title="Đã phê duyệt"
        value={isLoading && stats.total === 0 ? "--" : stats.published.toLocaleString()}
        subtitle="Sẵn sàng cho phiên ôn tập"
        icon={CheckCircle2}
      />
      {/* Thẻ 4: Đa phương thức (Video / Audio / Ảnh) */}
      <KpiCard
        title="Đa phương thức"
        value={isLoading && stats.total === 0 ? "--" : stats.media.toLocaleString()}
        subtitle="Gắn Video, Audio hoặc Ảnh"
        icon={Film}
      />
    </div>
  );
};
