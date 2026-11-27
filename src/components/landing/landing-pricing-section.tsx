"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import { planApi } from "@/api";
import type { PlanEntitlement, PlanItem } from "@/types/plan";
import { AmbientVideoWall } from "./ambient-video-wall";

type LandingBillingCycle = "monthly" | "yearly";

const sanitizePlanCopy = (text: string): string =>
  text
    .replace(/\bSmart\s*SRS\b/gi, "Ôn tập thông minh")
    .replace(/\bSRS\b/gi, "Ôn tập thông minh")
    .replace(/\bSM-2\b/gi, "thông minh")
    .replace(/\bFurigana\b/gi, "phiên âm cách đọc")
    .replace(/\bBunsetsu\b/gi, "tách cụm tự nhiên")
    .replace(/\bJMDict\b/gi, "Từ điển Nhật - Việt")
    .replace(/\bOOV\b/gi, "từ mới đời sống")
    .replace(/\bASR\b/gi, "nhận diện giọng nói")
    .replace(/\bNLP\b/gi, "phân tích ngôn ngữ")
    .replace(/\bLLM\b/gi, "AI")
    .trim();

const formatPeriodLabel = (period?: string): string => {
  if (!period) return "";
  const normalized = period.trim().toLowerCase();
  if (normalized === "total") return "";
  if (normalized === "day" || normalized === "daily") return " / ngày";
  if (normalized === "week" || normalized === "weekly") return " / tuần";
  if (normalized === "month" || normalized === "monthly") return " / tháng";
  if (normalized === "year" || normalized === "yearly") return " / năm";
  return ` / ${period.toLowerCase()}`;
};

const formatUnitLabel = (unit?: string): string => {
  if (!unit) return "";
  const normalized = unit.trim().toLowerCase();
  if (normalized === "video") return "video";
  if (normalized === "chat") return "lượt hỏi AI";
  if (normalized === "quiz") return "bài ôn tập";
  if (normalized === "character") return "nhân vật luyện nói";
  return unit.toLowerCase();
};

const formatEntitlement = (ent: PlanEntitlement): string => {
  const rawName = ent.feature?.name || ent.feature?.code || "Tính năng học tập";
  const featName = sanitizePlanCopy(rawName);
  const unit = formatUnitLabel(ent.limitUnit);
  const period = formatPeriodLabel(ent.limitPeriod);

  if (!ent.limitValue || ent.limitValue <= 0) {
    return `Không giới hạn ${featName}`;
  }

  if (unit) {
    return `${ent.limitValue.toLocaleString("vi-VN")} ${unit} · ${featName}${period}`.trim();
  }

  return `${ent.limitValue.toLocaleString("vi-VN")} ${featName}${period}`.trim();
};

const getPlanFeatures = (plan: PlanItem): string[] => {
  const enabled = (plan.entitlements || []).filter((e) => e.isEnabled !== false);
  if (enabled.length > 0) {
    return enabled.map(formatEntitlement);
  }

  if (plan.description) {
    return [sanitizePlanCopy(plan.description)];
  }

  return plan.price === 0
    ? [
        "Phụ đề tách cụm tự nhiên & phiên âm cách đọc",
        "Trải nghiệm trợ lý AI giải thích ngữ cảnh",
        "Thẻ từ vựng ôn tập thông minh",
      ]
    : [
        "Không giới hạn video & nội dung luyện tập",
        "Trợ lý AI giải thích ngữ cảnh chuyên sâu",
        "Ôn tập thông minh kèm âm thanh gốc",
      ];
};

const formatPlanPrice = (
  plan: PlanItem,
  selectedCycle: LandingBillingCycle,
  hasDedicatedYearlyPlans: boolean,
): { priceText: string; cycleText: string } => {
  const currency = !plan.currency || plan.currency.toUpperCase() === "VND" ? "đ" : ` ${plan.currency}`;
  const nativeCycle = (plan.billingCycle || "Monthly").toLowerCase();

  if (plan.price <= 0) {
    return { priceText: `0${currency}`, cycleText: "" };
  }

  if (selectedCycle === "yearly") {
    if (nativeCycle === "yearly") {
      return {
        priceText: `${plan.price.toLocaleString("vi-VN")}${currency}`,
        cycleText: "/ năm",
      };
    }

    if (!hasDedicatedYearlyPlans && nativeCycle === "monthly") {
      const discounted = Math.round(plan.price * 0.75);
      return {
        priceText: `${discounted.toLocaleString("vi-VN")}${currency}`,
        cycleText: "/ tháng (thanh toán năm)",
      };
    }
  }

  const cycleSuffix =
    nativeCycle === "weekly"
      ? "/ tuần"
      : nativeCycle === "yearly"
        ? "/ năm"
        : "/ tháng";

  return {
    priceText: `${plan.price.toLocaleString("vi-VN")}${currency}`,
    cycleText: cycleSuffix,
  };
};

