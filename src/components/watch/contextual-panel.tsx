"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  Sparkles,
  Volume2,
  BookOpen,
  RotateCcw,
  Star,
  Check,
  Users,
  User,
  ChevronDown,
  Loader2,
  Flag,
  AlertCircle,
} from "lucide-react";
import { SubtitleItem, WatchTabType, WordToken } from "@/types/watch";
import { cn } from "@/lib/utils";
import toast from "react-hot-toast";
import { srsApi } from "@/api/srs.api";
import { learningUnitApi } from "@/api/learning-unit.api";
import { proficiencyLevelApi } from "@/api/proficiency-levels.api";
import { LearningUnitDto } from "@/types/learning-unit";
import { ProficiencyLevelResponse } from "@/types/proficiency-level";
import {
  normalizeJlptLevelLabel,
  extractRawProficiencyLevel,
} from "@/services/learner-transcript-service";
import { getApiErrorMessage } from "@/lib/api-error";
import { LearnerReportModal } from "./learner-report-modal";
import { ContextualAiTab } from "./contextual-ai-tab";

interface LearnerCharacterSpeaker {
  id: string;
  name: string;
  japaneseName?: string;
  themeColor: string;
  avatarUrl?: string;
  linesCount: number;
}

interface ContextualPanelProps {
  videoId?: string;
  isCurated?: boolean;
  isReportDisabled?: boolean;
  reportDisabledReason?: string;
  subtitles: SubtitleItem[];
  activeSubtitleId: string;
  currentTime?: number;
  onSeekSubtitle: (timeInSeconds: number, subtitleId: string) => void;
  selectedToken?: WordToken | null;
  activeTab?: WatchTabType;
  onTabChange?: (tab: WatchTabType) => void;
  onSelectToken?: (token: WordToken) => void;
  onViewLearningUnitDetail?: (
    segmentId: string,
    learningUnitId: string
  ) => void;
  savedItemsSyncKey?: number;
  onCaptureVideoFrame?: () => Promise<{
    dataUrl: string;
    timestampSeconds: number;
    canUpgradeHd?: boolean;
  } | null>;
  onCaptureHdVideoFrame?: (timestampSeconds: number) => Promise<string | null>;
  className?: string;
}

