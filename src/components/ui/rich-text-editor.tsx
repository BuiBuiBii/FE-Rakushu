"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Strikethrough,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Quote,
  Code,
  Link2,
  Unlink,
  RemoveFormatting,
  Undo2,
  Redo2,
} from "lucide-react";

export interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  minHeight?: string;
  maxHeight?: string;
  disabled?: boolean;
  className?: string;
  compact?: boolean;
  disableLinks?: boolean;
}

export function RichTextEditor({
  value,
  onChange,
  placeholder = "Nhập nội dung mô tả chi tiết...",
  minHeight = "110px",
  maxHeight = "360px",
  disabled = false,
  className = "",
  compact = false,
  disableLinks = false,
}: RichTextEditorProps) {
  const [isMounted, setIsMounted] = useState(false);
  const [showLinkInput, setShowLinkInput] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");

  const editor = useEditor({
    immediatelyRender: false,
    editable: !disabled,
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [2, 3],
        },
        bulletList: {
          keepMarks: true,
          keepAttributes: false,
        },
        orderedList: {
          keepMarks: true,
          keepAttributes: false,
        },
      }),
      Underline,
      ...(disableLinks
        ? []
        : [
            Link.configure({
              openOnClick: false,
              HTMLAttributes: {
                class:
                  "text-[#5B8267] underline underline-offset-2 hover:text-[#476852] cursor-pointer",
                target: "_blank",
                rel: "noopener noreferrer",
              },
            }),
          ]),
      Placeholder.configure({
        placeholder,
        emptyEditorClass: "is-editor-empty",
      }),
    ],
    content: value || "",
    onUpdate: ({ editor: ed }) => {
      const html = ed.getHTML();
      // If editor contains only empty paragraph, treat as empty string
      if (ed.isEmpty || html === "<p></p>") {
        onChange("");
      } else {
        onChange(html);
      }
    },
    editorProps: {
      attributes: {
        class:
          "outline-none focus:outline-none w-full text-xs sm:text-sm text-slate-800 dark:text-slate-100 font-sans leading-relaxed selection:bg-[#5B8267]/20",
      },
    },
  });

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Sync external value changes into TipTap (e.g. preset selection, reset form)
  useEffect(() => {
    if (!editor) return;
    const currentHtml = editor.getHTML();
    const normalizedProp = value || "";
    const isCurrentEmpty = editor.isEmpty || currentHtml === "<p></p>";

    if (!normalizedProp && isCurrentEmpty) {
      return;
    }

    if (normalizedProp !== currentHtml) {
      editor.commands.setContent(normalizedProp, { emitUpdate: false });
    }
  }, [value, editor]);

  // Sync disabled state
  useEffect(() => {
    if (editor) {
      editor.setEditable(!disabled);
    }
  }, [disabled, editor]);

  const handleSetLink = useCallback(() => {
    if (!editor) return;
    if (!linkUrl.trim()) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      setShowLinkInput(false);
      return;
    }

    let formattedUrl = linkUrl.trim();
    if (!/^https?:\/\//i.test(formattedUrl) && !formattedUrl.startsWith("/")) {
      formattedUrl = `https://${formattedUrl}`;
    }

    editor.chain().focus().extendMarkRange("link").setLink({ href: formattedUrl }).run();
    setShowLinkInput(false);
    setLinkUrl("");
  }, [editor, linkUrl]);

  if (!isMounted || !editor) {
    return (
      <div
        className={`w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-[#0e161e] p-3 animate-pulse ${className}`}
        style={{ minHeight }}
      >
        <div className="flex gap-1.5 pb-2 mb-2 border-b border-slate-200/60 dark:border-slate-800">
          <div className="w-6 h-6 rounded-md bg-slate-200 dark:bg-slate-800" />
          <div className="w-6 h-6 rounded-md bg-slate-200 dark:bg-slate-800" />
          <div className="w-6 h-6 rounded-md bg-slate-200 dark:bg-slate-800" />
          <div className="w-6 h-6 rounded-md bg-slate-200 dark:bg-slate-800" />
        </div>
        <div className="space-y-2 pt-1">
          <div className="w-3/4 h-3 rounded bg-slate-200/70 dark:bg-slate-800" />
          <div className="w-1/2 h-3 rounded bg-slate-200/70 dark:bg-slate-800" />
        </div>
      </div>
    );
  }

  const btnBase = compact
    ? "p-1 rounded-md text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors disabled:opacity-30 disabled:pointer-events-none"
    : "p-1.5 rounded-lg text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors disabled:opacity-30 disabled:pointer-events-none";

  const btnActive =
    "bg-[#5B8267]/15 text-[#5B8267] dark:bg-[#5B8267]/25 dark:text-[#7bb08a] font-semibold";

  const iconSize = compact ? "w-3.5 h-3.5" : "w-3.5 h-3.5 sm:w-4 sm:h-4";

  return (
    <div
      className={`group w-full rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#0e161e] text-slate-800 dark:text-slate-100 shadow-2xs transition-all focus-within:border-[#5B8267] focus-within:ring-2 focus-within:ring-[#5B8267]/20 ${
        disabled ? "opacity-60 pointer-events-none" : ""
      } ${className}`}
    >
      {/* Formatting Toolbar */}
      <div
        className={`flex items-center flex-wrap gap-0.5 border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/80 dark:bg-[#121c26]/60 rounded-t-2xl ${
          compact ? "p-1" : "p-1.5"
        }`}
      >
        {/* Style: Bold, Italic, Underline, Strike */}
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={`${btnBase} ${editor.isActive("bold") ? btnActive : ""}`}
          title="In đậm (Ctrl+B)"
        >
          <Bold className={iconSize} />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={`${btnBase} ${editor.isActive("italic") ? btnActive : ""}`}
          title="In nghiêng (Ctrl+I)"
        >
          <Italic className={iconSize} />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleUnderline().run()}
          className={`${btnBase} ${editor.isActive("underline") ? btnActive : ""}`}
          title="Gạch chân (Ctrl+U)"
        >
          <UnderlineIcon className={iconSize} />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleStrike().run()}
          className={`${btnBase} ${editor.isActive("strike") ? btnActive : ""}`}
          title="Gạch ngang chữ"
        >
          <Strikethrough className={iconSize} />
        </button>

        <span className="w-px h-4 bg-slate-200 dark:bg-slate-700 mx-1" />

        {/* Headings */}
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          className={`${btnBase} ${editor.isActive("heading", { level: 2 }) ? btnActive : ""}`}
          title="Tiêu đề chính (H2)"
        >
          <Heading2 className={iconSize} />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
          className={`${btnBase} ${editor.isActive("heading", { level: 3 }) ? btnActive : ""}`}
          title="Tiêu đề phụ (H3)"
        >
          <Heading3 className={iconSize} />
        </button>

        <span className="w-px h-4 bg-slate-200 dark:bg-slate-700 mx-1" />

        {/* Lists & Quotes */}
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={`${btnBase} ${editor.isActive("bulletList") ? btnActive : ""}`}
          title="Danh sách gạch đầu dòng"
        >
          <List className={iconSize} />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          className={`${btnBase} ${editor.isActive("orderedList") ? btnActive : ""}`}
          title="Danh sách đánh số"
        >
          <ListOrdered className={iconSize} />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          className={`${btnBase} ${editor.isActive("blockquote") ? btnActive : ""}`}
          title="Trích dẫn / Điểm nhấn"
        >
          <Quote className={iconSize} />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleCode().run()}
          className={`${btnBase} ${editor.isActive("code") ? btnActive : ""}`}
          title="Code inline / Từ khóa kỹ thuật"
        >
          <Code className={iconSize} />
        </button>

        {!disableLinks && (
          <>
            <span className="w-px h-4 bg-slate-200 dark:bg-slate-700 mx-1" />

            {/* Links */}
            <button
              type="button"
              onClick={() => {
                if (editor.isActive("link")) {
                  editor.chain().focus().unsetLink().run();
                } else {
                  setLinkUrl(editor.getAttributes("link").href || "");
                  setShowLinkInput((prev) => !prev);
                }
              }}
              className={`${btnBase} ${editor.isActive("link") ? btnActive : ""}`}
              title={editor.isActive("link") ? "Xóa liên kết" : "Chèn liên kết URL"}
            >
              {editor.isActive("link") ? (
                <Unlink className={iconSize} />
              ) : (
                <Link2 className={iconSize} />
              )}
            </button>
          </>
        )}

        <button
          type="button"
          onClick={() => editor.chain().focus().unsetAllMarks().clearNodes().run()}
          className={btnBase}
          title="Xóa mọi định dạng (Clear formatting)"
        >
          <RemoveFormatting className={iconSize} />
        </button>

        <div className="ml-auto flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => editor.chain().focus().undo().run()}
            disabled={!editor.can().undo()}
            className={btnBase}
            title="Hoàn tác (Ctrl+Z)"
          >
            <Undo2 className={iconSize} />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().redo().run()}
            disabled={!editor.can().redo()}
            className={btnBase}
            title="Làm lại (Ctrl+Y)"
          >
            <Redo2 className={iconSize} />
          </button>
        </div>
      </div>

      {/* Inline Link Prompt Modal/Row */}
      {!disableLinks && showLinkInput && (
        <div className="flex items-center gap-2 p-2 bg-slate-100/90 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 animate-fadeIn">
          <input
            type="url"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleSetLink();
              } else if (e.key === "Escape") {
                setShowLinkInput(false);
              }
            }}
            placeholder="Nhập đường dẫn (https://...)"
            className="flex-1 px-2.5 py-1 text-xs rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#0e161e] text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#5B8267]"
            autoFocus
          />
          <button
            type="button"
            onClick={handleSetLink}
            className="px-3 py-1 text-xs font-semibold rounded-lg bg-[#5B8267] text-white hover:bg-[#476852] transition-colors"
          >
            Lưu link
          </button>
          <button
            type="button"
            onClick={() => setShowLinkInput(false)}
            className="px-2.5 py-1 text-xs text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
          >
            Đóng
          </button>
        </div>
      )}

      {/* Editable Content Area */}
      <div
        className={`rakushu-rich-text rakushu-editor-content p-3 sm:p-3.5 overflow-y-auto cursor-text ${
          compact ? "text-xs" : "text-xs sm:text-sm"
        }`}
        style={{ minHeight, maxHeight }}
        onClick={() => {
          if (!editor.isFocused) {
            editor.commands.focus();
          }
        }}
      >
        <EditorContent editor={editor} />
      </div>

      {/* Footer Meta: Character Count */}
      <div className="flex items-center justify-between px-3 py-1.5 border-t border-slate-100 dark:border-slate-800/60 text-[10px] text-slate-400 select-none">
        <span className="italic">
          {disableLinks
            ? "Định dạng hỗ trợ: In đậm, In nghiêng, Gạch chân, Gạch ngang, Tiêu đề, Danh sách, Trích dẫn, Code"
            : "Định dạng hỗ trợ: Bold, Italic, List, Heading, Link, Quote"}
        </span>
        <span>{editor.getText().length} ký tự</span>
      </div>
    </div>
  );
}
