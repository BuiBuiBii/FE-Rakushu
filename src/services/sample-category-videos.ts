import { VideoDetailDto } from "@/types/category-videos";

/**
 * Danh sách video mẫu (Sample Videos) theo từng thể loại chuẩn của hệ thống.
 * Dùng làm dữ liệu hiển thị mẫu khi hệ thống Backend chưa có video tuyển chọn thực tế trong thể loại đó.
 */
export const SAMPLE_CATEGORY_VIDEOS: VideoDetailDto[] = [
  // =========================================================================
  // 1. Learning & Development (Học tập & Phát triển - 50000000-0000-0000-0000-000000000001)
  // =========================================================================
  {
    id: "sample-learning-1",
    title: "Hiragana & Katakana N5: Quy tắc viết & Phát âm chuẩn Tokyo",
    description: "Nắm vững toàn bộ 46 chữ cái Hiragana cùng quy tắc biến âm (Dakuon) và âm ghép (Yoon) trong giao tiếp hàng ngày.",
    duration: "00:14:25",
    contentCategory: {
      id: "50000000-0000-0000-0000-000000000001",
      name: "Learning & Development",
      japaneseName: "学習と開発",
      code: "LEARNING",
      slug: "learning",
    },
    series: {
      id: "series-n5-intro",
      title: "Nhập Môn Tiếng Nhật N5 Toàn Diện",
    },
    status: "Ready",
    mediaAssets: [
      {
        id: "media-learning-1",
        storageKey: "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?q=80&w=700&auto=format&fit=crop",
        contentType: "image/jpeg",
        mediaType: "thumbnail",
      },
    ],
  },
  {
    id: "sample-learning-2",
    title: "Ngữ pháp N4 Cốt Lõi: Phân biệt thể bị động (受身) và thể sai khiến (使役)",
    description: "Bí quyết chia động từ và áp dụng ngữ cảnh thực tế thể bị động và sai khiến không bị nhầm lẫn trong kỳ thi JLPT.",
    duration: "00:18:40",
    contentCategory: {
      id: "50000000-0000-0000-0000-000000000001",
      name: "Learning & Development",
      japaneseName: "学習と開発",
      code: "LEARNING",
      slug: "learning",
    },
    series: {
      id: "series-n4-grammar",
      title: "Ngữ Pháp N4 Ứng Dụng",
    },
    status: "Ready",
    mediaAssets: [
      {
        id: "media-learning-2",
        storageKey: "https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?q=80&w=700&auto=format&fit=crop",
        contentType: "image/jpeg",
        mediaType: "thumbnail",
      },
    ],
  },
  {
    id: "sample-learning-3",
    title: "Chiến thuật luyện đọc hiểu N3: Phân tích đoạn văn ngắn & vừa (Dokkai)",
    description: "Kỹ năng nắm bắt từ khóa và ý đồ tác giả trong phần Dokkai của bài thi năng lực tiếng Nhật JLPT N3.",
    duration: "00:22:15",
    contentCategory: {
      id: "50000000-0000-0000-0000-000000000001",
      name: "Learning & Development",
      japaneseName: "学習と開発",
      code: "LEARNING",
      slug: "learning",
    },
    series: {
      id: "series-jlpt-n3",
      title: "Luyện Đề JLPT N3 Đột Phá",
    },
    status: "Ready",
    mediaAssets: [
      {
        id: "media-learning-3",
        storageKey: "https://images.unsplash.com/photo-1577495508048-b635879837f1?q=80&w=700&auto=format&fit=crop",
        contentType: "image/jpeg",
        mediaType: "thumbnail",
      },
    ],
  },
  {
    id: "sample-learning-4",
    title: "100 Chữ Kanji N5 Phổ Biến Nhất trong Biển Báo & Đời Sống Hàng Ngày",
    description: "Học Hán tự qua hình ảnh liên tưởng trực quan giúp nhớ lâu mặt chữ và âm On/Kun thông dụng.",
    duration: "00:11:50",
    contentCategory: {
      id: "50000000-0000-0000-0000-000000000001",
      name: "Learning & Development",
      japaneseName: "学習と開発",
      code: "LEARNING",
      slug: "learning",
    },
    status: "Ready",
    mediaAssets: [
      {
        id: "media-learning-4",
        storageKey: "https://images.unsplash.com/photo-1503676260728-1c00da094a0b?q=80&w=700&auto=format&fit=crop",
        contentType: "image/jpeg",
        mediaType: "thumbnail",
      },
    ],
  },

  // =========================================================================
  // 2. Business & Finance (Kinh doanh & Tài chính - 50000000-0000-0000-0000-000000000003)
  // =========================================================================
  {
    id: "sample-business-1",
    title: "Business Japanese: Kính ngữ Keigo chuẩn mực trong Email công việc",
    description: "Hướng dẫn cấu trúc một email doanh nghiệp chuẩn mực của Nhật từ lời mở đầu, nội dung chính đến lời kết.",
    duration: "00:16:30",
    contentCategory: {
      id: "50000000-0000-0000-0000-000000000003",
      name: "Business & Finance",
      japaneseName: "ビジネスとファイナンス",
      code: "BUSINESS_FINANCE",
      slug: "business-finance",
    },
    series: {
      id: "series-keigo-pro",
      title: "Kính Ngữ Thương Mại Doanh Nghiệp",
    },
    status: "Ready",
    mediaAssets: [
      {
        id: "media-biz-1",
        storageKey: "https://images.unsplash.com/photo-1497366216548-37526070297c?q=80&w=700&auto=format&fit=crop",
        contentType: "image/jpeg",
        mediaType: "thumbnail",
      },
    ],
  },
  {
    id: "sample-business-2",
    title: "Kỹ năng gọi điện thoại công sở: Cách xưng hô & để lại tin nhắn (伝言)",
    description: "Mẫu câu thực tế khi tiếp nhận cuộc gọi từ đối tác khách hàng và chuyển giao thông tin trong văn phòng Nhật.",
    duration: "00:12:45",
    contentCategory: {
      id: "50000000-0000-0000-0000-000000000003",
      name: "Business & Finance",
      japaneseName: "ビジネスとファイナンス",
      code: "BUSINESS_FINANCE",
      slug: "business-finance",
    },
    series: {
      id: "series-keigo-pro",
      title: "Kính Ngữ Thương Mại Doanh Nghiệp",
    },
    status: "Ready",
    mediaAssets: [
      {
        id: "media-biz-2",
        storageKey: "https://images.unsplash.com/photo-1556761175-5973dc0f32e7?q=80&w=700&auto=format&fit=crop",
        contentType: "image/jpeg",
        mediaType: "thumbnail",
      },
    ],
  },
  {
    id: "sample-business-3",
    title: "Giao tiếp trong buổi họp: Trình bày ý kiến & Phản hồi khéo léo",
    description: "Cách phát biểu ý kiến, đồng thuận hoặc từ chối lịch sự bằng tiếng Nhật kinh doanh chuyên nghiệp.",
    duration: "00:15:10",
    contentCategory: {
      id: "50000000-0000-0000-0000-000000000003",
      name: "Business & Finance",
      japaneseName: "ビジネスとファイナンス",
      code: "BUSINESS_FINANCE",
      slug: "business-finance",
    },
    status: "Ready",
    mediaAssets: [
      {
        id: "media-biz-3",
        storageKey: "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?q=80&w=700&auto=format&fit=crop",
        contentType: "image/jpeg",
        mediaType: "thumbnail",
      },
    ],
  },

  // =========================================================================
  // 3. Entertainment & Media (Giải trí & Truyền thông - 50000000-0000-0000-0000-000000000002)
  // =========================================================================
  {
    id: "sample-ent-1",
    title: "Học tiếng Nhật qua Lời thoại Anime kinh điển: Ngôn ngữ đời thường",
    description: "Khám phá cách người Nhật nói chuyện tự nhiên qua các phân cảnh nổi tiếng, từ lóng và cách rút gọn âm.",
    duration: "00:09:40",
    contentCategory: {
      id: "50000000-0000-0000-0000-000000000002",
      name: "Entertainment & Media",
      japaneseName: "エンターテイメントとメディア",
      code: "ENTERTAINMENT",
      slug: "entertainment",
    },
    series: {
      id: "series-anime-nihongo",
      title: "Tiếng Nhật Qua Hoạt Hình & Media",
    },
    status: "Ready",
    mediaAssets: [
      {
        id: "media-ent-1",
        storageKey: "https://images.unsplash.com/photo-1578632767115-351597cf2477?q=80&w=700&auto=format&fit=crop",
        contentType: "image/jpeg",
        mediaType: "thumbnail",
      },
    ],
  },
  {
    id: "sample-ent-2",
    title: "Phân tích lời bài hát J-Pop: Cảm xúc ngôn từ & Ngữ pháp ẩn dụ",
    description: "Hiểu sâu sắc hơn vẻ đẹp của ngôn ngữ Nhật Bản qua từng ca từ giàu chất thơ và tính biểu cảm.",
    duration: "00:13:20",
    contentCategory: {
      id: "50000000-0000-0000-0000-000000000002",
      name: "Entertainment & Media",
      japaneseName: "エンターテイメントとメディア",
      code: "ENTERTAINMENT",
      slug: "entertainment",
    },
    status: "Ready",
    mediaAssets: [
      {
        id: "media-ent-2",
        storageKey: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?q=80&w=700&auto=format&fit=crop",
        contentType: "image/jpeg",
        mediaType: "thumbnail",
      },
    ],
  },
  {
    id: "sample-ent-3",
    title: "Luyện nghe show truyền hình Nhật (バラエティ番組): Tốc độ phản xạ",
    description: "Làm quen với cách nói chuyện nhanh, ngắt câu và tiếng địa phương trong các chương trình giải trí thực tế.",
    duration: "00:17:05",
    contentCategory: {
      id: "50000000-0000-0000-0000-000000000002",
      name: "Entertainment & Media",
      japaneseName: "エンターテイメントとメディア",
      code: "ENTERTAINMENT",
      slug: "entertainment",
    },
    status: "Ready",
    mediaAssets: [
      {
        id: "media-ent-3",
        storageKey: "https://images.unsplash.com/photo-1598899134739-24c46f58b8c0?q=80&w=700&auto=format&fit=crop",
        contentType: "image/jpeg",
        mediaType: "thumbnail",
      },
    ],
  },

  // =========================================================================
  // 4. Culture & Society (Văn hóa & Xã hội - 50000000-0000-0000-0000-000000000005)
  // =========================================================================
  {
    id: "sample-culture-1",
    title: "Văn hóa cúi chào Ojigi & Quy tắc trên dưới (Senpai - Kouhai)",
    description: "Tìm hiểu ý nghĩa các góc cúi chào 15°, 30°, 45° và phong cách ứng xử thứ bậc truyền thống của xã hội Nhật.",
    duration: "00:10:50",
    contentCategory: {
      id: "50000000-0000-0000-0000-000000000005",
      name: "Culture & Society",
      japaneseName: "文化と社会",
      code: "CULTURE_SOCIETY",
      slug: "culture-society",
    },
    series: {
      id: "series-japan-culture",
      title: "Khám Phá Văn Hóa Nhật Bản",
    },
    status: "Ready",
    mediaAssets: [
      {
        id: "media-culture-1",
        storageKey: "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?q=80&w=700&auto=format&fit=crop",
        contentType: "image/jpeg",
        mediaType: "thumbnail",
      },
    ],
  },
  {
    id: "sample-culture-2",
    title: "Phong tục đón Tết Oshougatsu & Ẩm thực Osechi truyền thống",
    description: "Các phong tục đầu năm mới, văn hóa gửi thiệp Nengajo và ý nghĩa các món ăn cầu may mắn của gia đình Nhật.",
    duration: "00:14:15",
    contentCategory: {
      id: "50000000-0000-0000-0000-000000000005",
      name: "Culture & Society",
      japaneseName: "文化と社会",
      code: "CULTURE_SOCIETY",
      slug: "culture-society",
    },
    status: "Ready",
    mediaAssets: [
      {
        id: "media-culture-2",
        storageKey: "https://images.unsplash.com/photo-1528164344705-475426879c0d?q=80&w=700&auto=format&fit=crop",
        contentType: "image/jpeg",
        mediaType: "thumbnail",
      },
    ],
  },

  // =========================================================================
  // 5. Health & Wellness (Sức khỏe & Đời sống - 50000000-0000-0000-0000-000000000004)
  // =========================================================================
  {
    id: "sample-health-1",
    title: "Hội thoại khi đi khám bệnh tại phòng khám Nhật: Miêu tả triệu chứng",
    description: "Từ vựng về các bộ phận cơ thể, tình trạng đau ốm và cách trình bày với bác sĩ người Nhật khi cần chăm sóc y tế.",
    duration: "00:11:30",
    contentCategory: {
      id: "50000000-0000-0000-0000-000000000004",
      name: "Health & Wellness",
      japaneseName: "健康とウェルネス",
      code: "HEALTH_WELLNESS",
      slug: "health-wellness",
    },
    status: "Ready",
    mediaAssets: [
      {
        id: "media-health-1",
        storageKey: "https://images.unsplash.com/photo-1505751172876-fa1923c5c528?q=80&w=700&auto=format&fit=crop",
        contentType: "image/jpeg",
        mediaType: "thumbnail",
      },
    ],
  },
  {
    id: "sample-health-2",
    title: "Lối sống trường thọ Ikigai: Bí quyết sống khỏe của người Okinawa",
    description: "Bài học truyền cảm hứng về triết lý tìm kiếm niềm vui và lẽ sống mỗi ngày của người Nhật Bản.",
    duration: "00:15:45",
    contentCategory: {
      id: "50000000-0000-0000-0000-000000000004",
      name: "Health & Wellness",
      japaneseName: "健康とウェルネス",
      code: "HEALTH_WELLNESS",
      slug: "health-wellness",
    },
    status: "Ready",
    mediaAssets: [
      {
        id: "media-health-2",
        storageKey: "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?q=80&w=700&auto=format&fit=crop",
        contentType: "image/jpeg",
        mediaType: "thumbnail",
      },
    ],
  },

  // =========================================================================
  // 6. Science & Nature (Khoa học & Tự nhiên - 50000000-0000-0000-0000-000000000006)
  // =========================================================================
  {
    id: "sample-science-1",
    title: "Mùa hoa anh đào Sakura & Khoa học đằng sau hiện tượng nở rộ",
    description: "Từ vựng khoa học tự nhiên giải thích chu kỳ sinh trưởng của cây hoa anh đào trên khắp các vùng Nhật Bản.",
    duration: "00:13:00",
    contentCategory: {
      id: "50000000-0000-0000-0000-000000000006",
      name: "Science & Nature",
      japaneseName: "科学と自然",
      code: "SCIENCE_NATURE",
      slug: "science-nature",
    },
    status: "Ready",
    mediaAssets: [
      {
        id: "media-science-1",
        storageKey: "https://images.unsplash.com/photo-1522383225653-ed111181a951?q=80&w=700&auto=format&fit=crop",
        contentType: "image/jpeg",
        mediaType: "thumbnail",
      },
    ],
  },
  {
    id: "sample-science-2",
    title: "Công nghệ Shinkansen: Đỉnh cao kỹ thuật đường sắt cao tốc Nhật Bản",
    description: "Tìm hiểu từ vựng chuyên ngành kỹ thuật và các đột phá công nghệ an toàn của tàu siêu tốc Nhật Bản.",
    duration: "00:16:20",
    contentCategory: {
      id: "50000000-0000-0000-0000-000000000006",
      name: "Science & Nature",
      japaneseName: "科学と自然",
      code: "SCIENCE_NATURE",
      slug: "science-nature",
    },
    status: "Ready",
    mediaAssets: [
      {
        id: "media-science-2",
        storageKey: "https://images.unsplash.com/photo-1503899036084-c55cdd92da26?q=80&w=700&auto=format&fit=crop",
        contentType: "image/jpeg",
        mediaType: "thumbnail",
      },
    ],
  },

  // =========================================================================
  // 7. Travel & Tourism (Du lịch & Khám phá - 50000000-0000-0000-0000-000000000701)
  // =========================================================================
  {
    id: "sample-travel-1",
    title: "Giao tiếp du lịch: Đặt phòng Ryokan & Trải nghiệm tắm suối nước nóng Onsen",
    description: "Từ vựng và quy tắc cần biết khi trải nghiệm nhà nghỉ truyền thống và suối khoáng nóng onsen tại Nhật.",
    duration: "00:12:10",
    contentCategory: {
      id: "50000000-0000-0000-0000-000000000701",
      name: "Travel & Tourism",
      japaneseName: "旅行と観光",
      code: "TRAVEL",
      slug: "travel",
    },
    status: "Ready",
    mediaAssets: [
      {
        id: "media-travel-1",
        storageKey: "https://images.unsplash.com/photo-1503899036084-c55cdd92da26?q=80&w=700&auto=format&fit=crop",
        contentType: "image/jpeg",
        mediaType: "thumbnail",
      },
    ],
  },
  {
    id: "sample-travel-2",
    title: "Cẩm nang đi tàu điện ngầm Tokyo: Mua vé, chuyển tuyến & hỏi đường",
    description: "Mẫu câu hỏi đường thực tế giúp bạn tự tin di chuyển trong hệ thống metro phức tạp nhất thế giới.",
    duration: "00:10:45",
    contentCategory: {
      id: "50000000-0000-0000-0000-000000000701",
      name: "Travel & Tourism",
      japaneseName: "旅行と観光",
      code: "TRAVEL",
      slug: "travel",
    },
    status: "Ready",
    mediaAssets: [
      {
        id: "media-travel-2",
        storageKey: "https://images.unsplash.com/photo-1536098561742-ca998e48cbcc?q=80&w=700&auto=format&fit=crop",
        contentType: "image/jpeg",
        mediaType: "thumbnail",
      },
    ],
  },
];

