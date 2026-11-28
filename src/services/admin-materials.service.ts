import { LearnerVideoItem, VideoStatus } from "@/types/video-api";
import { ProcessingJobLogDetail, ProcessingJobType } from "@/types/processing-job-log";
import { SeriesResponse } from "@/types/series";
import { ContentCategoryResponse } from "@/types/content-category";

/**
 * Normalizes video source type to standard category
 * 1 = Curated, 2 = UploadedByLearner, 3 = ImportedFromExternal
 */
export type NormalizedVideoSource = "Curated" | "UploadedByLearner" | "ImportedFromExternal";

export function normalizeSourceType(sourceType?: string | number): NormalizedVideoSource {
  if (sourceType === 1 || sourceType === "1" || sourceType === "Curated" || sourceType === "curated") {
    return "Curated";
  }
  if (
    sourceType === 2 ||
    sourceType === "2" ||
    sourceType === "UploadedByLearner" ||
    sourceType === "upload" ||
    sourceType === "learner"
  ) {
    return "UploadedByLearner";
  }
  return "ImportedFromExternal";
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
        label: "Import từ YouTube",
        badgeClass: "bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800",
        code: 3,
      };
  }
}

/**
 * Normalizes video status to standard enum
 * 1 = Draft, 2 = Pending, 3 = Failed/Rejected, 4 = Processing, 5 = Reviewing, 6 = Ready, 7 = Archived
 */
export type NormalizedVideoStatus =
  | "Draft"
  | "Pending"
  | "Failed"
  | "Processing"
  | "Reviewing"
  | "Ready"
  | "Archived";

