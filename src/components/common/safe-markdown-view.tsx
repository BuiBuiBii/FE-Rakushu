"use client";

import React, { useMemo } from "react";
import { cn } from "@/lib/utils";

interface SafeMarkdownViewProps {
  content?: string | null;
  className?: string;
}

/**
 * Phân tích và render các cú pháp Markdown cơ bản an toàn cho giáo dục tiếng Nhật:
 * - **in đậm**
 * - *in nghiêng*
 * - <u>gạch chân</u>
 * - ~~gạch ngang~~
 * - ==tô sáng== hoặc <mark>tô sáng</mark>
 * - `công thức / tag`
 * - > trích dẫn
 * - - danh sách chấm / 1. danh sách số
 * 
 * KHÓA HOÀN TOÀN: link (<a>), hình ảnh (<img>), video (<video>/<iframe>) để đảm bảo an toàn tuyệt đối.
 */
export function SafeMarkdownView({ content, className }: SafeMarkdownViewProps) {
  const renderedElements = useMemo(() => {
    if (!content || !content.trim()) return null;

    // Tách văn bản thành các dòng
    const lines = content.split("\n");
    const blocks: React.ReactNode[] = [];

    let currentList: { type: "ul" | "ol"; items: string[] } | null = null;
    let currentQuote: string[] = [];

    const flushList = () => {
      if (currentList) {
        if (currentList.type === "ul") {
          blocks.push(
            <ul
              key={`ul-${blocks.length}`}
              className="list-disc list-inside space-y-1 my-1.5 pl-1.5 text-slate-700 dark:text-slate-300"
            >
              {currentList.items.map((it, idx) => (
                <li key={idx} className="leading-relaxed">
                  {renderInlineMarkdown(it)}
                </li>
              ))}
            </ul>
          );
        } else {
          blocks.push(
            <ol
              key={`ol-${blocks.length}`}
              className="list-decimal list-inside space-y-1 my-1.5 pl-1.5 text-slate-700 dark:text-slate-300 font-medium"
            >
              {currentList.items.map((it, idx) => (
                <li key={idx} className="leading-relaxed">
                  {renderInlineMarkdown(it)}
                </li>
              ))}
            </ol>
          );
        }
        currentList = null;
      }
    };

    const flushQuote = () => {
      if (currentQuote.length > 0) {
        blocks.push(
          <blockquote
            key={`quote-${blocks.length}`}
            className="my-2 pl-3 py-1.5 border-l-3 border-[#5B8267] bg-[#5B8267]/5 dark:bg-[#5B8267]/10 rounded-r-xl text-slate-700 dark:text-slate-300 italic text-xs sm:text-sm"
          >
            {currentQuote.map((lineText, idx) => (
              <p key={idx} className="leading-relaxed">
                {renderInlineMarkdown(lineText)}
              </p>
            ))}
          </blockquote>
        );
        currentQuote = [];
      }
    };

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const trimmed = line.trim();

      // Dòng trống
      if (!trimmed) {
        flushList();
        flushQuote();
        continue;
      }

      // 1. Trích dẫn blockquote: bắt đầu bằng >
      if (trimmed.startsWith(">")) {
        flushList();
        currentQuote.push(trimmed.replace(/^>\s?/, ""));
        continue;
      } else {
        flushQuote();
      }

      // 2. Danh sách không thứ tự (Bullet List): - hoặc *
      const bulletMatch = line.match(/^(\s*)[-*]\s+(.+)$/);
      if (bulletMatch) {
        if (!currentList || currentList.type !== "ul") {
          flushList();
          currentList = { type: "ul", items: [] };
        }
        currentList.items.push(bulletMatch[2]);
        continue;
      }

      // 3. Danh sách có thứ tự (Numbered List): 1. hoặc 2.
      const numberMatch = line.match(/^(\s*)\d+\.\s+(.+)$/);
      if (numberMatch) {
        if (!currentList || currentList.type !== "ol") {
          flushList();
          currentList = { type: "ol", items: [] };
        }
        currentList.items.push(numberMatch[2]);
        continue;
      }

      // Nếu không phải list thì flush list hiện có
      flushList();

      // 4. Đoạn văn thông thường
      blocks.push(
        <p key={`p-${blocks.length}`} className="leading-relaxed my-1">
          {renderInlineMarkdown(line)}
        </p>
      );
    }

    flushList();
    flushQuote();

    return blocks;
  }, [content]);

  if (!content || !content.trim()) {
    return null;
  }

  return (
    <div
      className={cn(
        "font-japanese text-xs sm:text-sm leading-relaxed text-slate-700 dark:text-slate-300 select-text",
        className
      )}
    >
      {renderedElements}
    </div>
  );
}