/**
 * Lấy danh sách video mẫu phù hợp với thể loại đang chọn (theo id, slug hoặc tên)
 */
export function getSampleVideosForCategory(
  categoryIdOrSlug?: string | null,
  searchKey?: string
): VideoDetailDto[] {
  if (!categoryIdOrSlug) {
    return SAMPLE_CATEGORY_VIDEOS;
  }

  const target = categoryIdOrSlug.trim().toLowerCase();

  let matched = SAMPLE_CATEGORY_VIDEOS.filter((v) => {
    const cat = v.contentCategory;
    if (!cat) return false;
    return (
      cat.id.toLowerCase() === target ||
      cat.slug.toLowerCase() === target ||
      cat.name.toLowerCase() === target ||
      cat.code.toLowerCase() === target
    );
  });

  // Nếu không khớp chính xác thể loại, trả về các video mẫu tổng quan
  if (matched.length === 0) {
    matched = SAMPLE_CATEGORY_VIDEOS.slice(0, 4);
  }

  // Nếu có tìm kiếm từ khóa
  if (searchKey && searchKey.trim() !== "") {
    const kw = searchKey.trim().toLowerCase();
    matched = matched.filter(
      (v) =>
        v.title.toLowerCase().includes(kw) ||
        (v.description && v.description.toLowerCase().includes(kw))
    );
  }

  return matched;
}
