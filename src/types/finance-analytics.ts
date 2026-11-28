export type ExternalServiceName =
  | "AwsBedrock"
  | "AwsEc2"
  | "AwsS3"
  | "AwsMediaConvert"
  | "AwsTranscribe"
  | "AwsTranslate"
  | "AwsRekognition"
  | "AwsSes"
  | "AzureSpeech"
  | (string & {});

export interface ServiceJobStatisticsDto {
  totalJobs: number;
  succeededJobs: number;
  failedJobs: number;
  totalProcessingSeconds: number;
  averageProcessingSeconds: number;
}

export interface AiModelUsageDto {
  modelId: string | null;
  requests: number;
  inputTokens: number;
  outputTokens: number;
}

export interface UsageTypeDto {
  usageType: string | null;
  quantity: number;
  unit: string | null;
  cost: number;
  originalCost: number;
}

export interface MonthlyServiceUsageDto {
  month: number;
  cost: number;
  originalCost: number;
  jobs: ServiceJobStatisticsDto;
  aiModels: AiModelUsageDto[] | null;
  usageTypes: UsageTypeDto[] | null;
}

export interface ExternalServiceUsageDto {
  service: string | null;
  provider: string | null;
  billingServiceName: string | null;
  year: number;
  months: number[] | null;
  currency: string | null;
  usdToVndRate: number;
  firstUsedAt: string | null;
  daysInUse: number | null;
  totalCost: number;
  totalOriginalCost: number;
  originalCurrency: string | null;
  configuredResources: string[] | null;
  usedResources: string[] | null;
  jobs: ServiceJobStatisticsDto;
  aiModels: AiModelUsageDto[] | null;
  usageTypes: UsageTypeDto[] | null;
  monthlyBreakdown: MonthlyServiceUsageDto[] | null;
}

export interface GetExternalServiceUsageParams {
  year: number;
  months?: number[];
}

export interface ServiceExpenseDto {
  provider: string | null;
  serviceName: string | null;
  cost: number;
  originalCost: number;
  originalCurrency: string | null;
}

export interface MonthlyFinanceDto {
  month: number;
  revenue: number;
  expenses: number;
  awsExpenses: number;
  azureExpenses: number;
  netProfit: number;
  profitMargin: number;
  completedPayments: number;
  expensesByService: ServiceExpenseDto[] | null;
}

export interface FinanceSummaryDto {
  year: number;
  months: number[] | null;
  currency: string | null;
  usdToVndRate: number;
  totalRevenue: number;
  totalExpenses: number;
  awsExpenses: number;
  azureExpenses: number;
  netProfit: number;
  profitMargin: number;
  completedPayments: number;
  expensesByService: ServiceExpenseDto[] | null;
  monthlyBreakdown: MonthlyFinanceDto[] | null;
}

export interface GetFinanceSummaryParams {
  year: number;
  months?: number[];
  sortByProfitAscending?: boolean;
}
