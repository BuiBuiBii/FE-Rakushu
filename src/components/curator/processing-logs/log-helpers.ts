import {
  ProcessingJobLogDetail,
  ProcessingJobTargetType,
  ProcessingJobType,
} from "@/types/processing-job-log";

export type DiagramViewMode = "dag" | "timeline" | "matrix";

export type LogDerivedState = "success" | "failed" | "running";

export const PROCESSING_TARGET_TYPES: ProcessingJobTargetType[] = [
  "Video",
  "ShadowingMaterial",
  "ShadowingAttemptDetail",
];

export const PROCESSING_JOB_TYPES: ProcessingJobType[] = [
  "YoutubeImport",
  "LanguageModeration",
  "ContentModeration",
  "Transcription",
  "Nlp",
  "Translation",
  "LearningUnitMatching",
  "ShadowingAudioClip",
  "ShadowingAudioNormalization",
  "PronunciationAssessment",
  "PitchAssessment",
];

export type ProcessingJobGroupKey = "video" | "material" | "assessment";

export const PROCESSING_JOB_GROUPS: Array<{
  key: ProcessingJobGroupKey;
  label: string;
  jobTypes: ProcessingJobType[];
}> = [
    {
      key: "video",
      label: "Video",
      jobTypes: [
        "YoutubeImport",
        "LanguageModeration",
        "ContentModeration",
        "Transcription",
        "Nlp",
        "Translation",
        "LearningUnitMatching",
      ],
    },
    {
      key: "material",
      label: "Material",
      jobTypes: ["ShadowingAudioClip"],
    },
    {
      key: "assessment",
      label: "Assessment",
      jobTypes: [
        "ShadowingAudioNormalization",
        "PronunciationAssessment",
        "PitchAssessment",
      ],
    },
  ];

export const JOB_TYPES_BY_TARGET_TYPE: Record<
  ProcessingJobTargetType,
  ProcessingJobType[]
> = {
  Video: [
    "YoutubeImport",
    "LanguageModeration",
    "ContentModeration",
    "Transcription",
    "Nlp",
    "Translation",
    "LearningUnitMatching",
  ],
  ShadowingMaterial: ["ShadowingAudioClip"],
  ShadowingAttemptDetail: [
    "ShadowingAudioNormalization",
    "PronunciationAssessment",
    "PitchAssessment",
  ],
};

export const JOB_TYPE_LABELS: Record<ProcessingJobType, string> = {
  YoutubeImport: "Nhập từ YouTube",
  LanguageModeration: "Kiểm duyệt ngôn ngữ",
  ContentModeration: "Kiểm duyệt nội dung",
  Transcription: "Tạo phụ đề",
  Nlp: "Phân Tích Hình Thái Học",
  Translation: "Dịch nghĩa",
  LearningUnitMatching: "Khớp đơn vị học liệu",
  ShadowingAudioClip: "Tách âm thanh",
  ShadowingAudioNormalization: "Chuẩn hóa âm lượng",
  PronunciationAssessment: "Chấm điểm phát âm",
  PitchAssessment: "Đánh giá ngữ điệu",
};

export function formatJobDisplayLabel(
  log: Pick<ProcessingJobLogDetail, "jobType" | "jobLabel">
): string {
  const raw = log.jobLabel?.trim();
  if (!raw) {
    return JOB_TYPE_LABELS[log.jobType] || log.jobType;
  }

  return raw
    .replace(/Phân tích ngữ pháp NLP/gi, "Phân Tích Hình Thái Học")
    .replace(/\bchunks?\b/gi, "Phân đoạn")
    .replace(/\bsegments?\b/gi, "hội thoại");
}

export const TARGET_TYPE_LABELS: Record<ProcessingJobTargetType, string> = {
  Video: "Video",
  ShadowingMaterial: "Học liệu",
  ShadowingAttemptDetail: "Đánh giá phát âm",
};

export function getLogState(log: ProcessingJobLogDetail): LogDerivedState {
  if (log.isFailed) return "failed";
  if (log.isSuccess) return "success";
  return "running";
}

