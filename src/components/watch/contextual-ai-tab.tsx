"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  Sparkles,
  ArrowUp,
  Mic,
  Paperclip,
  Smile,
  RotateCcw,
  CheckCheck,
} from "lucide-react";
import { SubtitleItem } from "@/types/watch";
import { AiAssistantOrb } from "@/components/ai-assistant/ai-assistant-orb";

export interface AiChatMessage {
  id: string;
  sender: "ai" | "user";
  text: string;
  subText?: string;
  japaneseContext?: {
    sentence: string;
    reading?: string;
    translation: string;
    notes?: string[];
  };
  time: string;
}

interface ContextualAiTabProps {
  activeSub?: SubtitleItem | null;
  onSeekSubtitle?: (timeInSeconds: number, subtitleId: string) => void;
}

const QUICK_CHIPS = [
  "Phân tích ngữ pháp",
  "Ví dụ tương tự",
  "Giải thích từ vựng",
  "Luyện phát âm",
];

export function ContextualAiTab({
  activeSub,
  onSeekSubtitle,
}: ContextualAiTabProps) {
  const [messages, setMessages] = useState<AiChatMessage[]>([
    {
      id: "msg-init-ai",
      sender: "ai",
      text: "Chào bạn! Tôi là trợ lý AI của Rakushu. Bạn cần tôi giải thích hay luyện tập thêm về nội dung câu thoại này không?",
      subText: "Tôi có thể hỗ trợ phân tích cấu trúc, tra từ vựng và gợi ý các mẫu câu tương tự trong video.",
      time: "08:05",
    },
  ]);
  const [inputValue, setInputValue] = useState("");
  const [isAiTyping, setIsAiTyping] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isAiTyping]);

  const handleSendMessage = (textToSend?: string) => {
    const text = (textToSend || inputValue).trim();
    if (!text) return;

    const currentTime = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });

    const userMsg: AiChatMessage = {
      id: `user-${Date.now()}`,
      sender: "user",
      text,
      time: currentTime,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputValue("");
    setIsAiTyping(true);

    const currentSentence = activeSub?.japanese || "今日は楽しかったです。また明日会いましょう。";
    const currentTranslation = activeSub?.vietnamese || "Hôm nay tôi rất vui. Hẹn gặp lại bạn vào ngày mai nhé.";

    setTimeout(() => {
      const lower = text.toLowerCase();
      let replyText = "Tôi đã ghi nhận nội dung thắc mắc của bạn:";
      let contextData: AiChatMessage["japaneseContext"] | undefined = undefined;

      if (lower.includes("ngữ pháp") || lower.includes("phân tích")) {
        replyText = "Phân tích cấu trúc ngữ pháp trong câu thoại:";
        contextData = {
          sentence: currentSentence,
          translation: currentTranslation,
          notes: [
            "Cấu trúc kết thúc câu thể hiện mức độ lịch sự phù hợp với bối cảnh giao tiếp",
            "Trợ từ liên kết thể hiện vai trò chủ ngữ và mốc thời gian rõ ràng",
          ],
        };
      } else if (lower.includes("ví dụ") || lower.includes("tương tự")) {
        replyText = "Dưới đây là một ví dụ tương tự được dùng thường xuyên:";
        contextData = {
          sentence: "本日の打ち合わせはお疲れ様でした。また来週連絡いたします。",
          translation: "Cảm ơn anh/chị vì buổi trao đổi hôm nay. Tuần sau tôi sẽ liên lạc lại ạ.",
          notes: [
            "お疲れ様でした: Lời chào cảm ơn trang trọng kết thúc công việc trong ngày",
            "連絡いたします: Thể khiêm nhường ngữ thông dụng trong công việc",
          ],
        };
      } else if (lower.includes("từ vựng") || lower.includes("tra từ")) {
        replyText = "Giải thích các từ vựng trọng tâm trong câu:";
        contextData = {
          sentence: currentSentence,
          translation: currentTranslation,
          notes: activeSub?.learningUnits && activeSub.learningUnits.length > 0
            ? activeSub.learningUnits.map(
                (lu) => `${lu.expression} (${lu.reading || ""}): ${lu.meaning}`
              )
            : [
                "Từ vựng nòng cốt truyền đạt ý chính của phát ngôn trong bối cảnh",
                "Cách dùng tự nhiên giúp câu thoại nghe mềm mại và chuẩn mực",
              ],
        };
      } else if (
        lower.includes("phát âm") ||
        lower.includes("nói") ||
        lower.includes("đàm thoại")
      ) {
        replyText = "Hướng dẫn luyện nói và ngữ điệu cho câu thoại:";
        contextData = {
          sentence: currentSentence,
          translation: currentTranslation,
          notes: [
            "Chú ý hạ giọng nhẹ ở cuối câu để tạo sắc thái lịch sự tự nhiên",
            "Tập nhại lại ngữ điệu của nhân vật trong video theo tốc độ vừa phải",
          ],
        };
      } else if (lower.includes("cảm ơn")) {
        replyText = "Rất vui được đồng hành cùng bạn. Bạn có thể chọn câu thoại tiếp theo hoặc bấm bất kỳ từ nào để tra cứu thêm nhé.";
      }

      const aiMsg: AiChatMessage = {
        id: `ai-${Date.now()}`,
        sender: "ai",
        text: replyText,
        japaneseContext: contextData,
        time: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      };

      setMessages((prev) => [...prev, aiMsg]);
      setIsAiTyping(false);
    }, 950);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleResetChat = () => {
    setMessages([
      {
        id: "msg-init-ai",
        sender: "ai",
        text: "Chào bạn! Tôi là trợ lý AI của Rakushu. Bạn cần tôi giải thích hay luyện tập thêm về nội dung câu thoại này không?",
        subText: "Tôi có thể hỗ trợ phân tích cấu trúc, tra từ vựng và gợi ý các mẫu câu tương tự trong video.",
        time: "08:05",
      },
    ]);
  };

  const handleToggleVoice = () => {
    setIsRecording((prev) => !prev);
    if (!isRecording) {
      setTimeout(() => {
        setIsRecording(false);
        setInputValue("Phân tích ngữ pháp câu này");
      }, 1600);
    }
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[#fcfcfc] dark:bg-[#111923]">
      {/* ── Chat Messages Scroll Area ── */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 scroll-smooth">
        {/* Central Orb & AI Greeting Banner */}
        <div className="flex flex-col items-center justify-center pt-2 pb-2 text-center space-y-2.5">
          <AiAssistantOrb isSpeaking={isAiTyping} size="md" />

          <div className="space-y-1 max-w-[320px]">
            <p className="text-sm font-semibold text-slate-900 dark:text-white leading-snug">
              Chào bạn! Tôi là trợ lý AI của Rakushu.
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Bạn cần tôi giải thích hay luyện tập thêm về nội dung câu thoại này không?
            </p>
          </div>

          <div className="inline-flex items-center gap-1.5 text-[11px] text-slate-400 font-mono">
            <span>08:05</span>
            <span className="w-6 h-4 rounded-full bg-[#5B8267] text-white flex items-center justify-center shadow-xs">
              <CheckCheck className="w-3 h-3 stroke-[2.5]" />
            </span>
          </div>
        </div>

        {/* Messages Stream */}
        <div className="space-y-3 pt-1">
          {messages.slice(1).map((msg) => {
            const isUser = msg.sender === "user";

            return (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  isUser ? "items-end" : "items-start"
                } space-y-1`}
              >
                {!isUser && (
                  <div className="flex items-center gap-1.5 text-[#5B8267] font-semibold text-[11px] px-1">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Trợ lý AI Rakushu</span>
                  </div>
                )}

                <div
                  className={`max-w-[90%] px-4 py-2.5 text-xs sm:text-[13px] leading-relaxed transition-all ${
                    isUser
                      ? "bg-white dark:bg-[#1a232f] text-slate-800 dark:text-slate-100 rounded-2xl rounded-tr-xs border border-slate-200/80 dark:border-slate-800 shadow-2xs font-normal"
                      : "bg-slate-100/90 dark:bg-[#16202c] text-slate-800 dark:text-slate-100 rounded-2xl rounded-tl-xs border border-slate-200/70 dark:border-slate-800 shadow-2xs font-normal space-y-2"
                  }`}
                >
                  <p>{msg.text}</p>
                  {msg.subText && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {msg.subText}
                    </p>
                  )}

                  {msg.japaneseContext && (
                    <div className="p-2.5 bg-[#5B8267]/10 dark:bg-[#5B8267]/15 border border-[#5B8267]/25 rounded-xl text-xs space-y-1.5 mt-2">
                      <p className="font-semibold text-[#5B8267] dark:text-[#7ba989] text-[10.5px] uppercase tracking-wider">
                        • NỘI DUNG PHÂN TÍCH
                      </p>
                      <p className="text-slate-900 dark:text-white font-japanese font-medium text-sm leading-snug">
                        {msg.japaneseContext.sentence}
                      </p>
                      <p className="text-slate-600 dark:text-slate-400 text-[11px] italic">
                        {msg.japaneseContext.translation}
                      </p>

                      {msg.japaneseContext.notes && msg.japaneseContext.notes.length > 0 && (
                        <div className="pt-1.5 border-t border-[#5B8267]/15 space-y-1 text-[11px] text-slate-700 dark:text-slate-300">
                          {msg.japaneseContext.notes.map((note, idx) => (
                            <p key={idx} className="leading-snug">
                              {note}
                            </p>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {/* AI Typing Indicator */}
          {isAiTyping && (
            <div className="flex items-center gap-1.5 px-3 py-2 bg-white dark:bg-[#1a232f] border border-slate-200/80 dark:border-slate-800 rounded-2xl w-fit shadow-2xs animate-pulse">
              <span className="w-1.5 h-1.5 rounded-full bg-[#5B8267] animate-bounce" />
              <span className="w-1.5 h-1.5 rounded-full bg-[#5B8267] animate-bounce [animation-delay:0.2s]" />
              <span className="w-1.5 h-1.5 rounded-full bg-[#5B8267] animate-bounce [animation-delay:0.4s]" />
              <span className="text-[11px] text-slate-400 ml-1">Đang soạn câu trả lời...</span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* ── Bottom Input Section ── */}
      <div className="p-3 bg-transparent border-t border-slate-100 dark:border-slate-800/80 shrink-0 space-y-2">
        {/* Quick Suggestion Chips */}
        <div className="flex items-center justify-between gap-1 overflow-x-auto no-scrollbar px-1">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {QUICK_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => handleSendMessage(chip)}
                className="px-2.5 py-1 text-[11px] bg-slate-100 dark:bg-slate-800/80 hover:bg-[#5B8267]/10 hover:text-[#5B8267] dark:hover:bg-[#5B8267]/20 dark:hover:text-[#7ba989] text-slate-600 dark:text-slate-300 rounded-full whitespace-nowrap transition-colors border border-slate-200/60 dark:border-slate-700/60 cursor-pointer font-medium"
              >
                {chip}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleResetChat}
            className="p-1 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
            title="Làm mới đoạn chat"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Input Card Container */}
        <div className="bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-3 space-y-2.5 transition-all focus-within:border-[#5B8267]/60 focus-within:ring-2 focus-within:ring-[#5B8267]/10">
          <div className="relative">
            <input
              ref={inputRef}
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Hỏi AI về câu thoại hoặc bài học..."
              className="w-full bg-transparent text-xs sm:text-[13px] text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between pt-1">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const randomChip =
                    QUICK_CHIPS[Math.floor(Math.random() * QUICK_CHIPS.length)];
                  handleSendMessage(randomChip);
                }}
                className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#5B8267] hover:bg-[#476852] text-white shadow-xs transition-all cursor-pointer active:scale-95"
              >
                Gợi ý câu hỏi
              </button>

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

              <button
                type="button"
                onClick={() => handleSendMessage("Xem thêm điểm ngữ pháp trong câu này")}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                title="Đính kèm câu hỏi"
              >
                <Paperclip className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => handleSendMessage("Cho ví dụ giao tiếp tự nhiên tương tự")}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                title="Phong cách đối thoại"
              >
                <Smile className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={!inputValue.trim()}
              onClick={() => handleSendMessage()}
              className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 disabled:opacity-40 disabled:hover:bg-slate-100 disabled:cursor-not-allowed hover:bg-[#5B8267] hover:text-white flex items-center justify-center transition-all cursor-pointer shadow-xs active:scale-95"
              title="Gửi câu hỏi"
            >
              <ArrowUp className="w-4 h-4 stroke-[2.5]" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
