"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  MessageSquare,
  Bot,
  User as UserIcon,
  Search,
  AlertCircle,
  Loader2,
  Clock,
  BookOpen,
  Image as ImageIcon,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { assistantApi } from "@/api/assistant.api";
import { AdminConversationDto, MessageDto } from "@/types/assistant";
import { getApiErrorMessage } from "@/lib/api-error";
import { formatAdminDateTime } from "./user-shadowing-helpers";

interface UserConversationsTabProps {
  userId: string;
  userName?: string;
}

const CONV_PAGE_SIZE = 20;
const MSG_PAGE_SIZE = 50;

export function UserConversationsTab({
  userId,
  userName,
}: UserConversationsTabProps) {
  const [conversations, setConversations] = useState<AdminConversationDto[]>(
    []
  );
  const [convPage, setConvPage] = useState(1);
  const [convTotalPages, setConvTotalPages] = useState(1);
  const [convTotalCount, setConvTotalCount] = useState(0);
  const [isLoadingList, setIsLoadingList] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const [selectedConversationId, setSelectedConversationId] = useState<
    string | null
  >(null);
  const [selectedConversation, setSelectedConversation] =
    useState<AdminConversationDto | null>(null);
  const [messages, setMessages] = useState<MessageDto[]>([]);
  const [msgPage, setMsgPage] = useState(1);
  const [hasMoreOlderMessages, setHasMoreOlderMessages] = useState(false);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [isLoadingOlder, setIsLoadingOlder] = useState(false);
  const [msgError, setMsgError] = useState<string | null>(null);

  const loadConversations = useCallback(async () => {
    if (!userId) return;
    try {
      setIsLoadingList(true);
      setListError(null);
      const res = await assistantApi.getAdminConversations({
        learnerId: userId,
        pageNumber: convPage,
        pageSize: CONV_PAGE_SIZE,
      });
      const items = Array.isArray(res?.items) ? res.items : [];
      setConversations(items);
      setConvTotalPages(Math.max(1, res?.totalPages || 1));
      setConvTotalCount(res?.totalCount || items.length);

      setSelectedConversationId((prev) => {
        if (prev && items.some((c) => c.id === prev)) return prev;
        return items[0]?.id || null;
      });
    } catch (err) {
      setListError(
        getApiErrorMessage(err, "Không thể tải danh sách hội thoại AI.")
      );
      setConversations([]);
      setSelectedConversationId(null);
    } finally {
      setIsLoadingList(false);
    }
  }, [userId, convPage]);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  const loadMessages = useCallback(
    async (convId: string) => {
      try {
        setIsLoadingMessages(true);
        setMsgError(null);
        const res = await assistantApi.getAdminConversationMessages(convId, {
          pageNumber: 1,
          pageSize: MSG_PAGE_SIZE,
        });
        setSelectedConversation(res?.conversation || null);
        const items = Array.isArray(res?.messages?.items)
          ? res.messages.items
          : [];
        setMessages(items);
        setMsgPage(1);
        setHasMoreOlderMessages(Boolean(res?.messages?.hasNextPage));
      } catch (err) {
        setMsgError(
          getApiErrorMessage(err, "Không thể tải nội dung tin nhắn hội thoại.")
        );
        setMessages([]);
      } finally {
        setIsLoadingMessages(false);
      }
    },
    []
  );

  useEffect(() => {
    if (!selectedConversationId) {
      setSelectedConversation(null);
      setMessages([]);
      setHasMoreOlderMessages(false);
      return;
    }
    loadMessages(selectedConversationId);
  }, [selectedConversationId, loadMessages]);

  const handleLoadOlderMessages = async () => {
    if (!selectedConversationId || isLoadingOlder || !hasMoreOlderMessages) {
      return;
    }
    const nextPage = msgPage + 1;
    try {
      setIsLoadingOlder(true);
      const res = await assistantApi.getAdminConversationMessages(
        selectedConversationId,
        {
          pageNumber: nextPage,
          pageSize: MSG_PAGE_SIZE,
        }
      );
      const older = Array.isArray(res?.messages?.items)
        ? res.messages.items
        : [];
      setMessages((prev) => {
        const seen = new Set(prev.map((m) => m.id));
        const unique = older.filter((m) => !seen.has(m.id));
        return [...prev, ...unique];
      });
      setMsgPage(nextPage);
      setHasMoreOlderMessages(Boolean(res?.messages?.hasNextPage));
    } catch (err) {
      setMsgError(
        getApiErrorMessage(err, "Không thể tải thêm tin nhắn cũ hơn.")
      );
    } finally {
      setIsLoadingOlder(false);
    }
  };

  const filteredConversations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter(
      (c) =>
        (c.title && c.title.toLowerCase().includes(q)) ||
        (c.videoTitle && c.videoTitle.toLowerCase().includes(q)) ||
        c.id.toLowerCase().includes(q)
    );
  }, [conversations, searchQuery]);

  // API trả về newest first -> sắp xếp tăng dần theo thời gian tạo để đọc tự nhiên từ trên xuống dưới
  const chronologicalMessages = useMemo(() => {
    return [...messages].sort((a, b) => {
      const ta = new Date(a.createdAt || 0).getTime();
      const tb = new Date(b.createdAt || 0).getTime();
      return ta - tb;
    });
  }, [messages]);

  const activeConv =
    selectedConversation ||
    conversations.find((c) => c.id === selectedConversationId) ||
    null;

  return (
    <div className="space-y-4">
      {/* Header Control Bar */}
      <div className="bg-white dark:bg-[#151f2b] rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm theo tiêu đề hội thoại hoặc tên video..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-[#111923] border border-slate-200 dark:border-slate-700/80 text-xs sm:text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 focus:border-[#5B8267]"
          />
        </div>

        <div className="flex items-center gap-2.5">
          <span className="px-2.5 py-1 rounded-lg bg-[#5B8267]/10 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#b5dec0] dark:border dark:border-[#7da78c]/45 text-xs font-bold font-mono">
            {convTotalCount} hội thoại
          </span>
        </div>
      </div>

      {/* Main Split View */}
      {isLoadingList ? (
        <div className="bg-white dark:bg-[#151f2b] rounded-2xl border border-slate-200 dark:border-slate-800 py-16 flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-7 h-7 animate-spin text-[#5B8267]" />
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Đang tải lịch sử hội thoại AI của {userName || "người dùng"}...
          </p>
        </div>
      ) : listError ? (
        <div className="bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 rounded-2xl p-5 text-xs text-rose-700 dark:text-rose-300 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{listError}</span>
          </div>
          <button
            type="button"
            onClick={loadConversations}
            className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold cursor-pointer shrink-0"
          >
            Thử lại
          </button>
        </div>
      ) : conversations.length === 0 ? (
        <div className="bg-white dark:bg-[#151f2b] rounded-2xl border border-slate-200 dark:border-slate-800 py-16 text-center space-y-2">
          <MessageSquare className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
          <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
            Chưa có cuộc hội thoại AI nào
          </p>
          <p className="text-xs text-slate-400">
            Người dùng này chưa trò chuyện với Trợ lý AI trên bất kỳ video nào.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Left Column: Conversations List */}
          <div className="lg:col-span-4 bg-white dark:bg-[#151f2b] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden flex flex-col max-h-[640px]">
            <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800/80 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Danh sách cuộc hội thoại ({filteredConversations.length})
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/70">
              {filteredConversations.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400">
                  Không tìm thấy hội thoại phù hợp.
                </div>
              ) : (
                filteredConversations.map((conv) => {
                  const isActive = conv.id === selectedConversationId;
                  return (
                    <button
                      key={conv.id}
                      type="button"
                      onClick={() => setSelectedConversationId(conv.id)}
                      className={`w-full text-left p-3.5 transition-colors cursor-pointer space-y-1.5 ${
                        isActive
                          ? "bg-[#5B8267]/10 dark:bg-[#5B8267]/20 border-l-4 border-[#5B8267]"
                          : "hover:bg-slate-50 dark:hover:bg-slate-800/50"
                      }`}
                    >
                      <p className="text-xs font-bold text-slate-900 dark:text-white line-clamp-1">
                        {conv.title || conv.videoTitle || "Hội thoại Trợ lý AI"}
                      </p>
                      {conv.videoTitle && (
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
                          Video: {conv.videoTitle}
                        </p>
                      )}
                      <div className="flex items-center gap-1.5 text-[10px] text-slate-400 font-mono">
                        <Clock className="w-3 h-3" />
                        <span>{formatAdminDateTime(conv.updatedAt)}</span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            {convTotalPages > 1 && (
              <div className="p-2.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500">
                <button
                  type="button"
                  disabled={convPage <= 1}
                  onClick={() => setConvPage((p) => Math.max(1, p - 1))}
                  className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span>
                  Trang {convPage}/{convTotalPages}
                </span>
                <button
                  type="button"
                  disabled={convPage >= convTotalPages}
                  onClick={() =>
                    setConvPage((p) => Math.min(convTotalPages, p + 1))
                  }
                  className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {/* Right Column: Messages Thread */}
          <div className="lg:col-span-8 bg-white dark:bg-[#151f2b] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden flex flex-col h-[640px]">
            {activeConv ? (
              <>
                {/* Thread Header */}
                <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-2 bg-slate-50/60 dark:bg-[#111923]/60">
                  <div className="min-w-0">
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                      {activeConv.title ||
                        activeConv.videoTitle ||
                        "Chi tiết hội thoại AI"}
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {activeConv.videoTitle
                        ? `Video: ${activeConv.videoTitle}`
                        : `Video ID: ${activeConv.videoId}`}
                    </p>
                  </div>
                </div>

                {/* Thread Body */}
                <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#fcfcfc] dark:bg-[#0f1722]">
                  {hasMoreOlderMessages && (
                    <div className="flex justify-center pb-1">
                      <button
                        type="button"
                        disabled={isLoadingOlder}
                        onClick={handleLoadOlderMessages}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer disabled:opacity-50"
                      >
                        {isLoadingOlder && (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        )}
                        <span>
                          {isLoadingOlder
                            ? "Đang tải..."
                            : "Tải tin nhắn cũ hơn"}
                        </span>
                      </button>
                    </div>
                  )}

                  {isLoadingMessages ? (
                    <div className="py-16 flex flex-col items-center justify-center gap-2 text-slate-400">
                      <Loader2 className="w-6 h-6 animate-spin text-[#5B8267]" />
                      <span className="text-xs">Đang tải tin nhắn...</span>
                    </div>
                  ) : msgError ? (
                    <div className="rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 p-4 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{msgError}</span>
                    </div>
                  ) : chronologicalMessages.length === 0 ? (
                    <div className="py-16 text-center text-xs text-slate-400">
                      Cuộc hội thoại này chưa có tin nhắn nào.
                    </div>
                  ) : (
                    chronologicalMessages.map((msg) => {
                      const isUser =
                        String(msg.role || "").toLowerCase() === "user";
                      return (
                        <div
                          key={msg.id}
                          className={`flex flex-col ${
                            isUser ? "items-end" : "items-start"
                          } space-y-1`}
                        >
                          <div className="flex items-center gap-1.5 text-[11px] text-slate-400 px-1">
                            {isUser ? (
                              <>
                                <UserIcon className="w-3 h-3 text-[#5B8267]" />
                                <span className="font-semibold text-slate-600 dark:text-slate-300">
                                  {userName || "Học viên"}
                                </span>
                              </>
                            ) : (
                              <>
                                <Bot className="w-3.5 h-3.5 text-[#5B8267]" />
                                <span className="font-semibold text-[#5B8267] dark:text-[#b5dec0]">
                                  Trợ lý AI Rakushu
                                </span>
                              </>
                            )}
                            <span>•</span>
                            <span className="font-mono text-[10px]">
                              {formatAdminDateTime(msg.createdAt)}
                            </span>
                          </div>

                          <div
                            className={`max-w-[88%] px-4 py-2.5 rounded-2xl text-xs sm:text-[13px] leading-relaxed space-y-2 border ${
                              isUser
                                ? "bg-[#5B8267]/10 dark:bg-[#5B8267]/20 border-[#5B8267]/25 text-slate-800 dark:text-slate-100 rounded-tr-xs"
                                : "bg-white dark:bg-[#151f2b] border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 rounded-tl-xs"
                            }`}
                          >
                            {msg.learningUnitId && (
                              <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#5B8267]/12 dark:bg-[#5B8267]/25 text-[#3d654a] dark:text-[#b5dec0] border border-transparent dark:border-[#7da78c]/45 text-[10px] font-mono">
                                <BookOpen className="w-2.5 h-2.5" />
                                <span>Unit: {msg.learningUnitId}</span>
                              </div>
                            )}

                            {msg.attachment?.url && (
                              <a
                                href={msg.attachment.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="block rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-black/5"
                              >
                                <img
                                  src={msg.attachment.url}
                                  alt="Ảnh đính kèm"
                                  className="max-h-52 w-full object-contain"
                                />
                                {msg.attachment.timestamp && (
                                  <div className="px-2.5 py-1 text-[10px] font-mono text-slate-500 bg-slate-50 dark:bg-slate-900/60 flex items-center gap-1">
                                    <ImageIcon className="w-3 h-3" />
                                    <span>
                                      Mốc khung hình: {msg.attachment.timestamp}
                                    </span>
                                  </div>
                                )}
                              </a>
                            )}

                            {msg.content && (
                              <p className="whitespace-pre-wrap break-words">
                                {msg.content}
                              </p>
                            )}

                            {msg.errorMessage && (
                              <div className="rounded-lg bg-rose-500/10 border border-rose-500/20 px-2.5 py-1.5 text-[11px] text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                                <span>{msg.errorMessage}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center text-xs text-slate-400">
                Chọn một cuộc hội thoại ở danh sách bên trái để xem tin nhắn.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
