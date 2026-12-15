// Run with Node 24: node --test scripts/materials-analytics.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import {
  formatSecondsToTime, formatVideoFileSize, groupVideoStatuses,
  materialAssetKind, normalizeSourceType, normalizeVideoStatus,
} from "../src/services/admin-materials.service.ts";
import {
  getTranscriptionStats, loadMaterialVideos, parseCategoryCount, parseMaterialsAnalytics,
} from "../src/services/materials-analytics.ts";

const empty = {
  kpis: {
    totalVideos: 0, activeVideoCount: 0, totalDurationSeconds: 0, totalHours: 0, totalMinutes: 0,
    recentAddedCount: 0, recentDaysWindow: 7, avgDurationSeconds: 0, formattedAvgDuration: "0s",
    totalStorageBytes: 0, formattedStorageSize: "0 B", audioAssetCount: 0, videoAndThumbnailCount: 0,
    aiAvgProcessingSeconds: 0, aiSuccessRate: 0, aiTotalJobs: 0, aiSuccessfulJobs: 0, hasJobLogs: false,
  },
  sourceBreakdown: {
    curatedCount: 0, curatedPercentage: 0, learnerUploadedCount: 0,
    learnerUploadedPercentage: 0, externalImportedCount: 0, externalImportedPercentage: 0,
  },
  topCategories: [],
  storageBreakdown: {
    videoMb: 0, videoPercentage: 0, videoFileCount: 0,
    audioMb: 0, audioPercentage: 0, audioFileCount: 0,
    thumbnailMb: 0, thumbnailPercentage: 0, thumbnailFileCount: 0,
  },
  statusBreakdown: [],
};

test("accept empty, direct and wrapped analytics, reject missing sections", () => {
  assert.equal(parseMaterialsAnalytics(empty), empty);
  assert.equal(parseMaterialsAnalytics({ data: empty }), empty);
  for (const key of Object.keys(empty)) {
    assert.throws(() => parseMaterialsAnalytics({ data: { ...empty, [key]: null } }));
  }
});

test("reject malformed or inconsistent counts rather than showing zeros", () => {
  for (const bad of [
    { kpis: { ...empty.kpis, totalDurationSeconds: null } },
    { storageBreakdown: { ...empty.storageBreakdown, audioMb: -1 } },
    { sourceBreakdown: { ...empty.sourceBreakdown, curatedCount: 2 } },
    { topCategories: [{ categoryName: null, categoryId: "c", videoCount: 1, percentage: 100 }] },
    { statusBreakdown: [{ status: "Ready", count: 1, percentage: 100 }] },
  ]) assert.throws(() => parseMaterialsAnalytics({ ...empty, ...bad }));
});

test("use seconds even below one minute and keep total hours", () => {
  assert.equal(formatSecondsToTime(45), "00:45");
  assert.equal(formatSecondsToTime(6895), "01:54:55");
  assert.equal(formatSecondsToTime(90000), "25:00:00");
});

test("keep totalCount even if categories have only one page of items", () => {
  assert.equal(parseCategoryCount({ data: { items: Array(10), totalCount: 29 } }), 29);
  assert.equal(parseCategoryCount({ data: Array(10), totalCount: 29 }), 29);
  assert.equal(parseCategoryCount([]), 0);
  assert.throws(() => parseCategoryCount({ items: [] }));
});

test("keep approval, review, moderation, import, rejection and unknown states distinct", () => {
  const states = ["Pending", "Reviewing", "Importing", "Moderating", "Rejected", "Future", "Other"];
  const rows = groupVideoStatuses(states.map(status => ({ status, count: 1 })), 7);
  assert.deepEqual(rows.map(row => row.status), [...states.slice(0, 5), "Unknown"]);
  assert.equal(rows.at(-1).value, 2);
  assert.equal(normalizeVideoStatus(8), "Importing");
  assert.equal(normalizeVideoStatus("9"), "Moderating");
  assert.equal(normalizeSourceType("3"), "ImportedFromExternal");
  assert.equal(normalizeSourceType(null), "Unknown");
  assert.equal(normalizeSourceType("unrecognized"), "Unknown");
});

test("match preview assets to video, avoid invented file sizes", () => {
  assert.equal(materialAssetKind({ mediaType: "Preview" }), "video");
  assert.equal(materialAssetKind({ mediaType: "Thumbnail", contentType: "video/mp4" }), "thumbnail");
  assert.equal(formatVideoFileSize(undefined, 60), "Chưa có dữ liệu");
});

const job = {
  jobType: "Transcription", targetType: "Video", isFailed: false, isSuccess: true,
  startAt: "2026-12-15T00:00:00Z", endAt: "2026-12-15T00:01:21.870Z",
};

test("ignore imports, unfinished jobs and other targets, average only successful transcriptions", () => {
  const stats = getTranscriptionStats({ data: [
    job, { ...job, jobType: "YoutubeImport" }, { ...job, targetType: "ShadowingMaterial" },
    { ...job, isSuccess: false, endAt: null },
    { ...job, isSuccess: false, isFailed: true, endAt: "2026-12-15T00:00:01Z" },
  ] });
  assert.deepEqual(stats, { finished: 2, successful: 1, successRate: 50, averageSeconds: 81.87 });
});

test("distinguish no jobs, all failed, malformed or incomplete logs", () => {
  assert.equal(getTranscriptionStats([]).successRate, null);
  const failed = getTranscriptionStats([{ ...job, isSuccess: false, isFailed: true }]);
  assert.equal(failed.successRate, 0);
  assert.equal(failed.averageSeconds, null);
  assert.throws(() => getTranscriptionStats({ items: [job], totalCount: 2 }));
  assert.throws(() => getTranscriptionStats([{ ...job, endAt: "bad" }]));
});

const videos = Array.from({ length: 215 }, (_, i) => ({ id: String(i), title: "Video " + i }));
const page = n => ({
  pageNumber: n, totalCount: videos.length, totalPages: 3, hasNextPage: n < 3,
  items: videos.slice((n - 1) * 100, n * 100),
});

test("find a match on the third page, including data-wrapped responses", async () => {
  const result = await loadMaterialVideos(async n => ({ data: page(n) }), v => v.id === "214");
  assert.deepEqual(result, [videos[214]]);
});

test("reject interrupted, repeated or truncated video pages", async () => {
  for (const second of [null, page(1), { ...page(2), items: [] },
    { ...page(2), totalCount: 216 }, { ...page(2), items: page(1).items }]) {
    await assert.rejects(loadMaterialVideos(async n => n === 2 ? second : page(n), () => true));
  }
});

test("accept a valid empty list with zero total pages", async () => {
  const result = await loadMaterialVideos(async () => ({
    pageNumber: 1, items: [], totalCount: 0, totalPages: 0, hasNextPage: false,
  }), () => true);
  assert.deepEqual(result, []);
});

test("reject malformed nested data before rendering a video modal", async () => {
  for (const invalid of [{ mediaAssets: [null] }, { learner: { fullName: 5 } }]) {
    await assert.rejects(loadMaterialVideos(async () => ({
      pageNumber: 1, totalCount: 1, totalPages: 1, items: [{ ...videos[0], ...invalid }],
    }), () => true));
  }
});
