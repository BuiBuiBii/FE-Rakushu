"use client";

import React from "react";
import { FileText } from "lucide-react";
import { RichTextViewer } from "@/components/ui/rich-text-viewer";
import { cn } from "@/lib/utils";

interface VideoDescriptionCardProps {
  description?: string | null;
  className?: string;
}

/**
 * Thẻ hiển thị mô tả chi tiết của video bên dưới khung phụ đề
 * (dùng chung cho trang Watch của Learner và Studio của Curator).
 */
export function VideoDescriptionCard({
  description,
  className,
}: VideoDescriptionCardProps) {
  const hasContent = Boolean(description?.replace(/<[^>]*>/g, "").trim());
  if (!hasContent) return null;

  return (
    <div
      className={cn(
        "w-full rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/90 dark:border-slate-800/80 shadow-xs px-4 py-3 select-text",
        className
      )}
    >
      <div className="flex items-start gap-2.5">
        <FileText className="w-4 h-4 text-[#5B8267] dark:text-[#a3c4ad] shrink-0 mt-0.5" />
        <div className="min-w-0 flex-1 space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
            Mô tả
          </span>
          <RichTextViewer content={description} compact />
        </div>
      </div>
    </div>
  );
}
