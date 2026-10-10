import {
  UserProfile,
  GenreWatchStat,
  VideoGenreInterest,
  RecentlyWatchedVideo,
  TimeFilterOption,
  CategoryWithCuratedVideos,
  GenreWatchedVideo,
  SavedVideo,
  LearnerSeries,
  DailySessionData,
} from "@/types/profile";

export type { LearnerSeries };

export const MOCK_USER_PROFILE: UserProfile = {
  name: "Minh Hạnh",
  avatar:
    "https://images.unsplash.com/photo-1544717305-2782549b5136?w=600&auto=format&fit=crop&q=80",
  bio: "Mục tiêu: Đạt JLPT N2 vào tháng 12. Mỗi ngày một chút nỗ lực, đường xa đến đâu cũng sẽ tới. 🌸",
  jlptTarget: "N2",
  currentLevel: "N2",
  streakDays: 14,
  rankBadge: "Hạng Vàng",
  totalImmersionHours: 348,
  totalVocabLearned: 3420,
  totalShadowingCount: 48,
  email: "minhhanh.nihon@rakushu.app",
  joinedDate: "Tháng 03, 2026",
  interests: ["anime", "vlog", "culture", "news", "music"],
  subscriptionPlan: "Immersion Pro",
};

export const AVATAR_OPTIONS: string[] = [
  "https://images.unsplash.com/photo-1544717305-2782549b5136?w=600&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=600&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=600&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=600&auto=format&fit=crop&q=80",
];

export const MOCK_DAILY_SESSION: DailySessionData = {
  date: "Hôm nay, 09/10/2026",
  totalMinutes: 60,
  targetMinutes: 60,
  completedSessions: 3,
  wordsLearned: 18,
  activities: [
    {
      id: "video",
      name: "Video Immersion",
      category: "video",
      minutes: 10,
      percentage: 16.7,
      color: "#2E90D9", // Sky Blue
      details: "Xem 2 video đời sống bản ngữ có furigana (10 phút)",
    },
    {
      id: "srs",
      name: "Ôn tập SRS Từ vựng",
      category: "srs",
      minutes: 25,
      percentage: 41.6,
      color: "#5B8267", // Matcha Green
      details: "Ôn 18 từ vựng N2 và ngữ cảnh hội thoại",
    },
    {
      id: "shadowing",
      name: "Luyện nghe & Shadowing",
      category: "shadowing",
      minutes: 25,
      percentage: 41.7,
      color: "#E8A33D", // Honey Amber
      details: "Luyện nhại giọng theo phát âm người bản xứ",
    },
  ],
};

export const MOCK_GENRE_WATCH_STATS: GenreWatchStat[] = [
  {
    id: "anime",
    name: "Anime & Hoạt hình",
    japaneseName: "アニメ・声優",
    videoCount: 42,
    timeMinutes: 2832,
    timeFormatted: "47 giờ 12 phút",
    percentage: 38.1,
    averageDuration: "23 phút/tập",
    completionRate: 92,
    accentColor: "matcha",
    topics: ["#Shounen", "#SliceOfLife", "#Seiyuu", "#HoiThoaiN3"],
    lastWatchedText: "Hôm nay, 09:15",
  },
  {
    id: "vlog",
    name: "Đời sống & Vlogs",
    japaneseName: "日常・Tokyo Life",
    videoCount: 31,
    timeMinutes: 1935,
    timeFormatted: "32 giờ 15 phút",
    percentage: 26.0,
    averageDuration: "14 phút/video",
    completionRate: 88,
    accentColor: "sky",
    topics: ["#TokyoVlog", "#CafeTour", "#AmThuc", "#GiaoTiep"],
    lastWatchedText: "Hôm nay, 08:30",
  },
  {
    id: "culture",
    name: "Văn hóa & Trà đạo",
    japaneseName: "日本文化・茶道",
    videoCount: 16,
    timeMinutes: 1340,
    timeFormatted: "22 giờ 20 phút",
    percentage: 18.0,
    averageDuration: "22 phút/video",
    completionRate: 95,
    accentColor: "amber",
    topics: ["#TraDao", "#WabiSabi", "#Kyoto", "#LichSuNhat"],
    lastWatchedText: "Hôm qua",
  },
  {
    id: "news",
    name: "Tin tức & Thời sự",
    japaneseName: "ニュース・NHK & News",
    videoCount: 19,
    timeMinutes: 890,
    timeFormatted: "14 giờ 50 phút",
    percentage: 12.0,
    averageDuration: "8 phút/bản tin",
    completionRate: 84,
    accentColor: "gray",
    topics: ["#NHKNews", "#KinhTe", "#CongNghe", "#JLPT_N2"],
    lastWatchedText: "3 ngày trước",
  },
  {
    id: "music",
    name: "Âm nhạc & J-Pop",
    japaneseName: "J-POP・音楽・歌詞",
    videoCount: 8,
    timeMinutes: 443,
    timeFormatted: "7 giờ 23 phút",
    percentage: 5.9,
    averageDuration: "5 phút/bài",
    completionRate: 100,
    accentColor: "red",
    topics: ["#JPop", "#CityPop", "#LyricAnalysis", "#AnimeSong"],
    lastWatchedText: "5 ngày trước",
  },
];

export const DEFAULT_TIME_FILTER: TimeFilterOption = {
  scope: "month",
  month: 10,
  year: 2026,
  label: "Tháng 10, 2026",
};

export interface FilteredStatsResult {
  stats: GenreWatchStat[];
  totalHours: number;
  totalVideos: number;
  periodLabel: string;
  isCurrentMonth: boolean;
  activeSessionMinutes: number;
}

