/**
 * Khế ước DTO chuẩn cho Màn hình Thống kê Admin (/admin)
 * Backend và Database tính toán sẵn 100% mọi con số, tỷ lệ %, tăng trưởng và gom nhóm.
 * Frontend chỉ nhận dữ liệu từ API GET /api/analytics/admin/dashboard và hiển thị lên màn hình.
 */

// ==========================================
// KHỐI 1: TÀI CHÍNH & DOANH THU (FINANCIAL & REVENUE)
// ==========================================
export interface RevenueCurrencyDto {
  totalAmount: number;
  growthPercent: number;
}

export interface MonthlyRevenueTrendDto {
  month: string;
  amountVnd: number;
}

export interface PlanRevenueBreakdownDto {
  planName: string;
  revenueVnd: number;
  percentage: number;
}

export interface PaymentGatewayMetricDto {
  provider: string; // e.g. "VNPAY", "SEPAY"
  successRate: number; // e.g. 75.3
  total: number;
  success: number;
}

export interface RevenueAnalyticsDto {
  vnd: RevenueCurrencyDto;
  usd: RevenueCurrencyDto;
  monthlyTrend: MonthlyRevenueTrendDto[];
  planBreakdown: PlanRevenueBreakdownDto[];
  gateways: PaymentGatewayMetricDto[];
}

// ==========================================
// KHỐI 2: TĂNG TRƯỞNG & PHÂN BỔ NGƯỜI DÙNG (USER DEMOGRAPHICS)
// ==========================================
export interface UserRoleDistributionDto {
  role: string; // "Learner" | "Curator" | "Admin"
  count: number;
  percentage: number;
}

export interface JlptLevelDistributionDto {
  level: string; // "N5" | "N4" | "N3" | "N2" | "N1"
  count: number;
  percentage: number;
}

export interface TopInterestDto {
  name: string;
  count: number;
  themeColor?: string;
}

export interface UserRegistrationTrendPointDto {
  date: string;
  count: number;
}

export interface UserDemographicsDto {
  totalCount: number;
  newInPeriod: number;
  growthPercent: number;
  roles: UserRoleDistributionDto[];
  jlptLevels: JlptLevelDistributionDto[];
  topInterests: TopInterestDto[];
  registrationTrend?: UserRegistrationTrendPointDto[];
}

// ==========================================
// KHỐI 3: SỨC ÉP HẠN MỨC GÓI CƯỚC AI (FEATURE QUOTA & USAGE)
// ==========================================
export interface FeatureQuotaMetricDto {
  code: string; // "VIDEO" | "CHAT" | "QUIZ" | "CHARACTER"
  name: string; // "Lượt học Video", "AI Giải thích ngữ cảnh", ...
  avgPercent: number; // e.g. 58.2
  overLimitCount: number;
}

export interface SubscriptionQuotaAnalyticsDto {
  activePaidCount: number;
  expiringIn7DaysCount: number;
  overLimitUsersCount: number;
  featureQuotas: FeatureQuotaMetricDto[];
}

// ==========================================
// KHỐI 4: QUY MÔ HỌC LIỆU & LƯU TRỮ CLOUD (CONTENT & STORAGE FOOTPRINT)
// ==========================================
export interface ContentSourceMixDto {
  curatedCount: number;
  curatedPercent: number;
  learnerCount: number;
  learnerPercent: number;
}

export interface StorageBreakdownItemDto {
  type: string; // "Video MP4" | "Audio MP3" | "Thumbnail"
  sizeGb: number;
  percentage: number;
}

export interface AiPipelineMetricDto {
  successRatePercent: number;
  avgProcessingSeconds: number;
}

export interface TopLargestVideoDto {
  title: string;
  sizeMb: number;
  duration: string;
  status: string;
}

export interface ContentAndStorageAnalyticsDto {
  totalVideosCount: number;
  totalDurationHours: number;
  sourceMix: ContentSourceMixDto;
  totalStorageGigabytes: number;
  storageBreakdown: StorageBreakdownItemDto[];
  aiPipeline: AiPipelineMetricDto;
  topLargestVideos: TopLargestVideoDto[];
}

export type AdminDashboardPeriod = "today" | "week" | "month" | "quarter" | "year";

export interface AdminCurrencyRevenueDto {
  currency: string;
  totalTransactions: number;
  periodTransactions: number;
  cumulativeAmount: number;
  periodAmount: number;
  cumulativeAmountVnd: number;
  periodAmountVnd: number;
}

