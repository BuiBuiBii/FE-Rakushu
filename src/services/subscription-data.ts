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
    code: plan.code,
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

export const PRICING_PLANS: PricingPlan[] = [];

export const COMPARISON_TABLE_DATA: ComparisonFeatureRow[] = [];

