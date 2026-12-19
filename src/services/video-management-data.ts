import { ImportedVideo, VideoManagementStatsData } from "@/types/video-management";
import { toSlug } from "@/lib/slug";
import { resolveVideoRejectionReason } from "@/types/video-api";

export const MOCK_IMPORTED_VIDEOS: ImportedVideo[] = [
  {
    id: "imp-001",
    requestId: "REQ-2026-0042",
    title: "Nihongo con Teppei: Nghệ thuật thưởng thức Cà phê Tokyo",
    japaneseTitle: "東京のカフェ文化と日常会話を楽しむ",
    sourceUrl: "https://www.youtube.com/watch?v=bC3w_ZfMhQ8",
    sourceType: "url",
    thumbnail: "https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?w=800&auto=format&fit=crop&q=80",
    duration: "18:45",
    category: "🎙 Podcast (Đàm thoại tự nhiên & Phỏng vấn)",
    description: "Tập podcast luyện nghe hội thoại tự nhiên về thói quen uống cà phê sáng và phong cách sống tại Shibuya.",
    status: "approved",
    importedAt: "10 phút trước",
    reviewedAt: "Hôm nay, 10:15",
    vocabularyCount: 38,
    grammarPointsCount: 7,
  },
  {
    id: "imp-002",
    requestId: "REQ-2026-0045",
    title: "Bản tin NHK: Xu hướng tuyển dụng nhân sự công nghệ Nhật Bản 2026",
    japaneseTitle: "2026年日本IT人材採用トレンド・就職面接マナー",
    sourceUrl: "https://www.youtube.com/watch?v=NHK_Business_Tech_2026",
    sourceType: "url",
    thumbnail: "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=800&auto=format&fit=crop&q=80",
    duration: "08:30",
    category: "📰 Tin tức & Thời sự (NHK & Phóng sự)",
    description: "Từ vựng chuyên ngành kinh tế, IT và các kính ngữ thường dùng trong phỏng vấn công ty Nhật.",
    status: "pending_review",
    importedAt: "5 phút trước",
  },
  {
    id: "imp-003",
    requestId: "REQ-2026-0040",
    title: "Vlog dạo chợ đêm Kyoto & Thưởng thức ẩm thực đường phố",
    japaneseTitle: "京都の夜市散策・屋台グルメ巡り",
    sourceUrl: "https://www.youtube.com/watch?v=KyotoNightFood2026",
    sourceType: "url",
    thumbnail: "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=800&auto=format&fit=crop&q=80",
    duration: "14:20",
    category: "📺 Phim & Anime (Đời sống & Hoạt hình)",
    description: "Học từ vựng đồ ăn, giá cả và cách gọi món tự nhiên với người bán hàng bản địa.",
    status: "approved",
    importedAt: "2 phút trước",
    reviewedAt: "Hôm nay, 10:20",
    vocabularyCount: 19,
    grammarPointsCount: 4,
  },
  {
    id: "imp-004",
    requestId: "REQ-2026-0046",
    title: "Giao tiếp văn phòng: Cách viết Email thương mại chuẩn Keigo",
    japaneseTitle: "ビジネスメールの書き方・基本の敬語マナー",
    sourceType: "upload",
    fileName: "Business_Email_Writing_Tips.mov",
    thumbnail: "https://images.unsplash.com/photo-1497215728101-856f4ea42174?w=800&auto=format&fit=crop&q=80",
    duration: "22:50",
    category: "💼 Kinh doanh (Business Japanese)",
    description: "Bộ quy chuẩn kính ngữ tôn kính ngữ (Sonkeigo) và khiêm nhường ngữ (Kenjougo) chuẩn mực.",
    status: "processing",
    processingProgress: 72,
    processingStage: "Whisper AI đang nhận diện phụ đề tiếng Nhật & phân giải Furigana...",
    importedAt: "15 phút trước",
    fileSize: "220 MB",
  },
  {
    id: "imp-005",
    requestId: "REQ-2026-0035",
    title: "Phân tích lời bài hát City Pop kinh điển: Plastic Love (Mariya Takeuchi)",
    japaneseTitle: "名曲解説・竹内まりや「プラスティック・ラブ」の歌詞深読み",
    sourceType: "upload",
    fileName: "Plastic_Love_Lyrics_Analysis_FullHD.mp4",
    thumbnail: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=800&auto=format&fit=crop&q=80",
    duration: "12:15",
    category: "📺 Phim & Anime (Đời sống & Hoạt hình)",
    description: "Giải thích các tầng nghĩa ẩn dụ và mẫu câu cảm thán trữ tình trong âm nhạc Nhật thời kỳ Showa.",
    status: "approved",
    importedAt: "Hôm qua, 16:30",
    reviewedAt: "Hôm qua, 17:00",
    fileSize: "145 MB",
    vocabularyCount: 26,
    grammarPointsCount: 5,
  },
  {
    id: "imp-006",
    requestId: "REQ-2026-0039",
    title: "Trực tiếp lễ hội pháo hoa Sumidagawa Tokyo (Video 4K Live)",
    japaneseTitle: "隅田川花火大会 4Kライブ配信アーカイブ",
    sourceUrl: "https://www.youtube.com/watch?v=Sumidagawa_Fireworks_Live",
    sourceType: "url",
    thumbnail: "https://images.unsplash.com/photo-1498931299472-f7a63a5a1cfa?w=800&auto=format&fit=crop&q=80",
    duration: "45:00",
    category: "📺 Phim & Anime (Đời sống & Hoạt hình)",
    description: "Video âm thanh trực tiếp ngoài trời quá nhiều tiếng ồn và tiếng nổ pháo hoa.",
    status: "rejected",
    rejectReason: "Bản quyền & Tạp âm không đạt chuẩn: Video chứa âm thanh nền quá lớn (>50dB) lấn át giọng nói, đồng thời nguồn phát sóng chưa chứng minh được quyền sử dụng phi thương mại.",
    curatorFeedback: "Curator khuyên dùng: Bạn hãy chọn các trích đoạn phóng sự hoặc bài giảng có mic định hướng rõ ràng để thuật toán AI nhận diện chuẩn từ vựng.",
    reviewedAt: "Hôm qua, 14:15",
    importedAt: "Hôm qua",
  },
  {
    id: "imp-007",
    requestId: "REQ-2026-0033",
    title: "Hướng dẫn làm Bento chuẩn gia đình Nhật: Cơm hộp Bento tam giác",
    japaneseTitle: "お弁当の作り方・簡単で美味しい家庭料理レシピ",
    sourceUrl: "https://www.youtube.com/watch?v=Japanese_Bento_Cooking_Guide",
    sourceType: "url",
    thumbnail: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800&auto=format&fit=crop&q=80",
    duration: "10:05",
    category: "🎙 Podcast (Đàm thoại tự nhiên & Phỏng vấn)",
    description: "Video clip nấu ăn từ kênh thương mại có gắn logo bản quyền trả phí độc quyền.",
    status: "rejected",
    rejectReason: "Từ chối do bản quyền độc quyền: Kênh nguồn từ chối chia sẻ bên ngoài và yêu cầu trả phí bản quyền thương mại.",
    curatorFeedback: "Vui lòng chọn video công khai có giấy phép Creative Commons hoặc video miễn phí trên YouTube / NHK Easy.",
    reviewedAt: "3 ngày trước",
    importedAt: "3 ngày trước",
  },
];

