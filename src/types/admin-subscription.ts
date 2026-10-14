import { PlanEntitlement } from "./plan";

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
  limit?: string; // e.g. "20 / tháng", "15 / ngày", "50 thẻ", "Vô hạn", etc.
}

export interface TierUsageLimits {
  maxVideosPerMonth: number | "unlimited";
  aiQuestionsPerDay: number | "unlimited";
  srsCardsLimit: number | "unlimited";
}

export interface AdminSubscriptionTier {
  id: string;
  code?: string;
  name: string;
  japaneseName?: string;
  packageType?: string;
  description: string;
  badge?: string;
  isPopular: boolean;
  isActive: boolean;
  price?: number;
  currency: string;
  billingCycle?: string;
  billingCycles: BillingCycleOption[];
  features: TierFeatureItem[];
  entitlements?: PlanEntitlement[];
  limits: TierUsageLimits;
  updatedAt: string;
}

export interface SubscriptionStats {
  totalTiers: number;
  activeTiers: number;
  popularTierName: string;
  availableCyclesCount: number;
}

export interface PackageDistributionItem {
  tierId: string;
  name: string;
  count: number;
  percentage: number;
  color: string;
}

export interface TopSpendingUser {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  tierName: string;
  tierBadge?: string;
  billingDuration: string;
  totalSpent: number;
  formattedTotalSpent: string;
  ordersCount: number;
  lastPurchaseDate: string;
}


