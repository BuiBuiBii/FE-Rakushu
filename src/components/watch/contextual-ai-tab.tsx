"use client";

import React, { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { useSearchParams } from "next/navigation";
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
  ChevronDown,
  Search,
  Check,
  Layers,
} from "lucide-react";
import toast from "react-hot-toast";
import { SubtitleItem, WordToken } from "@/types/watch";
import {
  AttachmentInput,
  MessageDto,
  ReferenceDto,
} from "@/types/assistant";
import { LearningUnitSummaryDto } from "@/types/learning-unit";
import { assistantApi } from "@/api/assistant.api";
import { learningUnitApi } from "@/api/learning-unit.api";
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

interface SelectableLearningUnit {
  id: string;
  transcriptSegmentId: string;
  expression: string;
  reading?: string;
  meaning: string;
  japaneseMeaning?: string;
  description?: string;
  type: string;
  collection?: string;
  jlptLevel?: string;
  timeInSeconds?: number;
  segmentJapanese?: string;
}

const LEARNING_UNIT_TYPE_LABELS: Record<string, string> = {
  Word: "Từ vựng",
  Grammar: "Ngữ pháp",
  Collocation: "Cụm từ",
  Terminology: "Thuật ngữ",
  ProperNoun: "Tên riêng",
};

const LEARNING_UNIT_TYPE_BADGES: Record<string, string> = {
  Word: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20",
  Grammar: "bg-violet-500/10 text-violet-700 dark:text-violet-300 border-violet-500/20",
  Collocation: "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20",
  Terminology: "bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/20",
  ProperNoun: "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/20",
};

function getUnitTypeLabel(type?: string): string {
  if (!type) return "Học liệu";
  return LEARNING_UNIT_TYPE_LABELS[type] || type;
}

function getUnitTypeBadgeClass(type?: string): string {
  if (!type) {
    return "bg-slate-500/10 text-slate-600 dark:text-slate-300 border-slate-500/20";
  }
  return (
    LEARNING_UNIT_TYPE_BADGES[type] ||
    "bg-slate-500/10 text-slate-600 dark:text-slate-300 border-slate-500/20"
  );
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
    canUpgradeHd?: boolean;
  } | null>;
  onCaptureHdVideoFrame?: (timestampSeconds: number) => Promise<string | null>;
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