export function getFilteredGenreStats(filter: TimeFilterOption): FilteredStatsResult {
  const activeSessionMinutes = 45; // Live active session today

  if (filter.scope === "all") {
    const totalVideos = MOCK_GENRE_WATCH_STATS.reduce((acc, curr) => acc + curr.videoCount, 0);
    return {
      stats: MOCK_GENRE_WATCH_STATS,
      totalHours: 124,
      totalVideos,
      periodLabel: "Tất cả thời gian",
      isCurrentMonth: false,
      activeSessionMinutes,
    };
  }

  if (filter.scope === "year") {
    const year = filter.year || 2026;
    if (year === 2026) {
      const totalVideos = MOCK_GENRE_WATCH_STATS.reduce((acc, curr) => acc + curr.videoCount, 0);
      return {
        stats: MOCK_GENRE_WATCH_STATS,
        totalHours: 124,
        totalVideos,
        periodLabel: "Năm 2026",
        isCurrentMonth: false,
        activeSessionMinutes,
      };
    } else {
      // Past year e.g. 2025
      const pastStats: GenreWatchStat[] = [
        {
          id: "anime",
          name: "Anime & Hoạt hình",
          japaneseName: "アニメ・声優",
          videoCount: 18,
          timeMinutes: 1140,
          timeFormatted: "19 giờ 00 phút",
          percentage: 39.5,
          averageDuration: "24 phút/tập",
          completionRate: 90,
          accentColor: "matcha",
          topics: ["#Anime", "#HoiThoai"],
          lastWatchedText: "Tháng 12/2025",
        },
        {
          id: "vlog",
          name: "Đời sống & Vlogs",
          japaneseName: "日常・Tokyo Life",
          videoCount: 12,
          timeMinutes: 760,
          timeFormatted: "12 giờ 40 phút",
          percentage: 26.4,
          averageDuration: "14 phút/video",
          completionRate: 85,
          accentColor: "sky",
          topics: ["#Tokyo", "#Life"],
          lastWatchedText: "Tháng 11/2025",
        },
        {
          id: "culture",
          name: "Văn hóa & Trà đạo",
          japaneseName: "日本文化・茶道",
          videoCount: 7,
          timeMinutes: 520,
          timeFormatted: "8 giờ 40 phút",
          percentage: 18.0,
          averageDuration: "20 phút/video",
          completionRate: 92,
          accentColor: "amber",
          topics: ["#VanHoa"],
          lastWatchedText: "Tháng 10/2025",
        },
        {
          id: "news",
          name: "Tin tức & Thời sự",
          japaneseName: "ニュース・NHK & News",
          videoCount: 5,
          timeMinutes: 320,
          timeFormatted: "5 giờ 20 phút",
          percentage: 11.1,
          averageDuration: "8 phút/bản tin",
          completionRate: 80,
          accentColor: "gray",
          topics: ["#TinTuc"],
          lastWatchedText: "Tháng 09/2025",
        },
        {
          id: "music",
          name: "Âm nhạc & J-Pop",
          japaneseName: "J-POP・音楽・歌詞",
          videoCount: 3,
          timeMinutes: 144,
          timeFormatted: "2 giờ 24 phút",
          percentage: 5.0,
          averageDuration: "5 phút/bài",
          completionRate: 100,
          accentColor: "red",
          topics: ["#JPop"],
          lastWatchedText: "Tháng 08/2025",
        },
      ];
      return {
        stats: pastStats,
        totalHours: 48,
        totalVideos: 45,
        periodLabel: `Năm ${year}`,
        isCurrentMonth: false,
        activeSessionMinutes,
      };
    }
  }

  // Month filter (Default is Month 10, 2026)
  const month = filter.month || 10;
  const year = filter.year || 2026;
  const isCurrentMonth = month === 10 && year === 2026;

  if (isCurrentMonth) {
    const monthStats: GenreWatchStat[] = [
      {
        id: "anime",
        name: "Anime & Hoạt hình",
        japaneseName: "アニメ・声優",
        videoCount: 10,
        timeMinutes: 670,
        timeFormatted: "11 giờ 10 phút",
        percentage: 39.2,
        averageDuration: "23 phút/tập",
        completionRate: 94,
        accentColor: "matcha",
        topics: ["#Anime", "#Seiyuu"],
        lastWatchedText: "Hôm nay, 09:15",
      },
      {
        id: "vlog",
        name: "Đời sống & Vlogs",
        japaneseName: "日常・Tokyo Life",
        videoCount: 7,
        timeMinutes: 450,
        timeFormatted: "7 giờ 30 phút",
        percentage: 26.3,
        averageDuration: "14 phút/video",
        completionRate: 89,
        accentColor: "sky",
        topics: ["#TokyoVlog", "#Cafe"],
        lastWatchedText: "Hôm nay, 08:30",
      },
      {
        id: "culture",
        name: "Văn hóa & Trà đạo",
        japaneseName: "日本文化・茶道",
        videoCount: 4,
        timeMinutes: 310,
        timeFormatted: "5 giờ 10 phút",
        percentage: 18.1,
        averageDuration: "22 phút/video",
        completionRate: 96,
        accentColor: "amber",
        topics: ["#TraDao", "#Kyoto"],
        lastWatchedText: "Hôm qua",
      },
      {
        id: "news",
        name: "Tin tức & Thời sự",
        japaneseName: "ニュース・NHK & News",
        videoCount: 3,
        timeMinutes: 190,
        timeFormatted: "3 giờ 10 phút",
        percentage: 11.1,
        averageDuration: "8 phút/bản tin",
        completionRate: 85,
        accentColor: "gray",
        topics: ["#NHK", "#N2"],
        lastWatchedText: "3 ngày trước",
      },
      {
        id: "music",
        name: "Âm nhạc & J-Pop",
        japaneseName: "J-POP・音楽・歌詞",
        videoCount: 2,
        timeMinutes: 90,
        timeFormatted: "1 giờ 30 phút",
        percentage: 5.3,
        averageDuration: "5 phút/bài",
        completionRate: 100,
        accentColor: "red",
        topics: ["#JPop", "#CityPop"],
        lastWatchedText: "5 ngày trước",
      },
    ];

    return {
      stats: monthStats,
      totalHours: 28.5,
      totalVideos: 26,
      periodLabel: "Tháng 10, 2026 (Tháng này)",
      isCurrentMonth: true,
      activeSessionMinutes,
    };
  } else if (month === 9) {
    const monthStats: GenreWatchStat[] = [
      {
        id: "anime",
        name: "Anime & Hoạt hình",
        japaneseName: "アニメ・声優",
        videoCount: 12,
        timeMinutes: 810,
        timeFormatted: "13 giờ 30 phút",
        percentage: 39.7,
        averageDuration: "23 phút/tập",
        completionRate: 92,
        accentColor: "matcha",
        topics: ["#Anime"],
        lastWatchedText: "30/09/2026",
      },
      {
        id: "vlog",
        name: "Đời sống & Vlogs",
        japaneseName: "日常・Tokyo Life",
        videoCount: 8,
        timeMinutes: 530,
        timeFormatted: "8 giờ 50 phút",
        percentage: 26.0,
        averageDuration: "14 phút/video",
        completionRate: 88,
        accentColor: "sky",
        topics: ["#Vlogs"],
        lastWatchedText: "29/09/2026",
      },
      {
        id: "culture",
        name: "Văn hóa & Trà đạo",
        japaneseName: "日本文化・茶道",
        videoCount: 4,
        timeMinutes: 350,
        timeFormatted: "5 giờ 50 phút",
        percentage: 17.2,
        averageDuration: "21 phút/video",
        completionRate: 94,
        accentColor: "amber",
        topics: ["#VanHoa"],
        lastWatchedText: "27/09/2026",
      },
      {
        id: "news",
        name: "Tin tức & Thời sự",
        japaneseName: "ニュース・NHK & News",
        videoCount: 5,
        timeMinutes: 240,
        timeFormatted: "4 giờ 00 phút",
        percentage: 11.8,
        averageDuration: "8 phút/bản tin",
        completionRate: 84,
        accentColor: "gray",
        topics: ["#News"],
        lastWatchedText: "26/09/2026",
      },
      {
        id: "music",
        name: "Âm nhạc & J-Pop",
        japaneseName: "J-POP・音楽・歌詞",
        videoCount: 2,
        timeMinutes: 110,
        timeFormatted: "1 giờ 50 phút",
        percentage: 5.3,
        averageDuration: "5 phút/bài",
        completionRate: 100,
        accentColor: "red",
        topics: ["#JPop"],
        lastWatchedText: "25/09/2026",
      },
    ];

    return {
      stats: monthStats,
      totalHours: 34.0,
      totalVideos: 31,
      periodLabel: "Tháng 09, 2026",
      isCurrentMonth: false,
      activeSessionMinutes,
    };
  } else {
    // Other past months (e.g. Month 3 - Month 8)
    const factor = 0.6 + (month % 5) * 0.1;
    const vCount = Math.round(24 * factor);
    const hours = Math.round(26 * factor * 10) / 10;

    const scaledStats: GenreWatchStat[] = MOCK_GENRE_WATCH_STATS.map((item) => {
      const scaledMinutes = Math.round(item.timeMinutes * (hours / 124));
      const h = Math.floor(scaledMinutes / 60);
      const m = scaledMinutes % 60;
      return {
        ...item,
        videoCount: Math.max(1, Math.round(item.videoCount * (vCount / 116))),
        timeMinutes: scaledMinutes,
        timeFormatted: `${h} giờ ${m} phút`,
        lastWatchedText: `Cuối tháng ${month < 10 ? `0${month}` : month}/${year}`,
      };
    });

    return {
      stats: scaledStats,
      totalHours: hours,
      totalVideos: vCount,
      periodLabel: `Tháng ${month < 10 ? `0${month}` : month}, ${year}`,
      isCurrentMonth: false,
      activeSessionMinutes,
    };
  }
}

