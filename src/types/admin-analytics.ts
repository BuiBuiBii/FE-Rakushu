export interface BusinessMetric {
  id: string;
  label: string;
  value: string;
  changePercentage: number;
  isPositive: boolean;
  timeframeText: string;
}

export interface MonthlyRevenuePoint {
  month: string;
  revenue: number; // in VND
  newSubscribers: number;
  churnCount: number;
}

export interface TierRevenueBreakdown {
  tierId: string;
  tierName: string;
  badge?: string;
  activeSubscribers: number;
  monthlyRevenue: number;
  percentageOfTotal: number;
  arpu: number; // Average revenue per user
  renewalRate?: number; // %; only shown when provided by the backend
}

export interface ServiceHealthStatus {
  id: string;
  name: string;
  category: string;
  status: "healthy" | "degraded" | "outage";
  uptimePercentage: number;
  latencyMs: number;
  lastChecked: string;
}

export interface ServerResourceMetrics {
  cpuUsagePercent: number;
  memoryUsagePercent: number;
  memoryUsedGb: number;
  memoryTotalGb: number;
  diskUsagePercent: number;
  diskUsedGb: number;
  diskTotalGb: number;
  networkInMbps: number;
  networkOutMbps: number;
  activeConnections: number;
  uptimeDays: number;
}

export type ErrorLogLevel = "critical" | "error" | "warning" | "info";
export type ErrorLogStatus = "unresolved" | "investigating" | "resolved";

export interface SystemErrorLog {
  id: string;
  timestamp: string;
  level: ErrorLogLevel;
  service: string;
  message: string;
  endpoint?: string;
  statusCode?: number;
  traceId: string;
  stackTrace?: string;
  status: ErrorLogStatus;
  occurrences: number;
}

export type OrderStatus = "completed" | "pending" | "refunded";

export interface RecentSubscriptionOrder {
  id: string;
  orderNumber: string; // e.g. #ORD-8492
  planName: string; // e.g. "Immersion Pro"
  planBadge?: string; // e.g. "Phổ biến nhất"
  customerName: string;
  customerEmail: string;
  customerAvatar?: string;
  billingCycle: "monthly" | "yearly";
  billingCycleLabel: string; // e.g. "Gói 1 tháng", "Gói 1 năm"
  status: OrderStatus;
  itemsCount: number; // e.g. 1
  amount: number; // in VND
  formattedAmount: string; // e.g. "499.000 ₫"
  createdAt: string; // e.g. "18/09/2026"
}

export interface AiResourceMetrics {
  whisperHoursProcessed: number;
  whisperAvgLatencyMs: number;
  whisperSuccessRate: number;
  ginzaCharactersParsed: number;
  ginzaLookupSpeedMs: number;
  llmPromptTokens: number;
  llmCompletionTokens: number;
  llmTotalCostUsd: number;
  llmTotalCostVnd: number;
  cacheHitRatePercent: number;
  streamingBandwidthTb: number;
  activeStreamingConnections: number;
}

export interface CustomerFunnelMetrics {
  totalRegisteredLearners: number;
  activeTrialLearners: number;
  paidSubscribers: number;
  freeToTrialRate: number; // %
  trialToPaidRate: number; // %
  monthlyChurnRate: number; // %
  monthlyRenewalRate: number; // %
  arpuVnd: number; // VND
}