export function normalizeVideoStatus(status?: string | number): NormalizedVideoStatus {
  if (status === 7 || status === "7" || status === "Archived" || status === "archived") {
    return "Archived";
  }
  if (
    status === 6 ||
    status === "6" ||
    status === "Ready" ||
    status === "ready" ||
    status === "Published" ||
    status === "approved" ||
    status === "completed"
  ) {
    return "Ready";
  }
  if (
    status === 5 ||
    status === "5" ||
    status === "Reviewing" ||
    status === "reviewing" ||
    status === "in_review" ||
    status === "pending_review"
  ) {
    return "Reviewing";
  }
  if (
    status === 4 ||
    status === "4" ||
    status === "Processing" ||
    status === "processing"
  ) {
    return "Processing";
  }
  if (
    status === 3 ||
    status === "3" ||
    status === "Rejected" ||
    status === "rejected" ||
    status === "Failed" ||
    status === "failed"
  ) {
    return "Failed";
  }
  if (
    status === 2 ||
    status === "2" ||
    status === "Pending" ||
    status === "pending" ||
    status === "Moderating" ||
    status === "Importing"
  ) {
    return "Pending";
  }
  return "Draft";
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
        label: "Đang kiểm duyệt",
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
        label: "Chờ duyệt phụ đề",
        badgeClass: "bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800",
      };
    case "Failed":
      return {
        label: "Lỗi xử lý",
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
export function formatVideoFileSize(bytes?: number, durationSec?: number): string {
  if (bytes && bytes > 0) {
    return formatBytes(bytes);
  }
  // Estimated size if not directly provided: ~1.2 MB/minute of video
  if (durationSec && durationSec > 0) {
    const estimated = Math.round(durationSec * (1.2 * 1024 * 1024 / 60));
    return formatBytes(estimated);
  }
  return "Đang tính";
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
// 1. MACRO RESOURCE KPIS (KHỐI 1)
// -------------------------------------------------------------

export interface MacroResourceKpis {
  // Thẻ 1: Quy mô Kho Video & Thời lượng phát
  activeVideoCount: number;
  totalHours: number;
  totalMinutes: number;
  totalSeconds: number;

  // Thẻ 2: Bài mới cập nhật (Tăng trưởng kho học liệu)
  recentAddedCount: number;
  recentDaysWindow: number;
  avgDurationSeconds: number;
  formattedAvgDuration: string;
  curatedPercentage: number;
  curatedCount: number;
  learnerContributionCount: number; // Learner MP4 + External YouTube

  // Thẻ 3: Tổng Dung lượng Lưu trữ Đám mây (Cloud Storage S3/MinIO)
  totalStorageBytes: number;
  formattedStorageSize: string;
  audioAssetCount: number;
  videoAndThumbnailCount: number;

  // Thẻ 4: Tỷ lệ Bóc tách AI Thành công & Tốc độ Xử lý
  aiSuccessRate: number;
  avgProcessingSeconds: number;
  totalJobs: number;
  successfulJobs: number;
  failedJobs: number;
}

export function computeMacroResourceKpis(
  videos: LearnerVideoItem[],
  logs: ProcessingJobLogDetail[]
): MacroResourceKpis {
  // 1. Active Videos (status != 7 Archived)
  const activeVideos = videos.filter((v) => normalizeVideoStatus(v.status) !== "Archived");
  const activeVideoCount = activeVideos.length;

  let totalDurationSec = 0;
  let curatedCount = 0;
  let learnerCount = 0;
  let externalCount = 0;
  let totalStorageBytes = 0;
  let audioAssetCount = 0;
  let videoAndThumbnailCount = 0;

  videos.forEach((v) => {
    const sec = parseDurationToSeconds(v.duration);
    if (normalizeVideoStatus(v.status) !== "Archived") {
      totalDurationSec += sec;
    }

    // Source breakdown
    const src = normalizeSourceType(v.sourceType);
    if (src === "Curated") {
      curatedCount++;
    } else if (src === "UploadedByLearner") {
      learnerCount++;
    } else {
      externalCount++;
    }

    // Media assets storage
    if (Array.isArray(v.mediaAssets) && v.mediaAssets.length > 0) {
      v.mediaAssets.forEach((asset: any) => {
        const bytes = asset.fileSizeBytes || asset.fileSize || 0;
        totalStorageBytes += bytes;
        const type = String(asset.contentType || asset.mediaType || asset.assetType || "").toLowerCase();
        if (type.includes("audio") || type.includes("mp3") || type.includes("wav") || asset.assetType === 1) {
          audioAssetCount++;
        } else {
          videoAndThumbnailCount++;
        }
      });
    } else {
      // Calculate realistic baseline bytes mapped directly from video duration
      const estimatedVideoBytes = Math.round(sec * (1.2 * 1024 * 1024 / 60)); // ~1.2 MB / min
      const estimatedAudioBytes = Math.round(sec * (192 * 1024 / 60)); // ~192 KB / min
      const estimatedThumbBytes = 150 * 1024; // 150 KB

      totalStorageBytes += estimatedVideoBytes + estimatedAudioBytes + estimatedThumbBytes;
      audioAssetCount += 1;
      videoAndThumbnailCount += 2; // 1 video + 1 thumbnail
    }
  });

  const totalHours = Math.floor(totalDurationSec / 3600);
  const totalMinutes = Math.floor((totalDurationSec % 3600) / 60);

  // Recent additions calculation (7-day window)
  const now = Date.now();
  const sevenDaysAgo = now - 7 * 24 * 60 * 60 * 1000;
  const recentAddedCount = videos.filter((v) => {
    if (!v.createdAt) return false;
    const time = new Date(v.createdAt).getTime();
    return !isNaN(time) && time >= sevenDaysAgo;
  }).length;

  // Average video duration calculation
  const avgDurationSeconds =
    activeVideoCount > 0
      ? Math.round(totalDurationSec / activeVideoCount)
      : videos.length > 0
      ? Math.round(totalDurationSec / videos.length)
      : 0;
  const avgMins = Math.floor(avgDurationSeconds / 60);
  const avgSecs = avgDurationSeconds % 60;
  const formattedAvgDuration =
    avgMins > 0 ? `${avgMins}m ${String(avgSecs).padStart(2, "0")}s` : `${avgSecs}s`;

  const totalVideosAll = videos.length || 1;
  const curatedPercentage = parseFloat(((curatedCount / totalVideosAll) * 100).toFixed(1));
  const learnerContributionCount = learnerCount + externalCount;

  // 4. AI Pipeline metrics
  let successfulJobs = 0;
  let failedJobs = 0;
  let totalDurationEpoch = 0;
  let completedCount = 0;

  logs.forEach((log) => {
    if (log.isSuccess) successfulJobs++;
    if (log.isFailed) failedJobs++;

    if (log.startAt && log.endAt) {
      const start = new Date(log.startAt).getTime();
      const end = new Date(log.endAt).getTime();
      if (!isNaN(start) && !isNaN(end) && end >= start) {
        totalDurationEpoch += (end - start) / 1000;
        completedCount++;
      }
    }
  });

  const totalLogs = logs.length;
  const aiSuccessRate = totalLogs > 0 ? parseFloat(((successfulJobs / totalLogs) * 100).toFixed(1)) : 100.0;
  const avgProcessingSeconds = completedCount > 0 ? Math.round(totalDurationEpoch / completedCount) : 18;

  return {
    activeVideoCount,
    totalHours,
    totalMinutes,
    totalSeconds: totalDurationSec,
    recentAddedCount,
    recentDaysWindow: 7,
    avgDurationSeconds,
    formattedAvgDuration,
    curatedPercentage,
    curatedCount,
    learnerContributionCount,
    totalStorageBytes,
    formattedStorageSize: formatBytes(totalStorageBytes),
    audioAssetCount,
    videoAndThumbnailCount,
    aiSuccessRate,
    avgProcessingSeconds,
    totalJobs: totalLogs,
    successfulJobs,
    failedJobs,
  };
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