export const MOCK_VIDEO_GENRES: VideoGenreInterest[] = [
  {
    id: "anime",
    name: "Anime & Hoạt hình",
    japaneseName: "アニメ・声優",
    description:
      "Đối thoại biểu cảm, khẩu ngữ sống động của thanh thiếu niên, nhiều thể loại từ đời thường đến viễn tưởng.",
    isSelected: true,
    watchPercentage: 38,
    videoCount: 42,
    tags: ["#Shounen", "#SliceOfLife", "#Seiyuu", "#HoiThoaiTuNhien"],
    thumbnail:
      "https://images.unsplash.com/photo-1578632767115-351597cf2477?w=600&auto=format&fit=crop&q=80",
    accentColor: "matcha",
  },
  {
    id: "vlog",
    name: "Đời sống & Vlogs",
    japaneseName: "日常・Tokyo Life",
    description:
      "Từ vựng sinh hoạt hàng ngày, trải nghiệm ẩm thực, quán cafe, đi lại và văn hóa ứng xử thực tế tại Nhật.",
    isSelected: true,
    watchPercentage: 26,
    videoCount: 31,
    tags: ["#TokyoVlog", "#CafeTour", "#AmThuc", "#GiaoTiepHangNgay"],
    thumbnail:
      "https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=600&auto=format&fit=crop&q=80",
    accentColor: "sky",
  },
  {
    id: "culture",
    name: "Văn hóa & Trà đạo",
    japaneseName: "日本文化・茶道",
    description:
      "Ngữ điệu tao nhã, từ ngữ lịch sự truyền thống, nghệ thuật Wabi-sabi và tinh thần nghệ nhân Shokunin.",
    isSelected: true,
    watchPercentage: 18,
    videoCount: 16,
    tags: ["#TraDao", "#WabiSabi", "#LichSuNhat", "#Kimono"],
    thumbnail:
      "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=600&auto=format&fit=crop&q=80",
    accentColor: "amber",
  },
  {
    id: "news",
    name: "Tin tức & Thời sự",
    japaneseName: "ニュース・NHK & News",
    description:
      "Ngữ pháp N2/N1 chuẩn mực, phát âm rõ ràng của phát thanh viên, từ vựng kinh tế và thời sự xã hội.",
    isSelected: true,
    watchPercentage: 12,
    videoCount: 19,
    tags: ["#NHKNews", "#KinhTe", "#CongNghe", "#JLPT_N2"],
    thumbnail:
      "https://images.unsplash.com/photo-1585829365295-ab7cd400c167?w=600&auto=format&fit=crop&q=80",
    accentColor: "sky",
  },
  {
    id: "music",
    name: "Âm nhạc & J-Pop",
    japaneseName: "J-POP・音楽・歌詞",
    description:
      "Cảm thụ giai điệu, ẩn dụ ngôn từ thơ mộng và phân tích ý nghĩa ca từ các bài hát được yêu thích.",
    isSelected: true,
    watchPercentage: 6,
    videoCount: 8,
    tags: ["#JPop", "#CityPop", "#LyricAnalysis", "#NhacPhim"],
    thumbnail:
      "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600&auto=format&fit=crop&q=80",
    accentColor: "matcha",
  },
  {
    id: "drama",
    name: "J-Drama & Phim truyền hình",
    japaneseName: "日本のドラマ・映画",
    description:
      "Ngữ cảnh công sở, tình cảm gia đình, đối đáp nhanh nhẹn và tâm lý sâu sắc của xã hội hiện đại.",
    isSelected: false,
    tags: ["#PhimCongSo", "#TrinhTham", "#TinhCam", "#DoiThoaiThucTe"],
    thumbnail:
      "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=600&auto=format&fit=crop&q=80",
    accentColor: "amber",
  },
  {
    id: "podcast",
    name: "Podcast & Trò chuyện bản xứ",
    japaneseName: "対談・ポッドキャスト",
    description:
      "Luyện nghe thụ động và bắt nhịp với cách ngắt câu, biểu cảm tự nhiên 100% không kịch bản có sẵn.",
    isSelected: false,
    tags: ["#PodcastNhat", "#HoiThoai1vs1", "#LuyenNgheTuNhien"],
    thumbnail:
      "https://images.unsplash.com/photo-1590602847861-f357a9332bbc?w=600&auto=format&fit=crop&q=80",
    accentColor: "matcha",
  },
  {
    id: "business",
    name: "Tiếng Nhật thương mại & Keigo",
    japaneseName: "ビジネス日本語・敬語",
    description:
      "Kính ngữ Sonkeigo, Khiêm nhường ngữ Kenjougo, văn hóa viết email và phong thái phỏng vấn doanh nghiệp.",
    isSelected: false,
    tags: ["#Keigo", "#BusinessMail", "#PhongVanXinViec", "#CongSoNhat"],
    thumbnail:
      "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=600&auto=format&fit=crop&q=80",
    accentColor: "sky",
  },
];

export const MOCK_RECENT_VIDEOS: RecentlyWatchedVideo[] = [
  {
    id: "recent-1",
    title:
      "Cuộc sống thường ngày ở Tokyo: Mùa thu lá đỏ tại công viên Yoyogi",
    thumbnail:
      "https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=800&auto=format&fit=crop&q=80",
    duration: "14:20",
    tags: [
      { label: "Vlog", variant: "vlog" },
      { label: "N4-N5", variant: "default" },
    ],
    progressPercent: 65,
    lastWatched: "Hôm nay, 09:15",
    videoHref: "/watch/demo",
  },
  {
    id: "recent-2",
    title: "Nghệ thuật Trà Đạo: Lịch sử và triết lý (Phần 1)",
    thumbnail:
      "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=800&auto=format&fit=crop&q=80",
    duration: "22:15",
    tags: [{ label: "Văn hóa", variant: "culture" }],
    isCompleted: true,
    lastWatched: "Hôm qua",
    videoHref: "/watch/demo",
  },
  {
    id: "recent-3",
    title: "Bản tin N2: Tổng hợp tin tức công nghệ tuần qua",
    thumbnail:
      "https://images.unsplash.com/photo-1585829365295-ab7cd400c167?w=800&auto=format&fit=crop&q=80",
    duration: "05:45",
    tags: [
      { label: "Tin tức", variant: "news" },
      { label: "N2", variant: "default" },
    ],
    progressPercent: 0,
    lastWatched: "3 ngày trước",
    videoHref: "/watch/demo",
  },
  {
    id: "recent-4",
    title: "Jujutsu Kaisen · Tập 2: Trận chiến tại Shibuya & Hội thoại N3",
    thumbnail:
      "https://images.unsplash.com/photo-1578632767115-351597cf2477?w=800&auto=format&fit=crop&q=80",
    duration: "23:40",
    tags: [
      { label: "Anime", variant: "anime" },
      { label: "N3", variant: "default" },
    ],
    progressPercent: 80,
    lastWatched: "5 ngày trước",
    videoHref: "/watch/demo",
  },
];

