import { PlanItem } from "./plan";

export interface SubscriptionFeature {
  id: string;
  code: string;
  name: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  description?: string;
}

export interface SubscriptionUsageItem {
  id: string;
  periodStart: string;
  periodEnd: string;
  maxValue: number;
  usedValue: number;
  isOverLimit: boolean;
  isExpired: boolean;
  isCanceled: boolean;
  createdAt: string;
  updatedAt: string;
  feature: SubscriptionFeature;
}

export interface SubscriptionPaymentInfo {
  id: string;
  amount: number;
  currency: string;
  status: string;
  expiredAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface SubscriptionUserInfo {
  id: string;
  fullName: string;
  email: string;
}

export interface SubscriptionItem {
  id: string;
  status: "Active" | "Cancelled" | "Expired" | "Pending" | string;
  startAt: string;
  endAt: string;
  plan: PlanItem;
  subscriptionUsages?: SubscriptionUsageItem[];
  user: SubscriptionUserInfo;
  payment?: SubscriptionPaymentInfo;
}

export interface SubscriptionsResponse {
  items: SubscriptionItem[];
  pageNumber: number;
  totalPages: number;
  totalCount: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

export interface AdminSubscriptionsQueryParams {
  pageNumber?: number;
  pageSize?: number;
  search?: string;
  status?: string;
  planId?: string;
}

export interface UpdateSubscriptionStatusRequest {
  status: string;
}

