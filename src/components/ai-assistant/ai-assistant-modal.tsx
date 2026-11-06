"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  Calendar,
  MoreHorizontal,
  Mic,
  Paperclip,
  Smile,
  ArrowUp,
  X,
  RotateCcw,
  Volume2,
  CheckCheck,
} from "lucide-react";
import { AiAssistantOrb } from "./ai-assistant-orb";

export interface ChatMessage {
  id: string;
  sender: "ai" | "user";
  text: string;
  subText?: string;
  time: string;
}

interface AiAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const DEFAULT_MESSAGES: ChatMessage[] = [
  {
    id: "msg-1",
    sender: "ai",
    text: "Chào bạn, bạn đã sẵn sàng cho buổi học hôm nay chưa?",
    subText: "Hôm nay có nhiều nội dung hữu ích dành cho bạn.",
    time: "08:05",
  },
  {
    id: "msg-2",
    sender: "user",
    text: "Tôi đã sẵn sàng và rất hào hứng bắt đầu",
    time: "08:06",
  },
  {
    id: "msg-3",
    sender: "user",
    text: "Bạn có thể gửi cho tôi bài luyện tập mới không?",
    time: "08:06",
  },
  {
    id: "msg-4",
    sender: "user",
    text: "Cảm ơn bạn!",
    time: "08:07",
  },
];

const SUGGESTED_REPLIES = [
  "Giải thích ngữ pháp bài vừa học",
  "Luyện phát âm câu tiếng Nhật",
  "Ôn tập từ vựng hôm nay",
  "Gợi ý video luyện nghe phù hợp",
];

