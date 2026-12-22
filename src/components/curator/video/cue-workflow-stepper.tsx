"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { createPortal } from "react-dom";
import {
  Clock,
  Languages,
  FileText,
  User,
  Sparkles,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  Play,
  RotateCcw,
  RefreshCw,
  AlertTriangle,
  Check,
  X,
  Plus,
  ArrowRight,
  ArrowUpDown,
  Info,
  Trash2,
  Layers,
  Tag,
  Network,
  Search,
  Loader2,
  BookOpen,
  Highlighter,
  MousePointerClick,
  Pencil,
  FolderTree,
} from "lucide-react";
import {
  SubtitleCue,
  CharacterSpeaker,
  Bunsetsu,
  Token,
  formatSecondsToTimestamp,
  generateFuriganaHtml,
  katakanaToHiragana,
} from "./types";
import {
  tokenizeJapaneseSegment,
  secondsToTimeSpan,
  timeSpanToSeconds,
  isJapaneseText,
} from "@/services/kuromoji-service";
import { TranscriptBunsetsu, TranscriptItem, TranscriptLearningUnit } from "@/types/curator-transcript";
import { BunsetsuInspectorModal } from "./bunsetsu-inspector-modal";
import {
  knowledgeUnitApi,
  knowledgeMeaningApi,
  learningUnitApi,
  contentKnowledgeCollectionApi,
  knowledgeCollectionApi,
  proficiencyLevelApi,
  videoApi,
} from "@/api";
import { KnowledgeUnitDto } from "@/types/knowledge-unit";
import { KnowledgeMeaningDto } from "@/types/knowledge-meaning";
import { ProficiencyLevelResponse } from "@/types/proficiency-level";
import { formatToJlptLevel } from "@/components/curator/knowledge-unit-view";
import { showTopToast } from "@/lib/toast-helper";

// ── Schema Helpers for Curator mock-transcripts Learning Unit ────────────────
export function getLuExpression(u: TranscriptLearningUnit): string {
  return u.knowledgeUnit?.expression || u.expression || u.tokenSurface || "";
}

export function getLuReading(u: TranscriptLearningUnit): string {
  return u.knowledgeUnit?.reading || u.reading || "";
}

export function getLuMeaning(u: TranscriptLearningUnit): string {
  return u.knowledgeMeaning?.meaning || u.meaningVi || u.meaning || "";
}

export function getLuJapaneseMeaning(u: TranscriptLearningUnit): string {
  return u.knowledgeMeaning?.japaneseMeaning || "";
}

export function getProficiencyLevelName(
  pl: string | ProficiencyLevelResponse | null | undefined,
  levels?: ProficiencyLevelResponse[]
): string {
  if (!pl) return "N3";
  const formatted = formatToJlptLevel(pl, levels);
  if (formatted) return formatted;
  if (typeof pl === "object") {
    return pl.code || pl.name || pl.japaneseName || "N3";
  }
  if (typeof pl === "string") {
    if (levels && levels.length > 0) {
      const found = levels.find(
        (l) =>
          l.id?.toLowerCase() === pl.toLowerCase() ||
          l.code?.toLowerCase() === pl.toLowerCase() ||
          l.name?.toLowerCase() === pl.toLowerCase()
      );
      if (found) {
        return formatToJlptLevel(found, levels) || found.code || found.name || "N3";
      }
    }
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(pl);
    if (!isUuid) {
      return pl;
    }
    return "N3";
  }
  return "N3";
}

export function getLuJlptLevel(
  u: TranscriptLearningUnit,
  proficiencyLevels?: ProficiencyLevelResponse[]
): string {
  const ku = u.knowledgeUnit;
  const pl = ku?.proficiencyLevel || (ku as any)?.proficiencyLevelId || u.jlptLevel;
  return getProficiencyLevelName(pl, proficiencyLevels);
}

export function getLuKnowledgeType(u: TranscriptLearningUnit): string {
  return u.knowledgeUnit?.knowledgeType || u.type || "Word";
}

export function getLuCollectionName(u: TranscriptLearningUnit): string {
  return u.knowledgeUnit?.knowledgeCollection?.name || u.collection || "General Vocabulary";
}

export type StepperStepId = "timestamp" | "japanese" | "vietnamese" | "speaker" | "learning-unit";

interface StepConfig {
  id: StepperStepId;
  stepNumber: number;
  label: string;
  shortTitle: string;
  icon: React.ElementType;
}

const STEPS: StepConfig[] = [
  {
    id: "timestamp",
    stepNumber: 1,
    label: "Mốc thời gian",
    shortTitle: "Thời gian",
    icon: Clock,
  },
  {
    id: "japanese",
    stepNumber: 2,
    label: "Tiếng Nhật",
    shortTitle: "Tiếng Nhật",
    icon: Languages,
  },
  {
    id: "vietnamese",
    stepNumber: 3,
    label: "Bản dịch tiếng Việt",
    shortTitle: "Bản dịch",
    icon: FileText,
  },
  {
    id: "speaker",
    stepNumber: 4,
    label: "Nhân vật",
    shortTitle: "Nhân vật",
    icon: User,
  },
  {
    id: "learning-unit",
    stepNumber: 5,
    label: "Đơn vị học tập & Hoàn thành",
    shortTitle: "Thẩm định",
    icon: Sparkles,
  },
];

