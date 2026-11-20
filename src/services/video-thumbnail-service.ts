import { videoApi } from "@/api/video.api";
import { LearnerVideoItem } from "@/types/video-api";
import { VideoContextClip } from "@/types/srs";

/**
 * Cache lưu trữ Presigned URL của Thumbnail video theo videoId trong bộ nhớ client.
 * TTL 4 phút (vì link S3 presigned hết hạn sau 5 phút - 300 giây).
 */
interface CachedThumbnail {
  url: string;
  expiresAt: number;
}

const thumbnailMemoryCache = new Map<string, CachedThumbnail>();
const inFlightRequests = new Map<string, Promise<string>>();

/**
 * Trích xuất URL hình ảnh đại diện (Thumbnail) từ đối tượng LearnerVideoItem của Backend.
 */
export function extractThumbnailFromVideo(video: LearnerVideoItem): string {
  if (!video) return "";

  const thumbAsset = video.mediaAssets?.find(
    (a) =>
      a.mediaType?.toLowerCase() === "thumbnail" ||
      a.contentType?.toLowerCase().startsWith("image/")
  );

  const rawThumb = thumbAsset?.storageKey || video.series?.thumbnailKey || "";
  if (!rawThumb) return "";

  if (
    rawThumb.startsWith("http://") ||
    rawThumb.startsWith("https://") ||
    rawThumb.startsWith("blob:")
  ) {
    return rawThumb;
  }

  const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080";
  return `${baseUrl}/${rawThumb.replace(/^\/+/, "")}`;
}

/**
 * Trích xuất URL video có thể phát được (MP4 / S3 / YouTube) từ LearnerVideoItem.
 */
export function extractPlayableVideoUrl(video?: LearnerVideoItem | null): string {
  if (!video) return "";

  // 1. Direct sourceUrl (YouTube hoặc link ngoài)
  if (video.sourceUrl && video.sourceUrl.trim().length > 0) {
    return video.sourceUrl.trim();
  }

  // 2. Video asset từ mediaAssets (S3 presigned URL)
  const videoAsset = video.mediaAssets?.find(
    (a) =>
      a.mediaType?.toLowerCase() === "video" ||
      a.contentType?.toLowerCase().startsWith("video/")
  );
  const rawVideoKey = videoAsset?.storageKey || "";
  if (rawVideoKey) {
    if (
      rawVideoKey.startsWith("http://") ||
      rawVideoKey.startsWith("https://") ||
      rawVideoKey.startsWith("blob:")
    ) {
      return rawVideoKey;
    }
    const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080";
    return `${baseUrl}/${rawVideoKey.replace(/^\/+/, "")}`;
  }

  return "";
}

export interface VideoMediaInfo {
  thumbnailUrl: string;
  videoUrl: string;
}

const mediaInfoMemoryCache = new Map<
  string,
  { info: VideoMediaInfo; expiresAt: number }
>();

/**
 * Lấy đồng thời cả Thumbnail URL và Playable Video URL từ Backend cho 1 videoId.
 * Có cache 4 phút để tiết kiệm request và đảm bảo URL S3 còn hạn (S3 expire 5 phút).
 */
export async function getVideoMediaInfo(
  videoId?: string | null
): Promise<VideoMediaInfo> {
  if (!videoId) return { thumbnailUrl: "", videoUrl: "" };

  const now = Date.now();
  const cached = mediaInfoMemoryCache.get(videoId);
  if (cached && cached.expiresAt > now) {
    return cached.info;
  }

  try {
    const video = await videoApi.getVideoById(videoId);
    const thumbnailUrl = extractThumbnailFromVideo(video);
    const videoUrl = extractPlayableVideoUrl(video);
    const info: VideoMediaInfo = { thumbnailUrl, videoUrl };

    mediaInfoMemoryCache.set(videoId, {
      info,
      expiresAt: now + 4 * 60 * 1000,
    });
    if (thumbnailUrl) {
      thumbnailMemoryCache.set(videoId, {
        url: thumbnailUrl,
        expiresAt: now + 4 * 60 * 1000,
      });
    }

    return info;
  } catch {
    return { thumbnailUrl: "", videoUrl: "" };
  }
}