function getAssistantErrorMessage(error: unknown, fallback: string): string {
  const source = error as {
    code?: unknown;
    message?: unknown;
    response?: { data?: { errorCode?: unknown; detail?: unknown; message?: unknown } };
  };
  const raw = [
    source?.code,
    source?.message,
    source?.response?.data?.errorCode,
    source?.response?.data?.detail,
    source?.response?.data?.message,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  if (
    /subscription|subscribed|subscriptionusage|entitlement|quota|plan|not allowed|forbidden|access denied|permission/.test(
      raw
    )
  ) {
    return "Bạn chưa có gói đăng ký phù hợp để sử dụng Trợ lý AI. Vui lòng đăng ký hoặc gia hạn gói để tiếp tục.";
  }

  return getApiErrorMessage(error, fallback);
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
  onCaptureHdVideoFrame,
}: ContextualAiTabProps) {
  const searchParams = useSearchParams();
  const isAssistantPreview =
    process.env.NODE_ENV === "development" &&
    searchParams.get("preview") === "assistant";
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
  const [isUpgradingHd, setIsUpgradingHd] = useState(false);
  const [cropperFrame, setCropperFrame] = useState<{
    dataUrl: string;
    timestampSeconds: number;
    canUpgradeHd?: boolean;
  } | null>(null);

  // Learning unit picker state (allows picking any learning unit across the video)
  const [fetchedUnits, setFetchedUnits] = useState<LearningUnitSummaryDto[]>([]);
  const [isLoadingUnits, setIsLoadingUnits] = useState(false);
  const [unitSelection, setUnitSelection] = useState<
    { mode: "auto" } | { mode: "none" } | { mode: "picked"; unitId: string }
  >({ mode: "auto" });
  const [isUnitPickerOpen, setIsUnitPickerOpen] = useState(false);
  const [unitSearchQuery, setUnitSearchQuery] = useState("");
  const [unitTypeFilter, setUnitTypeFilter] = useState<string>("ALL");

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const shouldScrollToBottomRef = useRef<boolean>(true);
  const unitPickerRef = useRef<HTMLDivElement>(null);
  const unitSearchInputRef = useRef<HTMLInputElement>(null);

  const subtitleById = useMemo(() => {
    const map = new Map<string, SubtitleItem>();
    subtitles.forEach((s) => map.set(s.id, s));
    return map;
  }, [subtitles]);

  const contextSub = activeSub || subtitles[0] || null;

  // Fetch all learning units of the video so the learner can pick any unit regardless of current subtitle
  useEffect(() => {
    setUnitSelection({ mode: "auto" });
    setIsUnitPickerOpen(false);
    setUnitSearchQuery("");
    setUnitTypeFilter("ALL");

    if (!videoId || !UUID_REGEX.test(videoId)) {
      setFetchedUnits([]);
      return;
    }

    let cancelled = false;
    const loadVideoUnits = async () => {
      try {
        setIsLoadingUnits(true);
        const collected: LearningUnitSummaryDto[] = [];
        let page = 1;
        const maxPages = 5;

        while (page <= maxPages) {
          const res = await learningUnitApi.getVideoLearningUnits(videoId, {
            pageNumber: page,
            pageSize: 100,
          });
          if (cancelled) return;
          const items = Array.isArray(res?.items) ? res.items : [];
          collected.push(...items);
          if (!res?.hasNextPage || items.length === 0) break;
          page += 1;
        }

        if (!cancelled) {
          setFetchedUnits(collected);
        }
      } catch {
        // Fallback gracefully to units embedded inside subtitles
        if (!cancelled) {
          setFetchedUnits([]);
        }
      } finally {
        if (!cancelled) {
          setIsLoadingUnits(false);
        }
      }
    };

    loadVideoUnits();
    return () => {
      cancelled = true;
    };
  }, [videoId]);

  // Close picker on outside click or Escape & focus search box when opened
  useEffect(() => {
    if (!isUnitPickerOpen) return;
    const frameId = requestAnimationFrame(() => {
      unitSearchInputRef.current?.focus();
    });

    const handleMouseDown = (event: MouseEvent) => {
      if (
        unitPickerRef.current &&
        !unitPickerRef.current.contains(event.target as Node)
      ) {
        setIsUnitPickerOpen(false);
      }
    };
    const handleKeyDownWindow = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsUnitPickerOpen(false);
      }
    };

    document.addEventListener("mousedown", handleMouseDown);
    window.addEventListener("keydown", handleKeyDownWindow);
    return () => {
      cancelAnimationFrame(frameId);
      document.removeEventListener("mousedown", handleMouseDown);
      window.removeEventListener("keydown", handleKeyDownWindow);
    };
  }, [isUnitPickerOpen]);

  const { allLearningUnits, learningUnitById } = useMemo(() => {
    const map = new Map<string, SelectableLearningUnit>();

    for (const sub of subtitles) {
      for (const lu of sub.learningUnits || []) {
        if (!lu?.id || !UUID_REGEX.test(lu.id)) continue;
        const segId = lu.transcriptSegmentId || lu.segmentId || sub.id;
        if (!segId) continue;

        map.set(lu.id, {
          id: lu.id,
          transcriptSegmentId: segId,
          expression: lu.expression,
          reading: lu.reading,
          meaning: lu.meaning,
          japaneseMeaning: lu.japaneseMeaning,
          description: lu.description,
          type: lu.type || "Word",
          collection: lu.collection,
          jlptLevel: lu.jlptLevel,
          timeInSeconds: sub.timeInSeconds,
          segmentJapanese: sub.japanese,
        });
      }
    }

    for (const dto of fetchedUnits) {
      if (!dto?.id || !UUID_REGEX.test(dto.id)) continue;
      const expression = dto.knowledgeUnit?.expression || "";
      const meaning =
        dto.knowledgeMeaning?.meaning || dto.meanings?.[0]?.meaning || "";
      const reading = dto.knowledgeUnit?.reading || undefined;
      const japaneseMeaning =
        dto.knowledgeMeaning?.japaneseMeaning ||
        dto.meanings?.[0]?.japaneseMeaning ||
        undefined;
      const description =
        dto.knowledgeMeaning?.description ||
        dto.meanings?.[0]?.description ||
        undefined;
      const type = dto.knowledgeUnit?.knowledgeType || "Word";
      const collection =
        dto.knowledgeUnit?.knowledgeCollection?.name || undefined;
      const jlptLevel =
        dto.knowledgeUnit?.proficiencyLevel?.code ||
        dto.knowledgeUnit?.proficiencyLevel?.name ||
        undefined;
      const linkedSub = dto.transcriptSegmentId
        ? subtitleById.get(dto.transcriptSegmentId)
        : undefined;

      const existing = map.get(dto.id);
      if (existing) {
        map.set(dto.id, {
          ...existing,
          expression: existing.expression || expression,
          reading: existing.reading || reading,
          meaning: existing.meaning || meaning,
          japaneseMeaning: existing.japaneseMeaning || japaneseMeaning,
          description: existing.description || description,
          type: existing.type || type,
          collection: existing.collection || collection,
          jlptLevel: existing.jlptLevel || jlptLevel,
          timeInSeconds: existing.timeInSeconds ?? linkedSub?.timeInSeconds,
          segmentJapanese: existing.segmentJapanese || linkedSub?.japanese,
        });
      } else if (expression && dto.transcriptSegmentId) {
        map.set(dto.id, {
          id: dto.id,
          transcriptSegmentId: dto.transcriptSegmentId,
          expression,
          reading,
          meaning,
          japaneseMeaning,
          description,
          type,
          collection,
          jlptLevel,
          timeInSeconds: linkedSub?.timeInSeconds,
          segmentJapanese: linkedSub?.japanese,
        });
      }
    }

    const list = Array.from(map.values()).sort((a, b) => {
      const timeA = a.timeInSeconds ?? Number.MAX_SAFE_INTEGER;
      const timeB = b.timeInSeconds ?? Number.MAX_SAFE_INTEGER;
      if (timeA !== timeB) return timeA - timeB;
      return a.expression.localeCompare(b.expression);
    });

    return { allLearningUnits: list, learningUnitById: map };
  }, [subtitles, fetchedUnits, subtitleById]);

  const activeLearningUnit: SelectableLearningUnit | null = useMemo(() => {
    if (unitSelection.mode === "none") return null;
    if (unitSelection.mode === "picked") {
      return learningUnitById.get(unitSelection.unitId) || null;
    }
    if (selectedToken?.id && UUID_REGEX.test(selectedToken.id)) {
      const fromMap = learningUnitById.get(selectedToken.id);
      if (fromMap) return fromMap;
      const fallbackSegId =
        selectedToken.transcriptSegmentId ||
        selectedToken.segmentId ||
        contextSub?.id ||
        "";
      if (fallbackSegId && UUID_REGEX.test(fallbackSegId)) {
        const linkedSub = subtitleById.get(fallbackSegId);
        return {
          id: selectedToken.id,
          transcriptSegmentId: fallbackSegId,
          expression: selectedToken.kanji,
          reading: selectedToken.furigana,
          meaning: selectedToken.meaning || "",
          japaneseMeaning: selectedToken.japaneseMeaning,
          description: selectedToken.description,
          type: selectedToken.type || "Word",
          collection: selectedToken.collection,
          jlptLevel: selectedToken.jlpt,
          timeInSeconds: linkedSub?.timeInSeconds,
          segmentJapanese: linkedSub?.japanese,
        };
      }
    }
    return null;
  }, [
    unitSelection,
    learningUnitById,
    selectedToken,
    contextSub?.id,
    subtitleById,
  ]);

  const effectiveSub = useMemo(() => {
    if (activeLearningUnit?.transcriptSegmentId) {
      return (
        subtitleById.get(activeLearningUnit.transcriptSegmentId) || contextSub
      );
    }
    return contextSub;
  }, [activeLearningUnit, subtitleById, contextSub]);

  const availableUnitTypes = useMemo(() => {
    const types = new Set<string>();
    allLearningUnits.forEach((u) => {
      if (u.type) types.add(u.type);
    });
    return Array.from(types);
  }, [allLearningUnits]);

  const filteredLearningUnits = useMemo(() => {
    const q = unitSearchQuery.trim().toLowerCase();
    return allLearningUnits.filter((u) => {
      if (unitTypeFilter !== "ALL" && u.type !== unitTypeFilter) return false;
      if (!q) return true;
      return (
        u.expression.toLowerCase().includes(q) ||
        (u.reading && u.reading.toLowerCase().includes(q)) ||
        (u.meaning && u.meaning.toLowerCase().includes(q)) ||
        (u.segmentJapanese && u.segmentJapanese.toLowerCase().includes(q)) ||
        (u.collection && u.collection.toLowerCase().includes(q))
      );
    });
  }, [allLearningUnits, unitSearchQuery, unitTypeFilter]);

  const pickerGroups = useMemo(() => {
    const currentUnits = contextSub?.id
      ? filteredLearningUnits.filter(
          (u) => u.transcriptSegmentId === contextSub.id
        )
      : [];
    const otherUnits = contextSub?.id
      ? filteredLearningUnits.filter(
          (u) => u.transcriptSegmentId !== contextSub.id
        )
      : filteredLearningUnits;

    return [
      { title: "Trong câu hiện tại", items: currentUnits },
      {
        title:
          currentUnits.length > 0
            ? "Đơn vị khác trong video"
            : "Tất cả trong video",
        items: otherUnits,
      },
    ].filter((group) => group.items.length > 0);
  }, [filteredLearningUnits, contextSub?.id]);

  const quickChips = useMemo(() => {
    const chips: string[] = [];
    if (activeLearningUnit?.expression) {
      chips.push(
        `Giải thích 「${activeLearningUnit.expression}」 trong ngữ cảnh này`
      );
      chips.push(
        `Cách dùng và sắc thái của 「${activeLearningUnit.expression}」 là gì?`
      );
    }
    if (effectiveSub?.japanese) {
      chips.push("Phân tích ngữ pháp và cách diễn đạt của câu thoại này");
      chips.push("Nếu đổi câu này sang kính ngữ (Keigo) thì nói thế nào?");
      chips.push(
        "Sắc thái của người nói trong câu này là lịch sự hay suồng sã?"
      );
    } else {
      chips.push("Giải thích giúp tôi ngữ pháp chính trong đoạn hội thoại này");
      chips.push("Có từ vựng công sở nào cần lưu ý ở đây không?");
      chips.push("Tóm tắt ý chính đoạn này giúp tôi");
    }
    return chips;
  }, [activeLearningUnit?.expression, effectiveSub?.japanese]);

  const loadMessages = useCallback(async () => {
    if (!videoId || isAssistantPreview) {
      setMessages([]);
      setHasMoreHistory(false);
      setHistoryError(null);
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
  }, [videoId, isAssistantPreview]);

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

  const handleUpgradeToHdFrame = async () => {
    if (!cropperFrame || !onCaptureHdVideoFrame || isUpgradingHd) return;
    try {
      setIsUpgradingHd(true);
      const hdDataUrl = await onCaptureHdVideoFrame(cropperFrame.timestampSeconds);
      if (hdDataUrl) {
        setCropperFrame((prev) =>
          prev
            ? {
                ...prev,
                dataUrl: hdDataUrl,
                canUpgradeHd: false,
              }
            : null
        );
      }
    } finally {
      setIsUpgradingHd(false);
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

    if (isAssistantPreview) {
      if (!text) return;
      const now = new Date();
      const message = {
        transcriptSegmentId: effectiveSub?.id || "",
        createdAt: now.toISOString(),
        status: "Completed",
      };
      setInputValue("");
      shouldScrollToBottomRef.current = true;
      setMessages((previous) => [
        ...previous,
        { ...message, id: `demo-user-${now.getTime()}`, role: "user", content: text },
        {
          ...message,
          id: `demo-assistant-${now.getTime()}`,
          role: "assistant",
          content:
            "Ví dụ: 「お預かりします」 dùng mẫu khiêm nhường 「お＋gốc động từ thể ます＋します」. " +
            "「預かる」 nghĩa là nhận giữ. Nhân viên hạ mình khi nói về hành động của mình với khách. " +
            "Trong tình huống này, có thể dịch là ‘Tôi xin nhận giữ giúp quý khách ạ.’",
        },
      ]);
      return;
    }

    if (!videoId || !UUID_REGEX.test(videoId)) {
      toast.error("Không xác định được video để gửi câu hỏi tới AI.");
      return;
    }

    const validUnitSegmentId =
      activeLearningUnit?.transcriptSegmentId &&
      UUID_REGEX.test(activeLearningUnit.transcriptSegmentId)
        ? activeLearningUnit.transcriptSegmentId
        : "";

    const segmentId =
      validUnitSegmentId || contextSub?.id || subtitles[0]?.id || "";
    if (!segmentId || !UUID_REGEX.test(segmentId)) {
      toast.error("Video chưa có dữ liệu câu thoại để gắn ngữ cảnh hỏi AI.");
      return;
    }

    const learningUnitId =
      activeLearningUnit?.id && UUID_REGEX.test(activeLearningUnit.id)
        ? activeLearningUnit.id
        : null;

    const localFile = pendingImageFile;
    const capturedTimeSec =
      pendingCapturedTimestamp ||
      currentTime ||
      effectiveSub?.timeInSeconds ||
      0;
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
          const errText = getAssistantErrorMessage(
            errData,
            "Trợ lý AI gặp sự cố khi xử lý câu hỏi."
          );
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
          const msg = getAssistantErrorMessage(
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

      const msg = getAssistantErrorMessage(err, "Kết nối luồng AI bị gián đoạn.");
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
      {isAssistantPreview && (
        <p className="shrink-0 border-b border-[#5B8267]/25 bg-[#5B8267]/10 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200">
          Chế độ demo · Câu trả lời soạn sẵn
        </p>
      )}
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
            const matchedUnit = msg.learningUnitId
              ? learningUnitById.get(msg.learningUnitId)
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
                  {/* Segment timestamp & Learning Unit context badges */}
                  {isUser && (matchedSub || matchedUnit) && (
                    <div className="flex flex-wrap items-center justify-between gap-1.5 text-[10px] text-[#5B8267] dark:text-[#7ba989]">
                      <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                        {matchedSub && (
                          <button
                            type="button"
                            onClick={() =>
                              onSeekSubtitle?.(
                                matchedSub.timeInSeconds,
                                matchedSub.id
                              )
                            }
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#5B8267]/10 hover:bg-[#5B8267]/20 transition-colors cursor-pointer font-mono shrink-0"
                            title={matchedSub.japanese}
                          >
                            <Clock className="w-2.5 h-2.5" />
                            <span>{formatShortTime(matchedSub.timeInSeconds)}</span>
                          </button>
                        )}
                        {matchedUnit && (
                          <button
                            type="button"
                            onClick={() => {
                              if (matchedSub) {
                                onSeekSubtitle?.(
                                  matchedSub.timeInSeconds,
                                  matchedSub.id
                                );
                              }
                              const segId =
                                msg.transcriptSegmentId ||
                                matchedUnit.transcriptSegmentId;
                              if (segId) {
                                onViewLearningUnitDetail?.(segId, matchedUnit.id);
                              }
                            }}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 transition-colors cursor-pointer font-medium max-w-[180px]"
                            title={`${getUnitTypeLabel(matchedUnit.type)}: ${matchedUnit.expression}${matchedUnit.meaning ? ` — ${matchedUnit.meaning}` : ""}`}
                          >
                            <BookOpen className="w-2.5 h-2.5 shrink-0" />
                            <span className="truncate font-japanese">
                              {matchedUnit.expression}
                            </span>
                          </button>
                        )}
                      </div>
                      {timeLabel && (
                        <span className="text-slate-400 font-normal inline-flex items-center gap-1 shrink-0 ml-auto">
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

        {/* Active Segment & Learning Unit Context Selector */}
        <div ref={unitPickerRef} className="relative space-y-1.5">
          {effectiveSub && (
            <button
              type="button"
              onClick={() =>
                onSeekSubtitle?.(effectiveSub.timeInSeconds, effectiveSub.id)
              }
              className="w-full text-left px-2.5 py-1 rounded-lg bg-[#5B8267]/10 dark:bg-[#5B8267]/15 border border-[#5B8267]/20 hover:bg-[#5B8267]/15 dark:hover:bg-[#5B8267]/25 transition-colors flex items-center gap-1.5 text-[11px] text-[#476852] dark:text-[#7ba989] cursor-pointer"
              title="Nhấn để tua video tới câu thoại ngữ cảnh này"
            >
              <Sparkles className="w-3 h-3 shrink-0" />
              <span className="font-mono shrink-0">
                {formatShortTime(effectiveSub.timeInSeconds)}
              </span>
              <span className="truncate font-japanese">
                {effectiveSub.japanese}
              </span>
            </button>
          )}

          {/* Learning Unit Picker Trigger */}
          <div className="flex items-center gap-1.5">
            {activeLearningUnit ? (
              <div className="flex-1 min-w-0 flex items-center gap-1 rounded-xl bg-white dark:bg-[#151f28] border border-[#5B8267]/35 dark:border-[#5B8267]/40 px-2 py-1 shadow-2xs">
                <button
                  type="button"
                  disabled={isAiResponding || isUploadingAttachment}
                  onClick={() => setIsUnitPickerOpen((prev) => !prev)}
                  className="flex-1 min-w-0 flex items-center gap-1.5 text-left cursor-pointer disabled:opacity-60"
                  title="Nhấn để đổi learning unit khác trong video"
                >
                  <span
                    className={`shrink-0 px-1.5 py-0.5 rounded-md text-[10px] font-semibold border ${getUnitTypeBadgeClass(
                      activeLearningUnit.type
                    )}`}
                  >
                    {getUnitTypeLabel(activeLearningUnit.type)}
                  </span>
                  <span className="font-japanese font-semibold text-xs text-slate-900 dark:text-white shrink-0 max-w-[120px] truncate">
                    {activeLearningUnit.expression}
                  </span>
                  {activeLearningUnit.meaning && (
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      — {activeLearningUnit.meaning}
                    </span>
                  )}
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-slate-400 shrink-0 ml-auto transition-transform ${
                      isUnitPickerOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                <button
                  type="button"
                  disabled={isAiResponding || isUploadingAttachment}
                  onClick={() => {
                    setUnitSelection({ mode: "none" });
                    setIsUnitPickerOpen(false);
                  }}
                  className="p-0.5 rounded-md text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors shrink-0 cursor-pointer disabled:opacity-50"
                  title="Bỏ chọn learning unit (chỉ hỏi theo câu thoại)"
                  aria-label="Bỏ chọn learning unit"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={isAiResponding || isUploadingAttachment}
                onClick={() => setIsUnitPickerOpen((prev) => !prev)}
                className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 hover:border-[#5B8267]/60 hover:bg-[#5B8267]/5 text-[11px] text-slate-600 dark:text-slate-300 transition-colors cursor-pointer disabled:opacity-50"
              >
                <span className="inline-flex items-center gap-1.5 min-w-0">
                  <Layers className="w-3.5 h-3.5 text-[#5B8267] shrink-0" />
                  <span className="truncate font-medium">
                    {isLoadingUnits && allLearningUnits.length === 0
                      ? "Đang tải danh sách learning unit..."
                      : allLearningUnits.length > 0
                        ? `Chọn learning unit bất kỳ (${allLearningUnits.length})`
                        : "Chọn learning unit để hỏi AI"}
                  </span>
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform ${
                    isUnitPickerOpen ? "rotate-180" : ""
                  }`}
                />
              </button>
            )}
          </div>

          {/* Learning Unit Searchable Popover */}
          {isUnitPickerOpen && (
            <div className="absolute bottom-full left-0 right-0 mb-2 z-40 max-h-[320px] flex flex-col rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] shadow-xl overflow-hidden">
              {/* Popover Header + Search */}
              <div className="p-2.5 border-b border-slate-100 dark:border-slate-800 space-y-2 shrink-0">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100">
                    <BookOpen className="w-3.5 h-3.5 text-[#5B8267]" />
                    <span>Chọn Learning Unit</span>
                    <span className="text-[10px] font-normal text-slate-400">
                      ({filteredLearningUnits.length}/{allLearningUnits.length})
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {activeLearningUnit && (
                      <button
                        type="button"
                        onClick={() => {
                          setUnitSelection({ mode: "none" });
                          setIsUnitPickerOpen(false);
                        }}
                        className="px-2 py-0.5 rounded-md text-[10px] font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
                      >
                        Bỏ chọn
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setIsUnitPickerOpen(false)}
                      className="p-1 rounded-md text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                      aria-label="Đóng danh sách learning unit"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    ref={unitSearchInputRef}
                    type="text"
                    value={unitSearchQuery}
                    onChange={(e) => setUnitSearchQuery(e.target.value)}
                    placeholder="Tìm từ, cách đọc, nghĩa hoặc câu thoại..."
                    className="w-full pl-8 pr-7 py-1.5 rounded-lg bg-slate-50 dark:bg-[#111923] border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#5B8267]"
                  />
                  {unitSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setUnitSearchQuery("")}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                      aria-label="Xóa từ khóa tìm kiếm"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>

                {availableUnitTypes.length > 1 && (
                  <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                    <button
                      type="button"
                      onClick={() => setUnitTypeFilter("ALL")}
                      className={`px-2 py-0.5 rounded-full text-[10px] font-medium whitespace-nowrap transition-colors cursor-pointer border ${
                        unitTypeFilter === "ALL"
                          ? "bg-[#5B8267] text-white border-[#5B8267]"
                          : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-transparent hover:border-slate-300 dark:hover:border-slate-600"
                      }`}
                    >
                      Tất cả
                    </button>
                    {availableUnitTypes.map((typeKey) => (
                      <button
                        key={typeKey}
                        type="button"
                        onClick={() => setUnitTypeFilter(typeKey)}
                        className={`px-2 py-0.5 rounded-full text-[10px] font-medium whitespace-nowrap transition-colors cursor-pointer border ${
                          unitTypeFilter === typeKey
                            ? "bg-[#5B8267] text-white border-[#5B8267]"
                            : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-transparent hover:border-slate-300 dark:hover:border-slate-600"
                        }`}
                      >
                        {getUnitTypeLabel(typeKey)}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Popover Unit List */}
              <div className="flex-1 overflow-y-auto p-1.5 space-y-2">
                {isLoadingUnits && allLearningUnits.length === 0 ? (
                  <div className="py-6 flex items-center justify-center gap-2 text-xs text-slate-400">
                    <Loader2 className="w-4 h-4 animate-spin text-[#5B8267]" />
                    <span>Đang tải danh sách learning unit...</span>
                  </div>
                ) : allLearningUnits.length === 0 ? (
                  <div className="py-6 text-center text-xs text-slate-400">
                    Video này chưa có learning unit nào.
                  </div>
                ) : pickerGroups.length === 0 ? (
                  <div className="py-6 text-center text-xs text-slate-400">
                    Không tìm thấy learning unit phù hợp.
                  </div>
                ) : (
                  pickerGroups.map((group) => (
                    <div key={group.title} className="space-y-1">
                      <div className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                        {group.title}
                      </div>
                      {group.items.map((unit) => {
                        const isSelected = activeLearningUnit?.id === unit.id;
                        return (
                          <button
                            key={unit.id}
                            type="button"
                            onClick={() => {
                              setUnitSelection({
                                mode: "picked",
                                unitId: unit.id,
                              });
                              setIsUnitPickerOpen(false);
                              setUnitSearchQuery("");
                            }}
                            className={`w-full text-left px-2.5 py-2 rounded-xl border transition-colors cursor-pointer space-y-0.5 ${
                              isSelected
                                ? "bg-[#5B8267]/10 dark:bg-[#5B8267]/20 border-[#5B8267]/40"
                                : "bg-transparent border-transparent hover:bg-slate-50 dark:hover:bg-slate-800/70"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                                <span className="font-japanese font-semibold text-xs text-slate-900 dark:text-white">
                                  {unit.expression}
                                </span>
                                {unit.reading &&
                                  unit.reading !== unit.expression && (
                                    <span className="font-japanese text-[11px] text-slate-500 dark:text-slate-400">
                                      ({unit.reading})
                                    </span>
                                  )}
                                <span
                                  className={`px-1.5 py-0.5 rounded-md text-[10px] font-medium border ${getUnitTypeBadgeClass(
                                    unit.type
                                  )}`}
                                >
                                  {getUnitTypeLabel(unit.type)}
                                </span>
                                {unit.jlptLevel && (
                                  <span className="px-1.5 py-0.5 rounded-md text-[10px] font-mono bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                                    {unit.jlptLevel}
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                {typeof unit.timeInSeconds === "number" && (
                                  <span className="text-[10px] font-mono text-slate-400">
                                    {formatShortTime(unit.timeInSeconds)}
                                  </span>
                                )}
                                {isSelected && (
                                  <Check className="w-3.5 h-3.5 text-[#5B8267]" />
                                )}
                              </div>
                            </div>
                            {unit.meaning && (
                              <p className="text-[11px] text-slate-600 dark:text-slate-300 line-clamp-1">
                                {unit.meaning}
                              </p>
                            )}
                            {unit.segmentJapanese && (
                              <p className="text-[10px] font-japanese text-slate-400 dark:text-slate-500 line-clamp-1">
                                {unit.segmentJapanese}
                              </p>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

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
              {onCaptureVideoFrame && !isAssistantPreview && (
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
        canUpgradeHd={Boolean(cropperFrame?.canUpgradeHd && onCaptureHdVideoFrame)}
        isUpgradingHd={isUpgradingHd}
        hidden={isUpgradingHd}
        onUpgradeToHdFrame={handleUpgradeToHdFrame}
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
