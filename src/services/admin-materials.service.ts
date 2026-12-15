import type { ProcessingJobType } from "@/types/processing-job-log";
import type { AdminMaterialsStatusMetricDto } from "@/types/admin-dashboard";
import type { VideoMediaAsset } from "@/types/video-api";

export type NormalizedVideoSource = "Curated" | "UploadedByLearner" | "ImportedFromExternal" | "Unknown";

export function normalizeSourceType(sourceType?: string | number): NormalizedVideoSource {
  switch (String(sourceType).trim().toLowerCase()) {
    case "1":
    case "curated":
      return "Curated";
    case "2":
    case "uploadedbylearner":
    case "upload":
    case "learner":
      return "UploadedByLearner";
    case "3":
    case "importedfromexternal":
      return "ImportedFromExternal";
    default:
      return "Unknown";
  }
}

export function getSourceTypeLabel(source: NormalizedVideoSource): {
  label: string;
  badgeClass: string;
  code: number;
} {
  switch (source) {
    case "Curated":
      return {
        label: "Web biên soạn chuẩn",
        badgeClass: "bg-[#5B8267]/12 text-[#3d654a] border border-[#5B8267]/25 dark:bg-[#5B8267]/25 dark:text-[#b5dec0] dark:border-[#7da78c]/45",
        code: 1,
      };
    case "UploadedByLearner":
      return {
        label: "Học viên tải lên",
        badgeClass: "bg-[#7da78c]/15 text-[#2e4737] border border-[#7da78c]/30 dark:bg-[#7da78c]/20 dark:text-[#c7dccd] dark:border-[#7da78c]/45",
        code: 2,
      };
    case "ImportedFromExternal":
      return {
        label: "Nhập từ nguồn ngoài",
        badgeClass: "bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800",
        code: 3,
      };
    case "Unknown":
      return {
        label: "Chưa rõ nguồn",
        badgeClass: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
        code: 0,
      };
  }
}

// IDs follow the backend VideoStatus enum. Never classify new states as Draft.
const videoStatuses = [
  "Unknown", "Draft", "Pending", "Rejected", "Processing", "Reviewing",
  "Ready", "Archived", "Importing", "Moderating",
] as const;

export type NormalizedVideoStatus = typeof videoStatuses[number] | "Failed";

export function normalizeVideoStatus(status?: string | number): NormalizedVideoStatus {
  const key = String(status).trim().toLowerCase();
  if (["published", "approved", "completed"].includes(key)) return "Ready";
  if (["in_review", "pending_review"].includes(key)) return "Reviewing";
  if (key === "failed") return "Failed";
  return videoStatuses.find((name, id) =>
    name.toLowerCase() === key || String(id) === key
  ) ?? "Unknown";
}

export function groupVideoStatuses(rows: AdminMaterialsStatusMetricDto[], total: number) {
  const counts = new Map<NormalizedVideoStatus, number>();
  for (const row of rows) {
    if (row.count === 0) continue;
    const status = normalizeVideoStatus(row.status);
    counts.set(status, (counts.get(status) ?? 0) + row.count);
  }
  return Array.from(counts, ([status, value]) => ({
    status,
    name: getVideoStatusConfig(status).label,
    value,
    percentage: total ? Math.round(value * 1000 / total) / 10 : 0,
  }));
}

export type MaterialAssetKind = "video" | "audio" | "thumbnail";

export function materialAssetKind(asset: VideoMediaAsset): MaterialAssetKind | undefined {
  const type = asset.mediaType?.toLowerCase();
  if (type === "preview" || type === "video") return "video";
  if (type === "audio" || type === "thumbnail") return type;
  if (type) return undefined;
  const mime = asset.contentType?.toLowerCase().split("/")[0];
  if (mime === "image") return "thumbnail";
  if (mime === "video" || mime === "audio") return mime;
}