/**
 * Lấy hàng loạt cả Thumbnail và Video URL cho danh sách videoId.
 */
export async function batchGetVideoMedia(
  videoIds: string[]
): Promise<Record<string, VideoMediaInfo>> {
  const uniqueIds = Array.from(new Set(videoIds.filter(Boolean)));
  const results: Record<string, VideoMediaInfo> = {};

  await Promise.all(
    uniqueIds.map(async (vid) => {
      const info = await getVideoMediaInfo(vid);
      if (info.thumbnailUrl || info.videoUrl) {
        results[vid] = info;
      }
    })
  );

  return results;
}

/**
 * Lấy Presigned URL Thumbnail thật từ Backend S3 cho một Video ID.
 * Có cache 4 phút và gộp request song song để tránh gọi API trùng lặp.
 */
export async function getVideoThumbnailUrl(videoId?: string | null): Promise<string> {
  if (!videoId) return "";

  const now = Date.now();
  const cached = thumbnailMemoryCache.get(videoId);
  if (cached && cached.expiresAt > now) {
    return cached.url;
  }

  if (inFlightRequests.has(videoId)) {
    return inFlightRequests.get(videoId)!;
  }

  const fetchPromise = (async () => {
    try {
      const video = await videoApi.getVideoById(videoId);
      const url = extractThumbnailFromVideo(video);
      if (url) {
        thumbnailMemoryCache.set(videoId, {
          url,
          expiresAt: now + 4 * 60 * 1000,
        });
      }
      return url;
    } catch {
      return "";
    } finally {
      inFlightRequests.delete(videoId);
    }
  })();

  inFlightRequests.set(videoId, fetchPromise);
  return fetchPromise;
}

/**
 * Lấy đồng bộ URL thumbnail từ memory cache nếu đã có và chưa hết hạn.
 */
export function getCachedVideoThumbnail(videoId?: string | null): string {
  if (!videoId) return "";
  const cached = thumbnailMemoryCache.get(videoId);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.url;
  }
  return "";
}

/**
 * 15 Video ID chuẩn của 15 bài học trong cơ sở dữ liệu Rakushu.
 */
export const ALL_LESSON_VIDEO_IDS: string[] = Array.from(
  { length: 15 },
  (_, i) => `52000000-0000-0000-0000-${String(i + 1).padStart(12, "0")}`
);

/**
 * Tải trước và lưu vào memory cache hình thumbnail của toàn bộ 15 bài học Anime/Business.
 */
export async function preloadLessonThumbnails(): Promise<Record<string, string>> {
  return batchGetVideoThumbnails(ALL_LESSON_VIDEO_IDS);
}

/**
 * Lấy hàng loạt Thumbnail URL cho danh sách videoId.
 */
export async function batchGetVideoThumbnails(
  videoIds: string[]
): Promise<Record<string, string>> {
  const uniqueIds = Array.from(new Set(videoIds.filter(Boolean)));
  const results: Record<string, string> = {};

  await Promise.all(
    uniqueIds.map(async (vid) => {
      const url = await getVideoThumbnailUrl(vid);
      if (url) {
        results[vid] = url;
      }
    })
  );

  return results;
}

/**
 * Bảng dịch tiêu đề 15 bài học Anime/Business thực tế từ Backend Database sang tiếng Việt
 */
export const LESSON_TITLE_VI_MAP: Record<
  string,
  { lessonLabel: string; viTitle: string }
