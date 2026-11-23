"use client";

import React from "react";
import { HelpCircle, Mic, Video } from "lucide-react";
import { QuestionAnswerOption, TargetType } from "@/types/curation";

export type DetailViewMode = "current" | "snapshot" | "diff";

export function formatSecondsMmSs(secs?: number | null): string {
  const safe = Math.max(0, Number(secs ?? 0));
  const mins = Math.floor(safe / 60);
  const rem = Math.floor(safe % 60);
  return `${String(mins).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
}

export function formatSecondsPrecise(secs?: number | null): string {
  const safe = Math.max(0, Number(secs ?? 0));
  const mins = Math.floor(safe / 60);
  const rem = (safe % 60).toFixed(1).padStart(4, "0");
  return `${String(mins).padStart(2, "0")}:${rem}`;
}

export function formatDateTimeVi(dateStr?: string | null): string {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function parseCuratorAnswerOptions(
  answers?: Array<string | QuestionAnswerOption>
) {
  return (answers || []).map((ans, idx) => {
    const isAnsObj = typeof ans === "object" && ans !== null;
    const ansId =
      isAnsObj && "id" in ans && ans.id
        ? String(ans.id)
        : String.fromCharCode(65 + idx);
    const ansText =
      isAnsObj && "text" in ans && ans.text !== undefined
        ? String(ans.text)
        : typeof ans === "string"
        ? ans
        : String(ans ?? "");
    return { ansId, ansText };
  });
}

export function renderHighlightedSentence(
  sentence: string,
  targetWord?: string | null,
  startIndex?: number | null,
  endIndex?: number | null
) {
  if (!sentence) return null;

  const markClass =
    "bg-[#5B8267] text-white px-1.5 py-0.5 mx-0.5 rounded-md font-bold shadow-2xs";

  // 1. Ưu tiên highlight theo vị trí ký tự [startIndex, endIndex) nếu hợp lệ
  //    (xử lý chính xác các từ chia thể trong tiếng Nhật như ことになる -> ことになり)
  if (
    typeof startIndex === "number" &&
    typeof endIndex === "number" &&
    startIndex >= 0 &&
    endIndex > startIndex &&
    endIndex <= sentence.length
  ) {
    const before = sentence.slice(0, startIndex);
    const highlighted = sentence.slice(startIndex, endIndex);
    const after = sentence.slice(endIndex);
    return (
      <span>
        {before}
        <mark className={markClass}>{highlighted}</mark>
        {after}
      </span>
    );
  }

  // 2. Fallback: khớp trực tiếp chuỗi từ vựng mục tiêu trong câu
  if (targetWord && sentence.includes(targetWord)) {
    const parts = sentence.split(targetWord);
    return (
      <span>
        {parts.map((part, index) => (
          <React.Fragment key={index}>
            {part}
            {index < parts.length - 1 && (
              <mark className={markClass}>{targetWord}</mark>
            )}
          </React.Fragment>
        ))}
      </span>
    );
  }

  // 3. Fallback cho cụm từ/động từ chia thể khi thiếu chỉ số token
  if (targetWord && targetWord.length >= 2) {
    const minStemLength = Math.max(2, Math.ceil(targetWord.length * 0.6));
    for (let len = targetWord.length - 1; len >= minStemLength; len--) {
      const stem = targetWord.slice(0, len);
      const idx = sentence.indexOf(stem);
      if (idx !== -1) {
        return (
          <span>
            {sentence.slice(0, idx)}
            <mark className={markClass}>{stem}</mark>
            {sentence.slice(idx + stem.length)}
          </span>
        );
      }
    }
  }

  return <span>{sentence}</span>;
}

export function formatTargetType(
  targetType: TargetType
): { label: string; icon: React.ElementType } {
  switch (targetType) {
    case "BankQuestion":
      return { label: "Ngân hàng câu hỏi", icon: HelpCircle };
    case "TranscriptSegment":
      return { label: "Câu thoại & Phụ đề", icon: Video };
    case "LearningUnit":
      return { label: "Từ vựng trong video", icon: Video };
    case "ShadowingAttempt":
      return { label: "Luyện Shadowing", icon: Mic };
    default:
      return { label: targetType, icon: HelpCircle };
  }
}

export function formatCategoryVietnamese(category: string): string {
  const map: Record<string, string> = {
    AudioVideoSync: "Lệch âm thanh & phụ đề",
    CutoffContext: "Lệch mốc thời gian / cắt cụt",
    GrammarOrTranscriptError: "Lỗi ngữ pháp / lời thoại gốc",
    IncorrectMatching: "Gán nhầm từ vựng / highlight",
    SubtitleTranslationError: "Bản dịch phụ đề sai nghĩa",
    Oov: "Thiếu từ vựng / Từ mới (OOV)",
    WrongSpeaker: "Gắn sai nhân vật",
    ShadowingReevaluation: "Yêu cầu đánh giá lại Shadowing",
    GrammarError: "Lỗi ngữ pháp",
    WrongAnswerKey: "Đáp án sai",
    WrongExplanation: "Giải thích sai",
    DuplicateOptions: "Lựa chọn trùng lặp",
    TypingEvaluationError: "Lỗi chấm bài gõ",
    TypoOrFormatError: "Sai chính tả / định dạng",
  };
  return map[category] || category;
}

export function formatVideoSourceBadge(sourceType?: string | null): {
  label: string;
  isCurated: boolean;
  className: string;
} | null {
  if (!sourceType) return null;
  const normalized = sourceType.trim().toLowerCase();
  if (normalized === "curated") {
    return {
      label: "Video Tuyển chọn",
      isCurated: true,
      className:
        "bg-[#5B8267]/12 dark:bg-[#5B8267]/20 text-[#476852] dark:text-[#84b291] border border-[#5B8267]/25",
    };
  }
  return {
    label: "Video cá nhân",
    isCurated: false,
    className:
      "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700",
  };
}

export interface CurationSpeakerInfoLike {
  transcriptSpeakerId?: string | null;
  speakerId?: string | null;
  speakerLabel?: string | null;
  speakerName?: string | null;
  speakerJapaneseName?: string | null;
  speakerThemeColor?: string | null;
  speakerAvatarUrl?: string | null;
}

export function isUnassignedSpeakerName(name?: string | null): boolean {
  if (!name) return true;
  const trimmed = name.trim();
  if (!trimmed) return true;
  const lower = trimmed.toLowerCase();
  return lower === "chưa gán vai" || lower.startsWith("spk_");
}

export function formatSpeakerDisplay(
  speaker?: CurationSpeakerInfoLike | null
): {
  label: string;
  japaneseName: string | null;
  rawLabel: string | null;
  themeColor: string;
  avatarUrl: string | null;
  isUnassigned: boolean;
} {
  const name = speaker?.speakerName?.trim() || null;
  const rawLabel = speaker?.speakerLabel?.trim() || null;
  const isNamed = Boolean(name && !isUnassignedSpeakerName(name));
  const isUnassigned = !isNamed && !rawLabel;
  return {
    label: isNamed
      ? name!
      : rawLabel
      ? `Chưa gán vai (${rawLabel})`
      : "Chưa gán vai",
    japaneseName: isNamed ? speaker?.speakerJapaneseName?.trim() || null : null,
    rawLabel,
    themeColor: isNamed
      ? speaker?.speakerThemeColor?.trim() || "#5B8267"
      : "#94a3b8",
    avatarUrl: isNamed ? speaker?.speakerAvatarUrl || null : null,
    isUnassigned: !isNamed,
  };
}

export function getSpeakerComparisonKey(
  speaker?: CurationSpeakerInfoLike | null
): string {
  if (!speaker) return "unassigned";
  const spId = speaker.speakerId?.trim().toLowerCase();
  if (spId) return `sp:${spId}`;
  const tsId = speaker.transcriptSpeakerId?.trim().toLowerCase();
  const label = speaker.speakerLabel?.trim().toLowerCase();
  const name = speaker.speakerName?.trim().toLowerCase();
  if (name && !isUnassignedSpeakerName(name)) return `name:${name}`;
  if (tsId) return `ts:${tsId}:${label || ""}`;
  if (label) return `lbl:${label}`;
  return "unassigned";
}

export function hasAnySpeakerMetadata(
  speaker?: CurationSpeakerInfoLike | null
): boolean {
  if (!speaker) return false;
  return Boolean(
    speaker.transcriptSpeakerId ||
      speaker.speakerId ||
      speaker.speakerLabel?.trim() ||
      speaker.speakerName?.trim()
  );
}

export function haveSpeakersChanged(
  snap?: CurationSpeakerInfoLike | null,
  live?: CurationSpeakerInfoLike | null,
  includeUnassignedToAssigned = false
): boolean {
  if (!snap || !live) return false;
  if (!includeUnassignedToAssigned && !hasAnySpeakerMetadata(snap)) {
    return false;
  }
  return getSpeakerComparisonKey(snap) !== getSpeakerComparisonKey(live);
}
