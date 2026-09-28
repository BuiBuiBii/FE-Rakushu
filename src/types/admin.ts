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

export interface UserLearningStats {
  videosWatched: number;
  totalHoursWatched: number;
  cardsMastered: number;
  srsAccuracyRate: number;
  currentStreakDays: number;
  aiQueriesUsedToday: number;
  aiQueriesLimit: number | "unlimited";
  monthlyVideosUsed: number;
  monthlyVideosLimit: number | "unlimited";
  srsCardsCount: number;
  srsCardsLimit: number | "unlimited";
}

export interface UserActivityLog {
  id: string;
  type: "watch" | "ai_query" | "srs_review" | "login" | "status_change";
  title: string;
  description: string;
  timestamp: string;
}

export interface UserBillingRecord {
  id: string;
  planName: string;
  amount: number;
  formattedAmount: string;
  billingCycle: string;
  status: "completed" | "pending" | "refunded";
  date: string;
}

export interface AdminUserAccountDetail extends AdminUserAccount {
  phone?: string;
  learningStats: UserLearningStats;
  recentActivities: UserActivityLog[];
  billingHistory: UserBillingRecord[];
  deviceInfo?: string;
  lastLoginIp?: string;
}