export function formatLogTimestamp(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export function getDurationMs(
  startAt?: string | null,
  endAt?: string | null,
  fallbackEndMs?: number
): number | null {
  if (!startAt) return null;
  const start = new Date(startAt).getTime();
  if (Number.isNaN(start)) return null;
  if (!endAt) {
    if (fallbackEndMs === undefined) return null;
    return Math.max(0, fallbackEndMs - start);
  }
  const end = new Date(endAt).getTime();
  if (Number.isNaN(end) || end < start) return null;
  return end - start;
}

/**
 * Tính tổng thời gian các bước xử lý:
 * các job chạy song song (cùng target và cùng sequence) chỉ lấy job có thời gian lớn hơn,
 * sau đó cộng giữa các bước tuần tự (khác sequence).
 */
export function getParallelAwareTotalDurationMs(
  logs: ProcessingJobLogDetail[],
  nowMs?: number
): number | null {
  if (logs.length === 0) return null;

  const stepMaxDurations = new Map<string, number>();

  for (const log of logs) {
    const state = getLogState(log);
    const d = getDurationMs(
      log.startAt,
      log.endAt,
      state === "running" ? nowMs : undefined
    );
    if (d === null) continue;

    const stepKey = `${log.targetType}::${log.targetId}::${log.sequence}`;
    const prevMax = stepMaxDurations.get(stepKey);
    if (prevMax === undefined || d > prevMax) {
      stepMaxDurations.set(stepKey, d);
    }
  }

  if (stepMaxDurations.size === 0) return null;

  let total = 0;
  stepMaxDurations.forEach((maxDuration) => {
    total += maxDuration;
  });
  return total;
}

export function formatDuration(ms: number | null, isLive = false): string {
  if (ms === null) return "Đang chạy...";
  if (isLive) {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    if (totalSec < 60) return `${totalSec}s`;
    const mins = Math.floor(totalSec / 60);
    const remSec = totalSec % 60;
    if (totalSec < 3600) {
      return `${mins}m ${String(remSec).padStart(2, "0")}s`;
    }
    const hours = Math.floor(totalSec / 3600);
    const remMins = Math.floor((totalSec % 3600) / 60);
    return `${hours}h ${String(remMins).padStart(2, "0")}m ${String(remSec).padStart(2, "0")}s`;
  }
  if (ms < 1000) return `${Math.round(ms)}ms`;
  const sec = ms / 1000;
  if (sec < 60) return `${sec.toFixed(2)}s`;
  if (sec < 3600) {
    const mins = Math.floor(sec / 60);
    const remSec = (sec % 60).toFixed(1);
    return `${mins}m ${remSec}s`;
  }
  const hours = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const remSec = Math.floor(sec % 60);
  return `${hours}h ${mins}m ${remSec}s`;
}

export function formatBytesApprox(charCount: number): string {
  if (charCount < 1024) return `${charCount} B`;
  const kb = charCount / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export function formatMaybeJson(raw?: string | null): string {
  if (!raw || !raw.trim()) return "";
  const trimmed = raw.trim();
  if (
    (trimmed.startsWith("{") && trimmed.endsWith("}")) ||
    (trimmed.startsWith("[") && trimmed.endsWith("]"))
  ) {
    try {
      return JSON.stringify(JSON.parse(trimmed), null, 2);
    } catch {
      return raw;
    }
  }
  return raw;
}

export interface PipelineChainGroup {
  key: string;
  targetType: ProcessingJobTargetType;
  targetId: string;
  logs: ProcessingJobLogDetail[];
  /** Các bước được gom theo từng cột `sequence` để vẽ DAG trái -> phải */
  columns: Array<{
    sequence: number;
    items: ProcessingJobLogDetail[];
  }>;
}

export function buildPipelineChains(
  logs: ProcessingJobLogDetail[]
): PipelineChainGroup[] {
  const byTarget = new Map<string, ProcessingJobLogDetail[]>();

  for (const log of logs) {
    const key = `${log.targetType}::${log.targetId}`;
    const list = byTarget.get(key) || [];
    list.push(log);
    byTarget.set(key, list);
  }

  const chains: PipelineChainGroup[] = [];

  for (const [key, items] of Array.from(byTarget.entries())) {
    const sorted = [...items].sort((a, b) => {
      if (a.sequence !== b.sequence) return a.sequence - b.sequence;
      return new Date(a.startAt).getTime() - new Date(b.startAt).getTime();
    });

    const colMap = new Map<number, ProcessingJobLogDetail[]>();
    for (const item of sorted) {
      const col = colMap.get(item.sequence) || [];
      col.push(item);
      colMap.set(item.sequence, col);
    }

    const columns = Array.from(colMap.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([sequence, colItems]) => ({ sequence, items: colItems }));

    chains.push({
      key,
      targetType: sorted[0].targetType,
      targetId: sorted[0].targetId,
      logs: sorted,
      columns,
    });
  }

  return chains;
}