export const MOCK_SAVED_VIDEOS: SavedVideo[] = [
  {
    id: "saved-1",
    title: "Jujutsu Kaisen · Shibuya Incident: Phân tích khẩu ngữ chiến đấu & đời thường",
    japaneseTitle: "呪術廻戦 · 渋谷事変のセリフ解説",
    thumbnail:
      "https://images.unsplash.com/photo-1578632767115-351597cf2477?w=800&auto=format&fit=crop&q=80",
    duration: "18:24",
    channelName: "MAPPA Anime Channel",
    jlptLevel: "N3",
    genre: "anime",
    savedDate: "Hôm nay, 09:15",
    seriesId: "series-1",
    videoHref: "/watch/demo",
  },
  {
    id: "saved-2",
    title: "Frieren: Pháp Sư Tiễn Táng · Từ ngữ tao nhã & triết lý thời gian",
    japaneseTitle: "葬送のフリーレン · 時間の哲学と美しい日本語",
    thumbnail:
      "https://images.unsplash.com/photo-1534447677768-be436bb09401?w=800&auto=format&fit=crop&q=80",
    duration: "23:40",
    channelName: "TOHO Animation",
    jlptLevel: "N2",
    genre: "anime",
    savedDate: "Hôm qua",
    seriesId: "series-1",
    videoHref: "/watch/demo",
  },
  {
    id: "saved-3",
    title: "Spy x Family: Giao tiếp gia đình vui nhộn & tiếng lóng đáng yêu",
    japaneseTitle: "SPY×FAMILY · アーニャの可愛い日常会話",
    thumbnail:
      "https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?w=800&auto=format&fit=crop&q=80",
    duration: "14:15",
    channelName: "Crunchyroll JP",
    jlptLevel: "N4",
    genre: "anime",
    savedDate: "2 ngày trước",
    seriesId: "series-1",
    videoHref: "/watch/demo",
  },
  {
    id: "saved-4",
    title: "Một ngày mưa tại Nakameguro: Đi dạo cafe & gọi đồ uống bằng tiếng Nhật",
    japaneseTitle: "中目黒の雨の日Vlog · カフェ巡りと日常会話",
    thumbnail:
      "https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=800&auto=format&fit=crop&q=80",
    duration: "15:30",
    channelName: "Tokyo Cafe Walk",
    jlptLevel: "N4",
    genre: "vlog",
    savedDate: "3 ngày trước",
    seriesId: "series-2",
    videoHref: "/watch/demo",
  },
  {
    id: "saved-5",
    title: "Dạo quanh khu phố cổ Shimokitazawa: Săn đồ vintage & cách hỏi giá tự nhiên",
    japaneseTitle: "下北沢古着屋巡り · 値段を聞くナチュラルな表現",
    thumbnail:
      "https://images.unsplash.com/photo-1542051841857-5f90071e7989?w=800&auto=format&fit=crop&q=80",
    duration: "12:45",
    channelName: "Yuka's Daily Life",
    jlptLevel: "N4",
    genre: "vlog",
    savedDate: "4 ngày trước",
    seriesId: "series-2",
    videoHref: "/watch/demo",
  },
  {
    id: "saved-6",
    title: "Khám phá siêu thị Nhật Bản lúc 20h: Săn giảm giá Bento & từ vựng các món ăn",
    japaneseTitle: "夜8時の日本のスーパーマーケット · 半額シールと食材単語",
    thumbnail:
      "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800&auto=format&fit=crop&q=80",
    duration: "10:20",
    channelName: "Ken in Tokyo",
    jlptLevel: "N5",
    genre: "vlog",
    savedDate: "5 ngày trước",
    seriesId: "series-2",
    videoHref: "/watch/demo",
  },
  {
    id: "saved-7",
    title: "Nghệ thuật Trà Đạo Urasenke: Tinh thần Wabi-Sabi & các quy tắc lễ nghi",
    japaneseTitle: "裏千家の茶道美術 · わびさびの精神とおもてなし",
    thumbnail:
      "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=800&auto=format&fit=crop&q=80",
    duration: "22:15",
    channelName: "Kyoto Cultural Heritage",
    jlptLevel: "N2",
    genre: "culture",
    savedDate: "6 ngày trước",
    seriesId: undefined, // Chưa ghép vào series nào
    videoHref: "/watch/demo",
  },
  {
    id: "saved-8",
    title: "Bản tin NHK News 7: Xu hướng kinh tế & thị trường lao động Nhật Bản 2026",
    japaneseTitle: "NHKニュース7 · 2026年日本経済と雇用動向の最新分析",
    thumbnail:
      "https://images.unsplash.com/photo-1585829365295-ab7cd400c167?w=800&auto=format&fit=crop&q=80",
    duration: "09:30",
    channelName: "NHK World-Japan",
    jlptLevel: "N2",
    genre: "news",
    savedDate: "1 tuần trước",
    seriesId: undefined, // Chưa ghép vào series nào
    videoHref: "/watch/demo",
  },
  {
    id: "saved-9",
    title: "YOASOBI - 'Idol': Phân tích ngữ nghĩa ca từ & biện pháp tu từ ẩn dụ",
    japaneseTitle: "YOASOBI『アイドル』の歌詞解釈と高度な比喩表現",
    thumbnail:
      "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=800&auto=format&fit=crop&q=80",
    duration: "08:40",
    channelName: "J-Lyric Studio",
    jlptLevel: "N3",
    genre: "music",
    savedDate: "1 tuần trước",
    seriesId: "series-2",
    videoHref: "/watch/demo",
  },
  {
    id: "saved-10",
    title: "Đi tàu điện ngầm Yamanote Line: Biển báo & âm thanh phát thanh ga Tokyo",
    japaneseTitle: "山手線の旅 · 駅アナウンスと乗り換え表現",
    thumbnail:
      "https://images.unsplash.com/photo-1542051841857-5f90071e7989?w=800&auto=format&fit=crop&q=80",
    duration: "11:20",
    channelName: "Japan Transit Walk",
    jlptLevel: "N4",
    genre: "vlog",
    savedDate: "1 tuần trước",
    seriesId: "series-2",
    videoHref: "/watch/demo",
  },
];

export const MOCK_LEARNER_SERIES: LearnerSeries[] = [
  {
    id: "series-1",
    title: "Hội thoại Anime & Tiếng lóng đời thường",
    description:
      "Tuyển tập các đoạn đối thoại biểu cảm tự nhiên từ Jujutsu Kaisen, Frieren, Spy x Family để luyện shadow và bắt chước ngữ điệu nhân vật.",
    coverThumbnail:
      "https://images.unsplash.com/photo-1578632767115-351597cf2477?w=800&auto=format&fit=crop&q=80",
    tags: ["#Anime", "#HoiThoai", "#JLPT_N3"],
    createdAt: "2 tuần trước",
    videoIds: ["saved-1", "saved-2", "saved-3"],
    accentColor: "matcha",
  },
  {
    id: "series-2",
    title: "Vlog đời sống Tokyo & Giao tiếp thực tế",
    description:
      "Tình huống thực tế khi đi quán cà phê, săn đồ vintage, đi siêu thị ban đêm tại Tokyo giúp tự tin giao tiếp khi sang Nhật.",
    coverThumbnail:
      "https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=800&auto=format&fit=crop&q=80",
    tags: ["#TokyoLife", "#CafeVlog", "#N4_N5"],
    createdAt: "3 ngày trước",
    videoIds: ["saved-4", "saved-5", "saved-6", "saved-7", "saved-8", "saved-9", "saved-10"],
    accentColor: "sky",
  },
];

export function getSeriesById(id: string): LearnerSeries | undefined {
  return MOCK_LEARNER_SERIES.find((s) => s.id === id);
}

export function getVideosForSeries(seriesId: string): SavedVideo[] {
  const series = getSeriesById(seriesId);
  if (!series) return [];
  return MOCK_SAVED_VIDEOS.filter((v) => series.videoIds.includes(v.id));
}

