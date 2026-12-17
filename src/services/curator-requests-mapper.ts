import { IngestionRequest, IngestionRequestStatus } from "@/types/curator-requests";
import { LearnerVideoItem } from "@/types/video-api";

/** Lấy timestamp ISO hợp lệ đầu tiên từ danh sách candidate; trả về "" nếu không có dữ liệu thật */
export function extractValidVideoTimestamp(...candidates: unknown[]): string {
  for (const candidate of candidates) {
    if (typeof candidate !== "string") continue;
    const trimmed = candidate.trim();
    if (!trimmed) continue;
    const parsed = new Date(trimmed);
    if (!Number.isNaN(parsed.getTime()) && parsed.getFullYear() >= 2000) {
      return trimmed;
    }
  }
  return "";
}

export function mapLearnerVideoToIngestionRequest(item: LearnerVideoItem): IngestionRequest {
  const thumbnailAsset = item.mediaAssets?.find(
    (a) =>
      a.mediaType?.toLowerCase() === "thumbnail" ||
      a.contentType?.toLowerCase().startsWith("image/")
  );
  const rawThumbnail = thumbnailAsset?.storageKey || item.series?.thumbnailKey || "";
  let thumbnail =
    "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?q=80&w=400&auto=format&fit=crop";
  if (rawThumbnail.startsWith("http://") || rawThumbnail.startsWith("https://")) {
    thumbnail = rawThumbnail;
  }

  // Parse duration "HH:mm:ss" or "mm:ss"
  const durStr = item.duration || "00:00:00";
  const durParts = durStr.split(":").map((p) => parseInt(p, 10) || 0);
  let durSecs = 0;
  if (durParts.length === 3) {
    durSecs = durParts[0] * 3600 + durParts[1] * 60 + durParts[2];
  } else if (durParts.length === 2) {
    durSecs = durParts[0] * 60 + durParts[1];
  }

  // Map backend status to Curator IngestionRequestStatus (Draft=1, Pending=2, Rejected=3, Processing=4, Reviewing=5, Ready=6, Archived=7, Importing, Moderating)
  let mappedStatus: IngestionRequestStatus = "pending_review";
  const statusStr = String(item.status ?? "").toLowerCase().trim();
  if (statusStr === "importing") {
    mappedStatus = "importing";
  } else if (statusStr === "moderating") {
    mappedStatus = "moderating";
  } else if (statusStr === "6" || ["ready", "approved", "completed", "published"].includes(statusStr)) {
    mappedStatus = "completed"; // Ready = 6
  } else if (statusStr === "5" || ["reviewing", "in_review", "under_review"].includes(statusStr)) {
    mappedStatus = "reviewing"; // Reviewing = 5
  } else if (statusStr === "4" || ["processing", "encoding", "analyzing"].includes(statusStr)) {
    mappedStatus = "engine_processing"; // Processing = 4
  } else if (statusStr === "3" || ["rejected", "declined"].includes(statusStr)) {
    mappedStatus = "rejected"; // Rejected = 3
  } else if (statusStr === "7" || ["archived"].includes(statusStr)) {
    mappedStatus = "archived"; // Archived = 7
  } else if (statusStr === "1" || ["draft"].includes(statusStr)) {
    mappedStatus = "draft"; // Draft = 1
  } else {
    mappedStatus = "pending_review"; // Pending = 2
  }

  const reqNumber = item.slug
    ? `REQ-${item.slug.slice(0, 8).toUpperCase()}`
    : `REQ-${item.id.slice(0, 8).toUpperCase()}`;

  const isUrl =
    item.sourceType?.toLowerCase() === "url" ||
    item.sourceType === "ImportedFromExternal" ||
    Boolean(item.sourceUrl && (item.sourceUrl.includes("youtube") || item.sourceUrl.includes("http")));

  const videoAsset = item.mediaAssets?.find(
    (a) =>
      a.mediaType?.toLowerCase() === "video" ||
      a.contentType?.toLowerCase().startsWith("video/")
  );

  const rawVideoKey = videoAsset?.storageKey || "";
  let resolvedVideoUrl = item.sourceUrl || "";

  if (!resolvedVideoUrl && rawVideoKey) {
    if (rawVideoKey.startsWith("http://") || rawVideoKey.startsWith("https://")) {
      resolvedVideoUrl = rawVideoKey;
    } else {
      const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080";
      resolvedVideoUrl = `${baseUrl}/${rawVideoKey.replace(/^\/+/, "")}`;
    }
  }

  // Fallback video mẫu để trình phát luôn chạy được nếu video chưa có direct URL
  const SAMPLE_PREVIEW_URL =
    "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4";
  const finalVideoUrl = resolvedVideoUrl || SAMPLE_PREVIEW_URL;

  // Xác định video do Curator upload hay Learner gửi yêu cầu
  const normalizedSourceType = item.sourceType?.toLowerCase() || "";
  const isCurator =
    normalizedSourceType === "curated" ||
    Boolean(item.slug && item.slug.toLowerCase().startsWith("curator/")) ||
    (!item.learner?.id &&
      normalizedSourceType !== "uploadedbylearner" &&
      normalizedSourceType !== "importedfromexternal") ||
    Boolean(item.learner?.fullName && /curator|biên tập|tuyển chọn|admin/i.test(item.learner.fullName));

  const rawItem = item as any;
  const resolvedCreatedAt = extractValidVideoTimestamp(
    item.createdAt,
    rawItem?.uploadedAt,
    rawItem?.createdDate,
    rawItem?.createdTime,
    rawItem?.createdOn,
    rawItem?.submittedAt,
    rawItem?.publishedAt,
    rawItem?.created_at,
    rawItem?.created,
    (videoAsset as any)?.createdAt,
    (thumbnailAsset as any)?.createdAt,
    item.updatedAt,
    rawItem?.updated_at
  );
  const resolvedUpdatedAt = extractValidVideoTimestamp(
    item.updatedAt,
    rawItem?.updated_at,
    resolvedCreatedAt
  );

  return {
    id: item.id,
    requestNumber: reqNumber,
    title: item.title || "Video chưa đặt tiêu đề",
    learner: {
      id: item.learner?.id || (isCurator ? "curator-admin" : "learner-default"),
      learnerId: item.learner?.id || (isCurator ? "curator-admin" : "learner-default"),
      learnerName: item.learner?.fullName || (isCurator ? "Ban biên tập (Curator)" : "Học viên"),
      learnerEmail: item.learner?.email || (isCurator ? "curator@rakushu.edu.vn" : "learner@rakushu.edu.vn"),
      learnerAvatar: "",
      packageName: isCurator ? "Ban biên tập" : "Gói Hội viên Tiêu chuẩn",
      packageTier: isCurator ? "Pro Studio" : "Standard",
      maxVideosPerRequest: 1,
      remainingMinutes: 120,
      totalMinutes: 180,
      usedMinutes: 60,
      expiresAt: "2026-12-31",
      status: "active",
    },
    status: mappedStatus,
    isCuratorUpload: isCurator,
    contentCategoryId: item.contentCategory?.id || (item as any).contentCategoryId || undefined,
    seriesId: item.series?.id || (item as any).seriesId || undefined,
    seriesName: item.series?.name || item.series?.japaneseName || undefined,
    sourceType: item.sourceType || undefined,
    copyright: {
      status:
        mappedStatus === "completed"
          ? "passed"
          : mappedStatus === "rejected"
            ? "flagged"
            : "unverified",
      hasLicenseDeclaration: true,
      isCommercialAllowed: false,
      sourcePlatform: isUrl ? "YouTube" : "Direct Upload",
      originalAuthorOrChannel: item.learner?.fullName,
      originalSourceUrl: item.sourceUrl,
      notes: "Nội dung học viên gửi yêu cầu nạp vào kho bài học.",
      checklist: {
        personalStudyUse: true,
        nonCommercialDistribution: true,
        noHarmfulContent: true,
        fairUseCompliance: true,
      },
    },
    videos: [
      {
        id: item.id,
        requestId: item.id,
        videoUrl: finalVideoUrl,
        title: item.title || "Video không có tiêu đề",
        japaneseTitle:
          item.contentCategory?.japaneseName ||
          item.series?.japaneseName ||
          undefined,
        durationSeconds: durSecs,
        durationFormatted: item.duration || "00:00:00",
        fileSizeBytes: 64 * 1024 * 1024,
        fileSizeFormatted: "~64 MB",
        videoOrder: item.sortOrder || 1,
        thumbnailUrl: thumbnail,
        resolution: "1920x1080 (1080p)",
        fps: 60,
        codec: "H.264 / AAC",
        audioChannels: "Stereo -> Mono 16kHz",
        audioSampleRate: "48.0 kHz",
        category: item.contentCategory?.name || (item as any).category || (item as any).contentCategoryName || "Chưa phân loại",
        description: item.description,
      },
    ],
    selectedPolicyId: "POL-ASR-NLP-ANIME-01",
    createdAt: resolvedCreatedAt,
    updatedAt: resolvedUpdatedAt,
  };
}
