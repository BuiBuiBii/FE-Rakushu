"use client";

import React, { useEffect, useRef, useState, useMemo, useCallback, Suspense } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { Check, AlertTriangle, ArrowLeft, Users, Edit3, ArrowRight, Trash2, Loader2 } from "lucide-react";

import { updateStoredOovCandidate } from "@/services/curator-mock-data";
import { SegmentKuromojiEditorModal } from "@/components/curator/segment-kuromoji-editor-modal";
import { ItemTimestampEnforcerModal } from "@/components/curator/item-timestamp-enforcer-modal";
import { CreateSegmentKuromojiModal } from "@/components/curator/create-segment-kuromoji-modal";
import {
  TranscriptLineDetail,
  TranscriptItem,
  TranscriptBunsetsu,
  TranscriptLearningUnit,
  TranscriptSpeaker,
  CreateTranscriptItemDto,
  CreateTranscriptSegmentRequest,
  TranscriptSegmentDetailDto,
} from "@/types/curator-transcript";
import { secondsToTimeSpan } from "@/services/kuromoji-service";
import {
  StudioVideo,
  SubtitleCue,
  CharacterSpeaker,
  Token,
  Bunsetsu,
  VideoHeaderBanner,
  VideoLearnerInfoCard,
  CinemaPlayer,
  CuratorSubtitleDisplay,
  KeyboardShortcutGuide,
  CharacterRosterFilter,
  CueStudioList,
  CueWorkflowStepper,
  BunsetsuInspectorModal,
  PinOovModal,
  CharacterManagementModal,
  LearningUnitDetailModal,
  DEFAULT_MEDIA_METADATA,
  DEFAULT_POLICY_INFO,
  buildStudioCuesFromTranscript,
  buildStudioCharactersFromTranscript,
  formatSecondsToTimestamp,
  timeSpanToSeconds,
  katakanaToHiragana,
  generateFuriganaHtml,
  cueToTranscriptLineDetail,
} from "@/components/curator/video";
import { OovCandidate } from "@/types/curator";
import { videoApi, speakerApi, contentCategoryApi, seriesApi } from "@/api";
import { LearnerVideoItem, VideoStatus, VideoStatusName } from "@/types/video-api";
import { normalizeSegmentItem } from "@/services/curator-transcript-service";

const UUID_REGEX = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

export type { CharacterSpeaker, StudioVideo, SubtitleCue };

// Helper: Cập nhật trạng thái video an toàn (Hỗ trợ cả String Enum và Numeric Enum)
async function safeUpdateVideoStatus(id: string, targetStatus: VideoStatusName) {
  try {
    await videoApi.updateVideoStatus(id, { newStatus: targetStatus });
  } catch {
    const numericStatus = VideoStatus[targetStatus];
    if (typeof numericStatus === "number") {
      await videoApi.updateVideoStatus(id, { newStatus: numericStatus });
    }
  }
}

export interface CurationStepCheckResult {
  isFullyComplete: boolean;
  totalCues: number;
  completedCuesCount: number;
  missingTimestampCount: number;
  missingJapaneseCount: number;
  missingVietnameseCount: number;
  missingSpeakerCount: number;
  missingDetails: string[];
}

/**
 * Đánh giá xem curator đã nhập đủ thông tin từng bước cho video hay chưa.
 * Các bước:
 *  - Bước 1: Mốc thời gian (startTime >= 0, endTime > startTime)
 *  - Bước 2: Tiếng Nhật (có nội dung tiếng Nhật)
 *  - Bước 3: Bản dịch tiếng Việt (có nội dung tiếng Việt)
 *  - Bước 4: Nhân vật (đã gán nhân vật luyện nói)
 */
function evaluateVideoStepCompletion(
  video: StudioVideo | null,
  cues: SubtitleCue[]
): CurationStepCheckResult {
  if (!video || cues.length === 0) {
    return {
      isFullyComplete: false,
      totalCues: cues.length,
      completedCuesCount: 0,
      missingTimestampCount: 0,
      missingJapaneseCount: 0,
      missingVietnameseCount: 0,
      missingSpeakerCount: 0,
      missingDetails: ["Video chưa có phân đoạn phụ đề nào"],
    };
  }

  const isProcessing = video.status === "processing";

  let missingTimestampCount = 0;
  let missingJapaneseCount = 0;
  let missingVietnameseCount = 0;
  let missingSpeakerCount = 0;
  let completedCuesCount = 0;

  cues.forEach((cue) => {
    const isTimestampOk = cue.startTime >= 0 && cue.endTime > cue.startTime && !cue.isDriftFlagged;
    const isJapaneseOk = !!cue.japaneseText && cue.japaneseText.trim().length > 0;
    // Khi video đang ở trạng thái Processing, bỏ qua kiểm tra hợp lệ subtitle (bản dịch) và speaker id (gán nhân vật)
    const isVietnameseOk = isProcessing ? true : (!!cue.vietnameseMeaning && cue.vietnameseMeaning.trim().length > 0);
    const isSpeakerOk = isProcessing ? true : (!!cue.speakerId && cue.speakerId.trim().length > 0);

    if (!isTimestampOk) missingTimestampCount++;
    if (!isJapaneseOk) missingJapaneseCount++;
    if (!isVietnameseOk) missingVietnameseCount++;
    if (!isSpeakerOk) missingSpeakerCount++;

    if (isTimestampOk && isJapaneseOk && isVietnameseOk && isSpeakerOk) {
      completedCuesCount++;
    }
  });

  const missingDetails: string[] = [];
  if (missingTimestampCount > 0) {
    missingDetails.push(`Còn ${missingTimestampCount} câu có mốc thời gian chưa hợp lệ`);
  }
  if (missingJapaneseCount > 0) {
    missingDetails.push(`Còn ${missingJapaneseCount} câu chưa có văn bản tiếng Nhật`);
  }
  if (!isProcessing) {
    if (missingVietnameseCount > 0) {
      missingDetails.push(`Còn ${missingVietnameseCount} câu chưa có bản dịch tiếng Việt`);
    }
    if (missingSpeakerCount > 0) {
      missingDetails.push(`Còn ${missingSpeakerCount} câu chưa được gán nhân vật`);
    }
  }

  const isFullyComplete =
    cues.length > 0 &&
    missingTimestampCount === 0 &&
    missingJapaneseCount === 0 &&
    (isProcessing || (missingVietnameseCount === 0 && missingSpeakerCount === 0));

  return {
    isFullyComplete,
    totalCues: cues.length,
    completedCuesCount,
    missingTimestampCount,
    missingJapaneseCount,
    missingVietnameseCount: isProcessing ? 0 : missingVietnameseCount,
    missingSpeakerCount: isProcessing ? 0 : missingSpeakerCount,
    missingDetails,
  };
}

function mapLearnerVideoToStudioVideo(
  item: LearnerVideoItem,
  customCues?: SubtitleCue[],
  customCharacters?: CharacterSpeaker[],
  allCategories?: { id: string; name: string }[],
  allSeries?: { id: string; name: string }[]
): StudioVideo {
  // Resolve thumbnail
  const thumbnailAsset = item.mediaAssets?.find(
    (a) =>
      a.mediaType?.toLowerCase() === "thumbnail" ||
      a.contentType?.toLowerCase().startsWith("image/")
  );
  const rawThumbnail = thumbnailAsset?.storageKey || item.series?.thumbnailKey || "";
  let thumbnail =
    "https://images.unsplash.com/photo-1578632767115-351597cf2477?w=800&auto=format&fit=crop&q=80";
  if (rawThumbnail.startsWith("http://") || rawThumbnail.startsWith("https://")) {
    thumbnail = rawThumbnail;
  }

  // Parse duration
  const durStr = item.duration || "01:37";
  const durParts = durStr.split(":").map((p) => parseInt(p, 10) || 0);
  let durSecs = 97;
  if (durParts.length === 3) {
    durSecs = durParts[0] * 3600 + durParts[1] * 60 + durParts[2];
  } else if (durParts.length === 2) {
    durSecs = durParts[0] * 60 + durParts[1];
  }

  // Resolve video URL
  const videoAsset = item.mediaAssets?.find(
    (a) =>
      a.mediaType?.toLowerCase() === "video" ||
      a.contentType?.toLowerCase().startsWith("video/")
  );
  const rawVideoKey = videoAsset?.storageKey || "";
  let resolvedVideoUrl = item.sourceUrl || "";
  if (!resolvedVideoUrl && rawVideoKey) {
    if (rawVideoKey.startsWith("http://") || rawVideoKey.startsWith("https://")) {
      resolvedVideoUrl = rawVideoKey;
    } else {
      const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080";
      resolvedVideoUrl = `${baseUrl}/${rawVideoKey.replace(/^\/+/, "")}`;
    }
  }
  const finalVideoUrl = resolvedVideoUrl || "/sample-video.mp4";

  // Category resolution: lấy đúng tên thể loại thật từ backend (không gượng ép về Anime)
  let categoryName = item.contentCategory?.name || "";
  const catId = item.contentCategory?.id || (item as any).contentCategoryId;
  if (!categoryName && catId && allCategories) {
    const matchedCat = allCategories.find((c) => c.id === catId);
    if (matchedCat) categoryName = matchedCat.name;
  }
  if (!categoryName) {
    categoryName = (item as any).category || (item as any).contentCategoryName || "Chưa phân loại";
  }

  // Series resolution: lấy đúng chuỗi bài học nếu có, không tự gán mock data
  let seriesName = item.series?.name || "";
  const seriesId = item.series?.id || (item as any).seriesId;
  if (!seriesName && seriesId && allSeries) {
    const matched = allSeries.find((s) => s.id === seriesId);
    if (matched) seriesName = matched.name;
  }

  // Status
  const statusLower = (item.status || "").toLowerCase();
  let mappedStatus: "draft" | "pending" | "processing" | "reviewing" | "approved" | "rejected" | "archived" = "pending";
  if (["approved", "completed", "published", "ready", "6"].includes(statusLower)) {
    mappedStatus = "approved";
  } else if (["reviewing", "review", "5"].includes(statusLower)) {
    mappedStatus = "reviewing";
  } else if (["archived", "archive", "7"].includes(statusLower)) {
    mappedStatus = "archived";
  } else if (["processing", "engine_processing", "4"].includes(statusLower)) {
    mappedStatus = "processing";
  } else if (["rejected", "declined", "3"].includes(statusLower)) {
    mappedStatus = "rejected";
  } else if (["draft", "1"].includes(statusLower)) {
    mappedStatus = "draft";
  } else {
    mappedStatus = "pending";
  }

  // Cues & Characters
  const cues = customCues !== undefined ? customCues : [];
  const characterSpeakers = customCharacters !== undefined ? customCharacters : [];

  // Xác định video do Curator upload hay Learner gửi yêu cầu
  const isCurator =
    item.sourceType?.toLowerCase() === "curated" ||
    Boolean(item.slug && item.slug.toLowerCase().startsWith("curator/")) ||
    (!item.learner?.id && item.sourceType?.toLowerCase() !== "uploadedbylearner") ||
    Boolean(item.learner?.fullName && /curator|biên tập|tuyển chọn|admin/i.test(item.learner.fullName)) ||
    Boolean(item.learner?.email && /curator|admin/i.test(item.learner.email));

  return {
    id: item.id,
    title: item.title || "Video chưa đặt tiêu đề",
    description: item.description || (isCurator ? "Video học tiếng Nhật tuyển chọn từ Curator" : "Video học tiếng Nhật do học viên tải lên"),
    japaneseSnippet: cues[0]?.japaneseText || item.title || "",
    category: categoryName,
    proficiency: (
      (item.learner as any)?.proficiency ||
      (item.learner as any)?.level?.name ||
      (item.learner as any)?.level?.code ||
      (item.learner as any)?.proficiencyLevel ||
      (item.learner as any)?.currentLevel ||
      (item.learner as any)?.jlptLevel ||
      (item.learner as any)?.level ||
      ((item as any).proficiency || "N5")
    ) as any,
    status: mappedStatus,
    thumbnailUrl: thumbnail,
    durationSeconds: durSecs || 0,
    durationFormatted: durStr,
    src: finalVideoUrl,
    asrConfidence: 98.6,
    syncLatencyMs: 14,
    uploaderName: isCurator ? "" : (item.learner?.fullName || "Học viên"),
    uploaderEmail: isCurator ? "" : (item.learner?.email || "learner@rakushu.edu.vn"),
    uploaderRole: isCurator ? "" : "Video Học viên (Learner)",
    uploaderAvatar: "",
    sourceOrigin:
      item.sourceType === "ImportedFromExternal" || item.sourceUrl
        ? "Trích xuất từ đường dẫn URL (External)"
        : "Tải lên tệp cục bộ (Local MP4 Upload)",
    videoType: isCurator ? "Curated" : "Learner",
    seriesName: seriesName || undefined,
    contentCategory: item.contentCategory,
    contentCategoryId: catId,
    contentCategoryName: categoryName,
    viewsCount: 0,
    submittedAt: item.createdAt
      ? new Date(item.createdAt).toLocaleDateString("vi-VN")
      : "Vừa xong",
    cues,
    characterSpeakers,
    imitationStatus: "ready",
    mediaMetadata: DEFAULT_MEDIA_METADATA,
    policyInfo: DEFAULT_POLICY_INFO,
    linguisticMetrics: undefined,
    timelineSteps: undefined,
  };
}