export function getVideoStatusConfig(status: NormalizedVideoStatus): {
  label: string;
  badgeClass: string;
  isProcessing?: boolean;
} {
  switch (status) {
    case "Ready":
      return {
        label: "Sẵn sàng học",
        badgeClass: "bg-[#5B8267]/12 text-[#3d654a] border border-[#5B8267]/25 dark:bg-[#5B8267]/25 dark:text-[#b5dec0] dark:border-[#7da78c]/45",
      };
    case "Reviewing":
      return {
        label: "Đang duyệt phụ đề",
        badgeClass: "bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800",
      };
    case "Processing":
      return {
        label: "Đang chạy AI",
        badgeClass: "bg-amber-50 dark:bg-amber-950/60 text-[#E8A33D] dark:text-amber-300 border-amber-200 dark:border-amber-800",
        isProcessing: true,
      };
    case "Pending":
      return {
        label: "Chờ duyệt video",
        badgeClass: "bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800",
      };
    case "Importing":
    case "Moderating":
      return {
        label: status === "Importing" ? "Đang nhập video" : "Kiểm duyệt tự động",
        badgeClass: "bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-200 border-sky-200 dark:border-sky-900",
        isProcessing: true,
      };
    case "Unknown":
      return {
        label: "Trạng thái khác",
        badgeClass: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
      };
    case "Rejected":
    case "Failed":
      return {
        label: status === "Rejected" ? "Đã từ chối" : "Lỗi xử lý",
        badgeClass: "bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800",
      };
    case "Archived":
      return {
        label: "Đã lưu trữ / ẩn",
        badgeClass: "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700",
      };
    case "Draft":
      return {
        label: "Bản nháp",
        badgeClass: "bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800",
      };
  }
}

/**
 * Parse any duration representation into seconds
 */
export function parseDurationToSeconds(duration?: string | number | null): number {
  if (typeof duration === "number") {
    return Math.max(0, Math.floor(duration));
  }
  if (!duration || typeof duration !== "string") {
    return 0;
  }

  const trimmed = duration.trim();
  // Check if it's already digits
  if (/^\d+$/.test(trimmed)) {
    return parseInt(trimmed, 10);
  }

  // ISO 8601 Duration e.g., PT1H2M10S or PT12M45S
  if (trimmed.startsWith("PT") || trimmed.startsWith("P")) {
    const hoursMatch = trimmed.match(/(\d+)H/);
    const minsMatch = trimmed.match(/(\d+)M/);
    const secsMatch = trimmed.match(/(\d+(?:\.\d+)?)S/);

    const hours = hoursMatch ? parseInt(hoursMatch[1], 10) : 0;
    const mins = minsMatch ? parseInt(minsMatch[1], 10) : 0;
    const secs = secsMatch ? Math.floor(parseFloat(secsMatch[1])) : 0;
    return hours * 3600 + mins * 60 + secs;
  }

  // Format "HH:MM:SS" or "MM:SS"
  const parts = trimmed.split(":").map((p) => parseInt(p, 10));
  if (parts.length === 3 && !parts.some(isNaN)) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  if (parts.length === 2 && !parts.some(isNaN)) {
    return parts[0] * 60 + parts[1];
  }

  return 0;
}

/**
 * Format total seconds to HH:MM:SS or MM:SS
 */
