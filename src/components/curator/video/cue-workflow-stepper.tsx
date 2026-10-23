"use client";

import React, { useState, useEffect, useMemo } from "react";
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
  Info,
  Trash2,
  Layers,
  Tag,
  Network,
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
  redistributeTimestampsEvenly,
  secondsToTimeSpan,
  timeSpanToSeconds,
  isJapaneseText,
} from "@/services/kuromoji-service";
import { TranscriptBunsetsu, TranscriptItem, TranscriptLearningUnit } from "@/types/curator-transcript";
import { BunsetsuInspectorModal } from "./bunsetsu-inspector-modal";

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

export function getLuJlptLevel(u: TranscriptLearningUnit): string {
  return u.knowledgeUnit?.proficiencyLevel || u.jlptLevel || "N5";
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
    label: "Tiếng Nhật & Kuromoji",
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
    label: "Nhân vật luyện nói",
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
  if (isNaN(seconds) || seconds < 0) return "00:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  const ms = Math.round((seconds % 1) * 100);
  if (ms > 0) {
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${String(ms).padStart(2, "0")}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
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
  cue: SubtitleCue;
  cueIndex: number;
  totalCues: number;
  allCues?: SubtitleCue[];
  characters: CharacterSpeaker[];
  currentVideoTime: number;
  onSeekTo: (seconds: number) => void;
  onSaveCue: (updatedCue: SubtitleCue) => void;
  onCancel: () => void;
  onOpenAddCharacterModal?: () => void;
}

export function CueWorkflowStepper({
  cue,
  cueIndex,
  totalCues,
  allCues,
  characters,
  currentVideoTime,
  onSeekTo,
  onSaveCue,
  onCancel,
  onOpenAddCharacterModal,
}: CueWorkflowStepperProps) {
  // Current active step in stepper
  const [currentStep, setCurrentStep] = useState<StepperStepId>("timestamp");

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
  const [isTokenizing, setIsTokenizing] = useState<boolean>(false);
  const [tokenizeSuccessMsg, setTokenizeSuccessMsg] = useState<string | null>(null);
  const [tokenizeErrorMsg, setTokenizeErrorMsg] = useState<string | null>(null);
  const [isDependencyModalOpen, setIsDependencyModalOpen] = useState<boolean>(false);

  // Step 3: Vietnamese Meaning
  const [vietnameseMeaning, setVietnameseMeaning] = useState<string>(cue.vietnameseMeaning);

  // Step 4: Speaker / Character
  const [speakerId, setSpeakerId] = useState<string | undefined>(cue.speakerId);
  const [quickAddName, setQuickAddName] = useState<string>("");
  const [isQuickAddingChar, setIsQuickAddingChar] = useState<boolean>(false);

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

  // State for adding a new Learning Unit
  const [isAddingLu, setIsAddingLu] = useState<boolean>(false);
  const [newLuSurface, setNewLuSurface] = useState<string>("");
  const [newLuReading, setNewLuReading] = useState<string>("");
  const [newLuMeaning, setNewLuMeaning] = useState<string>("");
  const [newLuJapaneseMeaning, setNewLuJapaneseMeaning] = useState<string>("");
  const [newLuType, setNewLuType] = useState<string>("Word"); // Word, Terminology, Collocation, Grammar, ProperNoun
  const [newLuJlpt, setNewLuJlpt] = useState<string>("N3");
  const [newLuCollection, setNewLuCollection] = useState<string>("Business Domain");

  // Sync state if cue prop changes
  useEffect(() => {
    setStartTime(cue.startTime);
    setEndTime(cue.endTime);
    setStartTimeStr(formatSecondsToXX(cue.startTime));
    setEndTimeStr(formatSecondsToXX(cue.endTime));
    setJapaneseText(cue.japaneseText);
    setFuriganaHtml(cue.furiganaHtml);
    setBunsetsuList(cue.bunsetsuList);
    setTranscriptItems(cue.transcriptItems || []);
    setVietnameseMeaning(cue.vietnameseMeaning);
    setSpeakerId(cue.speakerId);

    const initialLus = cue.learningUnits && cue.learningUnits.length > 0
      ? cue.learningUnits
      : cue.originalSegment?.learningUnits && cue.originalSegment.learningUnits.length > 0
        ? cue.originalSegment.learningUnits
        : [];
    setLearningUnits(initialLus);
    setIsAddingLu(false);
    setCurrentStep("timestamp");
  }, [cue.id]);

  // Current Step Index (0-based)
  const currentStepIndex = useMemo(
    () => STEPS.findIndex((s) => s.id === currentStep),
    [currentStep]
  );

  const durationSec = useMemo(
    () => Math.max(0, endTime - startTime),
    [startTime, endTime]
  );

  const currentSpeaker = useMemo(
    () => characters.find((c) => c.id === speakerId),
    [characters, speakerId]
  );

  // ── Timestamp Validation: Check for token collisions / identical timestamps ──
  const tokenOverlapErrors: TokenOverlapError[] = useMemo(() => {
    if (!transcriptItems || transcriptItems.length < 2) return [];
    const errors: TokenOverlapError[] = [];

    for (let i = 0; i < transcriptItems.length; i++) {
      const itA = transcriptItems[i];
      const { start: startA, end: endA } = getItemRange(itA);
      const surfaceA = itA.surface || itA.text || `#${i + 1}`;

      for (let j = i + 1; j < transcriptItems.length; j++) {
        const itB = transcriptItems[j];
        const { start: startB, end: endB } = getItemRange(itB);
        const surfaceB = itB.surface || itB.text || `#${j + 1}`;

        if (itA.startTime && itB.startTime) {
          // 1. Trùng mốc thời gian hoàn toàn
          if (Math.abs(startA - startB) < 0.02 && Math.abs(endA - endB) < 0.02) {
            errors.push({
              indexA: i,
              indexB: j,
              wordA: surfaceA,
              wordB: surfaceB,
              timeA: `${formatSecondsToXX(startA)} - ${formatSecondsToXX(endA)}`,
              timeB: `${formatSecondsToXX(startB)} - ${formatSecondsToXX(endB)}`,
              reason: `trùng mốc thời gian hoàn toàn`,
            });
          }
          // 2. Chồng lấn thời gian (từ B bắt đầu trước khi từ A kết thúc)
          else if (startB < endA - 0.03) {
            errors.push({
              indexA: i,
              indexB: j,
              wordA: surfaceA,
              wordB: surfaceB,
              timeA: `${formatSecondsToXX(startA)} - ${formatSecondsToXX(endA)}`,
              timeB: `${formatSecondsToXX(startB)} - ${formatSecondsToXX(endB)}`,
              reason: `bị đè mốc thời gian lên nhau`,
            });
          }
        }
      }
    }
    return errors;
  }, [transcriptItems]);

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

  // Flag cấm lưu/chuyển bước khi có lỗi mốc thời gian
  const isInvalidStep1 = useMemo(() => {
    return startTime >= endTime || tokenOverlapErrors.length > 0 || !!cueOverlapError;
  }, [startTime, endTime, tokenOverlapErrors.length, cueOverlapError]);

  // ── Step 1 Helpers ────────────────────────────────────────────────────────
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

  const handleUpdateTokenTimestamp = (idx: number, newStart: number, newEnd: number) => {
    setTranscriptItems((prev) =>
      prev.map((it, i) => {
        if (i !== idx) return it;
        return {
          ...it,
          startTime: secondsToTimeSpan(newStart),
          endTime: secondsToTimeSpan(newEnd),
        };
      })
    );
  };

  const handleAutoRedistributeTokens = () => {
    if (!transcriptItems.length) return;
    const startSpan = secondsToTimeSpan(startTime);
    const endSpan = secondsToTimeSpan(endTime);
    const redistributed = redistributeTimestampsEvenly(transcriptItems, startSpan, endSpan);
    setTranscriptItems(redistributed);
    setTokenizeSuccessMsg("✓ Đã phân bổ đều thời lượng cho các từ trong câu (đã xử lý hết trùng lặp)!");
    setTimeout(() => setTokenizeSuccessMsg(null), 3500);
  };

  // ── Step 2 Kuromoji Tokenizer ──────────────────────────────────────────────
  const handleRunKuromojiTokenizer = async () => {
    if (!japaneseText.trim()) return;
    setTokenizeErrorMsg(null);
    setTokenizeSuccessMsg(null);

    // Validate nếu không phải là chữ Nhật thì không phân rã
    if (!isJapaneseText(japaneseText.trim())) {
      setTokenizeErrorMsg(
        "Văn bản không phải là chữ Nhật! Kuromoji chỉ phân rã các câu chứa chữ Nhật (Kanji, Hiragana hoặc Katakana)."
      );
      return;
    }

    try {
      setIsTokenizing(true);

      const startSpan = secondsToTimeSpan(startTime);
      const endSpan = secondsToTimeSpan(endTime);

      const result = await tokenizeJapaneseSegment(japaneseText.trim(), startSpan, endSpan);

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

      const newFurigana = generateFuriganaHtml(result.bunsetsus) || japaneseText.trim();

      setBunsetsuList(newBunsetsus);
      setTranscriptItems(result.items);
      setFuriganaHtml(newFurigana);
      setTokenizeSuccessMsg(`✓ Đã phân tích thành ${newBunsetsus.length} Bunsetsu & ${result.items.length} Token.`);
      setTimeout(() => setTokenizeSuccessMsg(null), 4000);
    } catch (err: any) {
      console.warn("Lỗi phân tích Kuromoji:", err);
      setTokenizeErrorMsg(err?.message || "Không thể phân rã từ bằng Kuromoji. Vui lòng kiểm tra lại văn bản.");
    } finally {
      setIsTokenizing(false);
    }
  };

  // ── Step Navigation ────────────────────────────────────────────────────────
  const goToNextStep = () => {
    if (currentStep === "timestamp" && isInvalidStep1) {
      return;
    }
    if (currentStepIndex < STEPS.length - 1) {
      setCurrentStep(STEPS[currentStepIndex + 1].id);
    }
  };

  const goToPrevStep = () => {
    if (currentStepIndex > 0) {
      setCurrentStep(STEPS[currentStepIndex - 1].id);
    }
  };

  // ── Step 5 Learning Unit CRUD Helpers (Curator mock-transcripts schema) ───
  const handleAddLearningUnit = () => {
    if (!newLuSurface.trim()) return;
    const nowId = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const newUnit: TranscriptLearningUnit = {
      id: `lu-${nowId}`,
      knowledgeUnit: {
        id: `ku-${nowId}`,
        knowledgeType: newLuType,
        sourceType: "Defined",
        proficiencyLevel: newLuJlpt,
        expression: newLuSurface.trim(),
        reading: newLuReading.trim() || newLuSurface.trim(),
        audioKey: null,
        isActive: true,
        knowledgeCollection: {
          id: `kc-${nowId}`,
          scope: newLuCollection.includes("Domain") ? "Domain" : "General",
          type: "Mixed",
          name: newLuCollection,
          description: `Bộ sưu tập ${newLuCollection}`,
        },
      },
      knowledgeMeaning: {
        id: `km-${nowId}`,
        sortOrder: 1,
        meaning: newLuMeaning.trim() || "Chưa có nghĩa",
        japaneseMeaning: newLuJapaneseMeaning.trim() || undefined,
        description: undefined,
        alternativeMeaningCount: 1,
        alternativeMeanings: [],
      },
      detectionMethod: "CuratorManual",
      confidence: 1,
      isReviewed: true,
      isApproved: true,
      tokenSurface: newLuSurface.trim(),
      expression: newLuSurface.trim(),
      reading: newLuReading.trim() || newLuSurface.trim(),
      meaningVi: newLuMeaning.trim() || "Chưa có nghĩa",
      meaning: newLuMeaning.trim() || "Chưa có nghĩa",
      jlptLevel: newLuJlpt,
      type: newLuType,
      collection: newLuCollection,
    };
    setLearningUnits((prev) => [...prev, newUnit]);
    setNewLuSurface("");
    setNewLuReading("");
    setNewLuMeaning("");
    setNewLuJapaneseMeaning("");
    setIsAddingLu(false);
  };

  const handleDeleteLearningUnit = (id: string) => {
    setLearningUnits((prev) => prev.filter((u) => u.id !== id));
  };

  // ── Final Save ─────────────────────────────────────────────────────────────
  const handleCompleteAndSave = () => {
    if (isInvalidStep1) {
      if (startTime >= endTime) {
        alert("Thời điểm bắt đầu phải nhỏ hơn thời điểm kết thúc!");
      } else if (tokenOverlapErrors.length > 0) {
        alert(`Không cho phép lưu: Phát hiện ${tokenOverlapErrors.length} lỗi trùng mốc thời gian giữa các từ trong câu! Vui lòng sửa hoặc bấm "Phân bổ đều thời lượng".`);
      } else if (cueOverlapError) {
        alert(`Không cho phép lưu: ${cueOverlapError}`);
      }
      return;
    }

    const updatedCue: SubtitleCue = {
      ...cue,
      startTime,
      endTime,
      japaneseText: japaneseText.trim(),
      furiganaHtml: furiganaHtml || japaneseText.trim(),
      vietnameseMeaning: vietnameseMeaning.trim(),
      bunsetsuList,
      transcriptItems,
      speakerId,
      isLearningUnit: (learningUnits && learningUnits.length > 0) || !!cue.isLearningUnit,
      isOovPinned: !!cue.isOovPinned,
      pinnedOovToken: cue.pinnedOovToken,
      isDriftFlagged: startTime >= endTime,
      learningUnits,
    };

    onSaveCue(updatedCue);
  };

  return (
    <div className="bg-white dark:bg-[#121920] rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col overflow-hidden animate-in fade-in duration-200">
      {/* ── Top Header Bar: Cue Index & Close ── */}
      <div className="p-3.5 sm:p-4 border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-[#16202a] flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-7 h-7 rounded-lg bg-[#5B8267]/15 text-[#5B8267] font-bold text-xs flex items-center justify-center shrink-0 border border-[#5B8267]/25">
            #{cueIndex}
          </span>
          <div className="truncate">
            <h3 className="text-xs sm:text-sm font-bold text-slate-800 dark:text-white truncate flex items-center gap-2">
              <span>Biên tập phân đoạn</span>
              <span className="text-[11px] font-normal text-slate-400">
                ({cueIndex}/{totalCues})
              </span>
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
            onClick={handleCompleteAndSave}
            disabled={isInvalidStep1}
            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors shadow-xs ${
              isInvalidStep1
                ? "bg-slate-300 dark:bg-slate-700 text-slate-400 dark:text-slate-500 cursor-not-allowed opacity-60"
                : "bg-[#5B8267] text-white hover:bg-[#4a6b54] cursor-pointer"
            }`}
            title={isInvalidStep1 ? "Không thể lưu do có lỗi mốc thời gian" : "Lưu ngay thay đổi"}
          >
            <Check className="w-3.5 h-3.5" />
            <span>Lưu nhanh</span>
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

            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setCurrentStep(s.id)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${isCurrent
                  ? "bg-[#5B8267] text-white shadow-xs"
                  : isCompleted
                    ? "bg-white dark:bg-[#16202a] text-[#5B8267] dark:text-[#7ba989] border border-[#5B8267]/25 hover:bg-[#5B8267]/10"
                    : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-white/60 dark:hover:bg-slate-800/40"
                  }`}
              >
                <span
                  className={`w-4 h-4 rounded-full text-[10px] flex items-center justify-center font-bold ${isCurrent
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
                    placeholder="00:00"
                    className="w-full px-3 py-1.5 text-xs font-mono font-bold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101720] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
                  />
                  <span className="text-xs text-slate-400 font-mono shrink-0">xx:xx</span>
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
              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/60 dark:bg-[#16202a] space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#2E90D9]" />
                    <span>Kết thúc (End)</span>
                  </label>
                  <span className="text-[11px] font-mono font-bold text-[#2E90D9]">
                    {formatSecondsToXX(endTime)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={endTimeStr}
                    onChange={(e) => handleEndTimeChange(e.target.value)}
                    onBlur={handleBlurEnd}
                    placeholder="00:00"
                    className="w-full px-3 py-1.5 text-xs font-mono font-bold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101720] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
                  />
                  <span className="text-xs text-slate-400 font-mono shrink-0">xx:xx</span>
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

            {/* Validation warning: Start >= End */}
            {startTime >= endTime && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>Thời điểm bắt đầu phải nhỏ hơn thời điểm kết thúc!</span>
              </div>
            )}

            {/* Validation warning: Segment overlaps another cue in video */}
            {cueOverlapError && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-700 dark:text-red-300 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-red-500 shrink-0" />
                <span>{cueOverlapError}</span>
              </div>
            )}

            {/* Validation warning: Word token collision / overlap */}
            {tokenOverlapErrors.length > 0 && (
              <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-700 dark:text-red-300 text-xs space-y-2">
                <div className="flex items-center gap-2 font-bold text-sm">
                  <AlertTriangle className="w-4 h-4 text-red-500 shrink-0" />
                  <span>Không cho phép lưu: Phát hiện {tokenOverlapErrors.length} lỗi trùng mốc thời gian giữa các từ!</span>
                </div>
                <ul className="list-disc list-inside space-y-1 text-[11px] text-red-600 dark:text-red-400">
                  {tokenOverlapErrors.slice(0, 3).map((err, i) => (
                    <li key={i}>
                      Từ <strong>&quot;{err.wordA}&quot;</strong> ({err.timeA}) và từ <strong>&quot;{err.wordB}&quot;</strong> ({err.timeB}) {err.reason}.
                    </li>
                  ))}
                  {tokenOverlapErrors.length > 3 && (
                    <li>... và {tokenOverlapErrors.length - 3} cặp từ bị trùng mốc khác.</li>
                  )}
                </ul>
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={handleAutoRedistributeTokens}
                    className="px-3 py-1.5 rounded-lg bg-red-600 text-white font-semibold text-xs hover:bg-red-700 transition-colors shadow-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>⚡ Tự động sửa trùng lặp &amp; phân bổ đều</span>
                  </button>
                </div>
              </div>
            )}

            {/* Word Tokens Table / List */}
            {transcriptItems.length > 0 && (
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#16202a] border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div className="text-xs text-slate-700 dark:text-slate-300 font-semibold flex items-center gap-2">
                    <span>Có {transcriptItems.length} từ tố trong câu thoại này:</span>
                    {tokenOverlapErrors.length > 0 ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-500/15 text-red-600 dark:text-red-400 border border-red-500/30 flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" />
                        <span>{tokenOverlapErrors.length} lỗi trùng mốc</span>
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                        <Check className="w-3 h-3" />
                        <span>Mốc hợp lệ</span>
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={handleAutoRedistributeTokens}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#2E90D9]/10 text-[#2E90D9] hover:bg-[#2E90D9]/20 transition-colors cursor-pointer border border-[#2E90D9]/20 shadow-2xs"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Phân bổ đều thời lượng cho từng từ</span>
                  </button>
                </div>

                {/* Token List with xx:xx Format */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
                  {transcriptItems.map((item, idx) => {
                    const surface = item.surface || item.text || "";
                    const range = getItemRange(item);
                    const isConflicting = tokenOverlapErrors.some(
                      (err) => err.indexA === idx || err.indexB === idx
                    );

                    return (
                      <div
                        key={item.id || idx}
                        className={`p-2 rounded-xl border flex items-center justify-between gap-2 text-xs transition-all ${
                          isConflicting
                            ? "bg-red-50/70 dark:bg-red-950/30 border-red-400 dark:border-red-800/80 ring-1 ring-red-400/30"
                            : "bg-white dark:bg-[#101720] border-slate-200 dark:border-slate-800"
                        }`}
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="font-mono text-[10px] text-slate-400 shrink-0">#{item.sequence || idx + 1}</span>
                          <span className="font-japanese font-bold text-slate-900 dark:text-white truncate">
                            {surface}
                          </span>
                          {isConflicting && (
                            <span className="text-[10px] text-red-500 font-bold shrink-0" title="Trùng mốc thời gian!">
                              ⚠️
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1 font-mono text-[11px] shrink-0">
                          <input
                            type="text"
                            value={formatSecondsToXX(range.start)}
                            onChange={(e) => {
                              const newSec = parseXXToSeconds(e.target.value);
                              handleUpdateTokenTimestamp(idx, newSec, range.end);
                            }}
                            className={`w-16 px-1.5 py-0.5 rounded text-center border font-mono text-[11px] ${
                              isConflicting
                                ? "border-red-400 bg-red-100/50 dark:bg-red-900/30 text-red-700 dark:text-red-300 font-bold"
                                : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300"
                            }`}
                            placeholder="00:00"
                          />
                          <span className="text-slate-400">→</span>
                          <input
                            type="text"
                            value={formatSecondsToXX(range.end)}
                            onChange={(e) => {
                              const newSec = parseXXToSeconds(e.target.value);
                              handleUpdateTokenTimestamp(idx, range.start, newSec);
                            }}
                            className={`w-16 px-1.5 py-0.5 rounded text-center border font-mono text-[11px] ${
                              isConflicting
                                ? "border-red-400 bg-red-100/50 dark:bg-red-900/30 text-red-700 dark:text-red-300 font-bold"
                                : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300"
                            }`}
                            placeholder="00:00"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {tokenizeSuccessMsg && (
              <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs flex items-center gap-1.5">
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
                Bước 2 · Câu gốc tiếng Nhật &amp; Phân tích Kuromoji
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
                <span>{isTokenizing ? "Đang phân tích Kuromoji..." : "⚡ Phân tích lại cú pháp Kuromoji & Furigana"}</span>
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
              <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs flex items-center gap-1.5">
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
                className="font-japanese text-base sm:text-lg font-bold text-slate-900 dark:text-white furigana-line select-none py-1"
                style={{ lineHeight: 2.2 }}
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
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#5B8267]/10 hover:bg-[#5B8267]/20 text-[#5B8267] dark:text-[#7ba989] border border-[#5B8267]/30 transition-colors shadow-2xs cursor-pointer"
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
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Bước 3 · Bản dịch tiếng Việt
              </h4>
            </div>

            {/* Source Japanese reference */}
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#16202a] border border-slate-200 dark:border-slate-800 space-y-1">
              <span className="text-[11px] font-semibold text-slate-400">Câu tiếng Nhật gốc:</span>
              <p className="font-japanese text-sm font-bold text-slate-800 dark:text-white">
                {japaneseText}
              </p>
            </div>

            {/* Vietnamese Input Area */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Bản dịch tiếng Việt (Ý nghĩa đàm thoại):
              </label>
              <textarea
                rows={3}
                value={vietnameseMeaning}
                onChange={(e) => setVietnameseMeaning(e.target.value)}
                placeholder="Nhập bản dịch tiếng Việt cho câu này..."
                className="w-full p-3 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101720] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267] shadow-xs"
              />
            </div>

            {/* Bilingual preview card */}
            <div className="p-3.5 rounded-xl border border-emerald-500/20 bg-emerald-500/5 dark:bg-emerald-500/10 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#5B8267] dark:text-[#7ba989]">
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
            BƯỚC 4: PHÂN VAI NHÂN VẬT LUYỆN NÓI
        ══════════════════════════════════════════════════════════════════════ */}
        {currentStep === "speaker" && (
          <div className="space-y-4 animate-in fade-in duration-150">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Bước 4 · Phân vai nhân vật luyện nói
              </h4>
            </div>

            {/* Characters Radio Cards Grid */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Chọn nhân vật phát âm câu này:
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {characters.map((ch) => {
                  const isSelected = speakerId === ch.id;

                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => setSpeakerId(ch.id)}
                      className={`p-3 rounded-xl border text-left transition-all flex items-center justify-between gap-3 cursor-pointer ${isSelected
                        ? "bg-[#5B8267]/10 border-[#5B8267] shadow-xs"
                        : "bg-white dark:bg-[#16202a] border-slate-200 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600"
                        }`}
                    >
                      <div className="flex items-center gap-2.5 truncate">
                        <span
                          className="w-7 h-7 rounded-full text-white text-xs font-bold flex items-center justify-center shrink-0 shadow-xs"
                          style={{ backgroundColor: ch.badgeColor }}
                        >
                          {ch.name.charAt(0)}
                        </span>
                        <div className="truncate">
                          <p className="text-xs font-bold text-slate-800 dark:text-white truncate">
                            {ch.name}
                          </p>
                          {ch.japaneseName && (
                            <p className="text-[10px] font-japanese text-slate-400 truncate">
                              {ch.japaneseName}
                            </p>
                          )}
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
                  onClick={() => setSpeakerId(undefined)}
                  className={`p-3 rounded-xl border text-left transition-all flex items-center justify-between gap-3 cursor-pointer ${!speakerId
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

            {/* Quick add character option */}
            {onOpenAddCharacterModal && (
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80">
                <button
                  type="button"
                  onClick={onOpenAddCharacterModal}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#5B8267] hover:bg-[#5B8267]/10 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Quản lý &amp; Thêm nhân vật mới</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════════════
            BƯỚC 5: THẨM ĐỊNH HỌC TẬP & HOÀN TẤT
        ══════════════════════════════════════════════════════════════════════ */}
        {currentStep === "learning-unit" && (
          <div className="space-y-4 animate-in fade-in duration-150">
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Bước 5 · Thẩm định Đơn vị học tập &amp; Hoàn tất
              </h4>
            </div>

            {/* ── Learning Units Management Panel ── */}
            <div className="p-3.5 sm:p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151e28] shadow-xs space-y-3">
              {/* Panel Actions */}
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {learningUnits.length} đơn vị học tập
                </span>
                <button
                  type="button"
                  onClick={() => setIsAddingLu(!isAddingLu)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[11px] font-bold bg-[#5B8267] hover:bg-[#4a6b54] text-white shadow-xs transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Thêm đơn vị học tập</span>
                </button>
              </div>

              {/* Add New Learning Unit Form */}
              {isAddingLu && (
                <div className="p-3.5 rounded-xl border border-[#5B8267]/30 bg-[#5B8267]/5 dark:bg-[#5B8267]/10 space-y-3 animate-in fade-in duration-150">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800 dark:text-white flex items-center gap-1.5">
                      <Plus className="w-3.5 h-3.5 text-[#5B8267]" />
                      <span>Thêm Đơn vị học tập mới (Curator Schema)</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsAddingLu(false)}
                      className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5">
                    <div>
                      <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Mặt chữ (Expression / Kanji) *
                      </label>
                      <input
                        type="text"
                        value={newLuSurface}
                        onChange={(e) => setNewLuSurface(e.target.value)}
                        placeholder="VD: 初回訪問, 挨拶..."
                        className="mt-1 w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#101720] text-slate-900 dark:text-white font-japanese font-semibold focus:outline-none focus:border-[#5B8267]"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Cách đọc (Reading / Hiragana)
                      </label>
                      <input
                        type="text"
                        value={newLuReading}
                        onChange={(e) => setNewLuReading(e.target.value)}
                        placeholder="VD: しょかいほうもん, あいさつ..."
                        className="mt-1 w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#101720] text-slate-900 dark:text-white font-japanese focus:outline-none focus:border-[#5B8267]"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Cấp độ JLPT (Proficiency)
                      </label>
                      <select
                        value={newLuJlpt}
                        onChange={(e) => setNewLuJlpt(e.target.value)}
                        className="mt-1 w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#101720] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
                      >
                        <option value="N5">N5 (Cơ bản)</option>
                        <option value="N4">N4 (Sơ cấp)</option>
                        <option value="N3">N3 (Trung cấp)</option>
                        <option value="N2">N2 (Thượng cấp)</option>
                        <option value="N1">N1 (Cao cấp)</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Loại kiến thức (KnowledgeType)
                      </label>
                      <select
                        value={newLuType}
                        onChange={(e) => setNewLuType(e.target.value)}
                        className="mt-1 w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#101720] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
                      >
                        <option value="Word">Từ vựng (Word)</option>
                        <option value="Terminology">Thuật ngữ (Terminology)</option>
                        <option value="Collocation">Cụm từ / Quán dụng (Collocation)</option>
                        <option value="Grammar">Ngữ pháp (Grammar)</option>
                        <option value="ProperNoun">Danh từ riêng (ProperNoun)</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                    <div>
                      <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Ý nghĩa tiếng Việt (Meaning) *
                      </label>
                      <input
                        type="text"
                        value={newLuMeaning}
                        onChange={(e) => setNewLuMeaning(e.target.value)}
                        placeholder="VD: Chuyến thăm lần đầu, Lời chào hỏi..."
                        className="mt-1 w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#101720] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Giải nghĩa tiếng Nhật (JapaneseMeaning)
                      </label>
                      <input
                        type="text"
                        value={newLuJapaneseMeaning}
                        onChange={(e) => setNewLuJapaneseMeaning(e.target.value)}
                        placeholder="VD: 初めて相手を訪ねること..."
                        className="mt-1 w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#101720] text-slate-900 dark:text-white font-japanese focus:outline-none focus:border-[#5B8267]"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Bộ sưu tập (KnowledgeCollection)
                      </label>
                      <select
                        value={newLuCollection}
                        onChange={(e) => setNewLuCollection(e.target.value)}
                        className="mt-1 w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#101720] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
                      >
                        <option value="Business Domain">Business Domain (Thuật ngữ công sở)</option>
                        <option value="IT Domain">IT Domain (Thuật ngữ IT)</option>
                        <option value="Keigo (敬語)">Keigo (敬語 - Kính ngữ)</option>
                        <option value="General Vocabulary">General Vocabulary (Từ vựng thông dụng)</option>
                        <option value="Grammar Collection">Grammar Collection (Ngữ pháp)</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-1 border-t border-[#5B8267]/20">
                    <button
                      type="button"
                      onClick={() => setIsAddingLu(false)}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-200/50 dark:hover:bg-slate-800 transition-colors"
                    >
                      Hủy
                    </button>
                    <button
                      type="button"
                      onClick={handleAddLearningUnit}
                      disabled={!newLuSurface.trim()}
                      className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[#5B8267] hover:bg-[#4a6b54] text-white disabled:opacity-50 disabled:cursor-not-allowed shadow-xs transition-colors cursor-pointer"
                    >
                      ✓ Lưu đơn vị
                    </button>
                  </div>
                </div>
              )}

              {/* Learning Units Card List */}
              {learningUnits.length === 0 ? (
                <div className="py-6 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-xl space-y-2">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Chưa có đơn vị học tập nào cho phân đoạn này trong mock-transcripts.
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Bấm &ldquo;Thêm đơn vị học tập&rdquo; ở trên để tạo mới.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                  {learningUnits.map((unit) => {
                    const expr = getLuExpression(unit);
                    const read = getLuReading(unit);
                    const mean = getLuMeaning(unit);
                    const jaMean = getLuJapaneseMeaning(unit);
                    const jlpt = getLuJlptLevel(unit);
                    const kType = getLuKnowledgeType(unit);
                    const colName = getLuCollectionName(unit);
                    const isReviewed = unit.isReviewed ?? unit.isApproved ?? true;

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
                      typeBadgeClass = "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20";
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
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#5B8267]/15 text-[#5B8267] border border-[#5B8267]/25">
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
                            {unit.detectionMethod && (
                              <span className="text-[10px] text-slate-400 font-mono">
                                [{unit.detectionMethod}]
                              </span>
                            )}
                            {isReviewed && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                                Đã duyệt
                              </span>
                            )}
                          </div>

                          {/* Expression & Reading */}
                          <div className="flex items-baseline gap-2 flex-wrap">
                            <span className="font-japanese text-base font-bold text-slate-900 dark:text-white">
                              {expr}
                            </span>
                            {read && read !== expr && (
                              <span className="font-japanese text-xs text-emerald-600 dark:text-emerald-400 font-medium">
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

                        {/* Action: Delete only */}
                        <div className="flex items-center shrink-0 pt-0.5">
                          <button
                            type="button"
                            onClick={() => handleDeleteLearningUnit(unit.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer"
                            title="Xóa đơn vị học tập này"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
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
                  ⏱ <strong>Thời lượng:</strong> {formatSecondsToTimestamp(startTime)} → {formatSecondsToTimestamp(endTime)} ({durationSec.toFixed(2)}s)
                </p>
                <p>
                  👤 <strong>Nhân vật:</strong> {currentSpeaker ? currentSpeaker.name : "Chưa gán"}
                </p>
                <p>
                  📚 <strong>Đơn vị học tập:</strong> {learningUnits.length} đơn vị ({learningUnits.filter(u => (u.isReviewed ?? u.isApproved ?? true)).length} đã duyệt)
                </p>
              </div>

              <div className="pt-1 border-t border-slate-200 dark:border-slate-800 space-y-1">
                <p className="font-japanese text-sm font-bold text-slate-900 dark:text-white">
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
          {currentStepIndex < STEPS.length - 1 ? (
            <button
              type="button"
              onClick={goToNextStep}
              disabled={isInvalidStep1}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
                isInvalidStep1
                  ? "bg-slate-300 dark:bg-slate-700 text-slate-400 dark:text-slate-500 cursor-not-allowed opacity-60"
                  : "bg-[#5B8267] text-white hover:bg-[#4a6b54] shadow-sm cursor-pointer"
              }`}
              title={isInvalidStep1 ? "Không thể tiếp tục do có lỗi trùng mốc thời gian" : `Tiếp tục: ${STEPS[currentStepIndex + 1].shortTitle}`}
            >
              <span>Tiếp tục: {STEPS[currentStepIndex + 1].shortTitle}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleCompleteAndSave}
              disabled={isInvalidStep1}
              className={`inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                isInvalidStep1
                  ? "bg-slate-300 dark:bg-slate-700 text-slate-400 dark:text-slate-500 cursor-not-allowed opacity-60"
                  : "bg-[#5B8267] text-white hover:bg-[#4a6b54] shadow-md cursor-pointer animate-pulse"
              }`}
              title={isInvalidStep1 ? "Không thể lưu do có lỗi trùng mốc thời gian" : "Lưu thay đổi & Hoàn thành"}
            >
              <Check className="w-4 h-4" />
              <span>✓ Lưu thay đổi &amp; Hoàn thành</span>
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
    </div>
  );
}
