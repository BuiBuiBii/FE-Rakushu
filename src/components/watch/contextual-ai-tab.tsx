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
import { AiAssistantOrb, AiAvatar } from "@/components/ai-assistant/ai-assistant-orb";
import {
  generateAiAssistantResponse,
  ChatHistoryItem,
} from "@/services/ai-assistant-mock";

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

// 4 Nhóm câu hỏi mẫu đại diện cho 4 Use Cases
const INITIAL_QUICK_CHIPS = [
  "Tại sao từ 案件 lại dịch là dự án?",
  "Từ かける khác gì めがねをかける?",
  "Câu 行かなきゃ rút gọn từ đâu?",
  "Tại sao phụ đề ghi là 〜てる mà không phải 〜ている?",
  "Trợ từ に trong câu này đóng vai trò gì?",
  "Tại sao Tanaka dùng thể suồng sã với Sato?",
  "Nhân vật đang mỉa mai hay khen thật lòng?",
  "Tóm tắt ngắn gọn nội dung video",
  "Nếu đổi sang kính ngữ (Keigo) thì nói thế nào?",
];

const INITIAL_MESSAGES: AiChatMessage[] = [
  {
    id: "msg-welcome",
    sender: "ai",
    text: "Chào bạn! Tôi là trợ lý AI của Rakushu. Bạn cần tôi so sánh tầng nghĩa của từ, giải mã văn nói đời thực hay phân tích sắc thái nhân vật trong video?",
    subText: "Bạn có thể bấm nhanh các câu hỏi mẫu bên dưới hoặc nhập câu hỏi bất kỳ.",
    time: "08:05",
  },
  {
    id: "msg-demo-user-1",
    sender: "user",
    text: "Tại sao từ 案件 ở đoạn này lại dịch là dự án mà không phải vụ án kiện tụng?",
    time: "08:06",
  },
  {
    id: "msg-demo-ai-1",
    sender: "ai",
    text: "Lý do từ 案件 ở đây được dịch là dự án mà không phải vụ án kiện tụng:",
    japaneseContext: {
      sentence: "新規案件のキックオフミーティングを進めます。",
      reading: "しんきあんけんのキックオフミーティングをすすめます。",
      translation:
        "Chúng ta sẽ tiến hành cuộc họp khởi động cho dự án mới.",
      notes: [
        "Trong văn bản pháp lý cổ, 案件 (Án Kiện) từng dùng để chỉ hồ sơ hoặc vụ việc pháp lý cần phân xử",
        "Trong tiếng Nhật công sở hiện đại và ngành CNTT, 案件 là thuật ngữ tiêu chuẩn để chỉ 'dự án, hợp đồng kinh doanh, hạng mục công việc' (Project / Business Deal)",
        "Dịch là 'dự án' giúp câu văn phản ánh chuẩn xác môi trường làm việc doanh nghiệp",
      ],
    },
    time: "08:06",
  },
  {
    id: "msg-demo-user-2",
    sender: "user",
    text: "Thế còn từ đứng ngay trước nó thì sao?",
    time: "08:07",
  },
  {
    id: "msg-demo-ai-2",
    sender: "ai",
    text: "Xét trong cùng câu thoại, từ đứng liền trước từ 案件 là:",
    japaneseContext: {
      sentence: "新規 (しんき - Shinki)",
      reading: "しんき",
      translation: "Mới, lần đầu tiên triển khai (Âm Hán Việt: TÂN QUY)",
      notes: [
        "新規 (しんき): Thường ghép với các danh từ công việc như 新規案件 (dự án mới), 新規顧客 (khách hàng mới)",
        "Từ đối nghĩa: 既存 (きぞん - Kí Tồn: hiện có, đã tồn tại)",
      ],
    },
    time: "08:07",
  },
];

