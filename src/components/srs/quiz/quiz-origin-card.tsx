"use client";

import React from "react";
import { Video, Bot, Clock, Sparkles, MessageSquareQuote } from "lucide-react";
import { QuizOriginContext, QuizOriginType } from "@/types/srs";

interface QuizOriginCardProps {
  originType: QuizOriginType;
  context: QuizOriginContext;
}

export function QuizOriginCard({ originType, context }: QuizOriginCardProps) {
  const isAiQa = originType === "ai_qa";

  return (
    <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/70 dark:bg-slate-900/60 backdrop-blur-sm p-3 sm:p-3.5 shadow-sm shrink-0">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 pb-2 border-b border-slate-100 dark:border-slate-800/80">
        {/* Origin Badge */}
        <div className="flex items-center gap-2">
          {isAiQa ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-50 text-purple-700 dark:bg-purple-950/40 dark:text-purple-300 border border-purple-200/60 dark:border-purple-800/40">
              <Bot className="w-3.5 h-3.5 text-purple-500" />
              <span>Tạo từ lịch sử hỏi đáp cùng AI khi xem Video</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#5B8267]/10 text-[#5B8267] dark:bg-emerald-950/40 dark:text-emerald-400 border border-[#5B8267]/20">
              <Video className="w-3.5 h-3.5 text-[#5B8267]" />
              <span>Cụm từ bạn đã lưu khi xem Video</span>
            </span>
          )}
        </div>

        {/* Video Clip Metadata */}
        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span className="font-semibold text-slate-700 dark:text-slate-300 truncate max-w-[220px]">
            {context.videoTitle}
          </span>
          <span className="inline-flex items-center gap-1 font-mono text-[11px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
            <Clock className="w-3 h-3" />
            {context.timestamp}
          </span>
        </div>
      </div>

      {/* Context Details */}
      <div className="pt-2">
        {isAiQa ? (
          <div className="space-y-1.5">
            <div className="flex items-start gap-2 text-xs">
              <MessageSquareQuote className="w-4 h-4 text-purple-500 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold text-slate-700 dark:text-slate-200">Câu hỏi bạn từng gửi AI: </span>
                <span className="italic text-slate-600 dark:text-slate-300">"{context.aiUserQuery}"</span>
              </div>
            </div>
            {context.aiSummaryExplanation && (
              <div className="text-[11px] text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/40 p-2 rounded-xl border border-slate-100 dark:border-slate-800">
                <span className="font-semibold text-[#5B8267] dark:text-emerald-400">💡 Gợi nhớ từ AI: </span>
                {context.aiSummaryExplanation}
              </div>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-2.5">
            <div className="text-xs text-slate-500 dark:text-slate-400">Câu thoại gốc:</div>
            <div className="text-sm font-bold text-slate-900 dark:text-white bg-[#5B8267]/10 dark:bg-emerald-950/30 px-2.5 py-0.5 rounded-lg border border-[#5B8267]/20">
              {context.savedText}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