export function ContextualPanel({
  videoId,
  isCurated,
  isReportDisabled = false,
  reportDisabledReason,
  subtitles,
  activeSubtitleId,
  currentTime,
  onSeekSubtitle,
  selectedToken,
  activeTab: externalActiveTab,
  onTabChange,
  onSelectToken,
  onViewLearningUnitDetail,
  savedItemsSyncKey,
  onCaptureVideoFrame,
  onCaptureHdVideoFrame,
  className,
}: ContextualPanelProps) {
  const [internalActiveTab, setInternalActiveTab] = useState<WatchTabType>("notes");
  const [reportingUnit, setReportingUnit] = useState<{
    id?: string;
    segmentId?: string;
    expression?: string;
    reading?: string;
    meaning?: string;
    sentenceJp?: string;
    subtitleVn?: string;
    timestampStr?: string;
    speaker?: SubtitleItem["speaker"];
  } | null>(null);

  // Trạng thái phát lại câu 1 lần (tự động reset sau 1 giây, không lặp riết)
  const [replayingSubtitleId, setReplayingSubtitleId] = useState<string | null>(null);

  // State lưu từ vựng vào Flashcard SRS (Part 3.1)
  const [savedTokenIds, setSavedTokenIds] = useState<Set<string>>(new Set());
  const [savedItemMap, setSavedItemMap] = useState<Map<string, string>>(new Map()); // tokenId/meaningId -> srsItemId
  const [isSavingToken, setIsSavingToken] = useState<boolean>(false);
  const [proficiencyLevels, setProficiencyLevels] = useState<ProficiencyLevelResponse[]>([]);
  const unitDetailCacheRef = useRef<Map<string, LearningUnitDto>>(new Map());
  const [liveUnitDetail, setLiveUnitDetail] = useState<LearningUnitDto | null>(null);

  useEffect(() => {
    let isMounted = true;
    proficiencyLevelApi
      .getAll()
      .then((levels) => {
        if (isMounted && Array.isArray(levels)) {
          setProficiencyLevels(levels);
        }
      })
      .catch(() => {});
    return () => {
      isMounted = false;
    };
  }, []);

  // Tự động đồng bộ các từ vựng đã có trong Sổ tay SRS của người học
  useEffect(() => {
    let isMounted = true;
    const fetchSavedItems = async () => {
      try {
        const items = await srsApi.getSavedItems({ pageSize: 100 });
        if (!isMounted) return;
        const savedIds = new Set<string>();
        const map = new Map<string, string>();
        items.forEach((item) => {
          if (item.meaningId) {
            savedIds.add(item.meaningId);
            map.set(item.meaningId, item.id);
          }
          if (item.knowledgeMeaningId) {
            savedIds.add(item.knowledgeMeaningId);
            map.set(item.knowledgeMeaningId, item.id);
          }
          if (item.learningUnitId) {
            savedIds.add(item.learningUnitId);
            map.set(item.learningUnitId, item.id);
          }
          if (item.expression) {
            savedIds.add(item.expression);
            map.set(item.expression, item.id);
          }
        });
        setSavedTokenIds(savedIds);
        setSavedItemMap(map);
      } catch (err) {
        // Không gián đoạn nếu học viên chưa đăng nhập hoặc offline
      }
    };
    fetchSavedItems();

    // Tự động làm mới dữ liệu khi người dùng quay lại tab/cửa sổ video hoặc có sự kiện thay đổi từ vựng
    const handleFocus = () => {
      fetchSavedItems();
    };
    const handleVisibilityChange = () => {
      if (typeof document !== "undefined" && document.visibilityState === "visible") {
        fetchSavedItems();
      }
    };
    const handleSrsChanged = () => {
      fetchSavedItems();
    };

    window.addEventListener("focus", handleFocus);
    window.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("srs_saved_items_changed", handleSrsChanged);

    return () => {
      isMounted = false;
      window.removeEventListener("focus", handleFocus);
      window.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("srs_saved_items_changed", handleSrsChanged);
    };
  }, [savedItemsSyncKey]);

  // Trạng thái bộ lọc nhân vật (Filter Character Speaker giống Curator)
  const [selectedSpeakerFilter, setSelectedSpeakerFilter] = useState<string>("all");
  const [isCharFilterDropdownOpen, setIsCharFilterDropdownOpen] = useState<boolean>(false);

  // Thống kê nhân vật và số câu thoại xuất hiện
  const charactersWithCounts = useMemo<LearnerCharacterSpeaker[]>(() => {
    const map = new Map<string, LearnerCharacterSpeaker>();

    subtitles.forEach((sub) => {
      if (sub.speaker) {
        const isUnassigned =
          !sub.speaker.name ||
          sub.speaker.name === "Chưa gán vai" ||
          sub.speaker.name.toLowerCase().startsWith("spk_");

        const id = isUnassigned
          ? "unassigned"
          : (sub.speaker.id || sub.speaker.speakerLabel || sub.speaker.name || "unknown");
        const name: string = isUnassigned ? "Chưa gán vai" : (sub.speaker.name || "Chưa gán vai");
        const japaneseName: string | undefined = isUnassigned ? undefined : (sub.speaker.japaneseName || undefined);
        const themeColor: string = isUnassigned ? "#94a3b8" : (sub.speaker.themeColor || "#5B8267");
        const avatarUrl: string | undefined = isUnassigned ? undefined : (sub.speaker.avatarUrl || (sub.speaker as any).avatar || undefined);

        const existing = map.get(id);
        if (existing) {
          existing.linesCount += 1;
          if (!existing.avatarUrl && avatarUrl) {
            existing.avatarUrl = avatarUrl;
          }
        } else {
          map.set(id, {
            id,
            name,
            japaneseName,
            themeColor,
            avatarUrl,
            linesCount: 1,
          });
        }
      }
    });

    return Array.from(map.values());
  }, [subtitles]);

  const activeFilteredCharacter =
    selectedSpeakerFilter === "all"
      ? null
      : charactersWithCounts.find((c) => c.id === selectedSpeakerFilter) || null;

  // Danh sách phụ đề sau khi lọc theo nhân vật
  const filteredSubtitles = useMemo(() => {
    if (selectedSpeakerFilter === "all") {
      return subtitles;
    }
    return subtitles.filter((sub) => {
      const isUnassigned =
        !sub.speaker?.name ||
        sub.speaker.name === "Chưa gán vai" ||
        sub.speaker.name.toLowerCase().startsWith("spk_");

      if (selectedSpeakerFilter === "unassigned") {
        return isUnassigned;
      }
      const id = sub.speaker?.id || sub.speaker?.speakerLabel || sub.speaker?.name;
      return id === selectedSpeakerFilter;
    });
  }, [subtitles, selectedSpeakerFilter]);

  const activeTab = externalActiveTab !== undefined ? externalActiveTab : internalActiveTab;
  const handleTabChange = (tab: WatchTabType) => {
    if (onTabChange) {
      onTabChange(tab);
    } else {
      setInternalActiveTab(tab);
    }
  };

  // Tự động chuyển thẳng sang tab 'notes' (Giải thích & Ghi chú) khi người dùng nhấp vào từ trên phụ đề
  useEffect(() => {
    if (selectedToken) {
      handleTabChange("notes");
    }
  }, [selectedToken]);

  // Ref danh sách phụ đề & Tự động cuộn xuống câu thoại tương ứng với timestamp đang phát
  const transcriptListRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!activeSubtitleId || activeTab !== "transcript") return;
    const container = transcriptListRef.current;
    if (!container) return;

    let rafId = window.requestAnimationFrame(() => {
      const activeEl = container.querySelector<HTMLElement>(
        `[data-subtitle-id="${activeSubtitleId}"]`
      );
      if (!activeEl) return;

      // Tính toán khoảng cách để cuộn mượt mà đưa câu thoại đang nói vào giữa khung nhìn (tránh giật toàn trang)
      const containerRect = container.getBoundingClientRect();
      const activeRect = activeEl.getBoundingClientRect();
      const offset = activeRect.top - containerRect.top;
      const targetScrollTop =
        container.scrollTop +
        offset -
        container.clientHeight / 2 +
        activeEl.clientHeight / 2;

      container.scrollTo({
        top: Math.max(0, targetScrollTop),
        behavior: "smooth",
      });
    });

    return () => window.cancelAnimationFrame(rafId);
  }, [activeSubtitleId, activeTab, filteredSubtitles.length]);

  const activeSub = subtitles.find((s) => s.id === activeSubtitleId) || subtitles[0];

  const baseToken: WordToken | null =
    selectedToken ||
    (activeSub?.learningUnits?.[0]
      ? {
          id: activeSub.learningUnits[0].id,
          meaningId:
            activeSub.learningUnits[0].meaningId ||
            activeSub.learningUnits[0].id,
          transcriptSegmentId:
            activeSub.learningUnits[0].transcriptSegmentId || activeSub.id,
          kanji: activeSub.learningUnits[0].expression,
          furigana: activeSub.learningUnits[0].reading,
          meaning: activeSub.learningUnits[0].meaning,
          japaneseMeaning: activeSub.learningUnits[0].japaneseMeaning,
          description: activeSub.learningUnits[0].description,
          jlpt: activeSub.learningUnits[0].jlptLevel || undefined,
          collection: activeSub.learningUnits[0].collection,
          type: activeSub.learningUnits[0].type,
          isKnowledgeUnitActive:
            activeSub.learningUnits[0].isKnowledgeUnitActive,
        }
      : activeSub?.tokens?.find((t) => t.meaning) || null);

  useEffect(() => {
    const segId =
      baseToken?.segmentId || baseToken?.transcriptSegmentId || activeSub?.id;
    const luId = baseToken?.id;
    if (!videoId || !segId || !luId || luId.startsWith("tok-") || luId.startsWith("lu-")) {
      setLiveUnitDetail(null);
      return;
    }

    const cacheKey = `${videoId}::${segId}::${luId}`;
    const cached = unitDetailCacheRef.current.get(cacheKey);
    if (cached) {
      setLiveUnitDetail(cached);
      return;
    }

    let isMounted = true;
    learningUnitApi
      .getLearningUnitById(videoId, segId, luId)
      .then((detail) => {
        if (!isMounted || !detail) return;
        unitDetailCacheRef.current.set(cacheKey, detail);
        setLiveUnitDetail(detail);
      })
      .catch(() => {
        if (isMounted) setLiveUnitDetail(null);
      });

    return () => {
      isMounted = false;
    };
  }, [videoId, baseToken?.id, baseToken?.segmentId, baseToken?.transcriptSegmentId, activeSub?.id]);

  const currentToken: WordToken | null = useMemo(() => {
    if (!baseToken) return null;
    const matchedDetail =
      liveUnitDetail && liveUnitDetail.id === baseToken.id ? liveUnitDetail : null;

    const resolvedJlpt =
      normalizeJlptLevelLabel(
        extractRawProficiencyLevel(matchedDetail),
        proficiencyLevels
      ) ||
      normalizeJlptLevelLabel(baseToken.jlpt, proficiencyLevels);

    if (!matchedDetail) {
      return {
        ...baseToken,
        jlpt: resolvedJlpt,
      };
    }

    return {
      ...baseToken,
      meaningId: matchedDetail.knowledgeMeaning?.id || baseToken.meaningId,
      kanji: matchedDetail.knowledgeUnit?.expression || baseToken.kanji,
      furigana: matchedDetail.knowledgeUnit?.reading || baseToken.furigana,
      meaning: matchedDetail.knowledgeMeaning?.meaning || baseToken.meaning,
      japaneseMeaning:
        matchedDetail.knowledgeMeaning?.japaneseMeaning ?? baseToken.japaneseMeaning,
      description:
        matchedDetail.knowledgeMeaning?.description ?? baseToken.description,
      collection:
        matchedDetail.knowledgeUnit?.knowledgeCollection?.name ||
        baseToken.collection,
      type: matchedDetail.knowledgeUnit?.knowledgeType || baseToken.type,
      jlpt: resolvedJlpt,
      isKnowledgeUnitActive:
        typeof matchedDetail.knowledgeUnit?.isActive === "boolean"
          ? matchedDetail.knowledgeUnit.isActive
          : baseToken.isKnowledgeUnitActive,
    };
  }, [baseToken, liveUnitDetail, proficiencyLevels]);

  const isTokenSaved = currentToken
    ? savedTokenIds.has(currentToken.id) ||
      (currentToken.meaningId
        ? savedTokenIds.has(currentToken.meaningId)
        : false) ||
      savedTokenIds.has(currentToken.kanji)
    : false;

  const isUnitInactive = currentToken?.isKnowledgeUnitActive === false;
  const isMeaningRevoked = Boolean(
    liveUnitDetail &&
      currentToken &&
      liveUnitDetail.id === currentToken.id &&
      liveUnitDetail.knowledgeMeaning?.isActive === false
  );
  const isSaveBlocked = !isTokenSaved && (isUnitInactive || isMeaningRevoked);

  const handleToggleSaveFlashcard = async () => {
    if (!currentToken || isSavingToken) return;
    if (!isTokenSaved && (isUnitInactive || isMeaningRevoked)) return;
    const isCurrentlySaved = isTokenSaved;
    const targetId = currentToken.id;
    if (!isCurrentlySaved) {
      setIsSavingToken(true);

      // 1. Xác định chính xác meaningId thuộc bảng knowledge_meanings
      let targetMeaningId = currentToken.meaningId;

      // Nếu meaningId chưa có hoặc đang trùng với ID của LearningUnit (dấu hiệu chưa resolve đúng knowledgeMeaning):
      if ((!targetMeaningId || targetMeaningId === currentToken.id) && videoId) {
        const segId = currentToken.segmentId || currentToken.transcriptSegmentId || activeSubtitleId;
        const luId = currentToken.id;
        if (segId && luId && !luId.startsWith("tok-") && !luId.startsWith("lu-")) {
          try {
            const detail = await learningUnitApi.getLearningUnitById(videoId, segId, luId);
            if (detail?.knowledgeMeaning?.id) {
              targetMeaningId = detail.knowledgeMeaning.id;
            }
          } catch (detailErr) {
            console.warn("Không thể tải chi tiết learning unit để lấy knowledgeMeaningId:", detailErr);
          }
        }
      }

      if (!targetMeaningId || targetMeaningId.startsWith("tok-") || targetMeaningId.startsWith("lu-")) {
        setIsSavingToken(false);
        toast.error("Đơn vị học tập này chưa có thông tin nét nghĩa hợp lệ để lưu vào Sổ tay.", {
          id: `srs-save-error-${targetId}`,
        });
        return;
      }

      // Optimistic state update
      setSavedTokenIds((prev) => {
        const next = new Set(prev);
        next.add(targetId);
        next.add(targetMeaningId);
        next.add(currentToken.kanji);
        return next;
      });

      try {
        // Gọi API chuẩn SRS 2.0: POST /api/srs/saved-items ({ meaningId }) -> trả về savedItemId (UUID)
        const savedItemId = await srsApi.saveSavedItem({
          meaningId: targetMeaningId,
        });
        if (savedItemId) {
          setSavedItemMap((prev) => {
            const next = new Map(prev);
            next.set(targetId, savedItemId);
            next.set(targetMeaningId, savedItemId);
            next.set(currentToken.kanji, savedItemId);
            return next;
          });
        }

        toast.success(`Đã lưu 「${currentToken.kanji}」 vào Sổ tay ôn tập !`, {
          id: `srs-save-${targetId}`,
          duration: 3000,
        });
        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("srs_saved_items_changed"));
        }
      } catch (err: any) {
        const errCode = err?.response?.data?.errorCode || err?.response?.data?.code;
        const msgLower = String(
          err?.response?.data?.message || err?.response?.data?.detail || ""
        ).toLowerCase();

        // Chỉ giữ trạng thái đã lưu khi thực sự là lỗi trùng thẻ (tránh bắt nhầm 409 CANNOT_ACTIVATE_REVOKED)
        if (
          errCode !== "SAVED_ITEM.CANNOT_ACTIVATE_REVOKED" &&
          (errCode === "SAVED_ITEM.DUPLICATE_MEANING" ||
            errCode === "SAVED_ITEM.ALREADY_EXISTS" ||
            msgLower.includes("duplicate") ||
            msgLower.includes("already exists"))
        ) {
          // Giữ nguyên trạng thái đã lưu trên UI và thông báo nhẹ nhàng
          toast(`Từ vựng 「${currentToken.kanji}」 đã có trong Sổ tay ôn tập của bạn rồi!`, {
            id: `srs-save-${targetId}`,
            duration: 3000,
            icon: "ℹ️",
          });
        } else {
          // Rollback optimistic state nếu là lỗi khác
          setSavedTokenIds((prev) => {
            const next = new Set(prev);
            next.delete(targetId);
            next.delete(targetMeaningId);
            next.delete(currentToken.kanji);
            return next;
          });
          console.error("Lỗi khi lưu từ vào SRS:", err);
          toast.error(
            getApiErrorMessage(err, "Không thể lưu từ vựng vào Sổ tay. Vui lòng thử lại!"),
            { id: `srs-save-error-${targetId}` }
          );
        }
      } finally {
        setIsSavingToken(false);
      }
    } else {
      const meaningId = currentToken.meaningId || currentToken.id;
      setIsSavingToken(true);
      // Optimistic update: gỡ bỏ từ vựng trên UI
      setSavedTokenIds((prev) => {
        const next = new Set(prev);
        next.delete(targetId);
        if (meaningId) next.delete(meaningId);
        next.delete(currentToken.kanji);
        return next;
      });

      let targetSrsItemId =
        savedItemMap.get(targetId) ||
        savedItemMap.get(meaningId) ||
        savedItemMap.get(currentToken.kanji);

      // Nếu chưa có savedItemId trong map cục bộ (ví dụ sau khi F5), truy vấn nhanh từ Backend
      if (!targetSrsItemId) {
        try {
          const items = await srsApi.getSavedItems({ pageSize: 100 });
          const matched = items.find(
            (it) =>
              (meaningId && (it.meaningId === meaningId || it.knowledgeMeaningId === meaningId)) ||
              (targetId && it.learningUnitId === targetId) ||
              (currentToken.kanji && it.expression === currentToken.kanji)
          );
          if (matched?.id) {
            targetSrsItemId = matched.id;
          }
        } catch (fetchErr) {
          console.warn("Không thể tải danh sách SRS để tìm savedItemId cần gỡ bỏ:", fetchErr);
        }
      }

      let deleteSucceeded = true;

      if (targetSrsItemId && !targetSrsItemId.startsWith("tok-") && !targetSrsItemId.startsWith("lu-")) {
        try {
          await srsApi.deleteSavedItem(targetSrsItemId);
          setSavedItemMap((prev) => {
            const next = new Map(prev);
            next.delete(targetId);
            next.delete(meaningId);
            next.delete(currentToken.kanji);
            return next;
          });
        } catch (err: any) {
          if (err?.response?.status === 404) {
            // Đã bị xóa trước đó ở phía Backend -> vẫn xóa map cục bộ
            setSavedItemMap((prev) => {
              const next = new Map(prev);
              next.delete(targetId);
              next.delete(meaningId);
              next.delete(currentToken.kanji);
              return next;
            });
          } else {
            deleteSucceeded = false;
            // Rollback optimistic state nếu lỗi mạng / server
            setSavedTokenIds((prev) => {
              const next = new Set(prev);
              next.add(targetId);
              if (meaningId) next.add(meaningId);
              next.add(currentToken.kanji);
              return next;
            });
            console.error("Xóa từ khỏi Sổ tay qua Backend thất bại:", err);
            toast.error(
              getApiErrorMessage(err, "Không thể gỡ từ vựng khỏi Sổ tay. Vui lòng thử lại!")
            );
          }
        }
      }

      if (deleteSucceeded) {
        toast(`Đã gỡ 「${currentToken.kanji}」 khỏi Sổ tay ôn tập !`, {
          id: `srs-save-${targetId}`,
          duration: 2500,
        });
        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("srs_saved_items_changed"));
        }
      }
      setIsSavingToken(false);
    }
  };

  // Hàm xử lý phát lại câu ĐÚNG 1 LẦN (bấm 1 lần là phát lại rồi thôi, không giữ lặp mãi)
  const handleReplayOnce = (sub: SubtitleItem) => {
    onSeekSubtitle(sub.timeInSeconds, sub.id);
    setReplayingSubtitleId(sub.id);
    setTimeout(() => {
      setReplayingSubtitleId(null);
    }, 1200);
  };

  return (
    <aside
      className={cn(
        "w-full flex-shrink-0 flex flex-col bg-white dark:bg-[#111923] rounded-2xl border border-gray-200 dark:border-slate-800 overflow-hidden shadow-sm z-10 transition-all duration-300 h-full min-h-0",
        className || "lg:col-span-4"
      )}
      data-purpose="contextual-learning"
    >
      {/* 1. Tab Navigation Header (Màu chủ đạo: 🟢 Xanh matcha #5B8267) */}
      <div className="flex border-b border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-[#0d141d] flex-shrink-0 select-none">
        <button
          type="button"
          onClick={() => handleTabChange("notes")}
          className={cn(
            "flex-1 py-2.5 px-1 text-[11px] font-bold tracking-tight uppercase whitespace-nowrap text-center transition-all duration-150 border-b-2",
            activeTab === "notes"
              ? "border-[#5B8267] text-[#5B8267] dark:text-[#7ba989] bg-white dark:bg-[#111923] shadow-xs"
              : "border-transparent text-gray-500 dark:text-slate-400 hover:text-[#5B8267] dark:hover:text-[#7ba989] hover:bg-gray-100/60 dark:hover:bg-slate-800/60"
          )}
        >
          Giải thích &amp; Ghi chú
        </button>

        <button
          type="button"
          onClick={() => handleTabChange("ai")}
          className={cn(
            "flex-1 py-2.5 px-1 text-[11px] font-bold tracking-tight uppercase whitespace-nowrap text-center transition-all duration-150 border-b-2",
            activeTab === "ai"
              ? "border-[#5B8267] text-[#5B8267] dark:text-[#7ba989] bg-white dark:bg-[#111923] shadow-xs"
              : "border-transparent text-gray-500 dark:text-slate-400 hover:text-[#5B8267] dark:hover:text-[#7ba989] hover:bg-gray-100/60 dark:hover:bg-slate-800/60"
          )}
        >
          Trợ lý AI
        </button>

        <button
          type="button"
          onClick={() => handleTabChange("transcript")}
          className={cn(
            "flex-1 py-2.5 px-1 text-[11px] font-bold tracking-tight uppercase whitespace-nowrap text-center transition-all duration-150 border-b-2",
            activeTab === "transcript"
              ? "border-[#5B8267] text-[#5B8267] dark:text-[#7ba989] bg-white dark:bg-[#111923] shadow-xs"
              : "border-transparent text-gray-500 dark:text-slate-400 hover:text-[#5B8267] dark:hover:text-[#7ba989] hover:bg-gray-100/60 dark:hover:bg-slate-800/60"
          )}
        >
          Phụ đề
        </button>
      </div>

      {/* 2. Tab Content Areas */}
      <div className="flex-1 min-h-0 flex flex-col">
        {/* TAB 1: GIẢI THÍCH & GHI CHÚ (Tra cứu tức thì) */}
                {activeTab === "notes" && (
                  <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5 text-xs text-slate-700 dark:text-slate-300">
                    {!currentToken ? (
                      <div className="p-8 text-center bg-slate-50 dark:bg-[#16202c] rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 text-slate-400 dark:text-slate-500 space-y-2.5">
                        <div className="w-10 h-10 rounded-xl bg-[#5B8267]/10 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#a3c4ad] flex items-center justify-center mx-auto">
                          <BookOpen className="w-5 h-5" />
                        </div>
                <h4 className="text-xs font-bold text-slate-700 dark:text-slate-200">Tra cứu từ vựng &amp; Ngữ pháp</h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 max-w-xs mx-auto leading-relaxed">
                  Nhấp vào bất kỳ từ vựng hoặc đơn vị học tập nào trên câu phụ đề bên dưới video để tra cứu ý nghĩa chi tiết và lưu Flashcard SRS.
                </p>
              </div>
            ) : (
              /* Card Tra cứu từ vựng chi tiết */
              <div className="p-4 sm:p-4.5 bg-slate-50/90 dark:bg-[#16202c] rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs space-y-3">
                {/* Header Card: Tag đang chọn */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#5B8267] dark:text-[#b5dec0] bg-[#5B8267]/10 dark:bg-[#5B8267]/25 px-2 py-0.5 rounded-md border border-[#5B8267]/30 dark:border-[#7da78c]/50 inline-block">
                      {currentToken.collection || "Từ vựng / Thuật ngữ"}
                    </span>
                    {currentToken.jlpt && (
                      <span className="text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-300 px-1.5 py-0.5 rounded">
                        {currentToken.jlpt}
                      </span>
                    )}
                  </div>
                  {currentToken.type && (
                    <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-400 bg-slate-200/60 dark:bg-slate-800 px-2 py-0.5 rounded">
                      {currentToken.type}
                    </span>
                  )}
                </div>

                {/* Kanji & Furigana chuẩn Noto Sans JP */}
                <div className="pt-0.5">
                  {currentToken.furigana && (
                    <p className="font-japanese text-xs text-[#5B8267] dark:text-[#a3c4ad] font-semibold leading-none mb-1">
                      {currentToken.furigana}
                    </p>
                  )}
                  <h3 className="font-japanese text-2xl font-bold text-slate-900 dark:text-white leading-tight">
                    {currentToken.kanji}
                  </h3>
                  {currentToken.romaji && (
                    <p className="text-[11px] text-slate-400 italic mt-0.5 font-mono">
                      /{currentToken.romaji}/
                    </p>
                  )}
                </div>

                {/* Âm Hán Việt */}
                {currentToken.sinoVietnamese && (
                  <div className="flex items-center gap-1.5 text-xs bg-white dark:bg-[#111923] px-2.5 py-1 rounded-lg border border-slate-200/80 dark:border-slate-800">
                    <span className="font-semibold text-slate-500 dark:text-slate-400">Hán Việt:</span>
                    <span className="font-bold text-slate-800 dark:text-slate-100 tracking-wider uppercase">
                      {currentToken.sinoVietnamese}
                    </span>
                  </div>
                )}

                {/* Định nghĩa tiếng Việt theo ngữ cảnh */}
                <div className="pt-1 text-slate-700 dark:text-slate-300 leading-relaxed">
                  <span className="font-semibold text-slate-800 dark:text-slate-200">Ý nghĩa: </span>
                  <span>{currentToken.meaning || "Từ vựng tiếng Nhật trong ngữ cảnh câu."}</span>
                </div>

                {/* Ý nghĩa tiếng Nhật gốc nếu có */}
                {currentToken.japaneseMeaning && (
                  <div className="p-2.5 rounded-lg bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-300">
                    <span className="font-semibold text-slate-700 dark:text-slate-200">Giải nghĩa tiếng Nhật: </span>
                    <span className="font-japanese font-medium text-slate-800 dark:text-slate-100">{currentToken.japaneseMeaning}</span>
                  </div>
                )}

                {/* Ghi chú ngữ cảnh / giải thích chi tiết */}
                {currentToken.description && (
                  <div className="text-[11px] text-slate-500 dark:text-amber-200/80 italic bg-amber-50/50 dark:bg-amber-950/20 p-2 rounded border border-amber-200/40 dark:border-amber-800/40">
                    💡 {currentToken.description}
                  </div>
                )}

                {/* Nút [⭐ Lưu vào Flashcard SRS] - Phối hợp: 🔵 Xanh trời (#2E90D9) + ⭐ Cam mật ong (#E8A33D) -> Chuyển 🟢 Xanh matcha (#5B8267) khi đã lưu */}
                <div className="pt-2 space-y-2.5">
                  <button
                    type="button"
                    disabled={isSavingToken || isSaveBlocked}
                    onClick={handleToggleSaveFlashcard}
                    className={cn(
                      "w-full py-2.5 px-3.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all duration-200 shadow-xs disabled:opacity-75 disabled:cursor-not-allowed",
                      !isSaveBlocked && "active:scale-[0.98] cursor-pointer",
                      isSaveBlocked
                        ? "bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-300 dark:border-slate-700"
                        : isTokenSaved
                          ? "bg-[#5B8267] hover:bg-[#4d6f57] text-white border border-[#476852] shadow-sm"
                          : "bg-[#2E90D9] hover:bg-[#257bbb] text-white"
                    )}
                  >
                    {isSavingToken ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin text-white" />
                        <span>{isTokenSaved ? "Đang gỡ bỏ..." : "Đang lưu vào Sổ tay..."}</span>
                      </>
                    ) : isSaveBlocked ? (
                      <>
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>
                          {isMeaningRevoked ? "Đã ngừng sử dụng" : "Tạm ẩn — chưa thể lưu SRS"}
                        </span>
                      </>
                    ) : isTokenSaved ? (
                      <>
                        <Check className="w-4 h-4 text-white" />
                        <span>Đã lưu vào Flashcard SRS</span>
                      </>
                    ) : (
                      <>
                        <Star className="w-4 h-4 fill-[#E8A33D] text-[#E8A33D]" />
                        <span>Lưu vào Flashcard SRS</span>
                      </>
                    )}
                  </button>

                  {isSaveBlocked && (
                    <div className="flex items-start gap-2 p-2.5 rounded-xl bg-amber-50/90 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 text-[11px] text-amber-800 dark:text-amber-200 leading-relaxed">
                      <AlertCircle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                      <span>
                        {isMeaningRevoked
                          ? "Ý nghĩa từ vựng này đã ngừng sử dụng, không thể lưu ôn tập."
                          : "Từ vựng này hiện đang tạm ẩn nên tạm thời chưa thể lưu ôn tập."}
                      </span>
                    </div>
                  )}

                  {/* Nút Báo cáo từ vựng này */}
                  <div className="flex items-center justify-end pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        const timeSec = activeSub?.timeInSeconds ?? 0;
                        const hrs = Math.floor(timeSec / 3600);
                        const mins = Math.floor((timeSec % 3600) / 60);
                        const secs = Math.floor(timeSec % 60);
                        const tStr = `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
                        setReportingUnit({
                          id: currentToken.id,
                          segmentId: activeSub?.id,
                          expression: currentToken.kanji,
                          reading: currentToken.furigana,
                          meaning: currentToken.meaning,
                          sentenceJp: activeSub?.japanese,
                          subtitleVn: activeSub?.vietnamese,
                          timestampStr: tStr,
                          speaker: activeSub?.speaker,
                        });
                      }}
                      className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
                      title="Báo cáo sai sót về từ vựng này (gán sai từ, nghĩa sai...)"
                    >
                      <Flag className="w-3.5 h-3.5 text-rose-500" />
                      <span>Báo cáo từ vựng này</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Danh sách các đơn vị học tập trong câu thoại này */}
            {activeSub?.learningUnits && activeSub.learningUnits.length > 0 && (
              <div className="space-y-2 pt-1">
                <h4 className="font-bold text-slate-800 dark:text-slate-200 flex items-center justify-between uppercase text-[11px] tracking-wider">
                  <span className="flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#5B8267]" />
                    Đơn vị học tập trong câu ({activeSub.learningUnits.length})
                  </span>
                </h4>
                <div className="space-y-1.5">
                  {activeSub.learningUnits.map((lu) => {
                    const isSelected =
                      currentToken?.id === lu.id ||
                      currentToken?.kanji === lu.expression ||
                      (currentToken?.kanji && lu.expression.startsWith(currentToken.kanji));
                    return (
                      <button
                        key={lu.id}
                        type="button"
                        onClick={() => {
                          onSelectToken?.({
                            id: lu.id,
                            segmentId: lu.segmentId || activeSub.id,
                            meaningId: lu.meaningId || lu.id,
                            transcriptSegmentId:
                              lu.transcriptSegmentId || activeSub.id,
                            kanji: lu.expression,
                            furigana: lu.reading,
                            meaning: lu.meaning,
                            japaneseMeaning: lu.japaneseMeaning,
                            description: lu.description,
                            jlpt: lu.jlptLevel,
                            collection: lu.collection,
                            type: lu.type,
                          });
                          onViewLearningUnitDetail?.(
                            lu.segmentId || activeSub.id,
                            lu.id
                          );
                        }}
                        className={cn(
                          "w-full text-left p-2.5 rounded-xl border transition-all flex items-start justify-between gap-2 cursor-pointer group hover:shadow-xs",
                          isSelected
                            ? "bg-[#5B8267]/10 dark:bg-[#5B8267]/20 border-[#5B8267] shadow-xs"
                            : "bg-white dark:bg-[#16202c] hover:bg-slate-50 dark:hover:bg-slate-800/80 border-slate-200/80 dark:border-slate-800"
                        )}
                        title={`Xem chi tiết Đơn vị học tập: ${lu.expression}`}
                      >
                        <div className="min-w-0">
                          <div className="font-japanese font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                            <span>{lu.expression}</span>
                            {lu.reading && lu.reading !== lu.expression && (
                              <span className="text-[11px] font-normal text-[#5B8267]">
                                【{lu.reading}】
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-600 dark:text-slate-400 truncate mt-0.5">
                            {lu.meaning}
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-1 shrink-0">
                          <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                            {lu.collection}
                          </span>
                          <span className="text-[9px] text-[#5B8267] dark:text-[#a3c4ad] font-semibold flex items-center gap-0.5 group-hover:underline">
                            <span>Chi tiết</span>
                            <span>→</span>
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Phân tích ngữ pháp thực tế nếu có trong đơn vị học tập */}
            {activeSub?.learningUnits &&
              activeSub.learningUnits.some(
                (lu) =>
                  lu.type?.toLowerCase() === "grammar" ||
                  lu.collection?.toLowerCase().includes("grammar")
              ) && (
                <div className="space-y-2 pt-1">
                  <h4 className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5 uppercase text-[11px] tracking-wider">
                    <BookOpen className="w-3.5 h-3.5 text-[#2E90D9]" />
                    Điểm ngữ pháp trong câu
                  </h4>
                  <div className="p-3 bg-white dark:bg-[#16202c] rounded-xl border border-slate-200 dark:border-slate-800 space-y-2 text-slate-600 dark:text-slate-300">
                    {activeSub.learningUnits
                      .filter(
                        (lu) =>
                          lu.type?.toLowerCase() === "grammar" ||
                          lu.collection?.toLowerCase().includes("grammar")
                      )
                      .map((g) => (
                        <p key={g.id}>
                          <strong className="text-slate-800 dark:text-white font-japanese">
                            {g.expression}:
                          </strong>{" "}
                          {g.meaning}
                        </p>
                      ))}
                  </div>
                </div>
              )}
          </div>
        )}

        {/* TAB 2: TRỢ LÝ AI (AI ASSISTANT TAB) */}
        {activeTab === "ai" && (
          <ContextualAiTab
            videoId={videoId}
            subtitles={subtitles}
            activeSub={activeSub}
            selectedToken={currentToken}
            currentTime={currentTime}
            onSeekSubtitle={onSeekSubtitle}
            onViewLearningUnitDetail={onViewLearningUnitDetail}
            onCaptureVideoFrame={onCaptureVideoFrame}
            onCaptureHdVideoFrame={onCaptureHdVideoFrame}
          />
        )}

        {/* TAB 3: PHỤ ĐỀ (TRANSCRIPT LIST UI WITH CHARACTER FILTER & SYNC PLAYBACK & REPLAY ONCE) */}
        {activeTab === "transcript" && (
          <div className="flex-1 min-h-0 flex flex-col select-none">
            {/* Character Roster Filter Dropdown (Chỉ giữ mỗi dropdown lọc theo nhân vật) */}
            {charactersWithCounts.length > 0 && (
              <div className="p-2 sm:p-2.5 border-b border-slate-200/90 dark:border-slate-800/80 bg-slate-50/70 dark:bg-[#151f28] shrink-0 flex items-center justify-between gap-2">
                {/* Character Dropdown Selector */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setIsCharFilterDropdownOpen((prev) => !prev)}
                    className={cn(
                      "px-3 py-1.5 rounded-xl text-xs font-medium transition-all cursor-pointer flex items-center gap-1.5 border shadow-2xs",
                      activeFilteredCharacter
                        ? "text-white shadow-xs font-bold border-transparent"
                        : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200/90 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700/80"
                    )}
                    style={{
                      backgroundColor: activeFilteredCharacter
                        ? activeFilteredCharacter.themeColor
                        : undefined,
                    }}
                    title="Nhấp để chọn nhân vật lọc câu thoại"
                  >
                    {activeFilteredCharacter ? (
                      <>
                        {activeFilteredCharacter.avatarUrl ? (
                          <img
                            src={activeFilteredCharacter.avatarUrl}
                            alt={activeFilteredCharacter.name}
                            className="w-4 h-4 rounded-full object-cover shrink-0 border border-white/40 shadow-2xs"
                          />
                        ) : activeFilteredCharacter.name === "Chưa gán vai" ? (
                          <span className="w-4 h-4 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-slate-400 dark:text-slate-500 shrink-0">
                            <User className="w-2.5 h-2.5" />
                          </span>
                        ) : (
                          <span
                            className="w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-bold text-white shrink-0 shadow-2xs"
                            style={{ backgroundColor: "rgba(255,255,255,0.3)" }}
                          >
                            {activeFilteredCharacter.name.charAt(0).toUpperCase()}
                          </span>
                        )}
                        <span className="truncate max-w-[120px]">{activeFilteredCharacter.name}</span>
                        {activeFilteredCharacter.japaneseName && (
                          <span className="font-japanese text-[10px] hidden sm:inline truncate max-w-[80px] text-white/85">
                            ({activeFilteredCharacter.japaneseName})
                          </span>
                        )}
                        <span className="px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-white/25 text-white font-bold">
                          {activeFilteredCharacter.linesCount}
                        </span>
                        <ChevronDown className="w-3.5 h-3.5 text-white/80 shrink-0" />
                      </>
                    ) : (
                      <>
                        <User className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                        <span>Lọc theo nhân vật</span>
                        <span className="px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-200/60 dark:border-slate-600">
                          {charactersWithCounts.length}
                        </span>
                        <ChevronDown className="w-3.5 h-3.5 opacity-60 shrink-0" />
                      </>
                    )}
                  </button>

                  {isCharFilterDropdownOpen && (
                    <>
                      <div
                        className="fixed inset-0 z-30"
                        onClick={() => setIsCharFilterDropdownOpen(false)}
                      />
                      <div className="absolute left-0 top-full mt-1.5 z-40 w-72 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-700 shadow-xl overflow-hidden py-1.5 text-xs animate-in fade-in zoom-in-95">
                        <div className="px-3.5 py-2 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
                          <span className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                            <Users className="w-3.5 h-3.5 text-[#5B8267]" />
                            Danh sách nhân vật ({charactersWithCounts.length})
                          </span>
                          {activeFilteredCharacter && (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedSpeakerFilter("all");
                                setIsCharFilterDropdownOpen(false);
                              }}
                              className="text-[11px] text-[#5B8267] font-semibold hover:underline cursor-pointer"
                            >
                              Bỏ lọc
                            </button>
                          )}
                        </div>

                        <div className="max-h-60 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/60">
                          {/* Option Tất cả câu thoại */}
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedSpeakerFilter("all");
                              setIsCharFilterDropdownOpen(false);
                            }}
                            className={cn(
                              "w-full px-3.5 py-2 flex items-center justify-between gap-2 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer",
                              selectedSpeakerFilter === "all" && "bg-[#5B8267]/10 dark:bg-[#5B8267]/15 font-semibold text-[#5B8267]"
                            )}
                          >
                            <div className="flex items-center gap-2">
                              <span className="w-5 h-5 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-[10px] font-bold text-slate-600 dark:text-slate-300">
                                *
                              </span>
                              <span>Tất cả câu thoại</span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono bg-slate-100 dark:bg-slate-800 text-slate-500">
                                {subtitles.length} câu
                              </span>
                              {selectedSpeakerFilter === "all" && (
                                <Check className="w-3.5 h-3.5 text-[#5B8267] shrink-0" />
                              )}
                            </div>
                          </button>

                          {/* Từng nhân vật */}
                          {charactersWithCounts.map((char) => {
                            const isSelected = selectedSpeakerFilter === char.id;
                            return (
                              <button
                                key={char.id}
                                type="button"
                                onClick={() => {
                                  setSelectedSpeakerFilter(char.id);
                                  setIsCharFilterDropdownOpen(false);
                                }}
                                className={cn(
                                  "w-full px-3.5 py-2 flex items-center justify-between gap-2 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer",
                                  isSelected && "bg-[#5B8267]/10 dark:bg-[#5B8267]/15 font-semibold"
                                )}
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  {char.avatarUrl ? (
                                    <img
                                      src={char.avatarUrl}
                                      alt={char.name}
                                      className="w-5 h-5 rounded-full object-cover shrink-0 border border-white/20 shadow-2xs"
                                    />
                                  ) : char.name === "Chưa gán vai" ? (
                                    <span className="w-5 h-5 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-slate-400 dark:text-slate-500 shrink-0">
                                      <User className="w-3 h-3" />
                                    </span>
                                  ) : (
                                    <span
                                      className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold text-white shrink-0 shadow-2xs"
                                      style={{ backgroundColor: char.themeColor }}
                                    >
                                      {char.name.charAt(0).toUpperCase()}
                                    </span>
                                  )}
                                  <div className="min-w-0 flex flex-col">
                                    <span className="text-slate-800 dark:text-slate-200 truncate font-medium">
                                      {char.name}
                                    </span>
                                    {char.japaneseName && (
                                      <span className="font-japanese text-[10px] text-slate-400 truncate">
                                        {char.japaneseName}
                                      </span>
                                    )}
                                  </div>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                  <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200/60 dark:border-slate-700">
                                    {char.linesCount} câu
                                  </span>
                                  {isSelected && (
                                    <Check className="w-3.5 h-3.5 text-[#5B8267] shrink-0" />
                                  )}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </>
                  )}
                </div>

                {/* Khi đang lọc một nhân vật, hiển thị nút bỏ lọc nhanh */}
                {activeFilteredCharacter && (
                  <button
                    type="button"
                    onClick={() => setSelectedSpeakerFilter("all")}
                    className="text-[11px] text-[#5B8267] dark:text-[#7ba989] font-semibold hover:underline cursor-pointer"
                    title="Hiển thị lại toàn bộ câu thoại"
                  >
                    Bỏ lọc ({filteredSubtitles.length}/{subtitles.length})
                  </button>
                )}
              </div>
            )}

            {/* Subtitle List Area */}
            <div ref={transcriptListRef} className="flex-1 overflow-y-auto p-3 flex flex-col gap-2">
              {filteredSubtitles.length === 0 ? (
                <div className="py-12 px-4 text-center flex flex-col items-center justify-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center">
                    <User className="w-6 h-6" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      {subtitles.length === 0
                        ? "Chưa có danh sách phụ đề cho video này"
                        : "Không tìm thấy câu thoại nào của nhân vật này"}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {subtitles.length === 0
                        ? "Hệ thống đang cập nhật hoặc video chưa có phụ đề."
                        : "Vui lòng chọn nhân vật khác hoặc hiển thị lại toàn bộ câu thoại."}
                    </p>
                  </div>
                  {subtitles.length > 0 && selectedSpeakerFilter !== "all" && (
                    <button
                      type="button"
                      onClick={() => setSelectedSpeakerFilter("all")}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-white bg-[#5B8267] hover:bg-[#476852] transition-colors cursor-pointer shadow-xs"
                    >
                      Xem tất cả câu thoại
                    </button>
                  )}
                </div>
              ) : (
                filteredSubtitles.map((sub) => {
                  const isActive = sub.id === activeSubtitleId;
                  const isReplaying = replayingSubtitleId === sub.id;

                  const isSpeakerUnassigned =
                    !sub.speaker?.name ||
                    sub.speaker.name === "Chưa gán vai" ||
                    sub.speaker.name.toLowerCase().startsWith("spk_");

                  const activeSpeakerColor =
                    !isSpeakerUnassigned && sub.speaker?.themeColor
                      ? sub.speaker.themeColor
                      : null;
                  const speakerColor = activeSpeakerColor || "#5B8267";

                  return (
                    <div
                      key={sub.id}
                      data-subtitle-id={sub.id}
                      onClick={() => onSeekSubtitle(sub.timeInSeconds, sub.id)}
                      className={cn(
                        "cursor-pointer rounded-xl p-2.5 sm:p-3 transition-all duration-200 border",
                        isActive
                          ? "bg-[#5B8267]/10 dark:bg-[#5B8267]/20 border-l-4 shadow-xs"
                          : "bg-white dark:bg-[#16202c] hover:bg-slate-50 dark:hover:bg-slate-800/80 border-slate-200/80 dark:border-slate-800 shadow-2xs"
                      )}
                      style={
                        isActive
                          ? {
                              borderLeftColor: activeSpeakerColor || "#5B8267",
                              borderLeftWidth: "4px",
                            }
                          : activeSpeakerColor
                          ? {
                              borderLeftColor: activeSpeakerColor,
                              borderLeftWidth: "3px",
                            }
                          : undefined
                      }
                      title="Nhấp để đồng bộ và phát câu này"
                    >
                      {/* Timestamp, Speaker Badge, Replay Button & Active Indicator Header */}
                      <div className="flex items-center justify-between mb-1.5 gap-2 flex-wrap">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className={cn(
                              "text-xs font-mono font-medium flex items-center gap-1.5",
                              isActive
                                ? "text-[#5B8267] font-bold"
                                : "text-slate-400"
                            )}
                          >
                            {isActive && (
                              <Volume2 className="w-3.5 h-3.5 text-[#5B8267] animate-pulse" />
                            )}
                            {sub.timestamp}
                          </span>

                          {/* Speaker Badge with Theme Color - Click to filter */}
                          {sub.speaker && (() => {
                            const isUnassigned =
                              !sub.speaker.name ||
                              sub.speaker.name === "Chưa gán vai" ||
                              sub.speaker.name.toLowerCase().startsWith("spk_");
                            const displayName: string =
                              (isUnassigned ? "Chưa gán vai" : sub.speaker.name) || "Chưa gán vai";
                            const badgeColor = isUnassigned ? "#94a3b8" : (sub.speaker.themeColor || "#5B8267");
                            const speakerFilterId = isUnassigned
                              ? "unassigned"
                              : (sub.speaker.id || sub.speaker.speakerLabel || sub.speaker.name || "unassigned");

                            return (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedSpeakerFilter((prev) =>
                                    prev === speakerFilterId ? "all" : speakerFilterId
                                  );
                                }}
                                className={cn(
                                  "inline-flex items-center gap-1.5 text-[10.5px] px-2 py-0.5 rounded-md font-semibold border transition-all cursor-pointer hover:opacity-85 shadow-2xs max-w-[160px] truncate select-none",
                                  isUnassigned
                                    ? "bg-slate-100/70 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700/80 text-slate-600 dark:text-slate-400"
                                    : ""
                                )}
                                style={
                                  isUnassigned
                                    ? undefined
                                    : {
                                        backgroundColor: `${badgeColor}15`,
                                        color: badgeColor,
                                        borderColor: `${badgeColor}40`,
                                      }
                                }
                                title={`Lọc thoại theo vai: ${displayName}`}
                              >
                                {sub.speaker.avatarUrl && !isUnassigned ? (
                                  <img
                                    src={sub.speaker.avatarUrl}
                                    alt={displayName}
                                    className="w-3.5 h-3.5 rounded-full object-cover shrink-0 border border-white/40 shadow-2xs"
                                  />
                                ) : isUnassigned ? (
                                  <span className="w-3.5 h-3.5 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-slate-400 dark:text-slate-500 shrink-0">
                                    <User className="w-2.5 h-2.5" />
                                  </span>
                                ) : (
                                  <span
                                    className="w-3.5 h-3.5 rounded-full flex items-center justify-center text-[8.5px] font-bold text-white shrink-0 shadow-2xs"
                                    style={{ backgroundColor: badgeColor }}
                                  >
                                    {displayName.charAt(0).toUpperCase()}
                                  </span>
                                )}
                                <span className="truncate">{displayName}</span>
                              </button>
                            );
                          })()}
                        </div>

                        <div className="flex items-center gap-1.5">
                          {/* Nút icon Phát lại 1 lần (Shadowing repeat) - Đã bỏ chữ 'Phát lại', giữ icon gọn gàng */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleReplayOnce(sub);
                            }}
                            className={cn(
                              "p-1 rounded text-[10px] font-bold transition-all active:scale-95",
                              isReplaying
                                ? "bg-[#E8A33D] text-white shadow-xs animate-pulse"
                                : "text-[#E8A33D] hover:bg-[#E8A33D]/10 border border-[#E8A33D]/30"
                            )}
                            title="Phát lại câu này 1 lần (Shadowing repeat)"
                          >
                            <RotateCcw className={cn("w-3 h-3", isReplaying && "animate-spin")} />
                          </button>

                          {/* Nút Báo cáo câu thoại / phụ đề này */}
                          <button
                            type="button"
                            disabled={isReportDisabled}
                            onClick={(e) => {
                              e.stopPropagation();
                              if (isReportDisabled) return;
                              const timeSec = sub.timeInSeconds ?? 0;
                              const hrs = Math.floor(timeSec / 3600);
                              const mins = Math.floor((timeSec % 3600) / 60);
                              const secs = Math.floor(timeSec % 60);
                              const tStr = `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
                              setReportingUnit({
                                segmentId: sub.id,
                                sentenceJp: sub.japanese,
                                subtitleVn: sub.vietnamese,
                                timestampStr: tStr,
                                speaker: sub.speaker,
                              });
                            }}
                            className={`p-1 rounded text-[10px] transition-all border border-transparent ${
                              isReportDisabled
                                ? "text-slate-300 dark:text-slate-600 cursor-not-allowed opacity-60"
                                : "cursor-pointer text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:border-rose-200 dark:hover:border-rose-900"
                            }`}
                            title={
                              isReportDisabled
                                ? reportDisabledReason || "Đã hết thời hạn báo cáo"
                                : "Báo cáo sai sót về câu thoại / phụ đề này"
                            }
                          >
                            <Flag
                              className={`w-3 h-3 ${
                                isReportDisabled
                                  ? "text-slate-300 dark:text-slate-600"
                                  : "text-rose-500"
                              }`}
                            />
                          </button>
                        </div>
                      </div>

                      {/* Japanese Sentence */}
                      <p
                        className={cn(
                          "font-japanese text-sm leading-snug transition-colors",
                          isActive
                            ? "font-bold text-slate-950 dark:text-white"
                            : "text-slate-800 dark:text-slate-200 font-medium"
                        )}
                        style={
                          isActive && activeSpeakerColor
                            ? {
                                color: activeSpeakerColor,
                                fontWeight: 700,
                              }
                            : undefined
                        }
                      >
                        {sub.japanese}
                      </p>

                      {/* Vietnamese Translation với màu 🔵 Xanh trời (#2E90D9) khi đang phát */}
                      <p
                        className={cn(
                          "text-xs mt-0.5 leading-normal transition-colors",
                          isActive
                            ? "text-[#2E90D9] font-medium"
                            : "text-slate-500 dark:text-slate-400"
                        )}
                      >
                        {sub.vietnamese}
                      </p>

                      {/* Clickable Learning Units under each subtitle */}
                      {sub.learningUnits && sub.learningUnits.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-2 pt-1.5 border-t border-slate-100 dark:border-slate-800">
                          {sub.learningUnits.map((lu) => (
                            <button
                              key={lu.id}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onSeekSubtitle(sub.timeInSeconds, sub.id);
                                onSelectToken?.({
                                  id: lu.id,
                                  segmentId: lu.segmentId || sub.id,
                                  meaningId: lu.meaningId || lu.id,
                                  transcriptSegmentId:
                                    lu.transcriptSegmentId || sub.id,
                                  kanji: lu.expression,
                                  furigana: lu.reading,
                                  meaning: lu.meaning,
                                  japaneseMeaning: lu.japaneseMeaning,
                                  description: lu.description,
                                  jlpt: lu.jlptLevel,
                                  collection: lu.collection,
                                  type: lu.type,
                                });
                                onViewLearningUnitDetail?.(
                                  lu.segmentId || sub.id,
                                  lu.id
                                );
                                handleTabChange("notes");
                              }}
                              className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-md bg-[#5B8267]/10 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#b5dec0] border border-[#5B8267]/25 dark:border-[#7da78c]/45 hover:bg-[#5B8267]/20 dark:hover:bg-[#5B8267]/35 transition-colors cursor-pointer"
                              title={`Xem chi tiết Đơn vị học tập: ${lu.expression} (${lu.meaning})`}
                            >
                              <span className="font-japanese font-bold">{lu.expression}</span>
                              <span className="opacity-75">· {lu.meaning}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>

      {/* Pop-up Báo cáo nội dung bài học khi click vào Đơn vị học tập hoặc câu phụ đề */}
      {reportingUnit && (
        <LearnerReportModal
          isOpen={!!reportingUnit}
          onClose={() => setReportingUnit(null)}
          targetType={reportingUnit.id ? "learning_unit" : "video"}
          videoId={videoId}
          isCurated={isCurated}
          timestampStr={reportingUnit.timestampStr}
          segmentId={reportingUnit.segmentId}
          sentenceJp={reportingUnit.sentenceJp}
          subtitleVn={reportingUnit.subtitleVn}
          speaker={reportingUnit.speaker}
          availableSpeakers={charactersWithCounts}
          learningUnit={
            reportingUnit.id
              ? {
                  id: reportingUnit.id,
                  segmentId: reportingUnit.segmentId,
                  expression: reportingUnit.expression,
                  reading: reportingUnit.reading,
                  meaning: reportingUnit.meaning,
                }
              : undefined
          }
        />
      )}
    </aside>
  );
}
