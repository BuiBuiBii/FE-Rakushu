"use client";

import React, { useState, useRef, useCallback } from "react";
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Strikethrough,
  Highlighter,
  Code,
  List,
  ListOrdered,
  Quote,
  Eraser,
  Eye,
  Edit3,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { SafeMarkdownView } from "./safe-markdown-view";

export interface BasicMarkdownEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  rows?: number;
  className?: string;
  disabled?: boolean;
}

/**
 * Bộ soạn thảo Rich Text cơ bản (Markdown-based) an toàn:
 * - Tập trung định dạng chữ (Bold, Italic, Underline, Strike, Highlight)
 * - Định dạng cấu trúc (Bullet List, Numbered List, Blockquote, Grammar Tag)
 * - KHÓA HOÀN TOÀN chức năng chèn Link, Ảnh, Video để đảm bảo an toàn tuyệt đối.
 */
export function BasicMarkdownEditor({
  value,
  onChange,
  placeholder = "Nhập nội dung giải thích...",
  rows = 6,
  className,
  disabled = false,
}: BasicMarkdownEditorProps) {
  const [activeTab, setActiveTab] = useState<"write" | "preview">("write");
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  /**
   * Bao quanh đoạn text đang chọn bằng cặp thẻ/ký hiệu prefix và suffix
   * (Ví dụ: **text**, *text*, <u>text</u>)
   */
  const wrapSelection = useCallback(
    (prefix: string, suffix: string = prefix, defaultPlaceholder = "nội dung") => {
      const textarea = textareaRef.current;
      if (!textarea) return;

      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const selectedText = value.slice(start, end);
      const replacement = selectedText
        ? `${prefix}${selectedText}${suffix}`
        : `${prefix}${defaultPlaceholder}${suffix}`;

      const newValue = value.slice(0, start) + replacement + value.slice(end);
      onChange(newValue);

      // Định vị lại con trỏ chuột sau khi chèn
      setTimeout(() => {
        textarea.focus();
        if (selectedText) {
          textarea.setSelectionRange(start + prefix.length, end + prefix.length);
        } else {
          textarea.setSelectionRange(
            start + prefix.length,
            start + prefix.length + defaultPlaceholder.length
          );
        }
      }, 0);
    },
    [value, onChange]
  );

  /**
   * Thêm prefix vào đầu từng dòng của đoạn văn bản đang chọn (hoặc dòng hiện tại)
   * (Ví dụ: - Danh sách, 1. Danh sách số, > Trích dẫn)
   */
  const prefixLines = useCallback(
    (prefixType: "bullet" | "number" | "quote") => {
      const textarea = textareaRef.current;
      if (!textarea) return;

      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;

      // Tìm vị trí bắt đầu của dòng chứa selectionStart
      const lineStart = value.lastIndexOf("\n", start - 1) + 1;
      // Tìm vị trí kết thúc của dòng chứa selectionEnd
      const lineEndIndex = value.indexOf("\n", end);
      const lineEnd = lineEndIndex === -1 ? value.length : lineEndIndex;

      const selectedBlock = value.slice(lineStart, lineEnd);
      const lines = selectedBlock.split("\n");

      let counter = 1;
      const transformedLines = lines.map((l) => {
        const clean = l.replace(/^(\s*)[-*]\s+/, "").replace(/^(\s*)\d+\.\s+/, "").replace(/^>\s?/, "");
        if (prefixType === "bullet") {
          return `- ${clean || "Mục danh sách"}`;
        } else if (prefixType === "number") {
          return `${counter++}. ${clean || "Bước thực hiện"}`;
        } else {
          return `> ${clean || "Câu ví dụ ngữ cảnh"}`;
        }
      });

      const replacement = transformedLines.join("\n");
      const newValue = value.slice(0, lineStart) + replacement + value.slice(lineEnd);
      onChange(newValue);

      setTimeout(() => {
        textarea.focus();
        textarea.setSelectionRange(lineStart, lineStart + replacement.length);
      }, 0);
    },
    [value, onChange]
  );

  /**
   * Xóa toàn bộ ký tự định dạng markdown khỏi đoạn text đang bôi đen
   */
  const clearFormatting = useCallback(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    if (start === end) return;

    const selectedText = value.slice(start, end);
    const cleaned = selectedText
      .replace(/\*\*([^*]+)\*\*/g, "$1")
      .replace(/\*([^*]+)\*/g, "$1")
      .replace(/<u>([^<]+)<\/u>/gi, "$1")
      .replace(/__([^_]+)__/g, "$1")
      .replace(/~~([^~]+)~~/g, "$1")
      .replace(/==([^=]+)==/g, "$1")
      .replace(/<mark>([^<]+)<\/mark>/gi, "$1")
      .replace(/`([^`]+)`/g, "$1")
      .replace(/^(\s*)[-*]\s+/gm, "$1")
      .replace(/^(\s*)\d+\.\s+/gm, "$1")
      .replace(/^>\s?/gm, "");

    const newValue = value.slice(0, start) + cleaned + value.slice(end);
    onChange(newValue);

    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start, start + cleaned.length);
    }, 0);
  }, [value, onChange]);

  /**
   * Xử lý phím tắt chuẩn: Ctrl+B (Bold), Ctrl+I (Italic), Ctrl+U (Underline)
   */
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.ctrlKey || e.metaKey) {
      if (e.key === "b" || e.key === "B") {
        e.preventDefault();
        wrapSelection("**", "**", "in đậm");
      } else if (e.key === "i" || e.key === "I") {
        e.preventDefault();
        wrapSelection("*", "*", "in nghiêng");
      } else if (e.key === "u" || e.key === "U") {
        e.preventDefault();
        wrapSelection("<u>", "</u>", "gạch chân");
      }
    }
  };

  return (
    <div
      className={cn(
        "rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] overflow-hidden focus-within:ring-2 focus-within:ring-[#5B8267]/30 focus-within:border-[#5B8267] transition-all",
        className
      )}
    >
      {/* ── Toolbar Bar ─────────────────────────────────────────────── */}
      <div className="px-3 py-2 border-b border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-[#111923] flex items-center justify-between gap-2 flex-wrap text-slate-600 dark:text-slate-300">
        {/* Nhóm công cụ định dạng (chỉ hiện khi ở tab write) */}
        {activeTab === "write" ? (
          <div className="flex items-center gap-1 flex-wrap">
            <button
              type="button"
              disabled={disabled}
              onClick={() => wrapSelection("**", "**", "từ khóa")}
              className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
              title="In đậm (Ctrl+B)"
            >
              <Bold className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              disabled={disabled}
              onClick={() => wrapSelection("*", "*", "in nghiêng")}
              className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
              title="In nghiêng (Ctrl+I)"
            >
              <Italic className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              disabled={disabled}
              onClick={() => wrapSelection("<u>", "</u>", "gạch chân")}
              className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
              title="Gạch chân (Ctrl+U)"
            >
              <UnderlineIcon className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              disabled={disabled}
              onClick={() => wrapSelection("~~", "~~", "cách dùng sai")}
              className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
              title="Gạch ngang lỗi sai"
            >
              <Strikethrough className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              disabled={disabled}
              onClick={() => wrapSelection("==", "==", "trọng tâm")}
              className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-amber-600 dark:text-amber-400 transition-colors cursor-pointer"
              title="Tô sáng (Highlight)"
            >
              <Highlighter className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              disabled={disabled}
              onClick={() => wrapSelection("`", "`", "V-て + もいい")}
              className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-[#5B8267] dark:text-emerald-400 transition-colors cursor-pointer"
              title="Công thức / Tag ngữ pháp"
            >
              <Code className="w-3.5 h-3.5" />
            </button>

            <div className="w-px h-4 bg-slate-200 dark:bg-slate-800 mx-1" />

            <button
              type="button"
              disabled={disabled}
              onClick={() => prefixLines("bullet")}
              className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
              title="Danh sách gạch đầu dòng"
            >
              <List className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              disabled={disabled}
              onClick={() => prefixLines("number")}
              className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
              title="Danh sách số thứ tự"
            >
              <ListOrdered className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              disabled={disabled}
              onClick={() => prefixLines("quote")}
              className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
              title="Trích dẫn câu ví dụ (> câu ví dụ)"
            >
              <Quote className="w-3.5 h-3.5" />
            </button>

            <div className="w-px h-4 bg-slate-200 dark:bg-slate-800 mx-1" />

            <button
              type="button"
              disabled={disabled}
              onClick={clearFormatting}
              className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors cursor-pointer"
              title="Xóa định dạng đoạn bôi đen"
            >
              <Eraser className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1.5 py-0.5">
            <Eye className="w-3.5 h-3.5 text-[#5B8267]" />
            <span>Chế độ Xem trước hiển thị thực tế cho Người học</span>
          </div>
        )}

        {/* Nút chuyển đổi Tab Soạn thảo / Xem trước */}
        <div className="flex items-center gap-1 bg-slate-200/70 dark:bg-slate-800 p-0.5 rounded-xl ml-auto shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab("write")}
            className={cn(
              "px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer",
              activeTab === "write"
                ? "bg-white dark:bg-[#151f28] text-slate-900 dark:text-slate-100 shadow-2xs"
                : "text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
            )}
          >
            <Edit3 className="w-3 h-3" />
            <span>Soạn thảo</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("preview")}
            className={cn(
              "px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer",
              activeTab === "preview"
                ? "bg-white dark:bg-[#151f28] text-[#5B8267] dark:text-emerald-400 shadow-2xs"
                : "text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
            )}
          >
            <Eye className="w-3 h-3" />
            <span>Xem trước</span>
          </button>
        </div>
      </div>

      {/* ── Content Area: Textarea vs Preview ───────────────────────── */}
      {activeTab === "write" ? (
        <textarea
          ref={textareaRef}
          rows={rows}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          disabled={disabled}
          className="w-full px-4 py-3 min-h-[160px] text-xs sm:text-sm font-japanese bg-transparent text-slate-800 dark:text-slate-100 focus:outline-none leading-relaxed resize-y placeholder:text-slate-400 dark:placeholder:text-slate-500"
        />
      ) : (
        <div className="p-4 min-h-[160px] bg-slate-50/50 dark:bg-[#111923]/50">
          {value.trim() ? (
            <SafeMarkdownView content={value} />
          ) : (
            <p className="text-xs text-slate-400 dark:text-slate-500 italic">
              Chưa có nội dung để xem trước...
            </p>
          )}
        </div>
      )}

      {/* ── Helper Bar ở chân editor ─────────────────────────────────── */}
      <div className="px-4 py-1.5 border-t border-slate-100 dark:border-slate-800/80 bg-slate-50/40 dark:bg-[#111923]/40 flex items-center justify-between text-[11px] text-slate-400 dark:text-slate-500">
        <span>💡 Phím tắt: Ctrl+B (Đậm), Ctrl+I (Nghiêng), Ctrl+U (Gạch chân)</span>
        <span>{value.length} ký tự</span>
      </div>
    </div>
  );
}
