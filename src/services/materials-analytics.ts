import type { AdminMaterialsAnalyticsDto } from "@/types/admin-dashboard";
import type { LearnerVideoItem } from "@/types/video-api";

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function unwrap(payload: unknown) {
  return isRecord(payload) && "data" in payload ? payload.data : payload;
}

function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function isSize(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function isPercent(value: unknown): boolean {
  return isSize(value) && value <= 100;
}

function isText(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

export function parseMaterialsAnalytics(payload: unknown): AdminMaterialsAnalyticsDto {
  const data = unwrap(payload);
  if (!isRecord(data)) throw new Error("Invalid materials response");
  const { kpis: k, sourceBreakdown: src, storageBreakdown: storage, topCategories, statusBreakdown } = data;

  if (!isRecord(k) || !isCount(k.totalVideos) ||
      !isCount(k.activeVideoCount) || k.activeVideoCount > k.totalVideos ||
      !isCount(k.recentAddedCount) || k.recentAddedCount > k.totalVideos ||
      ![k.totalDurationSeconds, k.totalHours, k.totalMinutes,
        k.avgDurationSeconds, k.totalStorageBytes, k.audioAssetCount,
        k.videoAndThumbnailCount, k.aiAvgProcessingSeconds, k.aiTotalJobs, k.aiSuccessfulJobs].every(isCount) ||
      !isCount(k.recentDaysWindow) || k.recentDaysWindow < 1 ||
      !isText(k.formattedStorageSize) || !isText(k.formattedAvgDuration) ||
      !isPercent(k.aiSuccessRate) || typeof k.hasJobLogs !== "boolean") {
    throw new Error("Invalid materials KPIs");
  }

  if (!isRecord(src) || !isCount(src.curatedCount) || !isCount(src.learnerUploadedCount) ||
      !isCount(src.externalImportedCount) ||
      src.curatedCount + src.learnerUploadedCount + src.externalImportedCount !== k.totalVideos ||
      ![src.curatedPercentage, src.learnerUploadedPercentage, src.externalImportedPercentage].every(isPercent)) {
    throw new Error("Invalid materials sources");
  }

  if (!isRecord(storage) ||
      ![storage.videoMb, storage.audioMb, storage.thumbnailMb].every(isSize) ||
      ![storage.videoPercentage, storage.audioPercentage, storage.thumbnailPercentage].every(isPercent) ||
      !isCount(storage.videoFileCount) || !isCount(storage.thumbnailFileCount) ||
      storage.videoFileCount + storage.thumbnailFileCount !== k.videoAndThumbnailCount ||
      storage.audioFileCount !== k.audioAssetCount) {
    throw new Error("Invalid materials storage");
  }

  const totalVideos = k.totalVideos;
  if (!Array.isArray(topCategories) || !topCategories.every(cat =>
    isRecord(cat) && isText(cat.categoryId) && isText(cat.categoryName) &&
    isCount(cat.videoCount) && cat.videoCount <= totalVideos && isPercent(cat.percentage)
  )) throw new Error("Invalid materials categories");

  if (!Array.isArray(statusBreakdown) || !statusBreakdown.every(row =>
    isRecord(row) && isText(row.status) && isCount(row.count) && isPercent(row.percentage)
  ) || statusBreakdown.reduce((sum, row) => sum + row.count, 0) !== totalVideos) {
    throw new Error("Invalid materials statuses");
  }

  return data as unknown as AdminMaterialsAnalyticsDto;
}

export function parseCategoryCount(payload: unknown): number {
  if (isRecord(payload) && isCount(payload.totalCount)) return payload.totalCount;
  const page = unwrap(payload);
  if (Array.isArray(page)) return page.length;
  if (!isRecord(page) || !isCount(page.totalCount)) throw new Error("Missing category count");
  return page.totalCount;
}

function isVideoItem(item: unknown): item is LearnerVideoItem {
  if (!isRecord(item) || !isText(item.id) || typeof item.title !== "string") return false;
  const optionalText = (value: unknown) => value == null || typeof value === "string";
  if (item.contentCategory != null && (!isRecord(item.contentCategory) ||
      !isText(item.contentCategory.id) || !isText(item.contentCategory.name))) return false;
  if (item.learner != null && (!isRecord(item.learner) || !optionalText(item.learner.fullName))) return false;
  if (item.series != null && (!isRecord(item.series) || !optionalText(item.series.thumbnailKey))) return false;
  if (item.mediaAssets != null && (!Array.isArray(item.mediaAssets) ||
      !item.mediaAssets.every(asset => isRecord(asset) &&
        [asset.mediaType, asset.contentType, asset.storageKey, asset.url].every(optionalText)))) return false;
  return [item.sourceUrl, item.thumbnail, item.thumbnailUrl].every(optionalText);
}

// Fetch only when a chart is opened. Never return a partial list as a complete result.
export async function loadMaterialVideos(
  fetchPage: (pageNumber: number) => Promise<unknown>,
  matches: (video: LearnerVideoItem) => boolean
): Promise<LearnerVideoItem[]> {
  const result: LearnerVideoItem[] = [];
  const seen = new Set<string>();
  let total: number | undefined;
  for (let pageNumber = 1; ; pageNumber++) {
    const page = unwrap(await fetchPage(pageNumber));
    if (!isRecord(page) || !Array.isArray(page.items) || !isCount(page.totalCount) ||
        page.pageNumber !== pageNumber || !isCount(page.totalPages) ||
        (total !== undefined && total !== page.totalCount)) {
      throw new Error("Invalid video pagination");
    }
    total = page.totalCount;
    for (const item of page.items) {
      if (!isVideoItem(item) || seen.has(item.id)) {
        throw new Error("Invalid or duplicate video");
      }
      seen.add(item.id);
      if (matches(item)) result.push(item);
    }
    if (pageNumber >= page.totalPages) {
      if (seen.size !== total || page.hasNextPage) throw new Error("Incomplete video list");
      return result;
    }
    if (page.items.length === 0 || seen.size >= total || page.hasNextPage === false) {
      throw new Error("Inconsistent video pagination");
    }
  }
}

export interface TranscriptionStats {
  finished: number;
  successful: number;
  averageSeconds: number | null;
  successRate: number | null;
}

// The materials endpoint aggregates all video jobs, including imports and moderation.
export function getTranscriptionStats(payload: unknown): TranscriptionStats {
  const data = unwrap(payload);
  const logs = isRecord(data) ? data.items : data;
  if (!Array.isArray(logs) || (isRecord(data) && (data.hasNextPage ||
      (data.totalCount !== undefined && data.totalCount !== logs.length)))) {
    throw new Error("Incomplete transcription logs");
  }

  let finished = 0;
  let successful = 0;
  let elapsedMs = 0;
  for (const job of logs) {
    if (!isRecord(job) || !isText(job.jobType) || !isText(job.targetType)) {
      throw new Error("Invalid job log");
    }
    if (job.jobType !== "Transcription" || job.targetType !== "Video") continue;
    if (typeof job.isSuccess !== "boolean" || typeof job.isFailed !== "boolean" ||
        (job.isSuccess && job.isFailed)) throw new Error("Invalid job status");
    if (!job.isSuccess && !job.isFailed) continue;
    if (!isText(job.startAt) || !isText(job.endAt)) throw new Error("Missing job timestamps");
    const duration = Date.parse(job.endAt) - Date.parse(job.startAt);
    if (!Number.isFinite(duration) || duration < 0) throw new Error("Invalid job duration");
    finished++;
    if (job.isSuccess) {
      successful++;
      elapsedMs += duration;
    }
  }
  return {
    finished,
    successful,
    averageSeconds: successful ? Math.round(elapsedMs / successful / 10) / 100 : null,
    successRate: finished ? Math.round(successful * 1000 / finished) / 10 : null,
  };
}
