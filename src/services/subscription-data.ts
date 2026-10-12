import { ComparisonFeatureRow, PricingPlan } from "@/types/subscription";
import { PlanItem } from "@/types/plan";

export function mapPlanItemToPricingPlan(plan: PlanItem): PricingPlan {
  const features = (plan.entitlements || []).map((ent) => {
    const featName = ent.feature?.name || ent.feature?.code || "Tính năng";
    const limit = ent.limitValue ? `${ent.limitValue} ${ent.limitUnit || ""}`.trim() : "";
    if (limit) {
      const period = ent.limitPeriod && ent.limitPeriod !== "Total" ? `/${ent.limitPeriod}` : "";
      return `${limit} ${featName} ${period}`.trim();
    }
    return `${featName} không giới hạn`;
  });

  const isFree = plan.price === 0;
  const isPro = plan.code.toUpperCase().includes("PRO") || plan.code.toUpperCase() === "STARTERS";

  return {
    id: plan.id,
    name: plan.name + (plan.japaneseName ? ` (${plan.japaneseName})` : ""),
    tagline: plan.description,
    badge: isPro ? "Phổ biến nhất" : isFree ? "Miễn phí" : undefined,
    isPopular: isPro,
    priceMonthly:
      plan.billingCycle === "Monthly" || plan.billingCycle === "Weekly"
        ? plan.price
        : Math.round(plan.price / 12),
    priceYearly:
      plan.billingCycle === "Yearly"
        ? plan.price
        : Math.round(plan.price * 10),
    currency: plan.currency === "VND" ? "₫" : plan.currency,
    periodLabel:
      plan.billingCycle === "Weekly"
        ? "/ tuần"
        : plan.billingCycle === "Yearly"
        ? "/ năm"
        : "/ tháng",
    description: plan.description || "Gói học tiếng Nhật bản ngữ cùng nền tảng Rakushu.",
    features:
      features.length > 0
        ? features
        : [
            "Xem video học tiếng Nhật với phụ đề tương tác",
            "AI Chat giải đáp thắc mắc",
            "Luyện tập bài tập SRS Quiz",
            "Luyện nói và hội thoại cùng Character",
          ],
    ctaLabel: isFree ? "Bắt đầu miễn phí" : "Đăng ký ngay",
    ctaVariant: isPro ? "solid" : "outline",
  };
}

export const PRICING_PLANS: PricingPlan[] = [
  {
    id: "basic",
    name: "Gói Cơ Bản",
    priceMonthly: 190000,
    priceYearly: 142000,
    currency: "₫",
    periodLabel: "/ tháng",
    description:
      "Hoàn hảo cho người mới bắt đầu khám phá thụ đắc tiếng Nhật với các công cụ tương tác cốt lõi và tra cứu từ điển.",
    features: [
      "Tối đa 20 video bài học mỗi tháng",
      "Tra cứu từ điển JMDict ngoại tuyến (<200ms)",
      "Hiển thị Furigana & ngắt cụm Bunsetsu thời gian thực",
      "Ôn tập Flashcard cơ bản (tối đa 50 thẻ)",
      "Hỗ trợ cộng đồng & giải đáp qua email",
    ],
    ctaLabel: "Bắt đầu ngay",
    ctaVariant: "outline",
  },
  {
    id: "starters",
    name: "Gói Immersion Pro",
    badge: "Immersion Pro",
    isPopular: true,
    priceMonthly: 490000,
    priceYearly: 367000,
    currency: "₫",
    periodLabel: "/ tháng",
    description:
      "Dành cho người học nghiêm túc muốn nghe hiểu tự nhiên với đầy đủ Trợ lý AI và không giới hạn video.",
    features: [
      "Xem video tương tác không giới hạn (Anime, Tin tức, Vlog)",
      "Trợ lý AI 24/7 giải thích ngữ cảnh theo từng giây",
      "Bộ lọc từ vựng & ngữ pháp theo cấp độ JLPT (N5 - N1)",
      "Không giới hạn Flashcard SRS + Đồng bộ Anki 1-chạm",
      "Ưu tiên hỗ trợ cộng đồng Discord & phản hồi nhanh",
    ],
    ctaLabel: "Đăng ký ngay",
    ctaVariant: "solid",
  },
  {
    id: "enterprise",
    name: "Gói Chuyên Sâu",
    priceMonthly: 990000,
    priceYearly: 742000,
    currency: "₫",
    periodLabel: "/ tháng",
    description:
      "Thiết kế cho mục tiêu luyện thi JLPT nâng cao, luyện phát âm cao độ và phản xạ giao tiếp tự nhiên.",
    features: [
      "Toàn bộ tính năng trong gói Immersion Pro",
      "AI Voice Coach phân tích và sửa ngữ điệu (Pitch Accent)",
      "Thi thử JLPT không giới hạn với chấm điểm tự động",
      "Tài khoản nhóm & bảng điều khiển tiến độ đa người dùng",
      "Tư vấn trực tiếp 1-1 với Sensei người Nhật",
    ],
    ctaLabel: "Bắt đầu ngay",
    ctaVariant: "outline",
  },
];