export const MOCK_GENRE_WATCHED_VIDEOS: Record<string, GenreWatchedVideo[]> = {
  anime: [
    {
      id: "anime-w1",
      genreId: "anime",
      title: "Jujutsu Kaisen · Shibuya Incident: Phân tích khẩu ngữ chiến đấu & đời thường",
      japaneseTitle: "呪術廻戦 · 渋谷事変のセリフ解説",
      thumbnail:
        "https://images.unsplash.com/photo-1578632767115-351597cf2477?w=800&auto=format&fit=crop&q=80",
      duration: "18:24",
      channelName: "MAPPA Anime Channel",
      jlptLevel: "N3",
      tags: [
        { label: "Anime", variant: "anime" },
        { label: "N3", variant: "default" },
      ],
      progressPercent: 85,
      isCompleted: false,
      lastWatched: "Hôm nay, 09:15",
      videoHref: "/watch/demo",
    },
    {
      id: "anime-w2",
      genreId: "anime",
      title: "Frieren: Pháp Sư Tiễn Táng · Từ ngữ tao nhã & triết lý thời gian",
      japaneseTitle: "葬送のフリーレン · 時間の哲学と美しい日本語",
      thumbnail:
        "https://images.unsplash.com/photo-1534447677768-be436bb09401?w=800&auto=format&fit=crop&q=80",
      duration: "23:40",
      channelName: "TOHO Animation",
      jlptLevel: "N2",
      tags: [
        { label: "Anime", variant: "anime" },
        { label: "N2", variant: "default" },
      ],
      progressPercent: 100,
      isCompleted: true,
      lastWatched: "Hôm qua, 21:30",
      videoHref: "/watch/demo",
    },
    {
      id: "anime-w3",
      genreId: "anime",
      title: "Spy x Family: Giao tiếp gia đình vui nhộn & tiếng lóng đáng yêu của Anya",
      japaneseTitle: "SPY×FAMILY · アーニャの可愛い日常会話",
      thumbnail:
        "https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?w=800&auto=format&fit=crop&q=80",
      duration: "14:15",
      channelName: "Crunchyroll JP",
      jlptLevel: "N4",
      tags: [
        { label: "Anime", variant: "anime" },
        { label: "N4", variant: "default" },
      ],
      progressPercent: 60,
      isCompleted: false,
      lastWatched: "2 ngày trước",
      videoHref: "/watch/demo",
    },
    {
      id: "anime-w4",
      genreId: "anime",
      title: "Chainsaw Man · Hội thoại tốc độ cao & khẩu ngữ giới trẻ hiện đại",
      japaneseTitle: "チェンソーマン · スピード感ある現代の若者言葉",
      thumbnail:
        "https://images.unsplash.com/photo-1563089145-599997674d42?w=800&auto=format&fit=crop&q=80",
      duration: "21:10",
      channelName: "MAPPA Official",
      jlptLevel: "N3",
      tags: [
        { label: "Anime", variant: "anime" },
        { label: "N3", variant: "default" },
      ],
      progressPercent: 100,
      isCompleted: true,
      lastWatched: "4 ngày trước",
      videoHref: "/watch/demo",
    },
  ],
  vlog: [
    {
      id: "vlog-w1",
      genreId: "vlog",
      title: "Một ngày mưa tại Nakameguro: Đi dạo cafe & gọi đồ uống bằng tiếng Nhật",
      japaneseTitle: "中目黒の雨の日Vlog · カフェ巡りと日常会話",
      thumbnail:
        "https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=800&auto=format&fit=crop&q=80",
      duration: "15:30",
      channelName: "Tokyo Cafe Walk",
      jlptLevel: "N4",
      tags: [
        { label: "Vlog", variant: "vlog" },
        { label: "N4", variant: "default" },
      ],
      progressPercent: 70,
      isCompleted: false,
      lastWatched: "Hôm nay, 08:30",
      videoHref: "/watch/demo",
    },
    {
      id: "vlog-w2",
      genreId: "vlog",
      title: "Dạo quanh khu phố cổ Shimokitazawa: Săn đồ vintage & cách hỏi giá tự nhiên",
      japaneseTitle: "下北沢古着屋巡り · 値段を聞くナチュラルな表現",
      thumbnail:
        "https://images.unsplash.com/photo-1542051841857-5f90071e7989?w=800&auto=format&fit=crop&q=80",
      duration: "12:45",
      channelName: "Yuka's Daily Life",
      jlptLevel: "N4",
      tags: [
        { label: "Vlog", variant: "vlog" },
        { label: "N4", variant: "default" },
      ],
      progressPercent: 100,
      isCompleted: true,
      lastWatched: "Hôm qua",
      videoHref: "/watch/demo",
    },
    {
      id: "vlog-w3",
      genreId: "vlog",
      title: "Khám phá siêu thị Nhật Bản lúc 20h: Săn giảm giá Bento & từ vựng các món ăn",
      japaneseTitle: "夜8時の日本のスーパーマーケット · 半額シールと食材単語",
      thumbnail:
        "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800&auto=format&fit=crop&q=80",
      duration: "10:20",
      channelName: "Ken in Tokyo",
      jlptLevel: "N5",
      tags: [
        { label: "Vlog", variant: "vlog" },
        { label: "N5", variant: "default" },
      ],
      progressPercent: 90,
      isCompleted: false,
      lastWatched: "3 ngày trước",
      videoHref: "/watch/demo",
    },
  ],
  culture: [
    {
      id: "culture-w1",
      genreId: "culture",
      title: "Nghệ thuật Trà Đạo Urasenke: Tinh thần Wabi-Sabi & các quy tắc lễ nghi",
      japaneseTitle: "裏千家の茶道美術 · わびさびの精神とおもてなし",
      thumbnail:
        "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=800&auto=format&fit=crop&q=80",
      duration: "22:15",
      channelName: "Kyoto Cultural Heritage",
      jlptLevel: "N2",
      tags: [
        { label: "Văn hóa", variant: "culture" },
        { label: "N2", variant: "default" },
      ],
      progressPercent: 100,
      isCompleted: true,
      lastWatched: "Hôm qua",
      videoHref: "/watch/demo",
    },
    {
      id: "culture-w2",
      genreId: "culture",
      title: "Lịch sử chùa Vàng Kinkaku-ji: Khám phá kiến trúc Muromachi & từ ngữ lịch sử",
      japaneseTitle: "金閣寺の歴史と室町時代の建築美学",
      thumbnail:
        "https://images.unsplash.com/photo-1528164344705-475426879c0d?w=800&auto=format&fit=crop&q=80",
      duration: "16:50",
      channelName: "Japan Travel Guide",
      jlptLevel: "N3",
      tags: [
        { label: "Văn hóa", variant: "culture" },
        { label: "N3", variant: "default" },
      ],
      progressPercent: 45,
      isCompleted: false,
      lastWatched: "3 ngày trước",
      videoHref: "/watch/demo",
    },
    {
      id: "culture-w3",
      genreId: "culture",
      title: "Nghệ nhân rèn kiếm Samurai Katana: Từ vựng thủ công truyền thống Shokunin",
      japaneseTitle: "日本刀の刀匠たち · 職人精神と玉鋼の鍛造",
      thumbnail:
        "https://images.unsplash.com/photo-1528164344705-475426879c0d?w=800&auto=format&fit=crop&q=80",
      duration: "19:10",
      channelName: "Nippon Craft Channel",
      jlptLevel: "N2",
      tags: [
        { label: "Văn hóa", variant: "culture" },
        { label: "N2", variant: "default" },
      ],
      progressPercent: 100,
      isCompleted: true,
      lastWatched: "5 ngày trước",
      videoHref: "/watch/demo",
    },
  ],
  news: [
    {
      id: "news-w1",
      genreId: "news",
      title: "Bản tin NHK News 7: Xu hướng kinh tế & thị trường lao động Nhật Bản 2026",
      japaneseTitle: "NHKニュース7 · 2026年日本経済と雇用動向の最新分析",
      thumbnail:
        "https://images.unsplash.com/photo-1585829365295-ab7cd400c167?w=800&auto=format&fit=crop&q=80",
      duration: "09:30",
      channelName: "NHK World-Japan",
      jlptLevel: "N2",
      tags: [
        { label: "Tin tức", variant: "news" },
        { label: "N2", variant: "default" },
      ],
      progressPercent: 80,
      isCompleted: false,
      lastWatched: "3 ngày trước",
      videoHref: "/watch/demo",
    },
    {
      id: "news-w2",
      genreId: "news",
      title: "Thời sự công nghệ: Trí tuệ nhân tạo AI và sự chuyển đổi số tại các tập đoàn Nhật",
      japaneseTitle: "AI革命と日本企業のデジタルトランスフォーメーション",
      thumbnail:
        "https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=800&auto=format&fit=crop&q=80",
      duration: "11:45",
      channelName: "Nikkei News Cast",
      jlptLevel: "N1",
      tags: [
        { label: "Tin tức", variant: "news" },
        { label: "N1", variant: "default" },
      ],
      progressPercent: 100,
      isCompleted: true,
      lastWatched: "4 ngày trước",
      videoHref: "/watch/demo",
    },
    {
      id: "news-w3",
      genreId: "news",
      title: "Dự báo thời tiết & Mùa hoa anh đào nở sớm: Luyện nghe tin tức khí hậu",
      japaneseTitle: "桜の開花予想と気象情報の聞き取りトレーニング",
      thumbnail:
        "https://images.unsplash.com/photo-1522383225653-ed111181a951?w=800&auto=format&fit=crop&q=80",
      duration: "06:15",
      channelName: "Weathernews JP",
      jlptLevel: "N3",
      tags: [
        { label: "Tin tức", variant: "news" },
        { label: "N3", variant: "default" },
      ],
      progressPercent: 100,
      isCompleted: true,
      lastWatched: "6 ngày trước",
      videoHref: "/watch/demo",
    },
  ],
  music: [
    {
      id: "music-w1",
      genreId: "music",
      title: "YOASOBI - 'Idol': Phân tích ngữ nghĩa ca từ & biện pháp tu từ ẩn dụ",
      japaneseTitle: "YOASOBI『アイドル』の歌詞解釈と高度な比喩表現",
      thumbnail:
        "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=800&auto=format&fit=crop&q=80",
      duration: "08:40",
      channelName: "J-Lyric Studio",
      jlptLevel: "N3",
      tags: [
        { label: "Âm nhạc", variant: "default" },
        { label: "N3", variant: "default" },
      ],
      progressPercent: 100,
      isCompleted: true,
      lastWatched: "5 ngày trước",
      videoHref: "/watch/demo",
    },
    {
      id: "music-w2",
      genreId: "music",
      title: "Kenshi Yonezu - 'Lemon': Ý nghĩa sâu lắng & từ vựng biểu cảm nỗi nhớ",
      japaneseTitle: "米津玄師『Lemon』· 追悼の言葉と切ない日本語表現",
      thumbnail:
        "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=800&auto=format&fit=crop&q=80",
      duration: "07:15",
      channelName: "Music & Japanese",
      jlptLevel: "N2",
      tags: [
        { label: "Âm nhạc", variant: "default" },
        { label: "N2", variant: "default" },
      ],
      progressPercent: 100,
      isCompleted: true,
      lastWatched: "1 tuần trước",
      videoHref: "/watch/demo",
    },
    {
      id: "music-w3",
      genreId: "music",
      title: "King Gnu - 'Specialz': Cách ngắt nhịp và ngữ điệu hiện đại trong bài hát anime",
      japaneseTitle: "King Gnu『SPECIALZ』の現代的なリズムと語感",
      thumbnail:
        "https://images.unsplash.com/photo-1465847899084-d164df4dedc6?w=800&auto=format&fit=crop&q=80",
      duration: "06:50",
      channelName: "Vocal Nihongo",
      jlptLevel: "N3",
      tags: [
        { label: "Âm nhạc", variant: "default" },
        { label: "N3", variant: "default" },
      ],
      progressPercent: 50,
      isCompleted: false,
      lastWatched: "2 tuần trước",
      videoHref: "/watch/demo",
    },
  ],
};

