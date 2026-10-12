export interface PlanFeature {
  id: string;
  code: string; // "VIDEO" | "CHAT" | "QUIZ" | "CHARACTER"
  name: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
  description?: string;
}

export interface PlanEntitlement {
  id: string;
  isEnabled: boolean;
  limitUnit: string; // "Video" | "Chat" | "Quiz" | "Character"
  limitValue: number;
  limitPeriod: string; // "Total" | "Monthly" | "Weekly" | "Daily"
  feature: PlanFeature;
}

export interface PlanItem {
  id: string;
  code: string; // e.g. "HAJIME", "STANDARD", "PRO"
  name: string;
  japaneseName?: string;
  price: number;
  currency: string; // "VND"
  billingCycle: string; // "Weekly" | "Monthly" | "Yearly"
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
  description?: string;
  entitlements: PlanEntitlement[];
}

export interface PlansResponse {
  items?: PlanItem[];
  [key: string]: unknown;
}