export function formatSecondsToTime(seconds: number): string {
  if (isNaN(seconds) || seconds <= 0) return "00:00";
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);

  if (hrs > 0) {
    return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

/**
 * Format bytes to readable string (e.g. 48.6 GB, 145 MB)
 */
export function formatBytes(bytes: number, decimals = 1): string {
  if (bytes <= 0 || isNaN(bytes)) return "0 MB";
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ["Bytes", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  // If bytes < 1MB, display in MB minimum or KB
  if (i === 0) return `${bytes} B`;
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}

/**
 * Format bytes specifically for display in Video Master Table
 */
export function formatVideoFileSize(bytes?: number): string {
  return bytes && bytes > 0 ? formatBytes(bytes) : "Chưa có dữ liệu";
}

/**
 * Format date string to DD/MM/YYYY
 */
export function formatDisplayDate(dateStr?: string | null): string {
  if (!dateStr) return "--/--/----";
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return "--/--/----";
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
  } catch {
    return "--/--/----";
  }
}

// -------------------------------------------------------------
// 2. AI PROCESSING PIPELINE RESOLVER (KHỐI 4 - 5 CHẶNG)
// -------------------------------------------------------------

export interface PipelineStageInfo {
  step: number; // 1 -> 5
  code: string;
  name: string;
  description: string;
  progressPercent: number;
}

export const PIPELINE_STAGES: PipelineStageInfo[] = [
  {
    step: 1,
    code: "AudioExtraction",
    name: "Tách âm thanh",
    description: "Tách file nghe từ video gốc (chuẩn hóa âm thanh)",
    progressPercent: 20,
  },
  {
    step: 2,
    code: "WhisperAsr",
    name: "Nhận diện giọng nói AI",
    description: "Tự động tạo phụ đề tiếng Nhật và mốc thời gian",
    progressPercent: 40,
  },
  {
    step: 3,
    code: "MorphologicalAnalysis",
    name: "Phân tích từ vựng & ngữ pháp",
    description: "Nhận diện từ loại, chia động từ và tra nghĩa tiếng Việt",
    progressPercent: 60,
  },
  {
    step: 4,
    code: "BunsetsuGrouping",
    name: "Gom cụm câu tự nhiên",
    description: "Nhóm các từ thành cụm câu giao tiếp liền mạch",
    progressPercent: 80,
  },
  {
    step: 5,
    code: "LearningUnitExtraction",
    name: "Tạo bài học tương tác",
    description: "Gắn phiên âm Furigana và phân loại độ khó JLPT",
    progressPercent: 100,
  },
];

export function resolvePipelineStage(jobType?: ProcessingJobType | string): PipelineStageInfo {
  const type = String(jobType || "").toLowerCase();

  if (type.includes("audio") || type.includes("youtube") || type.includes("clip")) {
    return PIPELINE_STAGES[0];
  }
  if (type.includes("transcription") || type.includes("whisper") || type.includes("asr")) {
    return PIPELINE_STAGES[1];
  }
  if (type.includes("nlp") || type.includes("morphological")) {
    return PIPELINE_STAGES[2];
  }
  if (type.includes("bunsetsu") || type.includes("translation") || type.includes("moderation")) {
    return PIPELINE_STAGES[3];
  }
  if (type.includes("matching") || type.includes("unit") || type.includes("assessment")) {
    return PIPELINE_STAGES[4];
  }

  return PIPELINE_STAGES[0];
}

export function computeJobExecutionSeconds(startAt?: string | null, endAt?: string | null): {
  seconds: number;
  isRunning: boolean;
  formatted: string;
} {
  if (!startAt) {
    return { seconds: 0, isRunning: false, formatted: "0s" };
  }

  const start = new Date(startAt).getTime();
  if (isNaN(start)) {
    return { seconds: 0, isRunning: false, formatted: "0s" };
  }

  if (endAt) {
    const end = new Date(endAt).getTime();
    if (!isNaN(end) && end >= start) {
      const diffSec = Math.max(0, Math.floor((end - start) / 1000));
      return {
        seconds: diffSec,
        isRunning: false,
        formatted: diffSec >= 60 ? `${Math.floor(diffSec / 60)}m ${diffSec % 60}s` : `${diffSec}s`,
      };
    }
  }

  // Running
  const diffSec = Math.max(0, Math.floor((Date.now() - start) / 1000));
  return {
    seconds: diffSec,
    isRunning: true,
    formatted: diffSec >= 60 ? `${Math.floor(diffSec / 60)}m ${diffSec % 60}s (đang chạy)` : `${diffSec}s (đang chạy)`,
  };
}
