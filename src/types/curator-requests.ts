// ==========================================
// Curator Ingestion Requests & Quota Model (Flow 1 - Step 3)
// ==========================================

export type IngestionRequestStatus =
  | "draft"              // Draft = 1: Video tạo ở dạng bản nháp
  | "importing"          // Importing: Đang nhập video (YouTube)
  | "moderating"         // Moderating: Đang kiểm duyệt nội dung tự động
  | "pending_review"     // Pending = 2: Chờ Curator kiểm định
  | "rejected"           // Rejected = 3: Bị từ chối bởi Curator
  | "engine_processing"  // Processing = 4: Hệ thống/AI đang xử lý
  | "reviewing"          // Reviewing = 5: Curator đang trực tiếp kiểm duyệt
  | "completed"          // Ready = 6: Sẵn sàng phát hành trong hệ thống
  | "archived";          // Archived = 7: Đã lưu trữ

export type CopyrightStatus = "unverified" | "passed" | "flagged";

export interface RequestVideo {
  id: string;
  requestId: string;
  videoUrl: string;
  title: string;
  japaneseTitle?: string;
  durationSeconds: number;
  durationFormatted: string; // "04:32"
  fileSizeBytes: number;
  fileSizeFormatted: string; // "64.5 MB"
  videoOrder: number;
  thumbnailUrl: string;
  resolution: string; // "1920x1080 (1080p)"
  fps: number; // 60
  codec: string; // "H.264 / AAC"
  audioChannels: string; // "Stereo -> Mono 16kHz"
  audioSampleRate: string; // "48.0 kHz"
  category: string;
  jlptTarget?: "N5" | "N4" | "N3" | "N2" | "N1";
  description?: string;
}

export interface LearnerSubscription {
  id: string;
  learnerId: string;
  learnerName: string;
  learnerEmail: string;
  learnerAvatar: string;
  packageName: string; // e.g. "Gói Hội viên Pro Studio 6 Tháng"
  packageTier: "Free" | "Standard" | "VIP" | "Pro Studio";
  maxVideosPerRequest: number; // VIP cho phép nạp 3-5 videos/request
  remainingMinutes: number; // Số phút quota còn lại
  totalMinutes: number; // Tổng phút của gói
  usedMinutes: number;
  expiresAt: string;
  status: "active" | "expired" | "quota_exceeded";
}

export interface CopyrightValidationInfo {
  status: CopyrightStatus;
  hasLicenseDeclaration: boolean;
  isCommercialAllowed: boolean;
  sourcePlatform: "YouTube" | "Direct Upload" | "TikTok" | "NHK Web Easy" | "Other";
  originalAuthorOrChannel?: string;
  originalSourceUrl?: string;
  notes?: string;
  checklist: {
    personalStudyUse: boolean;        // Phục vụ mục đích học tập cá nhân & phi thương mại
    nonCommercialDistribution: boolean; // Không tái phân phối kiếm tiền
    noHarmfulContent: boolean;          // Không chứa nội dung đồi trụy / kích động
    fairUseCompliance: boolean;         // Tuân thủ nguyên tắc Fair Use giáo dục
  };
}

export interface ProcessingPolicyOption {
  id: string;
  code: string; // "POL-ASR-NLP-ANIME-01"
  name: string;
  asrEngine: string; // "Whisper Large-v3"
  nlpEngine: string; // "GiNZA v5.1 + spaCy ja_core_news_lg"
  oovSensitivity: "aggressive" | "balanced" | "conservative";
  targetDomain: string; // "Anime & Phim hoạt hình"
  audioPreprocessing: string; // "16kHz Mono WAV + High-pass filter"
  description: string;
}

export interface IngestionRequest {
  id: string;
  requestNumber: string; // "REQ-2026-0042"
  title: string;
  learner: LearnerSubscription;
  status: IngestionRequestStatus;
  copyright: CopyrightValidationInfo;
  videos: RequestVideo[];
  selectedPolicyId: string;
  rejectionReason?: string;
  curatorNotes?: string;
  createdAt: string;
  updatedAt: string;
  reviewedAt?: string;
  reviewedByCuratorId?: string;
  reviewedByCuratorName?: string;
  isCuratorUpload?: boolean;
  contentCategoryId?: string;
  seriesId?: string;
  seriesName?: string;
  sourceType?: string;
}