export const SOFT_DELETED_VIDEOS_STORAGE_KEY = "rakushu_curator_soft_deleted_videos";

/**
 * Đánh dấu video đã bị Curator xóa mềm khỏi hệ thống (lưu vào localStorage)
 */
export function markVideoSoftDeleted(id: string) {
  if (typeof window === "undefined" || !id) return;
  try {
    const raw = localStorage.getItem(SOFT_DELETED_VIDEOS_STORAGE_KEY);
    const ids: string[] = raw ? JSON.parse(raw) : [];
    if (!ids.includes(id)) {
      ids.push(id);
      localStorage.setItem(SOFT_DELETED_VIDEOS_STORAGE_KEY, JSON.stringify(ids));
    }
  } catch (e) {
    console.warn("Lỗi lưu video xóa mềm:", e);
  }
}

/**
 * Bỏ đánh dấu video xóa mềm nếu cần phục hồi
 */
export function unmarkVideoSoftDeleted(id: string) {
  if (typeof window === "undefined" || !id) return;
  try {
    const raw = localStorage.getItem(SOFT_DELETED_VIDEOS_STORAGE_KEY);
    const ids: string[] = raw ? JSON.parse(raw) : [];
    const next = ids.filter((x) => x !== id);
    localStorage.setItem(SOFT_DELETED_VIDEOS_STORAGE_KEY, JSON.stringify(next));
  } catch (e) {
    console.warn("Lỗi gỡ video xóa mềm:", e);
  }
}

/**
 * Kiểm tra xem 1 video có phải đã bị Curator xóa mềm hay không
 */
export function isVideoSoftDeleted(
  id: string,
  backendStatus?: string | number,
  isDeletedFlag?: boolean,
  deletedAt?: string
): boolean {
  if (isDeletedFlag === true) return true;
  if (Boolean(deletedAt)) return true;

  const s = String(backendStatus || "").toLowerCase().trim();
  if (s === "archived" || s === "7" || s === "deleted" || s === "soft_deleted") return true;

  if (typeof window === "undefined" || !id) return false;
  try {
    const raw = localStorage.getItem(SOFT_DELETED_VIDEOS_STORAGE_KEY);
    const ids: string[] = raw ? JSON.parse(raw) : [];
    return ids.includes(id);
  } catch {
    return false;
  }
}