export function ContextualAiTab({
  activeSub,
  onSeekSubtitle,
}: ContextualAiTabProps) {
  const [messages, setMessages] = useState<AiChatMessage[]>(INITIAL_MESSAGES);
  const [inputValue, setInputValue] = useState("");
  const [isAiTyping, setIsAiTyping] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [activeChips, setActiveChips] = useState<string[]>([
    "Nếu đổi câu lúc nãy sang kính ngữ (Keigo) để nói với sếp thì nói thế nào?",
    "Câu 行かなきゃ thực chất là rút gọn của cấu trúc nào?",
    "Tại sao phụ đề ghi là 〜てる mà không phải 〜ている?",
    "Nhân vật đang mỉa mai hay khen thật lòng?",
  ]);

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

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInputValue("");
    setIsAiTyping(true);

    setTimeout(() => {
      // Gọi Engine Mock thông minh bao phủ trọn vẹn 4 Use Cases
      const historyForMock: ChatHistoryItem[] = nextHistory.map((m) => ({
        id: m.id,
        sender: m.sender,
        text: m.text,
        japaneseContext: m.japaneseContext,
      }));

      const aiResult = generateAiAssistantResponse(
        text,
        historyForMock,
        activeSub
      );

      const aiMsg: AiChatMessage = {
        id: `ai-${Date.now()}`,
        sender: "ai",
        text: aiResult.replyText,
        japaneseContext: aiResult.japaneseContext,
        time: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      };

      setMessages((prev) => [...prev, aiMsg]);
      setIsAiTyping(false);

      // Cập nhật gợi ý câu hỏi nối tiếp linh hoạt
      if (
        aiResult.suggestedFollowUps &&
        aiResult.suggestedFollowUps.length > 0
      ) {
        setActiveChips(aiResult.suggestedFollowUps);
      }
    }, 850);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleResetChat = () => {
    setMessages(INITIAL_MESSAGES);
    setActiveChips(INITIAL_QUICK_CHIPS.slice(0, 4));
  };

  const handleToggleVoice = () => {
    setIsRecording((prev) => !prev);
    if (!isRecording) {
      setTimeout(() => {
        setIsRecording(false);
        setInputValue("Từ かける ở câu này có nghĩa là gì?");
      }, 1500);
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
              Bạn cần tôi so sánh nghĩa từ, giải mã văn nói hay phân tích sắc thái nhân vật?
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
                  <div className="flex items-center gap-2 text-[#5B8267] font-semibold text-[11px] px-1 mb-0.5">
                    <AiAvatar />
                    <span>Trợ lý AI Rakushu</span>
                  </div>
                )}

                <div
                  className={`max-w-[92%] px-4 py-2.5 text-xs sm:text-[13px] leading-relaxed transition-all ${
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
                    <div className="p-3 bg-[#5B8267]/10 dark:bg-[#5B8267]/15 border border-[#5B8267]/25 rounded-xl text-xs space-y-1.5 mt-2">
                      <p className="font-semibold text-[#5B8267] dark:text-[#7ba989] text-[10.5px] uppercase tracking-wider">
                        • NỘI DUNG PHÂN TÍCH
                      </p>
                      <p className="text-slate-900 dark:text-white font-japanese font-medium text-sm leading-snug">
                        {msg.japaneseContext.sentence}
                      </p>
                      {msg.japaneseContext.reading && (
                        <p className="text-[11px] text-[#5B8267] font-japanese">
                          【{msg.japaneseContext.reading}】
                        </p>
                      )}
                      <p className="text-slate-600 dark:text-slate-400 text-[11px] italic">
                        {msg.japaneseContext.translation}
                      </p>

                      {msg.japaneseContext.notes &&
                        msg.japaneseContext.notes.length > 0 && (
                          <div className="pt-2 border-t border-[#5B8267]/15 space-y-1 text-[11px] text-slate-700 dark:text-slate-300">
                            {msg.japaneseContext.notes.map((note, idx) => (
                              <p key={idx} className="leading-snug">
                                • {note}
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
            <div className="flex items-center gap-2 px-1">
              <AiAvatar isSpeaking={true} />
              <div className="flex items-center gap-1.5 px-3 py-2 bg-white dark:bg-[#1a232f] border border-slate-200/80 dark:border-slate-800 rounded-2xl w-fit shadow-2xs animate-pulse">
                <span className="w-1.5 h-1.5 rounded-full bg-[#5B8267] animate-bounce" />
                <span className="w-1.5 h-1.5 rounded-full bg-[#5B8267] animate-bounce [animation-delay:0.2s]" />
                <span className="w-1.5 h-1.5 rounded-full bg-[#5B8267] animate-bounce [animation-delay:0.4s]" />
                <span className="text-[11px] text-slate-400 ml-1">Đang tra cứu và phân tích...</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* ── Bottom Input Section ── */}
      <div className="p-3 bg-transparent border-t border-slate-100 dark:border-slate-800/80 shrink-0 space-y-2">
        {/* Dynamic Contextual Chips representing the 4 Use Cases */}
        <div className="flex items-center justify-between gap-1 overflow-x-auto no-scrollbar px-1">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {activeChips.map((chip, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleSendMessage(chip)}
                className="px-2.5 py-1 text-[11px] bg-slate-100 dark:bg-slate-800/80 hover:bg-[#5B8267]/15 hover:text-[#5B8267] dark:hover:bg-[#5B8267]/20 dark:hover:text-[#7ba989] text-slate-700 dark:text-slate-300 rounded-full whitespace-nowrap transition-colors border border-slate-200/60 dark:border-slate-700/60 cursor-pointer font-medium max-w-[280px] truncate"
                title={chip}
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
              placeholder="Hỏi AI về nghĩa từ, văn nói, nhân vật hoặc kính ngữ..."
              className="w-full bg-transparent text-xs sm:text-[13px] text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between pt-1">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const randomChip =
                    INITIAL_QUICK_CHIPS[
                      Math.floor(Math.random() * INITIAL_QUICK_CHIPS.length)
                    ];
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
                  isRecording
                    ? "text-red-500 animate-pulse bg-red-50 dark:bg-red-950/40"
                    : ""
                }`}
                title="Ghi âm giọng nói"
              >
                <Mic className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() =>
                  handleSendMessage(
                    "Tại sao từ 案件 ở đoạn này lại dịch là dự án mà không phải vụ án kiện tụng?"
                  )
                }
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                title="Hỏi về tầng nghĩa của từ"
              >
                <Paperclip className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() =>
                  handleSendMessage(
                    "Câu này nghe có vẻ lịch sự nhưng nhân vật đang mỉa mai hay khen thật lòng?"
                  )
                }
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                title="Phân tích sắc thái nhân vật"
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