export const CURATED_CATEGORY_DATA: CategoryWithCuratedVideos[] = [
  {
    id: "anime",
    name: "Anime & Hoạt hình",
    japaneseName: "アニメ・声優",
    description:
      "Đối thoại biểu cảm sống động, khẩu ngữ tự nhiên của thanh thiếu niên, nhiều thể loại từ đời thường đến hành động kỳ ảo.",
    learningFocus: "Khẩu ngữ đời thường, ngữ điệu cảm xúc nhân vật, tiếng lóng giới trẻ Nhật",
    tags: ["#Shounen", "#SliceOfLife", "#Seiyuu", "#HoiThoaiTuNhien"],
    accentColor: "matcha",
    curatedVideos: [
      {
        id: "anime-1",
        title: "Jujutsu Kaisen · Shibuya Incident: Phân tích khẩu ngữ chiến đấu & đời thường",
        japaneseTitle: "呪術廻戦 · 渋谷事変のセリフ解説",
        thumbnail:
          "https://images.unsplash.com/photo-1578632767115-351597cf2477?w=800&auto=format&fit=crop&q=80",
        duration: "18:24",
        jlptLevel: "N3",
        channelName: "MAPPA Anime Channel",
        viewsText: "120K lượt xem",
        videoHref: "/watch/demo",
        keyPhrases: ["領域展開", "絶対に諦めない", "気をつけて"],
      },
      {
        id: "anime-2",
        title: "Frieren: Pháp Sư Tiễn Táng · Từ ngữ tao nhã & triết lý thời gian",
        japaneseTitle: "葬送のフリーレン · 時間の哲学と美しい日本語",
        thumbnail:
          "https://images.unsplash.com/photo-1534447677768-be436bb09401?w=800&auto=format&fit=crop&q=80",
        duration: "23:40",
        jlptLevel: "N2",
        channelName: "TOHO Animation",
        viewsText: "98K lượt xem",
        videoHref: "/watch/demo",
        keyPhrases: ["魔法", "旅の終わり", "記憶の中で"],
      },
      {
        id: "anime-3",
        title: "Spy x Family: Giao tiếp gia đình vui nhộn & cách nói đáng yêu của Anya",
        japaneseTitle: "SPY×FAMILY · アーニャの可愛い日常会話",
        thumbnail:
          "https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?w=800&auto=format&fit=crop&q=80",
        duration: "14:15",
        jlptLevel: "N4",
        channelName: "Crunchyroll JP",
        viewsText: "145K lượt xem",
        videoHref: "/watch/demo",
        keyPhrases: ["わくわく", "おでかけ", "だいじょうぶ"],
      },
    ],
  },
  {
    id: "vlog",
    name: "Đời sống & Vlogs",
    japaneseName: "日常・Tokyo Life",
    description:
      "Từ vựng sinh hoạt hàng ngày, trải nghiệm ẩm thực, quán cafe, đi lại và văn hóa ứng xử thực tế tại Tokyo.",
    learningFocus: "Giao tiếp đời thực, cách gọi món tại quán ăn, hỏi đường, mua sắm siêu thị",
    tags: ["#TokyoVlog", "#CafeTour", "#AmThuc", "#GiaoTiepHangNgay"],
    accentColor: "sky",
    curatedVideos: [
      {
        id: "vlog-1",
        title: "Một ngày mưa tại Nakameguro: Đi dạo cafe, mua sách & gọi đồ uống bằng tiếng Nhật",
        japaneseTitle: "中目黒の雨の日Vlog · カフェ巡りと日常会話",
        thumbnail:
          "https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=800&auto=format&fit=crop&q=80",
        duration: "15:30",
        jlptLevel: "N4",
        channelName: "Tokyo Cafe Walk",
        viewsText: "64K lượt xem",
        videoHref: "/watch/demo",
        keyPhrases: ["ホットコーヒーで", "持ち帰りで", "おすすめは何ですか"],
      },
      {
        id: "vlog-2",
        title: "Dạo quanh khu phố cổ Shimokitazawa: Săn đồ vintage & cách hỏi giá tự nhiên",
        japaneseTitle: "下北沢古着屋巡り · 値段を聞くナチュラルな表現",
        thumbnail:
          "https://images.unsplash.com/photo-1542051841857-5f90071e7989?w=800&auto=format&fit=crop&q=80",
        duration: "12:45",
        jlptLevel: "N4",
        channelName: "Yuka's Daily Life",
        viewsText: "82K lượt xem",
        videoHref: "/watch/demo",
        keyPhrases: ["試着してもいいですか", "これいくらですか", "サイズありますか"],
      },
      {
        id: "vlog-3",
        title: "Khám phá siêu thị Nhật Bản lúc 20h: Săn giảm giá Bento & từ vựng các món ăn",
        japaneseTitle: "夜8時の日本のスーパーマーケット · 半額シールと食材単語",
        thumbnail:
          "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800&auto=format&fit=crop&q=80",
        duration: "10:20",
        jlptLevel: "N5",
        channelName: "Ken in Tokyo",
        viewsText: "110K lượt xem",
        videoHref: "/watch/demo",
        keyPhrases: ["半額セール", "お惣菜", "レジ袋はいりません"],
      },
    ],
  },
  {
    id: "culture",
    name: "Văn hóa & Trà đạo",
    japaneseName: "日本文化・茶道",
    description:
      "Ngữ điệu tao nhã, từ ngữ lịch sự truyền thống, nghệ thuật Wabi-sabi và tinh thần nghệ nhân Shokunin.",
    learningFocus: "Lịch sử phong kiến, từ vựng kiến trúc, lễ nghi trà đạo, tư tưởng Wabi-Sabi",
    tags: ["#TraDao", "#WabiSabi", "#LichSuNhat", "#Kimono"],
    accentColor: "amber",
    curatedVideos: [
      {
        id: "culture-1",
        title: "Nghệ thuật Trà Đạo Urasenke: Tinh thần Wabi-Sabi & các quy tắc lễ nghi",
        japaneseTitle: "裏千家の茶道美術 · わびさびの精神とおもてなし",
        thumbnail:
          "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=800&auto=format&fit=crop&q=80",
        duration: "22:15",
        jlptLevel: "N2",
        channelName: "Kyoto Cultural Heritage",
        viewsText: "45K lượt xem",
        videoHref: "/watch/demo",
        keyPhrases: ["お点前", "一期一会", "おもてなしの心"],
      },
      {
        id: "culture-2",
        title: "Lịch sử chùa Vàng Kinkaku-ji: Khám phá kiến trúc Muromachi & từ ngữ lịch sử",
        japaneseTitle: "金閣寺の歴史と室町時代の建築美学",
        thumbnail:
          "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=800&auto=format&fit=crop&q=80",
        duration: "16:50",
        jlptLevel: "N3",
        channelName: "Japan Travel Guide",
        viewsText: "58K lượt xem",
        videoHref: "/watch/demo",
        keyPhrases: ["足利義満", "漆塗り", "庭園の造形"],
      },
      {
        id: "culture-3",
        title: "Nghệ nhân rèn kiếm Samurai Katana: Từ vựng thủ công truyền thống Shokunin",
        japaneseTitle: "日本刀の刀匠たち · 職人精神と玉鋼の鍛造",
        thumbnail:
          "https://images.unsplash.com/photo-1528164344705-475426879c0d?w=800&auto=format&fit=crop&q=80",
        duration: "19:10",
        jlptLevel: "N2",
        channelName: "Nippon Craft Channel",
        viewsText: "72K lượt xem",
        videoHref: "/watch/demo",
        keyPhrases: ["職人気質", "伝統工芸", "魂を込める"],
      },
    ],
  },
  {
    id: "news",
    name: "Tin tức & Thời sự",
    japaneseName: "ニュース・NHK & News",
    description:
      "Ngữ pháp N2/N1 chuẩn mực, phát âm rõ ràng của phát thanh viên, từ vựng kinh tế và thời sự xã hội.",
    learningFocus: "Phát âm chuẩn Tokyo (Hyoujungo), từ vựng kinh tế tài chính, cấu trúc báo chí N2/N1",
    tags: ["#NHKNews", "#KinhTe", "#CongNghe", "#JLPT_N2"],
    accentColor: "sky",
    curatedVideos: [
      {
        id: "news-1",
        title: "Bản tin NHK News 7: Xu hướng kinh tế & thị trường lao động Nhật Bản 2026",
        japaneseTitle: "NHKニュース7 · 2026年日本経済と雇用動向の最新分析",
        thumbnail:
          "https://images.unsplash.com/photo-1585829365295-ab7cd400c167?w=800&auto=format&fit=crop&q=80",
        duration: "09:30",
        jlptLevel: "N2",
        channelName: "NHK World-Japan",
        viewsText: "89K lượt xem",
        videoHref: "/watch/demo",
        keyPhrases: ["物価高", "賃上げ", "日銀の金融政策"],
      },
      {
        id: "news-2",
        title: "Thời sự công nghệ: Trí tuệ nhân tạo AI và sự chuyển đổi số tại các tập đoàn Nhật",
        japaneseTitle: "AI革命と日本企業のデジタルトランスフォーメーション",
        thumbnail:
          "https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=800&auto=format&fit=crop&q=80",
        duration: "11:45",
        jlptLevel: "N1",
        channelName: "Nikkei News Cast",
        viewsText: "67K lượt xem",
        videoHref: "/watch/demo",
        keyPhrases: ["生産性向上", "半導体産業", "イノベーション"],
      },
      {
        id: "news-3",
        title: "Dự báo thời tiết & Mùa hoa anh đào nở sớm: Cách dùng từ miêu tả khí hậu",
        japaneseTitle: "桜の開花予想と気象情報の聞き取りトレーニング",
        thumbnail:
          "https://images.unsplash.com/photo-1522383225653-ed111181a951?w=800&auto=format&fit=crop&q=80",
        duration: "06:15",
        jlptLevel: "N3",
        channelName: "Weathernews JP",
        viewsText: "54K lượt xem",
        videoHref: "/watch/demo",
        keyPhrases: ["満開予想", "前線", "降水確率"],
      },
    ],
  },
  {
    id: "music",
    name: "Âm nhạc & J-Pop",
    japaneseName: "J-POP・音楽・歌詞",
    description:
      "Cảm thụ giai điệu, ẩn dụ ngôn từ thơ mộng và phân tích ý nghĩa ca từ các bài hát được yêu thích.",
    learningFocus: "Thơ ca đương đại, ngữ pháp biểu cảm lãng mạn, cách gieo vần và ẩn dụ Nhật ngữ",
    tags: ["#JPop", "#CityPop", "#LyricAnalysis", "#NhacPhim"],
    accentColor: "matcha",
    curatedVideos: [
      {
        id: "music-1",
        title: "YOASOBI - 'Idol': Phân tích ngữ nghĩa ca từ & biện pháp tu từ ẩn dụ",
        japaneseTitle: "YOASOBI『アイドル』の歌詞解釈と高度な比喩表現",
        thumbnail:
          "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=800&auto=format&fit=crop&q=80",
        duration: "08:40",
        jlptLevel: "N3",
        channelName: "J-Lyric Studio",
        viewsText: "210K lượt xem",
        videoHref: "/watch/demo",
        keyPhrases: ["完璧で究極のアイドル", "嘘はとびきりの愛だ", "秘密主義"],
      },
      {
        id: "music-2",
        title: "Kenshi Yonezu - 'Lemon': Ý nghĩa sâu lắng & từ vựng biểu cảm nỗi nhớ",
        japaneseTitle: "米津玄師『Lemon』· 追悼の言葉と切ない日本語表現",
        thumbnail:
          "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=800&auto=format&fit=crop&q=80",
        duration: "07:15",
        jlptLevel: "N2",
        channelName: "Music & Japanese",
        viewsText: "185K lượt xem",
        videoHref: "/watch/demo",
        keyPhrases: ["胸に残り離れない", "苦いレモンの匂い", "今でもあなたは私の光"],
      },
      {
        id: "music-3",
        title: "King Gnu - 'Specialz': Cách ngắt nhịp và ngữ điệu hiện đại trong bài hát anime",
        japaneseTitle: "King Gnu『SPECIALZ』の現代的なリズムと語感",
        thumbnail:
          "https://images.unsplash.com/photo-1465847899084-d164df4dedc6?w=800&auto=format&fit=crop&q=80",
        duration: "06:50",
        jlptLevel: "N3",
        channelName: "Vocal Nihongo",
        viewsText: "95K lượt xem",
        videoHref: "/watch/demo",
        keyPhrases: ["混沌", "迷い込む", "今際の際まで"],
      },
    ],
  },
  {
    id: "drama",
    name: "J-Drama & Phim truyền hình",
    japaneseName: "日本のドラマ・映画",
    description:
      "Ngữ cảnh công sở, tình cảm gia đình, đối đáp nhanh nhẹn và tâm lý sâu sắc của xã hội hiện đại.",
    learningFocus: "Hội thoại đối đáp tốc độ cao, khẩu ngữ tranh luận, tiếng Nhật tình cảm gia đình",
    tags: ["#PhimCongSo", "#TrinhTham", "#TinhCam", "#DoiThoaiThucTe"],
    accentColor: "amber",
    curatedVideos: [
      {
        id: "drama-1",
        title: "First Love (Hatsukoi): Tình cảm lãng mạn & những câu đối thoại xao xuyến",
        japaneseTitle: "First Love 初恋 · 懐かしさと切なさを紡ぐ対話",
        thumbnail:
          "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=800&auto=format&fit=crop&q=80",
        duration: "17:20",
        jlptLevel: "N3",
        channelName: "Netflix Japan Series",
        viewsText: "134K lượt xem",
        videoHref: "/watch/demo",
        keyPhrases: ["初恋", "運命の糸", "ずっと覚えている"],
      },
      {
        id: "drama-2",
        title: "Hanzawa Naoki: Trận chiến thương trường & khẩu ngữ phản biện sắc bén",
        japaneseTitle: "半沢直樹 · ビジネスの激論と倍返しのセリフ",
        thumbnail:
          "https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=800&auto=format&fit=crop&q=80",
        duration: "24:10",
        jlptLevel: "N1",
        channelName: "TBS Drama Official",
        viewsText: "160K lượt xem",
        videoHref: "/watch/demo",
        keyPhrases: ["倍返しだ", "組織の論理", "土下座"],
      },
      {
        id: "drama-3",
        title: "Midnight Diner (Quán ăn đêm): Câu chuyện ấm lòng tại khu Shinjuku",
        japaneseTitle: "深夜食堂 · 新宿路地裏の温かい人間関係と会話",
        thumbnail:
          "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800&auto=format&fit=crop&q=80",
        duration: "18:35",
        jlptLevel: "N4",
        channelName: "Drama Cafe Nihongo",
        viewsText: "92K lượt xem",
        videoHref: "/watch/demo",
        keyPhrases: ["いらっしゃい", "いつものやつで", "ごちそうさまでした"],
      },
    ],
  },
  {
    id: "podcast",
    name: "Podcast & Trò chuyện bản xứ",
    japaneseName: "対談・ポッドキャスト",
    description:
      "Luyện nghe thụ động và bắt nhịp với cách ngắt câu, biểu cảm tự nhiên 100% không kịch bản có sẵn.",
    learningFocus: "Phản xạ nghe thụ động, từ đệm tự nhiên (Aizuchi), ngữ điệu hội thoại 1-on-1 thực tế",
    tags: ["#PodcastNhat", "#HoiThoai1vs1", "#LuyenNgheTuNhien"],
    accentColor: "matcha",
    curatedVideos: [
      {
        id: "podcast-1",
        title: "Nihongo con Teppei: Bí quyết tự tin nói tiếng Nhật không sợ sai ngữ pháp",
        japaneseTitle: "日本語コン鉄平 · 間違いを恐れず話すマインドセット",
        thumbnail:
          "https://images.unsplash.com/photo-1590602847861-f357a9332bbc?w=800&auto=format&fit=crop&q=80",
        duration: "14:00",
        jlptLevel: "N4",
        channelName: "Teppei Podcast",
        viewsText: "78K lượt xem",
        videoHref: "/watch/demo",
        keyPhrases: ["なるほどですね", "確かにそう思う", "気軽にいこう"],
      },
      {
        id: "podcast-2",
        title: "The Real Japanese Podcast: Văn hóa hẹn hò và kết bạn tại Nhật Bản ngày nay",
        japaneseTitle: "リアル日本語ポッドキャスト · 若者の出会いと友情",
        thumbnail:
          "https://images.unsplash.com/photo-1478737270239-2f02b77fc618?w=800&auto=format&fit=crop&q=80",
        duration: "21:15",
        jlptLevel: "N3",
        channelName: "Haru Real JP",
        viewsText: "62K lượt xem",
        videoHref: "/watch/demo",
        keyPhrases: ["ぶっちゃけ", "マッチングアプリ", "価値観の違い"],
      },
      {
        id: "podcast-3",
        title: "Bilingual News: Thảo luận song ngữ Anh - Nhật về đời sống & công nghệ",
        japaneseTitle: "バイリンガルニュース · 世界の最新トレンド雑談",
        thumbnail:
          "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&auto=format&fit=crop&q=80",
        duration: "28:50",
        jlptLevel: "N2",
        channelName: "Bilingual News Cast",
        viewsText: "85K lượt xem",
        videoHref: "/watch/demo",
        keyPhrases: ["個人的な意見として", "興味深いトピック", "結論から言うと"],
      },
    ],
  },
  {
    id: "business",
    name: "Tiếng Nhật thương mại & Keigo",
    japaneseName: "ビジネス日本語・敬語",
    description:
      "Kính ngữ Sonkeigo, Khiêm nhường ngữ Kenjougo, văn hóa viết email và phong thái phỏng vấn doanh nghiệp.",
    learningFocus: "Sonkeigo (Tôn kính), Kenjougo (Khiêm nhường), văn phong Email Hourensou",
    tags: ["#Keigo", "#BusinessMail", "#PhongVanXinViec", "#CongSoNhat"],
    accentColor: "sky",
    curatedVideos: [
      {
        id: "business-1",
        title: "Bậc thầy Sonkeigo & Kenjougo: 10 mẫu câu vàng khi giao tiếp với đối tác",
        japaneseTitle: "敬語マスター講座 · 取引先との10の重要フレーズ",
        thumbnail:
          "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=800&auto=format&fit=crop&q=80",
        duration: "16:40",
        jlptLevel: "N2",
        channelName: "Business Nihongo Pro",
        viewsText: "95K lượt xem",
        videoHref: "/watch/demo",
        keyPhrases: ["お世話になっております", "ご査収ください", "恐れ入りますが"],
      },
      {
        id: "business-2",
        title: "Quy chuẩn viết Email thương mại Nhật Bản: Lời chào, nội dung & kết thư lịch thiệp",
        japaneseTitle: "ビジネスメールの書き方完全マニュアル",
        thumbnail:
          "https://images.unsplash.com/photo-1497215728101-856f4ea42174?w=800&auto=format&fit=crop&q=80",
        duration: "13:25",
        jlptLevel: "N2",
        channelName: "Career in Japan",
        viewsText: "88K lượt xem",
        videoHref: "/watch/demo",
        keyPhrases: ["何卒よろしくお願い申し上げます", "拝啓・敬具", "取り急ぎご連絡まで"],
      },
      {
        id: "business-3",
        title: "Mô phỏng phỏng vấn xin việc tại Tokyo: Trả lời tự tin & phong thái chuẩn mực",
        japaneseTitle: "日本企業の模擬面接実演 · 志望動機と自己PR",
        thumbnail:
          "https://images.unsplash.com/photo-1521737604893-d14cc237f11d?w=800&auto=format&fit=crop&q=80",
        duration: "20:30",
        jlptLevel: "N2",
        channelName: "Tokyo Career Lab",
        viewsText: "115K lượt xem",
        videoHref: "/watch/demo",
        keyPhrases: ["志望動機", "御社に貢献できる点", "失礼いたします"],
      },
    ],
  },
];

