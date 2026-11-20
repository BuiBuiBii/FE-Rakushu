"use client";

import React, { useState, useRef, useEffect, useCallback, useMemo } from "react";
import {
  Sparkles,
  ArrowUp,
  Square,
  Scissors,
  RotateCcw,
  CheckCheck,
  Clock,
  AlertCircle,
  Loader2,
  X,
  BookOpen,
  ExternalLink,
} from "lucide-react";
import toast from "react-hot-toast";
import { SubtitleItem, WordToken } from "@/types/watch";
import {
  AttachmentInput,
  MessageDto,
  ReferenceDto,
} from "@/types/assistant";
import { assistantApi } from "@/api/assistant.api";
import { storageApi } from "@/api/storage.api";
import { getApiErrorMessage } from "@/lib/api-error";
import { AiAssistantOrb, AiAvatar } from "@/components/ai-assistant/ai-assistant-orb";
import { VideoFrameCropperModal } from "./video-frame-cropper-modal";

const HISTORY_PAGE_SIZE = 30;
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface AiUiMessage extends MessageDto {
  references?: ReferenceDto[] | null;
  localPreviewUrl?: string | null;
  isStreaming?: boolean;
}

interface ContextualAiTabProps {
  videoId?: string;
  subtitles?: SubtitleItem[];
  activeSub?: SubtitleItem | null;
  selectedToken?: WordToken | null;
  currentTime?: number;
  onSeekSubtitle?: (timeInSeconds: number, subtitleId: string) => void;
  onViewLearningUnitDetail?: (
    segmentId: string,
    learningUnitId: string
  ) => void;
  onCaptureVideoFrame?: () => Promise<{
    dataUrl: string;
    timestampSeconds: number;
  } | null>;
}