export const COMPARISON_TABLE_DATA: ComparisonFeatureRow[] = [
  {
    category: "Chi phí & Hạn mức",
    features: [
      {
        name: "Giá hàng tháng",
        free: "0 ₫",
        basic: "190.000 ₫",
        pro: "490.000 ₫",
        enterprise: "990.000 ₫",
      },
      {
        name: "Giá thanh toán theo năm (tiết kiệm 25%)",
        free: "0 ₫",
        basic: "142.000 ₫ / tháng",
        pro: "367.000 ₫ / tháng",
        enterprise: "742.000 ₫ / tháng",
      },
      {
        name: "Số video học tương tác mỗi tháng",
        free: "3 video dùng thử",
        basic: "20 video",
        pro: "Không giới hạn",
        enterprise: "Không giới hạn",
      },
      {
        name: "Lượt hỏi Trợ lý AI giải thích ngữ cảnh",
        free: "3 lượt / ngày",
        basic: "50 lượt / tháng",
        pro: "Không giới hạn",
        enterprise: "Không giới hạn (Ưu tiên cao)",
      },
    ],
  },
  {
    category: "Trải nghiệm Video Immersion",
    features: [
      {
        name: "Tra cứu từ điển JMDict ngoại tuyến (<200ms)",
        free: true,
        basic: true,
        pro: true,
        enterprise: true,
      },
      {
        name: "Tự động ngắt cụm Bunsetsu & Furigana",
        free: true,
        basic: true,
        pro: true,
        enterprise: true,
      },
      {
        name: "Nhảy video chính xác theo phụ đề (Sync seek)",
        free: true,
        basic: true,
        pro: true,
        enterprise: true,
      },
      {
        name: "Bộ lọc từ vựng & Kanji theo cấp độ JLPT (N5 - N1)",
        free: false,
        basic: false,
        pro: true,
        enterprise: true,
      },
    ],
  },
  {
    category: "Ghi nhớ SRS & Flashcard",
    features: [
      {
        name: "Lưu từ vựng trực tiếp từ video",
        free: "Tối đa 15 từ",
        basic: "Tối đa 50 từ",
        pro: "Không giới hạn",
        enterprise: "Không giới hạn",
      },
      {
        name: "Tự động trích xuất frame ảnh & audio 3-5s",
        free: false,
        basic: true,
        pro: true,
        enterprise: true,
      },
      {
        name: "Thuật toán lặp lại ngắt quãng SM-2",
        free: true,
        basic: true,
        pro: true,
        enterprise: true,
      },
      {
        name: "Đồng bộ 1-chạm sang Anki",
        free: false,
        basic: false,
        pro: true,
        enterprise: true,
      },
    ],
  },
  {
    category: "Nâng cao & Đội ngũ",
    features: [
      {
        name: "AI Voice Coach sửa ngữ điệu (Pitch Accent)",
        free: false,
        basic: false,
        pro: false,
        enterprise: true,
      },
      {
        name: "Bộ đề thi thử JLPT có chấm điểm AI",
        free: false,
        basic: false,
        pro: true,
        enterprise: true,
      },
      {
        name: "Tài khoản nhóm & Thống kê đa người học",
        free: false,
        basic: false,
        pro: false,
        enterprise: true,
      },
      {
        name: "Cố vấn Sensei 1-1 định kỳ",
        free: false,
        basic: false,
        pro: false,
        enterprise: true,
      },
    ],
  },
];
