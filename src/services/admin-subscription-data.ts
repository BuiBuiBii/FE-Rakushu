import {
  AdminSubscriptionTier,
  SubscriptionStats,
  PackageDistributionItem,
  TopSpendingUser,
} from "@/types/admin-subscription";

export const INITIAL_SUBSCRIPTION_TIERS: AdminSubscriptionTier[] = [
  {
    id: "free",
    name: "Gói Miễn Phí",
    description: "Trải nghiệm học thụ đắc tiếng Nhật qua video với các tính năng cơ bản.",
    isPopular: false,
    isActive: true,
    currency: "₫",
    billingCycles: [
      {
        cycle: "monthly",
        label: "Hàng tháng",
        periodSuffix: "/ tháng",
        enabled: true,
        price: 0,
      },
      {
        cycle: "yearly",
        label: "Hàng năm",
        periodSuffix: "/ năm",
        enabled: false,
        price: 0,
        discountPercentage: 0,
      },
    ],
    features: [
      { id: "f1", text: "Xem video bài học tương tác dùng thử", isHighlighted: false, limit: "3 video / tháng" },
      { id: "f2", text: "Hỏi trợ lý AI giải nghĩa ngữ cảnh", isHighlighted: false, limit: "3 câu hỏi / ngày" },
      { id: "f3", text: "Bộ nhớ Flashcard SRS lưu trữ", isHighlighted: false, limit: "Tối đa 20 thẻ" },
      { id: "f4", text: "Tra cứu từ điển JMDict ngoại tuyến (<200ms)", isHighlighted: false, limit: "Không giới hạn" },
      { id: "f5", text: "Hiển thị Furigana cơ bản", isHighlighted: false, limit: "Có sẵn" },
    ],
    limits: {
      maxVideosPerMonth: 3,
      aiQuestionsPerDay: 3,
      srsCardsLimit: 20,
    },
    updatedAt: "2024-03-10",
  },
  {
    id: "basic",
    name: "Gói Cơ Bản",
    description: "Hoàn hảo cho người mới bắt đầu với các công cụ tương tác cốt lõi và tra cứu từ điển.",
    badge: "Tiết kiệm",
    isPopular: false,
    isActive: true,
    currency: "₫",
    billingCycles: [
      {
        cycle: "monthly",
        label: "Hàng tháng",
        periodSuffix: "/ tháng",
        enabled: true,
        price: 190000,
      },
      {
        cycle: "yearly",
        label: "Hàng năm",
        periodSuffix: "/ tháng",
        enabled: true,
        price: 142000,
        discountPercentage: 25,
      },
    ],
    features: [
      { id: "f1", text: "Xem video bài học tương tác chất lượng cao", isHighlighted: false, limit: "20 video / tháng" },
      { id: "f2", text: "Hỏi trợ lý AI giải nghĩa ngữ cảnh", isHighlighted: false, limit: "15 câu hỏi / ngày" },
      { id: "f3", text: "Ôn tập Flashcard SRS thông minh (SM-2)", isHighlighted: false, limit: "Tối đa 50 thẻ" },
      { id: "f4", text: "Hiển thị Furigana & ngắt cụm Bunsetsu thời gian thực", isHighlighted: true, limit: "Có sẵn" },
      { id: "f5", text: "Tra cứu từ điển JMDict ngoại tuyến (<200ms)", isHighlighted: false, limit: "Không giới hạn" },
      { id: "f6", text: "Hỗ trợ cộng đồng & giải đáp qua email", isHighlighted: false, limit: "Tiêu chuẩn" },
    ],
    limits: {
      maxVideosPerMonth: 20,
      aiQuestionsPerDay: 15,
      srsCardsLimit: 50,
    },
    updatedAt: "2024-03-12",
  },
  {
    id: "starters",
    name: "Gói Immersion Pro",
    description: "Dành cho người học nghiêm túc muốn nghe hiểu tự nhiên với đầy đủ Trợ lý AI và không giới hạn video.",
    badge: "Phổ biến nhất",
    isPopular: true,
    isActive: true,
    currency: "₫",
    billingCycles: [
      {
        cycle: "monthly",
        label: "Hàng tháng",
        periodSuffix: "/ tháng",
        enabled: true,
        price: 490000,
      },
      {
        cycle: "yearly",
        label: "Hàng năm",
        periodSuffix: "/ tháng",
        enabled: true,
        price: 367000,
        discountPercentage: 25,
      },
    ],
    features: [
      { id: "f1", text: "Xem video tương tác không giới hạn (Anime, Tin tức, Vlog)", isHighlighted: true, limit: "Không giới hạn / tháng" },
      { id: "f2", text: "Trợ lý AI 24/7 giải thích ngữ cảnh theo từng giây", isHighlighted: true, limit: "Không giới hạn / ngày" },
      { id: "f3", text: "Bộ nhớ Flashcard SRS + Đồng bộ Anki 1-chạm", isHighlighted: true, limit: "Không giới hạn" },
      { id: "f4", text: "Bộ lọc từ vựng & ngữ pháp theo cấp độ JLPT (N5 - N1)", isHighlighted: false, limit: "Có sẵn" },
      { id: "f5", text: "Ưu tiên hỗ trợ cộng đồng Discord & phản hồi nhanh", isHighlighted: false, limit: "Ưu tiên 24/7" },
    ],
    limits: {
      maxVideosPerMonth: "unlimited",
      aiQuestionsPerDay: "unlimited",
      srsCardsLimit: "unlimited",
    },
    updatedAt: "2024-03-15",
  },
  {
    id: "enterprise",
    name: "Gói Chuyên Sâu",
    description: "Thiết kế cho mục tiêu luyện thi JLPT nâng cao, luyện phát âm cao độ và phản xạ giao tiếp tự nhiên.",
    badge: "Chuyên sâu",
    isPopular: false,
    isActive: true,
    currency: "₫",
    billingCycles: [
      {
        cycle: "monthly",
        label: "Hàng tháng",
        periodSuffix: "/ tháng",
        enabled: true,
        price: 990000,
      },
      {
        cycle: "yearly",
        label: "Hàng năm",
        periodSuffix: "/ tháng",
        enabled: true,
        price: 742000,
        discountPercentage: 25,
      },
    ],
    features: [
      { id: "f1", text: "Xem video tương tác không giới hạn (Anime, Tin tức, Vlog)", isHighlighted: true, limit: "Không giới hạn / tháng" },
      { id: "f2", text: "Trợ lý AI 24/7 & AI Voice Coach phân tích ngữ điệu", isHighlighted: true, limit: "Không giới hạn / ngày" },
      { id: "f3", text: "Bộ nhớ Flashcard SRS & Đồng bộ hóa không giới hạn", isHighlighted: true, limit: "Không giới hạn" },
      { id: "f4", text: "Thi thử JLPT không giới hạn với chấm điểm tự động", isHighlighted: true, limit: "Không giới hạn" },
      { id: "f5", text: "Tài khoản nhóm & bảng điều khiển tiến độ đa người dùng", isHighlighted: false, limit: "Tối đa 5 tài khoản" },
      { id: "f6", text: "Tư vấn trực tiếp 1-1 với Sensei người Nhật", isHighlighted: false, limit: "2 buổi / tháng" },
    ],
    limits: {
      maxVideosPerMonth: "unlimited",
      aiQuestionsPerDay: "unlimited",
      srsCardsLimit: "unlimited",
    },
    updatedAt: "2024-03-16",
  },
];

