"use client";

import React, { useEffect, useRef, useState, useMemo, useCallback, Suspense } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { Check, AlertTriangle, ArrowLeft, Users, Edit3, ArrowRight, Trash2, Loader2, Lock } from "lucide-react";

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
  CinemaPlayerController,
  CuratorSubtitleDisplay,
  KeyboardShortcutGuide,
  CharacterRosterFilter,
  CueStudioList,
  CueWorkflowStepper,
  BunsetsuInspectorModal,
  PinOovModal,
  CharacterManagementModal,
  TranscriptSpeakerModal,
  LearningUnitDetailModal,
  SplitSegmentModal,
  SplitSegmentData,
  DEFAULT_MEDIA_METADATA,
  DEFAULT_POLICY_INFO,
  buildStudioCuesFromTranscript,
  buildStudioCharactersFromTranscript,
  formatSecondsToTimestamp,
  timeSpanToSeconds,
  katakanaToHiragana,
  generateFuriganaHtml,
  cueToTranscriptLineDetail,
  hasLowConfidenceToken,
  LOW_CONFIDENCE_THRESHOLD,
  MIN_CONFIDENCE_THRESHOLD,
  MAX_CONFIDENCE_THRESHOLD,
} from "@/components/curator/video";
import type { StepperStepId } from "@/components/curator/video/cue-workflow-stepper";
import { OovCandidate } from "@/types/curator";
import { videoApi, speakerApi, contentCategoryApi, seriesApi, transcriptSpeakerApi, learningUnitApi, knowledgeMeaningApi, userApi } from "@/api";
import { UserLookupDto } from "@/types/user";
import { LearnerVideoItem, VideoStatus, VideoStatusName } from "@/types/video-api";
import { TranscriptSpeakerDto } from "@/types/transcript-speaker";
import { SpeakerDto } from "@/types/speaker";
import { normalizeSegmentItem } from "@/services/curator-transcript-service";
import { extractYouTubeVideoId, getYouTubeThumbnailUrl } from "@/lib/youtube";
import { showTopToast } from "@/lib/toast-helper";
import { VideoDescriptionCard } from "@/components/video/video-description-card";

const UUID_REGEX = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

/** Chuẩn hóa danh sách item gửi PUT/POST, lọc bỏ item rỗng/khoảng trắng và bảo đảm mốc thời gian đơn điệu, EndTime >= StartTime */
function buildClampedTranscriptItemDtos(
  rawItems: TranscriptItem[] | undefined,
  segmentStartSec: number,
  segmentEndSec: number
): CreateTranscriptItemDto[] {
  const segStart = Math.max(0, segmentStartSec);
  const segEnd = Math.max(segStart, segmentEndSec);
  let prevEndSec = segStart;

  const validItems = (rawItems || []).filter((it) =>
    Boolean((it.surface || it.text || "").trim())
  );

  return validItems.map((it, idx, arr) => {
    const cleanText = (it.surface || it.text || "").trim();
    const rawStart = it.startTime ? timeSpanToSeconds(it.startTime) : prevEndSec;
    const rawEnd = it.endTime ? timeSpanToSeconds(it.endTime) : rawStart;
    const clampedStart = Math.max(segStart, Math.min(segEnd, Math.max(prevEndSec, rawStart)));
    const isLast = idx === arr.length - 1;
    const clampedEnd = isLast
      ? Math.max(clampedStart, segEnd)
      : Math.max(clampedStart, Math.min(segEnd, rawEnd));
    prevEndSec = clampedEnd;

    return {
      text: cleanText,
      type:
        it.type?.toLowerCase() === "punctuation" ||
        cleanText === "。" ||
        cleanText === "、" ||
        cleanText === "？" ||
        cleanText === "！"
          ? "Punctuation"
          : "Pronunciation",
      startTime: secondsToTimeSpan(clampedStart),
      endTime: secondsToTimeSpan(clampedEnd),
      confidence:
        typeof it.confidence === "number"
          ? Math.min(1.0, Math.max(0.0, it.confidence))
          : 1.0,
      sequence: idx + 1,
    };
  });
}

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

function resolveVideoMediaUrls(item: LearnerVideoItem): {
  src: string;
  thumbnailUrl: string;
} {
  const ytId = extractYouTubeVideoId(item.sourceUrl);
  const thumbnailAsset = item.mediaAssets?.find(
    (a) =>
      a.mediaType?.toLowerCase() === "thumbnail" ||
      a.contentType?.toLowerCase().startsWith("image/")
  );
  const rawThumbnail =
    thumbnailAsset?.storageKey || item.thumbnail || item.series?.thumbnailKey || "";
  let thumbnailUrl =
    (ytId ? getYouTubeThumbnailUrl(ytId) : "") ||
    "https://images.unsplash.com/photo-1578632767115-351597cf2477?w=800&auto=format&fit=crop&q=80";
  if (rawThumbnail.startsWith("http://") || rawThumbnail.startsWith("https://")) {
    thumbnailUrl = rawThumbnail;
  }

  const videoAsset = item.mediaAssets?.find(
    (a) =>
      a.mediaType?.toLowerCase() === "video" ||
      a.contentType?.toLowerCase().startsWith("video/")
  );
  const rawVideoKey = videoAsset?.storageKey || "";
  let resolvedVideoUrl = "";
  if (rawVideoKey.startsWith("http://") || rawVideoKey.startsWith("https://")) {
    resolvedVideoUrl = rawVideoKey;
  } else if (item.sourceUrl) {
    resolvedVideoUrl = item.sourceUrl;
  } else if (rawVideoKey) {
    const baseUrl =
      process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080";
    resolvedVideoUrl = `${baseUrl}/${rawVideoKey.replace(/^\/+/, "")}`;
  }
  return {
    src: resolvedVideoUrl || "/sample-video.mp4",
    thumbnailUrl,
  };
}