> = {
  "第1課": { lessonLabel: "Bài 1", viTitle: "Lời chào chuyến thăm đầu tiên" },
  "第2課": { lessonLabel: "Bài 2", viTitle: "Họp Kick-off: Mục đích & tổng quan dự án" },
  "第3課": { lessonLabel: "Bài 3", viTitle: "Họp Kick-off: Lịch trình & tiến độ" },
  "第4課": { lessonLabel: "Bài 4", viTitle: "Họp Kick-off: Cơ cấu đội ngũ dự án" },
  "第5課": { lessonLabel: "Bài 5", viTitle: "Lời chào ngày đầu làm việc On-site" },
  "第6課": { lessonLabel: "Bài 6", viTitle: "Quy định công ty của khách hàng" },
  "第7課": { lessonLabel: "Bài 7", viTitle: "Giải thích tài liệu yêu cầu (Spec)" },
  "第8課": { lessonLabel: "Bài 8", viTitle: "Họp định kỳ: Báo cáo tiến độ phát triển" },
  "第9課": { lessonLabel: "Bài 9", viTitle: "Họp định kỳ: Báo cáo vấn đề phát sinh" },
  "第10課": { lessonLabel: "Bài 10", viTitle: "Họp định kỳ: Thảo luận & giải đáp Q&A" },
  "第11課": { lessonLabel: "Bài 11", viTitle: "Họp định kỳ: Demo giới thiệu sản phẩm" },
  "第12課": { lessonLabel: "Bài 12", viTitle: "Họp định kỳ: Trao đổi giải quyết vấn đề" },
  "第13課": { lessonLabel: "Bài 13", viTitle: "Họp định kỳ: Bàn giao & Release Notes" },
  "第14課": { lessonLabel: "Bài 14", viTitle: "Quản lý tiến độ UAT & hỗ trợ kiểm thử" },
  "第15課": { lessonLabel: "Bài 15", viTitle: "Lời chào bế mạc kết thúc On-site" },
};

/**
 * Định dạng tiêu đề Video rõ ràng, thân thiện cho người học tiếng Việt:
 * Chuyển "第4課 キックオフミーティング..." thành "Bài 4: Họp Kick-off: Cơ cấu đội ngũ dự án (第4課)"
 */
export function formatVideoLessonTitle(rawTitle?: string): {
  displayTitle: string;
  jpLesson: string;
} {
  if (!rawTitle) {
    return {
      displayTitle: "Video bài học Rakushu",
      jpLesson: "",
    };
  }

  for (let i = 1; i <= 15; i++) {
    const key = `第${i}課`;
    if (rawTitle.includes(key)) {
      const info = LESSON_TITLE_VI_MAP[key];
      if (info) {
        return {
          displayTitle: `${info.lessonLabel}: ${info.viTitle}`,
          jpLesson: key,
        };
      }
    }
  }

  // Nếu tiêu đề dạng "Video bài học..." hoặc Anime
  const cleanTitle = rawTitle.replace(/^第\d+課\s*/, "").trim();
  return {
    displayTitle: cleanTitle || rawTitle,
    jpLesson: rawTitle.match(/第\d+課/)?.[0] || "",
  };
}

/**
 * Trích xuất Video ID (UUID) chuẩn từ đối tượng ngữ cảnh bài học.
 * Hỗ trợ các trường videoId, id, videoTitle, title và URL S3 có chứa mã bài học (第X課).
 * Ví dụ: "第9課 定例会議 課題の報告" -> "52000000-0000-0000-0000-000000000009"
 */
export function resolveVideoIdFromLesson(ctx?: {
  videoId?: string;
  id?: string;
  videoTitle?: string;
  title?: string;
  videoUrl?: string;
} | null): string {
  if (!ctx) return "";
  if (
    ctx.videoId &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(ctx.videoId)
  ) {
    return ctx.videoId;
  }
  if (
    ctx.id &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(ctx.id) &&
    ctx.id.startsWith("52000000-")
  ) {
    return ctx.id;
  }
  const text = `${ctx.videoTitle || ""} ${ctx.title || ""}`;
  let match = text.match(/第(\d+)課/);
  if (!match && ctx.videoUrl) {
    try {
      const decoded = decodeURIComponent(ctx.videoUrl);
      match = decoded.match(/第(\d+)課/);
    } catch {}
  }
  if (match) {
    const num = parseInt(match[1], 10);
    return `52000000-0000-0000-0000-${String(num).padStart(12, "0")}`;
  }
  return "";
}

/**
 * Bảng ánh xạ ngữ cảnh Video từ các bài học thực tế trong Backend Database
 * tương ứng với 20 từ vựng cốt lõi của Rakushu.
 */
