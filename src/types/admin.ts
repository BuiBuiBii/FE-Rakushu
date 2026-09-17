export type AccountStatus = "active" | "suspended" | "banned";

export type UserRole = "learner" | "curator" | "admin";

export type SubscriptionTier = "free" | "basic" | "pro";

export interface AdminUserAccount {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: AccountStatus;
  tier: SubscriptionTier;
  avatarUrl?: string;
  createdAt: string;
  lastActiveAt: string;
  statusReason?: string;
  statusUpdatedAt?: string;
}

export interface AccountStats {
  total: number;
  active: number;
  suspended: number;
  banned: number;
}

export interface AccountFilterState {
  search: string;
  status: "all" | AccountStatus;
  role: "all" | UserRole;
}