export interface AdminPlanRevenueBreakdownDto {
  planId: string;
  planCode: string;
  planName: string;
  japaneseName: string;
  billingCycle: string;
  planPrice: number;
  planCurrency: string;
  activeSubscribers: number;
  periodPayingUsers: number;
  periodTransactions: number;
  periodRevenueVnd: number;
  cumulativeRevenueVnd: number;
  revenueSharePercent: number;
}

export interface AdminMonthlyRevenuePointDto {
  year: number;
  month: number;
  label: string;
  periodKey: string;
  revenueVnd: number;
  successfulTransactions: number;
  uniquePayingLearners: number;
}

export interface AdminDashboardAnalyticsDto {
  period: AdminDashboardPeriod;
  timeZone: string;
  windowStartUtc: string;
  windowEndUtc: string;
  previousWindowStartUtc: string;
  previousWindowEndUtc: string;
  currency: string;
  usdToVndRate: number;
  cumulativeRevenueVnd: number;
  periodRevenueVnd: number;
  previousPeriodRevenueVnd: number;
  revenueGrowthPercent: number | null;
  totalSuccessfulTransactions: number;
  periodSuccessfulTransactions: number;
  previousPeriodSuccessfulTransactions: number;
  transactionsGrowthPercent: number | null;
  totalLearners: number;
  periodNewLearners: number;
  previousPeriodNewLearners: number;
  newLearnersGrowthPercent: number | null;
  activePayingLearners: number;
  periodPayingLearners: number;
  arpuVnd: number | null;
  revenueByCurrency: AdminCurrencyRevenueDto[];
  planBreakdown: AdminPlanRevenueBreakdownDto[];
  monthlyRevenueSeries: AdminMonthlyRevenuePointDto[];
  generatedAt: string;
}

// ==========================================
// DTO TỔNG HỢP DUY NHẤT: GET /api/analytics/admin/dashboard (Legacy alias if needed)
// ==========================================
export interface AdminDashboardDto {
  generatedAt: string;
  periodDays: number;
  revenue: RevenueAnalyticsDto;
  users: UserDemographicsDto;
  subscriptionsAndQuota: SubscriptionQuotaAnalyticsDto;
  contentAndStorage: ContentAndStorageAnalyticsDto;
}

// ==========================================
// DTO THỐNG KÊ HỌC LIỆU ADMIN: GET /api/analytics/admin/materials
// ==========================================
export interface AdminMaterialsKpiDto {
  totalVideos: number;
  activeVideoCount: number;
  totalDurationSeconds: number;
  totalHours: number;
  totalMinutes: number;
  recentAddedCount: number;
  recentDaysWindow: number;
  avgDurationSeconds: number;
  formattedAvgDuration: string;
  totalStorageBytes: number;
  formattedStorageSize: string;
  audioAssetCount: number;
  videoAndThumbnailCount: number;
  aiAvgProcessingSeconds: number;
  aiSuccessRate: number;
  aiTotalJobs: number;
  aiSuccessfulJobs: number;
  hasJobLogs: boolean;
}

export interface AdminMaterialsSourceBreakdownDto {
  curatedCount: number;
  curatedPercentage: number;
  learnerUploadedCount: number;
  learnerUploadedPercentage: number;
  externalImportedCount: number;
  externalImportedPercentage: number;
}

export interface AdminMaterialsCategoryMetricDto {
  categoryId: string;
  categoryName: string;
  japaneseName: string;
  videoCount: number;
  percentage: number;
}

export interface AdminMaterialsStorageBreakdownDto {
  videoMb: number;
  videoPercentage: number;
  videoFileCount: number;
  audioMb: number;
  audioPercentage: number;
  audioFileCount: number;
  thumbnailMb: number;
  thumbnailPercentage: number;
  thumbnailFileCount: number;
}

export interface AdminMaterialsStatusMetricDto {
  status: string;
  count: number;
  percentage: number;
}

export interface AdminMaterialsAnalyticsDto {
  kpis: AdminMaterialsKpiDto;
  sourceBreakdown: AdminMaterialsSourceBreakdownDto;
  topCategories: AdminMaterialsCategoryMetricDto[];
  storageBreakdown: AdminMaterialsStorageBreakdownDto;
  statusBreakdown: AdminMaterialsStatusMetricDto[];
}