const pickFeaturedPaidPlan = (candidates: PlanItem[]): PlanItem | undefined => {
  if (candidates.length === 0) return undefined;
  return (
    candidates.find((p) => p.code?.toUpperCase().includes("PRO")) ||
    candidates[candidates.length - 1]
  );
};

const fetchNormalizedPlans = async (
  forceRefresh = false,
): Promise<PlanItem[]> => {
  const data = await planApi.getPlans(forceRefresh);
  const activeOnly = (data || []).filter((p) => p.isActive !== false);
  const source = activeOnly.length > 0 ? activeOnly : data || [];
  return [...source].sort((a, b) => a.price - b.price);
};

export function LandingPricingSection() {
  const [billingCycle, setBillingCycle] =
    useState<LandingBillingCycle>("monthly");
  const [plans, setPlans] = useState<PlanItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  const loadPlans = async () => {
    try {
      setIsLoading(true);
      setHasError(false);
      setPlans(await fetchNormalizedPlans(true));
    } catch {
      setHasError(true);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    let mounted = true;
    fetchNormalizedPlans()
      .then((sorted) => {
        if (mounted) setPlans(sorted);
      })
      .catch(() => {
        if (mounted) setHasError(true);
      })
      .finally(() => {
        if (mounted) setIsLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const { displayedPlans, hasDedicatedYearlyPlans } = useMemo(() => {
    if (plans.length === 0) {
      return { displayedPlans: [] as PlanItem[], hasDedicatedYearlyPlans: false };
    }

    const freePlan = plans.find((p) => p.price <= 0);
    const paidPlans = plans.filter((p) => p.price > 0);
    const yearlyPaid = paidPlans.filter(
      (p) => (p.billingCycle || "").toLowerCase() === "yearly",
    );
    const monthlyPaid = paidPlans.filter(
      (p) => (p.billingCycle || "monthly").toLowerCase() !== "yearly",
    );

    const hasSeparateCycles = yearlyPaid.length > 0 && monthlyPaid.length > 0;

    if (plans.length <= 2) {
      return {
        displayedPlans: plans,
        hasDedicatedYearlyPlans: hasSeparateCycles,
      };
    }

    const chosenPaid =
      billingCycle === "yearly" && yearlyPaid.length > 0
        ? pickFeaturedPaidPlan(yearlyPaid)
        : pickFeaturedPaidPlan(monthlyPaid.length > 0 ? monthlyPaid : paidPlans);

    const firstPlan = freePlan || plans[0];
    const secondPlan =
      chosenPaid && chosenPaid.id !== firstPlan.id
        ? chosenPaid
        : plans.find((p) => p.id !== firstPlan.id);

    const pair = secondPlan ? [firstPlan, secondPlan] : [firstPlan];

    return {
      displayedPlans: pair,
      hasDedicatedYearlyPlans: hasSeparateCycles,
    };
  }, [plans, billingCycle]);

  const isYearly = billingCycle === "yearly";

  return (
    <section
      id="pricing"
      className="relative bg-[#0e161e] text-white py-20 lg:py-28 overflow-hidden"
    >
      <AmbientVideoWall variant="dark" />

      <div className="relative z-10 max-w-[1000px] mx-auto px-5 sm:px-8 space-y-14">
        {/* Header & Billing Toggle */}
        <div data-landing-motion="blur" className="text-center space-y-4">
          <h2 className="text-3xl sm:text-5xl font-bold tracking-tight text-white">
            Sẵn sàng bất cứ khi nào{" "}
            <span className="italic font-semibold text-[#b5dec0]">
              bạn muốn.
            </span>
          </h2>
          <div className="inline-flex p-1 rounded-full bg-white/10 border border-white/15">
            <button
              type="button"
              onClick={() => setBillingCycle("monthly")}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
                !isYearly
                  ? "bg-[#5B8267] text-white shadow-sm"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              Tháng
            </button>
            <button
              type="button"
              onClick={() => setBillingCycle("yearly")}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
                isYearly
                  ? "bg-[#5B8267] text-white shadow-sm"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              Năm (-25%)
            </button>
          </div>
        </div>

        {/* 2 Pricing Cards */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-3xl mx-auto">
            {[0, 1].map((idx) => (
              <div
                key={idx}
                className={`rounded-3xl p-7 flex flex-col justify-between min-h-[300px] animate-pulse ${
                  idx === 1
                    ? "bg-gradient-to-b from-[#1a2b23] to-[#121c18] border-2 border-[#5B8267]/60"
                    : "bg-white/5 border border-white/15 backdrop-blur-sm"
                }`}
              >
                <div className="space-y-4">
                  <div className="h-3.5 w-24 rounded bg-white/15" />
                  <div className="h-9 w-40 rounded bg-white/15" />
                  <div className="space-y-2.5 pt-4">
                    <div className="h-3.5 w-full rounded bg-white/10" />
                    <div className="h-3.5 w-5/6 rounded bg-white/10" />
                    <div className="h-3.5 w-4/6 rounded bg-white/10" />
                  </div>
                </div>
                <div className="mt-7 h-10 w-full rounded-full bg-white/15" />
              </div>
            ))}
          </div>
        ) : displayedPlans.length > 0 ? (
          <div
            className={`grid gap-6 max-w-3xl mx-auto ${
              displayedPlans.length === 1
                ? "grid-cols-1 max-w-md"
                : "grid-cols-1 md:grid-cols-2"
            }`}
          >
            {displayedPlans.map((plan, idx) => {
              const isHighlighted =
                displayedPlans.length === 1 ? plan.price > 0 : idx === 1;
              const { priceText, cycleText } = formatPlanPrice(
                plan,
                billingCycle,
                hasDedicatedYearlyPlans,
              );
              const features = getPlanFeatures(plan);
              const displayName = plan.japaneseName
                ? `${plan.name} · ${plan.japaneseName}`
                : plan.name;

              return (
                <div
                  key={plan.id}
                  data-landing-motion="up"
                  data-delay={String(idx === 0 ? 80 : 200)}
                  className={
                    isHighlighted
                      ? "is-visible rounded-3xl bg-gradient-to-b from-[#1a2b23] to-[#121c18] border-2 border-[#5B8267] p-7 flex flex-col justify-between shadow-xl"
                      : "is-visible rounded-3xl bg-white/5 border border-white/15 p-7 flex flex-col justify-between backdrop-blur-sm"
                  }
                >
                  <div>
                    <p
                      className={`text-xs font-semibold uppercase tracking-widest ${
                        isHighlighted ? "text-[#b5dec0]" : "text-slate-400"
                      }`}
                    >
                      {displayName}
                    </p>
                    <p className="text-4xl font-extrabold text-white mt-2">
                      <span>{priceText}</span>
                      {cycleText && (
                        <span className="text-xs font-normal text-slate-400 ml-1.5">
                          {cycleText}
                        </span>
                      )}
                    </p>
                    <ul
                      className={`mt-6 space-y-2.5 text-sm ${
                        isHighlighted ? "text-slate-200" : "text-slate-300"
                      }`}
                    >
                      {features.map((feat, fIdx) => (
                        <li key={fIdx} className="flex items-start gap-2.5">
                          <Check className="w-4 h-4 text-[#b5dec0] shrink-0 mt-0.5" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <Link
                    href="/register"
                    className={
                      isHighlighted
                        ? "mt-7 w-full py-3 rounded-full bg-[#5B8267] hover:bg-[#6b9678] text-center text-white text-xs font-semibold transition-all shadow-sm"
                        : "mt-7 w-full py-3 rounded-full border border-white/25 hover:border-[#b5dec0] hover:bg-white/5 text-center text-white text-xs font-semibold transition-all"
                    }
                  >
                    {plan.price <= 0
                      ? "Bắt đầu miễn phí"
                      : `Nâng cấp ${plan.name}`}
                  </Link>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="max-w-md mx-auto rounded-3xl bg-white/5 border border-white/15 p-7 text-center backdrop-blur-sm space-y-4">
            <p className="text-sm text-slate-300">
              {hasError
                ? "Không thể tải danh sách gói học từ hệ thống."
                : "Hiện chưa có gói học nào được kích hoạt."}
            </p>
            {hasError && (
              <button
                type="button"
                onClick={loadPlans}
                className="px-5 py-2.5 rounded-full bg-[#5B8267] hover:bg-[#6b9678] text-white text-xs font-semibold transition-all"
              >
                Thử tải lại
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
