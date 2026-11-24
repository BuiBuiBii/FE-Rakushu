import type React from "react";
import { CheckCircle2, Clock, XCircle } from "lucide-react";
import { LearnerIssueHistoryDto } from "@/types/curation";
import { stripHtmlToPlainText } from "@/lib/html-utils";
import { formatSecondsMmSs } from "@/lib/curation-helpers";

export type IssueFilterStatus =
  | "all"
  | "Pending"
  | "Investigating"
  | "Resolved"
  | "Dismissed";

export type NormalizedIssueStatus =
  | "Pending"
  | "Investigating"
  | "Resolved"
  | "Dismissed";

export interface IssueStatusMetaItem {
  label: string;
  badgeClass: string;
  icon: React.ElementType;
  note: string;
}

export const ISSUE_STATUS_META: Record<
  NormalizedIssueStatus,
  IssueStatusMetaItem
> = {
  Pending: {
    label: "Chờ tiếp nhận",
    badgeClass:
      "bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 border-sky-200/80 dark:border-sky-800/80",
    icon: Clock,
    note: "Báo cáo của bạn đã được ghi nhận và đang chờ đạt ngưỡng hoặc phân công cho Ban giám tuyển.",
  },
  Investigating: {
    label: "Đang kiểm tra",
    badgeClass:
      "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200/80 dark:border-amber-800/80",
    icon: Clock,
    note: "Đã đủ ngưỡng phản ánh. Ban giám tuyển đang đối chiếu và kiểm tra nội dung gốc.",
  },
  Resolved: {
    label: "Đã khắc phục",
    badgeClass:
      "bg-[#5B8267]/12 dark:bg-[#5B8267]/20 text-[#395342] dark:text-[#84b291] border-[#5B8267]/30 dark:border-[#5B8267]/40",
    icon: CheckCircle2,
    note: "Nội dung đã được Ban giám tuyển tiếp thu và cập nhật bản chỉnh sửa.",
  },
  Dismissed: {
    label: "Đã đóng",
    badgeClass:
      "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200/80 dark:border-rose-900/80",
    icon: XCircle,
    note: "Ban giám tuyển đã thẩm định và xác nhận nội dung gốc hợp lệ.",
  },
};

export function normalizeIssueStatus(
  issue: Pick<LearnerIssueHistoryDto, "status" | "reportStatus">
): NormalizedIssueStatus {
  const raw = (issue.status || issue.reportStatus || "Pending") as string;
  if (raw === "InReview" || raw === "Investigating") return "Investigating";
  if (raw === "Resolved") return "Resolved";
  if (raw === "Dismissed") return "Dismissed";
  return "Pending";
}

export function getIssueListPreview(issue: LearnerIssueHistoryDto): {
  headline: string;
  subline: string | null;
  isJapanese: boolean;
} {
  const snap = issue.reportedSnapshot;
  const ctx = issue.targetContext;

  if (issue.targetType === "ShadowingAttempt") {
    const materialName =
      ctx?.shadowingContext?.materialName ||
      ctx?.shadowingMaterialName ||
      snap?.shadowingMaterialName ||
      (issue.targetTitle ? issue.targetTitle.replace(/^Shadowing:\s*/, "") : "") ||
      "Bài luyện Shadowing";
    const roleName =
      ctx?.shadowingContext?.roleName ||
      ctx?.shadowingRoleName ||
      snap?.shadowingRoleName;
    const score =
      ctx?.shadowingContext?.curatorAssessment?.overallScore ??
      ctx?.shadowingOverallScore ??
      snap?.shadowingOverallScore;
    const scoreText =
      typeof score === "number" ? `Điểm: ${score.toFixed(1)}đ` : null;
    const parts = [roleName ? `Vai: ${roleName}` : null, scoreText].filter(
      Boolean
    );
    return {
      headline: materialName,
      subline: parts.length > 0 ? parts.join(" • ") : "Yêu cầu chấm lại phát âm",
      isJapanese: false,
    };
  }

  if (issue.targetType === "BankQuestion") {
    const rawTitle =
      snap?.questionTitle ||
      ctx?.questionTitle ||
      (issue.targetTitle ? issue.targetTitle.replace(/^Câu hỏi:\s*/, "") : "") ||
      "Câu hỏi trong ngân hàng đề";
    const plain = stripHtmlToPlainText(rawTitle) || rawTitle;
    const expr = snap?.expression || ctx?.expression;
    const meaning = snap?.meaning || ctx?.meaning;
    return {
      headline: plain,
      subline: expr ? `Từ mục tiêu: ${expr}${meaning ? ` — ${meaning}` : ""}` : null,
      isJapanese: false,
    };
  }

  const videoTitle =
    snap?.videoTitle || ctx?.videoTitle || issue.targetTitle || "Video bài học";
  const startSec = snap?.startTimeSeconds ?? ctx?.startTimeSeconds;
  const ts =
    startSec != null
      ? formatSecondsMmSs(startSec)
      : ctx?.videoTimestampFormatted || null;
  const jp = snap?.originalSentenceJp || ctx?.originalSentenceJp || "";
  const expr = snap?.expression || snap?.targetToken || ctx?.expression;
  const speakerName =
    snap?.speakerName || ctx?.speakerName || snap?.speakerLabel || ctx?.speakerLabel;

  return {
    headline: jp || videoTitle,
    subline: `${videoTitle}${ts ? ` • Mốc ${ts}` : ""}${
      issue.targetType === "LearningUnit" && expr ? ` • ${expr}` : ""
    }${
      issue.category === "WrongSpeaker"
        ? ` • Vai: ${speakerName || "Chưa gán vai"}`
        : ""
    }`,
    isJapanese: Boolean(jp),
  };
}
