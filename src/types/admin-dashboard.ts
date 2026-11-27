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

// ==========================================
// DTO TỔNG HỢP DUY NHẤT: GET /api/analytics/admin/dashboard
// ==========================================
export interface AdminDashboardDto {
  generatedAt: string;
  periodDays: number;
  revenue: RevenueAnalyticsDto;
  users: UserDemographicsDto;
  subscriptionsAndQuota: SubscriptionQuotaAnalyticsDto;
  contentAndStorage: ContentAndStorageAnalyticsDto;
}