// ==========================================
// Mock Database: Processing Policies (Bảng processing_policies)
// ==========================================
export const mockProcessingPolicies: ProcessingPolicyOption[] = [
  {
    id: "pol-1",
    code: "POL-ASR-NLP-ANIME-01",
    name: "Anime & Đời thường (Khuyên dùng)",
    asrEngine: "Whisper Large-v3 (Beam size 5, temp 0.0)",
    nlpEngine: "GiNZA v5.1 (Sudachi Dict Core + NE)",
    oovSensitivity: "aggressive",
    targetDomain: "Anime & Hội thoại khẩu ngữ Gen-Z",
    audioPreprocessing: "16kHz Mono WAV + Speech Enhancement",
    description: "Tối ưu nhận diện tiếng lóng, khẩu ngữ anime, lọc tạp âm nhạc nền BGM mạnh.",
  },
  {
    id: "pol-2",
    code: "POL-ASR-NLP-NEWS-02",
    name: "Thời sự & Tin tức chuẩn Keigo",
    asrEngine: "Whisper Medium (Prompted Keigo Token)",
    nlpEngine: "GiNZA v5.1 (Sudachi Dict Full)",
    oovSensitivity: "conservative",
    targetDomain: "NHK News & Phóng sự chính luận",
    audioPreprocessing: "16kHz Mono WAV + Normalization",
    description: "Nhận diện từ ngữ báo chí, thể kính ngữ Sonkeigo/Kenjougo, độ chính xác Kanji cao.",
  },
  {
    id: "pol-3",
    code: "POL-ASR-NLP-PODCAST-03",
    name: "Podcast & Độc thoại chậm rãi",
    asrEngine: "Whisper Large-v3 (VAD filter enabled)",
    nlpEngine: "GiNZA v5.1 (Sudachi Small)",
    oovSensitivity: "balanced",
    targetDomain: "Podcast, Radio, Talkshow đời sống",
    audioPreprocessing: "16kHz Mono WAV + VAD Slilence Trimming",
    description: "Bóc tách câu dài, ngắt nhịp hội thoại tự nhiên, tối ưu cho người học N4 - N3.",
  },
];