function formatClockTime(isoString?: string | null): string {
  if (!isoString) return "";
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function formatTimeSpan(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds || 0));
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function formatShortTime(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds || 0));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function ContextualAiTab({
  videoId,
  subtitles = [],
  activeSub,
  selectedToken,
  currentTime = 0,
  onSeekSubtitle,
  onViewLearningUnitDetail,
  onCaptureVideoFrame,
}: ContextualAiTabProps) {
  const [messages, setMessages] = useState<AiUiMessage[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [isLoadingOlder, setIsLoadingOlder] = useState(false);
  const [hasMoreHistory, setHasMoreHistory] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);

  const [inputValue, setInputValue] = useState("");
  const [isAiResponding, setIsAiResponding] = useState(false);

  // Captured video frame image state (cropped directly from video, no manual upload)
  const [pendingImageFile, setPendingImageFile] = useState<File | null>(null);
  const [pendingImagePreview, setPendingImagePreview] = useState<string | null>(null);
  const [pendingCapturedTimestamp, setPendingCapturedTimestamp] = useState<number>(0);
  const [isUploadingAttachment, setIsUploadingAttachment] = useState(false);
  const [isCapturingFrame, setIsCapturingFrame] = useState(false);
  const [cropperFrame, setCropperFrame] = useState<{
    dataUrl: string;
    timestampSeconds: number;
  } | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const shouldScrollToBottomRef = useRef<boolean>(true);

  const subtitleById = useMemo(() => {
    const map = new Map<string, SubtitleItem>();
    subtitles.forEach((s) => map.set(s.id, s));
    return map;
  }, [subtitles]);

  const contextSub = activeSub || subtitles[0] || null;

  const quickChips = useMemo(() => {
    const chips: string[] = [];
    if (selectedToken?.kanji) {
      chips.push(`Giải thích từ 「${selectedToken.kanji}」 trong ngữ cảnh này`);
    }
    if (contextSub?.japanese) {
      chips.push("Phân tích ngữ pháp và cách diễn đạt của câu thoại này");
      chips.push("Nếu đổi câu này sang kính ngữ (Keigo) thì nói thế nào?");
      chips.push("Sắc thái của người nói trong câu này là lịch sự hay suồng sã?");
    } else {
      chips.push("Giải thích giúp tôi ngữ pháp chính trong đoạn hội thoại này");
      chips.push("Có từ vựng công sở nào cần lưu ý ở đây không?");
      chips.push("Tóm tắt ý chính đoạn này giúp tôi");
    }
    return chips;
  }, [selectedToken?.kanji, contextSub?.japanese]);

  const loadMessages = useCallback(async () => {
    if (!videoId) {
      setMessages([]);
      setHasMoreHistory(false);
      return;
    }

    try {
      setIsLoadingHistory(true);
      setHistoryError(null);
      shouldScrollToBottomRef.current = true;

      const list = await assistantApi.getAssistantMessages(videoId, {
        limit: HISTORY_PAGE_SIZE,
      });
      setMessages(Array.isArray(list) ? list : []);
      setHasMoreHistory(
        Array.isArray(list) && list.length >= HISTORY_PAGE_SIZE
      );
    } catch (err) {
      setHistoryError(
        getApiErrorMessage(err, "Không thể tải lịch sử trò chuyện với AI.")
      );
    } finally {
      setIsLoadingHistory(false);
    }
  }, [videoId]);

  useEffect(() => {
    loadMessages();
    return () => {
      abortControllerRef.current?.abort();
    };
  }, [loadMessages]);

  // Clean up preview blob URL on change/unmount
  useEffect(() => {
    return () => {
      if (pendingImagePreview) {
        URL.revokeObjectURL(pendingImagePreview);
      }
    };
  }, [pendingImagePreview]);

  useEffect(() => {
    if (shouldScrollToBottomRef.current) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isAiResponding]);

  const handleLoadOlder = async () => {
    if (!videoId || isLoadingOlder || messages.length === 0) return;
    const oldest = messages[0];
    if (!oldest?.createdAt) return;

    const container = scrollContainerRef.current;
    const prevScrollHeight = container?.scrollHeight || 0;

    try {
      setIsLoadingOlder(true);
      shouldScrollToBottomRef.current = false;

      const older = await assistantApi.getAssistantMessages(videoId, {
        before: oldest.createdAt,
        limit: HISTORY_PAGE_SIZE,
      });

      if (!Array.isArray(older) || older.length === 0) {
        setHasMoreHistory(false);
        return;
      }

      setMessages((prev) => {
        const existingIds = new Set(prev.map((m) => m.id));
        const uniqueOlder = older.filter((m) => !existingIds.has(m.id));
        return [...uniqueOlder, ...prev];
      });
      setHasMoreHistory(older.length >= HISTORY_PAGE_SIZE);

      requestAnimationFrame(() => {
        if (container) {
          container.scrollTop = container.scrollHeight - prevScrollHeight;
        }
      });
    } catch (err) {
      toast.error(
        getApiErrorMessage(err, "Không thể tải thêm tin nhắn cũ hơn.")
      );
    } finally {
      setIsLoadingOlder(false);
    }
  };

  const handleCaptureFromVideo = async () => {
    if (!onCaptureVideoFrame || isCapturingFrame || isAiResponding || isUploadingAttachment) {
      return;
    }
    try {
      setIsCapturingFrame(true);
      const captured = await onCaptureVideoFrame();
      if (captured) {
        setCropperFrame(captured);
      }
    } finally {
      setIsCapturingFrame(false);
    }
  };

  const clearPendingImage = () => {
    if (pendingImagePreview) {
      URL.revokeObjectURL(pendingImagePreview);
    }
    setPendingImageFile(null);
    setPendingImagePreview(null);
    setPendingCapturedTimestamp(0);
  };

  const handleStopStreaming = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setIsAiResponding(false);
    setMessages((prev) =>
      prev.map((m) => (m.isStreaming ? { ...m, isStreaming: false } : m))
    );
  };

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend ?? inputValue).trim();
    if (!text && !pendingImageFile) return;
    if (isAiResponding || isUploadingAttachment) return;

    if (!videoId || !UUID_REGEX.test(videoId)) {
      toast.error("Không xác định được video để gửi câu hỏi tới AI.");
      return;
    }

    const segmentId = contextSub?.id || subtitles[0]?.id || "";
    if (!segmentId || !UUID_REGEX.test(segmentId)) {
      toast.error("Video chưa có dữ liệu câu thoại để gắn ngữ cảnh hỏi AI.");
      return;
    }

    const unitBelongsToSegment = Boolean(
      selectedToken?.id &&
        UUID_REGEX.test(selectedToken.id) &&
        (selectedToken.segmentId === segmentId ||
          selectedToken.transcriptSegmentId === segmentId)
    );

    const learningUnitId =
      unitBelongsToSegment && selectedToken ? selectedToken.id : null;

    const localFile = pendingImageFile;
    const capturedTimeSec =
      pendingCapturedTimestamp || currentTime || contextSub?.timeInSeconds || 0;
    const localPreview = localFile ? URL.createObjectURL(localFile) : null;
    if (textToSend === undefined) {
      setInputValue("");
    }
    clearPendingImage();

    let attachmentPayload: AttachmentInput | undefined;
    if (localFile) {
      try {
        setIsUploadingAttachment(true);
        const { key } = await storageApi.uploadFile(localFile);
        attachmentPayload = {
          fileKey: key,
          contentType: localFile.type || "image/jpeg",
          fileSize: localFile.size,
          timestamp: formatTimeSpan(capturedTimeSec),
        };
      } catch (uploadErr) {
        if (localPreview) URL.revokeObjectURL(localPreview);
        toast.error(
          getApiErrorMessage(uploadErr, "Tải ảnh đính kèm lên thất bại.")
        );
        setIsUploadingAttachment(false);
        return;
      } finally {
        setIsUploadingAttachment(false);
      }
    }

    const nowIso = new Date().toISOString();
    const tempUserId = `temp-user-${Date.now()}`;
    const tempAiId = `temp-ai-${Date.now()}`;

    const optimisticUserMsg: AiUiMessage = {
      id: tempUserId,
      transcriptSegmentId: segmentId,
      learningUnitId,
      role: "user",
      content: text || null,
      status: "Completed",
      createdAt: nowIso,
      localPreviewUrl: localPreview,
      attachment: attachmentPayload
        ? {
            url: localPreview,
            contentType: attachmentPayload.contentType,
            fileSize: attachmentPayload.fileSize || 0,
            timestamp: attachmentPayload.timestamp || "00:00:00",
          }
        : undefined,
    };

    const optimisticAiMsg: AiUiMessage = {
      id: tempAiId,
      transcriptSegmentId: segmentId,
      learningUnitId,
      role: "assistant",
      content: "",
      status: "Streaming",
      createdAt: nowIso,
      isStreaming: true,
    };

    shouldScrollToBottomRef.current = true;
    setMessages((prev) => [...prev, optimisticUserMsg, optimisticAiMsg]);
    setIsAiResponding(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    let receivedDelta = false;
    let receivedDone = false;

    const payload = {
      transcriptSegmentId: segmentId,
      content: text || null,
      ...(attachmentPayload ? { attachment: attachmentPayload } : {}),
      ...(learningUnitId ? { learningUnitId } : {}),
    };

    try {
      await assistantApi.streamAssistantMessage(videoId, payload, {
        signal: controller.signal,
        onUserMessage: (serverUserMsg) => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === tempUserId
                ? {
                    ...serverUserMsg,
                    localPreviewUrl:
                      serverUserMsg.attachment?.url || localPreview,
                  }
                : m
            )
          );
        },
        onDelta: ({ text: deltaText }) => {
          if (!deltaText) return;
          receivedDelta = true;
          shouldScrollToBottomRef.current = true;
          setMessages((prev) =>
            prev.map((m) =>
              m.id === tempAiId
                ? { ...m, content: `${m.content || ""}${deltaText}` }
                : m
            )
          );
        },
        onDone: ({ message: finalMsg, references }) => {
          receivedDone = true;
          setMessages((prev) =>
            prev.map((m) =>
              m.id === tempAiId
                ? {
                    ...finalMsg,
                    references: references || null,
                    isStreaming: false,
                  }
                : m
            )
          );
        },
        onError: (errData) => {
          const errText =
            errData?.message || "Trợ lý AI gặp sự cố khi xử lý câu hỏi.";
          toast.error(errText);
          setMessages((prev) =>
            prev.map((m) =>
              m.id === tempAiId
                ? {
                    ...m,
                    status: "Failed",
                    errorMessage: errText,
                    isStreaming: false,
                  }
                : m
            )
          );
        },
      });

      // If stream ended cleanly without explicit done event, unmark streaming
      if (!receivedDone) {
        setMessages((prev) =>
          prev.map((m) => (m.id === tempAiId ? { ...m, isStreaming: false } : m))
        );
      }
    } catch (err: unknown) {
      if ((err as { name?: string })?.name === "AbortError") {
        return;
      }

      // Fallback to non-streaming POST if stream failed before any chunks arrived
      if (!receivedDelta && !receivedDone) {
        try {
          const reply = await assistantApi.sendAssistantMessage(videoId, payload);
          setMessages((prev) =>
            prev.map((m) => {
              if (m.id === tempUserId && reply.userMessage) {
                return {
                  ...reply.userMessage,
                  localPreviewUrl:
                    reply.userMessage.attachment?.url || localPreview,
                };
              }
              if (m.id === tempAiId && reply.assistantMessage) {
                return {
                  ...reply.assistantMessage,
                  references: reply.references || null,
                  isStreaming: false,
                };
              }
              return m;
            })
          );
          return;
        } catch (fallbackErr) {
          const msg = getApiErrorMessage(
            fallbackErr,
            "Không thể gửi câu hỏi tới trợ lý AI."
          );
          toast.error(msg);
          setMessages((prev) =>
            prev.map((m) =>
              m.id === tempAiId
                ? { ...m, status: "Failed", errorMessage: msg, isStreaming: false }
                : m
            )
          );
          return;
        }
      }

      const msg = getApiErrorMessage(err, "Kết nối luồng AI bị gián đoạn.");
      toast.error(msg);
      setMessages((prev) =>
        prev.map((m) =>
          m.id === tempAiId
            ? { ...m, status: "Failed", errorMessage: msg, isStreaming: false }
            : m
        )
      );
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
      setIsAiResponding(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleReferenceClick = (ref: ReferenceDto) => {
    if (!ref.id) return;
    const directSub = subtitleById.get(ref.id);
    if (directSub) {
      onSeekSubtitle?.(directSub.timeInSeconds, directSub.id);
      return;
    }

    for (const sub of subtitles) {
      const lu = sub.learningUnits?.find((u) => u.id === ref.id);
      if (lu) {
        onSeekSubtitle?.(sub.timeInSeconds, sub.id);
        onViewLearningUnitDetail?.(sub.id, lu.id);
        return;
      }
    }
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[#fcfcfc] dark:bg-[#111923]">
      {/* ── Chat Messages Scroll Area ── */}
      <div
        ref={scrollContainerRef}
        className="flex-1 overflow-y-auto px-4 py-4 space-y-4 scroll-smooth"
      >
        {/* Load older history button */}
        {hasMoreHistory && (
          <div className="flex justify-center">
            <button
              type="button"
              disabled={isLoadingOlder}
              onClick={handleLoadOlder}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer disabled:opacity-50"
            >
              {isLoadingOlder && <Loader2 className="w-3 h-3 animate-spin" />}
              <span>{isLoadingOlder ? "Đang tải..." : "Xem tin nhắn cũ hơn"}</span>
            </button>
          </div>
        )}

        {/* Loading initial history */}
        {isLoadingHistory ? (
          <div className="py-10 flex flex-col items-center justify-center gap-2 text-slate-400">
            <Loader2 className="w-6 h-6 animate-spin text-[#5B8267]" />
            <span className="text-xs">Đang tải lịch sử hội thoại AI...</span>
          </div>
        ) : historyError ? (
          <div className="rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 p-3.5 text-xs text-rose-700 dark:text-rose-300 space-y-2">
            <div className="flex items-center gap-2 font-semibold">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{historyError}</span>
            </div>
            <button
              type="button"
              onClick={loadMessages}
              className="px-3 py-1 rounded-lg bg-rose-600 text-white font-semibold hover:bg-rose-700 transition-colors cursor-pointer"
            >
              Thử lại
            </button>
          </div>
        ) : messages.length === 0 ? (
          /* Central Orb & AI Greeting Banner when conversation is empty */
          <div className="flex flex-col items-center justify-center pt-4 pb-2 text-center space-y-2.5">
            <AiAssistantOrb isSpeaking={isAiResponding} size="md" />

            <div className="space-y-1 max-w-[320px]">
              <p className="text-sm font-semibold text-slate-900 dark:text-white leading-snug">
                Chào bạn! Tôi là trợ lý AI của Rakushu.
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Hãy hỏi bất kỳ câu nào về câu thoại hiện tại, ngữ pháp, sắc thái hoặc đính kèm ảnh chụp màn hình để tôi giải thích nhé.
              </p>
            </div>
          </div>
        ) : null}

        {/* Real Conversation Messages */}
        <div className="space-y-3 pt-1">
          {messages.map((msg) => {
            const isUser = String(msg.role || "").toLowerCase() === "user";
            const matchedSub = msg.transcriptSegmentId
              ? subtitleById.get(msg.transcriptSegmentId)
              : undefined;
            const imgUrl = msg.attachment?.url || msg.localPreviewUrl || null;
            const timeLabel = formatClockTime(msg.createdAt);

            return (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  isUser ? "items-end" : "items-start"
                } space-y-1`}
              >
                {!isUser && (
                  <div className="flex items-center gap-2 text-[#5B8267] font-semibold text-[11px] px-1 mb-0.5">
                    <AiAvatar isSpeaking={Boolean(msg.isStreaming)} />
                    <span>Trợ lý AI Rakushu</span>
                    {timeLabel && (
                      <span className="text-[10px] text-slate-400 font-normal">
                        • {timeLabel}
                      </span>
                    )}
                  </div>
                )}

                <div
                  className={`max-w-[92%] px-4 py-2.5 text-xs sm:text-[13px] leading-relaxed transition-all space-y-2 ${
                    isUser
                      ? "bg-white dark:bg-[#1a232f] text-slate-800 dark:text-slate-100 rounded-2xl rounded-tr-xs border border-slate-200/80 dark:border-slate-800 shadow-2xs"
                      : "bg-slate-100/90 dark:bg-[#16202c] text-slate-800 dark:text-slate-100 rounded-2xl rounded-tl-xs border border-slate-200/70 dark:border-slate-800 shadow-2xs"
                  }`}
                >
                  {/* Segment timestamp badge */}
                  {isUser && matchedSub && (
                    <div className="flex items-center justify-between gap-2 text-[10px] text-[#5B8267] dark:text-[#7ba989]">
                      <button
                        type="button"
                        onClick={() =>
                          onSeekSubtitle?.(matchedSub.timeInSeconds, matchedSub.id)
                        }
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#5B8267]/10 hover:bg-[#5B8267]/20 transition-colors cursor-pointer font-mono"
                        title={matchedSub.japanese}
                      >
                        <Clock className="w-2.5 h-2.5" />
                        <span>{formatShortTime(matchedSub.timeInSeconds)}</span>
                      </button>
                      {timeLabel && (
                        <span className="text-slate-400 font-normal inline-flex items-center gap-1">
                          <span>{timeLabel}</span>
                          <CheckCheck className="w-3 h-3 text-[#5B8267]" />
                        </span>
                      )}
                    </div>
                  )}

                  {/* Image attachment preview */}
                  {imgUrl && (
                    <a
                      href={imgUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-black/5"
                    >
                      <img
                        src={imgUrl}
                        alt="Ảnh đính kèm"
                        className="max-h-48 w-full object-contain"
                      />
                    </a>
                  )}

                  {/* Message Content or Streaming Placeholder */}
                  {msg.content ? (
                    <div className="whitespace-pre-wrap break-words">
                      {msg.content}
                      {msg.isStreaming && (
                        <span className="inline-block w-1.5 h-3.5 ml-1 bg-[#5B8267] animate-pulse align-middle rounded-xs" />
                      )}
                    </div>
                  ) : msg.isStreaming ? (
                    <div className="flex items-center gap-1.5 py-0.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#5B8267] animate-bounce" />
                      <span className="w-1.5 h-1.5 rounded-full bg-[#5B8267] animate-bounce [animation-delay:0.2s]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-[#5B8267] animate-bounce [animation-delay:0.4s]" />
                      <span className="text-[11px] text-slate-400 ml-1">
                        Đang phân tích...
                      </span>
                    </div>
                  ) : null}

                  {/* Error notice if failed */}
                  {msg.errorMessage && (
                    <div className="rounded-lg bg-rose-500/10 border border-rose-500/20 px-2.5 py-1.5 text-[11px] text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{msg.errorMessage}</span>
                    </div>
                  )}

                  {/* References returned by Assistant */}
                  {!isUser && msg.references && msg.references.length > 0 && (
                    <div className="pt-2 border-t border-slate-200/70 dark:border-slate-700/70 space-y-1.5">
                      <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#5B8267] dark:text-[#7ba989]">
                        <BookOpen className="w-3 h-3" />
                        <span>Tham chiếu ngữ cảnh</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {msg.references.map((ref, idx) => (
                          <button
                            key={`${ref.id || idx}-${idx}`}
                            type="button"
                            onClick={() => handleReferenceClick(ref)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] bg-white dark:bg-[#1a232f] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[#5B8267] hover:text-[#5B8267] transition-colors cursor-pointer text-left"
                          >
                            <span className="line-clamp-1">
                              {ref.reason || ref.type || "Xem đoạn liên quan"}
                            </span>
                            {ref.id && <ExternalLink className="w-3 h-3 shrink-0 opacity-70" />}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* ── Bottom Input Section ── */}
      <div className="p-3 bg-transparent border-t border-slate-100 dark:border-slate-800/80 shrink-0 space-y-2">
        {/* Contextual Quick Chips & Reload */}
        <div className="flex items-center justify-between gap-1 overflow-x-auto no-scrollbar px-1">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {quickChips.map((chip, idx) => (
              <button
                key={idx}
                type="button"
                disabled={isAiResponding || isUploadingAttachment}
                onClick={() => handleSendMessage(chip)}
                className="px-2.5 py-1 text-[11px] bg-slate-100 dark:bg-slate-800/80 hover:bg-[#5B8267]/15 hover:text-[#5B8267] dark:hover:bg-[#5B8267]/20 dark:hover:text-[#7ba989] text-slate-700 dark:text-slate-300 rounded-full whitespace-nowrap transition-colors border border-slate-200/60 dark:border-slate-700/60 cursor-pointer font-medium max-w-[260px] truncate disabled:opacity-50"
                title={chip}
              >
                {chip}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={isLoadingHistory || isAiResponding}
            onClick={loadMessages}
            className="p-1 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0 cursor-pointer disabled:opacity-40"
            title="Tải lại lịch sử trò chuyện"
          >
            <RotateCcw
              className={`w-3.5 h-3.5 ${isLoadingHistory ? "animate-spin" : ""}`}
            />
          </button>
        </div>

        {/* Active Segment Context Indicator */}
        {contextSub && (
          <div className="px-2.5 py-1 rounded-lg bg-[#5B8267]/10 dark:bg-[#5B8267]/15 border border-[#5B8267]/20 flex items-center gap-1.5 text-[11px] text-[#476852] dark:text-[#7ba989]">
            <Sparkles className="w-3 h-3 shrink-0" />
            <span className="font-mono shrink-0">
              {formatShortTime(contextSub.timeInSeconds)}
            </span>
            <span className="truncate font-japanese">
              {contextSub.japanese}
            </span>
          </div>
        )}

        {/* Pending Captured Video Frame Preview */}
        {pendingImageFile && pendingImagePreview && (
          <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
            <div className="flex items-center gap-2 min-w-0">
              <img
                src={pendingImagePreview}
                alt={pendingImageFile.name}
                className="w-12 h-9 rounded-lg object-cover shrink-0 border border-slate-200 dark:border-slate-600"
              />
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-slate-800 dark:text-slate-100 truncate">
                  Ảnh cắt từ video • {formatShortTime(pendingCapturedTimestamp)}
                </p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  {(pendingImageFile.size / 1024).toFixed(1)} KB
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={clearPendingImage}
              className="p-1 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
              title="Bỏ ảnh đã cắt"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Input Card Container */}
        <div className="bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-3 space-y-2.5 transition-all focus-within:border-[#5B8267]/60 focus-within:ring-2 focus-within:ring-[#5B8267]/10">
          <div className="relative">
            <input
              type="text"
              value={inputValue}
              disabled={isAiResponding || isUploadingAttachment}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Hỏi AI về nghĩa từ, văn nói, nhân vật hoặc kính ngữ..."
              className="w-full bg-transparent text-xs sm:text-[13px] text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none disabled:opacity-60"
            />
          </div>

          <div className="flex items-center justify-between pt-1">
            <div className="flex items-center gap-2">
              {onCaptureVideoFrame && (
                <button
                  type="button"
                  disabled={
                    isAiResponding || isUploadingAttachment || isCapturingFrame
                  }
                  onClick={handleCaptureFromVideo}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-[#5B8267] hover:border-[#5B8267]/50 hover:bg-[#5B8267]/5 transition-colors cursor-pointer disabled:opacity-50"
                  title="Chụp và cắt ảnh từ khung hình video hiện tại"
                >
                  {isCapturingFrame ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Scissors className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {isCapturingFrame ? "Đang chụp..." : "Cắt ảnh từ video"}
                  </span>
                </button>
              )}
            </div>

            {isAiResponding ? (
              <button
                type="button"
                onClick={handleStopStreaming}
                className="w-8 h-8 rounded-full bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center transition-all cursor-pointer shadow-xs"
                title="Dừng trả lời"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
              </button>
            ) : (
              <button
                type="button"
                disabled={
                  (!inputValue.trim() && !pendingImageFile) ||
                  isUploadingAttachment
                }
                onClick={() => handleSendMessage()}
                className="w-8 h-8 rounded-full bg-[#5B8267] hover:bg-[#476852] text-white disabled:bg-slate-100 dark:disabled:bg-slate-800 disabled:text-slate-400 disabled:cursor-not-allowed flex items-center justify-center transition-all cursor-pointer shadow-xs active:scale-95"
                title="Gửi câu hỏi"
              >
                {isUploadingAttachment ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ArrowUp className="w-4 h-4 stroke-[2.5]" />
                )}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Video Frame Cropper Modal */}
      <VideoFrameCropperModal
        isOpen={Boolean(cropperFrame)}
        frameDataUrl={cropperFrame?.dataUrl || null}
        timestampSeconds={cropperFrame?.timestampSeconds || 0}
        onClose={() => setCropperFrame(null)}
        onConfirm={(croppedFile, previewUrl) => {
          if (pendingImagePreview) {
            URL.revokeObjectURL(pendingImagePreview);
          }
          setPendingImageFile(croppedFile);
          setPendingImagePreview(previewUrl);
          setPendingCapturedTimestamp(cropperFrame?.timestampSeconds || 0);
          setCropperFrame(null);
        }}
      />
    </div>
  );
}
