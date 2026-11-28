"use client";

import React, { useMemo } from "react";
import { FileText } from "lucide-react";

export interface RichTextViewerProps {
  content?: string | null;
  emptyText?: string;
  className?: string;
  compact?: boolean;
  stripLinks?: boolean;
}

// Simple safety sanitizer to prevent script execution, dangerous media & dangerous protocols
function sanitizeHtml(html: string, stripLinks: boolean = false): string {
  if (!html) return "";
  let clean = html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, "")
    .replace(/<video\b[^<]*(?:(?!<\/video>)<[^<]*)*<\/video>/gi, "")
    .replace(/<img\b[^>]*>/gi, "")
    .replace(/on\w+\s*=\s*["'][^"']*["']/gi, "")
    .replace(/javascript:/gi, "#");

  if (stripLinks) {
    clean = clean.replace(/<a\b[^>]*>(.*?)<\/a>/gi, "$1");
  }
  return clean;
}

export function RichTextViewer({
  content,
  emptyText = "Chưa có mô tả chi tiết.",
  className = "",
  compact = false,
  stripLinks = false,
}: RichTextViewerProps) {
  const isHtml = useMemo(() => {
    if (!content) return false;
    return /<[a-z][\s\S]*>/i.test(content);
  }, [content]);

  // Supports both standard HTML (from TipTap) and legacy basic Markdown (e.g. **bold**)
  const sanitized = useMemo(() => {
    if (!content) return "";
    if (isHtml) {
      return sanitizeHtml(content, stripLinks);
    }
    // Convert basic markdown tags if present in plain text
    if (/\*\*|~~|<u>|\*|`/.test(content)) {
      const converted = content
        .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
        .replace(/~~([^~]+)~~/g, "<s>$1</s>")
        .replace(/\*([^*]+)\*/g, "<em>$1</em>")
        .replace(/`([^`]+)`/g, "<code>$1</code>");
      return sanitizeHtml(converted, stripLinks);
    }
    return "";
  }, [content, isHtml, stripLinks]);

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

  // HTML or Formatted Rich Text Render
  if (isHtml || sanitized) {
    return (
      <div
        className={`rakushu-rich-text [&_p]:my-1.5 [&_p:first-child]:mt-0 [&_p:last-child]:mb-0 ${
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
