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
  Bookmark,
  Pin,
  Check,
  X,
  Plus,
  ArrowRight,
  Info,
  Trash2,
  Edit2,
  BookOpen,
  Layers,
  Tag,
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
} from "@/services/kuromoji-service";
import { TranscriptBunsetsu, TranscriptItem, TranscriptLearningUnit } from "@/types/curator-transcript";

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

interface CueWorkflowStepperProps {
  cue: SubtitleCue;
  cueIndex: number;
  totalCues: number;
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
  characters,
  currentVideoTime,
  onSeekTo,
  onSaveCue,
  onCancel,
  onOpenAddCharacterModal,
}: CueWorkflowStepperProps) {
  // Current active step in stepper
  const [currentStep, setCurrentStep] = useState<StepperStepId>("timestamp");

  // Step 1: Timestamps
  const [startTime, setStartTime] = useState<number>(cue.startTime);
  const [endTime, setEndTime] = useState<number>(cue.endTime);

  // Step 2: Japanese & Tokenizer
  const [japaneseText, setJapaneseText] = useState<string>(cue.japaneseText);
  const [furiganaHtml, setFuriganaHtml] = useState<string>(cue.furiganaHtml);
  const [bunsetsuList, setBunsetsuList] = useState<Bunsetsu[]>(cue.bunsetsuList);
  const [transcriptItems, setTranscriptItems] = useState<TranscriptItem[]>(cue.transcriptItems || []);
  const [isTokenizing, setIsTokenizing] = useState<boolean>(false);
  const [tokenizeSuccessMsg, setTokenizeSuccessMsg] = useState<string | null>(null);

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

  // State for editing a Learning Unit
  const [editingLuId, setEditingLuId] = useState<string | null>(null);
  const [editLuSurface, setEditLuSurface] = useState<string>("");
  const [editLuReading, setEditLuReading] = useState<string>("");
  const [editLuMeaning, setEditLuMeaning] = useState<string>("");
  const [editLuJapaneseMeaning, setEditLuJapaneseMeaning] = useState<string>("");
  const [editLuType, setEditLuType] = useState<string>("Word");
  const [editLuJlpt, setEditLuJlpt] = useState<string>("N3");
  const [editLuCollection, setEditLuCollection] = useState<string>("Business Domain");

  const [isLearningUnit, setIsLearningUnit] = useState<boolean>(
    !!cue.isLearningUnit || (cue.learningUnits ? cue.learningUnits.length > 0 : false)
  );
  const [isOovPinned, setIsOovPinned] = useState<boolean>(!!cue.isOovPinned);
  const [pinnedOovToken, setPinnedOovToken] = useState<string>(cue.pinnedOovToken || "");

  // Sync state if cue prop changes
  useEffect(() => {
    setStartTime(cue.startTime);
    setEndTime(cue.endTime);
    setJapaneseText(cue.japaneseText);
    setFuriganaHtml(cue.furiganaHtml);
    setBunsetsuList(cue.bunsetsuList);
    setTranscriptItems(cue.transcriptItems || []);
    setVietnameseMeaning(cue.vietnameseMeaning);
    setSpeakerId(cue.speakerId);
    setIsLearningUnit(!!cue.isLearningUnit || (cue.learningUnits ? cue.learningUnits.length > 0 : false));
    setIsOovPinned(!!cue.isOovPinned);
    setPinnedOovToken(cue.pinnedOovToken || "");

    const initialLus = cue.learningUnits && cue.learningUnits.length > 0
      ? cue.learningUnits
      : cue.originalSegment?.learningUnits && cue.originalSegment.learningUnits.length > 0
        ? cue.originalSegment.learningUnits
        : [];
    setLearningUnits(initialLus);
    setIsAddingLu(false);
    setEditingLuId(null);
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

  // ── Step 1 Helpers ────────────────────────────────────────────────────────
  const handleSeekCue = () => {
    onSeekTo(startTime);
  };

  const handleSetStartToCurrentVideo = () => {
    const newStart = Math.max(0, currentVideoTime);
    setStartTime(parseFloat(newStart.toFixed(2)));
    if (newStart >= endTime) {
      setEndTime(parseFloat((newStart + 2.5).toFixed(2)));
    }
  };

  const handleSetEndToCurrentVideo = () => {
    const newEnd = Math.max(startTime + 0.5, currentVideoTime);
    setEndTime(parseFloat(newEnd.toFixed(2)));
  };

  const handleAutoRedistributeTokens = () => {
    if (!transcriptItems.length) return;
    const startSpan = secondsToTimeSpan(startTime);
    const endSpan = secondsToTimeSpan(endTime);
    const redistributed = redistributeTimestampsEvenly(transcriptItems, startSpan, endSpan);
    setTranscriptItems(redistributed);
    setTokenizeSuccessMsg("✓ Đã phân bổ đều thời lượng cho các từ trong câu!");
    setTimeout(() => setTokenizeSuccessMsg(null), 3000);
  };

  // ── Step 2 Kuromoji Tokenizer ──────────────────────────────────────────────
  const handleRunKuromojiTokenizer = async () => {
    if (!japaneseText.trim()) return;
    try {
      setIsTokenizing(true);
      setTokenizeSuccessMsg(null);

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
    } catch (err) {
      console.warn("Lỗi phân tích Kuromoji:", err);
    } finally {
      setIsTokenizing(false);
    }
  };

  // ── Step Navigation ────────────────────────────────────────────────────────
  const goToNextStep = () => {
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
    setIsLearningUnit(true);
    setNewLuSurface("");
    setNewLuReading("");
    setNewLuMeaning("");
    setNewLuJapaneseMeaning("");
    setIsAddingLu(false);
  };

  const handleDeleteLearningUnit = (id: string) => {
    setLearningUnits((prev) => prev.filter((u) => u.id !== id));
    if (editingLuId === id) setEditingLuId(null);
  };

  const handleStartEditLu = (u: TranscriptLearningUnit) => {
    setEditingLuId(u.id);
    setEditLuSurface(getLuExpression(u));
    setEditLuReading(getLuReading(u));
    setEditLuMeaning(getLuMeaning(u));
    setEditLuJapaneseMeaning(getLuJapaneseMeaning(u));
    setEditLuType(getLuKnowledgeType(u));
    setEditLuJlpt(getLuJlptLevel(u));
    setEditLuCollection(getLuCollectionName(u));
  };

  const handleSaveEditLu = () => {
    if (!editingLuId || !editLuSurface.trim()) return;
    setLearningUnits((prev) =>
      prev.map((u) => {
        if (u.id !== editingLuId) return u;
        return {
          ...u,
          knowledgeUnit: {
            ...(u.knowledgeUnit || { id: `ku-${u.id}`, sourceType: "Defined", isActive: true }),
            expression: editLuSurface.trim(),
            reading: editLuReading.trim() || editLuSurface.trim(),
            proficiencyLevel: editLuJlpt,
            knowledgeType: editLuType,
            knowledgeCollection: {
              ...(u.knowledgeUnit?.knowledgeCollection || { id: `kc-${u.id}`, scope: "General", type: "Mixed" }),
              name: editLuCollection,
            },
          },
          knowledgeMeaning: {
            ...(u.knowledgeMeaning || { id: `km-${u.id}`, sortOrder: 1, alternativeMeaningCount: 1, alternativeMeanings: [] }),
            meaning: editLuMeaning.trim(),
            japaneseMeaning: editLuJapaneseMeaning.trim() || undefined,
          },
          tokenSurface: editLuSurface.trim(),
          expression: editLuSurface.trim(),
          reading: editLuReading.trim() || editLuSurface.trim(),
          meaningVi: editLuMeaning.trim(),
          meaning: editLuMeaning.trim(),
          type: editLuType,
          jlptLevel: editLuJlpt,
          collection: editLuCollection,
        };
      })
    );
    setEditingLuId(null);
  };

  const handleToggleApproveLu = (id: string) => {
    setLearningUnits((prev) =>
      prev.map((u) => {
        if (u.id !== id) return u;
        const currentReviewed = u.isReviewed ?? u.isApproved ?? true;
        return {
          ...u,
          isReviewed: !currentReviewed,
          isApproved: !currentReviewed,
        };
      })
    );
  };

  // Available tokens in cue not yet added as learning units
  const availableTokens = useMemo(() => {
    const existingSurfaces = new Set(learningUnits.map(getLuExpression));
    const list: { surface: string; reading: string; meaningVi: string; pos: string }[] = [];
    const seen = new Set<string>();
    (bunsetsuList || []).forEach((b) => {
      (b.tokens || []).forEach((t) => {
        const isPunct = /^[。、！？・\s0-9]+$/.test(t.surface);
        if (!isPunct && !existingSurfaces.has(t.surface) && !seen.has(t.surface)) {
          seen.add(t.surface);
          list.push({
            surface: t.surface,
            reading: t.furigana,
            meaningVi: t.meaningVi || "",
            pos: t.pos,
          });
        }
      });
    });
    return list;
  }, [bunsetsuList, learningUnits]);

  const handleQuickAddToken = (token: { surface: string; reading: string; meaningVi: string; pos: string }) => {
    const nowId = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const newUnit: TranscriptLearningUnit = {
      id: `lu-${nowId}`,
      knowledgeUnit: {
        id: `ku-${nowId}`,
        knowledgeType: "Word",
        sourceType: "Defined",
        proficiencyLevel: "N5",
        expression: token.surface,
        reading: token.reading,
        audioKey: null,
        isActive: true,
        knowledgeCollection: {
          id: `kc-${nowId}`,
          scope: "General",
          type: "Mixed",
          name: "General Vocabulary",
          description: "Từ vựng thông dụng trong phân đoạn",
        },
      },
      knowledgeMeaning: {
        id: `km-${nowId}`,
        sortOrder: 1,
        meaning: token.meaningVi || `Từ vựng [${token.pos}]`,
        description: undefined,
        alternativeMeaningCount: 1,
        alternativeMeanings: [],
      },
      detectionMethod: "TokenExtraction",
      confidence: 1,
      isReviewed: true,
      isApproved: true,
      tokenSurface: token.surface,
      expression: token.surface,
      reading: token.reading,
      meaningVi: token.meaningVi || `Từ vựng [${token.pos}]`,
      meaning: token.meaningVi || `Từ vựng [${token.pos}]`,
      type: "Word",
      jlptLevel: "N5",
      collection: "General Vocabulary",
    };
    setLearningUnits((prev) => [...prev, newUnit]);
    setIsLearningUnit(true);
  };

  // ── Final Save ─────────────────────────────────────────────────────────────
  const handleCompleteAndSave = () => {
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
      isLearningUnit: isLearningUnit || learningUnits.length > 0,
      isOovPinned,
      pinnedOovToken: isOovPinned ? pinnedOovToken.trim() || undefined : undefined,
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
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#5B8267] text-white hover:bg-[#4a6b54] transition-colors shadow-xs"
            title="Lưu ngay thay đổi"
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
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Bước 1 · Căn chỉnh mốc thời gian
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  Xác định thời điểm bắt đầu và kết thúc của câu thoại này trong video.
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full text-[11px] font-mono font-bold bg-[#5B8267]/10 text-[#5B8267] border border-[#5B8267]/20">
                {durationSec.toFixed(2)} giây
              </span>
            </div>

            {/* Inputs Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {/* Start Time */}
              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/60 dark:bg-[#16202a] space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#5B8267]" />
                    <span>Bắt đầu (Start)</span>
                  </label>
                  <span className="text-[11px] font-mono text-slate-400">
                    {formatSecondsToTimestamp(startTime)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    step="0.05"
                    min="0"
                    value={startTime}
                    onChange={(e) => setStartTime(Math.max(0, parseFloat(e.target.value) || 0))}
                    className="w-full px-3 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101720] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
                  />
                  <span className="text-xs text-slate-400 font-mono">giây</span>
                </div>
                <button
                  type="button"
                  onClick={handleSetStartToCurrentVideo}
                  className="w-full py-1 px-2 rounded text-[11px] font-medium bg-slate-200/70 dark:bg-slate-700/60 text-slate-700 dark:text-slate-300 hover:bg-slate-300/80 transition-colors cursor-pointer text-center"
                >
                  ⏱ Lấy mốc video hiện tại ({currentVideoTime.toFixed(2)}s)
                </button>
              </div>

              {/* End Time */}
              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/60 dark:bg-[#16202a] space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#2E90D9]" />
                    <span>Kết thúc (End)</span>
                  </label>
                  <span className="text-[11px] font-mono text-slate-400">
                    {formatSecondsToTimestamp(endTime)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    step="0.05"
                    min="0"
                    value={endTime}
                    onChange={(e) => setEndTime(Math.max(0, parseFloat(e.target.value) || 0))}
                    className="w-full px-3 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101720] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
                  />
                  <span className="text-xs text-slate-400 font-mono">giây</span>
                </div>
                <button
                  type="button"
                  onClick={handleSetEndToCurrentVideo}
                  className="w-full py-1 px-2 rounded text-[11px] font-medium bg-slate-200/70 dark:bg-slate-700/60 text-slate-700 dark:text-slate-300 hover:bg-slate-300/80 transition-colors cursor-pointer text-center"
                >
                  ⏱ Lấy mốc video hiện tại ({currentVideoTime.toFixed(2)}s)
                </button>
              </div>
            </div>

            {/* Validation warning if invalid */}
            {startTime >= endTime && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>Thời điểm bắt đầu phải nhỏ hơn thời điểm kết thúc!</span>
              </div>
            )}

            {/* Auto redistribute tokens button */}
            {transcriptItems.length > 0 && (
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#16202a] border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 flex-wrap">
                <div className="text-xs text-slate-600 dark:text-slate-400">
                  <span>Có {transcriptItems.length} từ tố trong câu thoại này.</span>
                </div>
                <button
                  type="button"
                  onClick={handleAutoRedistributeTokens}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#2E90D9]/10 text-[#2E90D9] hover:bg-[#2E90D9]/20 transition-colors cursor-pointer border border-[#2E90D9]/20"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Phân bổ đều thời lượng cho từng từ</span>
                </button>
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
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Bước 2 · Câu gốc tiếng Nhật &amp; Phân tích Kuromoji
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  Chỉnh sửa văn bản tiếng Nhật và chạy bộ bóc tách từ tố Sudachi/Kuromoji để tạo Furigana.
                </p>
              </div>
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
                onChange={(e) => setJapaneseText(e.target.value)}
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
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  Đoản ngữ Bunsetsu ({bunsetsuList.length}):
                </span>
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
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                Soạn thảo bản dịch tiếng Việt chuẩn ngữ cảnh, tự nhiên và dễ hiểu cho người học tiếng Nhật.
              </p>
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
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Bước 4 · Phân vai nhân vật luyện nói
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  Chọn nhân vật phát âm câu thoại này để học viên dễ luyện tập shadowing theo đúng giọng điệu.
                </p>
              </div>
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
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                Quản lý Đơn vị học tập (từ vựng, thuật ngữ, kính ngữ, ngữ pháp) từ mock-transcript của Curator và thẩm định toàn diện phân đoạn.
              </p>
            </div>

            {/* ── Learning Units Management Panel ── */}
            <div className="p-3.5 sm:p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151e28] shadow-xs space-y-3">
              {/* Panel Header */}
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-[#5B8267]/15 text-[#5B8267] flex items-center justify-center shrink-0">
                    <BookOpen className="w-4 h-4" />
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-slate-800 dark:text-white flex items-center gap-2">
                      <span>Đơn vị học tập của phân đoạn</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#5B8267]/15 text-[#5B8267]">
                        {learningUnits.length} đơn vị
                      </span>
                    </h5>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Dữ liệu phục vụ Flashcard và Shadowing theo schema mock-transcript của Curator.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsAddingLu(!isAddingLu)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[11px] font-bold bg-[#5B8267] hover:bg-[#4a6b54] text-white shadow-xs transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Thêm đơn vị học tập</span>
                  </button>
                </div>
              </div>

              {/* Quick suggestion tokens from sentence */}
              {availableTokens.length > 0 && (
                <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#101720] border border-slate-200/80 dark:border-slate-800/80 space-y-1.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    ⚡ Từ tố phát hiện trong câu (nhấn để thêm nhanh):
                  </p>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {availableTokens.map((tok, tIdx) => (
                      <button
                        key={`${tok.surface}-${tIdx}`}
                        type="button"
                        onClick={() => handleQuickAddToken(tok)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:border-[#5B8267] hover:text-[#5B8267] transition-all cursor-pointer shadow-2xs"
                        title={`Thêm "${tok.surface}" (${tok.reading}) - ${tok.pos}`}
                      >
                        <Plus className="w-3 h-3 text-[#5B8267]" />
                        <span className="font-japanese font-semibold">{tok.surface}</span>
                        {tok.reading && tok.reading !== tok.surface && (
                          <span className="text-[10px] text-slate-400">({tok.reading})</span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}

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
                    Bấm &ldquo;Thêm đơn vị học tập&rdquo; hoặc bấm vào từ tố phát hiện ở trên để thêm mới.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                  {learningUnits.map((unit) => {
                    const isEditing = editingLuId === unit.id;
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

                    if (isEditing) {
                      return (
                        <div
                          key={unit.id}
                          className="p-3 rounded-xl border border-blue-400 dark:border-blue-600 bg-blue-50/50 dark:bg-blue-950/20 space-y-2.5"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-blue-900 dark:text-blue-300 flex items-center gap-1.5">
                              <Edit2 className="w-3.5 h-3.5 text-blue-600" />
                              <span>Chỉnh sửa đơn vị học tập #{unit.id.slice(0, 8)}</span>
                            </span>
                            <button
                              type="button"
                              onClick={() => setEditingLuId(null)}
                              className="text-slate-400 hover:text-slate-600 p-1"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2">
                            <div>
                              <label className="text-[10px] font-bold uppercase text-slate-500">Mặt chữ (Expression)</label>
                              <input
                                type="text"
                                value={editLuSurface}
                                onChange={(e) => setEditLuSurface(e.target.value)}
                                className="mt-0.5 w-full px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#101720] font-japanese font-semibold"
                              />
                            </div>
                            <div>
                              <label className="text-[10px] font-bold uppercase text-slate-500">Cách đọc (Reading)</label>
                              <input
                                type="text"
                                value={editLuReading}
                                onChange={(e) => setEditLuReading(e.target.value)}
                                className="mt-0.5 w-full px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#101720] font-japanese"
                              />
                            </div>
                            <div>
                              <label className="text-[10px] font-bold uppercase text-slate-500">Cấp độ JLPT</label>
                              <select
                                value={editLuJlpt}
                                onChange={(e) => setEditLuJlpt(e.target.value)}
                                className="mt-0.5 w-full px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#101720]"
                              >
                                <option value="N5">N5</option>
                                <option value="N4">N4</option>
                                <option value="N3">N3</option>
                                <option value="N2">N2</option>
                                <option value="N1">N1</option>
                              </select>
                            </div>
                            <div>
                              <label className="text-[10px] font-bold uppercase text-slate-500">Loại kiến thức</label>
                              <select
                                value={editLuType}
                                onChange={(e) => setEditLuType(e.target.value)}
                                className="mt-0.5 w-full px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#101720]"
                              >
                                <option value="Word">Word (Từ vựng)</option>
                                <option value="Terminology">Terminology (Thuật ngữ)</option>
                                <option value="Collocation">Collocation (Cụm từ)</option>
                                <option value="Grammar">Grammar (Ngữ pháp)</option>
                                <option value="ProperNoun">ProperNoun (Danh từ riêng)</option>
                              </select>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                            <div>
                              <label className="text-[10px] font-bold uppercase text-slate-500">Ý nghĩa tiếng Việt</label>
                              <input
                                type="text"
                                value={editLuMeaning}
                                onChange={(e) => setEditLuMeaning(e.target.value)}
                                className="mt-0.5 w-full px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#101720]"
                              />
                            </div>
                            <div>
                              <label className="text-[10px] font-bold uppercase text-slate-500">Giải nghĩa tiếng Nhật</label>
                              <input
                                type="text"
                                value={editLuJapaneseMeaning}
                                onChange={(e) => setEditLuJapaneseMeaning(e.target.value)}
                                className="mt-0.5 w-full px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#101720] font-japanese"
                              />
                            </div>
                            <div>
                              <label className="text-[10px] font-bold uppercase text-slate-500">Bộ sưu tập</label>
                              <select
                                value={editLuCollection}
                                onChange={(e) => setEditLuCollection(e.target.value)}
                                className="mt-0.5 w-full px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#101720]"
                              >
                                <option value="Business Domain">Business Domain</option>
                                <option value="IT Domain">IT Domain</option>
                                <option value="Keigo (敬語)">Keigo (敬語)</option>
                                <option value="General Vocabulary">General Vocabulary</option>
                                <option value="Grammar Collection">Grammar Collection</option>
                              </select>
                            </div>
                          </div>

                          <div className="flex items-center justify-end gap-2 pt-1 border-t border-blue-200 dark:border-blue-900/60">
                            <button
                              type="button"
                              onClick={() => setEditingLuId(null)}
                              className="px-2.5 py-1 rounded text-xs text-slate-600 dark:text-slate-400 hover:bg-slate-200/50"
                            >
                              Hủy
                            </button>
                            <button
                              type="button"
                              onClick={handleSaveEditLu}
                              className="px-3 py-1 rounded text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-xs"
                            >
                              ✓ Lưu thay đổi
                            </button>
                          </div>
                        </div>
                      );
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

                        {/* Actions: Approve toggle, Edit, Delete */}
                        <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
                          <button
                            type="button"
                            onClick={() => handleToggleApproveLu(unit.id)}
                            className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition-colors cursor-pointer ${
                              isReviewed
                                ? "bg-[#5B8267]/15 text-[#5B8267] border-[#5B8267]/30 hover:bg-[#5B8267]/25"
                                : "bg-slate-200 dark:bg-slate-800 text-slate-500 border-slate-300 dark:border-slate-700 hover:bg-slate-300"
                            }`}
                            title="Bật/Tắt duyệt đơn vị học tập này"
                          >
                            {isReviewed ? "✓ Đã duyệt" : "Chờ duyệt"}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleStartEditLu(unit)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                            title="Chỉnh sửa đơn vị học tập"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>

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

            {/* Learning Unit Approval Toggle (Segment level) */}
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-[#16202a] flex items-center justify-between gap-4">
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5">
                  <Bookmark className="w-4 h-4 text-[#5B8267]" />
                  <span className="text-xs font-bold text-slate-800 dark:text-white">
                    Phê duyệt cả phân đoạn làm Đơn vị Học tập (Learning Unit)
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Câu này đạt chuẩn ngữ pháp và hội thoại, cho phép học viên lưu toàn bộ câu vào bộ sưu tập Flashcard.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsLearningUnit((prev) => !prev)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border shrink-0 ${
                  isLearningUnit
                    ? "bg-[#5B8267] text-white border-[#5B8267] shadow-xs"
                    : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-300 dark:border-slate-700"
                }`}
              >
                {isLearningUnit ? "✓ Đã phê duyệt" : "Chưa phê duyệt"}
              </button>
            </div>

            {/* OOV Pinning Check */}
            <div className="p-3.5 rounded-xl border border-amber-500/25 bg-amber-500/5 dark:bg-amber-500/10 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Pin className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                  <span className="text-xs font-bold text-amber-900 dark:text-amber-300">
                    Ghim từ lóng / Từ ngoài từ điển (OOV)
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={isOovPinned}
                  onChange={(e) => setIsOovPinned(e.target.checked)}
                  className="rounded text-amber-600 focus:ring-amber-500 h-4 w-4 cursor-pointer"
                />
              </div>

              {isOovPinned && (
                <div className="pt-2 border-t border-amber-500/20 space-y-1">
                  <label className="text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                    Từ vựng / Tiếng lóng cần ghim thẩm định:
                  </label>
                  <input
                    type="text"
                    value={pinnedOovToken}
                    onChange={(e) => setPinnedOovToken(e.target.value)}
                    placeholder="Nhập từ cần thẩm định OOV..."
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-amber-300 dark:border-amber-700/80 bg-white dark:bg-[#101720] text-slate-900 dark:text-white focus:outline-none focus:border-amber-500 font-japanese font-semibold"
                  />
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
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#5B8267] text-white hover:bg-[#4a6b54] shadow-sm transition-colors cursor-pointer"
            >
              <span>Tiếp tục: {STEPS[currentStepIndex + 1].shortTitle}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleCompleteAndSave}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-bold bg-[#5B8267] text-white hover:bg-[#4a6b54] shadow-md transition-all cursor-pointer animate-pulse"
            >
              <Check className="w-4 h-4" />
              <span>✓ Lưu thay đổi &amp; Hoàn thành</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
