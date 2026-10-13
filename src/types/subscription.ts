export type BillingCycle = "monthly" | "yearly";

export interface PricingPlan {
  id: string;
  code?: string;
  name: string;
  tagline?: string;
  badge?: string;
  isPopular?: boolean;
  isCurrent?: boolean;
  priceMonthly: number;
  priceYearly: number;
  currency: string;
  periodLabel: string;
  description: string;
  features: string[];
  ctaLabel: string;
  ctaVariant: "outline" | "solid";
}

export interface ComparisonFeatureRow {
  category: string;
  features: {
    name: string;
    description?: string;
    free: string | boolean;
    basic: string | boolean;
    pro: string | boolean;
    enterprise: string | boolean;
  }[];
}