export function AiAssistantModal({ isOpen, onClose }: AiAssistantModalProps) {
  const [messages, setMessages] = useState<ChatMessage[]>(DEFAULT_MESSAGES);
  const [inputValue, setInputValue] = useState("");
  const [isAiTyping, setIsAiTyping] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        inputRef.current?.focus();
      }, 150);
    }
  }, [isOpen]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isAiTyping]);

  if (!isOpen) return null;

  const handleSendMessage = (textToSend?: string) => {
    const text = (textToSend || inputValue).trim();
    if (!text) return;

    const currentTime = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: "user",
      text,
      time: currentTime,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputValue("");
    setIsAiTyping(true);

    // AI smart friendly response for language learner (no technical terms, no emojis)
    setTimeout(() => {
      let replyText = "Tôi đã ghi nhận câu hỏi của bạn. Hãy cùng nhau luyện tập từng bước nhé.";
      const lower = text.toLowerCase();

      if (lower.includes("ngữ pháp") || lower.includes("bài vừa học")) {
        replyText =
          "Về ngữ pháp trong bài học vừa rồi, điểm mấu chốt là cách kết nối trợ từ và thể điều kiện. Bạn có muốn xem lại ví dụ cụ thể trong câu không?";
      } else if (lower.includes("phát âm") || lower.includes("nói")) {
        replyText =
          "Để luyện phát âm tự nhiên, bạn hãy thử bấm nghe lại từng câu thoại theo tốc độ vừa phải và nhại lại ngữ điệu của nhân vật trong video nhé.";
      } else if (lower.includes("từ vựng") || lower.includes("ôn tập")) {
        replyText =
          "Hôm nay bạn đã tích lũy thêm các từ mới trong video. Chúng ta có thể mở phần Flashcards để ôn lại ngay bây giờ.";
      } else if (lower.includes("bài luyện tập") || lower.includes("nhiệm vụ") || lower.includes("bài mới")) {
        replyText =
          "Tôi đã chuẩn bị cho bạn một video ngắn với các câu giao tiếp hàng ngày. Bạn có thể bắt đầu ngay khi cảm thấy thuận tiện.";
      } else if (lower.includes("cảm ơn")) {
        replyText =
          "Rất vui được đồng hành cùng bạn. Bất cứ khi nào cần hỗ trợ giải nghĩa câu hay tra từ, bạn cứ nhắn cho tôi nhé.";
      }

      const aiMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        sender: "ai",
        text: replyText,
        time: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      };

      setMessages((prev) => [...prev, aiMsg]);
      setIsAiTyping(false);
    }, 1100);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleResetChat = () => {
    setMessages(DEFAULT_MESSAGES);
    setShowMenu(false);
  };

  const handleToggleVoice = () => {
    setIsRecording((prev) => !prev);
    if (!isRecording) {
      setTimeout(() => {
        setIsRecording(false);
        setInputValue("Hôm nay chúng ta học chủ đề gì?");
      }, 2000);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="AI Assistant"
      className="fixed bottom-6 right-6 z-[9999] w-[92vw] sm:w-[410px] h-[580px] max-h-[85vh] bg-[#fbfbfb] dark:bg-[#121820] rounded-[28px] shadow-2xl border border-slate-200/90 dark:border-slate-800 flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200"
      style={{
        boxShadow:
          "0 24px 60px -12px rgba(15, 23, 42, 0.2), 0 0 0 1px rgba(0, 0, 0, 0.05)",
      }}
    >
      {/* ── Header ── */}
      <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800/80 bg-white/80 dark:bg-[#121820]/80 backdrop-blur-md flex items-center justify-between shrink-0">
        <h2 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">
          AI assistant
        </h2>

        <div className="flex items-center gap-2">
          {/* Today Date Pill */}
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/60 dark:border-slate-700/60">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <span>Hôm nay</span>
          </div>

          {/* More options menu */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowMenu((prev) => !prev)}
              className="w-7 h-7 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              title="Tùy chọn"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>

            {showMenu && (
              <div className="absolute right-0 top-9 w-44 bg-white dark:bg-[#1a222d] rounded-xl shadow-xl border border-slate-200 dark:border-slate-700 py-1 z-20 text-xs">
                <button
                  type="button"
                  onClick={handleResetChat}
                  className="w-full text-left px-3.5 py-2 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-slate-400" />
                  <span>Làm mới đoạn chat</span>
                </button>
              </div>
            )}
          </div>

          {/* Close button */}
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            title="Đóng cửa sổ"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* ── Main Chat Area ── */}
      <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4 scroll-smooth">
        {/* Central Orb & AI Greeting Banner */}
        <div className="flex flex-col items-center justify-center pt-2 pb-3 text-center space-y-3">
          <AiAssistantOrb isSpeaking={isAiTyping} size="md" />

          {/* Greeting text centered as in reference image */}
          <div className="space-y-1 max-w-[300px]">
            <p className="text-sm font-semibold text-slate-900 dark:text-white leading-snug">
              Chào bạn, bạn đã sẵn sàng cho buổi học?
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Hôm nay có nhiều nội dung hữu ích dành cho bạn.
            </p>
          </div>

          {/* Time & Double Check Pill */}
          <div className="inline-flex items-center gap-1.5 text-[11px] text-slate-400 font-mono">
            <span>08:05</span>
            <span className="w-6 h-4 rounded-full bg-[#C75BFF] text-white flex items-center justify-center shadow-xs">
              <CheckCheck className="w-3 h-3 stroke-[2.5]" />
            </span>
          </div>
        </div>

        {/* Message Bubbles Flow */}
        <div className="space-y-2.5 pt-1">
          {messages.slice(1).map((msg) => {
            const isUser = msg.sender === "user";

            return (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  isUser ? "items-end" : "items-start"
                } space-y-1`}
              >
                <div
                  className={`max-w-[85%] px-4 py-2.5 text-xs sm:text-[13px] leading-relaxed transition-all ${
                    isUser
                      ? "bg-white dark:bg-[#1a232f] text-slate-800 dark:text-slate-100 rounded-2xl rounded-tr-xs border border-slate-200/70 dark:border-slate-800 shadow-2xs font-normal"
                      : "bg-[#C75BFF]/10 text-slate-900 dark:text-slate-100 rounded-2xl rounded-tl-xs border border-[#C75BFF]/25 shadow-2xs font-normal"
                  }`}
                >
                  {msg.text}
                  {msg.subText && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                      {msg.subText}
                    </p>
                  )}
                </div>
              </div>
            );
          })}

          {/* AI Typing Indicator */}
          {isAiTyping && (
            <div className="flex items-center gap-1.5 px-3 py-2 bg-white dark:bg-[#1a232f] border border-slate-200/80 dark:border-slate-800 rounded-2xl w-fit shadow-2xs animate-pulse">
              <span className="w-1.5 h-1.5 rounded-full bg-[#C75BFF] animate-bounce" />
              <span className="w-1.5 h-1.5 rounded-full bg-[#C75BFF] animate-bounce [animation-delay:0.2s]" />
              <span className="w-1.5 h-1.5 rounded-full bg-[#C75BFF] animate-bounce [animation-delay:0.4s]" />
              <span className="text-[11px] text-slate-400 ml-1">Đang soạn câu trả lời...</span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* ── Bottom Input Section ── */}
      <div className="p-3.5 bg-transparent border-t border-slate-100 dark:border-slate-800/80 shrink-0">
        <div className="bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-3 space-y-2.5 transition-all focus-within:border-[#C75BFF]/50 focus-within:ring-2 focus-within:ring-[#C75BFF]/10">
          {/* Text Input Row */}
          <div className="relative">
            <input
              ref={inputRef}
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Nhập câu trả lời của bạn..."
              className="w-full bg-transparent text-xs sm:text-[13px] text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
            />
          </div>

          {/* Action Row matching design */}
          <div className="flex items-center justify-between pt-1">
            <div className="flex items-center gap-2">
              {/* Purple Launch Pill Button */}
              <button
                type="button"
                onClick={() => {
                  const randomReply =
                    SUGGESTED_REPLIES[
                      Math.floor(Math.random() * SUGGESTED_REPLIES.length)
                    ];
                  handleSendMessage(randomReply);
                }}
                className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#C75BFF] hover:bg-[#b045e6] text-white shadow-xs transition-all cursor-pointer active:scale-95"
              >
                Gợi ý bài học
              </button>

              {/* Mic Icon */}
              <button
                type="button"
                onClick={handleToggleVoice}
                className={`p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer ${
                  isRecording ? "text-red-500 animate-pulse bg-red-50 dark:bg-red-950/40" : ""
                }`}
                title="Ghi âm giọng nói"
              >
                <Mic className="w-4 h-4" />
              </button>

              {/* Paperclip Icon */}
              <button
                type="button"
                onClick={() => handleSendMessage("Xem tài liệu hướng dẫn học bài này")}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                title="Đính kèm câu hỏi"
              >
                <Paperclip className="w-4 h-4" />
              </button>

              {/* Smile Icon */}
              <button
                type="button"
                onClick={() => handleSendMessage("Tạo câu ví dụ giao tiếp thân thiện")}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                title="Phong cách đối thoại"
              >
                <Smile className="w-4 h-4" />
              </button>
            </div>

            {/* Send Circle Button */}
            <button
              type="button"
              disabled={!inputValue.trim()}
              onClick={() => handleSendMessage()}
              className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 disabled:opacity-40 disabled:hover:bg-slate-100 disabled:cursor-not-allowed hover:bg-[#C75BFF] hover:text-white flex items-center justify-center transition-all cursor-pointer shadow-xs active:scale-95"
              title="Gửi tin nhắn"
            >
              <ArrowUp className="w-4 h-4 stroke-[2.5]" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

