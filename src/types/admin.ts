export type AccountStatus = "active" | "unverified" | "suspended" | "banned";

export type UserRole = "learner" | "curator" | "admin";

export type SubscriptionTier = "free" | "basic" | "pro";

export interface UserRoleItem {
  id: string;
  code: string;
  name: string;
}

export interface RoleItemResponse {
  id: string;
  code: string;
  name: string;
  description?: string;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface UpdateRoleRequest {
  name: string;
  isActive: boolean;
  description: string;
}

export type UpdateRoleResponse = RoleItemResponse | { message?: string; [key: string]: any };

export interface UserItemResponse {
  id: string;
  fullName: string;
  email: string;
  status: string;
  avatar?: string;
  createdAt: string;
  updatedAt?: string;
  role?: UserRoleItem;
}

export interface UsersListResponse {
  items: UserItemResponse[];
  pageNumber: number;
  totalPages: number;
  totalCount: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

export interface GetUsersQueryParams {
  pageNumber?: number;
  pageSize?: number;
  search?: string;
  status?: string;
  roleId?: string;
}

export interface UserContentItem {
  id: string;
  slug?: string;
  code?: string;
  name?: string;
  japaneseName?: string;
  themeColor?: string;
  description?: string;
}

export interface UserInterestItem {
  id: string;
  priority: number;
  content?: UserContentItem;
}

export interface UserProficiencyLevel {
  id: string;
  code: string;
  name: string;
  japaneseName?: string;
  description?: string;
}

export interface UserProfileDetail {
  id: string;
  avatar?: string;
  dailyLearningMinutes?: number;
  sessionDurationMinutes?: number;
  level?: UserProficiencyLevel;
  interests?: UserInterestItem[];
}

export interface UserDetailResponse {
  id: string;
  fullName: string;
  email: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  role?: UserRoleItem;
  profile?: UserProfileDetail;
}

export interface CreateUserRequest {
  fullName: string;
  email: string;
  password: string;
  roleId: string;
}

export type CreateUserResponse = UserDetailResponse | UserItemResponse | { message?: string; id?: string };

export type ApiUserStatus = "Active" | "Unverified" | "Inactive" | "Banned";

export interface UpdateUserStatusRequest {
  status: ApiUserStatus | string;
}

export type UpdateUserStatusResponse = any;



export interface AdminUserAccount {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: AccountStatus;
  tier: SubscriptionTier;
  activePlanNames?: string[];
  avatarUrl?: string;
  createdAt: string;
  lastActiveAt: string;
  statusReason?: string;
  statusUpdatedAt?: string;
}

export interface AccountStats {
  total: number;
  active: number;
  unverified: number;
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