// ==========================================
// Mock Database: Ingestion Requests (1-N Videos & Quota)
// ==========================================
export const mockIngestionRequests: IngestionRequest[] = [
  {
    id: "req-001",
    requestNumber: "REQ-2026-0042",
    title: "Yêu cầu nạp: Đoạn trích Anime Makoto Shinkai (1 Video)",
    learner: {
      id: "sub-101",
      learnerId: "user-881",
      learnerName: "Trần Minh Tuấn",
      learnerEmail: "minhtuan.dev@rakushu.edu.vn",
      learnerAvatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=120&h=120&q=80",
      packageName: "Gói Hội viên VIP 1 Năm",
      packageTier: "VIP",
      maxVideosPerRequest: 3,
      remainingMinutes: 480,
      totalMinutes: 600,
      usedMinutes: 120,
      expiresAt: "2026-12-31",
      status: "active",
    },
    status: "pending_review",
    copyright: {
      status: "unverified",
      hasLicenseDeclaration: true,
      isCommercialAllowed: false,
      sourcePlatform: "Direct Upload",
      originalAuthorOrChannel: "CoMix Wave Films / Kimi no Na wa Fair Use Cut",
      notes: "Người học cam kết chỉ dùng cho nghiên cứu ngữ điệu tiếng Nhật cá nhân.",
      checklist: {
        personalStudyUse: true,
        nonCommercialDistribution: true,
        noHarmfulContent: true,
        fairUseCompliance: false,
      },
    },
    videos: [
      {
        id: "vid-req-001-1",
        requestId: "req-001",
        videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
        title: "Cuộc gặp gỡ trên chuyến tàu Tokyo (Tokyo Train Encounter)",
        japaneseTitle: "東京の電車での出会い",
        durationSeconds: 272,
        durationFormatted: "04:32",
        fileSizeBytes: 67633152,
        fileSizeFormatted: "64.5 MB",
        videoOrder: 1,
        thumbnailUrl: "https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&w=600&q=80",
        resolution: "1920x1080 (1080p)",
        fps: 60,
        codec: "H.264 / High Profile",
        audioChannels: "Stereo (48kHz) -> Chuyển đổi Mono 16kHz",
        audioSampleRate: "48.0 kHz",
        category: "Anime",
        jlptTarget: "N3",
        description: "Hội thoại ngữ cảnh đời thường Tokyo, nhiều thán từ và khẩu ngữ tự nhiên.",
      },
    ],
    selectedPolicyId: "pol-1",
    createdAt: "2026-10-08T03:15:00.000Z",
    updatedAt: "2026-10-08T03:15:00.000Z",
  },
  {
    id: "req-002",
    requestNumber: "REQ-2026-0041",
    title: "Yêu cầu nạp: Tuyển tập Bản tin NHK News Easy tháng 10 (3 Videos)",
    learner: {
      id: "sub-102",
      learnerId: "user-742",
      learnerName: "Lê Thị Hồng Hạnh",
      learnerEmail: "honghanh.le@gmail.com",
      learnerAvatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=120&h=120&q=80",
      packageName: "Gói Hội viên Pro Studio Trọn đời",
      packageTier: "Pro Studio",
      maxVideosPerRequest: 5,
      remainingMinutes: 1420,
      totalMinutes: 1500,
      usedMinutes: 80,
      expiresAt: "2028-09-15",
      status: "active",
    },
    status: "pending_review",
    copyright: {
      status: "passed",
      hasLicenseDeclaration: true,
      isCommercialAllowed: false,
      sourcePlatform: "NHK Web Easy",
      originalAuthorOrChannel: "NHK (Nippon Hoso Kyokai) Easy Japanese News",
      originalSourceUrl: "https://www3.nhk.or.jp/news/easy/",
      notes: "Nguồn tin mở từ cổng giáo dục tiếng Nhật NHK World Japan, hoàn toàn hợp lệ.",
      checklist: {
        personalStudyUse: true,
        nonCommercialDistribution: true,
        noHarmfulContent: true,
        fairUseCompliance: true,
      },
    },
    videos: [
      {
        id: "vid-req-002-1",
        requestId: "req-002",
        videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4",
        title: "Tập 1: Công nghệ trí tuệ nhân tạo hỗ trợ nông nghiệp Nhật Bản",
        japaneseTitle: "日本の農業を支えるAI技術",
        durationSeconds: 195,
        durationFormatted: "03:15",
        fileSizeBytes: 45088768,
        fileSizeFormatted: "43.0 MB",
        videoOrder: 1,
        thumbnailUrl: "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=600&q=80",
        resolution: "1920x1080 (1080p)",
        fps: 30,
        codec: "H.264 / Baseline",
        audioChannels: "Stereo -> Mono 16kHz",
        audioSampleRate: "44.1 kHz",
        category: "Tin tức",
        jlptTarget: "N4",
        description: "Bản tin phát thanh tốc độ vừa phải, câu văn chuẩn mẫu ngữ pháp N4.",
      },
      {
        id: "vid-req-002-2",
        requestId: "req-002",
        videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
        title: "Tập 2: Mùa lá đỏ Momiji tại Kyoto thu hút khách quốc tế",
        japaneseTitle: "京都の紅葉シーズンと外国人観光客",
        durationSeconds: 228,
        durationFormatted: "03:48",
        fileSizeBytes: 52428800,
        fileSizeFormatted: "50.0 MB",
        videoOrder: 2,
        thumbnailUrl: "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=600&q=80",
        resolution: "1920x1080 (1080p)",
        fps: 30,
        codec: "H.264 / Baseline",
        audioChannels: "Stereo -> Mono 16kHz",
        audioSampleRate: "44.1 kHz",
        category: "Tin tức",
        jlptTarget: "N4",
        description: "Từ vựng về du lịch, phong cảnh và khí hậu Nhật Bản.",
      },
      {
        id: "vid-req-002-3",
        requestId: "req-002",
        videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
        title: "Tập 3: Xu hướng thanh toán không dùng tiền mặt tại cửa hàng tiện lợi",
        japaneseTitle: "コンビニでのキャッシュレス決済の普及",
        durationSeconds: 180,
        durationFormatted: "03:00",
        fileSizeBytes: 39845888,
        fileSizeFormatted: "38.0 MB",
        videoOrder: 3,
        thumbnailUrl: "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=600&q=80",
        resolution: "1920x1080 (1080p)",
        fps: 30,
        codec: "H.264 / Baseline",
        audioChannels: "Stereo -> Mono 16kHz",
        audioSampleRate: "44.1 kHz",
        category: "Tin tức",
        jlptTarget: "N3",
        description: "Hội thoại ngắn mua hàng tại konbini kết hợp bình luận số liệu.",
      },
    ],
    selectedPolicyId: "pol-2",
    createdAt: "2026-10-08T01:45:00.000Z",
    updatedAt: "2026-10-08T02:00:00.000Z",
  },
  {
    id: "req-003",
    requestNumber: "REQ-2026-0040",
    title: "Yêu cầu nạp: Khám phá Phố Đồ cổ Osu Nagoya (1 Video)",
    learner: {
      id: "sub-103",
      learnerId: "user-339",
      learnerName: "Nguyễn Văn An",
      learnerEmail: "van.an@tokyotech.ac.jp",
      learnerAvatar: "https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?auto=format&fit=crop&w=120&h=120&q=80",
      packageName: "Gói Hội viên Tiêu Chuẩn 3 Tháng",
      packageTier: "Standard",
      maxVideosPerRequest: 1,
      remainingMinutes: 185,
      totalMinutes: 300,
      usedMinutes: 115,
      expiresAt: "2026-11-20",
      status: "active",
    },
    status: "engine_processing",
    copyright: {
      status: "passed",
      hasLicenseDeclaration: true,
      isCommercialAllowed: false,
      sourcePlatform: "YouTube",
      originalAuthorOrChannel: "An san Japan Vlog (Kênh tự quay)",
      notes: "Học viên tự quay vlog thực tế đời sống, hoàn toàn sở hữu bản quyền gốc.",
      checklist: {
        personalStudyUse: true,
        nonCommercialDistribution: true,
        noHarmfulContent: true,
        fairUseCompliance: true,
      },
    },
    videos: [
      {
        id: "vid-req-003-1",
        requestId: "req-003",
        videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/WeAreGoingOnBullrun.mp4",
        title: "Dạo quanh khu chợ Osu Kannon và mua đồ ăn vặt",
        japaneseTitle: "大須観音商店街を食べ歩き",
        durationSeconds: 345,
        durationFormatted: "05:45",
        fileSizeBytes: 89128960,
        fileSizeFormatted: "85.0 MB",
        videoOrder: 1,
        thumbnailUrl: "https://images.unsplash.com/photo-1503899036084-c55cdd92da26?auto=format&fit=crop&w=600&q=80",
        resolution: "1920x1080 (1080p)",
        fps: 60,
        codec: "H.264 / Main",
        audioChannels: "Stereo -> Mono 16kHz",
        audioSampleRate: "48.0 kHz",
        category: "Vlog Đời sống",
        jlptTarget: "N4",
        description: "Âm thanh môi trường đường phố, trò chuyện với chủ tiệm bánh Taiyaki.",
      },
    ],
    selectedPolicyId: "pol-1",
    curatorNotes: "Đã kích hoạt AI Engine bóc tách tự động lúc 02:30 08/10.",
    reviewedAt: "2026-10-08T02:30:00.000Z",
    reviewedByCuratorId: "curator-007",
    reviewedByCuratorName: "Lê Nhật Linh (Lead Curator)",
    createdAt: "2026-10-07T22:10:00.000Z",
    updatedAt: "2026-10-08T02:30:00.000Z",
  },
  {
    id: "req-004",
    requestNumber: "REQ-2026-0039",
    title: "Yêu cầu nạp: Gameshow Truyền hình Tokyo TV Rip (1 Video)",
    learner: {
      id: "sub-104",
      learnerId: "user-512",
      learnerName: "Hoàng Kim Ngân",
      learnerEmail: "ngan.kim@outlook.com",
      learnerAvatar: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=120&h=120&q=80",
      packageName: "Gói Dùng Thử Miễn Phí",
      packageTier: "Free",
      maxVideosPerRequest: 1,
      remainingMinutes: 10,
      totalMinutes: 30,
      usedMinutes: 20,
      expiresAt: "2026-10-15",
      status: "active",
    },
    status: "rejected",
    copyright: {
      status: "flagged",
      hasLicenseDeclaration: false,
      isCommercialAllowed: false,
      sourcePlatform: "Direct Upload",
      originalAuthorOrChannel: "Fuji Television Network Inc.",
      notes: "Video có logo bản quyền đài truyền hình Nhật Bản, cắt ghép lậu từ show VS Arashi.",
      checklist: {
        personalStudyUse: true,
        nonCommercialDistribution: false,
        noHarmfulContent: true,
        fairUseCompliance: false,
      },
    },
    videos: [
      {
        id: "vid-req-004-1",
        requestId: "req-004",
        videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/WhatCarCanYouGetForAGrand.mp4",
        title: "VS Arashi Gameshow Tập 280",
        japaneseTitle: "VS嵐 バラエティ番組 傑作選",
        durationSeconds: 720,
        durationFormatted: "12:00",
        fileSizeBytes: 188743680,
        fileSizeFormatted: "180.0 MB",
        videoOrder: 1,
        thumbnailUrl: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=600&q=80",
        resolution: "1280x720 (720p)",
        fps: 29.97,
        codec: "H.264",
        audioChannels: "Stereo",
        audioSampleRate: "44.1 kHz",
        category: "Show Truyền hình",
        jlptTarget: "N2",
        description: "Bị từ chối do vi phạm quy định bản quyền nội dung phát sóng thương mại.",
      },
    ],
    selectedPolicyId: "pol-1",
    rejectionReason:
      "Nội dung vi phạm bản quyền truyền hình thương mại (Fuji TV), học viên không cung cấp được giấy phép phát sóng hợp pháp hoặc miễn trừ giáo dục hợp lệ.",
    curatorNotes: "Đã gửi thông báo từ chối và bảo lưu 12 phút hạn mức tài khoản cho người học.",
    reviewedAt: "2026-10-07T18:40:00.000Z",
    reviewedByCuratorId: "curator-007",
    reviewedByCuratorName: "Lê Nhật Linh (Lead Curator)",
    createdAt: "2026-10-07T16:20:00.000Z",
    updatedAt: "2026-10-07T18:40:00.000Z",
  },
  {
    id: "req-005",
    requestNumber: "REQ-2026-0035",
    title: "Yêu cầu nạp: Anime Lời chào mở đầu câu chuyện (1 Video)",
    learner: {
      id: "sub-105",
      learnerId: "user-901",
      learnerName: "Nguyễn Văn Tuấn",
      learnerEmail: "tuan.nguyen@rakushu.edu.vn",
      learnerAvatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120&h=120&auto=format&fit=crop&q=80",
      packageName: "Gói Hội viên VIP 1 Năm",
      packageTier: "VIP",
      maxVideosPerRequest: 3,
      remainingMinutes: 380,
      totalMinutes: 600,
      usedMinutes: 220,
      expiresAt: "2026-12-31",
      status: "active",
    },
    status: "completed",
    copyright: {
      status: "passed",
      hasLicenseDeclaration: true,
      isCommercialAllowed: false,
      sourcePlatform: "YouTube",
      originalAuthorOrChannel: "Studio Pierrot Official Channel",
      originalSourceUrl: "https://www.youtube.com/watch?v=sample-pierrot-01",
      notes: "Video trích đoạn giáo dục ngắn được gắn nhãn Creative Commons.",
      checklist: {
        personalStudyUse: true,
        nonCommercialDistribution: true,
        noHarmfulContent: true,
        fairUseCompliance: true,
      },
    },
    videos: [
      {
        id: "v1",
        requestId: "req-005",
        videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
        title: "Anime Episode 1 – Lời chào mở đầu câu chuyện",
        japaneseTitle: "こんにちは、皆さん。新しい冒険を始めましょう！",
        durationSeconds: 125,
        durationFormatted: "02:05",
        fileSizeBytes: 32505856,
        fileSizeFormatted: "31.0 MB",
        videoOrder: 1,
        thumbnailUrl: "https://images.unsplash.com/photo-1578632767115-351597cf2477?w=800&auto=format&fit=crop&q=80",
        resolution: "1920x1080 (1080p)",
        fps: 30,
        codec: "H.264 / AAC",
        audioChannels: "Stereo -> Mono 16kHz",
        audioSampleRate: "48.0 kHz",
        category: "Anime",
        jlptTarget: "N5",
        description: "Đã hoàn tất bóc tách Whisper & GiNZA. Sẵn sàng trong Subtitle Studio.",
      },
    ],
    selectedPolicyId: "pol-1",
    curatorNotes: "Đã hoàn tất bóc tách ASR và nạp vào kho kiểm định phụ đề.",
    reviewedAt: "2026-10-09T08:00:00.000Z",
    reviewedByCuratorId: "curator-007",
    reviewedByCuratorName: "Lê Nhật Linh (Lead Curator)",
    createdAt: "2026-10-09T07:10:00.000Z",
    updatedAt: "2026-10-09T08:00:00.000Z",
  },
];
