"use client";

import React from "react";
import { Sparkles, UserCheck } from "lucide-react";
import { BankQuestionSourceType, BankQuestionStatus } from "@/types/srs-api";
import { normalizeBankQuestionSourceType } from "@/api/srs.api";
import { cn } from "@/lib/utils";

interface QuestionSourceBadgeProps {
  sourceType?: BankQuestionSourceType | string | number | null;
  fallbackStatus?: BankQuestionStatus | string | number | null;
  size?: "sm" | "md";
  className?: string;
}

export function QuestionSourceBadge({
  sourceType,
  fallbackStatus,
  size = "sm",
  className,
}: QuestionSourceBadgeProps) {
  const resolved = normalizeBankQuestionSourceType(sourceType, fallbackStatus);
  const isAi = resolved === "Ai";

  const sizeClass =
    size === "md"
      ? "gap-1.5 px-3 py-1 rounded-full text-xs"
      : "gap-1 px-1.5 py-0.5 rounded-md text-[10.5px]";
  const iconClass = size === "md" ? "w-3.5 h-3.5 shrink-0" : "w-3 h-3 shrink-0";

  if (isAi) {
    return (
      <span
        title="Câu hỏi được khởi tạo tự động bởi AI"
        className={cn(
          "inline-flex items-center font-semibold border whitespace-nowrap shrink-0",
          "bg-indigo-50 text-indigo-700 border-indigo-200/80 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800/70",
          sizeClass,
          className
        )}
      >
        <Sparkles className={iconClass} />
        <span>{size === "md" ? "Nguồn: AI tạo" : "AI tạo"}</span>
      </span>
    );
  }

  return (
    <span
      title="Câu hỏi do Giám tuyển (Curator) biên soạn"
      className={cn(
        "inline-flex items-center font-semibold border whitespace-nowrap shrink-0",
        "bg-sky-50 text-sky-700 border-sky-200/80 dark:bg-sky-950/45 dark:text-sky-300 dark:border-sky-800/70",
        sizeClass,
        className
      )}
    >
      <UserCheck className={iconClass} />
      <span>{size === "md" ? "Nguồn: Curator" : "Curator"}</span>
    </span>
  );
}
