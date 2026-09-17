import { AdminSubscriptionTier, SubscriptionStats } from "@/types/admin-subscription";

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
      { id: "f1", text: "Xem 3 video bài học tương tác dùng thử", isHighlighted: false },
      { id: "f2", text: "Tra cứu từ điển JMDict ngoại tuyến", isHighlighted: false },
      { id: "f3", text: "Hiển thị Furigana cơ bản", isHighlighted: false },
      { id: "f4", text: "3 lượt hỏi trợ lý AI giải nghĩa mỗi ngày", isHighlighted: false },
      { id: "f5", text: "Bộ nhớ Flashcard tối đa 20 từ", isHighlighted: false },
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
      { id: "f1", text: "Tối đa 20 video bài học mỗi tháng", isHighlighted: false },
      { id: "f2", text: "Tra cứu từ điển JMDict ngoại tuyến (<200ms)", isHighlighted: false },
      { id: "f3", text: "Hiển thị Furigana & ngắt cụm Bunsetsu thời gian thực", isHighlighted: true },
      { id: "f4", text: "Ôn tập Flashcard cơ bản (tối đa 50 thẻ)", isHighlighted: false },
      { id: "f5", text: "Hỗ trợ cộng đồng & giải đáp qua email", isHighlighted: false },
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
      { id: "f1", text: "Xem video tương tác không giới hạn (Anime, Tin tức, Vlog)", isHighlighted: true },
      { id: "f2", text: "Trợ lý AI 24/7 giải thích ngữ cảnh theo từng giây", isHighlighted: true },
      { id: "f3", text: "Bộ lọc từ vựng & ngữ pháp theo cấp độ JLPT (N5 - N1)", isHighlighted: false },
      { id: "f4", text: "Không giới hạn Flashcard SRS + Đồng bộ Anki 1-chạm", isHighlighted: true },
      { id: "f5", text: "Ưu tiên hỗ trợ cộng đồng Discord & phản hồi nhanh", isHighlighted: false },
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
      { id: "f1", text: "Toàn bộ tính năng trong gói Immersion Pro", isHighlighted: true },
      { id: "f2", text: "AI Voice Coach phân tích và sửa ngữ điệu (Pitch Accent)", isHighlighted: true },
      { id: "f3", text: "Thi thử JLPT không giới hạn với chấm điểm tự động", isHighlighted: true },
      { id: "f4", text: "Tài khoản nhóm & bảng điều khiển tiến độ đa người dùng", isHighlighted: false },
      { id: "f5", text: "Tư vấn trực tiếp 1-1 với Sensei người Nhật", isHighlighted: false },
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