export function calculateSubscriptionStats(tiers: AdminSubscriptionTier[]): SubscriptionStats {
  const popular = tiers.find((t) => t.isPopular)?.name || "Chưa chọn";
  const activeCount = tiers.filter((t) => t.isActive).length;
  
  // Count distinct enabled cycles across active tiers
  const enabledCycles = new Set<string>();
  tiers.forEach((t) => {
    t.billingCycles.forEach((c) => {
      if (c.enabled) enabledCycles.add(c.cycle);
    });
  });

  return {
    totalTiers: tiers.length,
    activeTiers: activeCount,
    popularTierName: popular,
    availableCyclesCount: enabledCycles.size,
  };
}

export const MOCK_PACKAGE_DISTRIBUTION: PackageDistributionItem[] = [
  {
    tierId: "starters",
    name: "Gói Immersion Pro",
    count: 654,
    percentage: 52,
    color: "#5B8267", // Matcha Green (Brand core)
  },
  {
    tierId: "basic",
    name: "Gói Cơ Bản",
    count: 352,
    percentage: 28,
    color: "#2E90D9", // Sky Blue
  },
  {
    tierId: "enterprise",
    name: "Gói Chuyên Sâu",
    count: 151,
    percentage: 12,
    color: "#E8A33D", // Honey Amber
  },
  {
    tierId: "free",
    name: "Gói Miễn Phí",
    count: 101,
    percentage: 8,
    color: "#94A3B8", // Slate neutral
  },
];

export const MOCK_TOP_SPENDING_USERS: TopSpendingUser[] = [
  {
    id: "usr_01",
    name: "Phạm Hải Đăng",
    email: "haidang.pham@gmail.com",
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80",
    tierName: "Gói Chuyên Sâu",
    tierBadge: "VIP 2 năm",
    billingDuration: "2 năm",
    totalSpent: 16380000,
    formattedTotalSpent: "16.380.000 ₫",
    ordersCount: 2,
    lastPurchaseDate: "17/09/2026",
  },
  {
    id: "usr_02",
    name: "Trần Thị Minh Trang",
    email: "trang.tran@outlook.com",
    avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&auto=format&fit=crop&q=80",
    tierName: "Gói Immersion Pro",
    tierBadge: "Gia hạn năm",
    billingDuration: "1 năm",
    totalSpent: 4404000,
    formattedTotalSpent: "4.404.000 ₫",
    ordersCount: 1,
    lastPurchaseDate: "18/09/2026",
  },
  {
    id: "usr_03",
    name: "Đặng Quang Huy",
    email: "huy.dang@fpt.edu.vn",
    avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&auto=format&fit=crop&q=80",
    tierName: "Gói Cơ Bản Standard",
    tierBadge: "Hàng năm",
    billingDuration: "12 tháng",
    totalSpent: 1704000,
    formattedTotalSpent: "1.704.000 ₫",
    ordersCount: 1,
    lastPurchaseDate: "16/09/2026",
  },
  {
    id: "usr_04",
    name: "Vũ Phương Anh",
    email: "phuonganh.vu@yahoo.com",
    avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80",
    tierName: "Gói Immersion Pro",
    tierBadge: "Hàng tháng",
    billingDuration: "3 tháng",
    totalSpent: 1470000,
    formattedTotalSpent: "1.470.000 ₫",
    ordersCount: 3,
    lastPurchaseDate: "16/09/2026",
  },
];