/**
 * Xử lý các định dạng inline an toàn bên trong một câu/dòng văn bản:
 * Bold: **text**
 * Italic: *text*
 * Underline: <u>text</u> hoặc __text__
 * Strikethrough: ~~text~~
 * Highlight: ==text== hoặc <mark>text</mark>
 * Code tag: `text`
 */
function renderInlineMarkdown(text: string): React.ReactNode {
  // Loại bỏ các thẻ HTML nguy hiểm trước khi xử lý (link, image, video, iframe, script)
  let clean = text
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/<iframe[\s\S]*?>[\s\S]*?<\/iframe>/gi, "")
    .replace(/<video[\s\S]*?>[\s\S]*?<\/video>/gi, "")
    .replace(/<img[\s\S]*?>/gi, "")
    .replace(/<a[\s\S]*?>/gi, "")
    .replace(/<\/a>/gi, "")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1"); // Chuyển markdown link [text](url) thành text thuần

  // Tokenize chuỗi dựa trên các regex pattern
  // Các pattern:
  // 1. `code`
  // 2. **bold**
  // 3. *italic*
  // 4. ~~strike~~
  // 5. ==highlight== hoặc <mark>text</mark>
  // 6. <u>underline</u> hoặc __underline__
  const regex =
    /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|~~[^~]+~~|==[^=]+==|<mark>[^<]+<\/mark>|<u>[^<]+<\/u>|__[^_]+__)/g;

  const parts = clean.split(regex);

  return parts.map((part, index) => {
    if (!part) return null;

    // Inline Code / Grammar tag
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={index}
          className="mx-0.5 px-1.5 py-0.5 rounded-md font-mono text-[11px] sm:text-xs font-bold bg-slate-100 dark:bg-slate-800 text-[#476852] dark:text-emerald-300 border border-slate-200/80 dark:border-slate-700"
        >
          {part.slice(1, -1)}
        </code>
      );
    }

    // Bold **text**
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={index} className="font-bold text-slate-900 dark:text-slate-100">
          {part.slice(2, -2)}
        </strong>
      );
    }

    // Italic *text*
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return (
        <em key={index} className="italic text-slate-800 dark:text-slate-200">
          {part.slice(1, -1)}
        </em>
      );
    }

    // Strikethrough ~~text~~
    if (part.startsWith("~~") && part.endsWith("~~") && part.length > 4) {
      return (
        <s key={index} className="line-through text-slate-400 dark:text-slate-500">
          {part.slice(2, -2)}
        </s>
      );
    }

    // Highlight ==text== hoặc <mark>text</mark>
    if (part.startsWith("==") && part.endsWith("==") && part.length > 4) {
      return (
        <mark
          key={index}
          className="px-1 py-0.5 rounded-sm bg-amber-100 dark:bg-amber-950/70 text-amber-900 dark:text-amber-200 font-medium"
        >
          {part.slice(2, -2)}
        </mark>
      );
    }
    if (part.startsWith("<mark>") && part.endsWith("</mark>") && part.length > 13) {
      return (
        <mark
          key={index}
          className="px-1 py-0.5 rounded-sm bg-amber-100 dark:bg-amber-950/70 text-amber-900 dark:text-amber-200 font-medium"
        >
          {part.slice(6, -7)}
        </mark>
      );
    }

    // Underline <u>text</u> hoặc __text__
    if (part.startsWith("<u>") && part.endsWith("</u>") && part.length > 7) {
      return (
        <u key={index} className="underline underline-offset-3 decoration-[#5B8267]">
          {part.slice(3, -4)}
        </u>
      );
    }
    if (part.startsWith("__") && part.endsWith("__") && part.length > 4) {
      return (
        <u key={index} className="underline underline-offset-3 decoration-[#5B8267]">
          {part.slice(2, -2)}
        </u>
      );
    }

    return part;
  });
}