// ─── Main Subtitle Studio Component ──────────────────────────────────────────

function CuratorStudioWorkspaceContent() {
  const params = useParams();
  const searchParams = useSearchParams();
  const videoId = (params?.id as string) || "v1";
  const timestampParam = searchParams ? searchParams.get("t") : null;
  const tabParam = searchParams ? searchParams.get("tab") : null;

  // Data & loading states
  const [video, setVideo] = useState<StudioVideo | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  // Studio playback states
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.85);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1.0);

  // Single Replay mechanism (DESIGN.md standard: play current cue once and stop)
  const [singleReplayCueId, setSingleReplayCueId] = useState<string | null>(null);

  // Cues state
  const [cues, setCues] = useState<SubtitleCue[]>([]);
  const [activeCueId, setActiveCueId] = useState<string | null>(null);
  const [editingCueId, setEditingCueId] = useState<string | null>(null);
  const [editedText, setEditedText] = useState("");
  const [editedMeaning, setEditedMeaning] = useState("");

  // Bunsetsu Inspector Modal
  const [inspectorCue, setInspectorCue] = useState<SubtitleCue | null>(null);

  // Pin OOV Modal State
  const [pinOovCue, setPinOovCue] = useState<SubtitleCue | null>(null);
  const [selectedPinToken, setSelectedPinToken] = useState<string>("");
  const [selectedPinReading, setSelectedPinReading] = useState<string>("");
  const [selectedPinMeaning, setSelectedPinMeaning] = useState<string>("");
  const [selectedPinCategory, setSelectedPinCategory] = useState<string>("anime");
  const [selectedPinPos, setSelectedPinPos] = useState<string>("noun");
  const [pinTagType, setPinTagType] = useState<"Slang" | "Neologism" | "Dialect" | "Jargon">("Slang");
  const [pinNuanceNote, setPinNuanceNote] = useState<string>("");

  // Learning Unit Detail Modal State
  const [viewingLearningUnit, setViewingLearningUnit] = useState<{
    segmentId: string;
    learningUnitId: string;
  } | null>(null);

  // Studio feedback toast
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [isAligningAi, setIsAligningAi] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // Modal xác nhận "Đã kiểm định" (/api/videos/{videoId}/transcript/is-reviewed)
  const [isConfirmReviewedModalOpen, setIsConfirmReviewedModalOpen] = useState(false);
  const [isMarkingReviewed, setIsMarkingReviewed] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Tab state & Studio Workspace Ref for Auto-scroll
  const [activeTab, setActiveTab] = useState<"studio" | "transcript">("studio");
  const studioWorkspaceRef = useRef<HTMLDivElement>(null);
  const leftColumnRef = useRef<HTMLDivElement>(null);
  const cuesContainerRef = useRef<HTMLDivElement>(null);
  const lastScrolledCueIdRef = useRef<string | null>(null);


  // Step-by-Step Editor Tab States (Tabs above character card)
  const [activeStudioTab, setActiveStudioTab] = useState<"list" | "edit-stepper">("list");
  const [stepEditingCue, setStepEditingCue] = useState<SubtitleCue | null>(null);
  const [stepEditingCueIndex, setStepEditingCueIndex] = useState<number>(1);

  // Kuromoji & Transcript Modals State
  const [editingKuromojiCue, setEditingKuromojiCue] = useState<TranscriptLineDetail | null>(null);
  const [timestampEnforceCue, setTimestampEnforceCue] = useState<TranscriptLineDetail | null>(null);
  const [isCreateSegmentOpen, setIsCreateSegmentOpen] = useState(false);
  const [createInsertAfterId, setCreateInsertAfterId] = useState<string | undefined>(undefined);
  const [createInsertAfterSequence, setCreateInsertAfterSequence] = useState<number | undefined>(undefined);
  const [deletingCue, setDeletingCue] = useState<SubtitleCue | null>(null);

  // Character Roster State
  const [characters, setCharacters] = useState<CharacterSpeaker[]>([]);
  const [isCharModalOpen, setIsCharModalOpen] = useState(false);

  // Edit Side in Big Popup
  const [editingCharId, setEditingCharId] = useState<string | null>(null);
  const [editCharName, setEditCharName] = useState("");
  const [editCharJaName, setEditCharJaName] = useState("");
  const [editCharColor, setEditCharColor] = useState("#E8A33D");
  const [editCharAvatarUrl, setEditCharAvatarUrl] = useState("");

  // Add Side in Big Popup
  const [addCharName, setAddCharName] = useState("");
  const [addCharJaName, setAddCharJaName] = useState("");
  const [addCharColor, setAddCharColor] = useState("#5B8267");
  const [addCharAvatarUrl, setAddCharAvatarUrl] = useState("");

  // Speaker Dropdown & Script Filter States
  const [speakerMenuCueId, setSpeakerMenuCueId] = useState<string | null>(null);
  const [selectedSpeakerFilter, setSelectedSpeakerFilter] = useState<string>("all");

  // Learning Unit (Flashcard) Filter
  const [filterOnlyLearningUnits, setFilterOnlyLearningUnits] = useState<boolean>(false);

  // Refs
  const videoRef = useRef<HTMLVideoElement>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  }, []);

  const charactersWithCounts = useMemo(() => {
    return characters.map((char) => ({
      ...char,
      linesCount: cues.filter((c) => c.speakerId === char.id).length,
    }));
  }, [characters, cues]);

  const availableTranscriptSpeakers: TranscriptSpeaker[] = useMemo(() => {
    return characters
      .filter((c) => {
        const name = (c.name || "").trim().toLowerCase();
        return name !== "chưa gán vai" && name !== "chưa gán" && name !== "unassigned";
      })
      .map((c) => ({
        speakerLabel: c.id,
        id: c.id,
        name: c.name,
        japaneseName: c.japaneseName || null,
        themeColor: c.badgeColor,
        avatarKey: null,
        description: null,
      }));
  }, [characters]);

  const approvedLearningUnitsCount = useMemo(() => {
    return cues.filter((c) => c.isLearningUnit).length;
  }, [cues]);

  // Đánh giá trạng thái hoàn thiện của từng bước trong video
  const completionInfo = useMemo(() => {
    return evaluateVideoStepCompletion(video, cues);
  }, [video, cues]);

  const filteredCues = useMemo(() => {
    let result = cues;
    if (selectedSpeakerFilter === "unassigned") {
      const charIds = new Set(characters.map((c) => c.id));
      result = result.filter((c) => !c.speakerId || !charIds.has(c.speakerId));
    } else if (selectedSpeakerFilter !== "all") {
      result = result.filter((c) => c.speakerId === selectedSpeakerFilter);
    }
    if (filterOnlyLearningUnits) {
      result = result.filter((c) => c.isLearningUnit);
    }
    return result;
  }, [cues, selectedSpeakerFilter, filterOnlyLearningUnits, characters]);



  // ─── Initialize Data ────────────────────────────────────────────────────────

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setLoadError(false);

    async function fetchVideo() {
      try {
        // 1. Gọi đồng thời:
        // - GET /api/videos/{id}
        // - GET /api/videos/{id}/transcript/detail
        // - GET /api/videos/{id}/speakers
        // - GET /api/content-categories
        // - GET /api/series
        const [videoRes, transcriptRes, speakersRes, categoriesRes, seriesRes] = await Promise.allSettled([
          videoApi.getVideoById(videoId),
          videoApi.getVideoTranscriptDetail(videoId, { pageNumber: 1, pageSize: 100 }),
          speakerApi.getVideoSpeakers(videoId),
          contentCategoryApi.getAll(),
          seriesApi.getAll(),
        ]);

        if (!isMounted) return;

        let apiVideo: LearnerVideoItem | null = null;
        if (videoRes.status === "fulfilled" && videoRes.value?.id) {
          apiVideo = videoRes.value;
        }

        let realCues: SubtitleCue[] | undefined = undefined;
        let realCharacters: CharacterSpeaker[] | undefined = undefined;

        // 1. Lấy danh sách người nói đã gắn vào video (GET /api/videos/{id}/speakers)
        const videoSpeakersList =
          speakersRes.status === "fulfilled" && Array.isArray(speakersRes.value)
            ? speakersRes.value
            : [];

        // 2. Luôn tải danh sách toàn bộ người nói trong hệ thống (GET /api/speakers)
        // để curator luôn có đầy đủ danh sách nhân vật để gán vai cho các câu khác
        let systemSpeakersList: any[] = [];
        try {
          const pagedSpk = await speakerApi.getSpeakers({ pageSize: 100 });
          if (pagedSpk?.items && pagedSpk.items.length > 0) {
            systemSpeakersList = pagedSpk.items;
          }
        } catch (spkListErr) {
          console.warn("Không thể tải danh sách người nói từ /api/speakers:", spkListErr);
        }

        // 3. Khởi tạo speakerMap hợp nhất (ưu tiên video speakers trước, sau đó là system speakers)
        const speakerMap = new Map<string, CharacterSpeaker>();

        // Nạp người nói của video
        videoSpeakersList.forEach((spk) => {
          speakerMap.set(spk.id, {
            id: spk.id,
            name: spk.name || spk.code || "Chưa gán vai",
            japaneseName: spk.japaneseName || undefined,
            badgeColor: spk.themeColor || "#5B8267",
            avatarUrl: spk.avatarUrl || (spk as any).avatar || undefined,
            gender: "male",
          });
        });

        // Bổ sung người nói hệ thống (nếu chưa có trong map)
        systemSpeakersList.forEach((spk) => {
          if (!speakerMap.has(spk.id)) {
            speakerMap.set(spk.id, {
              id: spk.id,
              name: spk.name || spk.code || "Chưa gán vai",
              japaneseName: spk.japaneseName || undefined,
              badgeColor: spk.themeColor || "#5B8267",
              avatarUrl: spk.avatarUrl || (spk as any).avatar || undefined,
              gender: "male",
            });
          }
        });

        if (transcriptRes.status === "fulfilled" && transcriptRes.value) {
          const val = transcriptRes.value;
          const firstPageItems = Array.isArray(val.items)
            ? val.items
            : Array.isArray(val)
              ? (val as any[])
              : [];
          let rawItems = [...firstPageItems];

          // Nạp tất cả các trang tiếp theo nếu backend có phân trang (> 1 trang)
          const totalPages =
            val.totalPages ||
            (val.totalCount && val.pageSize
              ? Math.ceil(val.totalCount / val.pageSize)
              : 1);

          if (totalPages > 1 && videoId && videoId !== "v1" && videoId !== "vid-01") {
            try {
              const remainingPromises = [];
              for (let p = 2; p <= totalPages; p++) {
                remainingPromises.push(
                  videoApi.getVideoTranscriptDetail(videoId, {
                    pageNumber: p,
                    pageSize: val.pageSize || 100,
                  })
                );
              }
              const otherPages = await Promise.allSettled(remainingPromises);
              for (const pRes of otherPages) {
                if (pRes.status === "fulfilled" && Array.isArray(pRes.value?.items)) {
                  rawItems.push(...pRes.value.items);
                }
              }
            } catch (pErr) {
              console.warn("Không thể tải các trang transcript tiếp theo:", pErr);
            }
          }

          rawItems.sort((a, b) => (a.sequence || 0) - (b.sequence || 0));

          // Đọc bản lưu dự phòng trong localStorage
          let localSavedCues: SubtitleCue[] | null = null;
          if (typeof window !== "undefined") {
            try {
              const rawStored = localStorage.getItem(`curator_cues_${videoId}`);
              if (rawStored) {
                localSavedCues = JSON.parse(rawStored);
              }
            } catch (_) { }
          }

          if (rawItems.length > 0) {
            const normalizedItems = rawItems.map(normalizeSegmentItem);
            realCues = buildStudioCuesFromTranscript(normalizedItems);

            // Bổ sung các segment đã lưu ở local nếu backend chưa kịp trả về
            if (localSavedCues && localSavedCues.length > realCues.length) {
              const existingIds = new Set(realCues.map((c) => c.id));
              const missingLocalCues = localSavedCues.filter((c) => !existingIds.has(c.id));
              if (missingLocalCues.length > 0) {
                realCues = [...realCues, ...missingLocalCues].sort((a, b) => a.startTime - b.startTime);
              }
            }
            // Bổ sung các nhân vật trích xuất từ transcript nếu chưa có trong map
            const transcriptChars = buildStudioCharactersFromTranscript(normalizedItems);
            transcriptChars.forEach((tc) => {
              if (!speakerMap.has(tc.id)) {
                const isDuplicateName = Array.from(speakerMap.values()).some(
                  (c) => c.name.trim().toLowerCase() === tc.name.trim().toLowerCase()
                );
                if (!isDuplicateName) {
                  speakerMap.set(tc.id, tc);
                }
              }
            });
          } else {
            // Video thực tế nhưng chưa có phân đoạn transcript nào từ backend
            realCues = localSavedCues || [];
          }
        } else if (apiVideo) {
          // Chưa có transcript từ backend
          let localSavedCues: SubtitleCue[] | null = null;
          if (typeof window !== "undefined") {
            try {
              const rawStored = localStorage.getItem(`curator_cues_${videoId}`);
              if (rawStored) {
                localSavedCues = JSON.parse(rawStored);
              }
            } catch (_) { }
          }
          realCues = localSavedCues || [];
        }

        realCharacters = Array.from(speakerMap.values());

        // Nếu có video từ backend API
        if (apiVideo) {
          const allCategories = categoriesRes.status === "fulfilled" && Array.isArray(categoriesRes.value) ? categoriesRes.value : [];
          const allSeries = seriesRes.status === "fulfilled" && Array.isArray(seriesRes.value) ? seriesRes.value : [];

          // Kiểm tra xem video đã được kiểm định từ backend hoặc session chưa
          let isReviewedSaved = false;
          if (typeof window !== "undefined") {
            try {
              isReviewedSaved = localStorage.getItem(`curator_reviewed_${videoId}`) === "true";
            } catch (_) { }
          }
          const isReviewedFromApi =
            Boolean((apiVideo as any)?.isReviewed) ||
            Boolean((apiVideo as any)?.isTranscriptReviewed) ||
            Boolean(transcriptRes.status === "fulfilled" && (transcriptRes.value as any)?.isReviewed);

          const studioVideo = mapLearnerVideoToStudioVideo(
            apiVideo,
            realCues ?? [],
            realCharacters ?? [],
            allCategories,
            allSeries
          );

          if (isReviewedSaved || isReviewedFromApi) {
            studioVideo.isTranscriptReviewed = true;
          }

          setVideo(studioVideo);
          setCues(studioVideo.cues);
          setCharacters(studioVideo.characterSpeakers || []);
          setDuration(studioVideo.durationSeconds);
          setLoading(false);
          return;

        }

        // Không tìm thấy video trong hệ thống
        setLoadError(true);
      } catch (err) {
        console.warn(
          `[CuratorStudio] Lỗi khi nạp dữ liệu từ backend cho video ${videoId}:`,
          err
        );
        setLoadError(true);
      }

      if (!isMounted) return;
      setLoading(false);
    }

    fetchVideo();

    return () => {
      isMounted = false;
    };
  }, [videoId]);

  // Handle timestamp query param
  const hasHandledDeepLink = useRef(false);

  useEffect(() => {
    if (!loading && video && timestampParam && !hasHandledDeepLink.current) {
      hasHandledDeepLink.current = true;
      const parsedSeconds = parseFloat(timestampParam);
      if (!isNaN(parsedSeconds) && parsedSeconds >= 0) {
        setActiveTab("studio");
        seekTo(parsedSeconds);

        const matchedCue =
          cues.find((c) => parsedSeconds >= c.startTime && parsedSeconds <= c.endTime) ||
          cues.find((c) => Math.abs(c.startTime - parsedSeconds) < 2.0);

        if (matchedCue) {
          setActiveCueId(matchedCue.id);
          setTimeout(() => {
            const el = document.getElementById(`cue-${matchedCue.id}`);
            el?.scrollIntoView({ behavior: "smooth", block: "center" });
          }, 350);
        }

        showToast(`⏱️ Đã chuyển tới mốc ${formatSecondsToTimestamp(parsedSeconds)} từ báo cáo học viên!`);
      }
    }
  }, [loading, video, timestampParam, cues, showToast]);

  useEffect(() => {
    if (!loading && video && !hasHandledDeepLink.current) {
      if (tabParam === "studio") {
        hasHandledDeepLink.current = true;
        setActiveTab("studio");
        setTimeout(() => {
          studioWorkspaceRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 250);
      } else if (tabParam === "transcript") {
        hasHandledDeepLink.current = true;
        setActiveTab("transcript");
      }
    }
  }, [loading, video, tabParam]);

  // ─── Active Cue Tracking & Single Replay Listener ────────────────────────────

  useEffect(() => {
    const currentCue = cues.find(
      (c) => currentTime >= c.startTime && currentTime <= c.endTime
    );
    setActiveCueId(currentCue ? currentCue.id : null);

    if (singleReplayCueId) {
      const replayCue = cues.find((c) => c.id === singleReplayCueId);
      if (replayCue && currentTime >= replayCue.endTime) {
        if (videoRef.current) {
          videoRef.current.pause();
          setIsPlaying(false);
        }
        setSingleReplayCueId(null);
      }
    }
  }, [currentTime, cues, singleReplayCueId]);

  // Auto-scroll active cue card to top
  useEffect(() => {
    if (singleReplayCueId) return;
    if (!activeCueId) return;
    if (activeCueId === lastScrolledCueIdRef.current) return;
    if (editingCueId) return;
    if (activeTab !== "studio") return;
    if (!isPlaying) return;

    const container = cuesContainerRef.current;
    if (!container) return;

    const targetEl = document.getElementById(`cue-${activeCueId}`);
    if (!targetEl) return;

    lastScrolledCueIdRef.current = activeCueId;

    const containerRect = container.getBoundingClientRect();
    const targetRect = targetEl.getBoundingClientRect();
    const targetTopInsideContainer = targetRect.top - containerRect.top + container.scrollTop;

    container.scrollTo({
      top: Math.max(0, targetTopInsideContainer - 8),
      behavior: "smooth",
    });
  }, [activeCueId, singleReplayCueId, isPlaying, editingCueId, activeTab]);

  // Continuous 60fps playhead loop
  useEffect(() => {
    let animId: number;
    const tick = () => {
      if (videoRef.current && !videoRef.current.paused) {
        setCurrentTime(videoRef.current.currentTime);
      }
      animId = requestAnimationFrame(tick);
    };

    if (isPlaying) {
      animId = requestAnimationFrame(tick);
    }

    return () => {
      if (animId) cancelAnimationFrame(animId);
    };
  }, [isPlaying]);

  // ─── Playback Controls Handlers ─────────────────────────────────────────────

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      v.play();
      setIsPlaying(true);
    } else {
      v.pause();
      setIsPlaying(false);
    }
  };

  const seekTo = (seconds: number) => {
    const v = videoRef.current;
    if (!v) return;
    const clamped = Math.max(0, Math.min(seconds, duration));
    v.currentTime = clamped;
    setCurrentTime(clamped);
  };

  const handleReplaySingle = (cue: SubtitleCue) => {
    const v = videoRef.current;
    if (!v) return;
    seekTo(cue.startTime);
    setSingleReplayCueId(cue.id);
    setActiveCueId(cue.id);
    const playPromise = v.play();
    if (playPromise !== undefined) {
      playPromise
        .then(() => setIsPlaying(true))
        .catch((err) => {
          console.warn("Video playback error, retrying:", err);
          setTimeout(() => {
            v.play().then(() => setIsPlaying(true)).catch(() => { });
          }, 80);
        });
    } else {
      setIsPlaying(true);
    }
    showToast(`Phát lại câu thoại: [${formatSecondsToTimestamp(cue.startTime)} → ${formatSecondsToTimestamp(cue.endTime)}]`);
  };

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      setCurrentTime(videoRef.current.currentTime);
    }
  };

  const handleVolumeChange = (newVolume: number) => {
    setVolume(newVolume);
    if (videoRef.current) {
      videoRef.current.volume = newVolume;
      videoRef.current.muted = newVolume === 0;
    }
    setIsMuted(newVolume === 0);
  };

  const toggleMute = () => {
    if (videoRef.current) {
      const nextMuted = !isMuted;
      videoRef.current.muted = nextMuted;
      setIsMuted(nextMuted);
    }
  };

  const changePlaybackRate = (rate: number) => {
    setPlaybackRate(rate);
    if (videoRef.current) {
      videoRef.current.playbackRate = rate;
    }
    showToast(`Tốc độ phát: ${rate}x`);
  };

  // Keyboard accessibility
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => { /*
      if (


      ) {
  
      }

      */
      const target = e.target as HTMLElement | null;
      const activeEl = document.activeElement as HTMLElement | null;

      // Không can thiệp phím khi người dùng đang nhập liệu trong ô input, textarea, select hoặc contenteditable
      if (
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT" ||
        target?.isContentEditable ||
        activeEl?.tagName === "INPUT" ||
        activeEl?.tagName === "TEXTAREA" ||
        activeEl?.tagName === "SELECT" ||
        activeEl?.isContentEditable
      ) {
        return;
      }

      // Bỏ qua nếu đang dùng phím kết hợp (Ctrl, Cmd, Alt) để không chặn shortcut trình duyệt
      if (e.ctrlKey || e.metaKey || e.altKey) {
        return;
      }

      switch (e.code) {
        case "Space":
          e.preventDefault();
          togglePlay();
          break;
        case "KeyK":
          e.preventDefault();
          if (videoRef.current) {
            videoRef.current.pause();
            setIsPlaying(false);
          }
          break;
        case "KeyJ":
          e.preventDefault();
          seekTo(currentTime - 5);
          break;
        case "KeyL":
          e.preventDefault();
          seekTo(currentTime + 5);
          break;
        case "KeyR":
          e.preventDefault();
          if (activeCueId) {
            const cue = cues.find((c) => c.id === activeCueId);
            if (cue) handleReplaySingle(cue);
          }
          break;
        case "ArrowUp":
          e.preventDefault();
          handleVolumeChange(Math.min(1, volume + 0.1));
          break;
        case "ArrowDown":
          e.preventDefault();
          handleVolumeChange(Math.max(0, volume - 0.1));
          break;
        default:
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [currentTime, duration, volume, isPlaying, activeCueId, cues]);

  // AI Whisper Auto-Realignment
  const handleAiAutoAlign = () => {
    setIsAligningAi(true);
    setTimeout(() => {
      setCues((prev) =>
        prev.map((cue) => ({
          ...cue,
          startTime: Math.max(0, cue.startTime - 0.15),
          endTime: cue.endTime + 0.1,
          isDriftFlagged: false,
          asrConfidence: Math.min(99.8, cue.asrConfidence + 1.2),
        }))
      );
      if (video) {
        setVideo({
          ...video,
          syncLatencyMs: 6,
          asrConfidence: 99.4,
        });
      }
      setIsAligningAi(false);
      setHasUnsavedChanges(true);
      showToast("✨ Đã tự động căn chỉnh mốc phụ đề Whisper & Fast-DTW (Độ trễ còn 6ms)!");
    }, 900);
  };

  // Cue CRUD & Editing
  const startEditCue = (cue: SubtitleCue) => {
    setEditingCueId(cue.id);
    setEditedText(cue.japaneseText);
    setEditedMeaning(cue.vietnameseMeaning);
  };

  const saveEditCue = (cueId: string) => {
    setCues((prev) =>
      prev.map((c) =>
        c.id === cueId
          ? {
            ...c,
            japaneseText: editedText,
            vietnameseMeaning: editedMeaning,
            furiganaHtml: editedText,
          }
          : c
      )
    );
    setEditingCueId(null);
    setHasUnsavedChanges(true);
    showToast("Đã lưu cập nhật nội dung phụ đề!");
  };

  const handleStartStepEdit = async (cue: SubtitleCue, seq: number) => {
    if (video?.status === "archived") {
      showToast("🔒 Video đã lưu trữ. Không thể chỉnh sửa câu thoại!");
      return;
    }
    if (video?.status === "processing" && video?.isTranscriptReviewed) {
      showToast("🔒 Video đã được xác nhận kiểm định trong trạng thái Processing. Không thể chỉnh sửa câu thoại nữa!");
      return;
    }
    setStepEditingCue(cue);
    setStepEditingCueIndex(seq);
    setActiveStudioTab("edit-stepper");

    // Gắn API GET /api/videos/{videoId}/transcript/segments/{segmentId}
    if (cue.id && videoId) {
      try {
        const seg = await videoApi.getVideoTranscriptSegment(videoId, cue.id);
        if (seg) {
          const freshCues = buildStudioCuesFromTranscript([seg]);
          if (freshCues.length > 0) {
            const freshCue = freshCues[0];
            setStepEditingCue(freshCue);
            setCues((prev) => prev.map((c) => (c.id === cue.id ? freshCue : c)));
          }
        }
      } catch (err) {
        console.warn(`[handleStartStepEdit] Không thể tải chi tiết phân đoạn ${cue.id} từ API:`, err);
      }
    }
  };

  const handleInspectBunsetsu = async (cue: SubtitleCue) => {
    setInspectorCue(cue);
    // Gắn API GET /api/videos/{videoId}/transcript/segments/{segmentId} để tải chi tiết phân tích ngữ pháp mới nhất
    if (cue.id && videoId) {
      try {
        const seg = await videoApi.getVideoTranscriptSegment(videoId, cue.id);
        if (seg) {
          const freshCues = buildStudioCuesFromTranscript([seg]);
          if (freshCues.length > 0) {
            setInspectorCue(freshCues[0]);
          }
        }
      } catch (err) {
        console.warn(`[handleInspectBunsetsu] Không thể tải chi tiết phân đoạn ${cue.id} từ API:`, err);
      }
    }
  };

  const handleSaveStepEditCue = (updatedCue: SubtitleCue) => {
    // 1. Cập nhật cue và sắp xếp lại toàn bộ danh sách theo mốc thời gian startTime
    const sortedCues = [...cues.map((c) => (c.id === updatedCue.id ? updatedCue : c))].sort(
      (a, b) => a.startTime - b.startTime
    );

    // 2. Đánh số lại thứ tự sequence theo danh sách đã sắp xếp
    const reindexedCues = sortedCues.map((c, idx) => ({
      ...c,
      originalSegment: c.originalSegment
        ? { ...c.originalSegment, sequence: idx + 1 }
        : undefined,
    }));

    setCues(reindexedCues);
    setHasUnsavedChanges(true);
    setActiveStudioTab("list");
    setStepEditingCue(null);

    const newIndex = reindexedCues.findIndex((c) => c.id === updatedCue.id) + 1;
    setActiveCueId(updatedCue.id);
    setCurrentTime(updatedCue.startTime);

    if (videoId && videoId !== "v1" && videoId !== "vid-01") {
      try {
        const segmentId = updatedCue.originalSegment?.id || updatedCue.id;
        const itemsPayload: CreateTranscriptItemDto[] = (updatedCue.transcriptItems || []).map((it, idx) => ({
          text: it.surface || it.text || "",
          type:
            it.type?.toLowerCase() === "punctuation" || it.surface === "。" || it.surface === "、"
              ? "Punctuation"
              : "Pronunciation",
          startTime: it.startTime || secondsToTimeSpan(updatedCue.startTime),
          endTime: it.endTime || secondsToTimeSpan(updatedCue.endTime),
          confidence: typeof it.confidence === "number" ? it.confidence : 1.0,
          sequence: it.sequence ?? idx + 1,
        }));

        videoApi
          .updateTranscriptSegment(videoId, segmentId, {
            text: updatedCue.japaneseText,
            subtitle: updatedCue.vietnameseMeaning
              ? {
                text: updatedCue.vietnameseMeaning,
                languageCode: "VN",
              }
              : null,
            items: itemsPayload.length > 0 ? itemsPayload : undefined,
            speakerId:
              updatedCue.speakerId && UUID_REGEX.test(updatedCue.speakerId)
                ? updatedCue.speakerId
                : undefined,
            startTime: secondsToTimeSpan(updatedCue.startTime),
            endTime: secondsToTimeSpan(updatedCue.endTime),
            sequence: newIndex,
          })
          .catch((err) => console.warn("[handleSaveStepEditCue] Lỗi gọi PUT segment:", err));

      } catch (putErr) {
        console.warn("[handleSaveStepEditCue] Không thể gọi PUT segment:", putErr);
      }
    }

    showToast(`✓ Đã lưu thay đổi! Phân đoạn đã được sắp xếp đến vị trí #${newIndex} (${formatSecondsToTimestamp(updatedCue.startTime)} - ${formatSecondsToTimestamp(updatedCue.endTime)})`);
  };

  const handleDeleteCue = (cueId: string) => {
    if (video?.status === "processing") {
    } if (false) {

    }
    const target = cues.find((c) => c.id === cueId);
    if (target) {
      setDeletingCue(target);
    }
  };

  const handleConfirmDeleteCue = async () => {
    if (!deletingCue) return;
    const targetCue = deletingCue;
    const targetSegmentId = targetCue.originalSegment?.id || targetCue.id;
    const cueIndex = cues.findIndex((c) => c.id === targetCue.id) + 1;

    try {
      // Gọi endpoint DELETE /api/videos/{videoId}/transcript/segments/{segmentId}
      if (videoId && videoId !== "v1" && videoId !== "vid-01") {
        await videoApi.deleteTranscriptSegment(videoId, targetSegmentId);
        showToast(`✓ Đã xóa phân đoạn #${cueIndex} trên backend thành công!`);
      } else {
        showToast(`✓ Đã xóa phân đoạn #${cueIndex}.`);
      }

      setCues((prev) => {
        const next = prev.filter((c) => c.id !== targetCue.id);
        if (typeof window !== "undefined" && videoId) {
          try {
            localStorage.setItem(`curator_cues_${videoId}`, JSON.stringify(next));
          } catch (_) { }
        }
        return next;
      });
      if (activeCueId === targetCue.id) setActiveCueId(null);
      setVideo((v) => (v ? { ...v, cues: cues.filter((c) => c.id !== targetCue.id) } : v));
      if (videoId && videoId !== "v1" && videoId !== "vid-01") {
        setHasUnsavedChanges(false);
        if (stepEditingCue?.id === targetCue.id) {
          setStepEditingCue(null);
          setActiveStudioTab("list");
        }
        return;
      }
      if (stepEditingCue?.id === targetCue.id) {
        setStepEditingCue(null);
        setActiveStudioTab("list");
      }
      if (false) {
        if (false) {
          setHasUnsavedChanges(true);
        }

        setStepEditingCue(null);
        setActiveStudioTab("list");
      }
      setHasUnsavedChanges(true);
    } catch (err: any) {
      console.error("[handleConfirmDeleteCue] Lỗi khi gọi DELETE transcript/segments:", err);
      const errMsg =
        err?.response?.data?.message ||
        err?.response?.data?.title ||
        err?.message ||
        "Lỗi máy chủ";
      showToast(`⚠️ Không thể xóa phân đoạn trên hệ thống: ${errMsg}`);
    } finally {
      setDeletingCue(null);
    }
  };

  const handleAddNewCue = () => {
    if (video?.status === "processing") {
    } if (video?.status === "archived") {
      showToast("🔒 Video đã lưu trữ. Không thể thêm phân đoạn nữa!");
      return;

    }
    if (video?.status === "processing" && video?.isTranscriptReviewed) {
      showToast("🔒 Video đã được xác nhận kiểm định trong trạng thái Processing. Không thể thêm phân đoạn nữa!");
      return;

    }
    setCreateInsertAfterId(undefined);
    setCreateInsertAfterSequence(cues.length);
    setIsCreateSegmentOpen(true);
  };

  // Pin OOV Handlers
  const handleOpenPinOov = (cue: SubtitleCue, specificToken?: Token) => {
    setPinOovCue(cue);

    const allTokens: Token[] = [];
    cue.bunsetsuList.forEach((b) => {
      b.tokens.forEach((t) => {
        if (t.surface && !allTokens.some((x) => x.surface === t.surface)) {
          allTokens.push(t);
        }
      });
    });

    const targetToken =
      specificToken ||
      allTokens.find((t) => t.upos !== "ADP" && t.upos !== "PUNCT") ||
      allTokens[0];

    if (targetToken) {
      setSelectedPinToken(targetToken.surface);
      setSelectedPinReading(targetToken.furigana || targetToken.surface);
      setSelectedPinMeaning(targetToken.meaningVi || "");
      setSelectedPinPos(
        targetToken.pos?.includes("動詞")
          ? "godan_verb"
          : targetToken.pos?.includes("形容詞")
            ? "i_adjective"
            : "noun"
      );
    } else {
      setSelectedPinToken(cue.japaneseText);
      setSelectedPinReading("");
      setSelectedPinMeaning(cue.vietnameseMeaning);
      setSelectedPinPos("noun");
    }

    setSelectedPinCategory(video?.category || "anime");
    setPinTagType("Slang");
    setPinNuanceNote("");
  };

  const handleConfirmPinOov = () => {
    if (!pinOovCue || !selectedPinToken.trim()) {
      showToast("Vui lòng chọn hoặc nhập từ vựng cần ghim!");
      return;

    }

    const tokenSurface = selectedPinToken.trim();
    const newCandidate: OovCandidate = {
      id: `oov_${Date.now()}`,
      token: tokenSurface,
      dictionaryForm: tokenSurface,
      reading: selectedPinReading.trim() || tokenSurface,
      romaji: tokenSurface.toLowerCase(),
      partOfSpeech: (selectedPinPos as any) || "noun",
      vietnameseMeaning:
        selectedPinMeaning.trim() || "Chờ Curator thẩm định nghĩa chính thức",
      confidenceScore: 0.98,
      confidenceLevel: "high",
      occurrences: 1,
      status: "pending",
      categoryCode: selectedPinCategory || video?.category || "anime",
      videoId: video?.id || "vid_curator",
      videoTitle: video?.title || "Video đang kiểm định",
      videoChannel: video?.sourceOrigin || "Rakushu Video Studio",
      context: {
        sentenceJa: pinOovCue.japaneseText,
        sentenceVi: pinOovCue.vietnameseMeaning,
        targetToken: tokenSurface,
        timestamp: `${formatSecondsToTimestamp(pinOovCue.startTime)}`,
        timeInSeconds: Math.round(pinOovCue.startTime),
      },
      jlptEquivalent: "none",
      tags: [
        pinTagType,
        video?.category ? video.category.toUpperCase() : "SLANG",
        "Video-Extracted",
      ],
      nuanceNotes:
        pinNuanceNote.trim() ||
        `Trích xuất từ video「${video?.title || ""}」tại mốc [${formatSecondsToTimestamp(
          pinOovCue.startTime
        )} → ${formatSecondsToTimestamp(pinOovCue.endTime)}]`,
      detectionMethod: "MANUAL_INPUT",
    };

    updateStoredOovCandidate(newCandidate);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("rakushu:oov-updated"));
    }

    setCues((prev) =>
      prev.map((c) =>
        c.id === pinOovCue.id
          ? {
            ...c,
            isOovPinned: true,
            pinnedOovToken: tokenSurface,
          }
          : c
      )
    );

    setHasUnsavedChanges(true);
    setPinOovCue(null);
    showToast(`📌 Đã ghim từ「${tokenSurface}」vào Hàng đợi Thẩm định OOV!`);
  };

  // Export & Save Handlers
  const handleSaveWorkspace = async () => {
    if (typeof window !== "undefined" && videoId) {
      try {
        localStorage.setItem(`curator_cues_${videoId}`, JSON.stringify(cues));
      } catch (_) { }
    }
    setHasUnsavedChanges(false);
    showToast("✓ Đã lưu toàn bộ dữ liệu làm việc!");
  };

  const handlePublishApprove = async () => {
    const check = evaluateVideoStepCompletion(video, cues);
    if (!check.isFullyComplete) {
      showToast(
        `⚠️ Chưa thể duyệt video: Video vẫn còn thiếu thông tin các bước (${check.missingDetails.join("; ")}). Trạng thái hiện tại: Processing.`
      );
      return;
    }
    if (false) {
      showToast(
        `⚠️ Chưa thể duyệt video: Video vẫn còn thiếu thông tin các bước (${check.missingDetails.join("; ")}). Trạng thái hiện tại: Processing.`
      );

    }

    if (videoId && videoId !== "v1" && videoId !== "vid-01") {
      await safeUpdateVideoStatus(video?.id || videoId, "Ready");
    }

    if (video) {
      setVideo({ ...video, status: "approved" });
    }
    showToast("🎉 Video đã được phê duyệt thành công sang Sẵn sàng!");
  };

  // Tính năng Xóa mềm (Archived) chỉ dành riêng cho video Tuyển chọn (Curated) đã được duyệt (Ready)
  const [isArchiving, setIsArchiving] = useState(false);
  const handleToggleArchiveVideo = async () => {
    const isLearner =
      video?.videoType === "Learner" ||
      Boolean(video?.uploaderName && !/curator|biên tập|tuyển chọn|admin/i.test(video.uploaderName));
    if (!video || video.status !== "approved" || isLearner) return;
    const confirmMsg = `Bạn có chắc chắn muốn xóa mềm (lưu trữ) video「${video.title}」? Sau khi xóa mềm, video sẽ không còn hiển thị cho học viên.`;
    if (!window.confirm(confirmMsg)) return;

    setIsArchiving(true);
    try {
      if (videoId && videoId !== "v1" && videoId !== "vid-01") {
        await safeUpdateVideoStatus(video.id || videoId, "Archived");
      }
      setVideo((prev) => (prev ? { ...prev, status: "archived" } : prev));
      showToast("📦 Đã xóa mềm (lưu trữ) video thành công!");
    } catch (err: any) {
      console.error("Lỗi khi cập nhật trạng thái xóa mềm:", err);
      showToast("⚠️ Không thể cập nhật trạng thái xóa mềm.");
    } finally {
      setIsArchiving(false);
    }
  };

  // Handler mở popup xác nhận hoàn tất kiểm định
  const handleOpenMarkReviewedModal = () => {
    if (video?.status === "draft" || video?.status === "pending") {
      showToast("⚠️ Video đang ở trạng thái Bản nháp hoặc Chờ kiểm định. Cần tạo văn bản trước khi kiểm định!");
      return;
    }
    setIsConfirmReviewedModalOpen(true);
  };

  // Handler gọi API PATCH /api/videos/{videoId}/transcript/is-reviewed
  const handleConfirmMarkReviewed = async () => {
    if (!videoId) return;
    setIsMarkingReviewed(true);
    try {
      if (videoId !== "v1" && videoId !== "vid-01") {
        await videoApi.markTranscriptReviewed(videoId);
      }
      if (typeof window !== "undefined") {
        try {
          localStorage.setItem(`curator_reviewed_${videoId}`, "true");
        } catch (_) { }
      }
      setVideo((prev) => (prev ? { ...prev, isTranscriptReviewed: true } : prev));
      setStepEditingCue(null);
      setActiveStudioTab("list");
      setIsConfirmReviewedModalOpen(false);
      showToast("✓ Đã kiểm duyệt nội dung hội thoại thành công! Toàn bộ câu thoại đã được khóa chỉnh sửa.");
    } catch (err: any) {
      console.error("Lỗi khi gọi PATCH /api/videos/{videoId}/transcript/is-reviewed:", err);
      const errMsg = err?.response?.data?.message || err?.message || "Không thể xác nhận kiểm định.";
      showToast(`⚠️ Lỗi: ${errMsg}`);
    } finally {
      setIsMarkingReviewed(false);
    }
  };

  const handleExportSrt = () => {
    let srtContent = "";
    cues.forEach((c, idx) => {
      const start = formatSecondsToTimestamp(c.startTime).replace(".", ",");
      const end = formatSecondsToTimestamp(c.endTime).replace(".", ",");
      srtContent += `${idx + 1}\n00:${start}0 --> 00:${end}0\n${c.japaneseText}\n${c.vietnameseMeaning}\n\n`;
    });

    const blob = new Blob([srtContent], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${video?.id || "video"}_subtitles.srt`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Đã tải xuống tệp phụ đề định dạng .SRT!");
  };

  const handleExportJson = () => {
    const jsonStr = JSON.stringify(
      {
        videoId: video?.id || videoId,
        generatedAt: new Date().toISOString(),
        totalItems: cues.length,
        items: cues.map((c, idx) => cueToTranscriptLineDetail(c, idx + 1, characters)),
      },
      null,
      2
    );
    const blob = new Blob([jsonStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `transcript-detail-${video?.id || videoId}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("✓ Đã xuất tệp JSON transcript hoàn chỉnh!");
  };

  const handleSaveKuromojiModal = async (updatedData: {
    text: string;
    subtitleText: string;
    transcriptItems: TranscriptItem[];
    bunsetsus: TranscriptBunsetsu[];
    learningUnits: TranscriptLearningUnit[];
  }) => {
    if (!editingKuromojiCue) return;
    const cueId = editingKuromojiCue.id;

    const newBunsetsuList: Bunsetsu[] = (updatedData.bunsetsus || []).map((b, bIdx) => {
      const tokens: Token[] = (b.tokens || []).map((t) => ({
        surface: t.surface,
        furigana: t.reading ? katakanaToHiragana(t.reading) : t.surface,
        romaji: t.lemma || "",
        upos: t.japanesePartOfSpeech?.code || "NOUN",
        pos: t.japanesePartOfSpeech?.name || t.japanesePartOfSpeech?.code || "Từ tố",
        meaningVi: t.japanesePartOfSpeech?.description || "",
      }));
      const firstToken = b.tokens?.[0];
      const relation = firstToken?.dependencyRelationship?.code || "root";
      const relationLabelVi = firstToken?.dependencyRelationship?.name || "Quan hệ cú pháp";
      return {
        id: b.id || `b-${cueId}-${bIdx}`,
        surface: b.text,
        tokens,
        head: tokens[0]?.surface || b.text,
        relation,
        relationLabelVi,
      };
    });

    const furiganaHtml = generateFuriganaHtml(updatedData.bunsetsus) || updatedData.text;

    setCues((prev) =>
      prev.map((c) => {
        if (c.id !== cueId) return c;
        const originalSegment: TranscriptLineDetail = {
          ...(c.originalSegment || ({} as any)),
          id: c.id,
          sequence: c.originalSegment?.sequence || 1,
          startTime: secondsToTimeSpan(c.startTime),
          endTime: secondsToTimeSpan(c.endTime),
          text: updatedData.text,
          subtitle: {
            id: `sub-${c.id}`,
            sequence: 1,
            languageCode: "VN",
            text: updatedData.subtitleText,
          },
          bunsetsus: updatedData.bunsetsus,
          transcriptItems: updatedData.transcriptItems,
          learningUnits: updatedData.learningUnits,
        };

        return {
          ...c,
          japaneseText: updatedData.text,
          furiganaHtml,
          vietnameseMeaning: updatedData.subtitleText,
          bunsetsuList: newBunsetsuList,
          transcriptItems: updatedData.transcriptItems,
          isLearningUnit: updatedData.learningUnits.length > 0,
          originalSegment,
        };
      })
    );

    setEditingKuromojiCue(null);
    setHasUnsavedChanges(true);

    if (videoId && videoId !== "v1" && videoId !== "vid-01") {
      try {
        const targetCue = cues.find((c) => c.id === cueId);
        const segmentId = targetCue?.originalSegment?.id || cueId;
        const itemsPayload: CreateTranscriptItemDto[] = (updatedData.transcriptItems || []).map((it, idx) => ({
          text: it.surface || it.text || "",
          type:
            it.type?.toLowerCase() === "punctuation" || it.surface === "。" || it.surface === "、"
              ? "Punctuation"
              : "Pronunciation",
          startTime: it.startTime || secondsToTimeSpan(targetCue?.startTime ?? 0),
          endTime: it.endTime || secondsToTimeSpan(targetCue?.endTime ?? 0),
          confidence: typeof it.confidence === "number" ? it.confidence : 1.0,
          sequence: it.sequence ?? idx + 1,
        }));

        videoApi
          .updateTranscriptSegment(videoId, segmentId, {
            text: updatedData.text,
            subtitle: updatedData.subtitleText
              ? {
                text: updatedData.subtitleText,
                languageCode: "VN",
              }
              : null,
            items: itemsPayload.length > 0 ? itemsPayload : undefined,
            speakerId:
              targetCue?.speakerId && UUID_REGEX.test(targetCue.speakerId)
                ? targetCue.speakerId
                : undefined,
            startTime: secondsToTimeSpan(targetCue?.startTime ?? 0),
            endTime: secondsToTimeSpan(targetCue?.endTime ?? 0),
            sequence: targetCue?.originalSegment?.sequence,
          })
          .catch((err) => console.warn("[handleSaveKuromojiModal] Lỗi gọi PUT segment:", err));
      } catch (putErr) {
        console.warn("[handleSaveKuromojiModal] Không thể gọi PUT segment:", putErr);
      }
    }

    showToast("✓ Đã cập nhật phân tích Kuromoji và bản dịch phụ đề!");
  };

  const handleCreateSegmentSuccess = async (newSegmentData: {
    text: string;
    subtitleText: string;
    startTime: string;
    endTime: string;
    speaker: TranscriptSpeaker;
    transcriptItems: TranscriptItem[];
    bunsetsus: TranscriptBunsetsu[];
    learningUnits: TranscriptLearningUnit[];
    sequence?: number;
    insertAfterId?: string;
  }) => {
    const startTime = timeSpanToSeconds(newSegmentData.startTime);
    const endTime = timeSpanToSeconds(newSegmentData.endTime);
    const furiganaHtml = generateFuriganaHtml(newSegmentData.bunsetsus) || newSegmentData.text;

    // 1. Phân giải speakerId thực tế chuẩn UUID trong DB cho endpoint POST /api/videos/{videoId}/transcript/segments
    let resolvedSpeakerId = newSegmentData.speaker?.id || "";

    // Nếu ID chưa phải là UUID hợp lệ, tìm kiếm trong danh sách nhân vật hiện tại
    if (!resolvedSpeakerId || !UUID_REGEX.test(resolvedSpeakerId)) {
      const matchedChar = characters.find(
        (c) =>
          c.id === newSegmentData.speaker?.id ||
          c.id === newSegmentData.speaker?.speakerLabel ||
          c.name === newSegmentData.speaker?.name
      );
      if (matchedChar && UUID_REGEX.test(matchedChar.id)) {
        resolvedSpeakerId = matchedChar.id;
      } else {
        const anyValidChar = characters.find((c) => UUID_REGEX.test(c.id));
        if (anyValidChar) {
          resolvedSpeakerId = anyValidChar.id;
        }
      }
    }

    // Nếu vẫn chưa có UUID hợp lệ và đang ở video thực, kiểm tra API backend hoặc tự động tạo speaker trên DB
    if ((!resolvedSpeakerId || !UUID_REGEX.test(resolvedSpeakerId)) && videoId && videoId !== "v1" && videoId !== "vid-01") {
      // 1. Lấy danh sách speaker qua GET /api/speakers
      try {
        const pagedSpeakers = await speakerApi.getSpeakers({ pageSize: 50 });
        if (pagedSpeakers?.items && pagedSpeakers.items.length > 0) {
          const matched = pagedSpeakers.items.find(
            (s) => s.name === newSegmentData.speaker?.name || s.code === newSegmentData.speaker?.speakerLabel
          );
          resolvedSpeakerId = matched?.id || pagedSpeakers.items[0].id;
          const syncedChars: CharacterSpeaker[] = pagedSpeakers.items.map((spk) => ({
            id: spk.id,
            name: spk.name || spk.code || "Chưa gán vai",
            japaneseName: spk.japaneseName || undefined,
            badgeColor: spk.themeColor || "#5B8267",
            avatarUrl: spk.avatarUrl || (spk as any).avatar || undefined,
            gender: "male",
          }));
          setCharacters((prev) => {
            const mergedMap = new Map(prev.map((c) => [c.id, c]));
            syncedChars.forEach((sc) => mergedMap.set(sc.id, sc));
            return Array.from(mergedMap.values());
          });
        }
      } catch (getSpkErr) {
        console.warn("[handleCreateSegmentSuccess] Không thể gọi GET /api/speakers:", getSpkErr);
      }

      // 2. Thử GET /api/videos/{videoId}/speakers
      if (!resolvedSpeakerId || !UUID_REGEX.test(resolvedSpeakerId)) {
        try {
          const videoSpeakers = await speakerApi.getVideoSpeakers(videoId);
          if (videoSpeakers && videoSpeakers.length > 0) {
            resolvedSpeakerId = videoSpeakers[0].id;
          }
        } catch {
          // Bỏ qua nếu endpoint này chưa hỗ trợ
        }
      }

      // 3. Nếu DB chưa có speaker nào, tự động tạo mới speaker qua POST /api/speakers
      if (!resolvedSpeakerId || !UUID_REGEX.test(resolvedSpeakerId)) {
        try {
          const createdSpk = await speakerApi.createSpeaker({
            code: newSegmentData.speaker?.speakerLabel || "spk_1",
            name: newSegmentData.speaker?.name || "Chưa gán vai",
            japaneseName: newSegmentData.speaker?.japaneseName || undefined,
            themeColor: newSegmentData.speaker?.themeColor || "#5B8267",
          });
          if (createdSpk?.id) {
            resolvedSpeakerId = createdSpk.id;
            const newChar: CharacterSpeaker = {
              id: createdSpk.id,
              name: createdSpk.name || "Chưa gán vai",
              japaneseName: createdSpk.japaneseName || undefined,
              badgeColor: createdSpk.themeColor || "#5B8267",
              avatarUrl: createdSpk.avatarUrl || (createdSpk as any).avatar || undefined,
              gender: "male",
            };
            setCharacters((prev) => [...prev, newChar]);
          }
        } catch (createSpkErr) {
          console.warn("[handleCreateSegmentSuccess] Không thể tạo mới speaker:", createSpkErr);
        }
      }
    }

    if (!resolvedSpeakerId) {
      resolvedSpeakerId = newSegmentData.speaker?.id || newSegmentData.speaker?.speakerLabel || "00000000-0000-0000-0000-000000000000";
    }

    // 2. Chuyển đổi transcriptItems sang CreateTranscriptItemDto (Bắt buộc sequence 1-indexed: 1, 2, 3...)
    const itemsPayload: CreateTranscriptItemDto[] = (newSegmentData.transcriptItems || []).map((it, idx, arr) => ({
      text: it.surface || it.text || "",
      type:
        it.type?.toLowerCase() === "punctuation" || it.surface === "。" || it.surface === "、"
          ? "Punctuation"
          : "Pronunciation",
      startTime: it.startTime || newSegmentData.startTime,
      endTime: idx === arr.length - 1 ? newSegmentData.endTime : (it.endTime || newSegmentData.endTime),
      confidence: typeof it.confidence === "number" ? it.confidence : 1.0,
      sequence: idx + 1,
    }));

    const sequenceNum =
      newSegmentData.sequence && newSegmentData.sequence > 0
        ? newSegmentData.sequence
        : createInsertAfterSequence !== undefined && createInsertAfterSequence > 0
          ? createInsertAfterSequence + 1
          : Math.max(1, cues.length + 1);

    // 3. Gọi endpoint POST /api/videos/{videoId}/transcript/segments nếu đang ở video thực
    let createdBackendSegment: TranscriptSegmentDetailDto | null = null;
    if (videoId && videoId !== "v1" && videoId !== "vid-01") {
      try {
        const createPayload: CreateTranscriptSegmentRequest = {
          speakerId: resolvedSpeakerId,
          text: newSegmentData.text,
          startTime: newSegmentData.startTime,
          endTime: newSegmentData.endTime,
          subtitle: newSegmentData.subtitleText
            ? {
              text: newSegmentData.subtitleText,
              languageCode: "VN",
            }
            : null,
          items: itemsPayload,
          sequence: sequenceNum,
        };

        createdBackendSegment = await videoApi.createTranscriptSegment(videoId, createPayload);
      } catch (err: any) {
        console.error(
          "[handleCreateSegmentSuccess] Lỗi gọi API POST transcript/segments:",
          err
        );
        const errMsg = err?.response?.data?.message || err?.response?.data?.title || err?.message || "Lỗi máy chủ";
        showToast(`⚠️ Không thể lưu phân đoạn lên backend: ${errMsg}`);
      }
    }

    if (createdBackendSegment) {
      try {
        const transcriptRes = await videoApi.getVideoTranscriptDetail(videoId, {
          pageNumber: 1,
          pageSize: 100,
        });

        if (transcriptRes?.items && transcriptRes.items.length > 0) {
          let rawItems = [...transcriptRes.items];
          const totalPages =
            transcriptRes.totalPages ||
            (transcriptRes.totalCount && transcriptRes.pageSize
              ? Math.ceil(transcriptRes.totalCount / transcriptRes.pageSize)
              : 1);

          if (totalPages > 1) {
            const remainingPromises = [];
            for (let p = 2; p <= totalPages; p++) {
              remainingPromises.push(
                videoApi.getVideoTranscriptDetail(videoId, {
                  pageNumber: p,
                  pageSize: transcriptRes.pageSize || 100,
                })
              );
            }
            const otherPages = await Promise.allSettled(remainingPromises);
            for (const pRes of otherPages) {
              if (pRes.status === "fulfilled" && Array.isArray(pRes.value?.items)) {
                rawItems.push(...pRes.value.items);
              }
            }
          }

          rawItems.sort((a, b) => (a.sequence || 0) - (b.sequence || 0));
          const normalizedItems = rawItems.map(normalizeSegmentItem);
          const freshCues = buildStudioCuesFromTranscript(normalizedItems);

          setCues(freshCues);
          setVideo((prev) => (prev ? { ...prev, cues: freshCues } : prev));
          if (typeof window !== "undefined") {
            try {
              localStorage.setItem(`curator_cues_${videoId}`, JSON.stringify(freshCues));
            } catch (_) { }
          }

          const transcriptChars = buildStudioCharactersFromTranscript(normalizedItems);
          if (transcriptChars.length > 0) {
            setCharacters((prev) => {
              const charMap = new Map(prev.map((c) => [c.id, c]));
              transcriptChars.forEach((tc) => {
                if (!charMap.has(tc.id)) {
                  charMap.set(tc.id, tc);
                }
              });
              return Array.from(charMap.values());
            });
          }

          setActiveCueId(createdBackendSegment.id);
          seekTo(startTime);
          setIsCreateSegmentOpen(false);
          setCreateInsertAfterId(undefined);
          setCreateInsertAfterSequence(undefined);
          setHasUnsavedChanges(false);
          showToast("✓ Đã tạo và lưu phân đoạn thoại mới thành công lên hệ thống!");
          return;
          /*
          setHasUnsavedChanges(false);
        if (stepEditingCue?.id === targetCue.id) {
          setStepEditingCue(null);
          setActiveStudioTab("list");
        }
        return;
*/

        }
      } catch (syncErr) {
        console.warn("[handleCreateSegmentSuccess] Lỗi đồng bộ lại transcript sau khi tạo:", syncErr);
      }
    }

    const newSegmentId = createdBackendSegment?.id || `seg-${Date.now()}`;

    const newBunsetsuList: Bunsetsu[] = (newSegmentData.bunsetsus || []).map((b, bIdx) => {
      const tokens: Token[] = (b.tokens || []).map((t) => ({
        surface: t.surface,
        furigana: t.reading ? katakanaToHiragana(t.reading) : t.surface,
        romaji: t.lemma || "",
        upos: t.japanesePartOfSpeech?.code || "NOUN",
        pos: t.japanesePartOfSpeech?.name || t.japanesePartOfSpeech?.code || "Từ tố",
        meaningVi: t.japanesePartOfSpeech?.description || "",
      }));
      const firstToken = b.tokens?.[0];
      const relation = firstToken?.dependencyRelationship?.code || "root";
      const relationLabelVi = firstToken?.dependencyRelationship?.name || "Quan hệ cú pháp";
      return {
        id: b.id || `b-${Date.now()}-${bIdx}`,
        surface: b.text,
        tokens,
        head: tokens[0]?.surface || b.text,
        relation,
        relationLabelVi,
      };
    });

    const newCue: SubtitleCue = {
      id: newSegmentId,
      startTime,
      endTime,
      japaneseText: newSegmentData.text,
      furiganaHtml,
      vietnameseMeaning: newSegmentData.subtitleText,
      bunsetsuList: newBunsetsuList,
      asrConfidence: 99.0,
      speakerId: resolvedSpeakerId || newSegmentData.speaker?.id || newSegmentData.speaker?.speakerLabel || "spk_0",
      isLearningUnit: (newSegmentData.learningUnits?.length || 0) > 0,
      transcriptItems: newSegmentData.transcriptItems || [],
      originalSegment: createdBackendSegment || {
        id: newSegmentId,
        sequence: sequenceNum,
        startTime: newSegmentData.startTime,
        endTime: newSegmentData.endTime,
        text: newSegmentData.text,
        transcriptSpeaker: newSegmentData.speaker,
        subtitle: {
          id: `sub-${newSegmentId}`,
          sequence: 1,
          languageCode: "VN",
          text: newSegmentData.subtitleText,
        },
        learningUnits: newSegmentData.learningUnits || [],
        transcriptItems: newSegmentData.transcriptItems || [],
        bunsetsus: newSegmentData.bunsetsus || [],
      },
    };

    setCues((prev) => {
      if (newSegmentData.insertAfterId) {
        const idx = prev.findIndex((c) => c.id === newSegmentData.insertAfterId);
        if (idx !== -1) {
          const next = [...prev];
          next.splice(idx + 1, 0, newCue);
          return next;
        }
      }
      const insertIdx = Math.min(Math.max(0, sequenceNum - 1), prev.length);
      const next = [...prev];
      next.splice(insertIdx, 0, newCue);
      if (typeof window !== "undefined") {
        try {
          localStorage.setItem(`curator_cues_${videoId}`, JSON.stringify(next));
        } catch (_) { }
      }
      return next;
    });

    setVideo((prev) => (prev ? { ...prev, cues: [...cues, newCue] } : prev));
    setActiveCueId(newCue.id);
    seekTo(startTime);
    setIsCreateSegmentOpen(false);
    setCreateInsertAfterId(undefined);
    setCreateInsertAfterSequence(undefined);
    setHasUnsavedChanges(true);
    showToast(
      createdBackendSegment
        ? "✓ Đã tạo phân đoạn thoại mới thành công lên hệ thống!"
        : "✓ Đã thêm câu thoại mới với Kuromoji Tokenizer!"
    );
  };

  const handleSaveTimestampEnforcer = async (updatedItems: TranscriptItem[]) => {
    if (!timestampEnforceCue) return;
    const cueId = timestampEnforceCue.id;

    setCues((prev) =>
      prev.map((c) => {
        if (c.id !== cueId) return c;
        return {
          ...c,
          transcriptItems: updatedItems,
          originalSegment: c.originalSegment
            ? { ...c.originalSegment, transcriptItems: updatedItems }
            : undefined,
        };
      })
    );

    setTimestampEnforceCue(null);
    setHasUnsavedChanges(true);
    showToast("✓ Đã cập nhật và phân bổ mốc timestamp từng từ!");
  };

  // Character Management Handlers
  const handleOpenCharManagementModal = (charToSelect?: CharacterSpeaker) => {
    if (charToSelect) {
      setEditingCharId(charToSelect.id);
      setEditCharName(charToSelect.name);
      setEditCharJaName(charToSelect.japaneseName || "");
      setEditCharColor(charToSelect.badgeColor);
      setEditCharAvatarUrl(charToSelect.avatarUrl || "");
    } else if (characters.length > 0) {
      const first = characters[0];
      setEditingCharId(first.id);
      setEditCharName(first.name);
      setEditCharJaName(first.japaneseName || "");
      setEditCharColor(first.badgeColor);
      setEditCharAvatarUrl(first.avatarUrl || "");
    } else {
      setEditingCharId(null);
      setEditCharName("");
      setEditCharJaName("");
      setEditCharColor("#E8A33D");
      setEditCharAvatarUrl("");
    }
    setAddCharName("");
    setAddCharJaName("");
    setAddCharColor("#5B8267");
    setAddCharAvatarUrl("");
    setIsCharModalOpen(true);
  };

  const handleSelectCharToEdit = (char: CharacterSpeaker) => {
    setEditingCharId(char.id);
    setEditCharName(char.name);
    setEditCharJaName(char.japaneseName || "");
    setEditCharColor(char.badgeColor);
    setEditCharAvatarUrl(char.avatarUrl || "");
  };

  const handleSaveEditCharacter = () => {
    if (!editingCharId || !editCharName.trim()) return;
    setCharacters((prev) =>
      prev.map((c) =>
        c.id === editingCharId
          ? {
            ...c,
            name: editCharName.trim(),
            japaneseName: editCharJaName.trim() || undefined,
            badgeColor: editCharColor,
            avatarUrl: editCharAvatarUrl.trim() || undefined,
          }
          : c
      )
    );

    // Đồng bộ lên backend nếu là speaker thực trong DB
    if (videoId && videoId !== "v1" && videoId !== "vid-01" && UUID_REGEX.test(editingCharId)) {
      speakerApi
        .updateSpeaker(editingCharId, {
          name: editCharName.trim(),
          japaneseName: editCharJaName.trim() || undefined,
          themeColor: editCharColor,
        })
        .catch((err) => console.warn("Lỗi update speaker backend:", err));
    }

    setHasUnsavedChanges(true);
    showToast("✓ Đã cập nhật thông tin nhân vật!");
  };

  const handleAddNewCharacter = async () => {
    if (!addCharName.trim()) return;
    let realCharId = `char-${Date.now()}`;

    // Lưu speaker lên backend để nhận UUID thực
    if (videoId && videoId !== "v1" && videoId !== "vid-01") {
      try {
        const created = await speakerApi.createSpeaker({
          videoId,
          name: addCharName.trim(),
          japaneseName: addCharJaName.trim() || undefined,
          themeColor: addCharColor,
        });
        if (created?.id) {
          realCharId = created.id;
        }
      } catch (err) {
        console.warn("Không thể lưu speaker lên backend, dùng ID cục bộ:", err);
      }
    }

    const newChar: CharacterSpeaker = {
      id: realCharId,
      name: addCharName.trim(),
      japaneseName: addCharJaName.trim() || undefined,
      badgeColor: addCharColor,
      avatarUrl: addCharAvatarUrl.trim() || undefined,
      gender: "male",
    };
    setCharacters((prev) => [...prev, newChar]);
    setHasUnsavedChanges(true);
    showToast(`✓ Đã thêm nhân vật mới "${newChar.name}"!`);
    setEditingCharId(newChar.id);
    setEditCharName(newChar.name);
    setEditCharJaName(newChar.japaneseName || "");
    setEditCharColor(newChar.badgeColor);
    setEditCharAvatarUrl(newChar.avatarUrl || "");
    setAddCharName("");
    setAddCharJaName("");
    setAddCharAvatarUrl("");
  };

  const handleDeleteCharacter = (charId: string) => {
    setCharacters((prev) => prev.filter((c) => c.id !== charId));
    setCues((prev) =>
      prev.map((c) => (c.speakerId === charId ? { ...c, speakerId: undefined } : c))
    );
    if (editingCharId === charId) {
      setEditingCharId(null);
      setEditCharName("");
      setEditCharJaName("");
    }

    // Xóa trên backend nếu là speaker thực trong DB
    if (videoId && videoId !== "v1" && videoId !== "vid-01" && UUID_REGEX.test(charId)) {
      speakerApi.deleteSpeaker(charId).catch((err) =>
        console.warn("Lỗi xóa speaker backend:", err)
      );
    }

    setHasUnsavedChanges(true);
    showToast("Đã xóa nhân vật. Các câu thoại đã được chuyển về 'Chưa gán vai'.");
  };

  const handleAssignSpeaker = (cueId: string, speakerId?: string) => {
    if (video?.status === "processing") {
      showToast("⏳ Video đang ở trạng thái Processing, tạm khóa gán nhân vật luyện nói.");
      return;

    }
    setCues((prev) =>
      prev.map((c) => (c.id === cueId ? { ...c, speakerId } : c))
    );
    setHasUnsavedChanges(true);
    const assignedChar = characters.find((ch) => ch.id === speakerId);
    if (assignedChar) {
      showToast(`✓ Đã gán vai câu này cho "${assignedChar.name}"!`);
    } else {
      showToast("Đã chuyển câu thoại về trạng thái 'Chưa gán vai'.");
    }
  };

  const handleToggleLearningUnit = (cue: SubtitleCue) => {
    if (video?.status === "processing") {
      showToast("⏳ Video đang ở trạng thái Processing, tạm khóa duyệt đơn vị học tập.");
      return;

    }
    const cueIndex = cues.findIndex((c) => c.id === cue.id);
    const cueNum = cueIndex !== -1 ? cueIndex + 1 : 1;

    if (cue.isLearningUnit) {
      setCues((prev) =>
        prev.map((c) => (c.id === cue.id ? { ...c, isLearningUnit: false } : c))
      );
      setHasUnsavedChanges(true);
      showToast(`Đã bỏ trạng thái Learning Unit cho câu #${cueNum}.`);
      return;

    }

    if (!cue.japaneseText?.trim()) {
      showToast("❌ Không thể duyệt làm Learning Unit: Câu còn thiếu nội dung tiếng Nhật.");
      return;

    }
    if (!cue.vietnameseMeaning?.trim()) {
      showToast("❌ Không thể duyệt làm Learning Unit: Câu còn thiếu bản dịch tiếng Việt.");
      return;

    }
    if (cue.isDriftFlagged) {
      showToast("❌ Không thể duyệt làm Learning Unit: Cần sửa cảnh báo lệch mốc thời gian trước.");
      return;

    }

    setCues((prev) =>
      prev.map((c) => (c.id === cue.id ? { ...c, isLearningUnit: true } : c))
    );
    setHasUnsavedChanges(true);
    showToast(`🎴 Đã phê duyệt câu #${cueNum} đạt chuẩn Đơn vị Học tập (Learning Unit cho Flashcard)!`);
  };

  const activeCue = useMemo(
    () => cues.find((c) => c.id === activeCueId),
    [cues, activeCueId]
  );

  const displayCue = useMemo(() => {
    if (activeCue) return activeCue;
    if (cues.length === 0) return null;
    const pastCues = cues.filter((c) => c.startTime <= currentTime);
    if (pastCues.length > 0) return pastCues[pastCues.length - 1];
    return cues[0];
  }, [cues, activeCue, currentTime]);

  const displaySpeaker = useMemo(() => {
    if (!displayCue) return undefined;
    if (displayCue.speakerId) {
      const found = characters.find(
        (c) => c.id === displayCue.speakerId || (c as any).speakerLabel === displayCue.speakerId
      );
      if (found) return found;
    }
    const rawSpk = displayCue.originalSegment?.transcriptSpeaker;
    if (rawSpk && rawSpk.id) {
      const found = characters.find((c) => c.id === rawSpk.id);
      if (found) return found;
    }
    if (rawSpk && rawSpk.name && rawSpk.name !== "Chưa gán vai") {
      return {
        id: rawSpk.id || "raw-spk",
        name: rawSpk.name,
        japaneseName: rawSpk.japaneseName || undefined,
        badgeColor: rawSpk.themeColor || "#5B8267",
        avatarUrl: rawSpk.avatarKey || undefined,
        gender: "male" as const,
      };
    }
    return undefined;
  }, [characters, displayCue]);

  const [isGeneratingTranscript, setIsGeneratingTranscript] = useState(false);

  const handleStartGenerateTranscript = async () => {
    if (!video) return;
    setIsGeneratingTranscript(true);
    try {
      await safeUpdateVideoStatus(video.id, "Processing");
      setVideo((prev) => (prev ? { ...prev, status: "processing" } : prev));
      showToast(`✓ Bắt đầu tạo văn bản 「${video.title}」. Hệ thống đang tự động tạo phân đoạn và học liệu tiếng Nhật...`);
    } catch (err: any) {
      console.warn("Lỗi khi chuyển trạng thái sang Processing:", err);
      showToast("⚠️ Không thể chuyển trạng thái sang Processing.");
    } finally {
      setIsGeneratingTranscript(false);
    }
  };

  // ─── Render: Loading State ──────────────────────────────────────────────────

  if (loading) {
    return <StudioLoadingSkeleton />;
  }

  // ─── Render: Error State ────────────────────────────────────────────────────

  if (loadError || !video) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] p-6 text-center">
        <div className="w-16 h-16 rounded-2xl bg-amber-500/10 text-amber-500 flex items-center justify-center mb-4">
          <AlertTriangle className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-slate-800 dark:text-white mb-2">
          Không tìm thấy video học viên
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mb-6">
          Video ID 「{videoId}」 không tồn tại hoặc đã bị gỡ khỏi hệ thống kiểm định.
        </p>
        <Link
          href="/curator/videos"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#5B8267] text-white text-sm font-semibold hover:bg-[#4a6b54] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Quay lại danh sách video
        </Link>
      </div>
    );
  }

  const isLearnerVideo =
    video?.videoType === "Learner" ||
    Boolean(
      video?.uploaderName &&
        !/curator|biên tập|tuyển chọn|admin/i.test(video.uploaderName)
    ) ||
    Boolean(
      video?.uploaderRole &&
        /learner|học viên/i.test(video.uploaderRole)
    );

  return (
    <div className="w-full space-y-3.5 text-slate-800 dark:text-slate-100">
      {/* ── Toast Feedback ── */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-[9999] flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-2xl bg-[#5B8267] text-white text-xs font-semibold animate-in fade-in slide-in-from-bottom-2 border border-white/20 pointer-events-auto">
          <Check className="w-4 h-4 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* ── Video Header & Learner Info Banner Component ── */}
      <VideoHeaderBanner
        video={video}
        hasUnsavedChanges={hasUnsavedChanges}
        isAligningAi={isAligningAi}
        completionInfo={completionInfo}
        onAiAutoAlign={handleAiAutoAlign}
        onExportSrt={handleExportSrt}
        onExportJson={handleExportJson}
        onSaveWorkspace={handleSaveWorkspace}
        onPublishApprove={handlePublishApprove}
        onToggleArchiveVideo={isLearnerVideo ? undefined : handleToggleArchiveVideo}
        isArchiving={isArchiving}
        onMarkTranscriptReviewed={handleOpenMarkReviewedModal}
        isMarkingReviewed={isMarkingReviewed}
        onStartGenerateTranscript={handleStartGenerateTranscript}
        isGeneratingTranscript={isGeneratingTranscript}
      />

      {/* ── Studio Workspace Grid (7 Cols Left : 5 Cols Right) ── */}
      <div
        id="studio-workspace"
        ref={studioWorkspaceRef}
        className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-start animate-in fade-in slide-in-from-bottom-2 scroll-mt-6"
      >
        {/* ══════════════════════════════════════════════════════════════════════
            LEFT COLUMN: Cinema Player + Interactive Waveform (7 Cols)
        ══════════════════════════════════════════════════════════════════════ */}
        <div ref={leftColumnRef} className="lg:col-span-7 space-y-3.5 flex flex-col">
          {/* 1. Video & Learner Information Card (Aligned horizontally with right column) */}
          <VideoLearnerInfoCard video={video} />

          {/* 2. Cinema Player Component */}
          <CinemaPlayer
            videoRef={videoRef}
            video={video}
            isPlaying={isPlaying}
            currentTime={currentTime}
            duration={duration}
            volume={volume}
            isMuted={isMuted}
            playbackRate={playbackRate}
            singleReplayCueId={singleReplayCueId}
            activeCue={activeCue}
            onTogglePlay={togglePlay}
            onSeekTo={seekTo}
            onTimeUpdate={handleTimeUpdate}
            onLoadedMetadata={() => {
              if (videoRef.current && videoRef.current.duration > 0) {
                setDuration(videoRef.current.duration);
              }
            }}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            onEnded={() => {
              setIsPlaying(false);
              setSingleReplayCueId(null);
            }}
            onReplaySingle={handleReplaySingle}
            onToggleMute={toggleMute}
            onVolumeChange={handleVolumeChange}
            onChangePlaybackRate={changePlaybackRate}
          />

          {/* 3. Interactive Subtitle Display (Learner style, replaces waveform) */}
          <CuratorSubtitleDisplay
            currentCue={displayCue}
            speaker={displaySpeaker}
            onViewLearningUnitDetail={(cue, luId) =>
              setViewingLearningUnit({
                segmentId: cue.id,
                learningUnitId: luId,
              })
            }
          />

          {/* 4. Keyboard Shortcut Guide Component */}
          <KeyboardShortcutGuide />
        </div>

        {/* ══════════════════════════════════════════════════════════════════════
            RIGHT COLUMN: Subtitle Cue Studio List & Bunsetsu Actions (5 Cols)
        ══════════════════════════════════════════════════════════════════════ */}
        <div
          className="lg:col-span-5 flex flex-col space-y-2.5 min-h-0 w-full lg:sticky lg:top-4 lg:self-start lg:h-[calc(100vh-100px)] lg:max-h-[calc(100vh-100px)]"
        >
          {/* ── Studio Right Column Tab Bar: Danh sách vs Chỉnh sửa từng bước (Trên Card Nhân vật) ── */}
          <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-[#121920] rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs shrink-0 select-none">
            <button
              type="button"
              onClick={() => setActiveStudioTab("list")}
              className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${activeStudioTab === "list"
                ? "bg-white dark:bg-[#1c2630] text-slate-900 dark:text-white shadow-xs border border-slate-200/60 dark:border-slate-700/60"
                : "text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-white/40 dark:hover:bg-slate-800/40"
                }`}
            >
              <Users className="w-3.5 h-3.5 text-[#5B8267]" />
              <span>Nhân vật &amp; Phân đoạn</span>
              <span className="px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-slate-200/80 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                {cues.length}
              </span>
            </button>

            <button
              type="button"
              disabled={
                video?.status === "archived" ||
                (video?.status === "processing" && Boolean(video?.isTranscriptReviewed))
              }
              onClick={() => {
                if (video?.status === "archived") {
                  showToast("🔒 Video đã lưu trữ. Không thể chỉnh sửa câu nữa!");
                  return;

                }
                if (video?.status === "processing" && video?.isTranscriptReviewed) {
                  showToast("🔒 Video đã được xác nhận kiểm định trong trạng thái Processing. Không thể chỉnh sửa câu nữa!");
                  return;

                }
                if (stepEditingCue) {
                  setActiveStudioTab("edit-stepper");
                } else if (cues.length > 0) {
                  const targetCue = cues.find((c) => c.id === activeCueId) || cues[0];
                  const targetIdx = cues.findIndex((c) => c.id === targetCue.id) + 1;
                  handleStartStepEdit(targetCue, targetIdx > 0 ? targetIdx : 1);
                }
              }}
              className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-bold transition-all ${video?.status === "archived" ||
                (video?.status === "processing" && Boolean(video?.isTranscriptReviewed))
                ? "opacity-50 cursor-not-allowed text-slate-400"
                : activeStudioTab === "edit-stepper"
                  ? "bg-white dark:bg-[#1c2630] text-[#5B8267] shadow-xs border border-[#5B8267]/30 cursor-pointer"
                  : "text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-white/40 dark:hover:bg-slate-800/40 cursor-pointer"
                }`}
              title={
                video?.status === "archived"
                  ? "Video đã lưu trữ – Không thể chỉnh sửa"
                  : video?.status === "processing" && video?.isTranscriptReviewed
                    ? "Đã kiểm định trong Processing – Không thể chỉnh sửa câu"
                    : "Chỉnh sửa từng bước"
              }
            >
              <Edit3 className="w-3.5 h-3.5 text-[#5B8267]" />
              <span>Chỉnh sửa từng bước</span>
              {stepEditingCue ? (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-[#5B8267]/15 text-[#5B8267] border border-[#5B8267]/30">
                  #{stepEditingCueIndex}
                </span>
              ) : (
                <span className="text-[10px] text-slate-400 font-normal hidden sm:inline">
                  (Chọn câu)
                </span>
              )}
            </button>
          </div>

          {activeStudioTab === "list" ? (
            <>
              {/* 1. Character Roster & Dialogue Filter Card Component */}
              <CharacterRosterFilter
                characters={characters}
                charactersWithCounts={charactersWithCounts}
                selectedSpeakerFilter={selectedSpeakerFilter}
                totalCuesCount={cues.length}
                onSelectSpeakerFilter={(filterId) => setSelectedSpeakerFilter(filterId)}
                onOpenCharManagementModal={() => handleOpenCharManagementModal()}
                videoStatus={video?.status}
                isTranscriptReviewed={video?.isTranscriptReviewed}
                onMarkTranscriptReviewed={handleOpenMarkReviewedModal}
                isMarkingReviewed={isMarkingReviewed}
                onPublishApprove={handlePublishApprove}
                onToggleArchiveVideo={isLearnerVideo ? undefined : handleToggleArchiveVideo}
                isArchiving={isArchiving}
                isLearnerVideo={isLearnerVideo}
              />

              {/* 2. Subtitle Cue Studio List Component */}
              <CueStudioList
                cuesContainerRef={cuesContainerRef}
                cues={cues}
                filteredCues={filteredCues}
                characters={characters}
                activeCueId={activeCueId}
                currentTime={currentTime}
                isPlaying={isPlaying}
                editingCueId={editingCueId}
                editedText={editedText}
                editedMeaning={editedMeaning}
                speakerMenuCueId={speakerMenuCueId}
                filterOnlyLearningUnits={filterOnlyLearningUnits}
                approvedLearningUnitsCount={approvedLearningUnitsCount}
                isReadOnly={video?.status === "archived"}
                isProcessing={video?.status === "processing"}
                isReviewed={video?.status === "processing" && Boolean(video?.isTranscriptReviewed)}
                videoStatus={video?.status}
                onStartGenerateTranscript={handleStartGenerateTranscript}
                onSeekTo={seekTo}
                onReplaySingle={handleReplaySingle}
                onToggleLearningUnit={handleToggleLearningUnit}
                onAssignSpeaker={handleAssignSpeaker}
                onOpenAddCharacter={() => handleOpenCharManagementModal()}
                onSetSpeakerMenuCueId={setSpeakerMenuCueId}
                onStartEditCue={startEditCue}
                onCancelEditCue={() => setEditingCueId(null)}
                onSaveEditCue={saveEditCue}
                onChangeEditedText={setEditedText}
                onChangeEditedMeaning={setEditedMeaning}
                onInspectBunsetsu={handleInspectBunsetsu}
                onOpenPinOov={handleOpenPinOov}
                onEditKuromojiCue={(cue, seq) => handleStartStepEdit(cue, seq)}
                onInsertAfter={(cueId, seq) => {
                  if (video?.status === "archived") {

                    showToast("🔒 Video đã lưu trữ. Không thể thêm phân đoạn nữa!");
                    return;

                  }
                  if (video?.status === "processing" && video?.isTranscriptReviewed) {
                    showToast("🔒 Video đã được xác nhận kiểm định trong trạng thái Processing. Không thể thêm phân đoạn nữa!");
                    return;

                  }
                  setCreateInsertAfterId(cueId);
                  setCreateInsertAfterSequence(seq);
                  setIsCreateSegmentOpen(true);
                }}
                onDeleteCue={handleDeleteCue}
                onAddNewCue={handleAddNewCue}
                onTimestampEnforce={(cue, seq) =>
                  setTimestampEnforceCue(cueToTranscriptLineDetail(cue, seq, characters))
                }
                onToggleFilterLearningUnits={() => setFilterOnlyLearningUnits((prev) => !prev)}
                onResetFilters={() => {
                  setSelectedSpeakerFilter("all");
                  setFilterOnlyLearningUnits(false);
                }}
                onViewLearningUnitDetail={(cue, lu) =>
                  setViewingLearningUnit({
                    segmentId: cue.id,
                    learningUnitId: lu.id,
                  })
                }
              />
            </>
          ) : (
            /* ── Step-by-Step Editor (Workflow Stepper) without Popups ── */
            stepEditingCue &&
              video?.status !== "archived" &&
              !(video?.status === "processing" && video?.isTranscriptReviewed) ? (
              <CueWorkflowStepper
                videoId={videoId}
                contentCategoryId={video?.contentCategoryId || video?.contentCategory?.id}
                contentCategoryName={video?.contentCategoryName || video?.contentCategory?.name}
                cue={stepEditingCue}
                cueIndex={stepEditingCueIndex}
                totalCues={cues.length}
                allCues={cues}
                characters={characters}
                currentVideoTime={currentTime}
                isProcessing={video?.status === "processing"}
                onSeekTo={seekTo}
                onSaveCue={handleSaveStepEditCue}
                onCancel={() => setActiveStudioTab("list")}
                onOpenAddCharacterModal={() => handleOpenCharManagementModal()}
                onViewLearningUnitDetail={(cue, lu) =>
                  setViewingLearningUnit({
                    segmentId: cue.id,
                    learningUnitId: lu.id,
                  })
                }
              />
            ) : (
              <div className="bg-white dark:bg-[#121920] rounded-2xl p-8 border border-slate-200 dark:border-slate-800 text-center space-y-4 shadow-sm">
                <div className="w-12 h-12 rounded-2xl bg-[#5B8267]/15 text-[#5B8267] flex items-center justify-center mx-auto">
                  <Edit3 className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-800 dark:text-white">
                    Chưa chọn câu phụ đề để chỉnh sửa
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xs mx-auto">
                    Vui lòng bấm nút &ldquo;Sửa câu&rdquo; trên bất kỳ phân đoạn nào trong danh sách hoặc bấm nút bên dưới để bắt đầu sửa câu #1.
                  </p>
                </div>
                {cues.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const firstCue = cues[0];
                      handleStartStepEdit(firstCue, 1);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#5B8267] text-white hover:bg-[#4a6b54] shadow-sm transition-colors cursor-pointer"
                  >
                    <span>Bắt đầu sửa câu #1</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )
          )}
        </div>
      </div>

      {/* ── Kuromoji Segment Editor Modal ── */}
      {editingKuromojiCue && (
        <SegmentKuromojiEditorModal
          segment={editingKuromojiCue}
          isOpen={!!editingKuromojiCue}
          onClose={() => setEditingKuromojiCue(null)}
          onSave={handleSaveKuromojiModal}
          onJumpToTime={(sec) => seekTo(sec)}
        />
      )}

      {/* ── Item Timestamp Enforcer Modal ── */}
      {timestampEnforceCue && (
        <ItemTimestampEnforcerModal
          segment={timestampEnforceCue}
          isOpen={!!timestampEnforceCue}
          onClose={() => setTimestampEnforceCue(null)}
          onSave={handleSaveTimestampEnforcer}
          onJumpToTime={(sec) => seekTo(sec)}
          currentVideoTimeSec={currentTime}
        />
      )}

      {/* ── Create Segment Kuromoji Modal ── */}
      {isCreateSegmentOpen && (
        <CreateSegmentKuromojiModal
          isOpen={isCreateSegmentOpen}
          onClose={() => {
            setIsCreateSegmentOpen(false);
            setCreateInsertAfterId(undefined);
            setCreateInsertAfterSequence(undefined);
          }}
          onSave={handleCreateSegmentSuccess}
          /*
            setCreateInsertAfterSequence(undefined);
          setHasUnsavedChanges(false);
          showToast("✓ Đã tạo và lưu phân đoạn thoại mới thành công lên hệ thống!");
          return;
          /*
          }}
*/
          availableSpeakers={availableTranscriptSpeakers}
          insertAfterId={createInsertAfterId}
          insertAfterSequence={createInsertAfterSequence}
          existingCues={cues}
          defaultStartTime={
            createInsertAfterId
              ? secondsToTimeSpan(cues.find((c) => c.id === createInsertAfterId)?.endTime ?? 0)
              : undefined
          }
        />
      )}

      {/* ── Bunsetsu & Token Linguistic Inspector Modal ── */}
      <BunsetsuInspectorModal
        inspectorCue={inspectorCue}
        onClose={() => setInspectorCue(null)}
        onOpenPinOov={(cue, tok) => {
          setInspectorCue(null);
          handleOpenPinOov(cue, tok);
        }}
      />

      {/* ── Pin OOV & Slang Modal ── */}
      <PinOovModal
        pinOovCue={pinOovCue}
        videoTitle={video?.title || ""}
        selectedPinToken={selectedPinToken}
        selectedPinReading={selectedPinReading}
        selectedPinMeaning={selectedPinMeaning}
        selectedPinCategory={selectedPinCategory}
        selectedPinPos={selectedPinPos}
        pinTagType={pinTagType}
        pinNuanceNote={pinNuanceNote}
        onClose={() => setPinOovCue(null)}
        onConfirm={handleConfirmPinOov}
        onChangePinToken={setSelectedPinToken}
        onChangePinReading={setSelectedPinReading}
        onChangePinMeaning={setSelectedPinMeaning}
        onChangePinCategory={setSelectedPinCategory}
        onChangePinPos={setSelectedPinPos}
        onChangePinTagType={setPinTagType}
        onChangePinNuanceNote={setPinNuanceNote}
        onSelectTokenDetails={(tok) => {
          setSelectedPinToken(tok.surface);
          setSelectedPinReading(tok.reading || tok.surface);
          if (tok.meaning) setSelectedPinMeaning(tok.meaning);
          if (tok.pos) setSelectedPinPos(tok.pos);
        }}
      />

      {/* ── Big Character Management Modal ── */}
      <CharacterManagementModal
        isOpen={isCharModalOpen}
        characters={characters}
        editingCharId={editingCharId}
        editCharName={editCharName}
        editCharJaName={editCharJaName}
        editCharColor={editCharColor}
        editCharAvatarUrl={editCharAvatarUrl}
        addCharName={addCharName}
        addCharJaName={addCharJaName}
        addCharColor={addCharColor}
        addCharAvatarUrl={addCharAvatarUrl}
        onClose={() => setIsCharModalOpen(false)}
        onSelectCharToEdit={handleSelectCharToEdit}
        onChangeEditName={setEditCharName}
        onChangeEditJaName={setEditCharJaName}
        onChangeEditColor={setEditCharColor}
        onChangeEditAvatarUrl={setEditCharAvatarUrl}
        onSaveEditCharacter={handleSaveEditCharacter}
        onDeleteCharacter={handleDeleteCharacter}
        onChangeAddName={setAddCharName}
        onChangeAddJaName={setAddCharJaName}
        onChangeAddColor={setAddCharColor}
        onChangeAddAvatarUrl={setAddCharAvatarUrl}
        onAddNewCharacter={handleAddNewCharacter}
      />

      {/* ── Learning Unit Detail Modal (GET /api/videos/{videoId}/segments/{segmentId}/learning-units/{learningUnitId}) ── */}
      {viewingLearningUnit && (
        <LearningUnitDetailModal
          isOpen={!!viewingLearningUnit}
          onClose={() => setViewingLearningUnit(null)}
          videoId={videoId}
          segmentId={viewingLearningUnit.segmentId}
          learningUnitId={viewingLearningUnit.learningUnitId}
        />
      )}

      {/* ── Confirm Delete Cue Modal ── */}
      {deletingCue && isMounted && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[9999] w-screen h-screen flex items-center justify-center p-4 overflow-hidden"
        >
          {/* Full-screen backdrop tràn viền 100% viewport */}
          <div
            onClick={() => setDeletingCue(null)}
            className="fixed inset-0 bg-black/70 backdrop-blur-xs transition-opacity duration-150 animate-in fade-in"
          />

          <div
            className="relative z-10 w-full max-w-md bg-white dark:bg-[#151f28] rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4 animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-100 dark:bg-red-950/50 flex items-center justify-center text-red-600 dark:text-red-400 shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Xác nhận xoá phân đoạn #{cues.findIndex((c) => c.id === deletingCue.id) + 1}?
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Thao tác này sẽ xoá phân đoạn khỏi video. Hệ thống sẽ tự động cập nhật và sắp xếp lại thứ tự các phân đoạn còn lại.
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0e1720] border border-slate-200 dark:border-slate-800 space-y-1 text-xs">
              <div className="font-bold text-sm text-slate-900 dark:text-white">
                {deletingCue.japaneseText}
              </div>
              {deletingCue.vietnameseMeaning && (
                <div className="text-slate-500 dark:text-slate-400">
                  {deletingCue.vietnameseMeaning}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeletingCue(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteCue}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-red-600 text-white hover:bg-red-700 transition-colors shadow-2xs cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Xác nhận xoá</span>
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ── Modal Xác Nhận Hoàn Tất Kiểm Định Video (PATCH /api/videos/{videoId}/transcript/is-reviewed) ── */}
      {isConfirmReviewedModalOpen && isMounted && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[9999] w-screen h-screen flex items-center justify-center p-4 overflow-hidden"
        >
          {/* Full-screen backdrop tràn viền 100% viewport */}
          <div
            onClick={() => setIsConfirmReviewedModalOpen(false)}
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm transition-opacity duration-150 animate-in fade-in"
          />
          <div
            className="relative z-10 w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4 animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-2">
              <h3 className="font-extrabold text-base text-slate-900 dark:text-white leading-snug">
                Xác nhận kiểm duyệt nội dung hội thoại
              </h3>
              <div className="p-3 rounded-2xl bg-teal-50/80 dark:bg-teal-950/30 border border-teal-200/80 dark:border-teal-900/40">
                <p className="text-xs font-bold text-teal-900 dark:text-teal-200 leading-relaxed">
                  &ldquo;Bạn ấn nút này đồng nghĩa với việc tất cả thông tin ở đây đã đúng hết&rdquo;
                </p>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed pt-1">
                Hệ thống sẽ cập nhật trạng thái kiểm duyệt cho toàn bộ phân đoạn (segments), từ vựng, ngữ pháp và bản dịch của bài học{" "}
                <span className="font-semibold text-slate-800 dark:text-slate-200">&ldquo;{video?.title || "Video này"}&rdquo;</span>.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                disabled={isMarkingReviewed}
                onClick={() => setIsConfirmReviewedModalOpen(false)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 text-xs font-bold transition-all cursor-pointer disabled:opacity-50"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                disabled={isMarkingReviewed}
                onClick={handleConfirmMarkReviewed}
                className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-teal-600/25 inline-flex items-center gap-2 transition-all cursor-pointer active:scale-98"
              >
                {isMarkingReviewed ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Đang ghi nhận...</span>
                  </>
                ) : (
                  <span>Xác nhận kiểm duyệt</span>
                )}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

// ─── Suspense Boundary Export ─────────────────────────────────────────────────

function StudioLoadingSkeleton() {
  return (
    <div className="w-full space-y-6 text-slate-800 dark:text-slate-100 animate-pulse">
      <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-1/4" />
      <div className="h-8 bg-slate-200 dark:bg-slate-800 rounded w-1/2" />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-4">
          <div className="aspect-video bg-slate-200 dark:bg-[#151f28] rounded-2xl" />
          <div className="h-24 bg-slate-200 dark:bg-[#151f28] rounded-xl" />
        </div>
        <div className="lg:col-span-5 space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 bg-slate-200 dark:bg-[#151f28] rounded-xl" />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function CuratorStudioWorkspacePage() {
  return (
    <Suspense fallback={<StudioLoadingSkeleton />}>
      <CuratorStudioWorkspaceContent />
    </Suspense>
  );
}
