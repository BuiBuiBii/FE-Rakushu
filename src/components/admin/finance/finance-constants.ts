import { ExternalServiceName, ServiceExpenseDto } from "@/types/finance-analytics";

export interface ExternalServiceMeta {
  id: ExternalServiceName;
  label: string;
  shortLabel: string;
  provider: "AWS" | "Azure";
  description: string;
  accentColor: string;
}

export const EXTERNAL_SERVICES_META: ExternalServiceMeta[] = [
  {
    id: "AwsBedrock",
    label: "Amazon Bedrock",
    shortLabel: "Bedrock",
    provider: "AWS",
    description: "Mô hình AI trợ lý & xử lý token",
    accentColor: "#5B8267",
  },
  {
    id: "AwsEc2",
    label: "Amazon EC2",
    shortLabel: "EC2",
    provider: "AWS",
    description: "Máy chủ tính toán & dịch vụ",
    accentColor: "#f59e0b",
  },
  {
    id: "AwsS3",
    label: "Amazon S3",
    shortLabel: "S3",
    provider: "AWS",
    description: "Lưu trữ video, audio & tài nguyên",
    accentColor: "#10b981",
  },
  {
    id: "AwsMediaConvert",
    label: "AWS MediaConvert",
    shortLabel: "MediaConvert",
    provider: "AWS",
    description: "Chuyển đổi định dạng video/audio",
    accentColor: "#8b5cf6",
  },
  {
    id: "AwsTranscribe",
    label: "Amazon Transcribe",
    shortLabel: "Transcribe",
    provider: "AWS",
    description: "Chuyển giọng nói thành văn bản",
    accentColor: "#0ea5e9",
  },
  {
    id: "AwsTranslate",
    label: "Amazon Translate",
    shortLabel: "Translate",
    provider: "AWS",
    description: "Dịch phụ đề & ngữ cảnh tự động",
    accentColor: "#ec4899",
  },
  {
    id: "AwsRekognition",
    label: "Amazon Rekognition",
    shortLabel: "Rekognition",
    provider: "AWS",
    description: "Kiểm duyệt hình ảnh & nội dung",
    accentColor: "#f97316",
  },
  {
    id: "AwsSes",
    label: "Amazon SES",
    shortLabel: "SES",
    provider: "AWS",
    description: "Gửi email xác thực & thông báo",
    accentColor: "#6366f1",
  },
  {
    id: "AzureSpeech",
    label: "Azure Speech Service",
    shortLabel: "Azure Speech",
    provider: "Azure",
    description: "Chấm điểm phát âm Shadowing",
    accentColor: "#2563eb",
  },
];

export function formatVnd(amount: number | null | undefined): string {
  const safe = Number.isFinite(amount) ? Number(amount) : 0;
  return `${new Intl.NumberFormat("vi-VN", {
    maximumFractionDigits: 0,
  }).format(Math.round(safe))} ₫`;
}

export function formatVndShort(amount: number | null | undefined): string {
  const val = Number.isFinite(amount) ? Number(amount) : 0;
  const abs = Math.abs(val);
  const sign = val < 0 ? "-" : "";
  if (abs >= 1_000_000_000) return `${sign}${(abs / 1_000_000_000).toFixed(2)} tỷ ₫`;
  if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(1)}M ₫`;
  if (abs >= 1_000) return `${sign}${(abs / 1_000).toFixed(0)}k ₫`;
  return `${sign}${Math.round(abs)} ₫`;
}

export function formatOriginalCurrency(
  amount: number | null | undefined,
  currency?: string | null
): string {
  const safe = Number.isFinite(amount) ? Number(amount) : 0;
  const code = (currency || "USD").toUpperCase();
  const formatted = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  }).format(safe);
  return code === "USD" ? `$${formatted}` : `${formatted} ${code}`;
}

export function formatDurationSeconds(seconds: number | null | undefined): string {
  const safe = Number.isFinite(seconds) ? Number(seconds) : 0;
  if (safe < 60) return `${safe.toFixed(1)}s`;
  const mins = Math.floor(safe / 60);
  const rem = Math.round(safe % 60);
  if (mins < 60) return `${mins}m ${rem}s`;
  const hours = Math.floor(mins / 60);
  const remMins = mins % 60;
  return `${hours}h ${remMins}m`;
}

export function matchExpenseToServiceKey(
  expense: ServiceExpenseDto
): ExternalServiceName | null {
  const raw = `${expense.serviceName || ""} ${expense.provider || ""}`.toLowerCase();
  if (raw.includes("bedrock")) return "AwsBedrock";
  if (raw.includes("ec2") || raw.includes("elastic compute")) return "AwsEc2";
  if (raw.includes("s3") || raw.includes("simple storage")) return "AwsS3";
  if (raw.includes("mediaconvert")) return "AwsMediaConvert";
  if (raw.includes("transcribe")) return "AwsTranscribe";
  if (raw.includes("translate")) return "AwsTranslate";
  if (raw.includes("rekognition")) return "AwsRekognition";
  if (raw.includes("ses") || raw.includes("simple email")) return "AwsSes";
  if (raw.includes("azure") || raw.includes("speech")) return "AzureSpeech";
  return null;
}

export function buildFinanceRouteUrl(
  service: ExternalServiceName | null | undefined,
  year: number,
  months: number[]
): string {
  const query = new URLSearchParams();
  if (!service) {
    query.set("tab", "finance");
  }
  query.set("year", String(year));
  if (months.length > 0) {
    const sorted = [...months].sort((a, b) => a - b);
    query.set("months", sorted.join(","));
  }
  const basePath = service
    ? `/admin/finance/${encodeURIComponent(String(service))}`
    : "/admin";
  return `${basePath}?${query.toString()}`;
}

export function parseFinanceYearParam(
  raw: string | null,
  fallbackYear: number
): number {
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed >= 2020 && parsed <= 2100
    ? parsed
    : fallbackYear;
}

export function parseFinanceMonthsParam(raw: string | null): number[] {
  if (!raw) return [];
  const valid = raw
    .split(",")
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isInteger(n) && n >= 1 && n <= 12);
  return Array.from(new Set(valid)).sort((a, b) => a - b);
}