export function formatSecondsToXX(seconds: number): string {
  if (isNaN(seconds) || seconds < 0) return "00:00.00";
  const totalCentiseconds = Math.round(seconds * 100);
  const mins = Math.floor(totalCentiseconds / 6000);
  const secs = Math.floor((totalCentiseconds % 6000) / 100);
  const cs = totalCentiseconds % 100;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${String(cs).padStart(2, "0")}`;
}

export function parseXXToSeconds(val: string): number {
  if (!val) return 0;
  const cleaned = val.trim();
  if (cleaned.includes(":")) {
    const parts = cleaned.split(":");
    if (parts.length === 2) {
      const mins = parseFloat(parts[0]) || 0;
      const secs = parseFloat(parts[1]) || 0;
      return mins * 60 + secs;
    }
    if (parts.length === 3) {
      const hrs = parseFloat(parts[0]) || 0;
      const mins = parseFloat(parts[1]) || 0;
      const secs = parseFloat(parts[2]) || 0;
      return hrs * 3600 + mins * 60 + secs;
    }
  }
  return parseFloat(cleaned) || 0;
}

export function getItemRange(it: TranscriptItem): { start: number; end: number } {
  const start = typeof it.startTime === "string" ? timeSpanToSeconds(it.startTime) : ((it as any).startTime || 0);
  const end = typeof it.endTime === "string" ? timeSpanToSeconds(it.endTime) : ((it as any).endTime || 0);
  return { start, end };
}

export interface TokenOverlapError {
  indexA: number;
  indexB: number;
  wordA: string;
  wordB: string;
  timeA: string;
  timeB: string;
  reason: string;
}

interface CueWorkflowStepperProps {
  videoId?: string;
  contentCategoryId?: string;
  contentCategoryName?: string;
  cue: SubtitleCue;
  cueIndex: number;
  initialStep?: StepperStepId;
  totalCues: number;
  allCues?: SubtitleCue[];
  characters: CharacterSpeaker[];
  currentVideoTime: number;
  videoDurationSeconds?: number;
  isProcessing?: boolean;
  videoStatus?: string;
  onSeekTo: (seconds: number) => void;
  onSaveCue: (updatedCue: SubtitleCue) => void;
  onLearningUnitsChange?: (cueId: string, updatedLearningUnits: TranscriptLearningUnit[]) => void;
  onCancel: () => void;
  onOpenAddCharacterModal?: () => void;
  onViewLearningUnitDetail?: (cue: SubtitleCue, lu: TranscriptLearningUnit) => void;
}

export function CueWorkflowStepper({
  videoId,
  contentCategoryId,
  contentCategoryName,
  cue,
  cueIndex,
  initialStep,
  totalCues,
  allCues,
  characters,
  currentVideoTime,
  videoDurationSeconds,
  isProcessing = false,
  videoStatus,
  onSeekTo,
  onSaveCue,
  onLearningUnitsChange,
  onCancel,
  onOpenAddCharacterModal,
  onViewLearningUnitDetail,
}: CueWorkflowStepperProps) {
  const canShowVietnameseSubtitle = videoStatus
    ? videoStatus === "reviewing" || videoStatus === "approved"
    : !isProcessing;
  // Current active step in stepper (Mặc định vào Tiếng Nhật nếu đang trong trạng thái processing)
  const [currentStep, setCurrentStep] = useState<StepperStepId>(() => {
    if (isProcessing) return "japanese";
    return initialStep || "timestamp";
  });

  useEffect(() => {
    if (isProcessing) {
      setCurrentStep("japanese");
    } else if (initialStep) {
      setCurrentStep(initialStep);
    }
  }, [cue.id, initialStep, isProcessing]);

  // Khi đang ở trạng thái Processing, các bước 3, 4, 5 bị khóa hoàn toàn, tự động chuyển về bước Tiếng Nhật
  useEffect(() => {
    if (isProcessing && (currentStep === "vietnamese" || currentStep === "speaker" || currentStep === "learning-unit")) {
      setCurrentStep("japanese");
    }
  }, [isProcessing, currentStep]);

  // Step 1: Timestamps (Internal seconds + String representation in xx:xx)
  const [startTime, setStartTime] = useState<number>(cue.startTime);
  const [endTime, setEndTime] = useState<number>(cue.endTime);
  const [startTimeStr, setStartTimeStr] = useState<string>(() => formatSecondsToXX(cue.startTime));
  const [endTimeStr, setEndTimeStr] = useState<string>(() => formatSecondsToXX(cue.endTime));

  // Step 2: Japanese & Tokenizer
  const [japaneseText, setJapaneseText] = useState<string>(cue.japaneseText);
  const [furiganaHtml, setFuriganaHtml] = useState<string>(cue.furiganaHtml);
  const [bunsetsuList, setBunsetsuList] = useState<Bunsetsu[]>(cue.bunsetsuList);
  const [transcriptItems, setTranscriptItems] = useState<TranscriptItem[]>(cue.transcriptItems || []);
  const [lastTokenizedText, setLastTokenizedText] = useState<string>(() => (cue.japaneseText || "").trim());
  const [isTokenizing, setIsTokenizing] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [tokenizeSuccessMsg, setTokenizeSuccessMsg] = useState<string | null>(null);
  const [tokenizeErrorMsg, setTokenizeErrorMsg] = useState<string | null>(null);
  const [isDependencyModalOpen, setIsDependencyModalOpen] = useState<boolean>(false);
  const tokenizeRequestSeqRef = useRef<number>(0);

  // Step 3: Vietnamese Meaning
  const [vietnameseMeaning, setVietnameseMeaning] = useState<string>(cue.vietnameseMeaning);

  // Step 4: Speaker / Character
  const isUnassignedCharacter = (ch: CharacterSpeaker) => {
    const name = (ch.name || "").trim().toLowerCase();
    return (
      !name ||
      name === "chưa gán vai" ||
      name === "chưa gán" ||
      name === "unassigned" ||
      name.startsWith("spk_")
    );
  };

  const validCharacters = useMemo(() => {
    return (characters || []).filter((ch) => {
      const name = (ch.name || "").trim().toLowerCase();
      return name !== "chưa gán vai" && name !== "chưa gán" && name !== "unassigned";
    });
  }, [characters]);

  const [speakerId, setSpeakerId] = useState<string | undefined>(() => {
    const valid = (characters || []).filter((ch) => {
      const name = (ch.name || "").trim().toLowerCase();
      return name !== "chưa gán vai" && name !== "chưa gán" && name !== "unassigned";
    });
    const cueSpkId =
      cue.speakerId ||
      cue.originalSegment?.transcriptSpeaker?.id ||
      cue.originalSegment?.transcriptSpeaker?.speakerLabel;
    const found = valid.find(
      (c) =>
        c.id === cueSpkId ||
        (c as any).speakerId === cueSpkId ||
        (c as any).label === cueSpkId ||
        c.name === (cue as any).originalSegment?.transcriptSpeaker?.name
    );
    if (found) {
      return found.id;
    }
    if (cueSpkId && valid.some((c) => c.id === cueSpkId)) {
      return cueSpkId;
    }
    return valid.find((c) => !isUnassignedCharacter(c))?.id;
  });
  const [quickAddName, setQuickAddName] = useState<string>("");
  const [isQuickAddingChar, setIsQuickAddingChar] = useState<boolean>(false);

  const selectedSpeaker = useMemo(
    () =>
      characters.find(
        (c) =>
          c.id === speakerId ||
          (c as any).speakerId === speakerId ||
          (c as any).label === speakerId
      ),
    [characters, speakerId]
  );
  const speakerName = selectedSpeaker?.name || cue.originalSegment?.transcriptSpeaker?.name;
  const speakerColor =
    selectedSpeaker?.badgeColor ||
    (selectedSpeaker as any)?.themeColor ||
    cue.originalSegment?.transcriptSpeaker?.themeColor;

  const isSpeakerAssigned =
    speakerName &&
    speakerName !== "Chưa gán vai" &&
    !speakerName.toLowerCase().startsWith("spk_");

  const activeSpeakerColor = isSpeakerAssigned && speakerColor ? speakerColor : null;

  // Step 5: Learning Units (Using mock-transcripts curator data, CRUD support)
  const [learningUnits, setLearningUnits] = useState<TranscriptLearningUnit[]>(() => {
    if (cue.learningUnits && cue.learningUnits.length > 0) {
      return cue.learningUnits;
    }
    if (cue.originalSegment?.learningUnits && cue.originalSegment.learningUnits.length > 0) {
      return cue.originalSegment.learningUnits;
    }
    return [];
  });

  // Cached proficiency levels list from API
  const [proficiencyLevels, setProficiencyLevels] = useState<ProficiencyLevelResponse[]>([]);

  useEffect(() => {
    let isMounted = true;
    proficiencyLevelApi
      .getAll()
      .then((levels) => {
        if (isMounted && Array.isArray(levels)) {
          setProficiencyLevels(levels);
        }
      })
      .catch((err) => {
        console.warn("Không thể tải danh sách cấp độ năng lực:", err);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  // State for adding a new Learning Unit via Hierarchical Pipeline: Content Category -> Collection -> KU -> Meaning
  const [isAddingLu, setIsAddingLu] = useState<boolean>(false);
  const [collectionsList, setCollectionsList] = useState<
    Array<{ id: string; name: string; code?: string; type?: string; priority?: number }>
  >([]);
  const [isLoadingCollections, setIsLoadingCollections] = useState<boolean>(false);
  const [selectedCollectionId, setSelectedCollectionId] = useState<string | null>(null);
  const [collectionSearchTerm, setCollectionSearchTerm] = useState<string>("");
  const [kuSearchTerm, setKuSearchTerm] = useState<string>("");
  const [kuList, setKuList] = useState<KnowledgeUnitDto[]>([]);
  const [isLoadingKu, setIsLoadingKu] = useState<boolean>(false);
  const [selectedKu, setSelectedKu] = useState<KnowledgeUnitDto | null>(null);
  const [meaningsList, setMeaningsList] = useState<KnowledgeMeaningDto[]>([]);
  const [isLoadingMeanings, setIsLoadingMeanings] = useState<boolean>(false);
  const [selectedMeaningId, setSelectedMeaningId] = useState<string | null>(null);
  const [isSubmittingLu, setIsSubmittingLu] = useState<boolean>(false);
  const [addLuError, setAddLuError] = useState<string | null>(null);
  const [editingLuId, setEditingLuId] = useState<string | null>(null);
  const [deletingLuId, setDeletingLuId] = useState<string | null>(null);
  const [confirmDeleteLu, setConfirmDeleteLu] = useState<TranscriptLearningUnit | null>(null);
  const [isMounted, setIsMounted] = useState<boolean>(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const showToast = (msg: string) => {
    showTopToast(msg);
  };

  const selectedCollection = useMemo(
    () => collectionsList.find((c) => c.id === selectedCollectionId) || null,
    [collectionsList, selectedCollectionId]
  );

  const filteredCollections = useMemo(() => {
    if (!collectionSearchTerm.trim()) return collectionsList;
    const term = collectionSearchTerm.toLowerCase();
    return collectionsList.filter(
      (c) =>
        c.name.toLowerCase().includes(term) ||
        (c.code && c.code.toLowerCase().includes(term))
    );
  }, [collectionsList, collectionSearchTerm]);

  // Character-level text highlight & Token range states
  const [selectedCharStart, setSelectedCharStart] = useState<number>(0);
  const [selectedCharEnd, setSelectedCharEnd] = useState<number>(0);
  const [selectedStartIndex, setSelectedStartIndex] = useState<number>(0);
  const [selectedEndIndex, setSelectedEndIndex] = useState<number>(0);
  const isDraggingChar = useRef<boolean>(false);
  const dragStartChar = useRef<number>(0);
  const textHighlightContainerRef = useRef<HTMLDivElement>(null);

  // Sync state when switching to a different cue
  useEffect(() => {
    setStartTime(cue.startTime);
    setEndTime(cue.endTime);
    setStartTimeStr(formatSecondsToXX(cue.startTime));
    setEndTimeStr(formatSecondsToXX(cue.endTime));
    setJapaneseText(cue.japaneseText);
    setFuriganaHtml(cue.furiganaHtml);
    setBunsetsuList(cue.bunsetsuList);
    setTranscriptItems(cue.transcriptItems || []);
    setLastTokenizedText((cue.japaneseText || "").trim());
    setTokenizeErrorMsg(null);
    setTokenizeSuccessMsg(null);
    setVietnameseMeaning(cue.vietnameseMeaning);
    const cueSpkId =
      cue.speakerId ||
      cue.originalSegment?.transcriptSpeaker?.id ||
      cue.originalSegment?.transcriptSpeaker?.speakerLabel;
    const initialSpeaker =
      cueSpkId && validCharacters.some((c) => c.id === cueSpkId)
        ? cueSpkId
        : validCharacters[0]?.id;
    setSpeakerId(initialSpeaker);

    const initialLus = Array.isArray(cue.learningUnits)
      ? cue.learningUnits
      : Array.isArray(cue.originalSegment?.learningUnits)
        ? cue.originalSegment.learningUnits
        : [];
    setLearningUnits(initialLus);
    setIsAddingLu(false);
    setCurrentStep("timestamp");
  }, [cue.id]);

  // Đồng bộ speaker fallback khi danh sách nhân vật vừa được nạp xong
  useEffect(() => {
    if (!speakerId && validCharacters.length > 0) {
      const cueSpkId =
        cue.speakerId ||
        cue.originalSegment?.transcriptSpeaker?.id ||
        cue.originalSegment?.transcriptSpeaker?.speakerLabel;
      const initialSpeaker =
        cueSpkId && validCharacters.some((c) => c.id === cueSpkId)
          ? cueSpkId
          : validCharacters[0]?.id;
      setSpeakerId(initialSpeaker);
    }
  }, [validCharacters, speakerId, cue.speakerId, cue.originalSegment]);

  // Đồng bộ danh sách Learning Units khi parent cập nhật chi tiết segment mới nhất từ API
  useEffect(() => {
    if (Array.isArray(cue.learningUnits)) {
      setLearningUnits(cue.learningUnits);
    }
  }, [cue.learningUnits]);

  // Current Step Index (0-based)
  const currentStepIndex = useMemo(
    () => STEPS.findIndex((s) => s.id === currentStep),
    [currentStep]
  );

  // All tokens flattened from bunsetsuList or transcriptItems
  const allTokens: Token[] = useMemo(() => {
    const fromBunsetsu = bunsetsuList.flatMap((b) => b.tokens);
    if (fromBunsetsu.length > 0) return fromBunsetsu;
    if (transcriptItems && transcriptItems.length > 0) {
      return transcriptItems.map((item) => {
        const surf = item.surface || item.text || "";
        return {
          surface: surf,
          furigana: surf,
          upos: "NOUN",
          pos: "Từ tố",
        };
      });
    }
    return [
      {
        surface: japaneseText || "Nội dung câu",
        furigana: japaneseText || "",
        upos: "NOUN",
        pos: "Từ tố",
      },
    ];
  }, [bunsetsuList, transcriptItems, japaneseText]);

  const totalTokens = allTokens.length;

  const charArray = useMemo(() => Array.from(japaneseText || ""), [japaneseText]);

  // Selected highlighted substring in japaneseText
  const selectedHighlightedText = useMemo(() => {
    if (selectedCharEnd <= selectedCharStart) return "";
    return charArray.slice(selectedCharStart, selectedCharEnd).join("");
  }, [charArray, selectedCharStart, selectedCharEnd]);

  // Danh sách Knowledge Units liên quan đến ký tự/cụm từ đã bôi đen hoặc từ khóa tìm kiếm
  const displayKuList = useMemo(() => {
    const highlighted = selectedHighlightedText.trim().toLowerCase();
    const searchQ = kuSearchTerm.trim().toLowerCase();
    if (!highlighted && !searchQ) return [];

    if (highlighted) {
      const highlightedHira = katakanaToHiragana(highlighted);
      const getMatchRank = (ku: KnowledgeUnitDto): number | null => {
        const expr = (ku.expression || "").trim().toLowerCase();
        const reading = (ku.reading || "").trim().toLowerCase();
        if (!expr && !reading) return null;

        const exprHira = katakanaToHiragana(expr);
        const readingHira = katakanaToHiragana(reading);

        if (searchQ && searchQ !== highlighted) {
          const searchHira = katakanaToHiragana(searchQ);
          const matchesSearch =
            expr.includes(searchQ) ||
            reading.includes(searchQ) ||
            exprHira.includes(searchHira) ||
            readingHira.includes(searchHira);
          if (!matchesSearch) return null;
        }

        // 0: Khớp chính xác biểu thức hoặc cách đọc
        if (expr && (expr === highlighted || exprHira === highlightedHira)) return 0;
        if (reading && (reading === highlighted || readingHira === highlightedHira)) return 1;

        // 2: Biểu thức bắt đầu bằng chuỗi bôi đen (ví dụ bôi "停" -> "停滞")
        if (expr && (expr.startsWith(highlighted) || exprHira.startsWith(highlightedHira))) return 2;

        // 3: Biểu thức hoặc cách đọc chứa chuỗi bôi đen (ví dụ bôi "滞" -> "停滞")
        if (
          (expr && (expr.includes(highlighted) || exprHira.includes(highlightedHira))) ||
          (reading && (reading.includes(highlighted) || readingHira.includes(highlightedHira)))
        ) {
          return 3;
        }

        // 4: Đoạn bôi đen chứa biểu thức hoặc cách đọc của đơn vị tri thức (ví dụ bôi "停滞する" -> "停滞")
        if (
          (expr && (highlighted.includes(expr) || highlightedHira.includes(exprHira))) ||
          (reading && (highlighted.includes(reading) || highlightedHira.includes(readingHira)))
        ) {
          return 4;
        }

        return null;
      };

      return kuList
        .map((ku) => ({ ku, rank: getMatchRank(ku) }))
        .filter((item): item is { ku: KnowledgeUnitDto; rank: number } => item.rank !== null)
        .sort((a, b) => {
          if (a.rank !== b.rank) return a.rank - b.rank;
          // Cùng hạng: ưu tiên biểu thức gần độ dài với phần bôi đen (nhưng vẫn ưu tiên từ dài hơn khi tách từ trong cụm dài)
          if (a.rank === 4) {
            return (b.ku.expression || "").length - (a.ku.expression || "").length;
          }
          return (a.ku.expression || "").length - (b.ku.expression || "").length;
        })
        .map((item) => item.ku);
    }

    const searchHira = katakanaToHiragana(searchQ);
    return kuList.filter((ku) => {
      const expr = (ku.expression || "").trim().toLowerCase();
      const reading = (ku.reading || "").trim().toLowerCase();
      if (!expr && !reading) return false;
      const exprHira = katakanaToHiragana(expr);
      const readingHira = katakanaToHiragana(reading);
      return (
        expr.includes(searchQ) ||
        reading.includes(searchQ) ||
        exprHira.includes(searchHira) ||
        readingHira.includes(searchHira)
      );
    });
  }, [kuList, selectedHighlightedText, kuSearchTerm]);

  // 1. Fetch Content-Knowledge-Collections belonging to this video's Content Category
  useEffect(() => {
    if (!isAddingLu) return;
    let isMounted = true;
    setIsLoadingCollections(true);

    const fetchFallback = (mounted: boolean) => {
      knowledgeCollectionApi
        .getKnowledgeCollections({ active: "true", pageSize: 50 })
        .then((res) => {
          if (!mounted) return;
          const mapped = (res?.items || []).map((i) => ({
            id: i.id,
            name: i.name || "Bộ sưu tập",
            code: i.code || undefined,
            type: (i as any).type || undefined,
          }));
          setCollectionsList(mapped);
          if (mapped.length === 1 && !selectedCollectionId) {
            setSelectedCollectionId(mapped[0].id);
          }
        })
        .catch((err) => {
          if (!mounted) return;
          console.warn("Lỗi tải Knowledge Collections fallback:", err);
          setCollectionsList([]);
        })
        .finally(() => {
          if (mounted) setIsLoadingCollections(false);
        });
    };

    if (contentCategoryId) {
      contentKnowledgeCollectionApi
        .getContentKnowledgeCollections({
          contentCategoryId,
          active: "true",
          pageSize: 100,
        })
        .then((res) => {
          if (!isMounted) return;
          const items = res?.items || [];
          if (items.length > 0) {
            const mapped = items.map((i) => ({
              id: i.knowledgeCollectionId,
              name: i.knowledgeCollectionName || "Bộ sưu tập",
              code: i.knowledgeCollectionCode || undefined,
              type: i.knowledgeCollectionType || undefined,
              priority: i.priority,
            }));
            setCollectionsList(mapped);
            if (mapped.length === 1 && !selectedCollectionId) {
              setSelectedCollectionId(mapped[0].id);
            }
          } else {
            fetchFallback(isMounted);
          }
        })
        .catch((err) => {
          if (!isMounted) return;
          console.warn("Lỗi tải Content-Knowledge-Collections:", err);
          fetchFallback(isMounted);
        })
        .finally(() => {
          if (isMounted) setIsLoadingCollections(false);
        });
    } else {
      fetchFallback(isMounted);
    }

    return () => {
      isMounted = false;
    };
  }, [isAddingLu, contentCategoryId]);

  // 2. Fetch active Knowledge Units strictly belonging to selected Knowledge Collection
  useEffect(() => {
    const highlightedQuery = selectedHighlightedText.trim();
    const typedQuery = kuSearchTerm.trim();
    const targetQuery = typedQuery || highlightedQuery;
    if (!isAddingLu || !selectedCollectionId || !targetQuery) {
      if (!selectedCollectionId || !targetQuery) {
        setKuList([]);
      }
      return;
    }
    let isMounted = true;
    setIsLoadingKu(true);
    setAddLuError(null);

    const timer = setTimeout(() => {
      // Nếu người dùng bôi đen cụm dài (vd: "停滞する", "雨が続き"), tìm thêm theo các cụm Kanji bên trong
      const queries = new Set<string>([targetQuery]);
      if (highlightedQuery && Array.from(highlightedQuery).length >= 2) {
        const kanjiMatches = highlightedQuery.match(/[\u4E00-\u9FAF\u3400-\u4DBF]+/g) || [];
        for (const k of kanjiMatches) {
          if (k && k !== targetQuery && queries.size < 4) {
            queries.add(k);
          }
        }
      }

      Promise.all(
        Array.from(queries).map((q) =>
          knowledgeUnitApi
            .getKnowledgeUnits({
              knowledgeCollectionId: selectedCollectionId,
              active: "true",
              searchTerm: q,
              pageSize: 50,
            })
            .catch(() => null)
        )
      )
        .then((responses) => {
          if (!isMounted) return;
          const mergedMap = new Map<string, KnowledgeUnitDto>();
          for (const res of responses) {
            for (const item of res?.items || []) {
              if (item?.id && !mergedMap.has(item.id)) {
                mergedMap.set(item.id, item);
              }
            }
          }
          setKuList(Array.from(mergedMap.values()));
        })
        .catch((err) => {
          if (!isMounted) return;
          console.warn("Lỗi khi tải danh sách Knowledge Units:", err);
          setKuList([]);
        })
        .finally(() => {
          if (isMounted) setIsLoadingKu(false);
        });
    }, 250);

    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [isAddingLu, selectedCollectionId, kuSearchTerm, selectedHighlightedText]);

  // Fetch meanings when a Knowledge Unit is selected
  useEffect(() => {
    if (!selectedKu) {
      setMeaningsList([]);
      setSelectedMeaningId(null);
      return;
    }
    let isMounted = true;
    setIsLoadingMeanings(true);
    knowledgeMeaningApi
      .getKnowledgeMeanings({ knowledgeUnitId: selectedKu.id })
      .then((res) => {
        if (!isMounted) return;
        const list = Array.isArray(res) ? res : [];
        setMeaningsList(list);
        if (list.length > 0) {
          setSelectedMeaningId(list[0].id);
        } else {
          setSelectedMeaningId(null);
        }
      })
      .catch((err) => {
        if (!isMounted) return;
        console.warn("Lỗi khi tải danh sách meanings:", err);
        setMeaningsList([]);
        setSelectedMeaningId(null);
      })
      .finally(() => {
        if (isMounted) setIsLoadingMeanings(false);
      });

    return () => {
      isMounted = false;
    };
  }, [selectedKu]);

  // Map token boundaries to character offsets in japaneseText
  const tokenOffsets = useMemo(() => {
    const offsets: { tokenIndex: number; charStart: number; charEnd: number; surface: string }[] = [];
    let currentPos = 0;
    const text = japaneseText || "";

    for (let i = 0; i < allTokens.length; i++) {
      const surface = allTokens[i].surface || "";
      if (!surface) continue;

      const foundIdx = text.indexOf(surface, currentPos);
      if (foundIdx !== -1) {
        offsets.push({
          tokenIndex: i,
          charStart: foundIdx,
          charEnd: foundIdx + surface.length,
          surface,
        });
        currentPos = foundIdx + surface.length;
      } else {
        offsets.push({
          tokenIndex: i,
          charStart: currentPos,
          charEnd: currentPos + surface.length,
          surface,
        });
        currentPos += surface.length;
      }
    }
    return offsets;
  }, [allTokens, japaneseText]);

  // Helper mapping character range [charStart, charEnd] -> [startTokenIndex, endTokenIndex]
  const mapCharRangeToTokenRange = (
    cStart: number,
    cEnd: number,
    offsets: { tokenIndex: number; charStart: number; charEnd: number; surface: string }[]
  ): { startTokenIndex: number; endTokenIndex: number } => {
    if (offsets.length === 0) return { startTokenIndex: 0, endTokenIndex: 0 };

    let startTok = offsets[0].tokenIndex;
    for (let i = 0; i < offsets.length; i++) {
      if (cStart >= offsets[i].charStart && cStart < offsets[i].charEnd) {
        startTok = offsets[i].tokenIndex;
        break;
      }
      if (offsets[i].charStart > cStart) {
        startTok = offsets[i].tokenIndex;
        break;
      }
    }

    const lastCharIdx = Math.max(cStart, cEnd - 1);
    let endTok = offsets[offsets.length - 1].tokenIndex;
    for (let i = offsets.length - 1; i >= 0; i--) {
      if (lastCharIdx >= offsets[i].charStart && lastCharIdx < offsets[i].charEnd) {
        endTok = offsets[i].tokenIndex;
        break;
      }
      if (offsets[i].charEnd <= lastCharIdx) {
        endTok = offsets[i].tokenIndex;
        break;
      }
    }

    if (startTok > endTok) {
      endTok = startTok;
    }

    return { startTokenIndex: startTok, endTokenIndex: endTok };
  };

  // Helper applying character selection and synchronizing tokens + search term
  const applyCharacterSelection = (
    start: number,
    end: number,
    isFromKuSelect: boolean = false
  ) => {
    const text = japaneseText || "";
    if (!text) return;
    const clampedStart = Math.max(0, Math.min(start, text.length));
    const clampedEnd = Math.max(clampedStart, Math.min(end, text.length));

    if (clampedStart === clampedEnd) return;

    setSelectedCharStart(clampedStart);
    setSelectedCharEnd(clampedEnd);

    const selectedSub = text.slice(clampedStart, clampedEnd).trim();
    if (selectedSub) {
      setKuSearchTerm(selectedSub);
    }

    if (!isFromKuSelect) {
      setSelectedKu(null);
      setSelectedMeaningId(null);
    }

    const { startTokenIndex: sTok, endTokenIndex: eTok } = mapCharRangeToTokenRange(
      clampedStart,
      clampedEnd,
      tokenOffsets
    );
    setSelectedStartIndex(sTok);
    setSelectedEndIndex(eTok);
  };

  // Khi chọn một Đơn vị tri thức, tự động phát hiện số lượng token tương ứng để set vị trí chính xác
  const handleSelectKu = (ku: KnowledgeUnitDto) => {
    setSelectedKu(ku);
    const expr = (ku.expression || "").trim();
    if (!expr) return;

    const text = japaneseText || "";
    // 1. Ưu tiên vị trí chứa hoặc chồng lên vùng ký tự đang bôi đen hiện tại
    let foundIdx = -1;
    let searchFrom = 0;
    while (searchFrom <= text.length) {
      const idx = text.indexOf(expr, searchFrom);
      if (idx === -1) break;
      const exprEnd = idx + expr.length;
      if (idx < selectedCharEnd && exprEnd > selectedCharStart) {
        foundIdx = idx;
        break;
      }
      searchFrom = idx + 1;
    }
    if (foundIdx === -1) {
      foundIdx = text.indexOf(expr, selectedCharStart);
    }
    if (foundIdx === -1) {
      foundIdx = text.indexOf(expr);
    }

    if (foundIdx !== -1) {
      applyCharacterSelection(foundIdx, foundIdx + expr.length, true);
    } else {
      // 2. Nếu không tìm thấy chính xác trong chuỗi ký tự, tìm qua token surfaces
      for (let s = 0; s < tokenOffsets.length; s++) {
        let acc = "";
        for (let e = s; e < tokenOffsets.length; e++) {
          acc += tokenOffsets[e].surface || "";
          if (acc === expr) {
            applyCharacterSelection(tokenOffsets[s].charStart, tokenOffsets[e].charEnd, true);
            return;
          }
        }
      }
    }
  };

  // Global mouseup để kết thúc kéo chuột
  useEffect(() => {
    const handleGlobalMouseUp = () => {
      isDraggingChar.current = false;
    };
    window.addEventListener("mouseup", handleGlobalMouseUp);
    return () => {
      window.removeEventListener("mouseup", handleGlobalMouseUp);
    };
  }, []);

  // Giải quyết vị trí ký tự gần nhất từ tọa độ chuột (bảo đảm bôi đen liền mạch từ đầu đến cuối dù kéo ra mép)
  const resolveCharIdxFromPoint = (clientX: number, clientY: number): number | null => {
    const container = textHighlightContainerRef.current;
    if (!container) return null;
    const nodes = Array.from(container.querySelectorAll<HTMLElement>("[data-char-idx]"));
    if (nodes.length === 0) return null;

    let bestIdx: number | null = null;
    let bestScore = Infinity;

    for (const el of nodes) {
      const rawIdx = el.getAttribute("data-char-idx");
      if (rawIdx === null) continue;
      const idx = Number(rawIdx);
      if (Number.isNaN(idx)) continue;

      const rect = el.getBoundingClientRect();
      if (
        clientX >= rect.left &&
        clientX <= rect.right &&
        clientY >= rect.top &&
        clientY <= rect.bottom
      ) {
        return idx;
      }

      const dx =
        clientX < rect.left ? rect.left - clientX : clientX > rect.right ? clientX - rect.right : 0;
      const dy =
        clientY < rect.top ? rect.top - clientY : clientY > rect.bottom ? clientY - rect.bottom : 0;
      const score = dy * 1000 + dx;
      if (score < bestScore) {
        bestScore = score;
        bestIdx = idx;
      }
    }

    return bestIdx;
  };

  const handleContainerMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDraggingChar.current) return;
    const targetEl = (e.target as HTMLElement | null)?.closest<HTMLElement>("[data-char-idx]");
    const charIdx = targetEl
      ? Number(targetEl.getAttribute("data-char-idx"))
      : resolveCharIdxFromPoint(e.clientX, e.clientY);
    if (charIdx === null || Number.isNaN(charIdx)) return;

    const start = Math.min(dragStartChar.current, charIdx);
    const end = Math.max(dragStartChar.current, charIdx) + 1;
    applyCharacterSelection(start, end);
  };

  const handleContainerMouseUp = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDraggingChar.current) return;
    const targetEl = (e.target as HTMLElement | null)?.closest<HTMLElement>("[data-char-idx]");
    const charIdx = targetEl
      ? Number(targetEl.getAttribute("data-char-idx"))
      : resolveCharIdxFromPoint(e.clientX, e.clientY);
    if (charIdx !== null && !Number.isNaN(charIdx)) {
      const start = Math.min(dragStartChar.current, charIdx);
      const end = Math.max(dragStartChar.current, charIdx) + 1;
      applyCharacterSelection(start, end);
    }
    isDraggingChar.current = false;
  };

  const handleCharMouseDown = (charIdx: number) => {
    if (typeof window !== "undefined") {
      window.getSelection()?.removeAllRanges();
    }
    isDraggingChar.current = true;
    dragStartChar.current = charIdx;
    applyCharacterSelection(charIdx, charIdx + 1);
  };

  const handleCharMouseEnter = (charIdx: number) => {
    if (!isDraggingChar.current) return;
    const start = Math.min(dragStartChar.current, charIdx);
    const end = Math.max(dragStartChar.current, charIdx) + 1;
    applyCharacterSelection(start, end);
  };

  const handleCharMouseUp = (charIdx: number) => {
    if (isDraggingChar.current) {
      const start = Math.min(dragStartChar.current, charIdx);
      const end = Math.max(dragStartChar.current, charIdx) + 1;
      applyCharacterSelection(start, end);
      isDraggingChar.current = false;
    }
  };



  const durationSec = useMemo(
    () => Math.max(0, endTime - startTime),
    [startTime, endTime]
  );

  const currentSpeaker = useMemo(
    () => characters.find((c) => c.id === speakerId),
    [characters, speakerId]
  );


  // Kiểm tra phân đoạn có bị trùng mốc thời gian với phân đoạn khác trong video không
  const cueOverlapError = useMemo(() => {
    if (!allCues || allCues.length === 0) return null;
    const overlapping = allCues.find(
      (c) => c.id !== cue.id && Math.max(startTime, c.startTime) < Math.min(endTime, c.endTime) - 0.05
    );
    if (overlapping) {
      const idx = allCues.indexOf(overlapping) + 1;
      return `Phân đoạn này (${formatSecondsToXX(startTime)} - ${formatSecondsToXX(endTime)}) đang bị trùng thời gian với phân đoạn #${idx} (${formatSecondsToXX(overlapping.startTime)} - ${formatSecondsToXX(overlapping.endTime)})`;
    }
    return null;
  }, [allCues, cue.id, startTime, endTime]);

  // Kiểm tra thời gian kết thúc không được vượt quá thời lượng video
  const endTimeExceedsVideoError = useMemo(() => {
    if (!videoDurationSeconds || videoDurationSeconds <= 0) return null;
    if (Math.round(endTime * 100) > Math.round(videoDurationSeconds * 100)) {
      return `Thời điểm kết thúc (${formatSecondsToXX(endTime)}) không được vượt quá thời lượng video (${formatSecondsToXX(videoDurationSeconds)})!`;
    }
    return null;
  }, [endTime, videoDurationSeconds]);

  const isVietnameseEmpty = useMemo(
    () => canShowVietnameseSubtitle && !vietnameseMeaning.trim(),
    [canShowVietnameseSubtitle, vietnameseMeaning]
  );

  // Flag cấm lưu/chuyển bước khi có lỗi mốc thời gian
  const isInvalidStep1 = useMemo(() => {
    return startTime >= endTime || !!cueOverlapError || !!endTimeExceedsVideoError;
  }, [startTime, endTime, cueOverlapError, endTimeExceedsVideoError]);

  // ── Step 1 Helpers ────────────────────────────────────────────────────────
  const currentIndexInAll = useMemo(() => {
    if (!allCues || allCues.length === 0) return -1;
    return allCues.findIndex((c) => c.id === cue.id);
  }, [allCues, cue.id]);

  const prevCue = useMemo(() => {
    if (!allCues || currentIndexInAll <= 0) return null;
    return allCues[currentIndexInAll - 1];
  }, [allCues, currentIndexInAll]);

  const nextCue = useMemo(() => {
    if (!allCues || currentIndexInAll < 0 || currentIndexInAll >= allCues.length - 1) return null;
    return allCues[currentIndexInAll + 1];
  }, [allCues, currentIndexInAll]);

  const otherCues = useMemo(() => {
    if (!allCues) return [];
    return allCues
      .map((c, index) => ({ cue: c, index: index + 1 }))
      .filter((item) => item.cue.id !== cue.id);
  }, [allCues, cue.id]);

  const [selectedTargetCueId, setSelectedTargetCueId] = useState<string>("");
  const [placementFeedback, setPlacementFeedback] = useState<string | null>(null);

  const projectedIndex = useMemo(() => {
    if (!allCues || allCues.length === 0) return cueIndex;
    const others = allCues.filter((c) => c.id !== cue.id);
    const beforeCount = others.filter((c) => c.startTime <= startTime).length;
    return beforeCount + 1;
  }, [allCues, cue.id, cueIndex, startTime]);

  useEffect(() => {
    if (!selectedTargetCueId && otherCues.length > 0) {
      if (prevCue) setSelectedTargetCueId(prevCue.id);
      else if (nextCue) setSelectedTargetCueId(nextCue.id);
      else setSelectedTargetCueId(otherCues[0].cue.id);
    }
  }, [otherCues, prevCue, nextCue, selectedTargetCueId]);

  const selectedTargetItem = useMemo(() => {
    return otherCues.find((item) => item.cue.id === selectedTargetCueId) || null;
  }, [otherCues, selectedTargetCueId]);

  const handlePlaceBefore = (target: SubtitleCue, targetIdx?: number) => {
    const curDuration = Math.max(0.5, endTime - startTime);
    const newEnd = parseFloat(target.startTime.toFixed(2));
    const newStart = parseFloat(Math.max(0, newEnd - curDuration).toFixed(2));
    setStartTime(newStart);
    setEndTime(newEnd);
    setStartTimeStr(formatSecondsToXX(newStart));
    setEndTimeStr(formatSecondsToXX(newEnd));
    const label = targetIdx ? `#${targetIdx}` : target.japaneseText ? `"${target.japaneseText.slice(0, 15)}..."` : "";
    const others = (allCues || []).filter((c) => c.id !== cue.id);
    const newPos = others.filter((c) => c.startTime <= newStart).length + 1;
    setPlacementFeedback(`Đã căn chỉnh đứng TRƯỚC câu ${label} (${formatSecondsToXX(newStart)} - ${formatSecondsToXX(newEnd)}). Sau khi lưu sẽ dời về vị trí #${newPos}.`);
    onSeekTo(newStart);
  };

  const handlePlaceAfter = (target: SubtitleCue, targetIdx?: number) => {
    const curDuration = Math.max(0.5, endTime - startTime);
    const newStart = parseFloat(target.endTime.toFixed(2));
    const newEnd = parseFloat((newStart + curDuration).toFixed(2));
    setStartTime(newStart);
    setEndTime(newEnd);
    setStartTimeStr(formatSecondsToXX(newStart));
    setEndTimeStr(formatSecondsToXX(newEnd));
    const label = targetIdx ? `#${targetIdx}` : target.japaneseText ? `"${target.japaneseText.slice(0, 15)}..."` : "";
    const others = (allCues || []).filter((c) => c.id !== cue.id);
    const newPos = others.filter((c) => c.startTime <= newStart).length + 1;
    setPlacementFeedback(`Đã căn chỉnh đứng SAU câu ${label} (${formatSecondsToXX(newStart)} - ${formatSecondsToXX(newEnd)}). Sau khi lưu sẽ dời về vị trí #${newPos}.`);
    onSeekTo(newStart);
  };

  const handleApplyPlaceBeforeSelected = () => {
    if (!selectedTargetItem) return;
    handlePlaceBefore(selectedTargetItem.cue, selectedTargetItem.index);
  };

  const handleApplyPlaceAfterSelected = () => {
    if (!selectedTargetItem) return;
    handlePlaceAfter(selectedTargetItem.cue, selectedTargetItem.index);
  };

  const handleSeekCue = () => {
    onSeekTo(startTime);
  };

  const handleStartTimeChange = (val: string) => {
    setStartTimeStr(val);
    const parsed = parseXXToSeconds(val);
    if (!isNaN(parsed) && parsed >= 0) {
      setStartTime(parseFloat(parsed.toFixed(2)));
    }
  };

  const handleEndTimeChange = (val: string) => {
    setEndTimeStr(val);
    const parsed = parseXXToSeconds(val);
    if (!isNaN(parsed) && parsed >= 0) {
      setEndTime(parseFloat(parsed.toFixed(2)));
    }
  };

  const handleBlurStart = () => {
    setStartTimeStr(formatSecondsToXX(startTime));
  };

  const handleBlurEnd = () => {
    setEndTimeStr(formatSecondsToXX(endTime));
  };

  const handleSetStartToCurrentVideo = () => {
    const newStart = Math.max(0, currentVideoTime);
    const rounded = parseFloat(newStart.toFixed(2));
    setStartTime(rounded);
    setStartTimeStr(formatSecondsToXX(rounded));
    if (rounded >= endTime) {
      const newEnd = parseFloat((rounded + 2.5).toFixed(2));
      setEndTime(newEnd);
      setEndTimeStr(formatSecondsToXX(newEnd));
    }
  };

  const handleSetEndToCurrentVideo = () => {
    const newEnd = Math.max(startTime + 0.5, currentVideoTime);
    const rounded = parseFloat(newEnd.toFixed(2));
    setEndTime(rounded);
    setEndTimeStr(formatSecondsToXX(rounded));
  };


  // ── Step 2 Kuromoji Tokenizer ──────────────────────────────────────────────
  const runKuromojiTokenize = async (
    targetText: string,
    showSuccessBanner: boolean
  ): Promise<{
    bunsetsus: Bunsetsu[];
    items: TranscriptItem[];
    furiganaHtml: string;
  } | null> => {
    const trimmed = targetText.trim();
    if (!trimmed) return null;

    setTokenizeErrorMsg(null);
    if (showSuccessBanner) {
      setTokenizeSuccessMsg(null);
    }

    // Validate nếu không phải là chữ Nhật thì không phân rã
    if (!isJapaneseText(trimmed)) {
      setTokenizeErrorMsg(
        "Văn bản không phải là chữ Nhật! Hệ thống chỉ phân rã các câu chứa chữ Nhật (Kanji, Hiragana hoặc Katakana)."
      );
      return null;
    }

    const reqSeq = ++tokenizeRequestSeqRef.current;

    try {
      setIsTokenizing(true);

      const startSpan = secondsToTimeSpan(startTime);
      const endSpan = secondsToTimeSpan(endTime);

      const result = await tokenizeJapaneseSegment(trimmed, startSpan, endSpan);

      // Bỏ qua kết quả cũ nếu người dùng tiếp tục gõ
      if (reqSeq !== tokenizeRequestSeqRef.current) {
        return null;
      }

      const newBunsetsus: Bunsetsu[] = (result.bunsetsus || []).map((b, bIdx) => {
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
          id: b.id || `b-${cue.id}-${bIdx}`,
          surface: b.text,
          tokens,
          head: tokens[0]?.surface || b.text,
          relation,
          relationLabelVi,
        };
      });

      const newFurigana = generateFuriganaHtml(result.bunsetsus) || trimmed;

      setBunsetsuList(newBunsetsus);
      setTranscriptItems(result.items);
      setFuriganaHtml(newFurigana);
      setLastTokenizedText(trimmed);

      if (showSuccessBanner) {
        setTokenizeSuccessMsg(`✓ Đã phân tích thành ${newBunsetsus.length} Bunsetsu & ${result.items.length} Token.`);
        setTimeout(() => setTokenizeSuccessMsg(null), 4000);
      }

      return {
        bunsetsus: newBunsetsus,
        items: result.items,
        furiganaHtml: newFurigana,
      };
    } catch (err: any) {
      if (reqSeq === tokenizeRequestSeqRef.current) {
        console.warn("Lỗi phân tích Kuromoji:", err);
        setTokenizeErrorMsg(err?.message || "Không thể phân rã từ. Vui lòng kiểm tra lại văn bản.");
      }
      return null;
    } finally {
      if (reqSeq === tokenizeRequestSeqRef.current) {
        setIsTokenizing(false);
      }
    }
  };

  const handleRunKuromojiTokenizer = async () => {
    await runKuromojiTokenize(japaneseText, true);
  };

  // Tự động phân rã khi curator sửa văn bản tiếng Nhật (debounce 500ms để xem trước Furigana & Bunsetsu)
  useEffect(() => {
    const trimmed = japaneseText.trim();
    if (!trimmed || trimmed === lastTokenizedText || !isJapaneseText(trimmed)) {
      return;
    }
    const timer = window.setTimeout(() => {
      void runKuromojiTokenize(trimmed, false);
    }, 500);
    return () => window.clearTimeout(timer);
  }, [japaneseText, lastTokenizedText]);

  // ── Step Navigation ────────────────────────────────────────────────────────
  const goToNextStep = async () => {
    if (currentStep === "timestamp" && isInvalidStep1) {
      return;
    }
    if (currentStep === "vietnamese" && isVietnameseEmpty) {
      showTopToast("Vui lòng nhập bản dịch tiếng Việt!", "error");
      return;
    }
    if (isProcessing && currentStep === "japanese") {
      // Đang ở trạng thái Processing thì các bước 3, 4, 5 không thể truy cập
      return;
    }
    if (currentStep === "japanese") {
      const trimmed = japaneseText.trim();
      if (trimmed && trimmed !== lastTokenizedText && isJapaneseText(trimmed)) {
        await runKuromojiTokenize(trimmed, false);
      }
    }
    if (currentStepIndex < STEPS.length - 1) {
      const nextStep = STEPS[currentStepIndex + 1];
      if (isProcessing && (nextStep.id === "vietnamese" || nextStep.id === "speaker" || nextStep.id === "learning-unit")) {
        return;
      }
      setCurrentStep(nextStep.id);
    }
  };

  const goToPrevStep = () => {
    if (currentStepIndex > 0) {
      setCurrentStep(STEPS[currentStepIndex - 1].id);
    }
  };

  // ── Step 5 Learning Unit CRUD Helpers (POST & PUT API) ───
  const handleStartEditLu = (unit: TranscriptLearningUnit) => {
    setEditingLuId(unit.id);
    setIsAddingLu(true);
    setAddLuError(null);

    // 0. Gán lại Bộ sưu tập tri thức nếu có
    const colId = (unit.knowledgeUnit as any)?.knowledgeCollection?.id || (unit as any).knowledgeCollectionId;
    if (colId) {
      setSelectedCollectionId(colId);
    }

    // 1. Gán lại Đơn vị tri thức
    if (unit.knowledgeUnit) {
      const profObj =
        typeof unit.knowledgeUnit.proficiencyLevel === "object" &&
          unit.knowledgeUnit.proficiencyLevel !== null
          ? unit.knowledgeUnit.proficiencyLevel
          : null;
      const profId =
        profObj?.id ||
        (typeof unit.knowledgeUnit.proficiencyLevel === "string"
          ? unit.knowledgeUnit.proficiencyLevel
          : "") ||
        (typeof unit.jlptLevel === "string" ? unit.jlptLevel : "") ||
        "N3";

      setSelectedKu({
        id: unit.knowledgeUnit.id,
        knowledgeCollectionId: colId || "",
        expression: unit.knowledgeUnit.expression || unit.expression || "",
        reading: unit.knowledgeUnit.reading || unit.reading || "",
        knowledgeType: (unit.knowledgeUnit.knowledgeType as any) || unit.type || "Word",
        proficiencyLevelId: profId,
        proficiencyLevel: profObj,
        sourceType: (unit.knowledgeUnit.sourceType as any) || "Defined",
        isActive: true,
      } as any as KnowledgeUnitDto);
      setKuSearchTerm(unit.knowledgeUnit.expression || unit.expression || "");
    } else {
      setSelectedKu(null);
      setKuSearchTerm(unit.expression || unit.tokenSurface || "");
    }

    // 2. Gán nét nghĩa đã dùng
    setSelectedMeaningId(unit.knowledgeMeaning?.id || null);

    // 3. Gán phạm vi token & highlight ký tự
    const sTok = unit.startTokenIndex ?? unit.startIndex ?? 0;
    const eTok = unit.endTokenIndex ?? unit.endIndex ?? sTok;
    setSelectedStartIndex(sTok);
    setSelectedEndIndex(eTok);

    if (tokenOffsets.length > 0) {
      const firstTok = tokenOffsets.find((t) => t.tokenIndex === sTok);
      const lastTok = [...tokenOffsets].reverse().find((t) => t.tokenIndex === eTok);
      if (firstTok && lastTok) {
        setSelectedCharStart(firstTok.charStart);
        setSelectedCharEnd(lastTok.charEnd);
      }
    }
  };

  const findDuplicateLearningUnit = (
    kuId?: string | null,
    expression?: string | null,
    meaningId?: string | null
  ): TranscriptLearningUnit | undefined => {
    const normExpr = (expression || "").trim().toLowerCase();
    return learningUnits.find((u) => {
      if (editingLuId && u.id === editingLuId) return false;
      if (meaningId && u.knowledgeMeaning?.id === meaningId) return true;
      if (kuId && u.knowledgeUnit?.id === kuId) return true;
      if (normExpr) {
        const uExpr = (getLuExpression(u) || u.tokenSurface || "").trim().toLowerCase();
        if (uExpr && uExpr === normExpr) return true;
      }
      return false;
    });
  };

  const duplicateLuError = useMemo(() => {
    if (!selectedKu) return null;
    const dup = findDuplicateLearningUnit(
      selectedKu.id,
      selectedKu.expression,
      selectedMeaningId
    );
    if (!dup) return null;
    const exprLabel = selectedKu.expression || getLuExpression(dup) || "này";
    return `Đã có từ「${exprLabel}」trong phân đoạn này rồi, không thể thêm vào.`;
  }, [selectedKu, selectedMeaningId, learningUnits, editingLuId]);

  const handleSaveLearningUnit = async () => {
    if (!selectedMeaningId || !selectedKu) return;
    if (duplicateLuError) {
      setAddLuError(duplicateLuError);
      return;
    }
    setIsSubmittingLu(true);
    setAddLuError(null);

    const targetMeaning = meaningsList.find((m) => m.id === selectedMeaningId);

    const maxTokenIdx = Math.max(0, totalTokens - 1);
    const safeStartIndex = Math.min(Math.max(0, selectedStartIndex), maxTokenIdx);
    const safeEndIndex = Math.min(Math.max(safeStartIndex, selectedEndIndex), maxTokenIdx);

    const targetSegmentId = cue.originalSegment?.id || cue.id;

    try {
      const profObj =
        selectedKu.proficiencyLevel ||
        proficiencyLevels.find((p) => p.id === selectedKu.proficiencyLevelId) ||
        null;
      const profCode = profObj?.code || profObj?.name || "N3";

      if (editingLuId) {
        // ── PUT /api/videos/{videoId}/transcript/segments/{segmentId}/learning-units/{learningUnitId} ──
        if (videoId && targetSegmentId) {
          await learningUnitApi.updateSegmentLearningUnit(videoId, targetSegmentId, editingLuId, {
            knowledgeMeaningId: selectedMeaningId,
            startTokenIndex: safeStartIndex,
            endTokenIndex: safeEndIndex,
          });
        }

        const nextLus = learningUnits.map((u) => {
          if (u.id === editingLuId) {
            return {
              ...u,
              knowledgeUnit: {
                id: selectedKu.id,
                expression: selectedKu.expression || "",
                reading: selectedKu.reading || "",
                knowledgeType: selectedKu.knowledgeType,
                proficiencyLevelId: selectedKu.proficiencyLevelId,
                proficiencyLevel: profObj,
                sourceType: selectedKu.sourceType,
                isActive: true,
              },
              knowledgeMeaning: {
                id: selectedMeaningId,
                sortOrder: targetMeaning?.sortOrder ?? 1,
                meaning: targetMeaning?.meaning || "Chưa có giải nghĩa",
                japaneseMeaning: targetMeaning?.japaneseMeaning || undefined,
                description: targetMeaning?.description || undefined,
                alternativeMeaningCount: meaningsList.length,
                alternativeMeanings: meaningsList,
              },
              startIndex: safeStartIndex,
              endIndex: safeEndIndex,
              startTokenIndex: safeStartIndex,
              endTokenIndex: safeEndIndex,
              tokenSurface: selectedKu.expression || selectedHighlightedText || u.tokenSurface,
              expression: selectedKu.expression || u.expression,
              reading: selectedKu.reading || u.reading,
              meaningVi: targetMeaning?.meaning || u.meaningVi,
              meaning: targetMeaning?.meaning || u.meaning,
              jlptLevel: profCode,
              type: selectedKu.knowledgeType || u.type,
            };
          }
          return u;
        });
        setLearningUnits(nextLus);
        onLearningUnitsChange?.(cue.id, nextLus);
      } else {
        // ── POST /api/videos/{videoId}/transcript/segments/{segmentId}/learning-units ──
        let createdUnitId = `lu-${Date.now()}`;
        if (videoId && targetSegmentId) {
          const res = await learningUnitApi.addSegmentLearningUnit(videoId, targetSegmentId, {
            knowledgeMeaningId: selectedMeaningId,
            startTokenIndex: safeStartIndex,
            endTokenIndex: safeEndIndex,
          });
          if (res?.id) {
            createdUnitId = res.id;
          } else if (res?.learningUnitId) {
            createdUnitId = res.learningUnitId;
          } else if (typeof res === "string" && res.trim()) {
            createdUnitId = res.trim();
          } else {
            // Lấy lại UUID thật từ segment nếu endpoint POST trả về body rỗng
            try {
              const freshSeg = await videoApi.getVideoTranscriptSegment(videoId, targetSegmentId);
              const matchedLu = (freshSeg?.learningUnits || []).find(
                (lu: any) =>
                  lu?.knowledgeMeaning?.id === selectedMeaningId &&
                  (lu?.startTokenIndex ?? lu?.startIndex) === safeStartIndex
              );
              if (matchedLu?.id) {
                createdUnitId = matchedLu.id;
              }
            } catch {
              // Giữ fallback ID cục bộ nếu không tải lại được segment
            }
          }
        }

        const newUnit: TranscriptLearningUnit = {
          id: createdUnitId,
          knowledgeUnit: {
            id: selectedKu.id,
            expression: selectedKu.expression || "",
            reading: selectedKu.reading || "",
            knowledgeType: selectedKu.knowledgeType,
            proficiencyLevelId: selectedKu.proficiencyLevelId,
            proficiencyLevel: profObj,
            sourceType: selectedKu.sourceType,
            isActive: true,
          },
          knowledgeMeaning: {
            id: selectedMeaningId,
            sortOrder: targetMeaning?.sortOrder ?? 1,
            meaning: targetMeaning?.meaning || "Chưa có giải nghĩa",
            japaneseMeaning: targetMeaning?.japaneseMeaning || undefined,
            description: targetMeaning?.description || undefined,
            alternativeMeaningCount: meaningsList.length,
            alternativeMeanings: meaningsList,
          },
          startIndex: safeStartIndex,
          endIndex: safeEndIndex,
          startTokenIndex: safeStartIndex,
          endTokenIndex: safeEndIndex,
          confidence: 1,
          detectionMethod: "CuratorManual",
          isReviewed: true,
          isApproved: true,
          tokenSurface: selectedKu.expression || selectedHighlightedText || "",
          expression: selectedKu.expression || "",
          reading: selectedKu.reading || "",
          meaningVi: targetMeaning?.meaning || "",
          meaning: targetMeaning?.meaning || "",
          jlptLevel: profCode,
          type: selectedKu.knowledgeType,
        };

        const nextLus = [...learningUnits, newUnit];
        setLearningUnits(nextLus);
        onLearningUnitsChange?.(cue.id, nextLus);
      }

      setIsAddingLu(false);
      setEditingLuId(null);
      setSelectedCollectionId(null);
      setCollectionSearchTerm("");
      setSelectedKu(null);
      setSelectedMeaningId(null);
      setKuSearchTerm("");
      setSelectedCharStart(0);
      setSelectedCharEnd(0);
      setSelectedStartIndex(0);
      setSelectedEndIndex(0);
    } catch (err: any) {
      console.error("Lỗi khi lưu Learning Unit:", err);
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        (editingLuId
          ? "Không thể cập nhật đơn vị học tập trong phân đoạn."
          : "Không thể thêm đơn vị học tập vào phân đoạn.");
      setAddLuError(msg);
    } finally {
      setIsSubmittingLu(false);
    }
  };

  // ── DELETE /api/videos/{videoId}/transcript/segments/{segmentId}/learning-units/{learningUnitId} ──
  const handleConfirmDeleteLearningUnit = async () => {
    if (!confirmDeleteLu) return;
    const unitToDelete = confirmDeleteLu;
    const luId = unitToDelete.id;
    const luExpr = getLuExpression(unitToDelete);
    const targetSegmentId = cue.originalSegment?.id || cue.id;

    setDeletingLuId(luId);
    try {
      if (videoId && targetSegmentId && luId && !luId.startsWith("lu-")) {
        await learningUnitApi.removeSegmentLearningUnit(videoId, targetSegmentId, luId);
      }
      const nextLus = learningUnits.filter((u) => u.id !== luId);
      setLearningUnits(nextLus);
      onLearningUnitsChange?.(cue.id, nextLus);
      if (editingLuId === luId) {
        setIsAddingLu(false);
        setEditingLuId(null);
        setSelectedKu(null);
        setSelectedMeaningId(null);
      }
      setConfirmDeleteLu(null);
      showToast(`✓ Đã xoá đơn vị học tập 「${luExpr || "này"}」 khỏi phân đoạn.`);
    } catch (err: any) {
      console.error("Lỗi khi xóa Learning Unit:", err);
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "Không thể xóa đơn vị học tập khỏi phân đoạn.";
      showToast(`⚠️ ${msg}`);
    } finally {
      setDeletingLuId(null);
    }
  };

  // ── Final Save ─────────────────────────────────────────────────────────────
  const handleCompleteAndSave = async () => {
    if (isInvalidStep1) {
      if (startTime >= endTime) {
        showTopToast("Thời điểm bắt đầu phải nhỏ hơn thời điểm kết thúc!", "error");
      } else if (endTimeExceedsVideoError) {
        showTopToast(endTimeExceedsVideoError, "error");
      } else if (cueOverlapError) {
        showTopToast(`Không cho phép lưu: ${cueOverlapError}`, "error");
      }
      return;
    }

    const trimmedJapanese = japaneseText.trim();
    if (!trimmedJapanese) {
      showTopToast("Vui lòng nhập câu thoại tiếng Nhật!", "error");
      return;
    }

    if (!isJapaneseText(trimmedJapanese)) {
      const errMsg = "Văn bản không phải là tiếng Nhật! Vui lòng nhập câu tiếng Nhật (chứa Hiragana, Katakana hoặc Kanji).";
      setTokenizeErrorMsg(errMsg);
      showTopToast(errMsg, "error");
      return;
    }

    if (isVietnameseEmpty) {
      setCurrentStep("vietnamese");
      showTopToast("Vui lòng nhập bản dịch tiếng Việt (không được để trống)!", "error");
      return;
    }

    try {
      setIsSaving(true);
      let finalBunsetsuList = bunsetsuList;
      let finalTranscriptItems = transcriptItems;
      let finalFuriganaHtml = furiganaHtml;

      // Tự động phân rã giống bên tạo transcript nếu văn bản tiếng Nhật đã thay đổi mà chưa phân rã lại
      if (trimmedJapanese !== lastTokenizedText || finalTranscriptItems.length === 0) {
        const tokenized = await runKuromojiTokenize(trimmedJapanese, false);
        if (tokenized) {
          finalBunsetsuList = tokenized.bunsetsus;
          finalTranscriptItems = tokenized.items;
          finalFuriganaHtml = tokenized.furiganaHtml;
        }
      }

      const updatedCue: SubtitleCue = {
        ...cue,
        startTime,
        endTime,
        japaneseText: trimmedJapanese,
        furiganaHtml: finalFuriganaHtml || trimmedJapanese,
        vietnameseMeaning: isProcessing ? cue.vietnameseMeaning : vietnameseMeaning.trim(),
        bunsetsuList: finalBunsetsuList,
        transcriptItems: finalTranscriptItems,
        speakerId: isProcessing ? cue.speakerId : speakerId,
        isLearningUnit: isProcessing ? cue.isLearningUnit : learningUnits.length > 0,
        isOovPinned: !!cue.isOovPinned,
        pinnedOovToken: cue.pinnedOovToken,
        isDriftFlagged: startTime >= endTime,
        learningUnits: isProcessing ? cue.learningUnits : learningUnits,
        originalSegment: isProcessing
          ? cue.originalSegment
          : cue.originalSegment
            ? {
                ...cue.originalSegment,
                learningUnits,
                transcriptSpeaker: selectedSpeaker
                  ? {
                      speakerLabel:
                        (selectedSpeaker as any).label ||
                        cue.originalSegment.transcriptSpeaker?.speakerLabel ||
                        "spk_0",
                      id: selectedSpeaker.id,
                      name: selectedSpeaker.name,
                      japaneseName: selectedSpeaker.japaneseName || null,
                      themeColor: (selectedSpeaker as any).badgeColor || (selectedSpeaker as any).themeColor || null,
                      avatarKey: selectedSpeaker.avatarUrl || null,
                      description: cue.originalSegment.transcriptSpeaker?.description || null,
                    }
                  : cue.originalSegment.transcriptSpeaker,
              }
            : undefined,
      };

      onSaveCue(updatedCue);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="bg-white dark:bg-[#121920] rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col overflow-hidden animate-in fade-in duration-200">
      {/* ── Top Header Bar: Cue Index & Close ── */}
      <div className="p-3.5 sm:p-4 border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-[#16202a] flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-7 h-7 rounded-lg bg-[#5B8267]/15 text-[#5B8267] font-bold text-xs flex items-center justify-center shrink-0 border border-[#5B8267]/25">
            #{projectedIndex !== cueIndex ? projectedIndex : cueIndex}
          </span>
          <div className="truncate">
            <h3 className="text-xs sm:text-sm font-bold text-slate-800 dark:text-white truncate flex items-center gap-2 flex-wrap">
              <span>Biên tập phân đoạn</span>
              <span className="text-[11px] font-normal text-slate-400">
                ({projectedIndex !== cueIndex ? projectedIndex : cueIndex}/{totalCues})
              </span>
              {projectedIndex !== cueIndex && (
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                  Dời từ #{cueIndex} ➔ #{projectedIndex}
                </span>
              )}
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
              {formatSecondsToTimestamp(startTime)} → {formatSecondsToTimestamp(endTime)} ({durationSec.toFixed(2)}s)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Seek preview button */}
          <button
            type="button"
            onClick={handleSeekCue}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/60 transition-colors shadow-xs"
            title="Tua video đến phân đoạn này"
          >
            <Play className="w-3.5 h-3.5 fill-current text-[#5B8267]" />
            <span className="hidden sm:inline">Phát đoạn này</span>
          </button>

          {/* Quick save button */}
          <button
            type="button"
            onClick={() => void handleCompleteAndSave()}
            disabled={isInvalidStep1 || isVietnameseEmpty || isSaving}
            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors shadow-xs ${isInvalidStep1 || isVietnameseEmpty || isSaving
              ? "bg-slate-300 dark:bg-slate-700 text-slate-400 dark:text-slate-500 cursor-not-allowed opacity-60"
              : "bg-[#5B8267] text-white hover:bg-[#4a6b54] cursor-pointer"
              }`}
            title={
              isInvalidStep1
                ? "Không thể lưu do có lỗi mốc thời gian"
                : isVietnameseEmpty
                  ? "Vui lòng nhập bản dịch tiếng Việt"
                  : "Lưu ngay thay đổi"
            }
          >
            {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
            <span>{isSaving ? "Đang lưu..." : "Lưu nhanh"}</span>
          </button>

          {/* Close / Return to List */}
          <button
            type="button"
            onClick={onCancel}
            className="w-7 h-7 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 flex items-center justify-center transition-colors"
            title="Đóng chế độ sửa và quay lại danh sách"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* ── Stepper Navigation Tabs (5 Steps) ── */}
      <div className="p-2 sm:p-2.5 bg-slate-100/70 dark:bg-[#0e151c] border-b border-slate-200/80 dark:border-slate-800 overflow-x-auto scrollbar-none">
        <div className="flex items-center gap-1 min-w-max">
          {STEPS.map((s, idx) => {
            const Icon = s.icon;
            const isCurrent = s.id === currentStep;
            const isCompleted = idx < currentStepIndex;
            const isLockedInProcessing =
              (isProcessing && (s.id === "vietnamese" || s.id === "speaker" || s.id === "learning-unit")) ||
              (!canShowVietnameseSubtitle && s.id === "vietnamese");

            return (
              <button
                key={s.id}
                type="button"
                disabled={isLockedInProcessing}
                onClick={() => {
                  if (isLockedInProcessing) return;
                  setCurrentStep(s.id);
                }}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  isLockedInProcessing
                    ? "opacity-40 cursor-not-allowed bg-slate-100/60 dark:bg-[#121922]/60 text-slate-400 dark:text-slate-600 border border-dashed border-slate-200 dark:border-slate-800 pointer-events-none select-none"
                    : isCurrent
                      ? "bg-[#5B8267] text-white shadow-xs cursor-pointer"
                      : isCompleted
                        ? "bg-white dark:bg-[#16202a] text-[#5B8267] dark:text-[#b5dec0] border border-[#5B8267]/25 dark:border-[#7da78c]/45 hover:bg-[#5B8267]/10 cursor-pointer"
                        : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-white/60 dark:hover:bg-slate-800/40 cursor-pointer"
                }`}
                title={isLockedInProcessing ? `${s.label} (Không khả dụng khi video ở trạng thái Processing)` : s.label}
              >
                <span
                  className={`w-4 h-4 rounded-full text-[10px] flex items-center justify-center font-bold ${
                    isLockedInProcessing
                      ? "bg-slate-200/80 dark:bg-slate-800 text-slate-400 dark:text-slate-600"
                      : isCurrent
                        ? "bg-white text-[#5B8267]"
                        : isCompleted
                          ? "bg-[#5B8267] text-white"
                          : "bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300"
                  }`}
                >
                  {isCompleted ? "✓" : s.stepNumber}
                </span>
                <span className="hidden sm:inline">{s.label}</span>
                <span className="sm:hidden">{s.shortTitle}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Step Content Body ── */}
      <div className="p-4 sm:p-5 flex-1 space-y-4 overflow-y-auto max-h-[calc(100vh-380px)]">
        {/* ══════════════════════════════════════════════════════════════════════
            BƯỚC 1: MỐC THỜI GIAN (TIMESTAMP)
        ══════════════════════════════════════════════════════════════════════ */}
        {currentStep === "timestamp" && (
          <div className="space-y-4 animate-in fade-in duration-150">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Bước 1 · Căn chỉnh mốc thời gian
              </h4>
              <span className="px-2.5 py-1 rounded-full text-[11px] font-mono font-bold bg-[#5B8267]/10 text-[#5B8267] border border-[#5B8267]/20">
                {formatSecondsToXX(durationSec)} ({durationSec.toFixed(2)}s)
              </span>
            </div>

            {/* Inputs Grid (Định dạng xx:xx / mm:ss) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {/* Start Time */}
              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/60 dark:bg-[#16202a] space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#5B8267]" />
                    <span>Bắt đầu (Start)</span>
                  </label>
                  <span className="text-[11px] font-mono font-bold text-[#5B8267]">
                    {formatSecondsToXX(startTime)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={startTimeStr}
                    onChange={(e) => handleStartTimeChange(e.target.value)}
                    onBlur={handleBlurStart}
                    placeholder="00:00.00"
                    className="w-full px-3 py-1.5 text-xs font-mono font-bold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101720] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
                  />
                  <span className="text-xs text-slate-400 font-mono shrink-0">mm:ss.ms</span>
                </div>
                <button
                  type="button"
                  onClick={handleSetStartToCurrentVideo}
                  className="w-full py-1 px-2 rounded text-[11px] font-medium bg-slate-200/70 dark:bg-slate-700/60 text-slate-700 dark:text-slate-300 hover:bg-slate-300/80 transition-colors cursor-pointer text-center"
                >
                  ⏱ Lấy mốc video hiện tại ({formatSecondsToXX(currentVideoTime)})
                </button>
              </div>

              {/* End Time */}
              <div
                className={`p-3.5 rounded-xl border bg-slate-50/60 dark:bg-[#16202a] space-y-2 ${
                  endTimeExceedsVideoError
                    ? "border-red-500/80 dark:border-red-500/70"
                    : "border-slate-200 dark:border-slate-700/80"
                }`}
              >
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#5B8267]" />
                    <span>Kết thúc (End)</span>
                    {videoDurationSeconds && videoDurationSeconds > 0 ? (
                      <span className="text-[10px] font-mono text-slate-400">
                        (tối đa {formatSecondsToXX(videoDurationSeconds)})
                      </span>
                    ) : null}
                  </label>
                  <span className={`text-[11px] font-mono font-bold ${endTimeExceedsVideoError ? "text-red-500" : "text-[#5B8267]"}`}>
                    {formatSecondsToXX(endTime)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={endTimeStr}
                    onChange={(e) => handleEndTimeChange(e.target.value)}
                    onBlur={handleBlurEnd}
                    placeholder="00:00.00"
                    className={`w-full px-3 py-1.5 text-xs font-mono font-bold rounded-lg border bg-white dark:bg-[#101720] text-slate-900 dark:text-white focus:outline-none ${
                      endTimeExceedsVideoError
                        ? "border-red-500 focus:border-red-500"
                        : "border-slate-200 dark:border-slate-700 focus:border-[#5B8267]"
                    }`}
                  />
                  <span className="text-xs text-slate-400 font-mono shrink-0">mm:ss.ms</span>
                </div>
                <button
                  type="button"
                  onClick={handleSetEndToCurrentVideo}
                  className="w-full py-1 px-2 rounded text-[11px] font-medium bg-slate-200/70 dark:bg-slate-700/60 text-slate-700 dark:text-slate-300 hover:bg-slate-300/80 transition-colors cursor-pointer text-center"
                >
                  ⏱ Lấy mốc video hiện tại ({formatSecondsToXX(currentVideoTime)})
                </button>
              </div>
            </div>

            {/* ── Căn chỉnh vị trí: Đứng trước / Đứng sau câu khác ── */}
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-[#16202a] space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
                  <ArrowUpDown className="w-3.5 h-3.5 text-[#5B8267]" />
                  <span>Căn chỉnh vị trí đứng trước / đứng sau câu khác</span>
                </div>
                <span className="text-[11px] text-slate-400">
                  Tự động căn mốc và giữ nguyên độ dài câu ({durationSec.toFixed(2)}s)
                </span>
              </div>

              {/* 1. Nút nhanh cho câu liền trước & câu liền sau */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {/* Nút đứng sau câu liền trước */}
                <button
                  type="button"
                  disabled={!prevCue}
                  onClick={() => prevCue && handlePlaceAfter(prevCue, currentIndexInAll)}
                  className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-[#101720] hover:bg-[#5B8267]/10 hover:border-[#5B8267]/40 text-slate-700 dark:text-slate-300 transition-colors disabled:opacity-40 disabled:cursor-not-allowed text-xs text-left cursor-pointer"
                  title={prevCue ? `Đặt câu này bắt đầu ngay sau câu #${currentIndexInAll} (${formatSecondsToXX(prevCue.endTime)})` : "Không có câu đứng trước"}
                >
                  <div className="min-w-0 pr-1 truncate">
                    <span className="font-semibold block truncate">
                      ⬅ Đứng sau câu trước #{currentIndexInAll > 0 ? currentIndexInAll : ""}
                    </span>
                    {prevCue ? (
                      <span className="text-[10px] text-slate-400 font-mono block truncate">
                        Kết thúc lúc {formatSecondsToXX(prevCue.endTime)} · {prevCue.japaneseText?.slice(0, 15)}...
                      </span>
                    ) : (
                      <span className="text-[10px] text-slate-400 block truncate">Là câu đầu tiên</span>
                    )}
                  </div>
                  <span className="text-[11px] font-bold text-[#5B8267] shrink-0">Áp dụng</span>
                </button>

                {/* Nút đứng trước câu liền sau */}
                <button
                  type="button"
                  disabled={!nextCue}
                  onClick={() => nextCue && handlePlaceBefore(nextCue, currentIndexInAll + 2)}
                  className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-[#101720] hover:bg-[#5B8267]/10 hover:border-[#5B8267]/40 text-slate-700 dark:text-slate-300 transition-colors disabled:opacity-40 disabled:cursor-not-allowed text-xs text-left cursor-pointer"
                  title={nextCue ? `Đặt câu này kết thúc ngay trước câu #${currentIndexInAll + 2} (${formatSecondsToXX(nextCue.startTime)})` : "Không có câu đứng sau"}
                >
                  <div className="min-w-0 pr-1 truncate">
                    <span className="font-semibold block truncate">
                      Đứng trước câu sau #{currentIndexInAll >= 0 ? currentIndexInAll + 2 : ""} ➡
                    </span>
                    {nextCue ? (
                      <span className="text-[10px] text-slate-400 font-mono block truncate">
                        Bắt đầu lúc {formatSecondsToXX(nextCue.startTime)} · {nextCue.japaneseText?.slice(0, 15)}...
                      </span>
                    ) : (
                      <span className="text-[10px] text-slate-400 block truncate">Là câu cuối cùng</span>
                    )}
                  </div>
                  <span className="text-[11px] font-bold text-[#5B8267] shrink-0">Áp dụng</span>
                </button>
              </div>

              {/* 2. Chọn câu bất kỳ trong toàn bộ danh sách */}
              {otherCues.length > 0 && (
                <div className="pt-2.5 border-t border-slate-200/70 dark:border-slate-700/60 space-y-2">
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block">
                    Hoặc chọn câu bất kỳ trong video:
                  </label>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                    <select
                      value={selectedTargetCueId}
                      onChange={(e) => setSelectedTargetCueId(e.target.value)}
                      className="flex-1 min-w-0 px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101720] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
                    >
                      {otherCues.map((item) => (
                        <option key={item.cue.id} value={item.cue.id}>
                          #{item.index} [{formatSecondsToXX(item.cue.startTime)} - {formatSecondsToXX(item.cue.endTime)}] {item.cue.japaneseText?.slice(0, 25) || "Câu thoại"}
                        </option>
                      ))}
                    </select>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={handleApplyPlaceBeforeSelected}
                        disabled={!selectedTargetItem}
                        className="px-3 py-2 rounded-lg text-xs font-semibold border border-indigo-500/30 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-500/20 transition-colors cursor-pointer disabled:opacity-50"
                        title={selectedTargetItem ? `Đặt câu hiện tại kết thúc lúc ${formatSecondsToXX(selectedTargetItem.cue.startTime)} (ngay trước câu #${selectedTargetItem.index})` : undefined}
                      >
                        ⇤ Đứng trước
                      </button>

                      <button
                        type="button"
                        onClick={handleApplyPlaceAfterSelected}
                        disabled={!selectedTargetItem}
                        className="px-3 py-2 rounded-lg text-xs font-semibold border border-[#5B8267]/30 bg-[#5B8267]/10 text-[#5B8267] dark:text-[#7ba989] hover:bg-[#5B8267]/20 transition-colors cursor-pointer disabled:opacity-50"
                        title={selectedTargetItem ? `Đặt câu hiện tại bắt đầu lúc ${formatSecondsToXX(selectedTargetItem.cue.endTime)} (ngay sau câu #${selectedTargetItem.index})` : undefined}
                      >
                        Đứng sau ⇥
                      </button>
                    </div>
                  </div>

                  {placementFeedback && (
                    <div className="p-2.5 rounded-lg bg-[#5B8267]/10 text-[#5B8267] dark:text-[#7ba989] text-[11px] font-medium flex items-center justify-between gap-1.5 animate-in fade-in">
                      <span>✓ {placementFeedback}</span>
                      <button
                        type="button"
                        onClick={() => onSeekTo(startTime)}
                        className="underline text-[10px] font-bold hover:text-[#4a6b54] cursor-pointer"
                      >
                        ▶ Phát thử
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Validation warning: Start >= End */}
            {startTime >= endTime && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>Thời điểm bắt đầu phải nhỏ hơn thời điểm kết thúc!</span>
              </div>
            )}

            {/* Validation warning: End time exceeds video duration */}
            {endTimeExceedsVideoError && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-700 dark:text-red-300 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-red-500 shrink-0" />
                <span>{endTimeExceedsVideoError}</span>
              </div>
            )}

            {/* Validation warning: Segment overlaps another cue in video */}
            {cueOverlapError && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-700 dark:text-red-300 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-red-500 shrink-0" />
                <span>{cueOverlapError}</span>
              </div>
            )}


            {tokenizeSuccessMsg && (
              <div className="p-2.5 rounded-lg bg-[#5B8267]/12 dark:bg-[#5B8267]/25 border border-[#5B8267]/25 dark:border-[#7da78c]/45 text-[#3d654a] dark:text-[#b5dec0] text-xs flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>{tokenizeSuccessMsg}</span>
              </div>
            )}
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════════════
            BƯỚC 2: TIẾNG NHẬT & KUROMOJI TOKENIZER
        ══════════════════════════════════════════════════════════════════════ */}
        {currentStep === "japanese" && (
          <div className="space-y-4 animate-in fade-in duration-150">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Bước 2 · Câu gốc tiếng Nhật
              </h4>
            </div>

            {/* Japanese Text Input Area */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center justify-between">
                <span>Văn bản tiếng Nhật (Kanji / Kana):</span>
                <span className="text-[11px] text-slate-400 font-mono">{japaneseText.length} ký tự</span>
              </label>
              <textarea
                rows={3}
                value={japaneseText}
                onChange={(e) => {
                  setJapaneseText(e.target.value);
                  setTokenizeErrorMsg(null);
                }}
                placeholder="Nhập câu tiếng Nhật nguyên bản..."
                className="w-full p-3 text-base font-japanese font-bold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101720] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267] shadow-xs"
              />
            </div>

            {/* Run Tokenizer Button */}
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <button
                type="button"
                onClick={handleRunKuromojiTokenizer}
                disabled={isTokenizing || !japaneseText.trim()}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#5B8267] text-white hover:bg-[#4a6b54] disabled:opacity-50 transition-colors shadow-xs cursor-pointer min-h-[38px]"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isTokenizing ? "animate-spin" : ""}`} />
                <span>{isTokenizing ? "Đang phân rã..." : "Phân rã"}</span>
              </button>

              <span className="text-[11px] text-slate-400">
                Tự động gán Furigana và phân chia Bunsetsu
              </span>
            </div>

            {tokenizeErrorMsg && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 text-xs flex items-center gap-2 animate-in fade-in">
                <AlertTriangle className="w-4 h-4 shrink-0 text-red-500" />
                <span className="font-medium">{tokenizeErrorMsg}</span>
              </div>
            )}

            {tokenizeSuccessMsg && (
              <div className="p-2.5 rounded-lg bg-[#5B8267]/12 dark:bg-[#5B8267]/25 border border-[#5B8267]/25 dark:border-[#7da78c]/45 text-[#3d654a] dark:text-[#b5dec0] text-xs flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>{tokenizeSuccessMsg}</span>
              </div>
            )}

            {/* Live Furigana Preview */}
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-[#16202a] space-y-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Xem trước Furigana (Interactive Ruby):
              </span>
              <div
                className={`font-japanese text-base sm:text-lg font-bold furigana-line select-none py-1 transition-colors ${
                  !activeSpeakerColor ? "text-slate-900 dark:text-white" : ""
                }`}
                style={{
                  lineHeight: 2.2,
                  color: activeSpeakerColor || undefined,
                }}
                dangerouslySetInnerHTML={{ __html: furiganaHtml || japaneseText }}
              />
            </div>

            {/* Bunsetsu Chunks Preview */}
            {bunsetsuList.length > 0 && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                    Đoản ngữ Bunsetsu ({bunsetsuList.length}):
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsDependencyModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#5B8267]/12 dark:bg-[#5B8267]/25 hover:bg-[#5B8267]/20 text-[#3d654a] dark:text-[#b5dec0] border border-[#5B8267]/30 dark:border-[#7da78c]/45 transition-colors shadow-2xs cursor-pointer"
                    title="Xem sơ đồ cây quan hệ cú pháp phụ thuộc 係り受け (Interactive Syntax Tree)"
                  >
                    <Network className="w-3.5 h-3.5" />
                    <span>Cú pháp phụ thuộc</span>
                  </button>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {bunsetsuList.map((b) => (
                    <span
                      key={b.id}
                      className="px-2 py-1 rounded-lg text-xs font-japanese bg-white dark:bg-[#101720] text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 flex items-center gap-1.5 shadow-2xs"
                    >
                      <strong>{b.surface}</strong>
                      <span className="text-[10px] text-[#5B8267] font-mono">({b.relation})</span>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════════════
            BƯỚC 3: BẢN DỊCH TIẾNG VIỆT
        ══════════════════════════════════════════════════════════════════════ */}
        {currentStep === "vietnamese" && (
          <div className="space-y-4 animate-in fade-in duration-150">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Bước 3 · Bản dịch tiếng Việt (Phụ đề)
              </h4>
              {isProcessing && (
                <span className="px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3" />
                  Khóa khi Processing (Skip validation)
                </span>
              )}
            </div>

            {/* Processing notice */}
            {isProcessing && (
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-amber-800 dark:text-amber-300 text-xs flex items-center gap-2.5 shadow-2xs">
                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <div className="leading-relaxed">
                  <strong>Trạng thái Processing:</strong> Video đang trong quá trình bóc tách tự động. Tạm thời khóa chỉnh sửa phụ đề / bản dịch tiếng Việt và tự động bỏ qua kiểm tra hợp lệ (skip validation) mục này.
                </div>
              </div>
            )}

            {/* Source Japanese reference */}
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#16202a] border border-slate-200 dark:border-slate-800 space-y-1">
              <span className="text-[11px] font-semibold text-slate-400">Câu tiếng Nhật gốc:</span>
              <p className="font-japanese text-sm font-bold text-slate-800 dark:text-white">
                {japaneseText}
              </p>
            </div>

            {/* Vietnamese Input Area (Chỉ hiện và bắt buộc khi video Đang kiểm duyệt hoặc Sẵn sàng) */}
            {canShowVietnameseSubtitle && (
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Bản dịch tiếng Việt (Ý nghĩa đàm thoại) <span className="text-red-500">*</span>
                </label>
                <textarea
                  rows={3}
                  value={vietnameseMeaning}
                  onChange={(e) => setVietnameseMeaning(e.target.value)}
                  placeholder="Nhập bản dịch tiếng Việt cho câu này..."
                  className={`w-full p-3 text-sm rounded-xl border bg-white dark:bg-[#101720] text-slate-900 dark:text-white focus:outline-none shadow-xs ${
                    isVietnameseEmpty
                      ? "border-red-500/80 dark:border-red-500/70 focus:border-red-500"
                      : "border-slate-200 dark:border-slate-700 focus:border-[#5B8267]"
                  }`}
                />
                {isVietnameseEmpty && (
                  <p className="text-[11px] text-red-500 dark:text-red-400 flex items-center gap-1 font-medium">
                    <AlertTriangle className="w-3 h-3 shrink-0" />
                    <span>Vui lòng nhập bản dịch tiếng Việt (không được để trống).</span>
                  </p>
                )}
              </div>
            )}

            {/* Bilingual preview card */}
            <div className="p-3.5 rounded-xl border border-[#5B8267]/25 dark:border-[#7da78c]/45 bg-[#5B8267]/8 dark:bg-[#5B8267]/20 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#3d654a] dark:text-[#b5dec0]">
                Xem trước song ngữ hoàn chỉnh:
              </span>
              <p className="font-japanese text-sm font-bold text-slate-900 dark:text-white">
                {japaneseText}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300 italic">
                {vietnameseMeaning || "(Chưa có bản dịch tiếng Việt)"}
              </p>
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════════════
            BƯỚC 4: PHÂN VAI NHÂN VẬT
        ══════════════════════════════════════════════════════════════════════ */}
        {currentStep === "speaker" && (
          <div className="space-y-4 animate-in fade-in duration-150">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Bước 4 · Phân vai nhân vật
              </h4>
              <div className="flex items-center gap-2">
                {!isProcessing && onOpenAddCharacterModal && (
                  <button
                    type="button"
                    onClick={onOpenAddCharacterModal}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[#5B8267]/12 dark:bg-[#5B8267]/25 hover:bg-[#5B8267]/20 text-[#395342] dark:text-[#b5dec0] border border-[#5B8267]/30 dark:border-[#7da78c]/45 transition-colors cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Thêm / Phân vai nhân vật</span>
                  </button>
                )}
                {isProcessing && (
                  <span className="px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" />
                    Khóa khi Processing (Skip validation)
                  </span>
                )}
              </div>
            </div>

            {/* Processing notice */}
            {isProcessing && (
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-amber-800 dark:text-amber-300 text-xs flex items-center gap-2.5 shadow-2xs">
                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <div className="leading-relaxed">
                  <strong>Trạng thái Processing:</strong> Video đang trong quá trình bóc tách tự động. Tạm thời khóa gán nhân vật (speaker id) và tự động bỏ qua kiểm tra hợp lệ (skip validation) mục này.
                </div>
              </div>
            )}

            {/* Characters Radio Cards Grid */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Chọn nhân vật phát âm câu này:
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {validCharacters.map((ch) => {
                  const isCharUnassigned = isUnassignedCharacter(ch);
                  const isDisabledCard = isProcessing || isCharUnassigned;
                  const isSelected = speakerId === ch.id && !isCharUnassigned;

                  return (
                    <button
                      key={ch.id}
                      type="button"
                      disabled={isDisabledCard}
                      onClick={() => !isDisabledCard && setSpeakerId(ch.id)}
                      title={
                        isCharUnassigned
                          ? "Chưa phân vai nhân vật cụ thể. Hãy bấm 'Thêm / Phân vai nhân vật' để gán vai trước khi chọn."
                          : undefined
                      }
                      className={`p-3 rounded-xl border text-left transition-all flex items-center justify-between gap-3 ${
                        isDisabledCard ? "opacity-45 cursor-not-allowed" : "cursor-pointer"
                      } ${isSelected
                        ? "bg-[#5B8267]/10 border-[#5B8267] shadow-xs"
                        : isCharUnassigned
                          ? "bg-slate-100/70 dark:bg-slate-800/40 border-slate-200/70 dark:border-slate-800"
                          : "bg-white dark:bg-[#16202a] border-slate-200 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600"
                        }`}
                    >
                      <div className="flex items-center gap-2.5 truncate">
                        {ch.avatarUrl ? (
                          <img
                            src={ch.avatarUrl}
                            alt={ch.name}
                            className="w-7 h-7 rounded-full object-cover shrink-0 shadow-xs border border-white/20"
                          />
                        ) : (
                          <span
                            className="w-7 h-7 rounded-full text-white text-xs font-bold flex items-center justify-center shrink-0 shadow-xs"
                            style={{ backgroundColor: ch.badgeColor }}
                          >
                            {ch.name.charAt(0)}
                          </span>
                        )}
                        <div className="truncate">
                          <p className="text-xs font-bold text-slate-800 dark:text-white truncate">
                            {ch.name}
                          </p>
                          {isCharUnassigned ? (
                            <p className="text-[10px] text-slate-400 dark:text-slate-500 truncate">
                              Chưa phân vai
                            </p>
                          ) : ch.japaneseName ? (
                            <p className="text-[10px] font-japanese text-slate-400 truncate">
                              {ch.japaneseName}
                            </p>
                          ) : null}
                        </div>
                      </div>

                      {isSelected && (
                        <div className="w-5 h-5 rounded-full bg-[#5B8267] text-white flex items-center justify-center shrink-0">
                          <Check className="w-3 h-3" />
                        </div>
                      )}
                    </button>
                  );
                })}

                {/* Option: Unassigned */}
                <button
                  type="button"
                  disabled={isProcessing}
                  style={{ display: "none" }}
                  hidden={true}
                  className={`hidden ${
                    isProcessing ? "opacity-60 cursor-not-allowed" : "cursor-pointer"
                  } ${!speakerId
                    ? "bg-slate-200/60 dark:bg-slate-800 border-slate-400 shadow-xs"
                    : "bg-white dark:bg-[#16202a] border-slate-200 dark:border-slate-700/80 hover:border-slate-300"
                    }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="w-7 h-7 rounded-full bg-slate-300 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-xs font-bold flex items-center justify-center shrink-0">
                      ?
                    </span>
                    <div>
                      <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Chưa gán vai
                      </p>
                      <p className="text-[10px] text-slate-400">Không xác định nhân vật</p>
                    </div>
                  </div>

                  {!speakerId && (
                    <div className="w-5 h-5 rounded-full bg-slate-600 text-white flex items-center justify-center shrink-0">
                      <Check className="w-3 h-3" />
                    </div>
                  )}
                </button>
              </div>
            </div>

          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════════════
            BƯỚC 5: THẨM ĐỊNH HỌC TẬP & HOÀN TẤT
        ══════════════════════════════════════════════════════════════════════ */}
        {currentStep === "learning-unit" && (
          <div className="space-y-4 animate-in fade-in duration-150">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Bước 5 · Thẩm định Đơn vị học tập &amp; Hoàn tất
              </h4>
              {isProcessing && (
                <span className="px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3" />
                  Khóa khi Processing (Skip validation)
                </span>
              )}
            </div>

            {/* Processing notice */}
            {isProcessing && (
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-amber-800 dark:text-amber-300 text-xs flex items-center gap-2.5 shadow-2xs">
                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <div className="leading-relaxed">
                  <strong>Trạng thái Processing:</strong> Hệ thống đang tự động trích xuất học liệu. Tạm thời khóa thao tác thêm, sửa, xóa đơn vị học tập (Learning Units) và tự động bỏ qua kiểm tra hợp lệ (skip validation) mục này.
                </div>
              </div>
            )}

            {/* ── Learning Units Management Panel ── */}
            <div className="p-3.5 sm:p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151e28] shadow-xs space-y-3">
              {/* Panel Actions */}
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {learningUnits.length} đơn vị học tập
                </span>
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() => {
                    if (isProcessing) return;
                    if (isAddingLu && !editingLuId) {
                      setIsAddingLu(false);
                      setSelectedCollectionId(null);
                      setCollectionSearchTerm("");
                      setSelectedCharStart(0);
                      setSelectedCharEnd(0);
                      setSelectedStartIndex(0);
                      setSelectedEndIndex(0);
                    } else {
                      setEditingLuId(null);
                      setIsAddingLu(true);
                      setSelectedCollectionId(null);
                      setCollectionSearchTerm("");
                      setSelectedKu(null);
                      setSelectedMeaningId(null);
                      setKuSearchTerm("");
                      setSelectedCharStart(0);
                      setSelectedCharEnd(0);
                      setSelectedStartIndex(0);
                      setSelectedEndIndex(0);
                    }
                  }}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[11px] font-bold shadow-xs transition-colors ${
                    isProcessing
                      ? "bg-slate-300 dark:bg-slate-700 text-slate-400 dark:text-slate-500 cursor-not-allowed opacity-60"
                      : "bg-[#5B8267] hover:bg-[#4a6b54] text-white cursor-pointer"
                  }`}
                  title={isProcessing ? "Tạm khóa thêm đơn vị học tập khi video đang ở trạng thái Processing" : undefined}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Thêm đơn vị học tập</span>
                </button>
              </div>

              {/* Add/Edit Learning Unit Form via Knowledge Units & Token Range */}
              {isAddingLu && (
                <div className="p-3.5 sm:p-4 rounded-xl border border-[#5B8267]/30 bg-[#5B8267]/5 dark:bg-[#5B8267]/10 space-y-4 animate-in fade-in duration-150">
                  <div className="flex items-center justify-between border-b border-[#5B8267]/20 pb-2.5">
                    <span className="text-xs font-bold text-slate-800 dark:text-white flex items-center gap-1.5">
                      <BookOpen className="w-4 h-4 text-[#5B8267]" />
                      <span>
                        {editingLuId
                          ? "Chỉnh sửa Đơn vị học tập"
                          : "Thêm Đơn vị học tập"}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setIsAddingLu(false);
                        setEditingLuId(null);
                        setSelectedCollectionId(null);
                        setCollectionSearchTerm("");
                        setSelectedKu(null);
                        setSelectedMeaningId(null);
                        setKuSearchTerm("");
                        setSelectedCharStart(0);
                        setSelectedCharEnd(0);
                        setSelectedStartIndex(0);
                        setSelectedEndIndex(0);
                      }}
                      className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-md"
                      title="Đóng form"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Hierarchical Pipeline Progress Bar */}
                  <div className="p-2.5 rounded-xl bg-white dark:bg-[#121922] border border-slate-200 dark:border-slate-800 shadow-2xs">
                    <div className="flex items-center gap-1.5 text-[11px] overflow-x-auto pb-0.5">
                      {/* Step 1: Content Category */}
                      <div className="flex items-center gap-1.5 shrink-0 px-2 py-1 rounded-lg bg-[#5B8267]/10 text-[#5B8267] font-semibold border border-[#5B8267]/20">
                        <span className="w-4 h-4 rounded-full bg-[#5B8267] text-white flex items-center justify-center text-[9px] font-bold">1</span>
                        <span>Thể loại:</span>
                        <span className="font-bold max-w-[130px] truncate" title={contentCategoryName || "Chưa có thể loại"}>
                          {contentCategoryName || "Chưa có thể loại"}
                        </span>
                      </div>

                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />

                      {/* Step 2: Knowledge Collection */}
                      <div className={`flex items-center gap-1.5 shrink-0 px-2 py-1 rounded-lg transition-all border ${selectedCollection
                        ? "bg-[#5B8267]/10 text-[#5B8267] font-semibold border-[#5B8267]/20"
                        : "bg-slate-100 dark:bg-slate-800/60 text-slate-500 border-transparent"
                        }`}>
                        <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-bold ${selectedCollection ? "bg-[#5B8267] text-white" : "bg-slate-300 dark:bg-slate-700 text-slate-600 dark:text-slate-300"
                          }`}>2</span>
                        <span>Bộ sưu tập:</span>
                        <span className="font-bold max-w-[130px] truncate" title={selectedCollection?.name || "Chưa chọn"}>
                          {selectedCollection ? selectedCollection.name : "Chưa chọn"}
                        </span>
                      </div>

                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />

                      {/* Step 3: Knowledge Unit */}
                      <div className={`flex items-center gap-1.5 shrink-0 px-2 py-1 rounded-lg transition-all border ${selectedKu
                        ? "bg-[#5B8267]/10 text-[#5B8267] font-semibold border-[#5B8267]/20"
                        : "bg-slate-100 dark:bg-slate-800/60 text-slate-500 border-transparent"
                        }`}>
                        <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-bold ${selectedKu ? "bg-[#5B8267] text-white" : "bg-slate-300 dark:bg-slate-700 text-slate-600 dark:text-slate-300"
                          }`}>3</span>
                        <span>Đơn vị tri thức:</span>
                        <span className="font-japanese font-bold max-w-[110px] truncate" title={selectedKu?.expression || "Chưa chọn"}>
                          {selectedKu ? selectedKu.expression : "Chưa chọn"}
                        </span>
                      </div>

                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />

                      {/* Step 4: Knowledge Meaning */}
                      <div className={`flex items-center gap-1.5 shrink-0 px-2 py-1 rounded-lg transition-all border ${selectedMeaningId
                        ? "bg-[#5B8267]/10 text-[#5B8267] font-semibold border-[#5B8267]/20"
                        : "bg-slate-100 dark:bg-slate-800/60 text-slate-500 border-transparent"
                        }`}>
                        <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-bold ${selectedMeaningId ? "bg-[#5B8267] text-white" : "bg-slate-300 dark:bg-slate-700 text-slate-600 dark:text-slate-300"
                          }`}>4</span>
                        <span>Nét nghĩa</span>
                      </div>
                    </div>
                  </div>

                  {/* ── 1. Character-level Mouse Drag & Highlight Selector ── */}
                  <div className="p-3.5 rounded-xl bg-white dark:bg-[#121922] border border-slate-200 dark:border-slate-800 space-y-3">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                        <Highlighter className="w-3.5 h-3.5 text-[#5B8267]" />
                        <span>Bôi đen văn bản bằng chuột theo ký tự ({charArray.length} ký tự)</span>
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        {selectedCharEnd > selectedCharStart ? (
                          <>
                            <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                              Ký tự: #{selectedCharStart} → #{selectedCharEnd}
                            </span>
                          </>
                        ) : (
                          <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 border border-slate-200 dark:border-slate-700">
                            Chưa chọn phạm vi
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Interactive Text Display with Mouse Character Highlighting */}
                    <div
                      className="p-3.5 rounded-xl bg-slate-50/80 dark:bg-[#0f1720] border-2 border-[#5B8267]/30 hover:border-[#5B8267] transition-all cursor-text select-none relative"
                      title="Quét chuột (bôi đen) đoạn văn bản bạn muốn gán đơn vị học tập"
                    >
                      <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-slate-200/80 dark:border-slate-800 text-[11px] text-slate-400">
                        <span className="flex items-center gap-1 text-[#5B8267] font-medium">
                          <MousePointerClick className="w-3 h-3" />
                          Dùng chuột bôi đen trực tiếp các ký tự dưới đây:
                        </span>
                        <span className="font-mono text-[10px]">
                          {selectedCharEnd > selectedCharStart
                            ? `Đã chọn ${selectedCharEnd - selectedCharStart} ký tự`
                            : "Chưa chọn ký tự"}
                        </span>
                      </div>

                      {/* Character by character rendering with interactive click & drag */}
                      <div
                        ref={textHighlightContainerRef}
                        onMouseMove={handleContainerMouseMove}
                        onMouseUp={handleContainerMouseUp}
                        className="font-japanese text-xl sm:text-2xl font-bold tracking-wider leading-relaxed flex items-center flex-wrap gap-y-1 select-none"
                      >
                        {charArray.map((char, cIdx) => {
                          const isHighlighted = selectedCharEnd > selectedCharStart && cIdx >= selectedCharStart && cIdx < selectedCharEnd;
                          const isStartChar = selectedCharEnd > selectedCharStart && cIdx === selectedCharStart;
                          const isEndChar = selectedCharEnd > selectedCharStart && cIdx === selectedCharEnd - 1;

                          return (
                            <span
                              key={cIdx}
                              data-char-idx={cIdx}
                              onMouseDown={() => handleCharMouseDown(cIdx)}
                              onMouseEnter={() => handleCharMouseEnter(cIdx)}
                              onMouseUp={() => handleCharMouseUp(cIdx)}
                              className={`transition-colors cursor-text inline-flex flex-col items-center select-none ${isHighlighted
                                ? "bg-[#5B8267] text-white shadow-xs"
                                : "text-slate-800 dark:text-slate-200 hover:bg-[#5B8267]/15"
                                } ${isStartChar ? "rounded-l-md pl-1" : ""} ${isEndChar ? "rounded-r-md pr-1 mr-1" : ""}`}
                            >
                              <span className="px-0.5 leading-tight">{char}</span>
                            </span>
                          );
                        })}
                      </div>
                    </div>

                    {/* Highlighted text preview bar */}
                    <div className="flex items-center justify-between gap-2 flex-wrap text-xs bg-slate-50 dark:bg-[#16202a] p-2.5 rounded-lg border border-slate-200/80 dark:border-slate-700/60">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-slate-500 font-medium">Từ/cụm từ đang chọn:</span>
                        <span className="font-japanese font-bold text-sm text-[#5B8267] bg-[#5B8267]/15 px-2.5 py-0.5 rounded-md border border-[#5B8267]/30">
                          {selectedHighlightedText || "(Chưa quét chọn)"}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* ── 2. Select Knowledge Collection (Belonging to Video's Content Category) ── */}
                  <div className="space-y-2 p-3.5 rounded-xl bg-white dark:bg-[#121922] border border-slate-200 dark:border-slate-800">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                        <FolderTree className="w-3.5 h-3.5 text-[#5B8267]" />
                        <span>Bước 2: Chọn Bộ sưu tập tri thức</span>
                        {contentCategoryName && (
                          <span className="text-[10px] lowercase font-normal text-slate-400">
                            (thuộc thể loại <strong className="text-slate-600 dark:text-slate-200">{contentCategoryName}</strong>)
                          </span>
                        )}
                      </div>
                      {selectedCollection && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedCollectionId(null);
                            setSelectedKu(null);
                            setSelectedMeaningId(null);
                          }}
                          className="text-[11px] text-[#5B8267] hover:underline cursor-pointer"
                        >
                          Đổi bộ sưu tập khác
                        </button>
                      )}
                    </div>

                    {!selectedCollection ? (
                      <div className="space-y-2">
                        {/* Collection Search Bar */}
                        {collectionsList.length > 4 && (
                          <div className="relative">
                            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
                            <input
                              type="text"
                              value={collectionSearchTerm}
                              onChange={(e) => setCollectionSearchTerm(e.target.value)}
                              placeholder="Tìm kiếm bộ sưu tập theo tên hoặc mã..."
                              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#101720] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
                            />
                          </div>
                        )}

                        {/* List of Collections */}
                        {isLoadingCollections ? (
                          <div className="py-6 flex items-center justify-center gap-2 text-xs text-slate-400">
                            <Loader2 className="w-4 h-4 animate-spin text-[#5B8267]" />
                            <span>Đang tải danh sách bộ sưu tập theo thể loại video...</span>
                          </div>
                        ) : filteredCollections.length === 0 ? (
                          <div className="py-5 px-3 text-center text-xs text-slate-400 bg-slate-50 dark:bg-[#0e1620] rounded-xl border border-dashed border-slate-200 dark:border-slate-800 space-y-1">
                            <p>Không có bộ sưu tập nào thuộc thể loại này.</p>
                            <p className="text-[10px] text-slate-400">
                              (Hãy kiểm tra tab liên kết thể loại trong Kho tri thức để gắn bộ sưu tập với thể loại video)
                            </p>
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto p-1">
                            {filteredCollections.map((col) => (
                              <button
                                key={col.id}
                                type="button"
                                onClick={() => {
                                  setSelectedCollectionId(col.id);
                                  setSelectedKu(null);
                                  setSelectedMeaningId(null);
                                }}
                                className="text-left p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-[#5B8267] hover:bg-[#5B8267]/5 transition-all flex items-start gap-2.5 cursor-pointer group bg-white dark:bg-[#151e28]"
                              >
                                <div className="w-7 h-7 rounded-lg bg-[#5B8267]/10 text-[#5B8267] flex items-center justify-center shrink-0 mt-0.5 group-hover:bg-[#5B8267] group-hover:text-white transition-colors">
                                  <FolderTree className="w-3.5 h-3.5" />
                                </div>
                                <div className="min-w-0 flex-1 space-y-0.5">
                                  <div className="font-semibold text-xs text-slate-800 dark:text-slate-100 group-hover:text-[#5B8267] truncate">
                                    {col.name}
                                  </div>
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    {col.code && (
                                      <span className="text-[10px] font-mono text-slate-400">
                                        {col.code}
                                      </span>
                                    )}
                                    {col.type && (
                                      <span className="text-[9px] px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 font-medium">
                                        {col.type}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    ) : (
                      /* Selected Collection Card Banner */
                      <div className="p-3 rounded-xl border border-[#5B8267]/40 bg-[#5B8267]/10 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-lg bg-[#5B8267] text-white flex items-center justify-center shrink-0 shadow-xs">
                            <FolderTree className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-xs text-slate-900 dark:text-white truncate">
                              {selectedCollection.name}
                            </div>
                            <div className="flex items-center gap-2 text-[10px] text-slate-500 dark:text-slate-400">
                              {selectedCollection.code && (
                                <span className="font-mono">Mã: {selectedCollection.code}</span>
                              )}
                              {selectedCollection.type && (
                                <span>• Phân loại: {selectedCollection.type}</span>
                              )}
                            </div>
                          </div>
                        </div>
                        <span className="text-[11px] font-semibold text-[#5B8267] shrink-0">
                          ✓ Đã chọn
                        </span>
                      </div>
                    )}
                  </div>

                  {/* ── 3. Search & Select Knowledge Unit (Belonging to Selected Collection) ── */}
                  <div className="space-y-2 p-3.5 rounded-xl bg-white dark:bg-[#121922] border border-slate-200 dark:border-slate-800">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                        Bước 3: Chọn Đơn vị tri thức
                      </label>
                      {selectedKu && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedKu(null);
                            setSelectedMeaningId(null);
                          }}
                          className="text-[11px] text-[#5B8267] hover:underline cursor-pointer"
                        >
                          Chọn từ khác
                        </button>
                      )}
                    </div>

                    {!selectedCollectionId ? (
                      <div className="py-5 text-center text-xs text-slate-400 bg-slate-50/60 dark:bg-[#0e1620] rounded-xl border border-dashed border-slate-200 dark:border-slate-800">
                        ⚠️ Vui lòng chọn <strong>Bộ sưu tập tri thức</strong> ở Bước 2 trước để tải danh sách từ vựng/ngữ pháp.
                      </div>
                    ) : !selectedKu ? (
                      <div className="space-y-2">
                        {/* Search Bar */}
                        <div className="relative">
                          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                          <input
                            type="text"
                            value={kuSearchTerm}
                            onChange={(e) => setKuSearchTerm(e.target.value)}
                            placeholder="Tìm kiếm từ vựng, ngữ pháp trong bộ sưu tập này..."
                            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#101720] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
                          />
                        </div>

                        {/* List of Knowledge Units */}
                        <div className="max-h-48 overflow-y-auto space-y-1.5 p-1 rounded-xl bg-white dark:bg-[#121922] border border-slate-200 dark:border-slate-800">
                          {isLoadingKu ? (
                            <div className="py-6 flex items-center justify-center gap-2 text-xs text-slate-400">
                              <Loader2 className="w-4 h-4 animate-spin text-[#5B8267]" />
                              <span>Đang tải danh sách tri thức của bộ sưu tập...</span>
                            </div>
                          ) : !selectedHighlightedText.trim() && !kuSearchTerm.trim() ? (
                            <div className="py-6 px-4 text-center text-xs text-slate-400 space-y-1">
                              <p className="font-semibold text-slate-600 dark:text-slate-300">
                                Chưa bôi đen từ hoặc cụm từ
                              </p>
                              <p className="text-[11px] text-slate-400">
                                Vui lòng dùng chuột bôi đen một hoặc nhiều ký tự tiếng Nhật ở Bước 1 bên trên để hiển thị các đơn vị tri thức liên quan.
                              </p>
                            </div>
                          ) : displayKuList.length === 0 ? (
                            <div className="py-6 px-4 text-center text-xs text-slate-400 space-y-1">
                              <p>
                                Không tìm thấy đơn vị tri thức nào khớp với{" "}
                                <strong className="text-[#5B8267]">
                                  「{selectedHighlightedText.trim() || kuSearchTerm.trim()}」
                                </strong>{" "}
                                trong bộ sưu tập này.
                              </p>
                            </div>
                          ) : (
                            displayKuList.map((ku) => {
                              const dupUnit = findDuplicateLearningUnit(ku.id, ku.expression);
                              const isDuplicate = Boolean(dupUnit);
                              return (
                                <button
                                  key={ku.id}
                                  type="button"
                                  onClick={() => {
                                    if (isDuplicate) {
                                      setAddLuError(
                                        `Đã có từ「${ku.expression || "này"}」trong phân đoạn này rồi, không thể thêm vào.`
                                      );
                                      return;
                                    }
                                    setAddLuError(null);
                                    handleSelectKu(ku);
                                  }}
                                  className={`w-full text-left p-2.5 rounded-lg border transition-all flex items-center justify-between gap-2 group ${
                                    isDuplicate
                                      ? "border-rose-200 dark:border-rose-900/60 bg-rose-50/50 dark:bg-rose-950/20 opacity-75 cursor-not-allowed"
                                      : "border-slate-100 dark:border-slate-800 hover:border-[#5B8267]/50 hover:bg-[#5B8267]/5 cursor-pointer"
                                  }`}
                                >
                                  <div className="space-y-0.5 min-w-0">
                                    <div className="flex items-baseline gap-2">
                                      <span
                                        className={`font-japanese font-bold text-sm ${
                                          isDuplicate
                                            ? "text-rose-700 dark:text-rose-300"
                                            : "text-slate-900 dark:text-white group-hover:text-[#5B8267]"
                                        }`}
                                      >
                                        {ku.expression}
                                      </span>
                                      {ku.reading && ku.reading !== ku.expression && (
                                        <span className="font-japanese text-xs text-slate-500 dark:text-slate-400">
                                          【{ku.reading}】
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-1.5 shrink-0">
                                    {isDuplicate && (
                                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30">
                                        Đã có
                                      </span>
                                    )}
                                    <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[#5B8267]/15 dark:bg-[#5B8267]/25 text-[#3d654a] dark:text-[#b5dec0] border border-[#5B8267]/30 dark:border-[#7da78c]/45">
                                      {ku.knowledgeType}
                                    </span>
                                  </div>
                                </button>
                              );
                            })
                          )}
                        </div>
                      </div>
                    ) : (
                      /* Selected Knowledge Unit Banner */
                      <div className="p-3 rounded-xl border border-[#5B8267]/40 dark:border-[#7da78c]/45 bg-[#5B8267]/10 dark:bg-[#5B8267]/20 flex items-center justify-between gap-3">
                        <div className="flex items-baseline gap-2">
                          <span className="font-japanese font-bold text-base text-slate-900 dark:text-white">
                            {selectedKu.expression}
                          </span>
                          {selectedKu.reading && (
                            <span className="font-japanese text-xs text-[#5B8267] dark:text-[#b5dec0] font-semibold">
                              【{selectedKu.reading}】
                            </span>
                          )}
                          <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-[#5B8267]/20 dark:bg-[#5B8267]/30 text-[#3d654a] dark:text-[#b5dec0]">
                            {selectedKu.knowledgeType}
                          </span>
                        </div>
                        <span className="text-[11px] font-semibold text-[#5B8267] dark:text-[#b5dec0]">
                          ✓ Đã chọn
                        </span>
                      </div>
                    )}
                  </div>

                  {/* ── 4. Select Meaning of Selected Knowledge Unit ── */}
                  {selectedKu && (
                    <div className="space-y-2 p-3.5 rounded-xl bg-white dark:bg-[#121922] border border-slate-200 dark:border-slate-800 animate-in fade-in duration-150">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                        Bước 4: Chọn Nét nghĩa (Knowledge Meaning) *
                      </label>

                      {isLoadingMeanings ? (
                        <div className="py-4 flex items-center justify-center gap-2 text-xs text-slate-400">
                          <Loader2 className="w-4 h-4 animate-spin text-[#5B8267]" />
                          <span>Đang tải các nét nghĩa...</span>
                        </div>
                      ) : meaningsList.length === 0 ? (
                        <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-600 dark:text-amber-400">
                          Đơn vị tri thức này chưa có nét nghĩa nào trong hệ thống.
                        </div>
                      ) : (
                        <div className="space-y-1.5 max-h-40 overflow-y-auto">
                          {meaningsList.map((m) => {
                            const isSelected = selectedMeaningId === m.id;
                            return (
                              <button
                                key={m.id}
                                type="button"
                                onClick={() => setSelectedMeaningId(m.id)}
                                className={`w-full text-left p-2.5 rounded-lg border transition-all flex items-start gap-2.5 cursor-pointer ${isSelected
                                  ? "bg-[#5B8267]/15 border-[#5B8267] shadow-xs"
                                  : "bg-white dark:bg-[#121922] border-slate-200 dark:border-slate-800 hover:border-slate-300"
                                  }`}
                              >
                                <div
                                  className={`w-4 h-4 rounded-full border mt-0.5 flex items-center justify-center shrink-0 ${isSelected
                                    ? "border-[#5B8267] bg-[#5B8267] text-white"
                                    : "border-slate-400"
                                    }`}
                                >
                                  {isSelected && <Check className="w-2.5 h-2.5" />}
                                </div>
                                <div className="space-y-0.5 text-xs min-w-0">
                                  <div className="font-semibold text-slate-900 dark:text-white">
                                    {m.meaning || "Chưa có nghĩa"}
                                  </div>
                                  {m.japaneseMeaning && (
                                    <div className="font-japanese text-[11px] text-slate-500 dark:text-slate-400 italic">
                                      {m.japaneseMeaning}
                                    </div>
                                  )}
                                  {m.description && (
                                    <div className="text-[10px] text-slate-400">
                                      {m.description}
                                    </div>
                                  )}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Error display */}
                  {(duplicateLuError || addLuError) && (
                    <div className="p-2.5 rounded-lg bg-red-500/10 border border-red-500/20 text-xs text-red-600 dark:text-red-400">
                      ⚠️ {duplicateLuError || addLuError}
                    </div>
                  )}

                  {/* Action buttons */}
                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#5B8267]/20">
                    <button
                      type="button"
                      onClick={() => {
                        setIsAddingLu(false);
                        setEditingLuId(null);
                        setSelectedCollectionId(null);
                        setCollectionSearchTerm("");
                        setSelectedKu(null);
                        setSelectedMeaningId(null);
                        setKuSearchTerm("");
                        setSelectedCharStart(0);
                        setSelectedCharEnd(0);
                        setSelectedStartIndex(0);
                        setSelectedEndIndex(0);
                        setAddLuError(null);
                      }}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-200/50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                      Hủy
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveLearningUnit}
                      disabled={!selectedKu || !selectedMeaningId || isSubmittingLu || Boolean(duplicateLuError)}
                      title={duplicateLuError || undefined}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold bg-[#5B8267] hover:bg-[#4a6b54] text-white disabled:opacity-50 disabled:cursor-not-allowed shadow-xs transition-colors cursor-pointer"
                    >
                      {isSubmittingLu ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Đang lưu...</span>
                        </>
                      ) : (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>
                            {editingLuId
                              ? "✓ Cập nhật đơn vị vào phân đoạn"
                              : "✓ Lưu đơn vị vào phân đoạn"}
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

              {/* Learning Units Card List */}
              {learningUnits.length === 0 ? (
                <div className="py-6 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-xl space-y-2">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Chưa có đơn vị học tập nào cho phân đoạn này.
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Bấm &ldquo;Thêm đơn vị học tập&rdquo; ở trên để tạo mới.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                  {learningUnits.map((unit: TranscriptLearningUnit) => {
                    const expr = getLuExpression(unit);
                    const read = getLuReading(unit);
                    const mean = getLuMeaning(unit);
                    const jaMean = getLuJapaneseMeaning(unit);
                    const jlpt = getLuJlptLevel(unit, proficiencyLevels);
                    const kType = getLuKnowledgeType(unit);
                    const colName = getLuCollectionName(unit);

                    // Type label & badge styling
                    let typeLabel = kType;
                    let typeBadgeClass = "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700";
                    if (kType === "Terminology") {
                      typeLabel = "Thuật ngữ (Terminology)";
                      typeBadgeClass = "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20";
                    } else if (kType === "Collocation") {
                      typeLabel = "Cụm từ / Quán dụng";
                      typeBadgeClass = "bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/20";
                    } else if (kType === "Grammar") {
                      typeLabel = "Ngữ pháp (Grammar)";
                      typeBadgeClass = "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20";
                    } else if (kType === "ProperNoun") {
                      typeLabel = "Danh từ riêng";
                      typeBadgeClass = "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20";
                    } else if (kType === "Word") {
                      typeLabel = "Từ vựng (Word)";
                      typeBadgeClass = "bg-[#5B8267]/12 dark:bg-[#5B8267]/25 text-[#3d654a] dark:text-[#b5dec0] border-[#5B8267]/25 dark:border-[#7da78c]/45";
                    }

                    return (
                      <div
                        key={unit.id}
                        className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#16202a] hover:border-slate-300 dark:hover:border-slate-700 transition-all flex items-start justify-between gap-3"
                      >
                        {/* Word info */}
                        <div className="space-y-1.5 min-w-0 flex-1">
                          {/* Badges */}
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#5B8267]/15 dark:bg-[#5B8267]/25 text-[#3d654a] dark:text-[#b5dec0] border border-[#5B8267]/25 dark:border-[#7da78c]/45">
                              {jlpt}
                            </span>
                            <span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border ${typeBadgeClass}`}>
                              {typeLabel}
                            </span>
                            {colName && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] text-slate-500 bg-slate-200/70 dark:bg-slate-800 border border-slate-300/60 dark:border-slate-700">
                                {colName}
                              </span>
                            )}
                          </div>

                          {/* Expression & Reading */}
                          <div className="flex items-baseline gap-2 flex-wrap">
                            <span className="font-japanese text-base font-bold text-slate-900 dark:text-white">
                              {expr}
                            </span>
                            {read && read !== expr && (
                              <span className="font-japanese text-xs text-[#5B8267] dark:text-[#b5dec0] font-medium">
                                [{read}]
                              </span>
                            )}
                          </div>

                          {/* Meanings */}
                          <div className="space-y-0.5 text-xs">
                            <p className="text-slate-800 dark:text-slate-200 font-medium">
                              🇻🇳 {mean || "Chưa có nghĩa tiếng Việt"}
                            </p>
                            {jaMean && (
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-japanese">
                                🇯🇵 {jaMean}
                              </p>
                            )}
                            {unit.knowledgeMeaning?.description && (
                              <p className="text-[11px] text-amber-700 dark:text-amber-400 italic">
                                💡 {unit.knowledgeMeaning.description}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Action: View detail, Edit & Delete */}
                        <div className="flex items-center gap-1 shrink-0 pt-0.5">
                          <button
                            type="button"
                            onClick={() => onViewLearningUnitDetail?.(cue, unit)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-[#5B8267] hover:bg-[#5B8267]/10 transition-colors cursor-pointer"
                            title="Xem chi tiết đơn vị học tập từ API"
                          >
                            <Info className="w-3.5 h-3.5" />
                          </button>
                          {!isProcessing && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleStartEditLu(unit)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-950/30 transition-colors cursor-pointer"
                                title="Chỉnh sửa đơn vị học tập này (PUT /api/videos/.../learning-units/{id})"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteLu(unit)}
                                disabled={deletingLuId === unit.id}
                                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${deletingLuId === unit.id
                                  ? "text-slate-300 dark:text-slate-600 cursor-not-allowed"
                                  : "text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30"
                                  }`}
                                title="Xóa đơn vị học tập này khỏi phân đoạn"
                              >
                                {deletingLuId === unit.id ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin text-red-500" />
                                ) : (
                                  <Trash2 className="w-3.5 h-3.5" />
                                )}
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Summary Review Card */}
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#141d26] space-y-2 text-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Tóm tắt toàn diện phân đoạn #{cueIndex}:
              </span>

              <div className="space-y-1 font-mono text-[11px] text-slate-600 dark:text-slate-300">
                <p>
                  <strong>Thời lượng:</strong> {formatSecondsToTimestamp(startTime)} → {formatSecondsToTimestamp(endTime)} ({durationSec.toFixed(2)}s)
                </p>
                <div className="flex items-center gap-1.5">
                  <span><strong>Nhân vật:</strong></span>
                  {currentSpeaker ? (
                    <span className="inline-flex items-center gap-1 font-semibold text-slate-800 dark:text-slate-200">
                      {currentSpeaker.avatarUrl ? (
                        <img
                          src={currentSpeaker.avatarUrl}
                          alt={currentSpeaker.name}
                          className="w-3.5 h-3.5 rounded-full object-cover shrink-0"
                        />
                      ) : (
                        <span
                          className="w-3.5 h-3.5 rounded-full text-white text-[8px] font-bold flex items-center justify-center shrink-0"
                          style={{ backgroundColor: (currentSpeaker as any)?.themeColor || currentSpeaker.badgeColor }}
                        >
                          {currentSpeaker.name.charAt(0)}
                        </span>
                      )}
                      <span>{currentSpeaker.name}</span>
                    </span>
                  ) : (
                    <span>Chưa gán</span>
                  )}
                </div>
                <p>
                  <strong>Đơn vị học tập:</strong> {learningUnits.length} đơn vị
                </p>
              </div>

              <div className="pt-1 border-t border-slate-200 dark:border-slate-800 space-y-1">
                <p
                  className={`font-japanese text-sm font-bold transition-colors ${
                    !activeSpeakerColor ? "text-slate-900 dark:text-white" : ""
                  }`}
                  style={{ color: activeSpeakerColor || undefined }}
                >
                  {japaneseText}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {vietnameseMeaning}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ── Footer Navigation Actions (Prev, Next, Complete) ── */}
      <div className="p-3.5 sm:p-4 border-t border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-[#16202a] flex items-center justify-between gap-3 flex-wrap">
        <button
          type="button"
          onClick={onCancel}
          className="px-3 py-2 rounded-xl text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors"
        >
          Hủy &amp; Quay lại danh sách
        </button>

        <div className="flex items-center gap-2">
          {/* Back Step */}
          {currentStepIndex > 0 && (
            <button
              type="button"
              onClick={goToPrevStep}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 transition-colors shadow-xs"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Bước trước</span>
            </button>
          )}

          {/* Next Step or Save */}
          {(!isProcessing && currentStepIndex < STEPS.length - 1) || (isProcessing && currentStep === "timestamp") ? (
            <button
              type="button"
              onClick={goToNextStep}
              disabled={isInvalidStep1 || (currentStep === "vietnamese" && isVietnameseEmpty)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-colors ${isInvalidStep1 || (currentStep === "vietnamese" && isVietnameseEmpty)
                ? "bg-slate-300 dark:bg-slate-700 text-slate-400 dark:text-slate-500 cursor-not-allowed opacity-60"
                : "bg-[#5B8267] text-white hover:bg-[#4a6b54] shadow-sm cursor-pointer"
                }`}
              title={
                isInvalidStep1
                  ? "Không thể tiếp tục do có lỗi trùng mốc thời gian"
                  : currentStep === "vietnamese" && isVietnameseEmpty
                    ? "Vui lòng nhập bản dịch tiếng Việt trước khi tiếp tục"
                    : `Tiếp tục: ${STEPS[currentStepIndex + 1]?.shortTitle || "Tiếp theo"}`
              }
            >
              <span>Tiếp tục: {STEPS[currentStepIndex + 1]?.shortTitle || "Tiếp theo"}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void handleCompleteAndSave()}
              disabled={isInvalidStep1 || isVietnameseEmpty || isSaving}
              className={`inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-bold transition-all ${isInvalidStep1 || isVietnameseEmpty || isSaving
                ? "bg-slate-300 dark:bg-slate-700 text-slate-400 dark:text-slate-500 cursor-not-allowed opacity-60"
                : "bg-[#5B8267] text-white hover:bg-[#4a6b54] shadow-md cursor-pointer"
                }`}
              title={
                isInvalidStep1
                  ? "Không thể lưu do có lỗi trùng mốc thời gian"
                  : isVietnameseEmpty
                    ? "Vui lòng nhập bản dịch tiếng Việt"
                    : "Lưu thay đổi & Hoàn thành"
              }
            >
              {isSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{isSaving ? "Đang phân rã & lưu..." : "Lưu thay đổi & Hoàn thành"}</span>
            </button>
          )}
        </div>
      </div>

      {/* Bunsetsu Dependency Tree Syntax Diagram Modal */}
      {isDependencyModalOpen && (
        <BunsetsuInspectorModal
          isOpen={isDependencyModalOpen}
          onClose={() => setIsDependencyModalOpen(false)}
          bunsetsuList={bunsetsuList}
          japaneseText={japaneseText}
          furiganaHtml={furiganaHtml}
          vietnameseMeaning={vietnameseMeaning}
          startTime={startTime}
          endTime={endTime}
          confidence={cue.asrConfidence}
        />
      )}

      {/* ── Modal Xác Nhận Xoá Learning Unit (Giao diện chuẩn giống xoá phân đoạn) ── */}
      {confirmDeleteLu && isMounted && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[9999] w-screen h-screen flex items-center justify-center p-4 overflow-hidden"
        >
          {/* Full-screen backdrop tràn viền 100% viewport */}
          <div
            onClick={() => {
              if (!deletingLuId) setConfirmDeleteLu(null);
            }}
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
                  Xác nhận xoá đơn vị học tập?
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Thao tác này sẽ xoá đơn vị học tập khỏi phân đoạn #{cueIndex}. Bạn có thể thêm lại đơn vị này bất cứ lúc nào.
                </p>
              </div>
            </div>

            {/* Chi tiết đơn vị học tập cần xoá */}
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0e1720] border border-slate-200 dark:border-slate-800 space-y-1.5 text-xs">
              <div className="flex items-baseline gap-2 flex-wrap">
                <span className="font-japanese font-bold text-base text-slate-900 dark:text-white">
                  {getLuExpression(confirmDeleteLu)}
                </span>
                {getLuReading(confirmDeleteLu) && getLuReading(confirmDeleteLu) !== getLuExpression(confirmDeleteLu) && (
                  <span className="font-japanese text-xs text-[#5B8267] dark:text-[#b5dec0] font-medium">
                    [{getLuReading(confirmDeleteLu)}]
                  </span>
                )}
              </div>
              {getLuMeaning(confirmDeleteLu) && (
                <div className="text-slate-600 dark:text-slate-300 font-medium">
                  🇻🇳 {getLuMeaning(confirmDeleteLu)}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={deletingLuId !== null}
                onClick={() => setConfirmDeleteLu(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer disabled:opacity-50"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={deletingLuId !== null}
                onClick={handleConfirmDeleteLearningUnit}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-red-600 text-white hover:bg-red-700 transition-colors shadow-2xs cursor-pointer disabled:opacity-50"
              >
                {deletingLuId ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Đang xoá...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Xác nhận xoá</span>
                  </>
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
