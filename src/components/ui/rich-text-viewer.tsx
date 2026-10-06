"use client";

import React, { useMemo } from "react";
import { FileText } from "lucide-react";

export interface RichTextViewerProps {
  content?: string | null;
  emptyText?: string;
  className?: string;
  compact?: boolean;
}

// Simple safety sanitizer to prevent script execution & dangerous protocols
function sanitizeHtml(html: string): string {
  if (!html) return "";
  return html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/on\w+\s*=\s*["'][^"']*["']/gi, "")
    .replace(/javascript:/gi, "#");
}

export function RichTextViewer({
  content,
  emptyText = "Chưa có mô tả chi tiết.",
  className = "",
  compact = false,
}: RichTextViewerProps) {
  const isHtml = useMemo(() => {
    if (!content) return false;
    return /<[a-z][\s\S]*>/i.test(content);
  }, [content]);

  const sanitized = useMemo(() => {
    if (!content || !isHtml) return "";
    return sanitizeHtml(content);
  }, [content, isHtml]);

  const isEmpty = useMemo(() => {
    if (!content) return true;
    const stripped = content.replace(/<[^>]*>/g, "").trim();
    return stripped.length === 0;
  }, [content]);

  // Empty State (DESIGN.md State Completeness)
  if (isEmpty) {
    return (
      <div
        className={`flex items-center gap-2 text-slate-400 dark:text-slate-500 italic select-none ${
          compact ? "text-[11px] py-1" : "text-xs py-2"
        } ${className}`}
      >
        <FileText className="w-3.5 h-3.5 opacity-60 shrink-0" />
        <span>{emptyText}</span>
      </div>
    );
  }

  // HTML Rich Text Render
  if (isHtml) {
    return (
      <div
        className={`rakushu-rich-text ${
          compact ? "text-xs" : "text-xs sm:text-sm"
        } text-slate-700 dark:text-slate-200 leading-relaxed font-sans ${className}`}
        dangerouslySetInnerHTML={{ __html: sanitized }}
      />
    );
  }

  // Plain Text Fallback (with preserved line breaks)
  return (
    <div
      className={`whitespace-pre-line ${
        compact ? "text-xs" : "text-xs sm:text-sm"
      } text-slate-700 dark:text-slate-200 leading-relaxed font-sans ${className}`}
    >
      {content}
    </div>
  );
}
