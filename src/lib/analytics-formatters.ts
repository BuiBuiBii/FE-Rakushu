export const DEFAULT_ANALYTICS_TIMEZONE = "Asia/Ho_Chi_Minh";

export type AdminDashboardPeriod = "today" | "week" | "month" | "quarter" | "year";

export function resolveAnalyticsTimeZone(timeZone?: string | null): string {
  if (timeZone && timeZone.trim().length > 0) {
    return timeZone.trim();
  }
  try {
    const resolved = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return resolved && resolved.trim().length > 0
      ? resolved
      : DEFAULT_ANALYTICS_TIMEZONE;
  } catch {
    return DEFAULT_ANALYTICS_TIMEZONE;
  }
}

export function formatGrowthPercent(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "—";
  }
  const prefix = value > 0 ? "+" : "";
  return `${prefix}${value.toFixed(1)}%`;
}

export function formatMetricOrDash(
  value: number | null | undefined,
  formatter: (n: number) => string = (n) => n.toLocaleString("vi-VN")
): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "—";
  }
  return formatter(value);
}

export function formatWindowRangeLabel(
  startUtc?: string | null,
  endUtc?: string | null,
  timeZone: string | null = DEFAULT_ANALYTICS_TIMEZONE
): string | null {
  if (!startUtc || !endUtc) return null;
  const start = new Date(startUtc);
  const end = new Date(endUtc);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return null;
  }
  const tz = timeZone && timeZone.trim().length > 0 ? timeZone : DEFAULT_ANALYTICS_TIMEZONE;
  const fmt = new Intl.DateTimeFormat("vi-VN", {
    timeZone: tz,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
  return `${fmt.format(start)} – ${fmt.format(end)}`;
}

export interface AdminPeriodLabels {
  currentLabel: string;
  previousLabel: string;
  revenueColumnLabel: string;
}

export function getAdminPeriodLabels(period: AdminDashboardPeriod): AdminPeriodLabels {
  switch (period) {
    case "today":
      return {
        currentLabel: "Hôm nay",
        previousLabel: "Hôm qua",
        revenueColumnLabel: "Doanh thu hôm nay",
      };
    case "week":
      return {
        currentLabel: "Tuần này",
        previousLabel: "Tuần trước",
        revenueColumnLabel: "Doanh thu tuần này",
      };
    case "quarter":
      return {
        currentLabel: "Quý này",
        previousLabel: "Quý trước",
        revenueColumnLabel: "Doanh thu quý này",
      };
    case "year":
      return {
        currentLabel: "Năm nay",
        previousLabel: "Năm trước",
        revenueColumnLabel: "Doanh thu năm nay",
      };
    case "month":
    default:
      return {
        currentLabel: "Tháng này",
        previousLabel: "Tháng trước",
        revenueColumnLabel: "Doanh thu tháng này",
      };
  }
}

export interface PerformanceTierMeta {
  code: "EXCELLENT" | "GOOD" | "AVERAGE" | "WEAK" | "NO_DATA";
  label: string;
  badgeClass: string;
  barClass: string;
}

export function getPerformanceTierMeta(
  tier?: string | null,
  answeredCount?: number
): PerformanceTierMeta {
  if (answeredCount !== undefined && answeredCount <= 0) {
    return {
      code: "NO_DATA",
      label: "Chưa luyện",
      badgeClass:
        "bg-slate-100 text-slate-500 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700",
      barClass: "bg-slate-300 dark:bg-slate-700",
    };
  }

  switch (String(tier || "").toUpperCase()) {
    case "NO_DATA":
      return {
        code: "NO_DATA",
        label: "Chưa luyện",
        badgeClass:
          "bg-slate-100 text-slate-500 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700",
        barClass: "bg-slate-300 dark:bg-slate-700",
      };
    case "EXCELLENT":
      return {
        code: "EXCELLENT",
        label: "Rất tốt",
        badgeClass:
          "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60",
        barClass: "bg-emerald-500",
      };
    case "GOOD":
      return {
        code: "GOOD",
        label: "Khá",
        badgeClass:
          "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800/60",
        barClass: "bg-sky-500",
      };
    case "AVERAGE":
      return {
        code: "AVERAGE",
        label: "Trung bình",
        badgeClass:
          "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60",
        barClass: "bg-amber-500",
      };
    case "WEAK":
    default:
      return {
        code: "WEAK",
        label: "Cần cải thiện",
        badgeClass:
          "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/60",
        barClass: "bg-rose-500",
      };
  }
}
