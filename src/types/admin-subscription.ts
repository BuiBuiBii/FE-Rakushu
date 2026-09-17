export type CycleType = "monthly" | "yearly";

export interface BillingCycleOption {
  cycle: CycleType;
  label: string;
  periodSuffix: string;
  enabled: boolean;
  price: number;
  discountPercentage?: number; // e.g. 25 for 25% discount
}

export interface TierFeatureItem {
  id: string;
  text: string;
  isEnabled?: boolean; // Green tick: if true, show in feature description; if false, hidden
  isHighlighted?: boolean;
}

export interface TierUsageLimits {
  maxVideosPerMonth: number | "unlimited";
  aiQuestionsPerDay: number | "unlimited";
  srsCardsLimit: number | "unlimited";
}

export interface AdminSubscriptionTier {
  id: string;
  name: string;
  packageType?: string;
  description: string;
  badge?: string;
  isPopular: boolean;
  isActive: boolean;
  currency: string;
  billingCycles: BillingCycleOption[];
  features: TierFeatureItem[];
  limits: TierUsageLimits;
  updatedAt: string;
}

export interface SubscriptionStats {
  totalTiers: number;
  activeTiers: number;
  popularTierName: string;
  availableCyclesCount: number;
}