export interface WordVideoReference {
  word: string;
  videoId: string;
  videoTitle: string;
  timestamp: string;
  startTimeSeconds: number;
  endTimeSeconds: number;
  subtitleJp: string;
  sentenceVi: string;
  clips?: Array<{
    videoId: string;
    videoTitle: string;
    timestamp: string;
    startTimeSeconds: number;
    endTimeSeconds: number;
    subtitleJp: string;
    sentenceVi: string;
  }>;
}

export const REAL_BACKEND_WORD_VIDEO_MAP: Record<string, WordVideoReference> = {
  小牧: {
    word: "小牧",
    videoId: "52000000-0000-0000-0000-000000000001",
    videoTitle: "第1課 初回訪問のあいさつ",
    timestamp: "00:50",
    startTimeSeconds: 50.27,
    endTimeSeconds: 51.35,
    subtitleJp: "小牧と申します。",
    sentenceVi: "Tôi là Komaki.",
    clips: [
      {
        videoId: "52000000-0000-0000-0000-000000000001",
        videoTitle: "第1課 初回訪問のあいさつ",
        timestamp: "00:50",
        startTimeSeconds: 50.27,
        endTimeSeconds: 51.35,
        subtitleJp: "小牧と申します。",
        sentenceVi: "Tôi là Komaki.",
      },
      {
        videoId: "52000000-0000-0000-0000-000000000012",
        videoTitle: "第12課 定例会議 課題の報告",
        timestamp: "00:07",
        startTimeSeconds: 7.14,
        endTimeSeconds: 13.94,
        subtitleJp: "小牧さん、先週言っていた、学習履歴データが正しく保存されない課題の件ですが、",
        sentenceVi: "Anh Komaki, về vấn đề dữ liệu lịch sử học tập không được lưu chính xác mà anh đã nói tuần trước,",
      },
    ],
  },
  PM: {
    word: "PM",
    videoId: "52000000-0000-0000-0000-000000000001",
    videoTitle: "第1課 初回訪問のあいさつ",
    timestamp: "00:06",
    startTimeSeconds: 6.64,
    endTimeSeconds: 11.6,
    subtitleJp: "私はイーラーニングプロジェクトのPMのアンと申します。",
    sentenceVi: "Tôi là An, Project Manager (PM) của dự án E-learning.",
    clips: [
      {
        videoId: "52000000-0000-0000-0000-000000000001",
        videoTitle: "第1課 初回訪問のあいさつ",
        timestamp: "00:06",
        startTimeSeconds: 6.64,
        endTimeSeconds: 11.6,
        subtitleJp: "私はイーラーニングプロジェクトのPMのアンと申します。",
        sentenceVi: "Tôi là An, Project Manager (PM) của dự án E-learning.",
      },
      {
        videoId: "52000000-0000-0000-0000-000000000004",
        videoTitle: "第4課 キックオフミーティング プロジェクト体制の説明",
        timestamp: "01:41",
        startTimeSeconds: 101.12,
        endTimeSeconds: 111.56,
        subtitleJp: "PMは私アンで開発、テスト、コミュニケーション、品質保証の4つのチームを管理します。",
        sentenceVi: "PM là tôi (An), quản lý 4 nhóm: phát triển, kiểm thử, truyền thông và đảm bảo chất lượng.",
      },
    ],
  },
  実装を進める: {
    word: "実装を進める",
    videoId: "52000000-0000-0000-0000-000000000008",
    videoTitle: "第8課 定例会議 進捗の報告",
    timestamp: "01:28",
    startTimeSeconds: 88.01,
    endTimeSeconds: 94.63,
    subtitleJp: "現在、管理機能の実装を進めています。",
    sentenceVi: "Hiện tại chúng tôi đang tiến hành triển khai tính năng quản trị.",
    clips: [
      {
        videoId: "52000000-0000-0000-0000-000000000008",
        videoTitle: "第8課 定例会議 進捗の報告",
        timestamp: "01:28",
        startTimeSeconds: 88.01,
        endTimeSeconds: 94.63,
        subtitleJp: "現在、管理機能の実装を進めています。",
        sentenceVi: "Hiện tại chúng tôi đang tiến hành triển khai tính năng quản trị.",
      },
      {
        videoId: "52000000-0000-0000-0000-000000000009",
        videoTitle: "第9課 定例会議 課題の報告",
        timestamp: "01:05",
        startTimeSeconds: 65.89,
        endTimeSeconds: 70.43,
        subtitleJp: "来週からAI推薦機能の実装を進める予定です。",
        sentenceVi: "Dự kiến từ tuần sau chúng tôi sẽ tiến hành triển khai tính năng AI gợi ý.",
      },
    ],
  },
  御社: {
    word: "御社",
    videoId: "52000000-0000-0000-0000-000000000004",
    videoTitle: "第4課 キックオフミーティング プロジェクト体制の説明",
    timestamp: "02:34",
    startTimeSeconds: 154.65,
    endTimeSeconds: 162.12,
    subtitleJp: "御社からのフィードバックを迅速に反映いたします。",
    sentenceVi: "Chúng tôi sẽ nhanh chóng phản ánh các phản hồi từ quý công ty.",
  },
  見込み: {
    word: "見込み",
    videoId: "52000000-0000-0000-0000-000000000012",
    videoTitle: "第12課 定例会議 課題の報告",
    timestamp: "01:18",
    startTimeSeconds: 78.85,
    endTimeSeconds: 86.45,
    subtitleJp: "今月末までに修正が完了する見込みです。",
    sentenceVi: "Dự kiến việc sửa lỗi sẽ hoàn thành trước cuối tháng này.",
  },
  遠慮なく聞く: {
    word: "遠慮なく聞く",
    videoId: "52000000-0000-0000-0000-000000000004",
    videoTitle: "第4課 キックオフミーティング プロジェクト体制の説明",
    timestamp: "01:20",
    startTimeSeconds: 80.4,
    endTimeSeconds: 89.72,
    subtitleJp: "確認したい事があったらいつでも結構ですので、遠慮なく聞いてください。",
    sentenceVi: "Nếu có điều gì muốn xác nhận thì bất kỳ lúc nào cũng được, xin cứ thoải mái hỏi nhé.",
  },
  場合によっては: {
    word: "場合によっては",
    videoId: "52000000-0000-0000-0000-000000000004",
    videoTitle: "第4課 キックオフミーティング プロジェクト体制の説明",
    timestamp: "02:53",
    startTimeSeconds: 173.38,
    endTimeSeconds: 176.56,
    subtitleJp: "場合によってはリンも参加いたします。",
    sentenceVi: "Tùy trường hợp, có khi bạn Linh cũng sẽ tham gia.",
  },
  参りました: {
    word: "参りました",
    videoId: "52000000-0000-0000-0000-000000000001",
    videoTitle: "第1課 初回訪問のあいさつ",
    timestamp: "01:16",
    startTimeSeconds: 76.99,
    endTimeSeconds: 87.18,
    subtitleJp: "今回は皆さんとベトナムでプロジェクトのキックオフをするために参りました。",
    sentenceVi: "Lần này tôi đến Việt Nam để cùng mọi người bắt đầu buổi họp kickoff của dự án.",
  },
  何かありましたら: {
    word: "何かありましたら",
    videoId: "52000000-0000-0000-0000-000000000006",
    videoTitle: "第6課 お客様の会社のルール",
    timestamp: "01:09",
    startTimeSeconds: 69.86,
    endTimeSeconds: 72.71,
    subtitleJp: "他に何か気になることはありますか？",
    sentenceVi: "Ngoài ra còn có điều gì khiến bạn băn khoăn không?",
  },
  お疲れさまでした: {
    word: "お疲れさまでした",
    videoId: "52000000-0000-0000-0000-000000000015",
    videoTitle: "第15課 プロジェクト環境の設定",
    timestamp: "00:31",
    startTimeSeconds: 31.37,
    endTimeSeconds: 35.73,
    subtitleJp: "これまで約4か月間、お疲れさまでした。",
    sentenceVi: "Cảm ơn mọi người vì sự nỗ lực làm việc trong suốt khoảng 4 tháng vừa qua.",
  },
  どうぞ召し上がってください: {
    word: "どうぞ召し上がってください",
    videoId: "52000000-0000-0000-0000-000000000005",
    videoTitle: "第5課 オンサイト初日のあいさつ",
    timestamp: "00:59",
    startTimeSeconds: 59.19,
    endTimeSeconds: 61.95,
    subtitleJp: "どうぞ皆さんで召し上がってください。",
    sentenceVi: "Xin mời tất cả các bạn cùng thưởng thức món này.",
  },
  アプリを操作する: {
    word: "アプリを操作する",
    videoId: "52000000-0000-0000-0000-000000000010",
    videoTitle: "第10課 定例会議 Q&Aの確認",
    timestamp: "01:51",
    startTimeSeconds: 111.1,
    endTimeSeconds: 116.06,
    subtitleJp: "アプリを操作するときの動きについて相談させてください。",
    sentenceVi: "Hãy để tôi trao đổi thêm về các thao tác chuyển động khi vận hành ứng dụng.",
  },
  状況を教える: {
    word: "状況を教える",
    videoId: "52000000-0000-0000-0000-000000000009",
    videoTitle: "第9課 定例会議 課題の報告",
    timestamp: "00:10",
    startTimeSeconds: 10.48,
    endTimeSeconds: 12.68,
    subtitleJp: "現在の開発状況を教えていただけますか。",
    sentenceVi: "Anh có thể cho biết tình hình phát triển hiện tại được không.",
  },
  疑問点が出てくる: {
    word: "疑問点が出てくる",
    videoId: "52000000-0000-0000-0000-000000000007",
    videoTitle: "第7課 要件の説明",
    timestamp: "02:12",
    startTimeSeconds: 132.43,
    endTimeSeconds: 136.06,
    subtitleJp: "要件書を精読するうちにいくつか疑問点が出てきました。",
    sentenceVi: "Trong quá trình đọc kỹ tài liệu yêu cầu, tôi thấy phát sinh vài điểm thắc mắc.",
  },
  製品: {
    word: "製品",
    videoId: "52000000-0000-0000-0000-000000000011",
    videoTitle: "第11課 定例会議 進捗の報告",
    timestamp: "00:03",
    startTimeSeconds: 3.59,
    endTimeSeconds: 4.51,
    subtitleJp: "本製品のデモを行います。",
    sentenceVi: "Chúng tôi sẽ tiến hành demo sản phẩm này.",
  },
  記載内容: {
    word: "記載内容",
    videoId: "52000000-0000-0000-0000-000000000013",
    videoTitle: "第13課 定例会議 Q&Aの確認",
    timestamp: "00:22",
    startTimeSeconds: 22.47,
    endTimeSeconds: 27.3,
    subtitleJp: "リリースノートの記載内容をご確認ください。",
    sentenceVi: "Xin quý vị vui lòng kiểm tra nội dung được ghi trong Release Notes.",
  },
  課題: {
    word: "課題",
    videoId: "52000000-0000-0000-0000-000000000002",
    videoTitle: "第2課 キックオフミーティング プロジェクトの目的と概要",
    timestamp: "01:33",
    startTimeSeconds: 93.42,
    endTimeSeconds: 99.82,
    subtitleJp: "プロジェクトの課題を早期に洗い出します。",
    sentenceVi: "Chúng ta sẽ sớm xác định các vấn đề cần giải quyết của dự án.",
  },
  課題が発生する: {
    word: "課題が発生する",
    videoId: "52000000-0000-0000-0000-000000000008",
    videoTitle: "第8課 定例会議 進捗の報告",
    timestamp: "02:53",
    startTimeSeconds: 173.93,
    endTimeSeconds: 179.48,
    subtitleJp: "学習データ保存、学習の結果の実装で課題が発生しています。",
    sentenceVi: "Đang phát sinh vấn đề ở phần lưu trữ dữ liệu học và triển khai kết quả học tập.",
  },
  "際（に）": {
    word: "際（に）",
    videoId: "52000000-0000-0000-0000-000000000001",
    videoTitle: "第1課 初回訪問のあいさつ",
    timestamp: "01:49",
    startTimeSeconds: 109.16,
    endTimeSeconds: 111.48,
    subtitleJp: "その際もよろしくお願い致します。",
    sentenceVi: "Vào dịp đó cũng xin nhờ anh/chị giúp đỡ nhiều hơn.",
  },
  必要がある: {
    word: "必要がある",
    videoId: "52000000-0000-0000-0000-000000000010",
    videoTitle: "第10課 定例会議 Q&Aの確認",
    timestamp: "01:27",
    startTimeSeconds: 87.73,
    endTimeSeconds: 93.13,
    subtitleJp: "サーバーの負荷を考慮して設計を見直す必要があります。",
    sentenceVi: "Cần phải xem xét lại thiết kế để tính đến tải lượng của máy chủ.",
  },
  目的: {
    word: "目的",
    videoId: "52000000-0000-0000-0000-000000000002",
    videoTitle: "第2課 キックオフミーティング プロジェクトの目的と概要",
    timestamp: "00:01",
    startTimeSeconds: 1.88,
    endTimeSeconds: 3.84,
    subtitleJp: "プロジェクトの目的と概要。",
    sentenceVi: "Mục tiêu và tổng quan của dự án.",
  },
  IT: {
    word: "IT",
    videoId: "52000000-0000-0000-0000-000000000006",
    videoTitle: "第6課 お客様の会社のルール",
    timestamp: "00:06",
    startTimeSeconds: 6.27,
    endTimeSeconds: 10.11,
    subtitleJp: "こちらの会議室は、IT部門の専用です。",
    sentenceVi: "Phòng họp này dành riêng cho bộ phận IT.",
  },
  お客様: {
    word: "お客様",
    videoId: "52000000-0000-0000-0000-000000000006",
    videoTitle: "第6課 お客様の会社のルール",
    timestamp: "00:02",
    startTimeSeconds: 2.56,
    endTimeSeconds: 4.33,
    subtitleJp: "お客様の会社のルール。",
    sentenceVi: "Quy tắc của công ty khách hàng.",
  },
  し: {
    word: "し",
    videoId: "52000000-0000-0000-0000-000000000003",
    videoTitle: "第3課 キックオフミーティング スケジュールと進め方",
    timestamp: "01:47",
    startTimeSeconds: 107.07,
    endTimeSeconds: 111.5,
    subtitleJp: "そこで修正すべき点を確認し、必要であれば修正します。",
    sentenceVi: "Ở đó chúng tôi sẽ xác nhận các điểm cần chỉnh sửa và sửa nếu cần.",
  },
  会議室予約システム: {
    word: "会議室予約システム",
    videoId: "52000000-0000-0000-0000-000000000006",
    videoTitle: "第6課 お客様の会社のルール",
    timestamp: "00:11",
    startTimeSeconds: 11.15,
    endTimeSeconds: 16.91,
    subtitleJp: "使いたいときは、事前に会議室予約システムから予約してください。",
    sentenceVi: "Khi muốn sử dụng, xin hãy đặt trước qua hệ thống đặt phòng họp.",
  },
  本日: {
    word: "本日",
    videoId: "52000000-0000-0000-0000-000000000005",
    videoTitle: "第5課 オンサイト初日のあいさつ",
    timestamp: "00:16",
    startTimeSeconds: 16.15,
    endTimeSeconds: 19.23,
    subtitleJp: "本日からこちらで勤務していただきます。",
    sentenceVi: "Từ hôm nay anh/chị sẽ làm việc tại đây.",
  },
  今回: {
    word: "今回",
    videoId: "52000000-0000-0000-0000-000000000001",
    videoTitle: "第1課 初回訪問のあいさつ",
    timestamp: "00:16",
    startTimeSeconds: 16.83,
    endTimeSeconds: 20.5,
    subtitleJp: "今回のプロジェクト責任者の小牧と申します。",
    sentenceVi: "Tôi là Komaki, người chịu trách nhiệm dự án lần này.",
  },
  挨拶: {
    word: "挨拶",
    videoId: "52000000-0000-0000-0000-000000000005",
    videoTitle: "第5課 オンサイト初日のあいさつ",
    timestamp: "00:02",
    startTimeSeconds: 2.33,
    endTimeSeconds: 4.07,
    subtitleJp: "オンサイト初日の挨拶。",
    sentenceVi: "Lời chào ngày đầu làm việc on-site.",
  },
};