function mapLearnerVideoToStudioVideo(
  item: LearnerVideoItem,
  customCues?: SubtitleCue[],
  customCharacters?: CharacterSpeaker[],
  allCategories?: { id: string; name: string }[],
  allSeries?: { id: string; name: string }[]
): StudioVideo {
  const { src: finalVideoUrl, thumbnailUrl: thumbnail } =
    resolveVideoMediaUrls(item);

  // Parse duration
  const durStr = item.duration || "01:37";
  const durParts = durStr.split(":").map((p) => parseInt(p, 10) || 0);
  let durSecs = 97;
  if (durParts.length === 3) {
    durSecs = durParts[0] * 3600 + durParts[1] * 60 + durParts[2];
  } else if (durParts.length === 2) {
    durSecs = durParts[0] * 60 + durParts[1];
  }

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
  const statusLower = (item.status || "").toLowerCase().trim();
  let mappedStatus: StudioVideo["status"] = "pending";
  if (statusLower === "importing") {
    mappedStatus = "importing";
  } else if (statusLower === "moderating") {
    mappedStatus = "moderating";
  } else if (["approved", "completed", "published", "ready", "6"].includes(statusLower)) {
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
  const segmentIdParam = searchParams ? searchParams.get("segmentId") : null;
  const stepParam = searchParams ? searchParams.get("step") : null;
  const tabParam = searchParams ? searchParams.get("tab") : null;
  const rawReturnTo = searchParams ? searchParams.get("returnTo") : null;
  const safeReturnTo =
    rawReturnTo && rawReturnTo.startsWith("/curator/") && !rawReturnTo.startsWith("//")
      ? rawReturnTo
      : null;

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

  // Studio alignment & review states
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
  const [stepEditingInitialStep, setStepEditingInitialStep] = useState<StepperStepId>("timestamp");

  // Kuromoji & Transcript Modals State
  const [editingKuromojiCue, setEditingKuromojiCue] = useState<TranscriptLineDetail | null>(null);
  const [timestampEnforceCue, setTimestampEnforceCue] = useState<TranscriptLineDetail | null>(null);
  const [isCreateSegmentOpen, setIsCreateSegmentOpen] = useState(false);
  const [createInsertAfterId, setCreateInsertAfterId] = useState<string | undefined>(undefined);
  const [createInsertAfterSequence, setCreateInsertAfterSequence] = useState<number | undefined>(undefined);
  const [deletingCue, setDeletingCue] = useState<SubtitleCue | null>(null);
  const [splittingCue, setSplittingCue] = useState<{ cue: SubtitleCue; sequence: number } | null>(null);

  // Character & Transcript Speakers State
  const [characters, setCharacters] = useState<CharacterSpeaker[]>([]);
  const [isCharModalOpen, setIsCharModalOpen] = useState(false);
  const [transcriptSpeakers, setTranscriptSpeakers] = useState<TranscriptSpeakerDto[]>([]);
  const [systemSpeakers, setSystemSpeakers] = useState<SpeakerDto[]>([]);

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

  // Learning Unit (Flashcard) & Low Confidence Filter
  const [filterOnlyLearningUnits, setFilterOnlyLearningUnits] = useState<boolean>(false);
  const [filterOnlyLowConfidence, setFilterOnlyLowConfidence] = useState<boolean>(false);
  const [lowConfidenceThreshold, setLowConfidenceThreshold] = useState<number>(
    LOW_CONFIDENCE_THRESHOLD
  );

  // Refs
  const videoRef = useRef<HTMLVideoElement>(null);
  const playerControllerRef = useRef<CinemaPlayerController | null>(null);

  const showToast = useCallback((msg: string) => {
    showTopToast(msg);
  }, []);

  const charactersWithCounts = useMemo(() => {
    return characters.map((char) => {
      const charLabel = (char as any).label;
      const charSpkId = (char as any).speakerId;
      const linesCount = cues.filter((c) => {
        if (c.speakerId === char.id) return true;
        if (charLabel && c.speakerId === charLabel) return true;
        if (charSpkId && c.speakerId === charSpkId) return true;
        const spkLabel = c.originalSegment?.transcriptSpeaker?.speakerLabel;
        if (spkLabel && (spkLabel === char.id || (charLabel && spkLabel === charLabel))) return true;
        const tsId = c.originalSegment?.transcriptSpeaker?.id;
        if (tsId && (tsId === char.id || (charLabel && tsId === charLabel))) return true;
        const cueSpkId = (c.originalSegment as any)?.speakerId || (c.originalSegment?.transcriptSpeaker as any)?.speakerId;
        if (cueSpkId && (cueSpkId === char.id || (charSpkId && cueSpkId === charSpkId))) return true;
        return false;
      }).length;

      return {
        ...char,
        linesCount,
      };
    });
  }, [characters, cues]);

  // Chỉ hiển thị trong bộ lọc những nhân vật đã được phân vai thực tế trong transcript (>= 1 câu)
  const filterableCharactersWithCounts = useMemo(() => {
    if (cues.length === 0) return [];
    const seen = new Set<string>();
    return charactersWithCounts.filter((c) => {
      if (c.linesCount <= 0) return false;
      const normalizedName = (c.name || "").trim();
      if (
        !normalizedName ||
        normalizedName === "Chưa gán vai" ||
        normalizedName.toLowerCase().startsWith("spk_")
      ) {
        return false;
      }
      if (seen.has(c.id)) return false;
      seen.add(c.id);
      return true;
    });
  }, [charactersWithCounts, cues.length]);

  useEffect(() => {
    if (
      selectedSpeakerFilter !== "all" &&
      selectedSpeakerFilter !== "unassigned" &&
      !filterableCharactersWithCounts.some((c) => c.id === selectedSpeakerFilter)
    ) {
      setSelectedSpeakerFilter("all");
    }
  }, [selectedSpeakerFilter, filterableCharactersWithCounts]);

  // Đếm số câu cho từng key người nói/giọng nói (cho modal TranscriptSpeakerModal)
  const cueCountsBySpeakerKey = useMemo(() => {
    const counts: Record<string, number> = {};
    cues.forEach((c) => {
      if (c.speakerId) {
        counts[c.speakerId] = (counts[c.speakerId] || 0) + 1;
      }
      const label = c.originalSegment?.transcriptSpeaker?.speakerLabel;
      if (label && label !== c.speakerId) {
        counts[label] = (counts[label] || 0) + 1;
      }
      const tsSpkId = c.originalSegment?.transcriptSpeaker?.id;
      if (tsSpkId && tsSpkId !== c.speakerId && tsSpkId !== label) {
        counts[tsSpkId] = (counts[tsSpkId] || 0) + 1;
      }
      const spkId = (c.originalSegment as any)?.speakerId || (c.originalSegment?.transcriptSpeaker as any)?.speakerId;
      if (spkId && spkId !== c.speakerId && spkId !== label && spkId !== tsSpkId) {
        counts[spkId] = (counts[spkId] || 0) + 1;
      }
    });
    return counts;
  }, [cues]);

  const availableTranscriptSpeakers: TranscriptSpeaker[] = useMemo(() => {
    return characters.map((c) => ({
      speakerLabel: (c as any).label || c.name || "spk_0",
      id: c.id,
      name: c.name,
      japaneseName: c.japaneseName || null,
      themeColor: c.badgeColor,
      avatarKey: c.avatarUrl || null,
      description: (c as any).speakerId || null,
    }));
  }, [characters]);

  const approvedLearningUnitsCount = useMemo(() => {
    return cues.filter((c) => c.isLearningUnit).length;
  }, [cues]);

  const lowConfidenceCuesCount = useMemo(() => {
    return cues.filter((c) => hasLowConfidenceToken(c, lowConfidenceThreshold)).length;
  }, [cues, lowConfidenceThreshold]);

  // Đánh giá trạng thái hoàn thiện của từng bước trong video
  const completionInfo = useMemo(() => {
    return evaluateVideoStepCompletion(video, cues);
  }, [video, cues]);

  const filteredCues = useMemo(() => {
    let result = cues;
    if (selectedSpeakerFilter === "unassigned") {
      const charIds = new Set(characters.map((c) => c.id));
      result = result.filter((c) => {
        if (!c.speakerId) return true;
        const assignedChar = characters.find(
          (ch) =>
            ch.id === c.speakerId ||
            (ch as any).label === c.speakerId ||
            (ch as any).speakerId === c.speakerId
        );
        if (!assignedChar) return true;
        return (
          assignedChar.name === "Chưa gán vai" ||
          assignedChar.name.toLowerCase().startsWith("spk_")
        );
      });
    } else if (selectedSpeakerFilter !== "all") {
      const targetChar = characters.find((ch) => ch.id === selectedSpeakerFilter);
      const targetLabel = (targetChar as any)?.label;
      const targetSpkId = (targetChar as any)?.speakerId;

      result = result.filter((c) => {
        if (c.speakerId === selectedSpeakerFilter) return true;
        if (targetLabel && c.speakerId === targetLabel) return true;
        if (targetSpkId && c.speakerId === targetSpkId) return true;

        const spkLabel = c.originalSegment?.transcriptSpeaker?.speakerLabel;
        if (spkLabel && (spkLabel === selectedSpeakerFilter || (targetLabel && spkLabel === targetLabel))) return true;

        const tsId = c.originalSegment?.transcriptSpeaker?.id;
        if (tsId && (tsId === selectedSpeakerFilter || (targetLabel && tsId === targetLabel))) return true;

        const cueSpkId = (c.originalSegment as any)?.speakerId || (c.originalSegment?.transcriptSpeaker as any)?.speakerId;
        if (cueSpkId && (cueSpkId === selectedSpeakerFilter || (targetSpkId && cueSpkId === targetSpkId))) return true;

        return false;
      });
    }
    if (filterOnlyLearningUnits) {
      result = result.filter((c) => c.isLearningUnit);
    }
    if (filterOnlyLowConfidence) {
      result = result.filter((c) => hasLowConfidenceToken(c, lowConfidenceThreshold));
    }
    return result;
  }, [
    cues,
    selectedSpeakerFilter,
    filterOnlyLearningUnits,
    filterOnlyLowConfidence,
    lowConfidenceThreshold,
    characters,
  ]);



  // ─── Initialize & Poll Data ───────────────────────────────────────────────────
  const isMountedRef = useRef<boolean>(true);
  const activeVideoIdRef = useRef<string>(videoId);
  activeVideoIdRef.current = videoId;

  const isActivelyEditingRef = useRef<boolean>(false);
  isActivelyEditingRef.current = Boolean(
    editingCueId ||
      activeStudioTab === "edit-stepper" ||
      editingKuromojiCue ||
      timestampEnforceCue ||
      isCreateSegmentOpen ||
      deletingCue ||
      splittingCue ||
      isCharModalOpen ||
      isConfirmReviewedModalOpen ||
      hasUnsavedChanges
  );

  const fetchVideoData = useCallback(
    async (options?: { silent?: boolean }) => {
      const targetVideoId = videoId;
      const silent = Boolean(options?.silent);
      if (!silent) {
        setLoading(true);
        setLoadError(false);
      }

      try {
        // 1. Gọi đồng thời:
        // - GET /api/videos/{id}
        // - GET /api/videos/{id}/transcript/detail
        // - GET /api/videos/{id}/speakers
        // - GET /api/videos/{id}/transcript/speakers (Curator)
        // - GET /api/content-categories
        // - GET /api/series
        const [videoRes, transcriptRes, speakersRes, transcriptSpeakersRes, categoriesRes, seriesRes] = await Promise.allSettled([
          videoApi.getVideoById(targetVideoId),
          videoApi.getVideoTranscriptDetail(targetVideoId, { pageNumber: 1, pageSize: 100 }),
          speakerApi.getVideoSpeakers(targetVideoId),
          transcriptSpeakerApi.getTranscriptSpeakers(targetVideoId),
          contentCategoryApi.getAll(),
          seriesApi.getAll(),
        ]);

        if (!isMountedRef.current || activeVideoIdRef.current !== targetVideoId) return;

        let apiVideo: LearnerVideoItem | null = null;
        if (videoRes.status === "fulfilled" && videoRes.value?.id) {
          apiVideo = videoRes.value;
        }

        let realCues: SubtitleCue[] | undefined = undefined;
        let realCharacters: CharacterSpeaker[] | undefined = undefined;

        // 1. Lấy danh sách transcript speakers (GET /api/videos/{id}/transcript/speakers)
        const loadedTranscriptSpeakers: TranscriptSpeakerDto[] =
          transcriptSpeakersRes.status === "fulfilled" && Array.isArray(transcriptSpeakersRes.value)
            ? transcriptSpeakersRes.value
            : [];
        if (!silent || !isActivelyEditingRef.current) {
          setTranscriptSpeakers(loadedTranscriptSpeakers);
        }

        // 2. Lấy danh sách người nói đã gắn vào video (GET /api/videos/{id}/speakers)
        const videoSpeakersList =
          speakersRes.status === "fulfilled" && Array.isArray(speakersRes.value)
            ? speakersRes.value
            : [];

        // 3. Luôn tải danh sách toàn bộ người nói trong hệ thống (GET /api/speakers)
        // để curator luôn có đầy đủ danh sách nhân vật để gán vai cho các câu khác
        let systemSpeakersList: SpeakerDto[] = [];
        try {
          const pagedSpk = await speakerApi.getSpeakers({ pageSize: 100 });
          if (pagedSpk?.items && pagedSpk.items.length > 0) {
            systemSpeakersList = pagedSpk.items;
          }
        } catch (spkListErr) {
          console.warn("Không thể tải danh sách người nói từ /api/speakers:", spkListErr);
        }
        if (!silent || !isActivelyEditingRef.current) {
          setSystemSpeakers(systemSpeakersList);
        }

        // 4. Khởi tạo speakerMap hợp nhất và danh sách các nhân vật thuộc transcript video
        const speakerMap = new Map<string, CharacterSpeaker>();
        const transcriptCharacterList: CharacterSpeaker[] = [];

        // Ánh xạ từ loadedTranscriptSpeakers trước (mỗi transcriptSpeaker là 1 nhân vật trong video)
        loadedTranscriptSpeakers.forEach((ts) => {
          if (ts.speaker && ts.speaker.id) {
            const spk = ts.speaker;
            const mappedChar: CharacterSpeaker = {
              id: ts.id, // ID TranscriptSpeaker
              label: ts.label || undefined,
              speakerId: ts.speakerId || undefined,
              name: spk.name || ts.label || "Chưa gán vai",
              japaneseName: spk.japaneseName || undefined,
              badgeColor: spk.themeColor || "#5B8267",
              avatarUrl: spk.avatarUrl || undefined,
              gender: "male",
            };
            speakerMap.set(ts.id, mappedChar);
            if (ts.label) {
              speakerMap.set(ts.label, mappedChar);
              speakerMap.set(ts.label.toLowerCase(), mappedChar);
            }
            if (ts.speakerId) speakerMap.set(ts.speakerId, mappedChar);
            if (spk.id) speakerMap.set(spk.id, mappedChar);
            if (spk.name) {
              speakerMap.set(spk.name, mappedChar);
              speakerMap.set(spk.name.toLowerCase(), mappedChar);
            }
            transcriptCharacterList.push(mappedChar);
          } else {
            // Giọng nói chưa gán nhân vật
            const unassignedChar: CharacterSpeaker = {
              id: ts.id,
              label: ts.label || undefined,
              speakerId: undefined,
              name: ts.label || "Chưa gán vai",
              japaneseName: undefined,
              badgeColor: "#94a3b8",
              avatarUrl: undefined,
              gender: "male",
            };
            speakerMap.set(ts.id, unassignedChar);
            if (ts.label) {
              speakerMap.set(ts.label, unassignedChar);
              speakerMap.set(ts.label.toLowerCase(), unassignedChar);
            }
            transcriptCharacterList.push(unassignedChar);
          }
        });

        // Nạp thêm người nói của video vào speakerMap để tra cứu
        videoSpeakersList.forEach((spk) => {
          if (!speakerMap.has(spk.id)) {
            const c: CharacterSpeaker = {
              id: spk.id,
              name: spk.name || spk.code || "Chưa gán vai",
              japaneseName: spk.japaneseName || undefined,
              badgeColor: spk.themeColor || "#5B8267",
              avatarUrl: spk.avatarUrl || (spk as any).avatar || undefined,
              gender: "male",
            };
            speakerMap.set(spk.id, c);
            if (spk.name) speakerMap.set(spk.name, c);
          }
        });

        // Bổ sung người nói hệ thống (chỉ để tra cứu trong speakerMap, không làm loãng transcriptCharacterList của video)
        systemSpeakersList.forEach((spk) => {
          if (!speakerMap.has(spk.id)) {
            const c: CharacterSpeaker = {
              id: spk.id,
              name: spk.name || spk.code || "Chưa gán vai",
              japaneseName: spk.japaneseName || undefined,
              badgeColor: spk.themeColor || "#5B8267",
              avatarUrl: spk.avatarUrl || (spk as any).avatar || undefined,
              gender: "male",
            };
            speakerMap.set(spk.id, c);
            if (spk.name) speakerMap.set(spk.name, c);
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

            // Loại bỏ hoàn toàn các đơn vị học tập fallback / mock giả lập
            realCues = realCues.map((c) => {
              const cleanLus = (c.learningUnits || []).filter(
                (lu) =>
                  lu &&
                  !lu.id?.startsWith("fallback-lu-") &&
                  !lu.id?.startsWith("mock-lu-") &&
                  !lu.meaningVi?.startsWith("(Nghĩa của từ")
              );
              return {
                ...c,
                learningUnits: cleanLus,
                isLearningUnit: cleanLus.length > 0,
                originalSegment: c.originalSegment
                  ? {
                    ...c.originalSegment,
                    learningUnits: cleanLus,
                  }
                  : undefined,
              };
            });

            // Đồng bộ lại speaker cho realCues dựa trên speakerMap đã gán vai từ loadedTranscriptSpeakers
            realCues = realCues.map((c) => {
              const cueLabel = c.originalSegment?.transcriptSpeaker?.speakerLabel;
              const cueTsId = c.originalSegment?.transcriptSpeaker?.id;
              const cueSpkId =
                (c.originalSegment as any)?.speakerId ||
                (c.originalSegment?.transcriptSpeaker as any)?.speakerId;

              const matchedChar =
                (c.speakerId && speakerMap.get(c.speakerId)) ||
                (c.speakerId && speakerMap.get(c.speakerId.toLowerCase())) ||
                (cueTsId && speakerMap.get(cueTsId)) ||
                (cueLabel && speakerMap.get(cueLabel)) ||
                (cueLabel && speakerMap.get(cueLabel.toLowerCase())) ||
                (cueSpkId && speakerMap.get(cueSpkId));

              if (matchedChar) {
                const isAssigned =
                  matchedChar.name !== "Chưa gán vai" &&
                  !matchedChar.name.toLowerCase().startsWith("spk_");

                return {
                  ...c,
                  speakerId: matchedChar.id,
                  originalSegment: c.originalSegment
                    ? {
                      ...c.originalSegment,
                      transcriptSpeaker: {
                        speakerLabel: ((matchedChar as any).label || cueLabel || c.originalSegment.transcriptSpeaker?.speakerLabel || "spk_0") as string,
                        id: matchedChar.id,
                        name: isAssigned ? matchedChar.name : "Chưa gán vai",
                        japaneseName: matchedChar.japaneseName || null,
                        themeColor: matchedChar.badgeColor,
                        avatarKey: matchedChar.avatarUrl || null,
                        description: c.originalSegment.transcriptSpeaker?.description || null,
                      },
                    }
                    : undefined,
                };
              }
              return c;
            });

            // Chỉ bổ sung các nhân vật trích xuất từ transcript nếu transcriptCharacterList còn rỗng
            if (transcriptCharacterList.length === 0) {
              const transcriptChars = buildStudioCharactersFromTranscript(normalizedItems);
              transcriptChars.forEach((tc) => {
                if (!speakerMap.has(tc.id)) {
                  speakerMap.set(tc.id, tc);
                  transcriptCharacterList.push(tc);
                }
              });
            }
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

        // Chỉ giữ danh sách nhân vật/giọng nói thực tế thuộc transcript video (không trộn toàn bộ speaker hệ thống khi chưa có transcript)
        realCharacters = transcriptCharacterList;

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

          if (!isMountedRef.current || activeVideoIdRef.current !== targetVideoId) return;

          const canSyncCues = !silent || !isActivelyEditingRef.current;

          setVideo((prev) => {
            if (!silent || !prev) return studioVideo;
            return {
              ...studioVideo,
              // Giữ nguyên URL phát video nếu đã có để tránh reload/reset player khi polling ngầm
              src:
                prev.src && prev.src !== "/sample-video.mp4"
                  ? prev.src
                  : studioVideo.src,
              thumbnailUrl: prev.thumbnailUrl || studioVideo.thumbnailUrl,
              uploaderAvatar: prev.uploaderAvatar || studioVideo.uploaderAvatar,
              uploaderName: prev.uploaderName || studioVideo.uploaderName,
              proficiency: prev.proficiency || studioVideo.proficiency,
              cues: canSyncCues ? studioVideo.cues : prev.cues,
              characterSpeakers: canSyncCues
                ? studioVideo.characterSpeakers
                : prev.characterSpeakers,
            };
          });

          if (canSyncCues) {
            setCues(studioVideo.cues);
            setCharacters(studioVideo.characterSpeakers || []);
          }

          if (!silent) {
            setDuration(studioVideo.durationSeconds);
            setLoading(false);
          } else if (studioVideo.durationSeconds > 0) {
            setDuration((prevDur) => (prevDur > 0 ? prevDur : studioVideo.durationSeconds));
          }
          return;
        }

        // Không tìm thấy video trong hệ thống
        if (!silent) {
          setLoadError(true);
        }
      } catch (err) {
        console.warn(
          `[CuratorStudio] Lỗi khi nạp dữ liệu từ backend cho video ${targetVideoId}:`,
          err
        );
        if (!silent) {
          setLoadError(true);
        }
      }

      if (!isMountedRef.current || activeVideoIdRef.current !== targetVideoId) return;
      if (!silent) {
        setLoading(false);
      }
    },
    [videoId]
  );

  const fetchVideoDataRef = useRef(fetchVideoData);
  fetchVideoDataRef.current = fetchVideoData;

  useEffect(() => {
    isMountedRef.current = true;
    void fetchVideoData({ silent: false });
    return () => {
      isMountedRef.current = false;
    };
  }, [fetchVideoData]);

  // Bổ sung ảnh đại diện, tên hiển thị và trình độ JLPT người đăng từ GET /api/users/by-email
  const uploaderCacheRef = useRef<Map<string, UserLookupDto | null>>(new Map());
  useEffect(() => {
    const email = video?.uploaderEmail?.trim();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email === "learner@rakushu.edu.vn") {
      return;
    }

    const emailKey = email.toLowerCase();
    const applyUser = (user: UserLookupDto) => {
      setVideo((prev) => {
        if (!prev || prev.uploaderEmail?.trim().toLowerCase() !== emailKey) return prev;
        const nextAvatar = user.avatarUrl?.trim() || prev.uploaderAvatar;
        const nextName = user.fullName?.trim() || prev.uploaderName;
        const nextJlpt = (user.jlptLevel?.trim() || prev.proficiency) as StudioVideo["proficiency"];
        if (
          nextAvatar === prev.uploaderAvatar &&
          nextName === prev.uploaderName &&
          nextJlpt === prev.proficiency
        ) {
          return prev;
        }
        return {
          ...prev,
          uploaderAvatar: nextAvatar,
          uploaderName: nextName,
          proficiency: nextJlpt,
        };
      });
    };

    const cached = uploaderCacheRef.current.get(emailKey);
    if (cached !== undefined) {
      if (cached) applyUser(cached);
      return;
    }

    let active = true;
    userApi
      .getUserByEmail(email)
      .then((res) => {
        if (!active) return;
        const user = (((res as any)?.data || res) || null) as UserLookupDto | null;
        uploaderCacheRef.current.set(emailKey, user);
        if (user) applyUser(user);
      })
      .catch(() => {
        uploaderCacheRef.current.set(emailKey, null);
      });

    return () => {
      active = false;
    };
  }, [video?.uploaderEmail]);

  // Polling mỗi 5 giây để tự động cập nhật trạng thái xử lý & transcript mới nhất
  useEffect(() => {
    if (!videoId || loading) return;

    let inFlight = false;
    const pollTimer = setInterval(async () => {
      if (inFlight) return;
      if (typeof document !== "undefined" && document.visibilityState === "hidden") {
        return;
      }
      inFlight = true;
      try {
        await fetchVideoDataRef.current({ silent: true });
      } finally {
        inFlight = false;
      }
    }, 5000);

    return () => clearInterval(pollTimer);
  }, [videoId, loading]);

  // Handle timestamp query param
  const hasHandledDeepLink = useRef(false);

  useEffect(() => {
    if (
      !loading &&
      video &&
      (timestampParam || segmentIdParam) &&
      !hasHandledDeepLink.current
    ) {
      hasHandledDeepLink.current = true;
      setActiveTab("studio");

      const parsedSeconds = timestampParam ? parseFloat(timestampParam) : NaN;
      const matchedIdxById = segmentIdParam
        ? cues.findIndex(
            (c) =>
              c.id.toLowerCase() === segmentIdParam.toLowerCase() ||
              c.originalSegment?.id?.toLowerCase() === segmentIdParam.toLowerCase()
          )
        : -1;
      const matchedIdxByTime =
        matchedIdxById === -1 && !isNaN(parsedSeconds) && parsedSeconds >= 0
          ? cues.findIndex(
              (c) => parsedSeconds >= c.startTime && parsedSeconds <= c.endTime
            )
          : -1;
      const matchedIdxFallback =
        matchedIdxById === -1 &&
        matchedIdxByTime === -1 &&
        !isNaN(parsedSeconds) &&
        parsedSeconds >= 0
          ? cues.findIndex((c) => Math.abs(c.startTime - parsedSeconds) < 2.0)
          : -1;

      const resolvedIdx =
        matchedIdxById !== -1
          ? matchedIdxById
          : matchedIdxByTime !== -1
          ? matchedIdxByTime
          : matchedIdxFallback;
      const matchedCue = resolvedIdx !== -1 ? cues[resolvedIdx] : null;
      const targetTime =
        matchedCue?.startTime ??
        (!isNaN(parsedSeconds) && parsedSeconds >= 0 ? parsedSeconds : 0);

      seekTo(targetTime);

      if (matchedCue) {
        setActiveCueId(matchedCue.id);

        const canOpenSpeakerStep =
          stepParam === "speaker" &&
          video.status !== "archived" &&
          video.status !== "processing";

        if (canOpenSpeakerStep) {
          setStepEditingInitialStep("speaker");
          setStepEditingCue(matchedCue);
          setStepEditingCueIndex(resolvedIdx + 1);
          setActiveStudioTab("edit-stepper");
          setTimeout(() => {
            studioWorkspaceRef.current?.scrollIntoView({
              behavior: "smooth",
              block: "start",
            });
          }, 300);
          showToast(
            `🎯 Đã mở Bước 4 (Đổi nhân vật) cho câu #${resolvedIdx + 1} từ báo cáo học viên!`
          );
        } else {
          setTimeout(() => {
            const el = document.getElementById(`cue-${matchedCue.id}`);
            el?.scrollIntoView({ behavior: "smooth", block: "center" });
          }, 350);
          showToast(
            `⏱️ Đã chuyển tới mốc ${formatSecondsToTimestamp(targetTime)} từ báo cáo học viên!`
          );
        }
      } else if (!isNaN(parsedSeconds) && parsedSeconds >= 0) {
        showToast(
          `⏱️ Đã chuyển tới mốc ${formatSecondsToTimestamp(parsedSeconds)} từ báo cáo học viên!`
        );
      }
    }
  }, [loading, video, timestampParam, segmentIdParam, stepParam, cues, showToast]);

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
        if (playerControllerRef.current) {
          playerControllerRef.current.pause();
          setIsPlaying(false);
        } else if (videoRef.current) {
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
    if (v) {
      if (v.paused) {
        void v.play().catch(() => { });
        setIsPlaying(true);
      } else {
        v.pause();
        setIsPlaying(false);
      }
      return;
    }

    const controller = playerControllerRef.current;
    if (!controller) return;
    if (isPlaying) {
      controller.pause();
      setIsPlaying(false);
    } else {
      controller.play();
      setIsPlaying(true);
    }
  };

  const seekTo = (seconds: number) => {
    const clamped = Math.max(0, duration > 0 ? Math.min(seconds, duration) : seconds);
    const v = videoRef.current;
    if (v) {
      v.currentTime = clamped;
      setCurrentTime(clamped);
      return;
    }

    const controller = playerControllerRef.current;
    if (!controller) return;
    controller.seekTo(clamped);
    setCurrentTime(clamped);
  };

  const handleReplaySingle = (cue: SubtitleCue) => {
    const v = videoRef.current;
    if (v) {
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
      return;
    }

    const controller = playerControllerRef.current;
    if (!controller) return;
    seekTo(cue.startTime);
    setSingleReplayCueId(cue.id);
    setActiveCueId(cue.id);
    controller.play();
    setIsPlaying(true);
    showToast(`Phát lại câu thoại: [${formatSecondsToTimestamp(cue.startTime)} → ${formatSecondsToTimestamp(cue.endTime)}]`);
  };

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      setCurrentTime(videoRef.current.currentTime);
    }
  };

  const handleVolumeChange = (newVolume: number) => {
    setVolume(newVolume);
    if (playerControllerRef.current) {
      playerControllerRef.current.setVolume(newVolume);
    } else if (videoRef.current) {
      videoRef.current.volume = newVolume;
      videoRef.current.muted = newVolume === 0;
    }
    setIsMuted(newVolume === 0);
  };

  const toggleMute = () => {
    const nextMuted = !isMuted;
    if (playerControllerRef.current) {
      playerControllerRef.current.setMuted(nextMuted);
      setIsMuted(nextMuted);
    } else if (videoRef.current) {
      videoRef.current.muted = nextMuted;
      setIsMuted(nextMuted);
    }
  };

  const changePlaybackRate = (rate: number) => {
    setPlaybackRate(rate);
    if (playerControllerRef.current) {
      playerControllerRef.current.setPlaybackRate(rate);
    } else if (videoRef.current) {
      videoRef.current.playbackRate = rate;
    }
    showToast(`Tốc độ phát: ${rate}x`);
  };

  // Làm mới presigned URL của video khi để lâu hết hạn hoặc gián đoạn mạng
  const handleRefreshVideoSource = useCallback(async (): Promise<boolean> => {
    if (!videoId || videoId === "v1" || videoId === "vid-01") return false;
    try {
      const freshItem = await videoApi.getVideoById(videoId);
      if (!freshItem?.id) return false;
      const { src: nextSrc, thumbnailUrl: nextThumb } =
        resolveVideoMediaUrls(freshItem);
      if (!nextSrc || nextSrc === "/sample-video.mp4") return false;

      setVideo((prev) =>
        prev
          ? {
            ...prev,
            src: nextSrc,
            thumbnailUrl: nextThumb || prev.thumbnailUrl,
          }
          : prev
      );
      return true;
    } catch (err) {
      console.warn("Không thể làm mới presigned URL của video:", err);
      return false;
    }
  }, [videoId]);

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
          if (playerControllerRef.current) {
            playerControllerRef.current.pause();
            setIsPlaying(false);
          } else if (videoRef.current) {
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
    const isProcessingState = video?.status === "processing";
    const isVietnameseRequired =
      video?.status === "reviewing" || video?.status === "approved";
    if (isVietnameseRequired && !editedMeaning.trim()) {
      showTopToast("Vui lòng nhập bản dịch tiếng Việt (không được để trống)!", "error");
      return;
    }
    const cueIdx = cues.findIndex((c) => c.id === cueId);
    const cueNum = cueIdx !== -1 ? cueIdx + 1 : 1;
    setCues((prev) =>
      prev.map((c) =>
        c.id === cueId
          ? {
            ...c,
            japaneseText: editedText,
            vietnameseMeaning: isProcessingState ? c.vietnameseMeaning : editedMeaning,
            furiganaHtml: editedText,
          }
          : c
      )
    );
    setEditingCueId(null);
    setHasUnsavedChanges(true);
    showToast(`✓ Đã cập nhật phân đoạn #${cueNum}!`);
  };

  const handleStartStepEdit = async (
    cue: SubtitleCue,
    seq: number,
    initialStep?: StepperStepId
  ) => {
    if (video?.status === "archived") {
      showToast("🔒 Video đã lưu trữ. Không thể chỉnh sửa câu thoại!");
      return;
    }
    if (video?.status === "processing" && video?.isTranscriptReviewed) {
      showToast("🔒 Video đã được xác nhận kiểm định trong trạng thái Processing. Không thể chỉnh sửa câu thoại nữa!");
      return;
    }
    setStepEditingInitialStep(
      initialStep || (video?.status === "processing" ? "japanese" : "timestamp")
    );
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

  // Shared helper: persist segment updates (including speaker-only reassignments) via PUT /api/videos/{videoId}/transcript/segments/{segmentId}
  const persistSegmentViaPut = async ({
    segmentId,
    cueData,
    sequence,
    candidateSpeakerIds,
    allowSpeakerFallback = true,
  }: {
    segmentId: string;
    cueData: SubtitleCue;
    sequence: number;
    candidateSpeakerIds: (string | null | undefined)[];
    allowSpeakerFallback?: boolean;
  }): Promise<string | null> => {
    const itemsPayload = buildClampedTranscriptItemDtos(
      cueData.transcriptItems,
      cueData.startTime,
      cueData.endTime
    );

    // Khi video đang ở trạng thái Processing, chỉ cập nhật mốc thời gian và văn bản tiếng Nhật
    if (video?.status === "processing") {
      try {
        await videoApi.updateTranscriptSegment(videoId, segmentId, {
          text: cueData.japaneseText,
          startTime: secondsToTimeSpan(cueData.startTime),
          endTime: secondsToTimeSpan(cueData.endTime),
          items: itemsPayload.length > 0 ? itemsPayload : undefined,
          sequence,
        });
        return null;
      } catch (err: any) {
        return (
          err?.response?.data?.message ||
          err?.response?.data?.detail ||
          err?.response?.data?.title ||
          err?.message ||
          "Lỗi máy chủ"
        );
      }
    }

    const basePayload = {
      text: cueData.japaneseText,
      subtitle: cueData.vietnameseMeaning
        ? {
          text: cueData.vietnameseMeaning,
          languageCode: "VN",
        }
        : null,
      items: itemsPayload.length > 0 ? itemsPayload : undefined,
      startTime: secondsToTimeSpan(cueData.startTime),
      endTime: secondsToTimeSpan(cueData.endTime),
      sequence,
    };

    let putSuccess = false;
    let lastErr: any = null;

    for (let i = 0; i < candidateSpeakerIds.length; i++) {
      const candidateSpkId = candidateSpeakerIds[i];
      const hasMoreCandidates = i < candidateSpeakerIds.length - 1;
      try {
        await videoApi.updateTranscriptSegment(videoId, segmentId, {
          ...basePayload,
          speakerId: candidateSpkId === undefined ? undefined : candidateSpkId,
        });
        putSuccess = true;
        break;
      } catch (err: any) {
        lastErr = err;
        const statusCode = err?.response?.status;
        const errMsg =
          err?.response?.data?.message ||
          err?.response?.data?.title ||
          err?.message ||
          "";
        console.warn(
          `[persistSegmentViaPut] Thử speakerId ${candidateSpkId} thất bại (${errMsg}), thử ứng viên tiếp theo...`
        );
        const lowerMsg = errMsg.toLowerCase();
        const isSpeakerMismatch =
          (lowerMsg.includes("speaker") &&
            (lowerMsg.includes("not found") ||
              lowerMsg.includes("không tìm thấy") ||
              lowerMsg.includes("exist"))) ||
          (statusCode === 404 && hasMoreCandidates);
        if (isSpeakerMismatch && hasMoreCandidates) {
          continue;
        }
        break;
      }
    }

    // Nếu không bắt buộc giữ thao tác đổi speaker và tất cả speaker candidate đều báo không tìm thấy, thử lưu với speakerId: undefined để bảo toàn nội dung
    if (allowSpeakerFallback && !putSuccess && lastErr) {
      const errMsg =
        lastErr?.response?.data?.message ||
        lastErr?.response?.data?.title ||
        lastErr?.message ||
        "";
      if (
        errMsg.toLowerCase().includes("speaker") &&
        errMsg.toLowerCase().includes("not found")
      ) {
        try {
          console.warn(
            "[persistSegmentViaPut] Thử lưu segment với speakerId: undefined để bảo toàn nội dung..."
          );
          await videoApi.updateTranscriptSegment(videoId, segmentId, {
            ...basePayload,
            speakerId: undefined,
          });
          putSuccess = true;
        } catch (fallbackErr) {
          console.warn("[persistSegmentViaPut] Lỗi fallback:", fallbackErr);
        }
      }
    }

    if (!putSuccess && lastErr) {
      return (
        lastErr?.response?.data?.message ||
        lastErr?.response?.data?.detail ||
        lastErr?.response?.data?.title ||
        lastErr?.message ||
        "Lỗi máy chủ"
      );
    }

    return null;
  };

  const handleSaveStepEditCue = async (updatedCue: SubtitleCue) => {
    const isProcessingState = video?.status === "processing";

    // Tìm nhân vật tương ứng từ danh sách characters và transcriptSpeakers (khi không ở trạng thái Processing)
    const rawSpeakerId = updatedCue.speakerId;
    const matchedChar = characters.find(
      (c) =>
        c.id === rawSpeakerId ||
        (c as any).speakerId === rawSpeakerId ||
        (c as any).label === rawSpeakerId ||
        c.name === (updatedCue as any).speakerName
    );

    const matchedTs = transcriptSpeakers.find(
      (ts) =>
        ts.id === rawSpeakerId ||
        ts.speakerId === rawSpeakerId ||
        ts.label === rawSpeakerId ||
        ts.speaker?.name === matchedChar?.name ||
        (ts.label && (matchedChar as any)?.label === ts.label)
    );

    const resolvedChar =
      matchedChar ||
      (matchedTs
        ? {
          id: matchedTs.id,
          name: matchedTs.speaker?.name || matchedTs.label || "Nhân vật",
          japaneseName: matchedTs.speaker?.japaneseName || undefined,
          badgeColor: matchedTs.speaker?.themeColor || "#5B8267",
          avatarUrl: matchedTs.speaker?.avatarUrl || undefined,
          label: matchedTs.label || undefined,
          speakerId: matchedTs.speakerId || undefined,
          gender: "male" as const,
        }
        : null);

    // Cập nhật lại transcriptSpeaker trong originalSegment của updatedCue (giữ nguyên khi Processing)
    const updatedCueWithSpeaker: SubtitleCue = isProcessingState
      ? {
          ...updatedCue,
          speakerId:
            cues.find((c) => c.id === updatedCue.id)?.speakerId ?? updatedCue.speakerId,
          vietnameseMeaning:
            cues.find((c) => c.id === updatedCue.id)?.vietnameseMeaning ?? updatedCue.vietnameseMeaning,
        }
      : {
          ...updatedCue,
          speakerId: resolvedChar?.id || rawSpeakerId || undefined,
          originalSegment: updatedCue.originalSegment
            ? {
              ...updatedCue.originalSegment,
              transcriptSpeaker: resolvedChar
                ? {
                  speakerLabel:
                    (resolvedChar as any).label ||
                    updatedCue.originalSegment.transcriptSpeaker?.speakerLabel ||
                    "spk_0",
                  id: resolvedChar.id,
                  name: resolvedChar.name || null,
                  japaneseName: resolvedChar.japaneseName || null,
                  themeColor:
                    (resolvedChar as any).badgeColor ||
                    (resolvedChar as any).themeColor ||
                    null,
                  avatarKey: resolvedChar.avatarUrl || null,
                  description:
                    updatedCue.originalSegment.transcriptSpeaker?.description ||
                    null,
                }
                : updatedCue.originalSegment.transcriptSpeaker,
            }
            : undefined,
        };

    // 1. Cập nhật cue và sắp xếp lại toàn bộ danh sách theo mốc thời gian startTime
    const sortedCues = [
      ...cues.map((c) => (c.id === updatedCueWithSpeaker.id ? updatedCueWithSpeaker : c)),
    ].sort((a, b) => a.startTime - b.startTime);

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

    // Lưu vào localStorage ngay để đảm bảo dữ liệu không bị mất khi F5
    if (typeof window !== "undefined" && videoId) {
      try {
        localStorage.setItem(`curator_cues_${videoId}`, JSON.stringify(reindexedCues));
      } catch (_) { }
    }

    // 3. Chuẩn bị các ứng viên speakerId để gửi lên backend
    const candidateSpeakerIds: (string | null | undefined)[] = [];

    // Ưu tiên 1: System Speaker ID (từ bảng Speakers: speakerId)
    const sysSpkId =
      (matchedChar as any)?.speakerId ||
      matchedTs?.speakerId ||
      matchedTs?.speaker?.id;
    if (sysSpkId && UUID_REGEX.test(sysSpkId)) {
      candidateSpeakerIds.push(sysSpkId);
    }

    // Ưu tiên 2: Transcript Speaker ID (từ bảng TranscriptSpeakers của video: ts.id)
    const tsSpkId =
      matchedTs?.id ||
      matchedChar?.id ||
      (rawSpeakerId && UUID_REGEX.test(rawSpeakerId) ? rawSpeakerId : null);
    if (tsSpkId && UUID_REGEX.test(tsSpkId) && !candidateSpeakerIds.includes(tsSpkId)) {
      candidateSpeakerIds.push(tsSpkId);
    }

    // Ưu tiên 3: rawSpeakerId nếu là UUID
    if (
      rawSpeakerId &&
      UUID_REGEX.test(rawSpeakerId) &&
      !candidateSpeakerIds.includes(rawSpeakerId)
    ) {
      candidateSpeakerIds.push(rawSpeakerId);
    }

    // Ưu tiên 4: Nếu không có candidate nào, cho phép undefined
    if (candidateSpeakerIds.length === 0) {
      candidateSpeakerIds.push(undefined);
    }

    const previousCue = cues.find((c) => c.id === updatedCue.id) || null;
    const previousIdx = previousCue ? cues.findIndex((c) => c.id === updatedCue.id) + 1 : -1;
    const isSpeakerOnlyChange = Boolean(
      previousCue &&
        previousCue.japaneseText === updatedCue.japaneseText &&
        (previousCue.vietnameseMeaning || "") === (updatedCue.vietnameseMeaning || "") &&
        Math.abs(previousCue.startTime - updatedCue.startTime) < 0.001 &&
        Math.abs(previousCue.endTime - updatedCue.endTime) < 0.001 &&
        previousIdx === newIndex
    );

    let saveErrorMessage: string | null = null;

    if (videoId && videoId !== "v1" && videoId !== "vid-01") {
      const segmentId = updatedCue.originalSegment?.id || updatedCue.id;
      saveErrorMessage = await persistSegmentViaPut({
        segmentId,
        cueData: updatedCueWithSpeaker,
        sequence: newIndex,
        candidateSpeakerIds,
        allowSpeakerFallback: !isSpeakerOnlyChange,
      });
    }

    if (saveErrorMessage) {
      showToast(`⚠️ Không thể lưu phân đoạn: ${saveErrorMessage}`);
    } else {
      showToast(`✓ Đã cập nhật phân đoạn #${newIndex}!`);
    }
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
        showToast(`✓ Đã xóa phân đoạn #${cueIndex} thành công!`);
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

  // ── Xử lý Tách Segment (Split Segment) ───────────────────────────────────
  const handleConfirmSplitSegment = async (splitData: SplitSegmentData) => {
    const originalCue = cues.find((c) => c.id === splitData.originalCueId);
    if (!originalCue) return;

    const originalIdx = cues.findIndex((c) => c.id === splitData.originalCueId);
    const origSeq = splitData.originalSequence || (originalIdx !== -1 ? originalIdx + 1 : 1);
    const originalSegmentId = originalCue.originalSegment?.id || originalCue.id;

    // Tìm ứng viên speakerId hợp lệ để gửi lên API POST
    const rawSpeakerId = splitData.speaker?.id || originalCue.speakerId || "";
    const rawSpeakerLabel = splitData.speaker?.speakerLabel || "";

    const matchedChar = characters.find(
      (c) =>
        c.id === rawSpeakerId ||
        (c as any).label === rawSpeakerLabel ||
        (c as any).speakerId === rawSpeakerId ||
        c.name === splitData.speaker?.name
    );

    const matchedTs = transcriptSpeakers.find(
      (ts) =>
        ts.id === rawSpeakerId ||
        ts.label === rawSpeakerLabel ||
        ts.speakerId === rawSpeakerId ||
        ts.speaker?.name === splitData.speaker?.name
    );

    const candidateSpeakerIds: string[] = [];
    const sysSpkId = (matchedChar as any)?.speakerId || matchedTs?.speakerId || matchedTs?.speaker?.id;
    if (sysSpkId && UUID_REGEX.test(sysSpkId)) candidateSpeakerIds.push(sysSpkId);
    const tsSpkId = matchedTs?.id || matchedChar?.id || rawSpeakerId;
    if (tsSpkId && UUID_REGEX.test(tsSpkId) && !candidateSpeakerIds.includes(tsSpkId)) {
      candidateSpeakerIds.push(tsSpkId);
    }
    if (systemSpeakers.length > 0 && !candidateSpeakerIds.includes(systemSpeakers[0].id)) {
      candidateSpeakerIds.push(systemSpeakers[0].id);
    }
    if (transcriptSpeakers.length > 0 && !candidateSpeakerIds.includes(transcriptSpeakers[0].id)) {
      candidateSpeakerIds.push(transcriptSpeakers[0].id);
    }

    const effectiveSpeakerId = candidateSpeakerIds[0] || rawSpeakerId || "00000000-0000-0000-0000-000000000000";

    const partsToCreate =
      splitData.parts && splitData.parts.length >= 2
        ? splitData.parts
        : [splitData.firstPart, splitData.secondPart];

    const defaultSpeaker: TranscriptSpeaker = splitData.speaker || {
      speakerLabel: originalCue.speakerId || "spk_0",
      id: originalCue.speakerId || null,
      name: originalCue.speakerName || null,
      japaneseName: null,
      themeColor: "#5B8267",
      avatarKey: null,
      description: null,
    };

    const createdSegs: (TranscriptSegmentDetailDto | null)[] = [];
    const createdSegIds: (string | undefined)[] = [];

    if (videoId && videoId !== "v1" && videoId !== "vid-01") {
      // 1. Tạo N Segment con lần lượt theo thứ tự sequence
      for (let pIdx = 0; pIdx < partsToCreate.length; pIdx++) {
        const part = partsToCreate[pIdx];
        const partStartSec = Math.max(0, timeSpanToSeconds(part.startTime));
        const rawEndSec = timeSpanToSeconds(part.endTime);
        const partEndSec = rawEndSec > partStartSec ? rawEndSec : partStartSec + 0.05;
        const safeStartTime = secondsToTimeSpan(partStartSec);
        const safeEndTime = secondsToTimeSpan(partEndSec);

        const rawPartItems: TranscriptItem[] =
          part.transcriptItems && part.transcriptItems.length > 0
            ? part.transcriptItems
            : [
                {
                  id: `item-${Date.now()}-${pIdx}`,
                  sequence: 1,
                  type: "Pronunciation",
                  surface: part.text || "言葉",
                  confidence: 1.0,
                  startTime: safeStartTime,
                  endTime: safeEndTime,
                },
              ];

        const itemsDto = buildClampedTranscriptItemDtos(
          rawPartItems,
          partStartSec,
          partEndSec
        );

        let createdSeg: TranscriptSegmentDetailDto | null = null;
        for (const spkId of candidateSpeakerIds) {
          try {
            const payload: CreateTranscriptSegmentRequest = {
              speakerId: spkId,
              text: part.text,
              startTime: safeStartTime,
              endTime: safeEndTime,
              subtitle: part.subtitleText
                ? { text: part.subtitleText, languageCode: "VN" }
                : null,
              items: itemsDto,
              sequence: origSeq + pIdx,
            };
            createdSeg = await videoApi.createTranscriptSegment(videoId, payload);
            if (createdSeg) break;
          } catch (err: any) {
            const msg = err?.response?.data?.message || err?.message || "";
            if (msg.toLowerCase().includes("speaker") && msg.toLowerCase().includes("not found")) continue;
            break;
          }
        }

        createdSegs.push(createdSeg);
        const segId =
          typeof createdSeg === "string"
            ? createdSeg
            : (createdSeg as any)?.id || (createdSeg as any)?.segmentId;
        createdSegIds.push(segId);
      }

      // 2b. Thêm các Đơn vị học tập (Learning Units) được bảo toàn vào các phân đoạn mới trên backend
      const addPreservedLus = async (targetSegId: string, lus: TranscriptLearningUnit[]) => {
        if (!targetSegId || !lus || lus.length === 0) return;
        for (const lu of lus) {
          try {
            let meaningId =
              lu.knowledgeMeaning?.id ||
              (lu as any).knowledgeMeaningId ||
              (lu as any).meaningId;

            if (!meaningId && lu.knowledgeUnit?.id) {
              const meaningsRes = await knowledgeMeaningApi.getKnowledgeMeanings({
                knowledgeUnitId: lu.knowledgeUnit.id,
              });
              const list = Array.isArray(meaningsRes)
                ? meaningsRes
                : (meaningsRes as any)?.items || [];
              if (list.length > 0) {
                meaningId = list[0].id;
              }
            }

            if (meaningId) {
              await learningUnitApi.addSegmentLearningUnit(videoId, targetSegId, {
                knowledgeMeaningId: meaningId,
                startTokenIndex: typeof lu.startTokenIndex === "number" ? lu.startTokenIndex : (lu.startIndex ?? 0),
                endTokenIndex: typeof lu.endTokenIndex === "number" ? lu.endTokenIndex : (lu.endIndex ?? 0),
              });
            }
          } catch (luErr) {
            console.warn(`[handleConfirmSplitSegment] Lỗi khi thêm learning unit vào segment ${targetSegId}:`, luErr);
          }
        }
      };

      for (let pIdx = 0; pIdx < partsToCreate.length; pIdx++) {
        const segId = createdSegIds[pIdx];
        const partLus = partsToCreate[pIdx].learningUnits;
        if (segId && partLus && partLus.length > 0) {
          await addPreservedLus(segId, partLus);
        }
      }

      // 3. Xóa segment gốc ban đầu (hộp bự)
      try {
        await videoApi.deleteTranscriptSegment(videoId, originalSegmentId);
      } catch (delErr) {
        console.warn("[handleConfirmSplitSegment] Không thể xóa segment cũ trên backend:", delErr);
      }

      // 4. Đồng bộ lại toàn bộ danh sách transcript từ backend để đảm bảo sequence chính xác 100%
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

          // Đồng bộ lại speaker và bảo toàn các Learning Units cho các phân đoạn mới
          const syncedFreshCues = freshCues.map((c) => {
            const cueLabel = c.originalSegment?.transcriptSpeaker?.speakerLabel;
            const cueTsId = c.originalSegment?.transcriptSpeaker?.id;
            const cueSpkId = (c.originalSegment as any)?.speakerId;
            const matched = characters.find(
              (ch) =>
                ch.id === c.speakerId ||
                ch.id === cueTsId ||
                (ch as any).label === cueLabel ||
                (ch as any).speakerId === cueSpkId
            );

            let effectiveLus: TranscriptLearningUnit[] = c.learningUnits || [];

            for (let pIdx = 0; pIdx < partsToCreate.length; pIdx++) {
              const segId = createdSegIds[pIdx];
              const part = partsToCreate[pIdx];
              const partStartSec = timeSpanToSeconds(part.startTime);
              const partEndSec = timeSpanToSeconds(part.endTime);

              const isMatched =
                Boolean(segId && (c.id === segId || c.originalSegment?.id === segId)) ||
                (Math.abs(c.startTime - partStartSec) < 0.2 && Math.abs(c.endTime - partEndSec) < 0.2);

              if (isMatched) {
                const sanitizeLus = (list?: TranscriptLearningUnit[]) =>
                  (list || []).filter(
                    (lu) =>
                      lu &&
                      !lu.id?.startsWith("fallback-lu-") &&
                      !lu.id?.startsWith("mock-lu-") &&
                      !lu.meaningVi?.startsWith("(Nghĩa của từ")
                  );
                const backendLus = sanitizeLus(c.learningUnits);
                const partLus = sanitizeLus(part.learningUnits);
                effectiveLus = backendLus.length > 0 ? backendLus : partLus;
                break;
              }
            }

            return {
              ...c,
              speakerId: matched ? matched.id : c.speakerId,
              learningUnits: effectiveLus,
              isLearningUnit: Boolean(effectiveLus && effectiveLus.length > 0),
              originalSegment: c.originalSegment
                ? {
                  ...c.originalSegment,
                  learningUnits: effectiveLus,
                }
                : undefined,
            };
          });

          setCues(syncedFreshCues);
          setVideo((prev) => (prev ? { ...prev, cues: syncedFreshCues } : prev));
          if (typeof window !== "undefined") {
            try {
              localStorage.setItem(`curator_cues_${videoId}`, JSON.stringify(syncedFreshCues));
            } catch (_) { }
          }

          if (createdSegIds[0]) setActiveCueId(createdSegIds[0]);
          showToast(`✓ Đã tách phân đoạn #${origSeq} thành ${partsToCreate.length} phân đoạn nhỏ và lưu giữ đơn vị học tập thành công!`);
          setSplittingCue(null);
          return;
        }
      } catch (syncErr) {
        console.warn("[handleConfirmSplitSegment] Lỗi reload lại transcript:", syncErr);
      }
    }

    // Fallback cục bộ (Local state & localStorage)
    const buildBunsetsuList = (bunsetsus: TranscriptBunsetsu[], prefixId: string): Bunsetsu[] => {
      return (bunsetsus || []).map((b, bIdx) => {
        const tokens: Token[] = (b.tokens || []).map((t) => ({
          surface: t.surface,
          furigana: t.reading ? katakanaToHiragana(t.reading) : t.surface,
          romaji: t.lemma || "",
          upos: t.japanesePartOfSpeech?.code || "NOUN",
          pos: t.japanesePartOfSpeech?.name || t.japanesePartOfSpeech?.code || "Từ tố",
          meaningVi: t.japanesePartOfSpeech?.description || "",
        }));
        const firstToken = b.tokens?.[0];
        return {
          id: b.id || `b-${prefixId}-${bIdx}`,
          surface: b.text,
          tokens,
          head: tokens[0]?.surface || b.text,
          relation: firstToken?.dependencyRelationship?.code || "root",
          relationLabelVi: firstToken?.dependencyRelationship?.name || "Quan hệ cú pháp",
        };
      });
    };

    const newCues: SubtitleCue[] = partsToCreate.map((part, pIdx) => {
      const newId = createdSegIds[pIdx] || createdSegs[pIdx]?.id || `seg-${Date.now()}-${pIdx + 1}`;
      const startSec = timeSpanToSeconds(part.startTime);
      const endSec = timeSpanToSeconds(part.endTime);
      const furiganaHtml = generateFuriganaHtml(part.bunsetsus) || part.text;
      const createdSeg = createdSegs[pIdx];

      const cleanPartLus = (part.learningUnits || []).filter(
        (lu) =>
          lu &&
          !lu.id?.startsWith("fallback-lu-") &&
          !lu.id?.startsWith("mock-lu-") &&
          !lu.meaningVi?.startsWith("(Nghĩa của từ")
      );

      return {
        id: newId,
        startTime: startSec,
        endTime: endSec,
        japaneseText: part.text,
        furiganaHtml,
        vietnameseMeaning: part.subtitleText,
        bunsetsuList: buildBunsetsuList(part.bunsetsus, newId),
        asrConfidence: 99.0,
        speakerId: originalCue.speakerId,
        speakerName: originalCue.speakerName || defaultSpeaker.name || undefined,
        transcriptItems: part.transcriptItems,
        learningUnits: cleanPartLus,
        isLearningUnit: cleanPartLus.length > 0,
        originalSegment: createdSeg
          ? {
            ...createdSeg,
            learningUnits: cleanPartLus,
          }
          : {
            id: newId,
            sequence: origSeq + pIdx,
            startTime: part.startTime,
            endTime: part.endTime,
            text: part.text,
            transcriptSpeaker: defaultSpeaker,
            subtitle: part.subtitleText
              ? { id: `sub-${newId}`, sequence: 1, languageCode: "VN", text: part.subtitleText }
              : null,
            learningUnits: cleanPartLus,
            transcriptItems: part.transcriptItems || [],
            bunsetsus: part.bunsetsus || [],
          },
      };
    });

    setCues((prev) => {
      const targetIdx = prev.findIndex((c) => c.id === splitData.originalCueId);
      const next = [...prev];
      if (targetIdx !== -1) {
        next.splice(targetIdx, 1, ...newCues);
      } else {
        next.push(...newCues);
      }
      next.sort((a, b) => a.startTime - b.startTime);

      const reindexed = next.map((c, idx) => ({
        ...c,
        originalSegment: c.originalSegment ? { ...c.originalSegment, sequence: idx + 1 } : undefined,
      }));

      if (typeof window !== "undefined" && videoId) {
        try {
          localStorage.setItem(`curator_cues_${videoId}`, JSON.stringify(reindexed));
        } catch (_) { }
      }
      return reindexed;
    });

    setHasUnsavedChanges(true);
    if (newCues[0]) setActiveCueId(newCues[0].id);
    setSplittingCue(null);
    showToast(`✓ Đã tách phân đoạn #${origSeq} thành ${partsToCreate.length} phân đoạn nhỏ thành công!`);
  };

  const handleAddNewCue = () => {
    if (video?.status === "draft" || (video?.status === "pending" && cues.length === 0)) {
      showToast("⏳ Vui lòng tạo văn bản phân đoạn trước khi thêm phân đoạn mới!");
      return;
    }
    if (video?.status === "archived") {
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
    if (
      video?.status === "reviewing" &&
      (cues.length === 0 || cues.some((cue) => isCueSpeakerUnassigned(cue, characters)))
    ) {
      showTopToast("Bạn chưa gán vai trong hội thoại", "error");
      return;
    }

    const check = evaluateVideoStepCompletion(video, cues);
    if (!check.isFullyComplete) {
      showTopToast(
        `Chưa thể duyệt xuất bản: ${check.missingDetails.join("; ")}`,
        "warning"
      );
      return;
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

  const isCueSpeakerUnassigned = (
    cue: SubtitleCue,
    charList: CharacterSpeaker[]
  ): boolean => {
    const rawSpeakerLabel = (cue as any).originalSegment?.transcriptSpeaker?.speakerLabel;
    const rawSpeakerId = (cue as any).originalSegment?.transcriptSpeaker?.id;
    const rawSpeakerSpkId =
      (cue as any).originalSegment?.speakerId ||
      (cue as any).originalSegment?.transcriptSpeaker?.speakerId;

    const currentSpeaker =
      charList.find((ch) => ch.id === cue.speakerId) ||
      charList.find((ch) => (ch as any).label && (ch as any).label === cue.speakerId) ||
      charList.find((ch) => (ch as any).speakerId && (ch as any).speakerId === cue.speakerId) ||
      charList.find((ch) => rawSpeakerLabel && (ch.id === rawSpeakerLabel || (ch as any).label === rawSpeakerLabel)) ||
      charList.find((ch) => rawSpeakerId && (ch.id === rawSpeakerId || (ch as any).label === rawSpeakerId)) ||
      charList.find((ch) => rawSpeakerSpkId && ((ch as any).speakerId === rawSpeakerSpkId || ch.id === rawSpeakerSpkId)) ||
      charList.find((ch) => cue.speakerId && ch.name && ch.name.toLowerCase() === cue.speakerId.toLowerCase());

    const isAssignedValid = Boolean(
      currentSpeaker &&
        currentSpeaker.name &&
        currentSpeaker.name !== "Chưa gán vai" &&
        !currentSpeaker.name.toLowerCase().startsWith("spk_")
    );

    const rawSegSpeakerName = (cue as any).originalSegment?.transcriptSpeaker?.name;
    const hasRawSegValidName = Boolean(
      rawSegSpeakerName &&
        rawSegSpeakerName !== "Chưa gán vai" &&
        !rawSegSpeakerName.toLowerCase().startsWith("spk_")
    );

    return !isAssignedValid && !hasRawSegValidName;
  };

  // Tự động mở popup Phân vai khi transcript đã có phân đoạn nhưng chưa gán nhân vật
  const hasAutoOpenedSpeakerModalRef = useRef<string | null>(null);

  useEffect(() => {
    if (!isMounted || loading || loadError || !video) return;
    if (hasAutoOpenedSpeakerModalRef.current === videoId) return;

    const isUnavailableStatus =
      video.status === "draft" ||
      video.status === "importing" ||
      video.status === "moderating" ||
      video.status === "archived" ||
      video.status === "rejected" ||
      (video.status === "pending" && cues.length === 0) ||
      (video.status === "processing" && Boolean(video.isTranscriptReviewed));

    if (isUnavailableStatus) {
      hasAutoOpenedSpeakerModalRef.current = videoId;
      return;
    }

    if (cues.length === 0) {
      hasAutoOpenedSpeakerModalRef.current = videoId;
      return;
    }

    hasAutoOpenedSpeakerModalRef.current = videoId;

    if (stepParam === "speaker" || tabParam === "transcript") return;

    const hasUnassignedCue = cues.some((cue) => isCueSpeakerUnassigned(cue, characters));
    const hasUnassignedActiveTranscriptSpeaker = transcriptSpeakers.some((ts) => {
      if (ts.speakerId || ts.speaker?.id) return false;
      const tsCueCount =
        cueCountsBySpeakerKey[ts.id] ||
        (ts.label ? cueCountsBySpeakerKey[ts.label] : 0) ||
        0;
      return tsCueCount > 0;
    });

    if (hasUnassignedCue || hasUnassignedActiveTranscriptSpeaker) {
      setIsCharModalOpen(true);
    }
  }, [
    isMounted,
    loading,
    loadError,
    video,
    videoId,
    cues,
    characters,
    transcriptSpeakers,
    cueCountsBySpeakerKey,
    stepParam,
    tabParam,
  ]);

  // Handler mở popup xác nhận hoàn tất kiểm định
  const handleOpenMarkReviewedModal = () => {
    if (video?.status === "draft" || video?.status === "pending") {
      showTopToast("Video đang ở trạng thái Bản nháp hoặc Chờ kiểm định. Cần tạo văn bản trước khi kiểm định!", "warning");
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
        const itemsPayload = buildClampedTranscriptItemDtos(
          updatedData.transcriptItems,
          targetCue?.startTime ?? 0,
          targetCue?.endTime ?? 0
        );

        const isProcessingState = video?.status === "processing";
        videoApi
          .updateTranscriptSegment(
            videoId,
            segmentId,
            isProcessingState
              ? {
                  text: updatedData.text,
                  items: itemsPayload.length > 0 ? itemsPayload : undefined,
                  startTime: secondsToTimeSpan(targetCue?.startTime ?? 0),
                  endTime: secondsToTimeSpan(targetCue?.endTime ?? 0),
                  sequence: targetCue?.originalSegment?.sequence,
                }
              : {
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
                }
          )
          .catch((err) => console.warn("[handleSaveKuromojiModal] Lỗi gọi PUT segment:", err));
      } catch (putErr) {
        console.warn("[handleSaveKuromojiModal] Không thể gọi PUT segment:", putErr);
      }
    }

    const cueIdx = cues.findIndex((c) => c.id === cueId);
    const cueNum = editingKuromojiCue.sequence || (cueIdx !== -1 ? cueIdx + 1 : 1);
    showToast(`✓ Đã cập nhật phân đoạn #${cueNum}!`);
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

    // 1. Phân giải danh sách speakerId ứng viên chuẩn UUID cho endpoint POST /api/videos/{videoId}/transcript/segments
    const rawChosenId = newSegmentData.speaker?.id || "";
    const rawChosenLabel = newSegmentData.speaker?.speakerLabel || "";

    const matchedChar = characters.find(
      (c) =>
        c.id === rawChosenId ||
        (c as any).label === rawChosenLabel ||
        (c as any).label === rawChosenId ||
        (c as any).speakerId === rawChosenId ||
        c.name === newSegmentData.speaker?.name
    );

    const matchedTs = transcriptSpeakers.find(
      (ts) =>
        ts.id === rawChosenId ||
        ts.label === rawChosenLabel ||
        ts.label === rawChosenId ||
        ts.speakerId === rawChosenId ||
        ts.speaker?.name === newSegmentData.speaker?.name
    );

    const candidateSpeakerIds: string[] = [];

    // Ưu tiên 1: System Speaker ID (từ bảng Speakers: ts.speakerId / char.speakerId)
    const systemSpkId =
      (matchedChar as any)?.speakerId ||
      matchedTs?.speakerId ||
      matchedTs?.speaker?.id ||
      newSegmentData.speaker?.description;
    if (systemSpkId && UUID_REGEX.test(systemSpkId)) {
      candidateSpeakerIds.push(systemSpkId);
    }

    // Ưu tiên 2: Transcript Speaker ID (từ bảng TranscriptSpeakers của video: ts.id / char.id)
    const tsSpkId = matchedTs?.id || matchedChar?.id || rawChosenId;
    if (tsSpkId && UUID_REGEX.test(tsSpkId) && !candidateSpeakerIds.includes(tsSpkId)) {
      candidateSpeakerIds.push(tsSpkId);
    }

    // Ưu tiên 3: Nếu vẫn chưa có ID nào, lấy từ danh sách systemSpeakers đã nạp
    if (systemSpeakers.length > 0) {
      const fallbackSysId = systemSpeakers[0].id;
      if (!candidateSpeakerIds.includes(fallbackSysId)) {
        candidateSpeakerIds.push(fallbackSysId);
      }
    }

    // Ưu tiên 4: Nếu có transcriptSpeakers trong video, lấy transcriptSpeakers[0].id
    if (transcriptSpeakers.length > 0) {
      const fallbackTsId = transcriptSpeakers[0].id;
      if (!candidateSpeakerIds.includes(fallbackTsId)) {
        candidateSpeakerIds.push(fallbackTsId);
      }
    }

    let resolvedSpeakerId = candidateSpeakerIds[0] || rawChosenId || "00000000-0000-0000-0000-000000000000";

    // 2. Chuyển đổi transcriptItems sang CreateTranscriptItemDto (lọc bỏ item khoảng trắng/rỗng, sequence 1-indexed)
    const clampedItemsPayload = buildClampedTranscriptItemDtos(
      newSegmentData.transcriptItems,
      startTime,
      endTime
    );
    const itemsPayload: CreateTranscriptItemDto[] =
      clampedItemsPayload.length > 0
        ? clampedItemsPayload
        : newSegmentData.text.trim()
          ? [
              {
                text: newSegmentData.text.trim(),
                type: "Pronunciation",
                startTime: newSegmentData.startTime,
                endTime: newSegmentData.endTime,
                confidence: 1.0,
                sequence: 1,
              },
            ]
          : [];

    const sequenceNum =
      newSegmentData.sequence && newSegmentData.sequence > 0
        ? newSegmentData.sequence
        : createInsertAfterSequence !== undefined && createInsertAfterSequence > 0
          ? createInsertAfterSequence + 1
          : Math.max(1, cues.length + 1);

    // 3. Gọi endpoint POST /api/videos/{videoId}/transcript/segments với cơ chế thử lại nếu gặp "Speaker not found"
    let createdBackendSegment: TranscriptSegmentDetailDto | null = null;
    let lastError: any = null;

    if (videoId && videoId !== "v1" && videoId !== "vid-01") {
      for (const spkId of candidateSpeakerIds) {
        try {
          const createPayload: CreateTranscriptSegmentRequest = {
            speakerId: spkId,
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
          if (createdBackendSegment) {
            resolvedSpeakerId = spkId;
            break;
          }
        } catch (err: any) {
          lastError = err;
          const errMsg = err?.response?.data?.message || err?.response?.data?.title || err?.message || "";
          console.warn(`[handleCreateSegmentSuccess] Thử speakerId ${spkId} thất bại (${errMsg}), thử ứng viên tiếp theo...`);
          if (errMsg.toLowerCase().includes("speaker") && errMsg.toLowerCase().includes("not found")) {
            continue;
          }
          break;
        }
      }

      if (!createdBackendSegment && lastError) {
        const errMsg = lastError?.response?.data?.message || lastError?.response?.data?.title || lastError?.message || "Lỗi máy chủ";
        showToast(`⚠️ Không thể lưu phân đoạn: ${errMsg}`);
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

          // Đồng bộ speaker cho freshCues theo danh sách nhân vật
          const syncedFreshCues = freshCues.map((c) => {
            const cueLabel = c.originalSegment?.transcriptSpeaker?.speakerLabel;
            const cueTsId = c.originalSegment?.transcriptSpeaker?.id;
            const cueSpkId = (c.originalSegment as any)?.speakerId;
            const matched = characters.find(
              (ch) =>
                ch.id === c.speakerId ||
                ch.id === cueTsId ||
                (ch as any).label === cueLabel ||
                (ch as any).speakerId === cueSpkId
            );
            if (matched) {
              return {
                ...c,
                speakerId: matched.id,
              };
            }
            return c;
          });

          setCues(syncedFreshCues);
          setVideo((prev) => (prev ? { ...prev, cues: syncedFreshCues } : prev));
          if (typeof window !== "undefined") {
            try {
              localStorage.setItem(`curator_cues_${videoId}`, JSON.stringify(syncedFreshCues));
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

    const cueIdx = cues.findIndex((c) => c.id === cueId);
    const cueNum = timestampEnforceCue.sequence || (cueIdx !== -1 ? cueIdx + 1 : 1);
    setTimestampEnforceCue(null);
    setHasUnsavedChanges(true);
    showToast(`✓ Đã cập nhật phân đoạn #${cueNum}!`);
  };

  // Character Management Handlers
  const handleOpenCharManagementModal = (charToSelect?: CharacterSpeaker) => {
    if (video?.status === "draft" || (video?.status === "pending" && cues.length === 0)) {
      showToast("⏳ Vui lòng tạo văn bản phân đoạn trước khi phân vai nhân vật!");
      return;
    }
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

  // ─── CRUD Transcript Speakers (Phân vai & Gán nhân vật cho Giọng nói) ─────────

  // 1. Gán nhân vật hệ thống cho một giọng nói (PUT /api/videos/{videoId}/transcript/speakers/{transcriptSpeakerId})
  const handleAssignSpeakerToTranscriptSpeaker = async (
    transcriptSpeakerId: string,
    speakerId: string,
    label?: string
  ) => {
    const selectedSpeaker = systemSpeakers.find((s) => s.id === speakerId);
    if (!selectedSpeaker) return;

    // Gọi API PUT lên backend nếu ở video thực
    if (videoId && videoId !== "v1" && videoId !== "vid-01") {
      await transcriptSpeakerApi.updateTranscriptSpeaker(videoId, transcriptSpeakerId, {
        speakerId,
        label: label || undefined,
      });
    }

    // Cập nhật state transcriptSpeakers
    setTranscriptSpeakers((prev) =>
      prev.map((ts) =>
        ts.id === transcriptSpeakerId
          ? {
            ...ts,
            speakerId,
            speaker: selectedSpeaker,
            label: label ?? ts.label,
          }
          : ts
      )
    );

    // Cập nhật danh sách characters dùng cho Studio
    const targetTs = transcriptSpeakers.find((ts) => ts.id === transcriptSpeakerId);
    const tsLabel = label || targetTs?.label || undefined;

    const newCharSpeaker: CharacterSpeaker = {
      id: transcriptSpeakerId,
      label: tsLabel || undefined,
      speakerId: speakerId || undefined,
      name: selectedSpeaker.name || tsLabel || "Nhân vật",
      japaneseName: selectedSpeaker.japaneseName || undefined,
      badgeColor: selectedSpeaker.themeColor || "#5B8267",
      avatarUrl: selectedSpeaker.avatarUrl || undefined,
      gender: "male",
    };

    setCharacters((prev) => {
      const exists = prev.some(
        (c) => c.id === transcriptSpeakerId || ((c as any).label && (c as any).label === tsLabel)
      );
      if (exists) {
        return prev.map((c) =>
          c.id === transcriptSpeakerId || ((c as any).label && (c as any).label === tsLabel)
            ? newCharSpeaker
            : c
        );
      }
      return [...prev, newCharSpeaker];
    });

    // CẬP NHẬT TẤT CẢ CÁC CÂU (CUES) ĐANG THUỘC GIỌNG NÓI NÀY
    // (AWS detect speakerLabel = spk_0 hoặc speakerId = transcriptSpeakerId)
    setCues((prev) => {
      const nextCues: SubtitleCue[] = prev.map((cue) => {
        const cueLabel = cue.originalSegment?.transcriptSpeaker?.speakerLabel;
        const cueTsId = cue.originalSegment?.transcriptSpeaker?.id;
        const cueSpkId =
          (cue.originalSegment as any)?.speakerId ||
          (cue.originalSegment?.transcriptSpeaker as any)?.speakerId;

        const matchesThisSpeaker =
          cue.speakerId === transcriptSpeakerId ||
          cueTsId === transcriptSpeakerId ||
          (tsLabel && (cue.speakerId === tsLabel || cueLabel === tsLabel)) ||
          (cueSpkId && cueSpkId === speakerId);

        if (matchesThisSpeaker) {
          const resolvedLabel: string = tsLabel || cueLabel || cue.originalSegment?.transcriptSpeaker?.speakerLabel || "spk_0";
          return {
            ...cue,
            speakerId: transcriptSpeakerId,
            originalSegment: cue.originalSegment
              ? {
                ...cue.originalSegment,
                transcriptSpeaker: {
                  speakerLabel: resolvedLabel,
                  id: transcriptSpeakerId,
                  name: selectedSpeaker.name || null,
                  japaneseName: selectedSpeaker.japaneseName || null,
                  themeColor: selectedSpeaker.themeColor || null,
                  avatarKey: selectedSpeaker.avatarUrl || selectedSpeaker.avatarKey || null,
                  description: cue.originalSegment.transcriptSpeaker?.description || null,
                },
              }
              : undefined,
          };
        }
        return cue;
      });

      if (typeof window !== "undefined" && videoId) {
        try {
          localStorage.setItem(`curator_cues_${videoId}`, JSON.stringify(nextCues));
        } catch (_) { }
      }

      return nextCues;
    });

    setHasUnsavedChanges(true);
    showToast(`✓ Đã gán thành công nhân vật "${selectedSpeaker.name}" cho giọng nói! Toàn bộ phân đoạn của giọng nói đã được cập nhật.`);
  };

  // 2. Thêm người nói mới vào transcript (POST /api/videos/{videoId}/transcript/speakers)
  const handleCreateTranscriptSpeaker = async (speakerId: string, label?: string) => {
    let createdTsId = `ts_${Date.now()}`;
    const selectedSpeaker = systemSpeakers.find((s) => s.id === speakerId);

    if (videoId && videoId !== "v1" && videoId !== "vid-01") {
      createdTsId = await transcriptSpeakerApi.createTranscriptSpeaker(videoId, {
        speakerId,
        label: label || undefined,
      });
    }

    const newTs: TranscriptSpeakerDto = {
      id: createdTsId,
      transcriptId: videoId,
      label: label || selectedSpeaker?.name || "Người nói mới",
      speakerId,
      speaker: selectedSpeaker || null,
    };

    setTranscriptSpeakers((prev) => [...prev, newTs]);

    if (selectedSpeaker) {
      const newChar: CharacterSpeaker = {
        id: createdTsId,
        name: selectedSpeaker.name || label || "Nhân vật",
        japaneseName: selectedSpeaker.japaneseName || undefined,
        badgeColor: selectedSpeaker.themeColor || "#5B8267",
        avatarUrl: selectedSpeaker.avatarUrl || undefined,
        gender: "male",
      };
      setCharacters((prev) => [...prev, newChar]);
    }

    setHasUnsavedChanges(true);
    showToast(`✓ Đã thêm người nói mới vào video!`);
  };

  // 3. Xóa người nói khỏi transcript (DELETE /api/videos/{videoId}/transcript/speakers/{transcriptSpeakerId})
  const handleDeleteTranscriptSpeaker = async (transcriptSpeakerId: string) => {
    const target = transcriptSpeakers.find((ts) => ts.id === transcriptSpeakerId);
    const tsLabel = target?.label;

    if (videoId && videoId !== "v1" && videoId !== "vid-01") {
      await transcriptSpeakerApi.deleteTranscriptSpeaker(videoId, transcriptSpeakerId);
    }

    setTranscriptSpeakers((prev) => prev.filter((ts) => ts.id !== transcriptSpeakerId));
    setCharacters((prev) =>
      prev.filter((c) => c.id !== transcriptSpeakerId && (tsLabel ? c.id !== tsLabel : true))
    );

    // Chuyển các câu thoại dùng speaker này về 'Chưa gán vai'
    setCues((prev) =>
      prev.map((c) => {
        const cueLabel = c.originalSegment?.transcriptSpeaker?.speakerLabel;
        const matchesThis =
          c.speakerId === transcriptSpeakerId ||
          c.originalSegment?.transcriptSpeaker?.id === transcriptSpeakerId ||
          (tsLabel && (c.speakerId === tsLabel || cueLabel === tsLabel));

        if (matchesThis) {
          return {
            ...c,
            speakerId: undefined,
            originalSegment: c.originalSegment
              ? {
                ...c.originalSegment,
                transcriptSpeaker: {
                  speakerLabel: cueLabel || c.originalSegment.transcriptSpeaker?.speakerLabel || "spk_0",
                  id: null,
                  name: "Chưa gán vai",
                  japaneseName: null,
                  themeColor: "#94a3b8",
                  avatarKey: null,
                  description: c.originalSegment.transcriptSpeaker?.description || null,
                },
              }
              : undefined,
          };
        }
        return c;
      })
    );

    setHasUnsavedChanges(true);
    showToast("✓ Đã xóa người nói. Toàn bộ câu thoại liên quan đã được chuyển về 'Chưa gán vai'.");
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

  const handleAssignSpeaker = async (cueId: string, speakerId?: string) => {
    if (video?.status === "processing") {
      showToast("⏳ Video đang ở trạng thái Processing, tạm khóa gán nhân vật luyện nói.");
      return;
    }

    const assignedChar = characters.find((ch) => ch.id === speakerId || (ch as any).speakerId === speakerId);

    setCues((prev) => {
      const next = prev.map((c) => {
        if (c.id === cueId) {
          return {
            ...c,
            speakerId,
            originalSegment: c.originalSegment
              ? {
                ...c.originalSegment,
                transcriptSpeaker: assignedChar
                  ? {
                    speakerLabel: ((assignedChar as any).label || c.originalSegment.transcriptSpeaker?.speakerLabel || "spk_0") as string,
                    id: assignedChar.id,
                    name: assignedChar.name || null,
                    japaneseName: assignedChar.japaneseName || null,
                    themeColor: assignedChar.badgeColor || null,
                    avatarKey: assignedChar.avatarUrl || null,
                    description: c.originalSegment.transcriptSpeaker?.description || null,
                  }
                  : {
                    speakerLabel: (c.originalSegment.transcriptSpeaker?.speakerLabel || "spk_0") as string,
                    id: null,
                    name: "Chưa gán vai",
                    japaneseName: null,
                    themeColor: "#94a3b8",
                    avatarKey: null,
                    description: null,
                  },
              }
              : undefined,
          };
        }
        return c;
      });

      if (typeof window !== "undefined" && videoId) {
        try {
          localStorage.setItem(`curator_cues_${videoId}`, JSON.stringify(next));
        } catch (_) { }
      }

      return next;
    });

    setHasUnsavedChanges(true);

    const targetIndex = cues.findIndex((c) => c.id === cueId);
    const targetCue = targetIndex !== -1 ? cues[targetIndex] : undefined;
    if (assignedChar) {
      showToast(`✓ Đã gán vai câu này cho "${assignedChar.name}"!`);
    } else {
      showToast("Đã chuyển câu thoại về trạng thái 'Chưa gán vai'.");
    }

    // Cập nhật nhân vật của segment qua PUT /api/videos/{videoId}/transcript/segments/{segmentId}
    if (videoId && videoId !== "v1" && videoId !== "vid-01" && targetCue) {
      const segmentId = targetCue.originalSegment?.id || cueId;
      const matchedTs = transcriptSpeakers.find(
        (ts) =>
          ts.id === assignedChar?.id ||
          ts.id === speakerId ||
          (assignedChar &&
            (assignedChar as any).speakerId &&
            ts.speakerId === (assignedChar as any).speakerId)
      );
      const sysId = (assignedChar as any)?.speakerId || matchedTs?.speakerId || matchedTs?.speaker?.id;
      const tsId = matchedTs?.id || assignedChar?.id;

      const candidateIds: (string | null)[] = [];
      if (sysId && UUID_REGEX.test(sysId)) candidateIds.push(sysId);
      if (tsId && UUID_REGEX.test(tsId) && !candidateIds.includes(tsId)) {
        candidateIds.push(tsId);
      }
      if (speakerId && UUID_REGEX.test(speakerId) && !candidateIds.includes(speakerId)) {
        candidateIds.push(speakerId);
      }
      if (candidateIds.length === 0) {
        candidateIds.push(null);
      }

      const saveErr = await persistSegmentViaPut({
        segmentId,
        cueData: { ...targetCue, speakerId },
        sequence: targetCue.originalSegment?.sequence || targetIndex + 1,
        candidateSpeakerIds: candidateIds,
        allowSpeakerFallback: false,
      });

      if (saveErr) {
        console.warn("[handleAssignSpeaker] Lỗi cập nhật speaker segment:", saveErr);
        showToast(`⚠️ Không thể lưu nhân vật: ${saveErr}`);
      }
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
    if (video.status === "importing" || video.status === "moderating") {
      showToast("⚠️ Video đang trong quá trình nhập hoặc kiểm duyệt nội dung, tạm thời không thể thao tác.");
      return;
    }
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

  // ─── Render: Locked While Importing / Moderating ──────────────────────────

  if (video.status === "importing" || video.status === "moderating") {
    const isImporting = video.status === "importing";
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] p-6 text-center">
        <div
          className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-4 ${
            isImporting
              ? "bg-sky-500/10 text-sky-500"
              : "bg-indigo-500/10 text-indigo-500"
          }`}
        >
          <Lock className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-slate-800 dark:text-white mb-2">
          {isImporting
            ? "Video đang được nhập từ YouTube"
            : "Video đang được kiểm duyệt nội dung"}
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mb-6">
          Video 「{video.title}」 hiện đang ở trạng thái{" "}
          <span className="font-semibold text-slate-700 dark:text-slate-200">
            {isImporting ? "Importing" : "Moderating"}
          </span>
          . Curator chỉ có thể thao tác sau khi video hoàn tất bước này và chuyển sang trạng thái chờ kiểm định (Pending).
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
      {/* ── Video Header & Learner Info Banner Component ── */}
      <VideoHeaderBanner
        video={video}
        returnTo={safeReturnTo}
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
            playerControllerRef={playerControllerRef}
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
            onRefreshSource={handleRefreshVideoSource}
            onExternalTimeUpdate={(t) => setCurrentTime(t)}
            onExternalDurationChange={(d) => setDuration(d)}
            onExternalPlayStateChange={(playing) => setIsPlaying(playing)}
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

          {/* 3b. Mô tả chi tiết video (dưới phụ đề, đồng bộ với trang Watch) */}
          <VideoDescriptionCard description={video.description} />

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
              <Users className="w-3.5 h-3.5 text-[#5B8267] dark:text-[#b5dec0]" />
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
                  ? "bg-white dark:bg-[#1c2630] text-[#5B8267] dark:text-[#b5dec0] shadow-xs border border-[#5B8267]/30 dark:border-[#7da78c]/45 cursor-pointer"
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
              <Edit3 className="w-3.5 h-3.5 text-[#5B8267] dark:text-[#b5dec0]" />
              <span>Chỉnh sửa từng bước</span>
              {stepEditingCue ? (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-[#5B8267]/15 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#b5dec0] border border-[#5B8267]/30 dark:border-[#7da78c]/45">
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
                characters={filterableCharactersWithCounts}
                charactersWithCounts={filterableCharactersWithCounts}
                selectedSpeakerFilter={selectedSpeakerFilter}
                totalCuesCount={cues.length}
                onSelectSpeakerFilter={(filterId) => {
                  setSelectedSpeakerFilter(filterId);
                  if (filterId === "all") {
                    setFilterOnlyLowConfidence(false);
                  }
                }}
                filterOnlyLowConfidence={filterOnlyLowConfidence}
                lowConfidenceCuesCount={lowConfidenceCuesCount}
                lowConfidenceThreshold={lowConfidenceThreshold}
                onToggleLowConfidenceFilter={() =>
                  setFilterOnlyLowConfidence((prev) => !prev)
                }
                onOpenCharManagementModal={() => handleOpenCharManagementModal()}
                videoStatus={video?.status}
                isTranscriptReviewed={video?.isTranscriptReviewed}
                onMarkTranscriptReviewed={handleOpenMarkReviewedModal}
                isMarkingReviewed={isMarkingReviewed}
                isGeneratingTranscript={isGeneratingTranscript}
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
                filterOnlyLowConfidence={filterOnlyLowConfidence}
                lowConfidenceThreshold={lowConfidenceThreshold}
                onChangeLowConfidenceThreshold={(nextThreshold) => {
                  const clamped = Math.min(
                    MAX_CONFIDENCE_THRESHOLD,
                    Math.max(MIN_CONFIDENCE_THRESHOLD, nextThreshold)
                  );
                  setLowConfidenceThreshold(Math.round(clamped * 100) / 100);
                }}
                approvedLearningUnitsCount={approvedLearningUnitsCount}
                isReadOnly={video?.status === "archived"}
                isProcessing={video?.status === "processing"}
                isReviewed={video?.status === "processing" && Boolean(video?.isTranscriptReviewed)}
                isTranscriptReviewed={video?.isTranscriptReviewed}
                videoStatus={video?.status}
                isGeneratingTranscript={isGeneratingTranscript}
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
                onSplitCue={(cue, seq) => {
                  if (video?.status === "archived") {
                    showToast("🔒 Video đã lưu trữ. Không thể tách phân đoạn nữa!");
                    return;
                  }
                  if (video?.status === "processing" && video?.isTranscriptReviewed) {
                    showToast("🔒 Video đã được xác nhận kiểm định trong trạng thái Processing. Không thể tách phân đoạn nữa!");
                    return;
                  }
                  setSplittingCue({ cue, sequence: seq });
                }}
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
                  setFilterOnlyLowConfidence(false);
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
                initialStep={stepEditingInitialStep}
                totalCues={cues.length}
                allCues={cues}
                characters={characters}
                currentVideoTime={currentTime}
                videoDurationSeconds={duration > 0 ? duration : (video?.durationSeconds || 0)}
                isProcessing={video?.status === "processing"}
                videoStatus={video?.status}
                onSeekTo={seekTo}
                onSaveCue={handleSaveStepEditCue}
                onLearningUnitsChange={(targetCueId, nextLus) => {
                  const updateCueLus = (c: SubtitleCue): SubtitleCue =>
                    c.id === targetCueId
                      ? {
                          ...c,
                          learningUnits: nextLus,
                          isLearningUnit: nextLus.length > 0,
                          originalSegment: c.originalSegment
                            ? {
                                ...c.originalSegment,
                                learningUnits: nextLus,
                              }
                            : undefined,
                        }
                      : c;

                  setCues((prev) => {
                    const nextCues = prev.map(updateCueLus);
                    if (typeof window !== "undefined" && videoId) {
                      try {
                        localStorage.setItem(`curator_cues_${videoId}`, JSON.stringify(nextCues));
                      } catch (_) { }
                    }
                    return nextCues;
                  });
                  setStepEditingCue((prev) => (prev ? updateCueLus(prev) : prev));
                  setVideo((prev) =>
                    prev ? { ...prev, cues: prev.cues.map(updateCueLus) } : prev
                  );
                }}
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
          videoStatus={video?.status}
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
          videoDurationSeconds={duration > 0 ? duration : (video?.durationSeconds || 0)}
          videoStatus={video?.status}
          onOpenAssignSpeaker={() => handleOpenCharManagementModal()}
          defaultStartTime={(() => {
            const refCue = createInsertAfterId
              ? cues.find((c) => c.id === createInsertAfterId)
              : cues[cues.length - 1];
            const startSec = refCue ? (Math.round(refCue.endTime * 100) + 1) / 100 : 0;
            return secondsToTimeSpan(startSec);
          })()}
          defaultEndTime={(() => {
            const refCue = createInsertAfterId
              ? cues.find((c) => c.id === createInsertAfterId)
              : cues[cues.length - 1];
            const startSec = refCue ? (Math.round(refCue.endTime * 100) + 1) / 100 : 0;
            const maxDur = duration > 0 ? duration : (video?.durationSeconds || 0);
            const endSec = maxDur > 0 && startSec < maxDur ? Math.min(startSec + 3, maxDur) : startSec + 3;
            return secondsToTimeSpan(endSec);
          })()}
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

      {/* ── Transcript Speaker Modal (Phân vai & Gán nhân vật AWS Transcribe) ── */}
      <TranscriptSpeakerModal
        isOpen={isCharModalOpen}
        onClose={() => setIsCharModalOpen(false)}
        transcriptSpeakers={transcriptSpeakers}
        systemSpeakers={systemSpeakers}
        cueCountsBySpeakerKey={cueCountsBySpeakerKey}
        onAssignSpeakerToTranscriptSpeaker={handleAssignSpeakerToTranscriptSpeaker}
        onCreateTranscriptSpeaker={handleCreateTranscriptSpeaker}
        onDeleteTranscriptSpeaker={handleDeleteTranscriptSpeaker}
        isProcessing={video?.status === "processing"}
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

      {/* ── Split Segment Modal (Tách Segment theo Snap-to-token và kết thúc vị ngữ) ── */}
      {splittingCue && (
        <SplitSegmentModal
          isOpen={!!splittingCue}
          cue={cues.find((c) => c.id === splittingCue.cue.id) || splittingCue.cue}
          cueSequence={splittingCue.sequence}
          characters={characters}
          onClose={() => setSplittingCue(null)}
          onConfirmSplit={handleConfirmSplitSegment}
          onOpenAssignSpeaker={() => handleOpenCharManagementModal()}
          isProcessing={video?.status === "processing"}
          videoStatus={video?.status}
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
              <div className="p-3 rounded-2xl bg-[#5B8267]/10 dark:bg-[#5B8267]/25 border border-[#5B8267]/25 dark:border-[#7da78c]/45">
                <p className="text-xs font-bold text-[#3d654a] dark:text-[#c7dccd] leading-relaxed">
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
                className="px-5 py-2.5 rounded-xl bg-[#5B8267] hover:bg-[#4a6b54] dark:bg-[#5B8267] dark:hover:bg-[#6b9678] disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-[#5B8267]/25 inline-flex items-center gap-2 transition-all cursor-pointer active:scale-98"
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