export function calculateVideoManagementStats(videos: ImportedVideo[]): VideoManagementStatsData {
  const total = videos.length;
  const processing = videos.filter(
    (v) =>
      !v.isSoftDeleted &&
      (v.status === "processing" || v.status === "importing" || v.status === "moderating")
  ).length;
  const pendingReview = videos.filter((v) => !v.isSoftDeleted && v.status === "pending_review").length;
  const approved = videos.filter((v) => !v.isSoftDeleted && (v.status === "approved" || v.status === "completed")).length;
  const rejected = videos.filter((v) => !v.isSoftDeleted && v.status === "rejected").length;
  const canceled = videos.filter((v) => !v.isSoftDeleted && v.status === "canceled").length;
  const softDeleted = videos.filter((v) => v.isSoftDeleted || v.status === "archived").length;

  return {
    total,
    processing,
    pendingReview,
    approved,
    rejected,
    completed: approved,
    canceled,
    archived: softDeleted,
    softDeleted,
    uploadingPercentage: 0,
    totalHoursAnalyzed: "3.5 giờ",
  };
}

export function mapLearnerVideoToImportedVideo(item: import("@/types/video-api").LearnerVideoItem): ImportedVideo {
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

  const isSoftDeleted = isVideoSoftDeleted(
    item.id,
    item.status,
    (item as any).isDeleted,
    (item as any).deletedAt
  );

  let mappedStatus: import("@/types/video-management").VideoProcessingStatus = "pending_review";
  const statusLower = String(item.status ?? "").toLowerCase().trim();
  if (isSoftDeleted) {
    mappedStatus = "archived";
  } else if (statusLower === "importing") {
    mappedStatus = "importing";
  } else if (statusLower === "moderating") {
    mappedStatus = "moderating";
  } else if (["approved", "published", "completed", "ready", "6"].includes(statusLower)) {
    mappedStatus = "approved";
  } else if (["rejected", "declined"].includes(statusLower)) {
    mappedStatus = "rejected";
  } else if (["processing", "engine_processing", "encoding", "analyzing", "4"].includes(statusLower)) {
    mappedStatus = "processing";
  } else if (["canceled", "cancelled"].includes(statusLower)) {
    mappedStatus = "canceled";
  } else {
    mappedStatus = "pending_review";
  }

  const categoryName = item.contentCategory
    ? item.contentCategory.name
    : "Chưa phân loại";

  const importedDate = item.createdAt
    ? new Date(item.createdAt).toLocaleDateString("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    })
    : "Mới đây";

  const isUrl =
    item.sourceType?.toLowerCase() === "url" ||
    item.sourceType === "ImportedFromExternal" ||
    Boolean(item.sourceUrl && (item.sourceUrl.includes("youtube") || item.sourceUrl.includes("http")));

  const rejectReason =
    mappedStatus === "rejected" ? resolveVideoRejectionReason(item) : undefined;

  return {
    id: item.id,
    requestId: item.slug
      ? `REQ-${item.slug.slice(0, 8).toUpperCase()}`
      : `REQ-${item.id.slice(0, 8).toUpperCase()}`,
    title: item.title || "Video không có tiêu đề",
    japaneseTitle: item.contentCategory?.japaneseName || item.series?.japaneseName || undefined,
    sourceUrl: item.sourceUrl,
    sourceType: isUrl ? "url" : "upload",
    fileName: !isUrl ? item.title : undefined,
    thumbnail,
    duration: item.duration || undefined,
    category: categoryName,
    categorySlug: item.contentCategory?.slug || (categoryName !== "Chưa phân loại" ? toSlug(categoryName) : undefined),
    categoryColor: (item.contentCategory as any)?.themeColor || (item.contentCategory as any)?.badgeColor || undefined,
    description: item.description,
    status: mappedStatus,
    isSoftDeleted,
    rejectReason,
    importedAt: importedDate,
    contentCategoryId: item.contentCategory?.id,
    seriesId: item.series?.id || (item as any).seriesId || undefined,
    seriesName: item.series?.name || item.series?.japaneseName || undefined,
    seriesSlug: item.series?.slug || undefined,
    sortOrder: item.sortOrder || 0,
    processingStage:
      mappedStatus === "importing"
        ? "Đang nhập video từ YouTube (Importing)..."
        : mappedStatus === "moderating"
          ? "Đang kiểm duyệt nội dung video (Moderating)..."
          : mappedStatus === "pending_review"
            ? "Đang chờ kiểm định (Pending)"
            : mappedStatus === "processing"
              ? "Đang xử lý"
              : mappedStatus === "approved"
                ? "Đã duyệt: Sẵn sàng học tập với phụ đề AI"
                : mappedStatus === "rejected"
                  ? rejectReason
                  : undefined,
  };
}

