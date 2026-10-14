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
  limitPeriod: string; // "Total" | "Day"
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

export interface CreatePlanRequest {
  code: string;
  name: string;
  japaneseName?: string;
  price: number;
  currency: string;
  billingCycle: string;
  isActive: boolean;
  description?: string;
}

export type CreatePlanResponse = PlanItem | { message?: string; id?: string };

export interface UpdatePlanRequest {
  name: string;
  japaneseName?: string;
  price: number;
  currency: string;
  billingCycle: string;
  isActive: boolean;
  description?: string;
}

export type UpdatePlanResponse = PlanItem | { message?: string; id?: string };

export interface CreateEntitlementRequest {
  featureId: string;
  isEnabled: boolean;
  limitUnit: string;
  limitValue: number;
  limitPeriod: string;
}

export interface UpdateEntitlementRequest {
  isEnabled: boolean;
  limitUnit: string;
  limitValue: number;
  limitPeriod: string;
}

export interface CreateFeatureRequest {
  code: string;
  name: string;
  isActive: boolean;
  description?: string;
}

export interface UpdateFeatureRequest {
  name: string;
  isActive: boolean;
  description?: string;
}

